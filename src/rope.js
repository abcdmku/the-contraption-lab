import { part as p, rad, size } from './parts.js'
import { facing } from './orientation.js'

// Tie to the nearest end bolt in the setup pose. Keep that same bolt through
// the whole run, even if the other end swings closer to the guide.
export function seesawAnchor(item, peer, body = null) {
  const [w, h] = size(item.type)
  const angle = rad(item.angle ?? 0)
  const center = { x: item.x, y: item.y + h / 2 }
  const dx = peer.x - center.x
  const dy = peer.y + size(peer.type)[1] / 2 - center.y
  const along = facing(item) * (dx * Math.cos(angle) + dy * Math.sin(angle))
  // A tie selects the model's left bolt, so flipping a centred setup can
  // deliberately reverse which arm a hanging load pulls on.
  const arm = facing(item) * (along > 1e-7 ? 1 : -1) * (w / 2 - 0.18)
  const q = body?.rotation()
  const c = body?.translation() ?? center
  const x = q ? 1 - 2 * q.z * q.z : Math.cos(angle)
  const y = q ? 2 * q.w * q.z : Math.sin(angle)
  return { x: c.x + arm * x, y: c.y + arm * y, z: 0.65 }
}

function tiePoint(node, peer) {
  const { type, body } = node
  if (type === 'seesaw') return seesawAnchor(node, peer, body)
  const [, h, d] = size(type)
  const { x, y } = body?.translation() ?? { x: node.x, y: node.y + h / 2 }
  // The line must pull on the visible hook or knot, not through the centre.
  const offset = type === 'weight' ? 0.43 : type === 'balloon' ? -0.76 : 0
  if (!offset) return { x, y, z: type === 'pulley' ? 0 : d / 2 }
  const q = body?.rotation()
  const angle = q ? 2 * Math.atan2(q.z, q.w) : rad(node.angle ?? 0)
  return { x: x - offset * Math.sin(angle), y: y + offset * Math.cos(angle), z: 0.019 }
}

const groove = 0.372
const tau = Math.PI * 2

function rim(center, radius, angle) {
  return {
    x: center.x + radius * Math.cos(angle),
    y: center.y + radius * Math.sin(angle),
    z: center.z,
  }
}

// Use the same outside tangents for the rope's length, pull directions and
// rendered path. Opposite bends on adjacent guides make a crossed span.
function route(path) {
  const points = path.map((node, i) => tiePoint(node, path[i ? i - 1 : 1]))
  const radii = points.map((b, i) => {
    if (!i || i === points.length - 1) return 0
    const a = points[i - 1],
      c = points[i + 1]
    const bend = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    return (bend > 0 ? -1 : 1) * groove
  })
  let length = 0
  const spans = []
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1],
      q = points[i]
    const r = radii[i - 1],
      s = radii[i]
    const dx = q.x - p.x,
      dy = q.y - p.y
    const cosine = (r - s) / Math.max(1e-7, Math.hypot(dx, dy))
    const angle = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, cosine)))
    const a = rim(p, r, angle),
      b = rim(q, s, angle)
    if (r) {
      const prev = spans.at(-1)
      const direction = -Math.sign(r)
      prev.turn = direction * ((((direction * (angle - prev.angle)) % tau) + tau) % tau)
      length += groove * Math.abs(prev.turn)
    }
    length += Math.hypot(b.x - a.x, b.y - a.y)
    spans.push({ a, b, angle, center: q, radius: s, turn: 0, length })
  }
  return { spans, length }
}

// The length coordinate at each entry tangent tells how much cord has
// travelled over that wheel. Include the movement of the tangent itself.
function rotation(span, stretch) {
  // Split solver drift between the two ends so reversing the tie order
  // gives the same guide rotation.
  return span.angle + (span.length - stretch / 2) / span.radius
}

export function ropeLine(path, rest) {
  const { spans, length } = route(path)
  const droop = rest > length ? Math.sqrt(rest * rest - length * length) / (2 * Math.max(length, 1e-6)) : 0
  const line = [spans[0].a]
  for (const { a, b, center, radius, angle, turn } of spans) {
    const sag = droop * Math.abs(b.x - a.x)
    const arcs = Math.min(sag > 0.001 ? 5 : 7, Math.ceil(Math.abs(turn) * 3))
    const steps = 8 - arcs
    for (let i = 1; i <= steps; ++i) {
      const t = i / steps
      line.push({
        x: a.x + t * (b.x - a.x),
        y: a.y + t * (b.y - a.y) - 4 * sag * t * (1 - t),
        z: a.z + t * (b.z - a.z),
      })
    }
    for (let i = 1; i <= arcs; ++i) line.push(rim(center, radius, angle + (turn * i) / arcs))
  }
  return line
}

