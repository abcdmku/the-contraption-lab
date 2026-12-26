import { part } from '../../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const rail = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })

const trap = {
  title: 'Through the Hatch',
  goal: 'Drop the steel ball through the hatch and into the basket.',
  hint: 'The hatch opens at the striped end. Use the conveyor below it and a vertical backstop behind the basket.',
  win: 'catch',
  target: 'steel',
  fixed: [
    p('steel', -5, 13.75),
    rail('pipe', -6.5, 12, 5.5, 90),
    rail('pipe', -4, 12, 5.5, 90),
    p('trapDoor', -5.5, 8.5),
    rail('girder', -9.25, 8.5, 4.25),
    rail('girder', -1.75, 8.5, 4.25),
    rail('stone', -9.5, 4.25, 8, 90),
    rail('stone', -2, 1.88, 3.75, 90),
    rail('bricks', -5.5, 3.75, 7.25),
    rail('plank', 0.5, 4.5, 7.5),
    p('basket', 5, 0.75),
    rail('logs', 5, 0.25, 4),
  ],
  stock: { belt: 1, plank: 1 },
  solution: [p('belt', -5, 4.25), p('plank', 6.5, 4, 90)],
}

const pump = {
  title: 'The Last Puff',
  goal: 'Inflate two balloons and pop them on both hanging pins.',
  hint: 'Set each pump under a falling weight. Flip the right pump so both hoses point inward below the pins.',
  win: 'power',
  target: 'needle',
  count: 2,
  fixed: [-1, 1].flatMap((side) => [
    p('needle', side * 3.25, 13.25, 180),
    rail('girder', side * 3.25, 14.5, 5.5),
    rail('pipe', side * 4.18, 9.5, 7.75, 90),
    rail('pipe', side * 5.95, 9.5, 7.75, 90),
    rail('bricks', side * 4, 2.44, 6.5),
    rail('bricks', side * 1.25, 1.25, 2.5, 90),
    rail('bricks', side * 6.75, 1.25, 2.5, 90),
    p('weight', side * 5, 10.5),
  ]),
  stock: { bikePump: 2, spring: 1 },
  solution: [p('bikePump', -4, 3), { ...p('bikePump', 4, 3), flipped: true }],
}

const high = {
  title: 'Twin Chimes',
  goal: 'Ring both overhead bells.',
  hint: 'Drop the left ball on the striped end of the springboard. Fit the gravity pad below the other ball to push it straight up.',
  win: 'power',
  target: 'bell',
  count: 2,
  fixed: [
    p('bell', -5, 12.5),
    p('bell', 5, 10.5),
    p('baseball', -5, 7),
    p('baseball', 5, 3),
    rail('girder', -6, 2.06, 4),
    rail('girder', 5, 1.56, 3.5),
    rail('pipe', -6.25, 8.5, 8.5, 90),
    rail('pipe', -3.75, 8.5, 8.5, 90),
    rail('pipe', 3.75, 7.5, 6.5, 90),
    rail('pipe', 6.25, 7.5, 6.5, 90),
    rail('logs', -5, 13.5, 4.5),
    rail('logs', 5, 11.5, 4.5),
    rail('girder', 0, 7, 14, 90),
    rail('stone', 0, 0.5, 4),
    rail('stone', 0, 14, 4),
  ],
  stock: { springboard: 1, gravityPad: 1 },
  solution: [p('springboard', -6, 2.5), p('gravityPad', 5, 2)],
}

export default [trap, pump, high]
