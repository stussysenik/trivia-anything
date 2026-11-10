import {
  createDatabase,
  ensureDataDirectory,
  runMigrations,
  seedDemoPlayers,
  seedQuestions,
  countPlayers,
} from '@trivia/db';

import { authenticate } from './auth';
import { loadConfig } from './config';
import { createApp } from './http';
import { Room, type SocketData } from './room';

const config = loadConfig();
await ensureDataDirectory(config.databaseUrl);

const { db, client } = createDatabase(config.databaseUrl, config.tursoAuthToken);
await runMigrations(db);

if (config.seedOnBoot) {
  await seedQuestions(db);
  if (config.seedDemo && (await countPlayers(db)) < 3) {
    await seedDemoPlayers(db);
  }
}

const room = new Room(db);
await room.start();

const app = createApp({ db, room, config });

const server = Bun.serve<SocketData>({
  port: config.port,
  idleTimeout: 90,
  async fetch(request, bunServer) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      const player = await authenticate(db, request);
      const data: SocketData = {
        socketId: crypto.randomUUID(),
        playerId: player?.id ?? null,
        name: player?.name ?? null,
      };
      if (bunServer.upgrade(request, { data })) return undefined;
      return new Response('WebSocket upgrade failed', { status: 400 });
    }
    return app.fetch(request);
  },
  websocket: {
    open(ws) {
      room.connect(ws);
    },
    message(ws, message) {
      void room.handle(ws, message);
    },
    close(ws) {
      room.disconnect(ws);
    },
    perMessageDeflate: true,
  },
});

console.log(`TriviaRoyale server listening on http://localhost:${server.port}`);
console.log(`  room:    ws://localhost:${server.port}/ws`);
console.log(`  database ${config.databaseUrl.replace(/\/\/.*@/, '//***@')}`);

async function shutdown() {
  await room.stop();
  server.stop();
  client.close();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

export { app, room };
