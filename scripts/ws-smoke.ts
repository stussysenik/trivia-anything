/**
 * End-to-end smoke test for the realtime room.
 *
 * Creates a real session over HTTP, connects the socket the same way the app does,
 * waits for a live question, looks its answer up by prompt (the wire view is
 * deliberately answer-free) and answers it. Then it asserts the server awarded the
 * round to this player with a valid score.
 *
 *   bun scripts/ws-smoke.ts
 */
import { createDatabase, listQuestions } from '@trivia/db';

const API = process.env.API_URL ?? 'http://localhost:8787';
const WS = API.replace(/^http/, 'ws') + '/ws';

const name = `Smoke${Math.floor(Math.random() * 9000) + 1000}`;
const res = await fetch(`${API}/api/session`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name }),
});
if (!res.ok) {
  console.error('Session failed', res.status, await res.text());
  process.exit(1);
}
const { token, player } = (await res.json()) as { token: string; player: { id: string; name: string } };
console.log(`session  ${player.name} (${player.id})`);

const { db, client } = createDatabase();
const questions = await listQuestions(db);

interface RoundView {
  phase: string;
  prompt: string | null;
  winner: { playerId: string; points: number } | null;
}

const socket = new WebSocket(`${WS}?token=${encodeURIComponent(token)}`);
let answered = false;
let sawWinner = false;
let result = 1;

const timer = setTimeout(() => {
  console.error('Timed out without a verified win.');
  finish();
}, 60_000);

function finish() {
  clearTimeout(timer);
  try {
    socket.close();
  } catch {}
  client.close();
  process.exit(result);
}

socket.addEventListener('open', () => {
  console.log('socket   open');
});

socket.addEventListener('message', (event) => {
  const payload = JSON.parse(String(event.data)) as
    | { type: 'snapshot'; snapshot: { round: RoundView } }
    | { type: 'round'; round: RoundView }
    | { type: 'error'; message: string };

  if (payload.type === 'error') console.log('error    ', payload.message);

  if (payload.type === 'snapshot') {
    console.log(`snapshot phase=${payload.snapshot.round.phase}`);
    if (payload.snapshot.round.phase === 'question') void answer(payload.snapshot.round.prompt);
  }

  if (payload.type === 'round') {
    if (payload.round.phase === 'question') void answer(payload.round.prompt);
    if (payload.round.phase === 'reveal') {
      if (payload.round.winner?.playerId === player.id) {
        sawWinner = true;
        console.log(`verified win: ${payload.round.winner.points} points for ${player.name}`);
        result = 0;
      } else {
        console.error('Round revealed without this player as winner:', payload.round.winner);
      }
      finish();
    }
  }
});

socket.addEventListener('close', () => {
  if (!sawWinner) console.error('Socket closed before verification.');
});

socket.addEventListener('error', (error) => {
  console.error('socket error', error);
});

async function answer(prompt: string | null) {
  if (answered || !prompt) return;
  answered = true;
  const question = questions.find((entry) => entry.prompt === prompt);
  if (!question) {
    console.error('Question not found in database:', prompt);
    result = 1;
    finish();
    return;
  }
  await new Promise((resolve) => setTimeout(resolve, 400));
  console.log(`answer   "${question.answer}" for "${prompt.slice(0, 48)}"`);
  socket.send(JSON.stringify({ type: 'message', text: question.answer }));
}
