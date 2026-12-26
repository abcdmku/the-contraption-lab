import { part } from '../../parts.js'
const p = (type, x, y, a = 0) => part(type, x, 0, a, y)
const rail = (type, x, y, length, a = 0) => ({ ...p(type, x, y, a), length })

const pane = {
  title: 'The Glass Ceiling',
  goal: 'Break the glass and ring the bell beneath it.',
  win: 'power',
  target: 'bell',
  fixed: [
    p('steel', -5, 14),
    rail('yellowBrick', -4.75, 9.42, 4.5),
    rail('silverColumn', -6.5, 4.7, 8.85, 90),
    rail('silverColumn', -3.25, 4.7, 8.85, 90),
    rail('timber', -4.875, 0.25, 4.25),
    rail('glass', -0.5, 6, 4.5),
    rail('silverColumn', -2.5, 3.22, 5, 90),
    rail('silverColumn', 1.5, 3.22, 5, 90),
    rail('yellowBrick', -0.5, 0.44, 4.5),
    p('bell', -0.5, 1),
    rail('reeds', 5, 0.45, 7.5),
    rail('timber', 8.5, 2.75, 4, 90),
  ],
  stock: { belt: 1, timber: 1 },
  solution: [p('belt', -4.5, 10), p('timber', 1.5, 7.75, 90)],
  hint: 'Put a conveyor on the high yellow ledge. Extend the right side of the bell tower to stop the shot.',
}

const slide = {
  title: 'Slip and Slide',
  goal: 'Slide the loose brick onto the red button.',
  win: 'power',
  target: 'button',
  fixed: [
    p('block', -8, 11, -15),
    // The upper end meets a stock 3.2-unit piece exactly on the quarter grid.
    rail('ice', -1.5, 9.25 - 6 * Math.tan(Math.PI / 12), 12 / Math.cos(Math.PI / 12) - 3.2, -15),
    rail('silverColumn', -3.5, 4, 7.25, 90),
    rail('silverColumn', 2, 3.25, 5.75, 90),
    rail('yellowBrick', -0.75, 0.25, 7.25),
    rail('yellowBrick', -8, 0.25, 4.25),
    rail('timber', -9.5, 4.25, 7.5, 90),
    rail('timber', -6.5, 4, 7, 90),
    rail('reeds', 7.5, 0.5, 7.5),
    rail('timber', 7.5, 1.04, 4.75),
    p('button', 7.5, 1.54),
  ],
  stock: { ice: 1, rubber: 1 },
  solution: [p('ice', -7.5, 9.25, -15), p('rubber', 9.25, 3.25, 90)],
  hint: 'Extend the ice slope up to the brick. Stand the rubber tread just beyond the button.',
}

export default [pane, slide]
