// Clip names are shared by the workshop and the demo player. A part can
// make several kinds of sound as it changes state (e.g. a pane can ring
// without breaking or a saw can spin without biting into wood).
export const clips = [
  'rocket',
  'thrust',
  'glass',
  'tink',
  'laser',
  'beam',
  'ricochet',
  'tap',
  'wood',
  'clack',
  'toggle',
  'chime',
  'rubber',
  'metal',
  'spring',
  'start',
  'boom',
  'cannon',
  'burst',
  'spark',
  'rush',
  'air',
  'drive',
  'fuse',
  'relay',
  'drip',
  'sizzle',
  'kettle',
  'horn',
  'cut',
  'latch',
  'squeak',
  'pop',
  'brake',
  'gears',
]
  .map((name) => 'fx-' + name)
  .concat('win')

export const beams = { laser: 0.82, greenLaser: 1, blueLaser: 1.22 }
const optical = new Set(['mirror', 'prism', 'beamSplitter', 'redFilter', 'greenFilter', 'blueFilter'])
const glass = new Set([...optical, 'glass', 'fishbowl', 'magnifier', 'tube', 'elbow', 'funnel'])
const resonant = new Set([
  'iron',
  'metal',
  'steel',
  'girder',
  'pipe',
  'gear',
  'drum',
  'gate',
  'weight',
  'pulley',
  'cannon',
  'silverColumn',
  'drill',
  'jack',
  'ramPress',
  'striker',
  'freightLift',
])
const padded = new Set([
  'rubber',
  'ball',
  'tennis',
  'bounce',
  'soccer',
  'basketball',
  'beach',
  'balloon',
  'hay',
])
const liquid = new Set(['waterDrop', 'coffeeDrop'])
const defaults = {
  click: 'tap',
  pick: 'tap',
  drop: 'wood',
  switch: 'toggle',
  bell: 'chime',
  glass: 'glass',
  boing: 'spring',
  motor: 'start',
  run: 'start',
  stop: 'toggle',
  pop: 'pop',
  squeak: 'squeak',
  pocket: 'clack',
  shutter: 'latch',
  sizzle: 'sizzle',
  kettle: 'kettle',
  drip: 'drip',
}

export function cueFor(name, material, other) {
  if (name === 'knock') {
    if (liquid.has(material) || liquid.has(other)) return 'drip'
    if (glass.has(material) || glass.has(other)) return 'tink'
    if (material === 'cueBall' || material === 'stripeBall') return 'clack'
    if (padded.has(material) || padded.has(other)) return 'rubber'
    if (resonant.has(material) || resonant.has(other)) return 'metal'
    return 'wood'
  }
  if (name === 'boom') return material === 'cannon' || material === 'lightCannon' ? 'cannon' : 'boom'
  if (name === 'whoosh') return material === 'rocket' ? 'rocket' : 'rush'
  if (name === 'zap') return !material || beams[material] ? 'laser' : 'relay'
  if (name === 'spark') return optical.has(material) ? 'ricochet' : 'spark'
  if (name === 'squeak') {
    if (material === 'horn') return 'horn'
    if (material === 'powerSaw') return 'cut'
    if (material === 'truck') return 'brake'
  }
  if (name === 'switch' && (material === 'trapDoor' || material === 'gate')) return 'latch'
  if (name === 'motor' && material === 'gate') return 'latch'
  if (name === 'bell' && material === 'lamp') return 'relay'
  return defaults[name]
}

// Per-clip gain and playback rate, before the device's own volume and
// impact strength. A little pitch variation keeps repeated hits distinct.
const mix = {
  click: [0.32, 1.32],
  pick: [0.31, 1.15],
  drop: [0.53, 0.86],
  switch: [0.55, 1],
  bell: [0.63, 1],
  glass: [0.84, 1.03],
  boing: [0.46, 1.33],
  spark: [0.42, 1.4],
  motor: [0.42, 1.13],
  run: [0.59, 1.32],
  stop: [0.53, 0.82],
  pop: [0.77, 1.05],
  pocket: [0.67, 0.73],
  shutter: [0.65, 1.08],
}
const timbre = {
  rocket: [0.9, 1.28],
  ricochet: [0.72, 1.16],
  relay: [0.39, 1.45],
  cut: [0.66, 1.16],
  horn: [0.63, 1.06],
  drip: [0.64, 1],
  sizzle: [0.58, 1.1],
  kettle: [0.52, 1.2],
  squeak: [0.46, 0.95],
  brake: [0.4, 1.55],
}
export function mixFor(name, cue, type) {
  if (cue === 'laser') return [0.83, beams[type] ?? 1]
  if (cue === 'relay' && type === 'magnet') return [0.29, 1.95]
  if (cue === 'ricochet' && type === 'beamSplitter') return [0.68, 0.88]
  if (name === 'bell' && type === 'photocell') return [0.43, 1.52]
  return timbre[cue] ?? mix[name] ?? [0.55, 1]
}
