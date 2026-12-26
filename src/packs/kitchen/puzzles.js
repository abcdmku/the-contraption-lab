import { part } from '../../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const shelf = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })

const first = {
  title: 'Sunny Side Up',
  goal: 'Roll the egg into the hot skillet.',
  win: 'power',
  target: 'egg',
  fixed: [
    p('egg', -8, 13),
    p('skillet', 1.5, 4.5),
    shelf('stone', 1.5, 3.875, 3.25),
    shelf('bricks', -9.75, 9.5, 2),
    shelf('bricks', -4.25, 9.5, 2),
    p('basket', 9, 0.75),
    shelf('plank', 9, 0.5, 4.25),
  ],
  stock: { belt: 1, bumper: 1, domino: 1 },
  solution: [p('belt', -7, 10.25)],
  hint: 'The conveyor fits between the bricks below the egg. Its arrows should point right.',
}

const second = {
  title: 'A Slice to Go',
  goal: 'Open the gate and catch the toast in a basket.',
  win: 'catch',
  target: 'toast',
  fixed: [
    p('toaster', -8, 2, -30),
    shelf('plank', -8, 1.375, 2.5, -30),
    shelf('bricks', 0.5, 3.5, 7.25, 90),
    p('gate', 0.5, 9),
    shelf('bricks', 0.5, 13.25, 3.5, 90),
    shelf('pipe', -11.55, 11.25, 5, 90),
    shelf('pipe', -9.45, 11.25, 5, 90),
    p('basket', 8.75, 1),
    p('girder', -10.25, 6.5),
    shelf('plank', 8.5, 0.75, 4.75),
    shelf('logs', 10.75, 2.75, 4, 90),
  ],
  stock: { weight: 1, button: 1, magnet: 1 },
  solution: [p('button', -10.5, 7), p('weight', -10.5, 13.25)],
  hint: 'Drop the iron weight between the pipes on the left. Let it press a red button on the girder below.',
}

const third = {
  title: 'Tea Time',
  goal: 'Ring the bell with a burst of steam.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('egg', -7, 13),
    p('belt', -6.25, 10),
    shelf('pipe', -6.25, 9.5, 3.75),
    p('kettle', 5, 3),
    p('beach', 5.75, 5),
    p('bell', 5.75, 12),
    shelf('plank', 5.75, 13, 2.5),
    shelf('girder', 3.5, 2.5, 8.75),
    shelf('stone', -0.875, 0.97, 2.5, 90),
    shelf('stone', 7.75, 0.97, 2.5, 90),
  ],
  stock: { switch: 1, outlet: 1, lamp: 1 },
  solution: [p('switch', 1, 3.25), p('outlet', 3, 3)],
  hint: 'Mark where the egg lands on the counter with a switch. Plug the kettle into an outlet between the two.',
}

const fourth = {
  title: 'Double Butter',
  goal: 'Butter both flying slices on hot skillets.',
  win: 'power',
  target: 'toast',
  count: 2,
  fixed: [
    p('toaster', -8, 2, -30),
    p('toaster', 8, 6, 30),
    shelf('girder', -9.5, 5, 2.75),
    shelf('girder', 6.75, 0.75, 4),
    shelf('stone', -8.5, 0.75, 2, -30),
    shelf('stone', 8.5, 4.75, 2, 30),
    shelf('bricks', 0.5, 3.22, 7, 90),
    shelf('bricks', 0.5, 7, 3),
  ],
  stock: { skillet: 2, plank: 1 },
  solution: [p('skillet', -9.5, 5.5), p('skillet', 6.75, 1.25)],
  hint: 'Follow the higher slice to the left. The other one clips the right toaster, so slide that pan toward the center.',
}

const fifth = {
  title: 'Over Easy',
  goal: 'Flip the egg over the wall and into the basket.',
  win: 'catch',
  target: 'egg',
  fixed: [
    p('egg', -6, 12),
    p('basket', 7.5, 1),
    shelf('plank', 7.5, 0.75, 3.5),
    shelf('bricks', 0, 3.5, 7, 90),
    p('gate', 0, 8),
    shelf('bricks', 0, 13, 4.5, 90),
    shelf('pipe', -6, 4.5, 3.4),
    p('toaster', -10, 1),
    p('girder', -10, 0.5),
    shelf('stone', -10, 10, 3),
  ],
  stock: { skillet: 1, button: 1, fan: 1 },
  solution: [p('skillet', -6, 5), p('button', -10, 9.75, 180)],
  hint: 'Put the skillet on the brass pipe. Toast can press a button upside down under the stone ledge.',
}

const sixth = {
  title: 'The Breakfast Rush',
  goal: 'Use both kettles to start both mixers.',
  win: 'power',
  target: 'mixer',
  count: 2,
  fixed: [
    p('kettle', -8, 3),
    p('kettle', 5, 3),
    p('beach', -7.25, 5),
    p('beach', 5.75, 5),
    p('toast', -8.5, 9.75),
    p('egg', -1.75, 13.25),
    shelf('pipe', 5.05, 7, 4, 90),
    shelf('plank', -1.75, 9.75, 3.5),
    p('switch', -7.25, 12.25, 180),
    p('switch', 5.75, 12.25, 180),
    p('mixer', -3.25, 12),
    p('mixer', 9.75, 12),
    shelf('logs', -8, 2.375, 4),
    shelf('logs', 5, 2.375, 4),
    shelf('girder', -4.25, 11.5, 4),
    shelf('girder', 8.75, 11.5, 4),
  ],
  stock: { outlet: 2, belt: 1, plank: 1 },
  solution: [p('outlet', -5.25, 12), p('outlet', 7.75, 12), p('belt', -1.75, 10)],
  hint: 'Send the egg along the middle shelf toward the brass pipe. Steam drives the balls up to the switches. Each mixer needs an outlet.',
}

export default [first, second, third, fourth, fifth, sixth]
