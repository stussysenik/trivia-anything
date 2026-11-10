# TriviaRoyale

A realtime multiplayer trivia room — one question, everyone at once, the fastest correct answer takes the round. Built as a single TypeScript monorepo that ships to ​​**web, iOS and Android** from the same code, with a pure game engine, an authoritative Bun server and a Turso-ready database.

> This is an independent reimplementation of triviaroyale.io — same game loop, tone, timing and editorial layout — written from scratch. It is not affiliated with the original.
## Concerns & Choices

| Concern | Choice | Why |
| --- | --- | --- |
| **Client** | Expo SDK 58, React Native 0.88, Expo Router | One codebase, real native targets, file-based routes |
| **Server** | Bun + Hono + native WebSocket | Fast to run, no build step, one process for HTTP and sockets |
| **Data** | Drizzle ORM + libSQL (local file or Turso) | Typed SQL, migrations, serverless-friendly hosted option |
| **Engine** | Pure reducers with declarative effects | Deterministic rounds, testable without timers or sockets |
| **Styling** | Token-driven RN styles + UnoCSS web shell | One visual language across platforms; utilities only where the web needs them |

## Quick start

```bash
bun install
bun run db:seed       # 61 questions + sample leaderboard (idempotent)
bun run dev           # server :8787, Expo :8081
```

Then open `http://localhost:8081` and press `w` for web, `i` for the iOS simulator or `a` for Android. The server creates `.data/trivia.db` on first boot and applies its own migrations; no database setup is required for local development.

### Available commands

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
| ## Environment

Copy `.env.example` if you need to override defaults. The app and server both read ordinary environment variables, and the Expo client reads `EXPO_PUBLIC_API_URL`.

| Variable | Default | Used by |
| --- | --- | --- |
| `PORT` | `8787` | server |
| `DATABASE_URL` | `file:<repo>/.data/trivia.db` | server, db scripts |
| `TURSO_AUTH_TOKEN` | — | server, db scripts |
| `SESSION_SECRET` | dev-only value | server |
## Design system — Scandinavian editorial

- **Negative space is the layout.** Section rhythm comes from `space[7..10]` (48–96px). Never crowd; when in doubt, remove a border and add space.
- **Hairlines, not shadows.** `border` colour at 1px for separation. Elevation is reserved for floating surfaces (dialogs, the composer) via `shadows.floating`.
- **One accent.** Teal (`primary`) is the only saturated colour in the UI; semantic colours (`positive`, `negative`, `warning`) appear only on state, never decoration.
- **Type does the work.** Display sizes get tighter tracking (`tracking.tight`), small labels get `tracking.wide` and uppercase. Numbers are always tabular.
- **Both themes are first class.** `light` and `dark` must be legible at AA. Test both before shipping a screen.
- **Utilities are for the web shell only.** UnoCSS generates `apps/app/public/uno.css`: CSS custom properties from the tokens, the focus ring, selection, scrollbars and the decorative paper/grid surfaces used by `+html.tsx` and web-only layers. React Native components must not depend on utility classes.

### Data and sample content

- **Questions:** 61 hand-written questions across categories, with accepted-answer variants. Matching is normalised (case, punctuation, accents, articles) — including German umlauts before diacritic stripping.
- **Sample leaderboard:** `seedDemoPlayers` generates 12 players and ~2,800 rounds (wins and misses) using the real scoring function so a fresh clone opens onto a lived-in room. It is clearly sample data; `bun run db:reset` starts over with questions only.
## Testing

```bash
bun run test     # 33 pure engine tests
bun run verify   # typecheck all six workspaces + tests + web CSS
bun run smoke    # requires the server: real session, real socket, real win
```

## Adding a feature

1. **Model it:** Which machine gains a state, or does a new machine exist? Update the catalogue in `AGENTS.md` §5.
2. **Put the logic in `packages/game`** with a test.
3. **Expose it through the protocol** (`packages/game/src/protocol.ts`) and the server room.
4. **Render it in the client** from the snapshot — no client-side guessing.
## Production notes

- Set `SESSION_SECRET` to a random 32-byte value and `SEED_DEMO=0`.
- Point `DATABASE_URL` at Turso, run `db:migrate`, and keep `SEED_ON_BOOT=1` only if you want question upserts on deploy.
- Serve the Expo web export from a CDN and the server behind TLS; set `EXPO_PUBLIC_API_URL` to the public API origin and add the web origin to `APP_ORIGINS`. WebSocket upgrades need the usual proxy timeouts raised (`idleTimeout` is 90 s server-side).
## Acknowledgements

The reference game's rules and editorial voice inspired this build. The code, copy, illustrations and tokens here are original. Built with Expo, Bun, Hono, Drizzle and libSQL.
## CLIENTS

### Web

- Routes live in `apps/app/src/app/`; everything else lives outside it.
- Use `@/` for app-local imports and `@trivia/*` for workspace packages.
- Every screen must work at 360px wide, on a tablet, and on a desktop browser.
- Network access goes through `src/lib/api.ts`, `src/lib/room.ts` and `src/lib/session.tsx`; screens never call `fetch` or `WebSocket` directly.
- Persistence is `src/lib/storage.ts` (AsyncStorage on device, localStorage on web).
- Web-only DOM belongs in `+html.tsx` or a `*.web.tsx` file.

### Design system

- Scandinavian editorial: warm paper, deep green-black in dark mode, a single teal accent, hairlines instead of shadows, and negative space as the layout.
- All colour, spacing, type and motion come from `packages/ui/src/tokens.ts`; screens do not hard-code hex values or pixel gaps.
- Display type is tightly tracked, small labels are uppercase and wide, numbers are tabular.
- ## ROOM

The game runs through a deterministic lifecycle:

```
lobby → question (45s) → reveal (9s) → cooldown (4s) → lobby
```

During `question`:
- Players submit answers via chat
- First correct answer wins the round
- Hints automatically reveal letters every 10s (up to 3)
- `/hint` can be used to reveal a hint manually (costs 50 points from the winner's score)
- `/skip` can be used after a streak of 5 to skip the wait

During `reveal`:
- The mask fades showing revealed letters
- The answer is displayed after the reveal ends

During `cooldown`:
- Points are awarded based on speed and streaks
- Streak tracking continues (win within 1h continues streak, otherwise resets)
## PROTOCOL

The wire protocol is the single source of truth between server and client. See `packages/game/src/protocol.ts` for all event types. The server emits: `snapshot`, `round`, `chat`, `players`, `stats`, `presence`, `pong`, `error`. ## WIRE EVENTS (Client → Server)

- `message` - Chat message
- `ping` - Keep-alive
- `hint` - Request a hint
- `start` - Start a new round (host only)
- `next` - Skip to next round (streak ≥ 5)
- `vote up/down` - Rate a question
## ROOM EVENTS (Server → Client)

- `snapshot` - Full room state (sent on connect, every round transition)
- `round` - Round state update with server clock
- `chat` - Chat message
- `players` - Player list update
- `stats` - Room statistics
- `presence` - Online count update
- `pong` - Latency measurement
- `error` - Error message
