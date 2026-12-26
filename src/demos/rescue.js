import { part } from '../parts.js'

const build = []
const cables = []
function add(type, x, y, options = {}) {
  return build.push({ ...part(type, x, 0, 0, y), ...options }) - 1
}

// The lookout uses a sleeping cat as a springboard to the attic wheel.
add('clockMouse', -10.4, 9.7)
add('girder', -8.35, 9.16, { length: 6.3 })
const spring = add('catapultCat', -4.2, 8.55)
add('bricks', 1.72, 12.03, { length: 4.94 })
add('cheddar', 0.85, 12.6)
const wheel = add('mouseWheel', 2.95, 12.59)
add('plank', 0, 3.8, { length: 18.8 })
add('plank', -10.5, 3.8, { length: 2.2 })
add('plank', 10.5, 3.8, { length: 2.2 })
add('bricks', 0, 0.44, { length: 15 })

// The fan spins the pinwheel, which powers the conveyor motor.
const wind = add('outlet', 5.5, 12.98)
const fan = add('fan', 7.15, 12.6)
cables.push([wind, fan, 'wire'])
const pinwheel = add('pinwheel', 10.38, 12.85)
add('outlet', 10.38, 10.58)
const motor = add('motor', 8.29, 10.38)
const belt = add('belt', 8.65, 7.5, { length: 5.7, strength: 0.8, flipped: true })
cables.push([motor, belt, 'belt'])
add('steel', 10.72, 8.16)
add('girder', 8.9, 12.16, { length: 5.45 })
add('bricks', 8.65, 6.94, { length: 5.7 })
add('pipe', 11.46, 9.01, { angle: 90, length: 1.8 })

// The first bowl distracts the right cat. Only the second hides the
// release button, giving the two cellar mice a simultaneous getaway.
const rescue = [spring, wheel, pinwheel]
for (const side of [-1, 1]) {
  const outward = side < 0 ? { flipped: true } : {}
  const inward = side > 0 ? { flipped: true } : {}
  if (side < 0) add('button', -3.65, 4.02)
  rescue.push(add('fishbowl', side * 3.65, side < 0 ? 4.19 : 4.02, outward))
  rescue.push(add('curiousCat', side * 10.4, 4.2, inward))
  add('stone', side * 9.55, 0.44, { length: 4.1 })
  add('clockMouse', side * 1.15, 1.12, outward)
  add('gate', side * 3.1, 1)
  add('cheddar', side * 6.2, 1)
  rescue.push(add('mouseHouse', side * 10.05, 1))
}

// The ball comes to rest against the signal switch.
add('switch', -5, 4.02)
const socket = add('outlet', -5.5, 6.17)
add('lamp', -7.55, 6.17)
add('girder', -7.75, 5.73, { length: 6.54 })
const light = add('lamp', -9.7, 6.17)
cables.push([socket, light, 'wire'])

add('cheddar', -7.4, 9.6)
const airborne = add('cheddar', -1.9, 14.12)
add('plank', -9.3, 12.1, { length: 4.5 })
add('hay', -10.1, 12.32)
add('hay', -8.5, 12.32)
add('hay', -9.3, 13.67)
add('logs', -11.38, 10.575, { length: 2.5, angle: 90 })
for (let i = 0; i < 5; i++) add('gear', 5.32 - i * 1.52, 9.32)
add('plank', -4.2, 8.33, { length: 2.5 })
add('logs', 0, 2.1, { length: 2.8, angle: 90 })

export default {
  id: 'rescue',
  title: 'The Cheese Heist',
  blurb: 'One acrobatic mouse must distract two cats and spring the cellar crew.',
  icon: 'clockMouse',
  aqua: true,
  duration: 12,
  build,
  links: [],
  cables,
  cuts: [],
  cues: [
    [0, 'Step lightly around the sleeping cat.'],
    [1.7, 'Grab the cheese in midair!'],
    [4, 'A little mouse power starts the fan.'],
    [6.4, 'Two cats. Two bowls. One steel ball.'],
    [8.4, 'The gates are down! Run for the cheese!'],
  ],
  check({ nodes }) {
    return [airborne, light, ...rescue].every((i) => nodes[i].active)
  },
}
