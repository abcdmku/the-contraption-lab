import { part, size } from '../parts.js'

const build = []
function place(type, x, y, options = {}) {
  build.push({ ...part(type, x, 0, 0, y), ...options })
}

// Stack the balls just clear of the shutters and one another.
function load(x, y, delay, balls) {
  place('hopper', x, y, { delay })
  y += 0.23
  for (const type of balls) {
    place(type, x, y, { rebound: 0.43 })
    y += size(type)[1] + 0.03
  }
}

for (const side of [-1, 1]) {
  load(8.55 * side, 12.52, 0.5, ['bounce', 'beach', 'tennis'])
  load(5.7 * side, 12.8, 2.1, ['basketball', 'soccer'])
  load(2.85 * side, 13.15, 3.75, ['ball', 'beach'])

  // Round gear faces feed two counter-rotating paddles from opposite sides.
  place('pipe', 9.99 * side, 7.34, { angle: 90, length: 10.3 })
  place('pipe', 1.25 * side, 7.65, { angle: 90, length: 11.02 })
  place('girder', 5.62 * side, 2.21, { length: 8.3 })
  place('rotor', 5.62 * side, 7.4, { angle: -20 * side, strength: 0.75, flipped: side < 0 })
  place('gear', 2.24 * side, 9.6)
  place('gear', 9.01 * side, 9.6)
  place('rollover', 5.62 * side, 9.7)
  place('rollover', 2.73 * side, 7.14)
  place('rollover', 8.5 * side, 7.14)
  place('pipe', 2.57 * side, 5.13, { angle: -28 * side, length: 2.65 })
  place('pipe', 8.65 * side, 5.13, { angle: 28 * side, length: 2.65 })
  place('bell', 5.62 * side, 2.655)

  // Light the inner pair first. The relays hold off the ignition lamps.
  place('outlet', 1.6 * side, 0.6)
  place('lamp', 3.05 * side, 0.44)
  place('relay', 4.65 * side, 0.54)
  place('outlet', 6.33 * side, 0.6)
  place('lamp', 7.76 * side, 0.44)
  place('magnifier', 9.15 * side, 0.56, { flipped: side < 0 })
  place('rocket', 10.78 * side, 1.4)
}

// Lower gravity stretches out the glass breaks. Extra mass lets the ball
// carry enough energy to break every pane on the way down to the switch.
place('hopper', 0, 13.5, { delay: 6 })
place('bowling', 0, 13.73, { massFactor: 2, gravity: 0.2 })
for (const y of [11.5, 9.3, 7.1, 4.9]) {
  place('glass', 0, y, { length: 2.02 })
  place('rollover', 0, y - 1.62)
}
place('switch', 0, 1.3)

export default {
  id: 'cascade',
  title: 'Starfall Arcade',
  blurb: 'Fifteen balls light ten stars and launch a pair of jackpot rockets.',
  icon: 'rollover',
  aqua: false,
  duration: 13.75,
  build,
  links: [],
  cables: [],
  cuts: [],
  cues: [
    [0, 'The outside hoppers go first.'],
    [2, 'Watch the paddles bat the balls into stars.'],
    [3.9, 'Two bells guard the collection trays.'],
    [6, 'One bowling ball. Four sheets of glass.'],
    [10, 'Follow the lights out to the launch pads!'],
  ],
  check(sim) {
    const targets = ['rollover', 'bell', 'glass', 'rocket']
    return (
      sim.nodes.filter((n) => targets.includes(n.type) && n.active).length === 18 &&
      sim.loose.length === 15 &&
      sim.loose.every((n) => {
        const { x, y } = n.body.translation()
        return y > 2 && y < 4.5 && Math.abs(x) < 9.8
      })
    )
  },
}
