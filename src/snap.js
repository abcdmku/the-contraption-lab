import { adjustable, rad, rampLength, rampMiddle, size, spheres, tilt } from './parts.js'
import { facing } from './orientation.js'
import { definitions } from './packs/registry.js'

const EPS = 1e-7
const supports = new Set([
  ...adjustable,
  'block',
  'crate',
  'hay',
  'seesaw',
  'spring',
  'trampoline',
  'button',
  'jack',
  'ramp',
  'tower',
  'freightLift',
  'skillet',
  'weighbridge',
])
const cargo = new Set([...spheres, 'block', 'crate', 'domino', 'drum', 'weight', 'toast'])
cargo.delete('balloon')

const dot = (a, b) => a.x * b.x + a.y * b.y
const shift = (a, v, d) => ({ x: a.x + v.x * d, y: a.y + v.y * d })
const delta = (a, b) => ({ x: a.x - b.x, y: a.y - b.y })
const direction = (angle) => ({ x: Math.cos(angle), y: Math.sin(angle) })

// Ports are local offsets and outward unit vectors. Reflection changes the
// offset and the direction before either one is rotated into the board.
function tubePorts(p, center, axis) {
  const layout = definitions[p.type]?.ports
  if (!layout) return
  const sign = facing(p)
  const rotate = (x, y) => ({ x: sign * x * axis.x - y * axis.y, y: sign * x * axis.y + y * axis.x })
  return layout.map(([x, y, dx, dy]) => ({
    point: shift(center, rotate(x, y), 1),
    outward: rotate(dx, dy),
  }))
}

// Use the same pivot and deck thickness as the physics colliders. In particular,
// the visible supports on a seesaw or starting ramp aren't its running surface.
function shape(p) {
  const [w, h] = size(p.type)
  let center = { x: p.x, y: p.y + h / 2 }
  let angle = rad(p.angle ?? 0)
  let width = p.length ?? w
  let height = h
  if (p.type === 'seesaw') height = 0.24
  if (p.type === 'skillet') {
    const [panWidth, panHeight, x, y] = definitions.skillet.colliders[0]
    width = panWidth
    height = panHeight
    center = shift(shift(center, direction(angle), facing(p) * x), direction(angle + Math.PI / 2), y)
  }
  if (p.type === 'ramp' || p.type === 'tower') {
    center = shift(center, direction(angle + Math.PI / 2), rampMiddle(p.type) - h / 2)
    width = rampLength(p.type)
    height = 0.28
    angle += facing(p) * tilt(p.type)
  }
  const u = direction(angle)
  // A belt flipped to run left still has its supporting face above its center.
  const sign = Math.abs(u.x) < EPS ? -Math.sign(u.y) : Math.sign(u.x)
  const n = { x: -u.y * sign, y: u.x * sign }
  const round = spheres.includes(p.type) || p.type === 'pulley' || p.type === 'gear'
  return {
    center,
    u,
    n,
    a: width / 2,
    b: height / 2,
    round,
    rail: adjustable.includes(p.type),
    ports: tubePorts(p, center, u),
  }
}

function extent(s, axis) {
  return s.round ? s.a : Math.abs(dot(axis, s.u)) * s.a + Math.abs(dot(axis, s.n)) * s.b
}

function overlaps(a, b) {
  const d = delta(a.center, b.center)
  if (a.round && b.round) return Math.hypot(d.x, d.y) < a.a + b.a - EPS
  if (a.round || b.round) {
    const box = a.round ? b : a
    const dx = Math.max(0, Math.abs(dot(d, box.u)) - box.a)
    const dy = Math.max(0, Math.abs(dot(d, box.n)) - box.b)
    return Math.hypot(dx, dy) < (a.round ? a.a : b.a) - EPS
  }
  return [a.u, a.n, b.u, b.n].every(
    (axis) => Math.abs(dot(d, axis)) < extent(a, axis) + extent(b, axis) - EPS,
  )
}

