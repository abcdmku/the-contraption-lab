import { size, dynamic, rad } from './parts.js'

// Short automatic leads, drive belts and optical links. Lengths are in board units.
const outputs = {
  switch: { outlet: 2.6 },
  outlet: { motor: 2.6, mixer: 2.6, lamp: 2.6, bomb: 2.6, jack: 2.6 },
  motor: { gear: 4, pulley: 4, jack: 2.7, switch: 2 },
  pulley: { gear: 4, pulley: 4, switch: 2, jack: 2.7 },
  gear: { gear: 1.85, pulley: 4, switch: 2, jack: 2.7 },
}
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
  const range = outputs[a.type]?.[b.type]
  if (range && distance(a, b) <= range) return a.type === 'outlet' || a.type === 'switch' ? 'wire' : 'belt'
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
      outputs[item.type] ||
      fuses.has(item.type) ||
      ['mixer', 'lamp', 'flashlight', 'magnifier', 'jack'].includes(item.type)
        ? frame(item, i)
        : null,
    )
    .filter(Boolean)
}

function links(devices) {
  const edges = []
  for (const a of devices)
    for (const b of devices) {
      if (a === b) continue
      const kind = link(a, b)
      if (kind) edges.push({ from: a.index, to: b.index, kind })
    }
  return edges
}

export function connections(items) {
  return links(components(items))
}

// The static network survives between ticks. Spawners add potential switch
// triggers during play, so refresh on an addition as well as on reset.
const circuits = new WeakMap()
function compile(nodes) {
  const devices = components(nodes)
  const sensors = devices.filter((d) => switches.has(d.type))
  const bombs = devices.filter((d) => d.type === 'bomb')
  const movers = nodes
    .filter((n) => dynamic.includes(n.type))
    .map((n) => ({
      node: n,
      radius: Math.min(...size(n.type).slice(0, 2)) / 2,
    }))
  return { count: nodes.length, sensors, bombs, movers, edges: links(devices) }
}

// A disk against the rotated housing. The small clearance covers the narrow
// gap a resting Rapier contact may leave between the ball and the switch.
function touches(d, pos, radius) {
  const x = pos.x - d.x,
    y = pos.y - d.y
  const dx = Math.max(0, Math.abs(x * d.c + y * d.s) - d.w / 2)
  const dy = Math.max(0, Math.abs(y * d.c - x * d.s) - d.h / 2)
  return dx * dx + dy * dy <= (radius + 0.055) ** 2
}

export function power(nodes, time, sound = () => {}) {
  if (circuits.get(nodes)?.count !== nodes.length) circuits.set(nodes, compile(nodes))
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
    for (const { node, radius } of movers) {
      if (!node.spent && touches(sensor, node.body.translation(), radius)) {
        activate(n, null)
        break
      }
    }
  }
  for (const { from, to, kind } of edges) {
    const a = nodes[from],
      b = nodes[to]
    if (!a.active || b.active || time - (a.activatedAt || 0) < delays[kind]) continue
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
