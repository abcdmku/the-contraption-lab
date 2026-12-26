import R from '@dimforge/rapier3d-compat'
import { facing } from '../../orientation.js'

// These distances also drive the leads drawn while arranging a machine.
const sources = new Set(['battery', 'solar', 'dynamo', 'relay', 'outlet'])
const sinks = new Set(['outlet', 'striker', 'relay'])
// In the editor, an outlet is the only wired part outside this pack.
const midY = (p) =>
  p.body ? p.body.translation().y : p.y + (p.type === 'outlet' ? 1.35 : definitions[p.type].part[2]) / 2
export function canPower(a, b) {
  return sources.has(a) && sinks.has(b) && !(a === 'outlet' && b === 'outlet')
}
function connected(a, b) {
  if (a === b || !canPower(a.type, b.type)) return false
  const r = a.type === 'relay' || b.type === 'relay' ? 3.5 : 2.85
  return Math.hypot(a.x - b.x, midY(a) - midY(b)) <= r
}

export function powerConnections(items) {
  const result = []
  for (let i = 0; i < items.length; i++) {
    const a = items[i]
    if (!sources.has(a.type)) continue
    for (let j = 0; j < items.length; j++) {
      const b = items[j]
      if (connected(a, b) && !(j < i && connected(b, a))) result.push({ from: i, to: j, kind: 'wire' })
    }
  }
  return result
}

function energize(n, sim, cue) {
  n.active = true
  n.activatedAt = sim.time
  sim.sound(cue, 0.64, n.x, n.type)
}
function transmit(n, sim) {
  if (!n.active || n.sent || sim.time - n.activatedAt < 0.15) return
  n.sent = true
  for (const target of n.powerOutputs ?? sim.nodes.filter((m) => connected(n, m))) {
    if (!target.active && target.type === 'outlet') energize(target, sim, 'zap')
  }
}
function powered(n, sim) {
  n.inputs ??= n.powerInputs ?? sim.nodes.filter((m) => connected(m, n))
  return n.inputs.some((m) => m.active && !m.spent && sim.time - (m.activatedAt || 0) > 0.15)
}
function hitsGenerator(generator, mover, dt) {
  if (mover.spent || !mover.body.isEnabled() || mover.body.isSleeping()) return false
  const body = mover.body,
    v = body.linvel(),
    spin = Math.abs(body.angvel().z)
  // A conservative tip speed even for the longest moving arm (a seesaw).
  // The actual contact velocity below decides whether the generator trips.
  const maxSpeed = Math.hypot(v.x, v.y) + 2.5 * spin
  if (maxSpeed < 1.25) return false
  const housing = generator.body.collider(0)
  for (let i = 0; i < body.numColliders(); i++) {
    const shape = body.collider(i)
    if (shape.isSensor() || !shape.isEnabled()) continue
    const hit = housing.contactCollider(shape, maxSpeed * dt + 0.02)
    if (!hit) continue
    const at = body.velocityAtPoint(hit.point2)
    const closing = -at.x * hit.normal1.x - at.y * hit.normal1.y
    if (closing >= 1.25 && hit.distance <= closing * dt + 0.02) return true
  }
  return false
}

// Sweep the rubber pad to the end of its stroke. A wall or an intervening
// object stops it, independent of the order parts were placed in the editor.
const pad = new R.Cuboid(0.11, 0.53, 0.43)
const ramMass = 7,
  ramSpeed = 9.4,
  restitution = 0.25
function strike(n, sim) {
  const axis = { x: facing(n) * n.c, y: facing(n) * n.s, z: 0 }
  const start = { x: n.x + 0.87 * axis.x, y: midY(n) + 0.87 * axis.y, z: 0 }
  const hit = sim.world.castShape(
    start,
    n.body.rotation(),
    axis,
    pad,
    0,
    0.9,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    undefined,
    undefined,
    n.body,
  )
  const body = hit?.collider.parent()
  if (!body?.isDynamic()) return
  const point = hit.witness1,
    v = body.velocityAtPoint(point),
    com = body.worldCom()
  const x = -hit.normal1.x,
    y = -hit.normal1.y
  const approach = x * axis.x + y * axis.y
  const closing = ramSpeed * approach - (v.x * x + v.y * y)
  if (approach <= 0 || closing <= 0) return
  // A driven ram with finite effective mass. Off-center impacts spend part of
  // the impulse on spin and leave tangential velocity intact.
  const arm = (point.x - com.x) * y - (point.y - com.y) * x
  const invMass = 1 / ramMass + body.invMass() + arm * arm * body.effectiveWorldInvInertia().m33
  const impulse = ((1 + restitution) * closing) / invMass
  body.applyImpulseAtPoint({ x: impulse * x, y: impulse * y, z: 0 }, point, true)
  n.pulse = sim.time
  sim.sound('knock', 1, point.x, n.type)
}

export const definitions = {
  battery: {
    part: [
      'Battery',
      1.45,
      1.65,
      0.91,
      'Powers a nearby outlet, relay or striker as soon as the machine starts.',
    ],
    step(n, sim) {
      if (!n.active && sim.time >= 0.18) energize(n, sim, 'switch')
      transmit(n, sim)
    },
  },
  solar: {
    part: [
      'Solar panel',
      2.1,
      1.55,
      0.83,
      'A nearby flame, lit bulb or flashlight beam charges this panel. Connect it to an outlet.',
    ],
    step(n, sim, dt) {
      if (!n.active) {
        const light = n.illuminatedAt === sim.time
        n.charge = Math.min(1, Math.max(0, (n.charge || 0) + (light ? dt * 2.5 : -dt)))
        if (n.charge >= 1) energize(n, sim, 'spark')
      }
      transmit(n, sim)
    },
  },
  dynamo: {
    part: [
      'Generator',
      1.9,
      1.45,
      1.2,
      'Run the generator with a nearby spinning gear or a moving object hitting its casing.',
    ],
    step(n, sim, dt) {
      if (!n.active) {
        const driven = sim.nodes.some(
          (m) => m.type === 'gear' && m.active && Math.hypot(m.x - n.x, midY(m) - midY(n)) <= 2.35,
        )
        const impact = sim.loose.some((m) => hitsGenerator(n, m, dt))
        if (driven || impact) energize(n, sim, 'motor')
      }
      transmit(n, sim)
    },
  },
  relay: {
    part: [
      'Time relay',
      1.6,
      1.5,
      0.8,
      'Bridges longer gaps in a circuit. Waits one second before passing power along.',
    ],
    step(n, sim) {
      if (n.started === undefined && powered(n, sim)) {
        n.started = sim.time
        sim.sound('click', 0.72, n.x, n.type)
      }
      if (!n.active && sim.time - n.started >= 1) energize(n, sim, 'switch')
      transmit(n, sim)
    },
  },
  striker: {
    part: [
      'Electric striker',
      2,
      1.2,
      0.93,
      'When powered, the red plunger knocks objects in front of it in the arrow direction.',
    ],
    step(n, sim) {
      if (!n.active && powered(n, sim)) energize(n, sim, 'switch')
      if (!n.active || sim.time - n.pulse < 0.42) return
      strike(n, sim)
    },
  },
}
