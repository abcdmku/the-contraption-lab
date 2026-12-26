import eight from './eight.js'
import catches from './catches.js'
import lab from './labPuzzles.js'
import { pulleyPuzzle } from './rope.js'
import { parts } from './parts.js'
import extras from './extras.js'
import blast from './blast.js'
export const levels = [
  eight,
  ...catches.slice(0, 3),
  lab[0],
  catches[3],
  ...lab.slice(1),
  pulleyPuzzle,
  ...extras,
  blast,
]
export const free = {
  title: 'Free build',
  goal: 'Free build • Make your own machine!',
  fixed: [],
  stock: Object.fromEntries(Object.keys(parts).map((t) => [t, Infinity])),
}
