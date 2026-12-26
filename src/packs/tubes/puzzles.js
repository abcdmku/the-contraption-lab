import { part } from '../../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const bar = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })

const bend = {
  title: 'Around the Bend',
  goal: 'Send the bowling ball through the glassworks to ring the bell.',
  hint: 'Fit the elbow beneath the funnel. Extend the tube to the right so the ball rolls over the brick column.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('bowling', -9.25, 14),
    p('funnel', -8, 10.5),
    p('tube', -3.75, 7),
    bar('girder', -3.75, 6.5, 3.5),
    bar('bricks', -5.25, 3, 6.5, 90),
    bar('bricks', 0.75, 3.25, 7, 90),
    bar('stone', -2.25, 0, 7.5),
    bar('girder', -3.75, 3.25, 3.5),
    p('bell', 6.75, 3.5),
    bar('plank', 6.75, 3.25, 3),
    bar('logs', 5.75, 1.25, 3.25, 90),
    bar('logs', 7.75, 1.25, 3.25, 90),
    bar('logs', 6.75, 0, 3.5),
  ],
  stock: { elbow: 1, tube: 1 },
  solution: [p('elbow', -7.25, 7), p('tube', -0.25, 7)],
}

const bridge = {
  title: 'Over the Viaduct',
  goal: 'Bank the bowling ball over the bridge into the wicker basket.',
  hint: 'Flip the curved ramp on the high platform to face left. Span the two short stone piers with the arch.',
  win: 'catch',
  target: 'bowling',
  fixed: [
    p('bowling', 8, 13),
    bar('pipe', 7, 12.25, 4.5, 90),
    bar('pipe', 9, 12.25, 4.5, 90),
    bar('girder', 7, 5.5, 4),
    bar('stone', 6, 2.5, 5.5, 90),
    bar('stone', 8, 2.5, 5.5, 90),
    bar('bricks', 7, 0, 4),
    bar('stone', -2.75, 1.5, 3.5, 90),
    bar('stone', 2.75, 1.5, 3.5, 90),
    bar('stone', 0, 0, 6.5),
    p('basket', -5, 0.5),
    bar('logs', -5, 0, 3),
  ],
  stock: { arch: 1, bankRamp: 1 },
  solution: [p('arch', 0, 3.5), { ...p('bankRamp', 7, 6), flipped: true }],
}

const returnShot = {
  title: 'The Return Shot',
  goal: 'Light the star to open the gate and deliver the bowling ball.',
  hint: 'Place the half-pipe between the brass posts to turn the cannon shot upward. Power the bowling ball across the top shelf with a belt.',
  win: 'catch',
  target: 'bowling',
  fixed: [
    p('cannon', -8.34, 13, -90),
    bar('pipe', -9, 8, 9, 90),
    bar('pipe', -7, 8, 9, 90),
    bar('pipe', -9, 2, 3, 90),
    bar('pipe', -3, 2, 3, 90),
    bar('girder', -6, 0.5, 6.5),
    p('rollover', -4, 4),
    p('bowling', 2.25, 13.5),
    bar('girder', 3, 10, 4.5),
    p('gate', 4.75, 10.5),
    bar('bricks', 4.75, 14.25, 2.5, 90),
    bar('bricks', 1, 5, 9.75, 90),
    bar('bricks', 3, 0, 5),
    p('basket', 9.5, 2),
    bar('girder', 9.5, 1.5, 4),
    bar('girder', 11, 7, 7, 90),
  ],
  stock: { halfPipe: 1, belt: 1 },
  solution: [p('halfPipe', -6, 1), p('belt', 3, 10.5)],
}

export default [bend, bridge, returnShot]