function end({ body, type }, point, guide) {
  const dx = point.x - guide.x,
    dy = point.y - guide.y
  const distance = Math.hypot(dx, dy)
  if (distance < 1e-7 || body.isFixed()) return { massInv: 0, speed: 0 }
  const x = dx / distance,
    y = dy / distance
  // A hinge fixes the seesaw's centre. Free hooks and knots can both
  // translate and rotate when the cable pulls away from the vertical.
  const center = body.worldCom()
  const lever = (point.x - center.x) * y - (point.y - center.y) * x
  const massInv = body.isDynamic()
    ? (type === 'seesaw' ? 0 : body.invMass()) + lever * lever * body.effectiveWorldInvInertia().m33
    : 0
  const anchor = { x: point.x, y: point.y, z: 0 }
  const v = body.velocityAtPoint(anchor)
  return { body, x, y, anchor, massInv, speed: v.x * x + v.y * y }
}

// The two end bodies share one length constraint across all fixed guides.
// A taut cable transfers momentum. A slack cable never pushes its endpoints apart.
export class Rig {
  constructor(nodes, links = []) {
    this.ropes = []
    this.wheels = new Map()
    for (const link of links) {
      const path = link.map((index) => nodes[index])
      if (path.length < 2 || path.some((node) => !node?.body)) continue
      const active = () => !path.some((node) => node.spent)
      const initial = route(path)
      const rotations = initial.spans.slice(0, -1).map((span) => rotation(span, 0))
      this.ropes.push({ active, path, rest: initial.length, rotations })
    }
  }

  wheelAngle(node) {
    return this.wheels.get(node) ?? 0
  }

  step(dt) {
    for (const { active, path, rest, rotations } of this.ropes) {
      if (!active()) continue
      const { spans, length } = route(path)
      const stretch = length - rest
      for (let i = 0; i < rotations.length; ++i) {
        const current = rotation(spans[i], stretch)
        const wheel = path[i + 1]
        if (stretch >= -0.001) this.wheels.set(wheel, this.wheelAngle(wheel) + current - rotations[i])
        rotations[i] = current
      }
      const a = end(path[0], spans[0].a, spans[0].b)
      const b = end(path.at(-1), spans.at(-1).b, spans.at(-1).a)
      const massInv = a.massInv + b.massInv
      if (massInv < 1e-7) continue
      // Allow slack to be taken up over this step. Correct any drift gradually
      // so that a collision at one end does not kick the other weight violently.
      const correction = stretch > 0 ? Math.min(3, (0.25 * stretch) / dt) : stretch / dt
      const impulse = (a.speed + b.speed + correction) / massInv
      if (impulse <= 0) continue
      for (const tip of [a, b]) {
        if (!tip.massInv) continue
        const pull = { x: -tip.x * impulse, y: -tip.y * impulse, z: 0 }
        tip.body.applyImpulseAtPoint(pull, tip.anchor, true)
      }
    }
  }

  lines() {
    return this.ropes.filter(({ active }) => active()).map(({ path, rest }) => ropeLine(path, rest))
  }
}

export const pulleyPuzzle = {
  title: 'Counterweight',
  goal: 'Let the bowling ball escape.',
  fixed: [
    p('weight', -2, 0, 0, 7.75),
    p('pulley', -2, 0, 0, 14),
    p('pulley', 8.5, 0, 0, 14),
    p('weight', 8.5, 0, 0, 7.5),
    p('bowling', -8.5, 0, 0, 9),
    { ...p('plank', -7.25, 0, -15, 8.25), length: 6.75 },
    { ...p('girder', -1.5, 0, 0, 7.06), length: 5 },
    { ...p('bricks', 0.25, 0, 30, 2.75), length: 10 },
    { ...p('girder', 8.5, 0, 0, 3), length: 4 },
    { ...p('plank', -2.75, 0, 90, 11), length: 4.5 },
    { ...p('plank', -1.25, 0, 90, 11), length: 4.5 },
  ],
  stock: { weight: 1 },
  solution: [p('weight', 8.5, 0, 0, 9)],
  links: [[0, 1, 2, 3]],
  hint: 'Stack the spare weight on the right. As it falls, the left weight rises.',
  win: 'exit',
  target: 'bowling',
}
