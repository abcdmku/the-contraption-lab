import { part as p } from './parts.js'

// All tracks remain in the XY plane. The editor stores the unrotated lower
// edge of each part, so rails are easiest to describe by their centerline.
const thickness = { bricks: 0.56, girder: 0.44, pipe: 0.42, logs: 0.55, plank: 0.22, stone: 0.56 }
const rail = (type, x, cy, angle, length) => ({
  ...p(type, x, 0, angle, cy - thickness[type] / 2),
  length,
})
const line = (type, x0, y0, x1, y1) =>
  rail(
    type,
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI,
    Math.hypot(x1 - x0, y1 - y0),
  )
const at = (type, x, y, angle = 0) => p(type, x, 0, angle, y)
const bin = (type, left, right, bottom, top) => [
  line(type, left, bottom, right, bottom),
  line(type, left, bottom, left, top),
  line(type, right, bottom, right, top),
]

// Check the bottom of each pit so the goal only completes after the drop.
const level2 = {
  title: 'Two of a Kind',
  goal: 'Put both bowling balls into the large column box in the center.',
  hint: 'Use the missing yellow pipe as a steep downhill bridge on the right.',
  win: 'catch',
  target: 'bowling',
  count: 2,
  zones: [{ x: -1.9, y: 3.9, w: 5.6, h: 2.2 }],
  fixed: [
    at('bowling', -8.62, 13.63),
    at('bowling', 10.54, 13.68),
    line('bricks', -9.55, 13.28, -8.15, 12.49),
    line('bricks', -8.15, 12.49, -6.8, 12.49),
    line('pipe', -6.8, 12.59, -5.44, 11.8),
    line('pipe', -5.44, 11.8, -4.07, 11.8),
    line('bricks', -4.07, 11.71, -1.18, 8.82),
    line('bricks', 6.4, 12.45, 8.92, 12.45),
    line('pipe', 8.92, 12.52, 10.2, 12.52),
    line('bricks', 10.2, 12.45, 11.62, 13.27),
    ...bin('stone', -1.9, 3.7, 3.9, 8.65),
    ...bin('stone', -9.35, -7.13, 9.15, 11.12),
    ...bin('girder', -6.3, -3.95, 5.74, 9.24),
    ...bin('plank', 5.25, 7.56, 6.16, 8.75),
    ...bin('pipe', -5.76, -2.86, 0.98, 3.5),
    ...bin('logs', 6, 10.9, 0.68, 3.4),
  ],
  stock: { pipe: 1 },
  solution: [at('pipe', 5, 10.75, 45)],
}

const level3 = {
  title: 'Four-Point Play',
  goal: 'Get all of the basketballs into the piped area.',
  hint: 'Fit a conveyor just below the two balls on the right. Point the arrows to the left.',
  win: 'catch',
  target: 'basketball',
  count: 4,
  zones: [{ x: -5.62, y: 1.14, w: 10.49, h: 3.3 }],
  fixed: [
    at('basketball', -8.85, 14.61),
    at('basketball', -8.85, 12.78),
    at('basketball', 7.27, 13.16),
    at('basketball', 8.72, 13.28),
    at('belt', -8.1, 14.1),
    at('belt', -8.1, 12.26),
    line('pipe', -5.62, 1.14, 4.87, 1.14),
    line('pipe', -5.62, 1.14, -5.62, 10.76),
    line('pipe', 4.87, 1.14, 4.87, 9.82),
    at('gear', -9.94, 9.57),
    at('gear', -8.44, 9.57),
    at('gear', -6.94, 9.57),
    at('gear', -8.44, 8.07),
    at('gear', 6.93, 9.38),
    at('gear', 8.43, 9.38),
    at('gear', 9.93, 9.38),
    at('gear', 8.43, 7.88),
    at('pulley', -9.14, 5.6),
    at('pulley', 10.55, 5.56),
  ],
  stock: { belt: 1 },
  solution: [{ ...at('belt', 8, 12.5), flipped: true }],
}

const level4 = {
  title: 'Three Baskets',
  goal: 'Put the three bowling balls in the wicker baskets.',
  hint: 'Match the slope of the high ramp on the left, and mirror that slope on the right.',
  win: 'catch',
  target: 'bowling',
  count: 3,
  fixed: [
    at('bowling', -6.75, 13.49),
    at('bowling', -8.16, 8.82),
    at('bowling', 8.16, 8.82),
    rail('plank', -5.75, 12.95, -15, 3.4),
    at('basket', -3.25, 1),
    at('basket', 0, 1),
    at('basket', 3.25, 1),
    ...[-1, 1].flatMap((side) => [
      line('plank', side * 5.41, 3.61, side * 5.41, 6.39),
      at('pulley', side * 8.07, 2.12),
    ]),
    at('pulley', -7.59, 14.65),
    at('pulley', 10.53, 14.65),
    rail('plank', -8.06, 2.8, 15, 3.4),
    rail('plank', 8.06, 2.8, -15, 3.4),
  ],
  stock: { plank: 2 },
  solution: [at('plank', -7.5, 7.75, -15), at('plank', 7.5, 7.75, 15)],
}

const level6 = {
  title: 'Log Jam',
  goal: 'Put both bowling balls between the logs.',
  hint: 'Fit a leftward conveyor under the right ball. Drop the baseball on the red button to retract both gates.',
  win: 'catch',
  target: 'bowling',
  count: 2,
  zones: [{ x: -3.72, y: 0.95, w: 7.44, h: 2.2 }],
  fixed: [
    at('bowling', -9.2, 13.04),
    at('bowling', 9.2, 13.04),
    at('belt', -8.2, 12.5),
    at('gate', -6.12, 13),
    at('gate', 6.12, 13),
    ...bin('logs', -3.72, 3.72, 0.95, 8.5),
    at('motor', -8.45, 10.34),
    at('gear', -8.45, 7.65),
    at('outlet', -10.6, 10.43),
    at('switch', -10.6, 12.3),
    at('baseball', -10.6, 14.72),
    at('pulley', -8.45, 5.08),
    at('switch', -10.16, 5.12),
    at('outlet', -10.16, 3.14),
    at('lamp', -8.45, 3.14),
    line('girder', -11.5, 2.9, -7.05, 2.9),
    at('button', 7.75, 7.1),
    line('bricks', 7, 6.8, 10.5, 6.8),
    at('hay', 8, 5.11),
    at('hay', 9.59, 5.11),
  ],
  stock: { belt: 1, baseball: 1 },
  solution: [{ ...at('belt', 8.25, 12.5), flipped: true }, at('baseball', 7.75, 7.5)],
}

export default [level2, level3, level4, level6]
