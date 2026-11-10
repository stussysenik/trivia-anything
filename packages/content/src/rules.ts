/** Rules copy, kept as data so the screen can be a layout rather than a wall of JSX. */

export interface RuleStep {
  title: string;
  body: string;
}

export const HOW_TO_PLAY: RuleStep[] = [
  {
    title: 'Read the question',
    body: 'Everyone in the room gets the same question at the same time, with 45 seconds to answer.',
  },
  {
    title: 'Type your answer',
    body: "The game is a chat: type your answer and send it. Capitals, accents and punctuation don't matter.",
  },
  {
    title: 'Be the fastest',
    body: 'The first correct answer wins the round. The faster you are, the more points you get. Hints appear over time, but each one costs points.',
  },
  {
    title: 'Keep your streak',
    body: "Win rounds in a row for a streak bonus, or break someone else's streak to take theirs.",
  },
];

export const RULES = {
  answering: [
    "Capitals, accents and punctuation don't matter, and umlauts can be written either way: “Müller”, “Muller” and “Mueller” all count.",
    'A leading “the” is optional: “Beatles” answers “The Beatles”.',
    "Sentences count too: “I think it's Paris” answers “Paris”.",
    'Some questions ask for several things, such as both names of a duo. Then one message needs all of them, in any order.',
    "One answer per message: a message that lists other answers besides the right one, like “oxygen helium carbon”, doesn't count.",
  ],
  hints: [
    'Every 10 seconds without a correct answer, a hint reveals some of the answer’s letters, up to 3 hints.',
    'Each hint that was shown costs the winner 50 points.',
  ],
  points: [
    { label: 'To start with', value: '1000' },
    { label: 'Every second until the answer', value: '−10' },
    { label: 'Every hint shown', value: '−50' },
    { label: 'At least', value: '100' },
    { label: 'Easy question (more than 80% solve it)', value: '× 0.5' },
    { label: 'Hard question (less than 20% solve it)', value: '× 1.5' },
  ],
  streaks: [
    'Every round you win in a row adds to your streak.',
    'From 5 wins in a row, each round you win earns 100 bonus points, and 100 more for every further 5 wins.',
    "Win the round that ends someone else's streak and you get their streak bonus once.",
    'A streak ends after 1 hour without a win.',
  ],
  fairPlay: [
    "No looking up answers: this isn't a contest of who searches fastest.",
    'One account per person.',
    'Be nice, and welcome new players. Rude players get banned.',
    'Found a wrong question? Vote it down or report it after the round, or use /report.',
  ],
};

export const PRIVACY_SECTIONS = [
  {
    title: 'What we store',
    body: 'Your chosen name, the rounds you answer, the points you earn, and the messages you send in the room. No email address is required to play.',
  },
  {
    title: 'Cookies',
    body: 'One session cookie keeps you signed in to the room. It is httpOnly, same-site, and lasts for six months. There are no advertising cookies.',
  },
  {
    title: 'Deleting your data',
    body: 'Ask in the room or open an issue and your player record, rounds and messages will be removed within seven days.',
  },
];
