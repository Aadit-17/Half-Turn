// B. Progressing through a mid block (docs/moments-catalogue.md).
// Opponent numbers follow the engine's shape tables (on our right: them 2, 4, 7, and 6 or 10), so
// markers stay on their side once the AI takes over; where the research names another number, the role wins.
import type { MomentDef, R, Who } from '../moments';

/**
 * Keeps a player around a spot for several seconds (the AI would otherwise pull him back to his
 * shape). A range for x picks a fresh depth on every leg, so how high he holds varies.
 */
const hold = (who: Who, x: R, z: number, at = 0) => {
  const leg = (d: number): R => (typeof x === 'number' ? x + d : [x[0], x[1]]);
  return { who, at, to: [[leg(-2), z], [leg(2), z], [leg(-2), z], [leg(2), z]], speed: 1.2 } as const;
};
/** Keeps a player (placed at x, z) on that spot for `secs`, then hands him back to the AI. */
const stay = (who: Who, x: number, z: number, secs: number) => ({ who, at: 0, to: [[x + 1.5 + secs * 0.5, z]] as const, speed: 0.5 });

export const midBlock: readonly MomentDef[] = [
  {
    id: 'pocket-cb-steps-or-not',
    kind: 'progression',
    title: 'The Pocket',
    brief: 'You have found the pocket behind their midfield line and the centre-back drills it into you. Their nearest centre-back has a decision to make as the ball travels.',
    passes: [1, 2],
    shape: { them: '442', block: 'mid' },
    ball: [-12, 6],
    me: [[11, 13], [7, 9]],
    service: { from: 'us4', at: 0.9 },
    place: [
      { who: 'us9', at: [22, 0] },
      { who: 'us7', at: [18, 28] },
      { who: 'us10', at: [10, -10] },
      { who: 'them4', at: [22, 7] },
      { who: 'them6', at: [4, 6] },
    ],
    runs: [
      // Their centre-back steps out to meet you, or barely moves off his line.
      { who: 'them4', at: 1.2, to: [[[13, 20], [6, 8]]], speed: 6.5 },
      { who: 'us9', at: [2.3, 2.7], to: [[36, [2, 6]]], speed: 7.6 },
      hold('us7', 18, 28),
    ],
    press: [{ who: 'them6', at: [2.6, 3.2] }],
  },
  {
    id: 'inverted-8-drifts-wide',
    kind: 'progression',
    title: 'Drift Wide',
    brief: 'The middle is jammed, so you have drifted out to the touchline while the winger comes inside. Your full-back finds you and theirs has to choose between you and the winger.',
    passes: [1, 2],
    shape: { them: '442', block: 'mid' },
    ball: [-14, 28],
    me: [[1, 3], [24, 26]],
    meVel: [0.5, 3],
    service: { from: 'us2', at: 1.2 },
    place: [
      { who: 'us7', at: [10, 15] },
      { who: 'us9', at: [20, 2] },
      { who: 'them2', at: [14, 22] },
      { who: 'them7', at: [-5, 26] },
    ],
    runs: [
      // The winger has come inside, between their lines.
      hold('us7', 10, 15),
      stay('them7', -5, 26, 2.4),
      { who: 'us9', at: 2.0, to: [[34, 12]], speed: 7.4 },
      // Their full-back jumps to you, or stays with the winger.
      { who: 'them2', at: 1.3, to: [[[6, 13], [17, 22]]], speed: 6.5 },
    ],
    press: [{ who: 'them7', at: [3.2, 3.8] }],
  },
  {
    id: 'diagonal-split-pass',
    kind: 'progression',
    title: 'The Diagonal Split',
    brief: 'You are in the half-space, facing forward with a yard of time. The 9 is marked tight and their block is starting to slide across.',
    passes: 1,
    shape: { them: '4231', block: 'mid' },
    ball: [-2, 13],
    me: [[-3, -1], [12, 14]],
    service: { onBall: true },
    place: [
      { who: 'us10', at: [12, -12] },
      { who: 'us9', at: [20, 0] },
      { who: 'us7', at: [12, 28] },
      { who: 'them6', at: [6, 5] },
      { who: 'them8', at: [6, -4] },
      { who: 'them11', at: [4, -18] },
      { who: 'them9', at: [12, 12] },
    ],
    runs: [
      hold('us10', 12, -12),
      hold('them6', 7, 6),
      // The gap between their 8 and far winger closes as the block shifts.
      { who: 'them11', at: [1.8, 3], to: [[8, -11]], speed: 5 },
    ],
    press: [{ who: 'them9', at: [1.4, 1.8] }],
  },
  {
    id: 'blindside-third-man-run',
    kind: 'progression',
    title: 'The Ghost',
    brief: 'The 6 is about to play into the 9, who has dropped short. Your marker is watching the ball, not you.',
    passes: [1, 2],
    shape: { them: '442', block: 'mid' },
    ball: [-14, 0],
    me: [[-5, -3], [9, 11]],
    service: {
      chain: [
        { from: 'us6', to: 'us9', at: 0.8 },
        { from: 'us9', to: 'me', at: [2.0, 2.3] },
      ],
    },
    place: [
      { who: 'us9', at: [16, 1] },
      { who: 'us7', at: [20, 28] },
      { who: 'us10', at: [14, -12] },
      { who: 'us2', at: [[-8, 4], 30] },
      { who: 'us3', at: [[-8, 2], -30] },
      { who: 'them6', at: [[1.5, 2.5], [-1, 1]], rel: 'me' },
      { who: 'them4', at: [20, 3] },
    ],
    runs: [
      { who: 'us9', at: 0, to: [[10, 2]], speed: 6 },
      { who: 'them4', at: 0.6, to: [[13, 2]], speed: 5 },
      { who: 'us7', at: 2.4, to: [[38, 18]], speed: 7.6 },
      // Full-backs high and wide, as they would be against a settled block.
      hold('us2', [-8, 4], 30),
      hold('us3', [-8, 2], -30),
    ],
    press: [{ who: 'them6', at: [3.2, 3.6] }],
  },
  {
    id: 'the-dummy',
    kind: 'progression',
    title: 'Let It Run',
    brief: 'Your full-back drives a pass infield toward you with their midfielder tight behind you, and the 10 is a few metres beyond you, unmarked. A dummy is on.',
    passes: [1, 2],
    shape: { them: '442', block: 'mid' },
    ball: [0, 28],
    me: [[7, 9], [11, 13]],
    service: { from: 'us2', at: 0.8 },
    place: [
      // In the path of the pass beyond you, so letting it run finds him.
      { who: 'us10', at: [[5, 6], [-9, -7]], rel: 'me' },
      { who: 'us9', at: [26, 0] },
      { who: 'them6', at: [[1.2, 1.8], [0.4, 1.0]], rel: 'me' },
      { who: 'them8', at: [20, -4] },
      { who: 'them7', at: [4, 24] },
    ],
    // Their other midfielder is 8 m off the 10 and only closes later; their wide man stays wide.
    runs: [hold('us10', 14, 4), stay('them8', 20, -4, 2.4), stay('them7', 4, 24, 3)],
    press: [
      { who: 'them6', at: [1.9, 2.3] },
      { who: 'them8', at: [2.4, 3] },
    ],
  },
  {
    id: 'nothing-on-recycle',
    kind: 'progression',
    title: 'Nothing On',
    brief: 'You receive in the half-space against a compact block that has shifted across to your side. The 9 is marked, the winger has two men on him and their midfielder is closing from behind.',
    passes: [1, 3],
    shape: { them: '442', block: 'mid' },
    ball: [-8, 2],
    me: [[3, 5], [11, 13]],
    service: { from: 'us6', at: 0.7 },
    place: [
      { who: 'us5', at: [-20, -10] },
      { who: 'us3', at: [-2, -30] },
      { who: 'us9', at: [22, 4] },
      { who: 'us7', at: [16, 28] },
      { who: 'them4', at: [24, 5] },
      { who: 'them2', at: [20, 26] },
      { who: 'them7', at: [12, 26] },
      { who: 'them6', at: [[2, 3], [-1, 1]], rel: 'me' },
      { who: 'them8', at: [10, 4] },
      { who: 'them11', at: [8, -8] },
    ],
    runs: [
      hold('us3', -2, -30),
      hold('them7', 14, 25),
      hold('them2', 19, 27),
      hold('them8', 9, 3),
    ],
    press: [{ who: 'them6', at: [1.6, 2.0] }],
  },
  {
    id: '2v1-with-the-overlap',
    kind: 'progression',
    title: 'Two Against One',
    brief: 'You are on the ball in the wide channel facing their full-back, and your full-back is overlapping round you. It is two against one on the flank.',
    passes: [1, 2],
    shape: { them: '442', block: 'mid' },
    ball: [10, 20],
    me: [[9, 11], [19, 21]],
    service: { onBall: true },
    place: [
      { who: 'us2', at: [-2, 28] },
      { who: 'us7', at: [22, 12] },
      { who: 'us9', at: [28, 2] },
      { who: 'them2', at: [20, 24] },
      { who: 'them7', at: [-4, 27] },
    ],
    runs: [
      { who: 'us2', at: [0.5, 1.0], to: [[26, 31]], speed: 7.6 },
      hold('us7', 22, 12),
      { who: 'them7', at: 0.9, to: [[24, 30]], speed: 6.6 },
    ],
    // Their full-back steps to you at a random moment, or sits off to cover the overlap.
    press: [{ who: 'them2', at: [1.5, 3.5] }],
  },
  {
    id: 'one-two-round-the-six',
    kind: 'progression',
    title: 'Give and Go',
    brief: 'You are on the ball centrally and their 6 is stepping out to meet you. The 9 has dropped in front of their centre-backs with his back to goal.',
    passes: [2, 3],
    shape: { them: '442', block: 'mid' },
    ball: [0, 6],
    me: [[-1, 1], [5, 7]],
    service: { onBall: true },
    place: [
      { who: 'us9', at: [14, 2] },
      { who: 'us7', at: [20, 28] },
      { who: 'us10', at: [16, -10] },
      { who: 'them6', at: [8, 4] },
      { who: 'them4', at: [16, 2] },
    ],
    runs: [hold('us9', 14, 2)],
    press: [{ who: 'them6', at: 0.5 }],
  },
  {
    id: 'feet-or-behind',
    kind: 'progression',
    title: 'Feet or Behind',
    brief: 'Their block sits on halfway but their back line is high, with a lot of grass behind it. The 9 is checking short and the winger on your side is on the move.',
    passes: 1,
    shape: { them: '442', block: 'mid' },
    ball: [-9, 8],
    me: [[-10, -8], [7, 9]],
    service: { onBall: true },
    place: [
      { who: 'us9', at: [13, 0] },
      { who: 'us7', at: [12, 26] },
      { who: 'them4', at: [15, 1.5] },
      { who: 'them10', at: [-10, 1.5] },
      { who: 'them9', at: [[2.5, 3.5], [-1.5, -0.5]], rel: 'me' },
      { who: 'them5', at: [15, -7] },
      { who: 'them2', at: [13, 22] },
      { who: 'them3', at: [13, -22] },
    ],
    runs: [
      { who: 'us9', at: 0, to: [[8, 0]], speed: 6 },
      // Their centre-back follows the 9 tight, or lets him go.
      { who: 'them4', at: 0.2, to: [[[9.5, 15], 1]], speed: 6 },
      { who: 'us7', at: [0.2, 0.8], to: [[34, 16]], speed: 7.8 },
      // Their other striker screens our 6, so the sideways ball isn't free.
      hold('them10', -9, 1),
      hold('them5', 14, -6),
      hold('them2', 13, 20),
    ],
    press: [{ who: 'them9', at: [0.8, 1.2] }],
  },
];
