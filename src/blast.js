import { part } from './parts.js'

const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const beam = (x, y, length, angle = 0) => ({ ...at('girder', x, y, angle), length })

export default {
  title: 'Blast Alley',
  goal: 'Get the bowling ball off the screen.',
  win: 'exit',
  target: 'bowling',
  fixed: [
    // A short drop leaves enough of the blast to lift the heavy ball.
    at('bowling', -8, 9),
    at('dynamite', -8, 7.75),
    beam(-11.5, 3.25, 6.5, 90),
    beam(-11.5, 9.75, 6.5, 90),
    beam(-8.5, 13, 5.5),
    at('belt', -4, 13),
    beam(-1, 13, 2.5),
    at('gear', -4.75, 11.25),
    at('gear', -3, 11.25),
    beam(-9.25, 7.25, 4),
    at('pulley', -6.75, 6.5),
    { ...at('belt', -3.5, 7.5), length: 7.5 },
    beam(-9.25, 3.5, 4),
    beam(-5, 3.5, 4.5),
    beam(-0.75, 3.5, 4),
    beam(0.25, 5.5, 3.5, 90),

    // The baseball opens a passage between the conveyor and trampoline.
    at('baseball', 4.5, 11.25),
    at('button', 4.5, 10.5),
    at('gate', 3, 5.5),
    beam(3, 9.75, 3.5, 90),
    beam(3, 13.25, 3.5, 90),
    beam(6.5, 15.25, 6.5),
    { ...at('plank', 10.75, 15, -15), length: 1.5 },
    { ...at('plank', 7.25, 12, 15), length: 2.5 },
    beam(11.75, 4.5, 4, 90),
    beam(11.75, 8.75, 4.5, 90),
    beam(11.75, 13, 4, 90),
    beam(8.75, 5, 5, 90),
    beam(8.75, 10, 5, 90),
    beam(8.75, 0.5, 1.25, 90),
    at('trampoline', 4.75, 2.75),
    at('trampoline', 10.25, 0.5),
    // Fly through the gap below the long girder, clearing the ball's exit.
    at('blimp', 4, 1.42),
  ],
  stock: { girder: 1 },
  solution: [at('girder', -8, 11, 45)],
  hint: 'Tilt the girder uphill to the right, just above the bowling ball. The blast should bank it toward the conveyor.',
}
