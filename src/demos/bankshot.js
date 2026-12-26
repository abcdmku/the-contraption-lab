import { part, size } from '../parts.js'

// Two interleaved spirals, half a turn apart. Lay out the banks by their
// centers so the return trip has the same clearance on both sides.
function spiral(side) {
  function at(type, x, y, angle = 0) {
    return part(type, side * x, 0, angle + (side < 0 ? -180 : 0), 8 + side * y - size(type)[1] / 2)
  }
  const rail = (x, y, angle, length) => ({ ...at('feltRail', x, y, angle), length })

  return [
    at('poolCue', -7.7, 5.5),
    at('cueBall', -5.05, 5.5),
    rail(9.9, 5.5, -45, 2.1),
    rail(9, -3.65, 45, 2),
    rail(-6.96, -2.9, 135, 2.1),
    rail(-6.24, 1.6, 225, 1.7),

    // The white grazes the stripe after the fourth bank. The cut sends
    // the stripe to the outside pocket and the white to the inside one.
    at('stripeBall', 1, 1.58),
    at('pocket', 4.8, 6.65),
    at('pocket', 4.3, -1.92),
    rail(11.35, 3.475, 90, 6.95),
    rail(11.35, -3.475, 90, 6.95),
    rail(-7.7, 7.2, 0, 7.8),
    rail(0.05, 7.2, 0, 7.7),
    rail(8.65, 7.2, 0, 5.9),

    ...[-2.5, 0, 2.5, 7].map((x) => at('rollover', x, 5.5)),
    ...[3.4, 1.2, -1].map((y) => at('dropTarget', 9, y)),
    ...[2.5, 0, -2.5].map((x) => at('rollover', x, -2.9)),
    at('rollover', -6, 0),
    at('rollover', 2.25, 0),
    at('rollover', 3.5, 4.44),
  ]
}

export default {
  id: 'bankshot',
  title: 'Spiral Snooker',
  blurb: 'Two shots spiral through six bullseyes and sink all four balls.',
  icon: 'stripeBall',
  aqua: true,
  duration: 11.25,
  build: [...spiral(1), ...spiral(-1)],
  links: [],
  cables: [],
  cuts: [],
  cues: [
    [0, 'Follow the white balls around the table.'],
    [1.55, 'Watch the bullseyes fall in pairs!'],
    [3.5, 'Two more banks to reach the center.'],
    [6.2, 'A glancing blow splits each pair.'],
    [8.45, 'Do the stripes have enough speed?'],
  ],
  check(sim) {
    const pockets = sim.nodes.filter((n) => n.type === 'pocket')
    return (
      pockets.filter((n) => n.caught === 'cueBall' && n.pulse > 8).length === 2 &&
      pockets.filter((n) => n.caught === 'stripeBall' && n.pulse > 10).length === 2 &&
      sim.nodes.every((n) => n.type === 'feltRail' || n.active)
    )
  },
}
