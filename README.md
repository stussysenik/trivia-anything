# TriviaRoyale

A realtime multiplayer trivia room — one question, everyone at once, the fastest
correct answer takes the round. Built as a single TypeScript monorepo that ships to
**web, iOS and Android** from the same code, with a pure game engine, an authoritative
Bun server and a Turso-ready database.

> **On the 1:1 request.** This is an independent reimplementation of
> [triviaroyale.io](https://triviaroyale.io) — same game loop, tone, timing and
> editorial layout — written from scratch. The requested REA MCP tool was not
> available in this environment, so the reference site was studied directly (copy,
> phases, timing, scoring, URL structure) and rebuilt rather than copied asset-for-asset.
> It is not affiliated with the original.

## What is here

```
apps/
  app/       Expo Router client — web, iOS, Android (routes in src/app/)
  server/    Bun + Hono HTTP API and the WebSocket room
packages/
  game/      Pure TypeScript: state machines, scoring, answer matching, protocol
  db/        Drizzle schema, libSQL client, queries, migrations, seeds
  ui/        Design tokens + cross-platform primitives
  content/   Questions, blog posts, rules copy, command catalogue
```

| Concern | Choice | Why |
| --- | --- | --- |
| Client | Expo SDK 58, React Native 0.88, Expo Router | One codebase, real native targets, file-based routes |
| Server | Bun + Hono + native WebSocket | Fast to run, no build step, one process for HTTP and sockets |
| Data | Drizzle ORM + libSQL (local file or Turso) | Typed SQL, migrations, serverless-friendly hosted option |
| Engine | Pure reducers with declarative effects | Deterministic rounds, testable without timers or sockets |
| Styling | Token-driven RN styles + UnoCSS web shell | One visual language across platforms; utilities only where the web needs them |

Tachyons was considered and deliberately not added: the design system is token-first,
and UnoCSS covers the few genuinely web-only surfaces (CSS variables, focus rings,
selection, scrollbars, paper grain) without introducing a second styling vocabulary.

## Quick start

```bash
bun install
bun run db:seed       # 61 questions + sample leaderboard (idempotent)
bun run dev           # server :8787, Expo :8081
```

Then open `http://localhost:8081` and press `w` for web, `i` for the iOS simulator or
`a` for Android. The server creates `.data/trivia.db` on first boot and applies its
own migrations; no database setup is required for local development.

| Command | Does |
| --- | --- |
| `bun run dev:server` | Realtime server only (`:8787`) |
| `bun run dev:app` | Expo dev server only |
| `bun run test` | Engine unit tests (`bun test packages/game`) |
| `bun run typecheck` | Every workspace |
| `bun run smoke` | End-to-end socket round against a running server |
| `bun run db:generate` | Generate a migration after a schema change |
| `bun run db:seed` / `db:reset` | Seed / start over with questions only |
| `bun run uno:build` | Regenerate `apps/app/public/uno.css` |
| `bun run verify` | Typecheck + tests + web shell CSS |

### Environment

Copy `.env.example` if you need to override defaults. The app and server both read
ordinary environment variables, and the Expo client reads `EXPO_PUBLIC_API_URL`.

| Variable | Default | Used by |
| --- | --- | --- |
| `PORT` | `8787` | server |
| `DATABASE_URL` | `file:<repo>/.data/trivia.db` | server, db scripts |
| `TURSO_AUTH_TOKEN` | — | server, db scripts |
| `SESSION_SECRET` | dev-only value | server |
| `APP_ORIGINS` | local Expo origins | server CORS |
| `SEED_ON_BOOT` / `SEED_DEMO` | `1` / `1` | server |
| `EXPO_PUBLIC_API_URL` | inferred from the web host | app |

For Turso, set `DATABASE_URL=libsql://…` and `TURSO_AUTH_TOKEN`, then run
`bun run db:migrate`. Nothing else changes: the repository layer talks to libSQL in
both shapes.

## Architecture

### The engine is pure

`packages/game` has no I/O, no timers, no React and no `Date.now()`. Time arrives as
an event field; decisions leave as effects. The server owns the clock and the
database, the client only renders snapshots and sends intents.

```ts
const { state, effects } = reduceRound(state, { type: 'ANSWER', now, playerId, text, streakBefore });
// state.phase === 'reveal', state.winner, effects: [{ type: 'ROUND_SETTLED', … }]
```

This is what makes the core testable in milliseconds and the reconnect story simple:
the client never merges a diff it cannot verify, it replaces its world with a
snapshot.

### Named state machines

Implicit `useState` booleans were promoted to explicit, tested machines:

| Machine | File | States |
| --- | --- | --- |
| Round lifecycle | `packages/game/src/round.ts` | `lobby → question → reveal → cooldown → lobby` |
| Hint ladder | `packages/game/src/hints.ts` | `0..3`, by elapsed time or `/hint` |
| Streak | `packages/game/src/streak.ts` | `none → active(n) → hot → broken(1h)` |
| Connection | `packages/game/src/connection.ts` | `idle → connecting → live ⇄ degraded → reconnecting → offline` |
| Composer | `packages/game/src/composer.ts` | `idle → typing → command/mention → sending → cooldown → error` |
| Session | `packages/game/src/session.ts` | `anonymous → naming → joined → reconnecting` |

Invariants asserted by the 33 engine tests: exactly one phase at a time; `endsAt >
startedAt` for questions; at most one winner and only in `reveal`/`cooldown`; points
always come from `scoreRound`, are `>= 100` and rounded to 10; a streak never drops
except on expiry.

### Scoring

`1000 − 10/second − 50/hint`, floored at 100, multiplied by question difficulty
(easy ×0.5, hard ×1.5), plus a streak bonus from five consecutive wins. The formula
lives in one pure function and the reveal screen explains the result with the same
numbers the server used.

### Realtime protocol

One typed contract in `packages/game/src/protocol.ts`:

- **Client → server**: `message`, `hint`, `start`, `next`, `vote`, `ping`, `subscribe`
- **Server → client**: `snapshot`, `round`, `chat`, `players`, `stats`, `presence`, `pong`, `error`

The server ticks at 250 ms, reduces the round machine, persists settlements, and
broadcasts only when the visible round signature changes. Presence and player panels
are derived from the live socket set, never from client claims.

### Identity

Guest-only, on purpose: joining mints an opaque random token, stores only its SHA-256
hash, and returns it as an httpOnly cookie on web and as a bearer token in
AsyncStorage on native. The socket authenticates on upgrade, including a token query
for native clients where cookies are not shared. No email, no password, no OAuth
dependency for the core loop.

### Client structure

- Routes in `apps/app/src/app/`; everything else outside it.
- Network access is confined to `src/lib/api.ts`, `src/lib/room.tsx` and
  `src/lib/session.tsx`; screens never open a socket or call `fetch` directly.
- Persistence goes through `src/lib/storage.ts` (AsyncStorage on device, localStorage
  on web).
- The room provider wraps the whole app so presence and the current round survive
  navigation, with exponential-backoff reconnect and snapshot recovery.

## Design system

Scandinavian editorial: warm paper, deep green-black in dark mode, a single teal
accent, hairlines instead of shadows, and negative space as the layout. All colour,
spacing, type and motion come from `packages/ui/src/tokens.ts`; screens do not
hard-code hex values or pixel gaps. Display type is tightly tracked, small labels are
uppercase and wide, numbers are tabular. Both themes are first class and checked at
360 px, tablet and desktop widths.

The web shell is intentionally thin: `+html.tsx` sets the document language, fonts,
theme colour and favicon; UnoCSS emits the CSS custom properties, focus-visible ring,
selection, scrollbars and paper texture. React Native components stay independent of
utility classes so the same code runs on iOS and Android.

## Data and sample content

- **Questions:** 61 hand-written questions across categories, with accepted-answer
  variants. Matching is normalised (case, punctuation, accents, articles) — including
  German umlauts before diacritic stripping.
- **Sample leaderboard:** `seedDemoPlayers` generates 12 players and ~2,800 rounds
  (wins and misses) using the real scoring function so a fresh clone opens onto a
  lived-in room. It is clearly sample data; `bun run db:reset` starts over with
  questions only.
- **Chat, votes, reports:** persisted and moderated by command (`/report`); chat is
  rate-limited to one message per 1.5 s and capped at 200 characters.

## Testing

```bash
bun run test     # 33 pure engine tests
bun run verify   # typecheck all six workspaces + tests + web CSS
bun run smoke    # requires the server: real session, real socket, real win
```

The smoke test creates a session over HTTP, connects the same way the client does,
waits for a live question, looks the answer up by prompt (the wire view is
deliberately answer-free), answers it, and asserts the server settled the round in
that player's favour with a valid score. It is intentionally not part of `verify` so
the suite stays hermetic.

## Production notes

- Set `SESSION_SECRET` to a random 32-byte value and `SEED_DEMO=0`.
- Point `DATABASE_URL` at Turso, run `db:migrate`, and keep `SEED_ON_BOOT=1` only if
  you want question upserts on deploy.
- Serve the Expo web export from a CDN and the server behind TLS; set
  `EXPO_PUBLIC_API_URL` to the public API origin and add the web origin to
  `APP_ORIGINS`. WebSocket upgrades need the usual proxy timeouts raised
  (`idleTimeout` is 90 s server-side).
- The server is stateful (in-memory room + socket set). Run a single instance, or add
  a shared presence/round store before scaling horizontally.

## Acknowledgements

The reference game's rules and editorial voice inspired this build. The code, copy,
illustrations and tokens here are original. Built with Expo, Bun, Hono, Drizzle and
libSQL.
