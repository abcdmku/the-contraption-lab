import { part as p } from './parts.js'

// Short spans preserve the brick bond along both the floor and the shaft.
const floor = Array.from({ length: 8 }, (_, i) => ({
  ...p('bricks', -10.5 + i * 3, 0, 0, 1.5),
  length: 3,
}))
const walls = [6, 8].flatMap((x) =>
  [3.375, 6.625, 9.875].map((y) => ({
    ...p('bricks', x, 0, 90, y),
    length: 3.25,
  })),
)

export default {
  title: 'Eight Ball',
  goal: 'Knock the eight ball off the screen.',
  fixed: [
    ...floor,
    ...walls,
    p('bowling', -11.125, 0, 0, 8.875),
    p('basketball', -9.5, 0, 0, 8.875),
    p('soccer', -7.75, 0, 0, 8.875),
    p('beach', -6.125, 0, 0, 8.875),
    p('bounce', -3.5, 0, 0, 8.875),
    p('marble', -2.25, 0, 0, 9.125),
    p('baseball', -1, 0, 0, 9),
    p('superball', 0, 0, 0, 9.125),
    p('eight', 7, 0, 0, 9),
  ],
  stock: { bowling: 1, basketball: 1, soccer: 1, marble: 1, bounce: 1 },
  // The small air gap lets the lower ball rebound before the two collide.
  solution: [p('bounce', 7, 0, 0, 8)],
  hint: 'Watch which ball bounces highest. Put its twin just below the eight ball.',
  win: 'exit',
  target: 'eight',
}
