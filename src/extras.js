import { part } from './parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const span = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })

const cannon = {
  title: 'The Dinner Gong',
  goal: 'Ring the bell with the cannon shot.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('cannon', -10, 10),
    p('girder', -10, 9.5),
    p('weight', -5, 8.5),
    p('girder', -5, 6),
    p('gate', 0, 7),
    span('bricks', 0, 12.25, 5.75, 90),
    span('bricks', 0, 1.75, 3.75, 90),
    p('girder', 3.25, 4.5),
    p('bell', 9.25, 8.5),
    span('girder', 9.25, 8, 1.5),
  ],
  stock: { button: 1, spring: 1, trampoline: 1 },
  solution: [p('button', -5, 6.5), p('spring', 3.25, 5)],
  hint: 'Let the falling weight open the gate. A spring on the low girder can loft the shot up to the bell.',
}

const fan = {
  title: 'Beach Ball Bank Shot',
  goal: 'Blow the beach ball over the wall and into the basket.',
  win: 'catch',
  target: 'beach',
  fixed: [
    p('beach', -7.5, 11),
    span('logs', -8.75, 4.5, 5.25),
    span('bricks', 0.5, 4.25, 8.75, 90),
    p('basket', 5.5, 1),
    span('logs', 5.5, 0.25, 3.5),
    span('pipe', 10.75, 4.25, 8.25, 90),
    span('pipe', 10.75, 13.75, 3, 90),
    span('pipe', 0.5, 9.25, 2),
  ],
  stock: { fan: 1, plank: 1, bumper: 1 },
  solution: [p('fan', -9.5, 5.25, 45), p('plank', 10.75, 10.5, 90)],
  hint: 'Aim the fan up and right at 45° from the log. Fill the gap in the brass pipe to bank the ball back.',
}

const weight = {
  title: 'Nine Iron',
  goal: 'Launch the golf ball into the basket.',
  win: 'catch',
  target: 'golf',
  fixed: [
    p('seesaw', -2, 3.5),
    p('golf', -0.25, 4.25),
    span('stone', 0, 3.25, 1),
    p('basket', 6.5, 4),
    p('stone', 6.5, 3.25),
    span('pipe', -4.75, 8.75, 6.25, 90),
    span('pipe', -2.75, 8.75, 6.25, 90),
    span('stone', 5.5, 1.5, 2.75, 90),
    span('stone', 7.5, 1.5, 2.75, 90),
  ],
  stock: { weight: 1, plank: 1, bowling: 1 },
  solution: [p('weight', -3.75, 11.25), p('plank', 0.5, 10, 45)],
  hint: 'Center the weight between the tops of the pipes. Tilt the plank 45° about six units above the golf ball to bank it right.',
}

export default [cannon, fan, weight]
