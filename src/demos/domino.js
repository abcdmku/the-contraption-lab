import { part, size } from '../parts.js'

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const rail = (type, x, top, length) => ({ ...p(type, x, top - size(type)[1]), length })

function tier(type, top, direction) {
  return [
    rail(type, 0, top, 17.25),
    ...Array.from({ length: 11 }, (_, i) => p('domino', direction * (1.35 * i - 6.5), top)),
  ]
}

function chute(side, top) {
  return [
    ...[0, 1.65, 3.3].map((drop) => p('rollover', side * 10, top - drop)),
    { ...p('pipe', side * 11.45, top - 1.2, 90), length: 6 },
  ]
}

// Work back up the three decks, closing in from both ends on the last one.
function charges(underside, delays) {
  return delays.map((delay, i) => ({
    ...p('remoteBomb', (i - 2) * 3.5, underside - size('remoteBomb')[1], 180),
    delay,
  }))
}

export default {
  id: 'domino',
  title: 'Domino Demolition',
  blurb: 'One baseball, 33 dominoes and a very bad day for three bridges.',
  icon: 'domino',
  aqua: false,
  duration: 18,
  build: [
    p('cannon', -10.5, 13.5, 6),
    rail('girder', -10.125, 13.4, 3),
    p('dropTarget', -8, 13.5),
    ...tier('girder', 13.5, 1),
    { ...p('bowling', 8.5, 13.5), massFactor: 0.3 },

    ...chute(1, 13.15),
    p('trampoline', 10.2, 7.85, 44),
    ...tier('bricks', 8.25, -1),
    p('basketball', -8.5, 8.25),

    ...chute(-1, 7.9),
    // A full swing sends the basketball sailing over the first domino.
    { ...p('flipper', -10, 2.25, -20), strength: 0.35 },
    ...tier('pipe', 3, 1),
    p('detonator', 8.85, 3.6, 90),
    { ...p('pipe', 9.76, 4.1, 90), length: 3.46 },
    { ...p('pipe', 9.0875, 2.58), length: 0.925 },

    ...charges(2.58, [1.1, 0.95, 0.8, 0.65, 0.5]),
    ...charges(7.69, [1.25, 1.4, 1.55, 1.7, 1.85]),
    ...charges(13.06, [2, 2.15, 2.3, 2.15, 2]),
  ],
  links: [],
  cables: [],
  cuts: [],
  cues: [
    [0, 'One cannon shot starts all three rows.'],
    [3.8, 'Watch the bowling ball bank off the trampoline.'],
    [8.5, 'The basketball gets a pinball assist.'],
    [11.7, 'The last domino has a button to push.'],
    [14.8, 'Duck! The wave is coming back up.'],
  ],
  check(sim) {
    const stars = sim.nodes.filter((n) => n.type === 'rollover' && n.active)
    const blasts = sim.nodes.filter((n) => n.type === 'remoteBomb' && n.spent)
    return stars.length === 6 && blasts.length === 15
  },
}
