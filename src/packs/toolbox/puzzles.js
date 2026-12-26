import { part } from '../../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const rail = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })

const knock = {
  title: 'Knock on Steel',
  goal: 'Send the steel ball down the workbench to ring the bell.',
  hint: 'Drop a weight on the high button to clear the gate. Plug the drill in just to the left of the steel ball.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('battery', -10.5, 6.5),
    p('outlet', -8.75, 6.5),
    p('steel', -4.75, 7),
    rail('girder', -8.5, 6, 6),
    rail('pipe', -3.25, 6.5, 4.5),
    rail('pipe', 5.25, 6.5, 12.5),
    p('gate', 0, 7),
    p('bell', 7.5, 7),
    p('button', 0, 11.5),
    rail('girder', 0, 11, 3.75),
    ...[-1, 1].flatMap((s) => [
      rail('pipe', 1.25 * s, 13.25, 3.5, 90),
      rail('logs', 9 * s, 3.25, 6, 90),
      rail('logs', 6 * s, 3.25, 6, 90),
      rail('plank', 7.5 * s, 4, 5, s * 50),
      rail('girder', 7.5 * s, 0.25, 4),
    ]),
  ],
  stock: { drill: 1, weight: 1 },
  solution: [p('drill', -6.75, 6.5), p('weight', 0, 12.5)],
}

const sweep = {
  title: 'Sawdust and Suction',
  goal: 'Catch the red ball in the basket.',
  hint: 'Cut the end of the plank with the saw. Flip a vacuum to face the falling ball from the right-hand outlet.',
  win: 'catch',
  target: 'ball',
  fixed: [
    p('ball', -2.5, 11),
    p('plank', -2.5, 10),
    p('battery', -9.75, 9.25),
    p('outlet', -7.75, 9.25),
    rail('girder', -8, 8.75, 6.5),
    rail('pipe', -3.5, 12.5, 4.5, 90),
    rail('pipe', -1.5, 12.5, 4.5, 90),
    p('battery', 7.5, 5),
    p('outlet', 5.5, 5),
    rail('girder', 6.5, 4.5, 6),
    rail('pipe', -3.25, 4.5, 5.5),
    p('basket', 1.75, 1.5),
    rail('logs', 1.75, 0.95, 3),
    rail('logs', 2.75, 0.4, 1.25, 90),
    rail('logs', 0.75, 0.4, 1.25, 90),
  ],
  stock: { vacuum: 1, powerSaw: 1 },
  solution: [p('powerSaw', -5.25, 9.5), { ...p('vacuum', 3.25, 5.75), flipped: true }],
}

const pickup = {
  title: 'Hold It Right There',
  goal: 'Move the steel ball off the ledge and into the bucket.',
  hint: 'Face the electromagnet left above the bucket. Connect it to the battery with an outlet. The coil releases its load after a short pause.',
  win: 'catch',
  target: 'steel',
  fixed: [
    p('steel', -2.5, 8.5),
    rail('stone', -4.75, 7.75, 7.5),
    p('battery', 6.75, 8),
    rail('girder', 6.5, 7.5, 5.5),
    p('bucket', 1, 1.25),
    rail('girder', 1, 0.75, 4),
    ...[-8, -4, -1.5].map((x) => rail('bricks', x, 3.75, 7.5, 90)),
    ...[4.25, 8.75].map((x) => rail('pipe', x, 3.75, 7.5, 90)),
    rail('pipe', 6.5, 0.25, 5),
  ],
  stock: { electromagnet: 1, outlet: 1 },
  solution: [{ ...p('electromagnet', 2.5, 8), flipped: true }, p('outlet', 4.5, 8)],
}

export default [knock, sweep, pickup]
