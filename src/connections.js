import { parts, size } from './parts.js'
import { canPower, powerConnections } from './packs/power/rules.js'

// Distance between device centers for automatic hookups. A zero range means
// a lead must be fitted by hand, even if the parts are touching.
const ranges = {
  switch: { outlet: 2.6 },
  outlet: {
    motor: 2.6,
    mixer: 2.6,
    lamp: 2.6,
    bomb: 2.6,
    jack: 2.6,
    fan: 0,
    drill: 2.6,
    vacuum: 2.6,
    powerSaw: 2.6,
    electromagnet: 2.6,
  },
  motor: { gear: 4, pulley: 4, jack: 2.7, switch: 2, belt: 0 },
  pulley: { gear: 4, pulley: 4, switch: 2, jack: 0, belt: 0 },
  gear: { gear: 1.85, pulley: 4, switch: 2, jack: 0, belt: 0 },
}
// These parts handle their own activation effects and timing. All their
// outlet connections still go through the same graph as the editor.
const generators = {
  pinwheel: 2.7,
  mouseWheel: 3,
  weighbridge: 2.6,
  waterWheel: 2.65,
  photocell: 2.6,
  depot: 3,
}
const appliances = { kettle: 2.6, waterPump: 2.65 }
function packRange(a, b) {
  if (b === 'outlet') return generators[a]
  if (a === 'outlet') return appliances[b]
}
export function packWire(a, b) {
  return !!packRange(a, b) || canPower(a, b)
}
export function outputKind(a, b) {
  if (packWire(a, b)) return 'wire'
  if (ranges[a]?.[b] != null) return a === 'outlet' || a === 'switch' ? 'wire' : 'belt'
  return null
}

// Either click order is valid. A reverse flag tells the editor to swap the
// endpoints before saving [fromIndex, toIndex, kind] to the cables array.
export function canLink(a, b) {
  if (!Object.hasOwn(parts, a) || !Object.hasOwn(parts, b)) return null
  const direct = outputKind(a, b)
  if (direct) return { kind: direct, reverse: false }
  const backward = outputKind(b, a)
  return backward ? { kind: backward, reverse: true } : null
}

// Use the same test for the direction of rotation and the visible belt.
export function gearsMesh(a, b, manual) {
  return !manual && a.type === 'gear' && b.type === 'gear' && Math.hypot(a.x - b.x, a.y - b.y) <= 1.55
}

const key = (a, b) => (a < b ? a + ':' + b : b + ':' + a)

// Resolve a single physical lead per pair. Explicit cables have no length
// limit. Cuts block automatic reconnection in either direction after a move.
export function leads(items, { cables = [], cuts = [], links = [] } = {}) {
  const used = new Set()
  const result = []
  function add(from, to, kind, manual = false) {
    const pair = key(from, to)
    if (used.has(pair)) return
    used.add(pair)
    result.push(manual ? { from, to, kind, manual } : { from, to, kind })
  }
  for (const [a, b, kind] of cables) {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || !items[a] || !items[b]) continue
    const pair = canLink(items[a].type, items[b].type)
    if (!pair || pair.kind !== kind) continue
    if (pair.reverse) add(b, a, kind, true)
    else add(a, b, kind, true)
  }
  for (const [a, b] of cuts) used.add(key(a, b))
  for (const edge of powerConnections(items)) add(edge.from, edge.to, edge.kind)
  const centers = items.map((p) => p.y + size(p.type)[1] / 2)
  for (let i = 0; i < items.length; i++) {
    const a = items[i]
    if (!ranges[a.type] && !generators[a.type]) continue
    for (let j = 0; j < items.length; j++) {
      if (i === j) continue
      const b = items[j]
      const range = ranges[a.type]?.[b.type] ?? packRange(a.type, b.type)
      if (!range) continue
      const distance = Math.hypot(a.x - b.x, centers[i] - centers[j])
      if (distance > range) continue
      // Guides sharing a rope already have a physical connection. They
      // should not silently acquire a parallel drive belt as well.
      if (
        a.type === 'pulley' &&
        b.type === 'pulley' &&
        links.some((path) => path.includes(i) && path.includes(j))
      )
        continue
      add(i, j, outputKind(a.type, b.type))
    }
  }
  return result
}
