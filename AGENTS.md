# AGENTS.md — working rules for this repository
> Governance: project deltas from the global bases (`~/Desktop/opencode-setup/AGENTS.md` for OpenCode, `~/Desktop/claude-md/CLAUDE.md` for Claude Code); this file wins on conflict. This file is a design decision — propose, quote the diff, wait for yes, then edit.


TriviaRoyale is a realtime multiplayer trivia room: a Bun/Hono WebSocket server, a
Drizzle + libSQL (Turso) database, and an Expo Router client that ships to **web, iOS
and Android from one codebase**. This file is the contract for anyone (human or agent)
changing the code.

## 1. Golden rules

1. **The engine is pure.** `packages/game` has no I/O, no timers, no React, no
   `Date.now()`. Every machine is a `reduce(state, event) -> state` function and every
   side effect is returned as a declarative `Effect`. If you need the wall clock or a
   socket, it belongs in the server room or the client hook, never in the engine.
2. **The server is authoritative.** Clients never decide who won, how many points a
   round is worth, or which question is next. Clients render snapshots and send intents.
3. **Time is data.** Machines take `now` as an event field and return deadlines
   (`endsAt`). This is what makes rounds, reconnects and tests deterministic.
4. **One design system.** All colour, spacing, type and motion comes from
   `packages/ui/src/tokens.ts`. No screen hard-codes a hex value, a pixel gap or a
   font size. If a value is missing, add a token.
5. **Every user-visible string is copy.** Keep it in the screen or in
   `packages/content`; never inline it in three places.
6. **Small commits, often.** See §6.

## 2. Layout

```
apps/
  app/       Expo Router client — web, iOS, Android (routes in src/app/)
  server/    Bun + Hono HTTP API and the WebSocket room
packages/
  game/      Pure TypeScript: state machines, scoring, answer matching, protocol types
  db/        Drizzle schema, libSQL client, queries, migrations, seeds
  ui/        Design tokens + cross-platform primitives (View/Text/Pressable based)
  content/   Questions, blog posts, rules copy, command catalogue
```

Workspaces are Bun workspaces. `packages/*` are consumed as raw TypeScript
(`exports: ./src/index.ts`), so Metro, Bun and `tsc` all read the same source — there is
no build step to go stale.

## 3. Commands

```bash
bun install                 # once
bun run dev                 # server (:8787) + Expo (:8081) together
bun run dev:server          # realtime server only
bun run dev:app             # Expo dev server only (press w / i / a)
bun run test                # engine unit tests (bun test)
bun run typecheck           # every workspace
bun run db:generate         # drizzle-kit generate after a schema change
bun run db:seed             # questions + sample leaderboard (idempotent)
bun run uno:build           # regenerate apps/app/public/uno.css
bun run verify              # typecheck + tests + uno:build (run before committing)
```

Run `bun run verify` before declaring any change finished. A change to the engine
requires a test; a change to a machine requires the invariant table in §5 to still hold.

## 4. Design system rules (Scandinavian / editorial)

- **Negative space is the layout.** Section rhythm comes from `space[7..10]`
  (48–96px). Never crowd; when in doubt, remove a border and add space.
- **Hairlines, not shadows.** `border` colour at 1px for separation. Elevation is
  reserved for floating surfaces (dialogs, the composer) via `shadows.floating`.
- **One accent.** Teal (`primary`) is the only saturated colour in the UI; semantic
  colours (`positive`, `negative`, `warning`) appear only on state, never decoration.
- **Type does the work.** Display sizes get tighter tracking (`tracking.tight`), small
  labels get `tracking.wide` and uppercase. Numbers are always tabular.
- **Both themes are first class.** `light` and `dark` must be legible at AA. Test both
  before shipping a screen.
- **Utilities are for the web shell only.** UnoCSS (see `uno.config.ts`) generates
  `apps/app/public/uno.css`: CSS custom properties from the tokens, the focus ring,
  selection, scrollbars and the decorative paper/grid surfaces used by `+html.tsx` and
  web-only layers. React Native components must not depend on utility classes.

## 5. Implicit state machines — the catalogue

These machines used to be implicit (scattered `useState` booleans, `if (phase === ...)`
chains). They are now explicit, testable and named. Keep this table current; it is the
map an agent needs to change behaviour safely.

| Machine | File | States | Owner |
| --- | --- | --- | --- |
| Round lifecycle | `packages/game/src/round.ts` | `lobby → question → reveal → cooldown → (lobby)` | server (authoritative), mirrored by client |
| Hint ladder | `packages/game/src/hints.ts` | `hints 0..3`, revealed by elapsed time or `/hint` | server |
| Streak | `packages/game/src/streak.ts` | `none → active(n) → hot → broken(1h)` | server (truth), client (display) |
| Connection | `packages/game/src/connection.ts` | `idle → connecting → live ⇄ degraded → reconnecting → offline` | client |
| Composer | `packages/game/src/composer.ts` | `idle → typing → command/mention → sending → cooldown → error` | client |
| Session | `packages/game/src/session.ts` | `anonymous → naming → joined → reconnecting` | client + server |

Invariants (asserted in tests):

- A round is in exactly one phase; `question` always has `endsAt > startedAt`.
- At most one winner per round, and the winner only exists in `reveal`/`cooldown`.
- Points are computed only by `scoreRound`, are always `>= 100`, and are rounded to 10.
- A streak expires after 1h without a win; it never decreases except on expiry.
- Reconnect replays a full snapshot, never a diff the client has to merge blindly.

## 6. Git protocol

- Commit after each coherent step, not at the end of a session.
- Subject: imperative, lower case, ≤ 72 chars, scoped when useful
  (`engine: add hint ladder`, `app: add leaderboard table`).
- Body: **why**, not what. One short paragraph is plenty.
- Never commit `.env`, `*.db`, `.data/`, `node_modules/`, `.expo/`, or `public/uno.css`
  build output is committed on purpose (it is served statically) — regenerate it with
  `bun run uno:build` and include it in the same commit as the change that needed it.
- Do not rewrite pushed history; do not commit generated `ios/` or `android/` folders.

## 7. Adding a feature

1. Model it: which machine gains a state, or does a new machine exist? Update §5.
2. Put the logic in `packages/game` with a test.
3. Expose it through the protocol (`packages/game/src/protocol.ts`) and the server room.
4. Render it in the client from the snapshot — no client-side guessing.
5. `bun run verify`, then commit.

## 8. Client rules (Expo)

- Routes live in `apps/app/src/app/`; anything else lives outside it.
- Use `@/` for app-local imports and `@trivia/*` for workspace packages.
- Every screen must work at 360px wide, on a tablet, and on a desktop browser.
- Network access goes through `src/lib/api.ts` and `src/lib/room.ts`; screens never
  call `fetch` or `WebSocket` directly.
- Persistence is `src/lib/storage.ts` (AsyncStorage on device, localStorage on web).
- Web-only DOM belongs in `+html.tsx` or a `*.web.tsx` file.
