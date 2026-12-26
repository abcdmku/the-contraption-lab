import { part } from '../parts.js'

const build = []
const cables = []
function add(type, x, y, options = {}) {
  return build.push({ ...part(type, x, 0, 0, y), ...options }) - 1
}

// A single drop of coffee starts the overhead conveyor and its gear train.
add('coffeeMaker', -10, 13, { delay: 0.5 })
add('switch', -9.15, 9)
add('outlet', -7.6, 10.7)
const eggMotor = add('motor', -6.9, 12.6)
const eggBelt = add('belt', 0, 12.6, { length: 10, strength: 0.75 })
cables.push([eggMotor, eggBelt, 'belt'])
const egg = add('egg', -4.5, 14.6)
add('skillet', 8.5, 7, { flipped: true })

// The fried egg taps the lid. Steam lifts the beach ball into the inverted switch.
const kettle = add('kettle', -1.43, 5.5, { flipped: true })
add('beach', -2.28, 7.25)
add('switch', -2.28, 10.8, { angle: 180 })
add('outlet', -4, 9.8)
const toastMotor = add('motor', -5.5, 7.85)
const toastBelt = add('belt', -7.9, 4.5, { length: 6.8, strength: 0.65 })
cables.push([toastMotor, toastBelt, 'belt'])
const toast = add('toast', -10.65, 5)
add('skillet', -2.1, 1.25)
add('pipe', -3.08, 8.75, { length: 3.5, angle: 90 })

// Two paths to the same brass tray. The egg rings the bell on the high road.
// Toast comes in underneath, hits the service switch and lands on the egg.
add('plank', 4.08, 4.38, { length: 8.5, angle: -9 })
add('belt', 5.45, 1.94, { length: 5.35 })
add('pipe', 10.35, 1.17, { length: 1.22, angle: 90 })
const bell = add('bell', 9.86, 4.3)
add('pipe', 9.86, 5.6, { length: 1.26, angle: 90 })
add('pipe', 9.12, 0.35, { length: 2.55 })
add('pipe', 8.1, 1.15, { length: 1.16, angle: 90 })
add('switch', 10.01, 2, { angle: 90 })
const service = add('outlet', 11.17, 0.47)
add('lamp', 11.17, 2.05)
const light = add('lamp', 11.17, 3.8)
cables.push([service, light, 'wire'])

// Meshed gears on each conveyor motor power the mixers at opposite ends.
for (let i = 0; i < 5; i++) add('gear', -3.3 + i * 1.52, 14.04)
const dynamo = add('dynamo', 4.7, 14.04)
add('mixer', 6.83, 13.9)
const socket = add('outlet', 8.68, 14.06)
add('lamp', 10.46, 13.9)
cables.push([dynamo, socket, 'wire'])
const lowerGear = add('gear', -5, 2.59)
cables.push([toastMotor, lowerGear, 'belt'])
add('gear', -6.52, 2.59)
add('gear', -8.04, 2.59)
add('dynamo', -10, 2.59)
add('outlet', -9, 0.72)
add('mixer', -10.75, 0.72)
add('mixer', -7.25, 0.72)

// Coffee chute, shelves and stove tops.
add('pipe', -9.94, 10.95, { length: 3, angle: 90 })
add('pipe', -8.47, 10.95, { length: 3, angle: 90 })
add('girder', -9.15, 8.56, { length: 3.65 })
add('logs', -10.57, 12.45, { length: 1.78 })
add('girder', 8.9, 13.46, { length: 5.35 })
add('bricks', 8.49, 6.44, { length: 5.17 })
add('plank', -1.43, 5.28, { length: 2 })
add('bricks', -2.1, 0.69, { length: 3.8 })
add('logs', 5.45, 1.39, { length: 5.4 })
add('plank', -8, 0.5, { length: 7.15 })

export default {
  id: 'breakfast',
  title: 'Eggs Machina',
  blurb: 'One drop of coffee sets off two skillets, three mixers and a flying egg.',
  icon: 'kettle',
  aqua: true,
  duration: 15,
  build,
  links: [],
  cables,
  cuts: [],
  cues: [
    [0, 'One drop of coffee wakes the kitchen.'],
    [3.3, 'The egg takes the express lane.'],
    [5.5, 'Sunny side up! Aim for the kettle lid.'],
    [7.4, 'A puff of steam sends the toast on its way.'],
    [12.1, 'Order up! Egg on toast, upside down.'],
  ],
  check({ nodes }) {
    const yolk = nodes[egg].body.translation()
    const slice = nodes[toast].body.translation()
    return (
      [egg, kettle, toast, bell, light].every((i) => nodes[i].active) &&
      Math.abs(yolk.x - 9.12) < 0.75 &&
      Math.abs(yolk.y - 1.17) < 0.1 &&
      Math.abs(slice.x - yolk.x) < 0.7 &&
      slice.y > yolk.y + 0.75 &&
      slice.y < yolk.y + 1.15
    )
  },
}