// Leave room for joining bevels and interlocking teeth. Hollow containers,
// guide sensors and compound shapes can intentionally enclose another part.
function solidCore(p) {
  if (
    ['basket', 'bucket', 'rotor'].includes(p.type) ||
    definitions[p.type]?.sensor ||
    definitions[p.type]?.colliders
  )
    return null
  const s = shape(p)
  const inset = Math.min(0.11, Math.min(s.a, s.b) * 0.52)
  s.a -= inset
  s.b -= inset
  return s
}
export function blockedBy(p, items) {
  const a = solidCore(p)
  if (!a) return null
  for (const other of items) {
    if (other === p) continue
    const b = solidCore(other)
    if (!b || !overlaps(a, b)) continue
    if (a.rail && b.rail && Math.abs(dot(a.u, b.u)) < 0.999) continue
    return other
  }
  return null
}

// Join the running faces rather than centerlines. This avoids a bump when a
// thinner plank continues onto brickwork or when a conveyor changes direction.
function end(s, side, other) {
  const tip = shift(s.center, s.u, s.a * side)
  // When both runs are vertical, align the same face even if the pointer is
  // slightly to the left or right. At an elbow use the inside of the wall.
  const inward = s.n.y < EPS && other.n.y >= EPS && dot(delta(other.center, tip), s.n) < -EPS
  return shift(tip, s.n, inward ? -s.b : s.b)
}

function landing(s, base) {
  if (base.n.y < EPS) return null
  // With a tilted crate use its actual supporting corner, not its bounding
  // box. For a parallel face, take the midpoint of the contact patch.
  let contact = s.center
  if (s.round) contact = shift(contact, base.n, -s.a)
  else {
    for (const [axis, half] of [
      [s.u, s.a],
      [s.n, s.b],
    ]) {
      const projection = dot(axis, base.n)
      if (Math.abs(projection) > EPS) contact = shift(contact, axis, -Math.sign(projection) * half)
    }
  }
  const relative = delta(contact, base.center)
  if (Math.abs(dot(relative, base.u)) > base.a + EPS) return null
  const gap = base.b - dot(relative, base.n)
  return { x: gap * base.n.x, y: gap * base.n.y }
}

// Correct a grid placement once, keeping the user's rotation and dimensions.
// An exact contact may lie between grid lines, so don't round the result.
export function snapPlacement(p, items, tolerance = 0.19) {
  if (!(tolerance > 0) || !(adjustable.includes(p.type) || cargo.has(p.type) || definitions[p.type]?.ports))
    return null
  const s = shape(p)
  const neighbors = items
    .filter((q) => q !== p && !definitions[q.type]?.sensor)
    .map((q) => ({ ...shape(q), type: q.type }))
  let best = null
  let distance = tolerance + EPS
  function consider(move, base) {
    if (!move) return
    const d = Math.hypot(move.x, move.y)
    if (d >= distance) return
    const center = { x: s.center.x + move.x, y: s.center.y + move.y }
    const xLimit = extent(s, { x: 1, y: 0 }),
      yLimit = extent(s, { x: 0, y: 1 })
    if (Math.abs(center.x) + xLimit > 12 + EPS || Math.abs(center.y - 8) + yLimit > 8 + EPS) return
    const next = { ...s, center }
    if (neighbors.some((q) => q !== base && overlaps(next, q) && !overlaps(s, q))) return
    distance = d
    best = { x: p.x + move.x, y: p.y + move.y }
  }
  for (const q of neighbors) {
    if (s.ports) {
      if (!q.ports) continue
      for (const mouth of s.ports)
        for (const other of q.ports)
          if (dot(mouth.outward, other.outward) < -1 + EPS) consider(delta(other.point, mouth.point), q)
      continue
    }
    if (!supports.has(q.type)) continue
    if (!s.rail) consider(landing(s, q), q)
    else if (q.rail || q.type === 'ramp' || q.type === 'tower') {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          if (i * j * dot(s.u, q.u) > EPS) continue
          consider(delta(end(q, j, s), end(s, i, q)), q)
        }
    }
  }
  return best
}
