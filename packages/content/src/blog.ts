export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  author: string;
  excerpt: string;
  readingMinutes: number;
  body: Array<{ kind: 'p' | 'h2'; text: string }>;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'v3',
    title: 'TriviaRoyale 3.0 is here',
    date: '2026-11-06',
    author: 'TriviaRoyale',
    readingMinutes: 4,
    excerpt:
      'A complete rebuild of TriviaRoyale: faster, made for phones, with new leaderboards, better chat and fairer scoring on the way.',
    body: [
      {
        kind: 'p',
        text: 'The room has been rebuilt from the ground up. The rules are the same — one question, everyone at once, first correct answer wins — but everything around them is new.',
      },
      { kind: 'h2', text: 'Made for phones first' },
      {
        kind: 'p',
        text: 'The stage, the chat and the composer are laid out for a thumb. On a wide screen the room opens up into two columns; on a phone it becomes one continuous column with the answer field always within reach.',
      },
      { kind: 'h2', text: 'A quieter design' },
      {
        kind: 'p',
        text: 'Fewer boxes, more space, one accent colour. The question is the largest thing on the screen, and the clock lives at the edge of the stage instead of shouting at you. Dark mode was redrawn rather than inverted.',
      },
      { kind: 'h2', text: 'Leaderboards that mean something' },
      {
        kind: 'p',
        text: 'Day, week, month, year and all time. Every round is stored, so the numbers on a player page are the same numbers the game uses — not a nightly export.',
      },
      { kind: 'h2', text: 'What comes next' },
      {
        kind: 'p',
        text: 'Rooms with friends, a fair-play pass on scoring, and a public question review queue. Until then: the room is open, and your name is waiting.',
      },
    ],
  },
  {
    slug: 'relaunch',
    title: 'Relaunching TriviaRoyale',
    date: '2022-02-22',
    author: 'TriviaRoyale',
    readingMinutes: 2,
    excerpt:
      "After months of development, we're proud to present TriviaRoyale 2.0 in a fresh design with a ton of new features in the pipeline!",
    body: [
      {
        kind: 'p',
        text: 'TriviaRoyale started in 2015 as an experiment: what if a trivia game felt like a chat room? Seven years later the room is still open, and it needed a new coat of paint.',
      },
      {
        kind: 'p',
        text: '2.0 brings a proper mobile layout, hints that arrive over time, streaks, and leaderboards for every period. The soul of the game is unchanged — the fastest correct answer wins the round.',
      },
      {
        kind: 'p',
        text: 'Thank you to everyone who has played a round, reported a wrong answer, or said good morning in the chat. See you in the room.',
      },
    ],
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
