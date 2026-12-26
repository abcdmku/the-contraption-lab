import { part } from '../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const rail = (type, x, y, length, angle = 0) => ({ ...p(type, x, y, angle), length })
const sides = [-1, 1]
const deck = 1.09

// Each bank is one sparkler taller. The split shoes leave both rocket
// fuses exposed to the spray. The aerial charges share the red plunger.
const banks = [
  { x: 4.12, angle: 2.5, shoe: 0.455, delay: 2.2 },
  { x: 7.16, angle: 5, shoe: 0.472, delay: 3.35 },
  { x: 10.2, angle: 8, shoe: 0.494, delay: 4.55 },
]
function wing(side) {
  const pieces = [
    p('baseball', 1.2 * side, deck),
    p('match', 2.2 * side, deck),
    rail('bricks', 7.2 * side, 0.53, 8.9),
  ]
  // Space the wicks so each flame lights just its nearest neighbor.
  for (const x of [3.1, 5.13, 6.15, 8.17, 9.19]) pieces.push(p('candle', x * side, deck))
  for (const [tier, bank] of banks.entries()) {
    const x = bank.x * side
    const height = 4.55 + 2.2 * tier
    for (let i = 0; i <= tier; i++) pieces.push(p('sparkler', x, deck + 2.2 * i))
    for (const d of sides) {
      const angle = -bank.angle * d
      pieces.push(rail('girder', x + 1.12 * d, height - bank.shoe, 0.56, angle))
      pieces.push(p('rocket', x + 0.82 * d, height, angle))
    }
    pieces.push({ ...p('remoteBomb', x, 11.9 + tier), delay: bank.delay })
  }
  return pieces
}

export default {
  id: 'launch',
  title: 'Skyrocket Symphony',
  blurb: 'One steel ball fires twelve rockets in three sparkling salvos.',
  icon: 'rocket',
  aqua: true,
  duration: 9.8,
  build: [
    p('steel', -1.25, 14.4),
    rail('plank', -0.6, 13.34, 2.85, -24),
    rail('plank', 0.6, 10.93, 2.85, 24),
    rail('plank', -1.44, 8.25, 1.04, -9),
    ...sides.map((s) => rail('pipe', 2.1 * s, 10.39, 9.8, 90)),
    p('detonator', 0, 5.7),
    rail('girder', 0, 5.26, 4.7),
    rail('girder', 0, 0.65, 5.5),
    p('remoteBomb', 0, deck),
    ...sides.flatMap(wing),
  ],
  links: [],
  cables: [],
  cuts: [],
  cues: [
    [0, 'The steel ball starts the countdown.'],
    [3.1, 'Watch the red plunger at the foot of the chute.'],
    [4.55, 'One blast sends two baseballs into the matches!'],
    [5.85, 'Four away! Follow the sparks out to the sides.'],
    [8, 'Here come the last four!'],
  ],
  check(sim) {
    const rockets = sim.nodes.filter((n) => n.type === 'rocket')
    const charges = sim.nodes.filter((n) => n.type === 'remoteBomb')
    return (
      rockets.length === 12 &&
      rockets.every((n) => n.body.translation().y > 17) &&
      charges.length === 7 &&
      charges.every((n) => n.spent)
    )
  },
}
