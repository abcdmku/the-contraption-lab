import { part, rad, size } from '../parts.js'

// Each beam crosses 10.8 units between reflections at 15° from vertical.
// Centre the splitters in the diamonds between those two paths.
const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y - size(type)[1] / 2)
const pitch = 10.8 * Math.tan(rad(15))
const build = [at('outlet', 0, 1.18), { ...at('girder', 0, 14.9), length: 15 }]
const cables = []
for (const sign of [-1, 1]) {
  const place = (type, x, y, angle, flipped = false) => {
    const item = at(type, sign * x, y, angle)
    if (flipped) item.flipped = true
    return build.push(item) - 1
  }
  build.push(
    { ...at('pipe', 8.75 * sign, 13.65, -45 * sign), length: 3.75 },
    { ...at('pipe', 10 * sign, 10.5, 90), length: 4 },
  )
  place(sign < 0 ? 'laser' : 'blueLaser', 2.5 * pitch, 13.4, 75 * sign, sign > 0)
  for (const x of [0.5 * pitch, 1.5 * pitch]) {
    place('mirror', x, 13.4)
    place('mirror', x, 2.6)
    place('beamSplitter', x, 8, sign * 45)
    place('photocell', x, 10.12)
    const cell = place('photocell', x, 5.88)
    if (x < pitch) cables.push([cell, 0, 'wire'])
  }
  // A tennis ball from either cannon opens both shutters. Light from
  // opposite ends of a splitter feeds the two cells above and below it.
  place('lightCannon', 7.25, 3.3, 45 * sign, sign < 0)
  place('button', 10.45, 5.7, 90 * sign)
  place('greenLaser', 9.9, 8, 0, sign > 0)
  place('gate', 8.35, 8.15)
  place('lamp', 1.24, 1.18)
  place('magnifier', 2.51, 1.18, 0, sign < 0)
  for (let i = 0; i < 6; i++) place('sparkler', 3.65 + 1.28 * i, 1.02)
  place('rocket', 11.1, 1.72)
}

export default {
  id: 'spectrum',
  title: 'Laser Loom',
  blurb: 'Two lasers weave a net of diamonds. Can a tennis ball light the fuse?',
  icon: 'greenLaser',
  aqua: false,
  duration: 8,
  build,
  links: [],
  cables,
  cuts: [],
  cues: [
    [0, 'Red and blue race from corner to corner.'],
    [2.2, 'Watch the two cannons below.'],
    [3.7, 'Two shots open the gates!'],
    [4.9, 'Eight cells lit. Watch the sparks spread.'],
    [6.4, 'Twin liftoff!'],
  ],
  check({ nodes }) {
    const lit = (type) => nodes.filter((n) => n.type === type && n.active).length
    return (
      lit('button') === 2 &&
      lit('photocell') === 8 &&
      lit('sparkler') === 12 &&
      nodes.filter((n) => n.type === 'rocket' && n.body.translation().y > 16).length === 2
    )
  },
}
