import { part } from '../../parts.js'
const p = (type, x, y, a = 0) => part(type, x, 0, a, y)
const rail = (x, y, length, a = 0, type = 'girder') => ({ ...p(type, x, y, a), length })

const bank = {
  title: 'The Red Paddle',
  goal: 'Knock down both bullseyes with one steel ball.',
  win: 'power',
  target: 'dropTarget',
  count: 2,
  fixed: [
    p('steel', -7.5, 13),
    rail(-8.75, 9, 6, 90, 'pipe'),
    rail(-6.25, 9, 6, 90, 'pipe'),
    rail(-7.5, 1.5, 3.5),
    rail(-2, 2, 4, 90, 'pipe'),
    p('dropTarget', -0.5, 6),
    p('dropTarget', 5, 3.25),
    rail(7.5, 1.5, 6.5),
    rail(10.5, 4.5, 6, 90),
  ],
  stock: { flipper: 1, domino: 1 },
  solution: [p('flipper', -7.5, 2)],
  hint: 'The flipper swings on impact. Set it flat on the short girder under the steel ball.',
}

const comet = {
  title: 'Comet Trail',
  goal: 'Send a marble through all three stars.',
  win: 'power',
  target: 'rollover',
  count: 3,
  fixed: [
    rail(-6, 1.25, 4),
    rail(-8.25, 5, 7, 90),
    rail(-4, 2.75, 2.75, 90, 'pipe'),
    p('rollover', -2.75, 7),
    p('rollover', 4.75, 12),
    p('rollover', 9.5, 10),
    rail(5, 8.5, 6, 0, 'pipe'),
    rail(5, 6.75, 3, 90, 'pipe'),
  ],
  stock: { plunger: 1, marble: 1, spring: 1 },
  solution: [p('plunger', -6, 2, -30), p('marble', -5.25, 5.5)],
  hint: 'Tilt the plunger 30° clockwise in the lower left. Drop the marble directly over the red cap.',
}

const shortcut = {
  title: 'Service Tunnel',
  goal: 'Ring the bell on the far side of the wall.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('ballbox', -8.5, 13),
    rail(-10.25, 9.75, 7, 90, 'logs'),
    rail(-6.75, 9.75, 7, 90, 'logs'),
    rail(-4, 7.75, 15.5, 90, 'stone'),
    rail(3.75, 7, 14.5),
    p('bell', 9, 9),
    rail(9, 8.5, 3),
    rail(10.5, 11, 5, 90),
    p('plunger', 0, 7.5),
    rail(5, 9, 2.5, 90, 'pipe'),
  ],
  stock: { ballReturn: 2, flipper: 1 },
  solution: [p('ballReturn', -8.5, 7.5), p('ballReturn', 0, 12)],
  hint: 'Ball returns work in pairs. Catch the falling ball in one and put the other high above the plunger, pointing right.',
}

const jackpot = {
  title: 'Open Sesame',
  goal: 'Free the bowling ball and land it in the basket.',
  win: 'catch',
  target: 'bowling',
  fixed: [
    p('marble', -10, 13.5),
    rail(-9.75, 2, 3.5),
    rail(-4.25, 2.75, 5.5, 90),
    p('rollover', -2.25, 6.5),
    rail(3, 10, 4),
    p('bowling', 2, 13.25),
    p('gate', 4.75, 11),
    p('basket', 9.5, 2),
    rail(9.5, 1.5, 4),
    rail(11, 7, 7, 90),
  ],
  stock: { flipper: 1, belt: 1, plank: 1 },
  solution: [p('flipper', -10, 2.5), p('belt', 3, 10.5)],
  hint: 'The star opens the gate. Flip the marble over the left wall, then use a conveyor on the high shelf to feed the basket.',
}
const lift = {
  title: 'Skyhook',
  goal: 'Shoot the steel ball through the slot and ring the high bell.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('steel', -9.5, 13),
    rail(-9.5, 2.5, 3),
    rail(-7, 2, 3.5, 90, 'pipe'),
    rail(-4.25, 11, 4, 90),
    rail(-4.25, 2.75, 5.5, 90),
    rail(0, 6.5, 13, 90, 'stone'),
    p('ballReturn', -4.25, 6.75),
    rail(6, 11.25, 3.5),
    rail(9.5, 6, 12, 90, 'logs'),
    p('bell', 3, 13),
  ],
  stock: { ballReturn: 1, flipper: 1, belt: 1 },
  solution: [p('flipper', -9.5, 3), p('ballReturn', 7.5, 12, 165)],
  hint: 'Swing the steel ball into the left return. Aim the exit slightly up and to the left, toward the bell.',
}
const finale = {
  title: 'Jackpot',
  goal: 'Knock down all four targets.',
  win: 'power',
  target: 'dropTarget',
  count: 4,
  fixed: [
    p('cannon', -10.5, 12),
    rail(-10, 11.5, 3.5),
    p('dropTarget', -7, 12),
    p('dropTarget', -3, 10.5),
    rail(0, 7.75, 15.5, 90),
    rail(5, 4, 8, 0, 'plank'),
    p('dropTarget', 6, 7.5),
    p('dropTarget', 7.5, 6.25),
    rail(10.5, 6, 9, 90),
    rail(8, 1.25, 5),
  ],
  stock: { ballReturn: 2, flipper: 1, plunger: 1 },
  solution: [p('ballReturn', -1.5, 9.75), p('ballReturn', 2.5, 12, -90), p('flipper', 2.5, 4.25)],
  hint: 'Catch the shot after the second bullseye. Aim the exit down at a flipper on the left end of the plank. Bank the last hit off the right wall.',
}
export default [bank, comet, shortcut, jackpot, lift, finale]
