import R from '@dimforge/rapier3d-compat'
import { size, dynamic, rad } from './parts.js'
import { gearsMesh, leads, outputKind, packWire } from './connections.js'
import { facing } from './orientation.js'
import { tips, burnTime, sprayHeight } from './packs/ignition/rules.js'
const switches = new Set(['switch', 'flashlight', 'match'])
const fuses = new Set(['candle', 'match', 'rocket', 'bomb', 'oilLamp', 'sparkler', 'remoteBomb'])
const flames = new Set(['match', 'candle', 'flint', 'oilLamp', 'sparkler'])
const delays = { wire: 0.13, belt: 0.26, light: 0.17, fire: 0.31 }
// These devices announce the start of their actual motion in the tool step.
const selfVoiced = new Set(['drill', 'powerSaw', 'vacuum', 'electromagnet'])
const cues = {
  switch: 'switch',
  flashlight: 'click',
  motor: 'motor',
  mixer: 'motor',
  outlet: 'zap',
  lamp: 'bell',
  gear: 'click',
  pulley: 'click',
  rocket: 'whoosh',
  jack: 'squeak',
  belt: 'motor',
  fan: 'whoosh',
}

// Resolve all offsets in each part's local frame. The lens, bulb and wicks
// sit above the center of the model and the rocket has its fuse underneath.
function frame(item, index) {
  const [w, h] = size(item.type)
  const angle = rad(item.angle || 0)
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const sign = facing(item),
    x = item.x,
    y = item.y + h / 2
  function point(u, v) {
    u *= sign
    return { x: x + c * u - s * (v - h / 2), y: y + s * u + c * (v - h / 2) }
  }
  const type = item.type
  let wick
  if (type === 'rocket') wick = point(0, 0.16)
  if (type === 'candle') wick = point(0, 1.4)
  if (type === 'match') wick = point(0, 1.19)
  if (type === 'bomb') wick = point(0.448, 1.086)
  if (tips[type]) wick = point(...tips[type])
  const lens = type === 'magnifier' ? point(0, 1) : null
  const receiver = type === 'solar' ? point(0, 0.973) : lens || wick
  const emitter =
    type === 'lamp' ? point(0, 1.12) : type === 'flashlight' ? point(0.75, 0.365) : lens || wick
  return { x, y, w, h, s, c, sign, point, type, index, wick, receiver, emitter }
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

function link(a, b) {
  if (b.type === 'magnifier' || b.type === 'solar') {
    const panel = b.type === 'solar'
    if (
      a.type === 'lamp' ||
      a.type === 'oilLamp' ||
      (panel && (a.type === 'candle' || a.type === 'sparkler'))
    ) {
      if (distance(b.receiver, a.emitter) <= (panel ? 3.65 : 2.7)) return 'light'
    }
    if (a.type === 'flashlight') {
      const dx = b.receiver.x - a.x,
        dy = b.receiver.y - a.y
      const along = a.sign * (dx * a.c + dy * a.s)
      const across = Math.abs(dy * a.c - dx * a.s)
      // Project the panel's rectangular face onto the axes of the beam. A
      // circular lens has the same aperture regardless of its rotation.
      const c = Math.abs(b.c * a.c + b.s * a.s),
        s = Math.abs(b.s * a.c - b.c * a.s)
      const reach = along - (panel ? 0.95 * c + 0.47 * s : 0.22)
      const halfWidth = panel ? 0.95 * s + 0.47 * c : 0.19
      const beam = 0.27 + 0.176 * Math.max(0, reach - 0.75)
      if (along > 0.75 && reach <= 3.03 && across <= beam + halfWidth) return 'light'
    }
  }
  if (b.wick && b.type !== 'flint') {
    if (a.type === 'magnifier' && distance(a.point(1.075, 1), b.wick) < 0.7) return 'light'
    if (flames.has(a.type) && distance(a.wick, b.wick) <= 1.38) return 'fire'
    if (a.type === 'sparkler') {
      const dx = b.wick.x - a.wick.x,
        dy = b.wick.y - a.wick.y
      const height = dy * a.c - dx * a.s
      const width = Math.abs(dx * a.c + dy * a.s)
      if (height > 0 && height <= sprayHeight && width < 0.2 + height * 0.31) return 'fire'
    }
  }
}

function components(items) {
  return items
    .map((item, i) =>
      switches.has(item.type) ||
      fuses.has(item.type) ||
      item.type === 'flint' ||
      item.type === 'lamp' ||
      item.type === 'magnifier' ||
      item.type === 'solar'
        ? frame(item, i)
        : null,
    )
    .filter(Boolean)
}

function opticalLinks(devices, simulate = false) {
  const edges = []
  for (const a of devices)
    for (const b of devices) {
      if (a === b) continue
      const kind = link(a, b)
      if (!kind) continue
      const edge = { from: a.index, to: b.index, kind }
      if (simulate && (kind === 'light' || tips[a.type] || tips[b.type])) {
        const { x, y } = a.emitter
        edge.ray = new R.Ray({ x, y, z: 0 }, { x: b.receiver.x - x, y: b.receiver.y - y, z: 0 })
      }
      edges.push(edge)
    }
  return edges
}

// Return one record for each visible lead, plus optical and fire paths.
export function connections(items, plan = {}) {
  return [...leads(items, plan), ...opticalLinks(components(items))]
}

// The static network survives between ticks. Spawners add potential switch
// triggers during play, so refresh on an addition as well as on reset.
const circuits = new WeakMap()
const emptyPlan = {}

// Call after all bodies are created and before the first drive step. The same
// physical lead may pass torque either way (e.g. pulley to gear), without
// rendering two belts. Never apply generic delays to pack-specific devices.
export function prepareCircuits(nodes, plan = emptyPlan) {
  const devices = components(nodes)
  const sensors = devices.filter((d) => switches.has(d.type))
  const bombs = devices.filter((d) => d.type === 'bomb')
  const edges = opticalLinks(devices, true)
  for (const n of nodes) {
    n.powerInputs = []
    n.powerOutputs = []
    if (n.type === 'belt' || n.type === 'fan' || n.type === 'jack') n.wired = false
  }
  function connect(from, to, kind, manual) {
    const a = nodes[from],
      b = nodes[to]
    if (packWire(a.type, b.type)) {
      a.powerOutputs.push(b)
      b.powerInputs.push(a)
    } else {
      if (b.type === 'belt' || b.type === 'fan' || b.type === 'jack') b.wired = true
      edges.push({ from, to, kind, mesh: gearsMesh(a, b, manual) })
    }
  }
  for (const { from, to, kind, manual } of leads(nodes, plan)) {
    connect(from, to, kind, manual)
    if (outputKind(nodes[to].type, nodes[from].type) === kind) connect(to, from, kind, manual)
  }
  const movers = nodes
    .filter((n) => dynamic.includes(n.type))
    .map((n) => ({
      node: n,
      reach: Math.hypot(...size(n.type).slice(0, 2)) / 2,
    }))
  circuits.set(nodes, { count: nodes.length, sensors, bombs, movers, edges, plan })
}

// A tilted domino can touch an actuator with its tip even when the center is
// far away. After a cheap distance check, let Rapier test the actual shapes.
function touches(sensor, housing, mover, reach) {
  if (mover.spent || !mover.body.isEnabled()) return false
  const pos = mover.body.translation()
  if (Math.hypot(pos.x - sensor.x, pos.y - sensor.y) > reach + Math.hypot(sensor.w, sensor.h) / 2 + 0.055)
    return false
  for (let i = 0; i < mover.body.numColliders(); i++) {
    const hit = mover.body.collider(i)
    if (!hit.isSensor() && housing.contactCollider(hit, 0.055)) return true
  }
  return false
}

export function power(nodes, time, sound = () => {}, plan = emptyPlan, world) {
  const cached = circuits.get(nodes)
  if (cached?.count !== nodes.length || cached.plan !== plan) prepareCircuits(nodes, plan)
  const { sensors, bombs, movers, edges } = circuits.get(nodes)
  function activate(n, source) {
    n.active = true
    n.activatedAt = time
    n.source = source
    if (!selfVoiced.has(n.type)) sound(cues[n.type] || 'spark', 0.65, n.x, n.type)
  }
  for (const sensor of sensors) {
    const n = nodes[sensor.index]
    if (n.active) continue
    const housing = n.body.collider(0)
    for (const { node, reach } of movers) {
      if (touches(sensor, housing, node, reach)) {
        activate(n, null)
        break
      }
    }
  }
  for (const { from, to, kind, mesh, ray } of edges) {
    const a = nodes[from],
      b = nodes[to]
    if (!a.active || a.spent || b.active || b.spent || time - (a.activatedAt || 0) < delays[kind]) continue
    if (burnTime[a.type] && time - a.activatedAt > burnTime[a.type]) continue
    if (ray && world) {
      // Cast only as far as the receiving lens, wick or solar cells. A
      // moving blocker can drop out of the beam on the very next tick.
      const hit = world.castRay(
        ray,
        1,
        true,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        a.body,
      )
      if (hit && hit.collider.parent()?.handle !== b.body.handle) continue
    }
    if (b.type === 'solar') {
      b.illuminatedAt = time
      continue
    }
    // Only a direct gear mesh reverses torque. Store the result once, when
    // this particular driver wins the race to activate the wheel.
    if (kind === 'belt') b.driveSign = (a.driveSign ?? facing(a)) * (mesh ? -1 : 1)
    activate(b, from)
  }
  for (const { index } of bombs) {
    const b = nodes[index]
    if (!b.active || b.spent || time - b.activatedAt < 0.65) continue
    b.spent = true
    b.pulse = time
    sound('boom', 1, b.x, b.type)
  }
}
