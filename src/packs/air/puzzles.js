import { part } from '../../parts.js'
const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const rail = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })

const mill = {
  title: 'A Light Breeze',
  goal: 'Use wind power to light the beacon.',
  win: 'power',
  target: 'lamp',
  fixed: [
    p('pinwheel', -2.75, 8.5),
    p('lamp', 1.75, 8.5),
    rail('plank', -8, 8.25, 3),
    rail('plank', -0.5, 8.25, 7.5),
    rail('bricks', -0.5, 7.5, 7.5),
    rail('bricks', -3.5, 4.25, 5.94, 90),
    rail('bricks', 2.5, 4.25, 5.94, 90),
    rail('stone', -0.5, 1, 8),
    rail('pipe', -8, 4.9, 6.28, 90),
    rail('plank', -8, 1.75, 3.25),
  ],
  stock: { fan: 1, outlet: 1 },
  solution: [p('fan', -8, 8.5), p('outlet', -0.5, 8.5)],
  hint: 'Aim the fan at the pinwheel from the left tower. An outlet between the wheel and bulb carries the power.',
}

const pin = {
  title: 'Thread the Needle',
  goal: 'Pop the balloon on the silver pin.',
  win: 'power',
  target: 'needle',
  fixed: [
    p('balloon', -5, 2),
    p('needle', 1.5, 13, 180),
    rail('plank', -6.5, 1.5, 8),
    rail('pipe', 2.5, 9.25, 8.25, 90),
    rail('pipe', 0.25, 10.05, 6.68, 90),
    rail('girder', 1.5, 14.5, 4),
    rail('pipe', -3.25, 6.5, 7),
    rail('pipe', -7, 8, 3.25, 90),
    rail('plank', 1.5, 1.5, 3.75),
  ],
  stock: { fan: 1, plank: 1 },
  solution: [p('fan', -9, 2), p('plank', 2.5, 3.5, 90)],
  hint: 'Turn the plank upright below the right pipe. Blow the balloon along the bottom shelf until it hits that wall.',
}

const parcel = {
  title: 'Airmail',
  goal: 'Deliver the parachute to the wicker basket.',
  win: 'catch',
  target: 'parachute',
  fixed: [
    p('parachute', -6, 12.5),
    p('basket', 9.5, 1),
    rail('plank', -9, 10.75, 3.75),
    rail('stone', 9.5, 0.35, 3.5),
    rail('logs', -0.75, 7.25, 6),
    rail('logs', -3.25, 3.88, 6.18, 90),
    rail('logs', 1.75, 3.88, 6.18, 90),
    rail('stone', -0.75, 0.5, 7),
    p('hay', -0.75, 7.875),
  ],
  stock: { weight: 1, bellows: 1 },
  solution: [p('bellows', -9, 11), p('weight', -9.5, 14.5)],
  hint: 'Face the nozzle toward the parcel from the high shelf. Drop the weight on the wooden end before the parcel falls past.',
}

const runway = {
  title: 'Clear for Landing',
  goal: 'Fly the glider through the gate and light the runway.',
  win: 'power',
  target: 'lamp',
  fixed: [
    p('glider', -9, 13),
    p('gate', -2, 10),
    p('button', -6, 3),
    rail('girder', -2, 14, 3, 90),
    rail('girder', -2, 5, 9, 90),
    p('switch', 6, 8),
    p('lamp', 10, 8),
    rail('bricks', 8, 7.375, 6.5),
    rail('girder', -6, 2.5, 4.5),
    rail('pipe', -7.25, 6.5, 7, 90),
    rail('pipe', -4.75, 6.5, 7, 90),
    rail('plank', -9, 12, 3),
    rail('bricks', 8, 4, 6, 90),
  ],
  stock: { weight: 1, outlet: 1 },
  solution: [p('weight', -6, 8), p('outlet', 8, 8)],
  hint: 'Open the gate early by dropping the weight down the pipe shaft. Connect the landing switch to the lamp.',
}

const bakery = {
  title: 'Twin Turbines',
  goal: 'Use the two gusts to run both mixers.',
  win: 'power',
  target: 'mixer',
  count: 2,
  fixed: [
    p('bellows', -9, 10),
    p('bellows', -5, 3),
    p('weight', -5.25, 7),
    rail('plank', -9, 9.75, 4),
    rail('plank', -5, 2.75, 4),
    p('pinwheel', -4.5, 9.5),
    p('outlet', -2.5, 9.75),
    p('mixer', -0.5, 9.75),
    p('mixer', 4.5, 2.75),
    p('outlet', 2.5, 2.75),
    rail('plank', -2.5, 9.25, 6.25),
    rail('plank', 2.5, 2.5, 6.25),
    rail('stone', 2.5, 1.75, 6.25),
    rail('stone', -2.5, 8.5, 6.25),
    p('basket', -9, 1),
    rail('logs', -9, 0.25, 3.75),
  ],
  stock: { pinwheel: 1, bowling: 1 },
  solution: [p('pinwheel', 0.5, 2.75), p('bowling', -9.25, 14.5)],
  hint: 'A bowling ball can pump the high bellows. Put the missing wheel between the low bellows and the outlet.',
}

const chain = {
  title: 'Paper Power',
  goal: 'Use a paper glider to light the signal lamp.',
  win: 'power',
  target: 'lamp',
  fixed: [
    p('glider', -9, 13),
    rail('plank', -9, 12, 3.5),
    p('bellows', 0, 9.75),
    rail('plank', 0, 9.5, 3.75),
    p('outlet', 4, 7.25),
    p('motor', 4, 5.25),
    p('switch', -1, 5.25),
    p('lamp', -5, 5.25),
    rail('bricks', -3, 4.5, 6),
    rail('bricks', 4, 4.5, 3.75),
    rail('girder', -3, 2.56, 3.44, 90),
    rail('girder', 4, 2.56, 3.44, 90),
    rail('stone', 0.75, 0.5, 11),
  ],
  stock: { pinwheel: 1, pulley: 1, outlet: 1 },
  solution: [p('pinwheel', 4, 9.25), p('pulley', 0.5, 5.5), p('outlet', -3, 5.25)],
  hint: 'Catch the puff above the high outlet. Bridge the motor to the switch with the pulley, then connect the lamp.',
}

export default [mill, pin, parcel, runway, bakery, chain]
