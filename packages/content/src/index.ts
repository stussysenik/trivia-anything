export * from './questions';
export * from './blog';
export * from './rules';

export const SITE = {
  name: 'TriviaRoyale',
  tagline: 'A trivia game that never ends.',
  description:
    'A free multiplayer trivia game that never ends. Be the first to answer and climb the leaderboard.',
  since: 2015,
  room: 'trivia',
  nav: [
    { label: 'Play', href: '/play' },
    { label: 'Leaderboard', href: '/leaderboard' },
    { label: 'How to play', href: '/rules' },
    { label: 'Blog', href: '/blog' },
  ],
  footer: [
    { label: 'How to play', href: '/rules' },
    { label: 'Blog', href: '/blog' },
    { label: 'Leaderboard', href: '/leaderboard' },
    { label: 'Privacy', href: '/privacy' },
  ],
} as const;
