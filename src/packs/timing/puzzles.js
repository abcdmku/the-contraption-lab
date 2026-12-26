import { part } from '../../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const rail = (type, x, y, length, angle) => ({ ...p(type, x, y, angle), length })

const late = {
  title: 'Wait for the Chime',
  goal: 'Delay the red ball until the gate opens, then catch it in the basket.',
  win: 'catch',
  target: 'ball',
  fixed: [
    p('ball', -7, 14),
    rail('pipe', -8.5, 12.75, 4.5, 90),
    rail('pipe', -5.5, 12.75, 4.5, 90),
    rail('girder', -6, 7, 3.75),
    p('gate', -2.5, 6.75),
    rail('bricks', -2.5, 12, 4.75, 90),
    rail('bricks', -2.5, 3.25, 6, 90),
    p('eggTimer', 3, 9.5),
    rail('stone', 3, 8.875, 3),
    p('basket', 0.5, 1.75),
    rail('plank', 0.5, 1.5, 3.75),
    ...[-1, 2].map((x) => rail('plank', x, 0.75, 1.25, 90)),
  ],
  stock: { hopper: 1, belt: 1, spring: 1 },
  solution: [p('hopper', -7, 10), p('belt', -6, 7.5)],
  hint: 'Slip the hopper between the two brass pipes. A conveyor on the short girder can roll the ball through the gate after the timer rings.',
}

const swing = {
  title: 'On the Downbeat',
  goal: 'Knock the steel ball all the way to the bell on the left.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('steel', 5, 4.75),
    rail('plank', 3.5, 4.5, 3.5),
    rail('plank', -5.5, 4.5, 7.5),
    p('bell', -8, 4.75),
    rail('stone', 6.5, 2.125, 3.5),
    ...[-8.5, -2.25, 2.25, 4.25].map((x) => rail('logs', x, 2.25, 3.875, 90)),
    rail('girder', -5.375, 0.25, 7.25),
    rail('girder', 4.75, 0.25, 6.25),
    rail('logs', 7.5, 1, 1.625, 90),
    rail('bricks', -9, 7, 3.75, 90),
    rail('bricks', -6.5, 9, 5.5),
    rail('pipe', 0, 9, 7.5),
    rail('bricks', 6.5, 9, 5.5),
    rail('bricks', 9, 7, 3.75, 90),
  ],
  stock: { metronome: 1, plank: 1, magnet: 1 },
  solution: [{ ...p('metronome', 6, 2.75), flipped: true }, p('plank', 0, 4.5)],
  hint: 'Finish the wooden track. Stand the metronome on the stone ledge one unit to the right of the ball and flip it for a leftward first swing.',
}

const brew = {
  title: 'Midnight Coffee',
  goal: 'Light both lamps with a double shot of espresso.',
  win: 'power',
  target: 'lamp',
  count: 2,
  fixed: [
    p('coffeeMaker', -7, 11),
    ...[-1, 1].flatMap((side) => [
      rail('stone', 7.5 * side, 10.375, 1.75),
      rail('pipe', 7 * side, 8.5, 3, 90),
      rail('pipe', 5.5 * side, 8.5, 3, 90),
      p('switch', 6.25 * side, 6),
      p('lamp', 2.25 * side, 6),
      rail('girder', 4.375 * side, 5.5, 6.25),
      rail('logs', 7 * side, 3, 4.5, 90),
      rail('logs', 1.75 * side, 3, 4.5, 90),
      rail('stone', 4.375 * side, 0.5, 6.25),
    ]),
  ],
  stock: { coffeeMaker: 1, outlet: 2, solar: 1 },
  solution: [{ ...p('coffeeMaker', 7, 11), flipped: true }, p('outlet', -4.25, 6), p('outlet', 4.25, 6)],
  hint: 'Flip the second brewer so its spout hangs over the right chute. Put an outlet between each switch and its lamp.',
}

export default [late, swing, brew]
