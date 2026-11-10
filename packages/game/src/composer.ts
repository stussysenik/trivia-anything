import { CHAT_COOLDOWN_MS, CHAT_MAX_LENGTH } from './timing';

/**
 * Composer machine. The chat input is the only control in the game, so its states
 * are worth being explicit about: idle, typing, command palette, mention palette,
 * sending, rate-limited cooldown, error.
 */

export interface CommandDef {
  name: string;
  aliases: string[];
  help: string;
  /** Commands that produce a chat message and are rate limited. */
  args?: string;
}

export const COMMANDS: CommandDef[] = [
  { name: 'help', aliases: ['commands'], help: 'List the commands.' },
  { name: 'rules', aliases: [], help: 'Read the rules.' },
  { name: 'start', aliases: [], help: "Start the game when it's paused." },
  { name: 'hint', aliases: ['h'], help: 'Reveal a hint, where hints are manual.' },
  { name: 'next', aliases: ['n'], help: 'Skip the wait between rounds on a streak.' },
  { name: 'vote', aliases: ['v'], help: 'Rate the last question: /vote up or /vote down.', args: 'up|down' },
  { name: 'report', aliases: [], help: 'Report the last question or a player.', args: '@name' },
];

export type ComposerStatus = 'idle' | 'sending' | 'cooldown' | 'error';
export type ComposerMode = 'idle' | 'command' | 'mention';

export interface ComposerState {
  value: string;
  mode: ComposerMode;
  query: string;
  matches: string[];
  selected: number;
  status: ComposerStatus;
  cooldownUntil: number;
  error: string | null;
  lastSentAt: number | null;
}

export type ComposerEvent =
  | { type: 'INPUT'; value: string; now: number }
  | { type: 'MOVE'; delta: number }
  | { type: 'SELECT'; index: number }
  | { type: 'ACCEPT' }
  | { type: 'SUBMIT'; now: number }
  | { type: 'SENT'; now: number }
  | { type: 'FAILED'; message: string }
  | { type: 'TICK'; now: number }
  | { type: 'CLEAR' };

export const createComposer = (): ComposerState => ({
  value: '',
  mode: 'idle',
  query: '',
  matches: [],
  selected: 0,
  status: 'idle',
  cooldownUntil: 0,
  error: null,
  lastSentAt: null,
});

export function filterCommands(query: string): CommandDef[] {
  const needle = query.toLowerCase();
  if (!needle) return COMMANDS;
  return COMMANDS.filter(
    (command) =>
      command.name.startsWith(needle) ||
      command.aliases.some((alias) => alias.startsWith(needle)),
  );
}

export function filterMentions(query: string, names: string[]): string[] {
  const needle = query.toLowerCase();
  return names
    .filter((name) => name.toLowerCase().startsWith(needle))
    .slice(0, 6);
}

/** Detect the palette a value opens: `/cmd`, `@name`, or nothing. */
export function detectMode(value: string): { mode: ComposerMode; query: string } {
  const command = /^\/([a-z]*)$/i.exec(value);
  if (command) return { mode: 'command', query: command[1] ?? '' };
  const mention = /(?:^|\s)@([\w-]*)$/.exec(value);
  if (mention) return { mode: 'mention', query: mention[1] ?? '' };
  return { mode: 'idle', query: '' };
}

export function canSubmit(state: ComposerState, now: number): boolean {
  if (!state.value.trim()) return false;
  if (state.value.length > CHAT_MAX_LENGTH) return false;
  if (state.status === 'sending') return false;
  return !(state.status === 'cooldown' && now < state.cooldownUntil);
}

export function reduceComposer(
  state: ComposerState,
  event: ComposerEvent,
  names: string[] = [],
): ComposerState {
  switch (event.type) {
    case 'INPUT': {
      const value = event.value.slice(0, CHAT_MAX_LENGTH);
      const { mode, query } = detectMode(value);
      const matches =
        mode === 'command'
          ? filterCommands(query).map((command) => command.name)
          : mode === 'mention'
            ? filterMentions(query, names)
            : [];
      return {
        ...state,
        value,
        mode,
        query,
        matches,
        selected: 0,
        status: state.status === 'cooldown' && event.now >= state.cooldownUntil ? 'idle' : state.status,
        error: null,
      };
    }
    case 'MOVE': {
      if (!state.matches.length) return state;
      const size = state.matches.length;
      const selected = (state.selected + event.delta + size) % size;
      return { ...state, selected };
    }
    case 'SELECT':
      return { ...state, selected: Math.max(0, event.index) };
    case 'ACCEPT': {
      const choice = state.matches[state.selected];
      if (!choice) return state;
      if (state.mode === 'command') {
        const command = COMMANDS.find((entry) => entry.name === choice);
        const nextValue = command?.args ? `/${choice} ` : `/${choice}`;
        return { ...state, value: nextValue, mode: 'idle', query: '', matches: [], selected: 0 };
      }
      const replaced = state.value.replace(/@([\w-]*)$/, `@${choice} `);
      return { ...state, value: replaced, mode: 'idle', query: '', matches: [], selected: 0 };
    }
    case 'SUBMIT': {
      if (!canSubmit(state, event.now)) return state;
      return { ...state, status: 'sending', error: null };
    }
    case 'SENT':
      return {
        ...state,
        value: '',
        mode: 'idle',
        query: '',
        matches: [],
        selected: 0,
        status: 'cooldown',
        cooldownUntil: event.now + CHAT_COOLDOWN_MS,
        lastSentAt: event.now,
        error: null,
      };
    case 'FAILED':
      return { ...state, status: 'error', error: event.message };
    case 'TICK':
      if (state.status === 'cooldown' && event.now >= state.cooldownUntil) {
        return { ...state, status: 'idle' };
      }
      return state;
    case 'CLEAR':
      return createComposer();
    default:
      return state;
  }
}

/** Milliseconds until the composer accepts the next message. */
export function cooldownRemaining(state: ComposerState, now: number): number {
  if (state.status !== 'cooldown') return 0;
  return Math.max(0, state.cooldownUntil - now);
}
