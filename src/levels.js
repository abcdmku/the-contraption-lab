import eight from './eight.js'
import catches from './catches.js'
import lab from './labPuzzles.js'
import { pulleyPuzzle } from './rope.js'
import { parts } from './parts.js'
import extras from './extras.js'
import blast from './blast.js'
import stadium from './packs/stadium.js'
import balance from './packs/balance.js'
import relay from './packs/relay.js'
import launch from './packs/launch.js'
import animals from './packs/animals/puzzles.js'
import pinball from './packs/pinball/puzzles.js'
import garden from './packs/garden/puzzles.js'
import power from './packs/power/puzzles.js'
import optics from './packs/optics/puzzles.js'
import transit from './packs/transit/puzzles.js'
import kitchen from './packs/kitchen/puzzles.js'
import air from './packs/air/puzzles.js'
import factory from './packs/factory/puzzles.js'
const chapter = (name, items) => items.map((item) => ({ ...item, chapter: name }))
export const levels = [
  ...chapter('First Steps', [eight, ...catches.slice(0, 3), lab[0], catches[3], ...lab.slice(1)]),
  ...chapter('Workshop', [pulleyPuzzle, ...extras, blast]),
  ...chapter('Stadium', stadium),
  ...chapter('Balancing Act', balance),
  ...chapter('High Voltage', relay),
  ...chapter('Launch Pad', launch),
  ...chapter('Clockwork Critters', animals),
  ...chapter('Pinball Arcade', pinball),
  ...chapter('Water Works', garden),
  ...chapter('Power Station', power),
  ...chapter('Light Show', optics),
  ...chapter('Special Delivery', transit),
  ...chapter('Breakfast Club', kitchen),
  ...chapter('Wind Tunnel', air),
  ...chapter('Factory Floor', factory),
]
export const free = {
  title: 'Free build',
  goal: 'Free build • Make your own machine!',
  fixed: [],
  stock: Object.fromEntries(Object.keys(parts).map((t) => [t, Infinity])),
}
