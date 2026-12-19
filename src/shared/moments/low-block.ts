// C. Settled possession against a low block (docs/moments-catalogue.md).
// Two engine habits shape these entries. A placed player drifts back to his formation spot unless
// he has a run, so slow runs (speed 1 to 2.5) stand in for "holds his position" or "creeps in".
// And a teammate who receives inside 26 m of goal shoots, so wall passes near the box are chain
// steps: that player is scripted to give it straight back to you when you play it into him.
import type { MomentDef } from '../moments';

type Place = NonNullable<MomentDef['place']>[number];

/** Our rest defence for settled attacks: centre-backs near halfway, the 6 behind the ball. */
const rest = (sixX: number): Place[] => [
  { who: 'us4', at: [[2, 6], [8, 12]] },
  { who: 'us5', at: [[2, 6], [-12, -8]] },
  { who: 'us6', at: [[sixX - 2, sixX + 1], [-2, 3]] },
];

export const lowBlock: readonly MomentDef[] = [
  {
    id: 'underlap-and-cutback',
    kind: 'lowblock',
    title: 'The Underlap',
    brief: 'The 6 rolls it to you outside their box. Your winger is hugging the touchline with their wing-back tight on him, and between that wing-back and their centre-back there is a channel nobody is guarding.',
    passes: [2, 3],
    shape: { them: '541', block: 'low' },
    ball: [[21, 23], [9, 11]],
    me: [[25, 27], [13, 15]],
    // The 6 gives it to you; the winger returns first time into the channel once you give it to him.
    service: {
      chain: [
        { from: 'us6', to: 'me', at: 0.2 },
        { from: 'us7', to: 'me', at: 1.2 },
      ],
    },
    place: [
      { who: 'us4', at: [[2, 6], [8, 12]] },
      { who: 'us5', at: [[2, 6], [-12, -8]] },
      { who: 'us7', at: [[31, 33], [27, 29]] },
      { who: 'them2', at: [[33, 34.5], [25.5, 26.5]] },
      { who: 'us9', at: [[40, 42], [1, 4]] },
      { who: 'us10', at: [[30, 33], [-3, 1]] },
      { who: 'us11', at: [[39, 41], [-16, -12]] },
      { who: 'us2', at: [[22, 25], [28, 31]] },
      { who: 'us3', at: [[8, 12], [-28, -24]] },
    ],
    runs: [
      { who: 'us7', at: 0, to: [[40, [28, 29]]], speed: 0.8 },
      { who: 'them2', at: 0, to: [[40, [26, 27]]], speed: 0.8 },
      { who: 'us9', at: [1.6, 2.2], to: [[47, 4]], speed: 6.5 },
      { who: 'us11', at: 0, to: [[46, -10]], speed: 2.5 },
      { who: 'us10', at: 0, to: [[41, [-1, 2]]], speed: 2.4 },
    ],
  },
  {
    id: 'half-space-whipped-ball',
    kind: 'lowblock',
    title: 'The De Bruyne Zone',
    brief: 'Your right-back finds you in the right half-space, 25 metres out. Their back line is still dropping towards its keeper, and the 9 and your left winger are about to attack the box.',
    passes: 1,
    shape: { them: '541', block: 'low' },
    ball: [18, [25, 27]],
    me: [[27, 29], [15, 17]],
    service: { from: 'us2', at: 0.3 },
    place: [
      ...rest(12),
      { who: 'them4', at: [[37, 39], [8, 10]] },
      { who: 'them6', at: [[37, 39], [-1, 1]] },
      { who: 'them5', at: [[37, 39], [-10, -8]] },
      { who: 'them2', at: [[35, 37], [19, 22]] },
      { who: 'them3', at: [[35, 37], [-19, -16]] },
      { who: 'us9', at: [[36, 38], [3, 5]] },
      { who: 'us11', at: [[34, 36], [-21, -19]] },
      { who: 'us10', at: [[33, 35], [-3, -1]] },
      { who: 'us7', at: [[34, 37], [27, 30]] },
    ],
    press: [{ who: 'them2', at: [1.3, 1.6] }],
    runs: [
      // Both runners attack the space between the line and the keeper; it closes as the line settles.
      { who: 'us9', at: 0.2, to: [[48, [1, 3]]], speed: 5.5 },
      { who: 'us11', at: 0.3, to: [[48, [-7, -5]]], speed: 6 },
      { who: 'us10', at: 0, to: [[40, [-3, 0]]], speed: 1 },
    ],
  },
  {
    id: 'one-touch-circulation',
    kind: 'lowblock',
    title: 'Before They Shift',
    brief: 'The attack has been down the right and their whole block has slid across with it. Your winger lays it back to you. Over on the far side, the 10 is standing in the half-space.',
    passes: 1,
    shape: { them: '541', block: 'low' },
    ball: [33, [21, 23]],
    me: [[27, 29], [7, 9]],
    service: { from: 'us7', at: 0.4 },
    place: [
      ...rest(15),
      { who: 'us10', at: [[32, 34], [-16, -13]] },
      { who: 'us3', at: [[31, 33], [-31, -28]] },
      { who: 'us2', at: [[24, 27], [27, 30]] },
      { who: 'us9', at: [[40, 42], [2, 5]] },
      { who: 'us11', at: [[40, 42], [-22, -18]] },
      // Their left side of midfield is still over on the ball side; the shift back takes them about 2 s.
      { who: 'them11', at: [[34, 36], [0, 2]] },
      { who: 'them8', at: [[34, 36], [4, 6]] },
      { who: 'them3', at: [[44, 46], [-9, -7]] },
    ],
    press: [{ who: 'them10', at: [0.9, 1.2] }],
    runs: [
      { who: 'us9', at: 0, to: [[46, [2, 5]]], speed: 1 },
      { who: 'them3', at: 0, to: [[46, [-6, -4]]], speed: 1 },
      { who: 'us10', at: 0, to: [[40, [-16, -13]]], speed: 1 },
      { who: 'us3', at: 0, to: [[40, [-31, -28]]], speed: 1 },
      { who: 'them11', at: 0, to: [[35, [3, 4.5]]], speed: 1.2 },
      { who: 'them8', at: 0, to: [[35, [6, 7.5]]], speed: 1.2 },
    ],
  },
  {
    id: 'edge-wall-pass-shot',
    kind: 'lowblock',
    title: 'Round the Screen',
    brief: 'You are 30 metres out, facing goal, and their screening midfielder is standing in your shooting lane. The 9 is on the edge of the area with his back to goal and a centre-back on him.',
    passes: [1, 2],
    shape: { them: '541', block: 'low' },
    ball: [[24, 25], [3, 5]],
    me: [[29, 30], [4, 6]],
    // The 6 rolls it into you; the 9 gives back first time whatever you feed him.
    service: {
      chain: [
        { from: 'us6', to: 'me', at: 0.3 },
        { from: 'us9', to: 'me', at: 0.8 },
      ],
    },
    place: [
      { who: 'us4', at: [[2, 6], [8, 12]] },
      { who: 'us5', at: [[2, 6], [-12, -8]] },
      { who: 'us9', at: [[36, 37], [-4, -2.5]] },
      { who: 'them6', at: [[38, 39], [-4, -2.5]] },
      { who: 'them10', at: [[33, 34], [3, 4.5]] },
      { who: 'us10', at: [[31, 33], [-13, -11]] },
      { who: 'us7', at: [[35, 37], [26, 29]] },
      { who: 'us2', at: [[20, 23], [25, 29]] },
    ],
    press: [{ who: 'them10', at: [0.9, 1.3] }],
  },
  {
    id: 'up-back-through-final-third',
    kind: 'lowblock',
    title: 'Up, Back, Through',
    brief: 'You have it 28 metres out. The 9 is dropping off their back line towards you, and his centre-back looks like he wants to follow. Your right winger is wide, waiting.',
    passes: 2,
    shape: { them: '442', block: 'low' },
    ball: [[17, 19], [6, 8]],
    me: [[23, 25], [7, 9]],
    // The 6 gives it to you; the 9 sets it back first time once you play into him.
    service: {
      chain: [
        { from: 'us6', to: 'me', at: 0.2 },
        { from: 'us9', to: 'me', at: 0.9 },
      ],
    },
    place: [
      { who: 'us4', at: [[2, 6], [8, 12]] },
      { who: 'us5', at: [[2, 6], [-12, -8]] },
      { who: 'us9', at: [[37, 39], [1, 3]] },
      { who: 'them4', at: [[39, 41], [2, 4]] },
      { who: 'us7', at: [[35, 37], [23, 25]] },
      { who: 'us2', at: [[29, 31], [29, 31]] },
      { who: 'us10', at: [[30, 32], [-8, -5]] },
    ],
    runs: [
      { who: 'us9', at: 0.3, to: [[32, [3, 5]]], speed: 6 },
      { who: 'them4', at: [0.5, 0.9], to: [[34, [3, 5]]], speed: 5.5 },
      { who: 'us7', at: 1.8, to: [[44, [9, 11]]], speed: 7.6 },
    ],
    press: [{ who: 'them6', at: [1.1, 1.4] }],
  },
  {
    id: 'pull-the-full-back',
    kind: 'lowblock',
    title: 'Pull the Full-back',
    brief: 'You have drifted out to the right corner of their box and your right-back is about to find you. Their left-back is eyeing you, and your winger is wide behind him.',
    passes: [1, 2],
    shape: { them: '442', block: 'low' },
    ball: [20, [29, 31]],
    me: [[29, 31], [22, 24]],
    service: { from: 'us2', at: 0.7 },
    place: [
      ...rest(12),
      { who: 'us7', at: [[37, 39], [29, 31]] },
      { who: 'them2', at: [[40, 42], [24, 26]] },
      { who: 'us9', at: [[43, 45], [3, 5]] },
      { who: 'us10', at: [[31, 33], [1, 3]] },
      { who: 'us11', at: [[38, 40], [-20, -16]] },
      // Their front two stay up for the counter, screening the way back.
      { who: 'them9', at: [[20, 23], [12, 16]] },
      { who: 'them10', at: [[19, 22], [2, 6]] },
    ],
    press: [{ who: 'them2', at: [0.85, 1.1] }],
    runs: [
      { who: 'us7', at: [1.2, 1.5], to: [[46, [15, 17]]], speed: 7.6 },
      { who: 'us10', at: 1.0, to: [[33, [0, 3]]], speed: 3 },
      { who: 'us9', at: 0, to: [[48, [3, 5]]], speed: 1 },
      // Their near centre-back is busy with the 9 and is late into the channel.
      { who: 'them4', at: 0.4, to: [[45, [5, 7]]], speed: 2.5 },
    ],
  },
  {
    id: 'byline-choose-the-cutback',
    kind: 'lowblock',
    title: 'Pick Your Cut-back',
    brief: 'You are through on the right and driving at the byline. Three of yours are arriving: the 9 at the near post, your left winger at the penalty spot and the 10 at the edge. Their defenders are running back towards their own goal.',
    passes: 1,
    limit: 9,
    shape: { them: '541', block: 'low' },
    ball: [42, 20],
    me: [[41, 43], [19, 21]],
    meVel: [5, -3.5],
    service: { onBall: true },
    place: [
      ...rest(14),
      { who: 'us9', at: [[40, 42], [7, 9]] },
      { who: 'us11', at: [[36, 38], [-12, -9]] },
      { who: 'us10', at: [[27, 29], [-7, -4]] },
      { who: 'us7', at: [[32, 34], [26, 29]] },
      { who: 'them4', at: [[44, 46], [10, 13]], vel: [3, -1] },
      { who: 'them6', at: [[43, 45], [3, 6]], vel: [3, 0] },
      { who: 'them5', at: [[43, 45], [-5, -2]], vel: [3, 0] },
    ],
    runs: [
      { who: 'us9', at: 0, to: [[48, [3, 5]]], speed: 7.4 },
      { who: 'us11', at: 0.6, to: [[41, [0, 2]]], speed: 7 },
      { who: 'us10', at: 1.0, to: [[34, [-4, -2]]], speed: 7 },
      // Their screener drops onto one of the arriving runners: the spot or the edge.
      { who: 'them8', at: [0.3, 0.6], to: [[[33, 42], [-4, 0]]], speed: 6.5 },
      // Their near-side midfielder tracks the 9 to the near post.
      { who: 'them10', at: 0.2, to: [[47, [5, 7]]], speed: 6 },
      // Their far-side midfielder drops onto the back post.
      { who: 'them11', at: 0.2, to: [[48, [-7, -5]]], speed: 5 },
    ],
  },
  {
    id: 'long-shot-vs-deep-block',
    kind: 'lowblock',
    title: 'Punish the Deep Block',
    brief: 'Their block has dropped so deep that nobody is guarding the edge of the box. The 10 lays it back to you 23 metres out, central, with a clear sight of goal.',
    passes: 1,
    shape: { them: '541', block: 'low' },
    ball: [[33, 35], [9, 11]],
    me: [[29, 31], [0, 4]],
    service: { from: 'us10', at: 0.5 },
    place: [
      ...rest(16),
      { who: 'us9', at: [[44, 46], [5, 7]] },
      { who: 'us7', at: [[37, 39], [27, 29]] },
      { who: 'us11', at: [[38, 40], [-26, -22]] },
      { who: 'us2', at: [[22, 25], [28, 31]] },
    ],
    // Sometimes one of their midfielders steps out early to block; sometimes too late.
    press: [{ who: 'them8', at: [0.8, 3.5] }],
    runs: [
      { who: 'us9', at: 0, to: [[48, [5, 7]]], speed: 1 },
      { who: 'us7', at: 0, to: [[44, [27, 29]]], speed: 1 },
    ],
  },
  {
    id: 'back-post-chip',
    kind: 'lowblock',
    title: 'Back-Post Chip',
    brief: 'Their back line has squeezed so narrow that the wing-back on the far side has tucked in beside his centre-backs. Your left winger is drifting in behind him.',
    passes: 1,
    shape: { them: '541', block: 'low' },
    ball: [20, [3, 5]],
    me: [[29, 31], [13, 15]],
    service: { from: 'us6', at: 0.7 },
    place: [
      { who: 'us4', at: [[2, 6], [8, 12]] },
      { who: 'us5', at: [[2, 6], [-12, -8]] },
      { who: 'us11', at: [[35, 37], [-25, -23]] },
      { who: 'us9', at: [[44, 46], [-1, 1]] },
      { who: 'us10', at: [[32, 34], [-6, -3]] },
      { who: 'us7', at: [[38, 40], [24, 27]] },
      { who: 'them2', at: [[43, 45], [11, 13]] },
      { who: 'them3', at: [[43, 45], [-13, -11]] },
    ],
    press: [{ who: 'them10', at: [1.1, 1.4] }],
    runs: [
      { who: 'us11', at: 0.5, to: [[46, [-15, -13]]], speed: 6 },
      { who: 'us9', at: 0, to: [[48, [-1, 1]]], speed: 1 },
      // Their far wing-back keeps squeezing in, watching the ball instead of the man behind him.
      { who: 'them3', at: 0, to: [[[38, 40], [-6, -4]]], speed: 1.2 },
    ],
  },
];
