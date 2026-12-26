import { size, dynamic, rad } from './parts.js'
import { gearsMesh, leads, outputKind, packWire } from './connections.js'
const switches = new Set(['switch', 'flashlight', 'match'])
const fuses = new Set(['candle', 'match', 'rocket', 'bomb'])
const delays = { wire: 0.13, belt: 0.26, light: 0.17, fire: 0.31 }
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
  const x = item.x,
    y = item.y + h / 2
  function point(u, v) {
    return { x: x + c * u - s * (v - h / 2), y: y + s * u + c * (v - h / 2) }
  }
  const type = item.type
  let wick
  if (type === 'rocket') wick = point(0, 0.16)
  if (type === 'candle') wick = point(0, 1.4)
  if (type === 'match') wick = point(0, 1.19)
  if (type === 'bomb') wick = point(0.43, 1.12)
  return { x, y, w, h, s, c, point, type, index, wick }
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

function link(a, b) {
  if (b.type === 'magnifier') {
    const lens = b.point(0, 1)
    if (a.type === 'lamp' && distance(lens, a.point(0, 1.12)) <= 2.7) return 'light'
    if (a.type === 'flashlight') {
      const dx = lens.x - a.x,
        dy = lens.y - a.y
      const along = dx * a.c + dy * a.s
      const across = dy * a.c - dx * a.s
      if (along > 0.74 && along < 3.25 && Math.abs(across) < 0.64) return 'light'
    }
  }
  if (b.wick) {
    if (a.type === 'magnifier' && distance(a.point(1.075, 1), b.wick) < 0.7) return 'light'
    if ((a.type === 'match' || a.type === 'candle') && distance(a.wick, b.wick) <= 1.38) return 'fire'
  }
}

function components(items) {
  return items
    .map((item, i) =>
      switches.has(item.type) || fuses.has(item.type) || item.type === 'lamp' || item.type === 'magnifier'
        ? frame(item, i)
        : null,
    )
    .filter(Boolean)
}

function opticalLinks(devices) {
  const edges = []
  for (const a of devices)
    for (const b of devices) {
      if (a === b) continue
      const kind = link(a, b)
      if (kind) edges.push({ from: a.index, to: b.index, kind })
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
  const edges = opticalLinks(devices)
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

export function power(nodes, time, sound = () => {}, plan = emptyPlan) {
  const cached = circuits.get(nodes)
  if (cached?.count !== nodes.length || cached.plan !== plan) prepareCircuits(nodes, plan)
  const { sensors, bombs, movers, edges } = circuits.get(nodes)
  function activate(n, source) {
    n.active = true
    n.activatedAt = time
    n.source = source
    sound(cues[n.type] || 'spark', 0.65)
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
  for (const { from, to, kind, mesh } of edges) {
    const a = nodes[from],
      b = nodes[to]
    if (!a.active || a.spent || b.active || b.spent || time - (a.activatedAt || 0) < delays[kind]) continue
    // Only a direct gear mesh reverses torque. Store the result once, when
    // this particular driver wins the race to activate the wheel.
    if (kind === 'belt') b.driveSign = (a.driveSign ?? 1) * (mesh ? -1 : 1)
    activate(b, from)
  }
  for (const { index } of bombs) {
    const b = nodes[index]
    if (!b.active || b.spent || time - b.activatedAt < 0.65) continue
    b.spent = true
    b.pulse = time
    sound('boom')
  }
}
