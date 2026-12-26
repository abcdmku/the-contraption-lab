import { part } from '../../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const rail = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })
const sides = [-1, 1]

const oil = {
  title: 'Midnight Oil',
  goal: 'Use firelight to power the light bulb.',
  win: 'power',
  target: 'lamp',
  fixed: [
    p('baseball', -5.5, 13),
    p('flint', -5.5, 5),
    p('solar', -1, 5),
    p('lamp', 3.5, 5),
    rail('plank', -3.5, 4.75, 5),
    rail('plank', 2, 4.75, 6),
    rail('stone', -0.5, 4.15, 12),
    rail('pipe', -6.5, 9.875, 9.75, 90),
    rail('pipe', -4.5, 10.75, 8, 90),
    rail('pipe', -5.5, 14.75, 2),
    ...sides.flatMap((s) => [
      rail('bricks', -0.5 + 5.5 * s, 2, 3.75, 90),
      rail('bricks', -0.5 + 4 * s, 3.5, 3.25),
      rail('bricks', -0.5 + 5.5 * s, 0, 2),
    ]),
  ],
  stock: { oilLamp: 1, outlet: 1 },
  solution: [{ ...p('oilLamp', -3.5, 5), flipped: true }, p('outlet', 1.25, 5)],
  hint: 'Flip the oil lamp so the spout catches the flint sparks. Plug the bulb into the solar panel with an outlet.',
}

const fireworks = {
  title: 'Two for the Show',
  goal: 'Launch both rockets from a single sparkler.',
  win: 'power',
  target: 'rocket',
  count: 2,
  fixed: [
    p('match', -1, 5.25),
    rail('girder', 0, 4.75, 5.5),
    rail('girder', 0, 1.25, 7),
    ...sides.flatMap((s) => [
      p('rocket', 0.75 * s, 8.75),
      rail('pipe', 1.75 * s, 10.25, 5.5, 90),
      rail('stone', 2.75 * s, 2.95, 2.9, 90),
      rail('plank', 1.25 * s, 3.1, 3.7, 52.5 * s),
      rail('bricks', 6.5 * s, 3.25, 6.25, 90),
      rail('bricks', 6.5 * s, 6.5, 3),
      rail('bricks', 6.5 * s, 0, 3),
      rail('girder', 6.5 * s, 7.1, 4),
    ]),
  ],
  stock: { sparkler: 1, baseball: 1 },
  solution: [p('sparkler', 0, 5.25), p('baseball', -1, 7.5)],
  hint: 'Drop the baseball onto the match from just below the left rocket. Stand the sparkler between the two fuses.',
}

const bells = {
  title: 'Double Echo',
  goal: 'Ring both bells with the two remote bombs.',
  win: 'power',
  target: 'bell',
  count: 2,
  fixed: sides.flatMap((s) => [
    p('detonator', 6.5 * s, 9.5),
    p('remoteBomb', 7.5 * s, 3.25),
    p('steel', 6 * s, 3.25),
    p('bell', 2.5 * s, 3.25),
    rail('plank', 5.5 * s, 3, 8),
    rail('girder', 5.5 * s, 2.5, 8),
    rail('stone', 5.5 * s, 9, 8),
    rail('stone', 1.5 * s, 5.75, 6, 90),
    rail('pipe', 5.5 * s, 12.25, 5.5, 90),
    rail('pipe', 7.5 * s, 12.25, 5.5, 90),
    rail('bricks', 9.5 * s, 4.5, 9, 90),
    rail('bricks', 5.5 * s, 0, 8.5),
    rail('plank', 5.5 * s, 1.5, 8.16, 14 * s),
  ]),
  stock: { weight: 1, basketball: 1 },
  solution: [p('weight', -6.5, 14), p('basketball', 6.5, 14)],
  hint: 'Each green receiver listens to its closest detonator. Drop one part down each brass shaft to strike both red handles.',
}

export default [oil, fireworks, bells]
