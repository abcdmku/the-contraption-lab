import R from '@dimforge/rapier3d-compat'
import { facing } from '../../orientation.js'
import { jets, jetObstacle } from '../../airflow.js'

const xy = (x, y) => ({ x, y, z: 0 })
const timber = new Set(['logs', 'plank', 'crate', 'wall', 'timber'])

// Local X is the working axis, and Y is measured from the tool's pivot.
function point(n, x, y = 0) {
  const p = n.body.translation()
  return xy(p.x + facing(n) * x * n.c - y * n.s, p.y + facing(n) * x * n.s + y * n.c)
}
function along(n, sim, x, y, length) {
  const ray = new R.Ray(point(n, x, y), xy(facing(n) * n.c, facing(n) * n.s))
  return sim.world.castRay(
    ray,
    length,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    undefined,
    undefined,
    n.body,
  )
}
function start(n, sim, cue) {
  if (n.started) return
  n.started = true
  sim.sound(cue, 0.6, n.x, n.type)
}
function remove(n, sim, cue, x = n.body.translation().x) {
  n.spent = true
  n.pulse = sim.time
  n.body.setEnabled(false)
  sim.sound(cue, 0.8, x, n.type)
}

// A spring-loaded bit advances, strikes on its outward stroke, and retracts.
// It can only touch the first surface in its path.
function drill(n, sim) {
  if (!n.active) return
  start(n, sim, 'motor')
  const t = (sim.time - n.activatedAt) * 2.5
  const phase = t % 1
  const stroke = 0.56 * Math.sin(Math.PI * phase) ** 2
  const hit = along(n, sim, 0.43, 0.23, 0.82 + stroke)
  n.travel = Math.min(stroke, Math.max(0, (hit?.timeOfImpact ?? Infinity) - 0.82))
  if (!hit || phase > 0.5 || n.strike === Math.floor(t)) return
  const b = hit.collider.parent()
  if (!b.isDynamic()) return
  n.strike = Math.floor(t)
  const piece = sim.loose.find((other) => other.body.handle === b.handle)
  if (!piece || piece.inLauncher) return
  if (piece.type === 'balloon') return remove(piece, sim, 'pop')
  const contact = point(n, 0.43 + hit.timeOfImpact, 0.23)
  const u = facing(n) * n.c,
    v = facing(n) * n.s
  const center = b.worldCom()
  const r = (contact.x - center.x) * v - (contact.y - center.y) * u
  const inverseMass = (piece.type === 'seesaw' ? 0 : b.invMass()) + r * r * b.effectiveWorldInvInertia().m33
  const velocity = b.velocityAtPoint(contact)
  const impulse = (8 - u * velocity.x - v * velocity.y) / (1 / 3 + inverseMass)
  if (impulse <= 0) return
  b.applyImpulseAtPoint(xy(u * impulse, v * impulse), contact, true)
  sim.sound('knock', 0.7, contact.x, n.type)
}

// The blade only cuts wood along its cutting edge. Losing contact or
// switching to another piece discards the unfinished cut.
function saw(n, sim, dt) {
  if (!n.active) return
  start(n, sim, 'motor')
  const elapsed = sim.time - n.activatedAt
  n.travel = 0.1 * Math.sin(55 * elapsed)
  n.body.collider(1).setTranslationWrtParent(xy(facing(n) * (0.76 + n.travel), 0.04))
  // The kerf stays in the same piece during the return stroke. Keep it
  // until the wood moves beyond the full reach of the teeth.
  const hit = along(n, sim, 0.24, -0.02, 1.04 + 0.1)
  const body = hit?.collider.parent()
  const target = body && sim.nodes.find((p) => p.body.handle === body.handle)
  if (target !== n.cutting) {
    n.cutting = target
    n.progress = 0
  }
  if (!target || !timber.has(target.type) || target.spent) return
  // The blade can chatter against a moving crate. Sound the first bite
  // and the final snap at the teeth, even on a very long plank.
  const cutX = () => point(n, 0.24 + hit.timeOfImpact, -0.02).x
  if (!n.progress && sim.time - (n.lastBite ?? -1) > 0.25) {
    sim.sound('squeak', 0.82, cutX(), n.type)
    n.lastBite = sim.time
  }
  n.progress += dt
  if (n.progress >= (target.type === 'plank' ? 0.32 : 0.64)) remove(target, sim, 'knock', cutX())
}

// A pressure difference drops off with distance and is blocked by walls.
// A magnetic field penetrates walls, but only a ferrous load responds.
function pull(n, sim, dt) {
  if (!n.active) return
  const magnet = n.type === 'electromagnet'
  start(n, sim, magnet ? 'zap' : 'whoosh')
  const on = !magnet || (sim.time - n.activatedAt) % 3 < 1.8
  if (n.on !== undefined && n.on !== on) sim.sound(on ? 'zap' : 'switch', 0.6, n.x, n.type)
  n.on = on
  if (!on) return
  const { intake, range, width, spread } = jets.vacuum
  const tip = point(n, magnet ? 0.95 : intake)
  for (const piece of sim.loose) {
    const b = piece.body
    if (piece.spent || piece.inLauncher || !b.isEnabled()) continue
    if (magnet && !['steel', 'weight', 'drum'].includes(piece.type)) continue
    const p = b.translation()
    const dx = p.x - tip.x,
      dy = p.y - tip.y
    const axial = facing(n) * (dx * n.c + dy * n.s)
    const distance = Math.hypot(dx, dy)
    if (axial <= 0 || distance > range || Math.abs(dy * n.c - dx * n.s) > width + axial * spread) continue
    if (!magnet) {
      const ray = new R.Ray(tip, xy(dx, dy))
      const obstacle = jetObstacle(sim, n, ray, 1)
      if (obstacle && obstacle.collider.parent().handle !== b.handle) continue
    }
    const v = b.linvel()
    const closing = -(v.x * dx + v.y * dy) / distance
    const force = (magnet ? 230 : 22) / (1 + 0.22 * distance * distance)
    const impulse = Math.min(force * dt, b.mass() * Math.max(0, 11 - closing)) / distance
    b.applyImpulse(xy(-impulse * dx, -impulse * dy), true)
  }
}

export const definitions = {
  drill: {
    part: [
      'Electric drill',
      2.5,
      1.3,
      0.76,
      'Plug into an outlet. The spinning bit pops balloons and punches loads forward.',
    ],
    colliders: [
      [1.64, 0.82, -0.43, 0.23],
      [0.47, 0.62, -0.74, -0.34],
      [0.86, 0.14, 0.82, 0.23],
    ],
    step: drill,
  },
  vacuum: {
    part: [
      'Vacuum cleaner',
      2.5,
      1.36,
      0.94,
      'Plug into an outlet to pull loose objects toward the nozzle. Walls block suction.',
    ],
    colliders: [
      [1.41, 1.32, -0.54, 0],
      [0.93, 0.42, 0.625, 0],
      [0.18, 1.12, 1.16, 0],
    ],
    step: pull,
  },
  powerSaw: {
    part: [
      'Power saw',
      2.6,
      1.2,
      0.78,
      'Plug into an outlet. Hold the blade against a plank, wooden wall, crate or log to cut it away.',
    ],
    colliders: [
      [1.56, 1.14, -0.52, 0],
      [1, 0.38, 0.76, 0.04],
    ],
    step: saw,
  },
  electromagnet: {
    part: [
      'Electromagnet',
      2,
      1.6,
      0.94,
      'Plug into an outlet. The coil attracts steel balls, weights and drums for 1.8 seconds, then releases them for 1.2.',
    ],
    colliders: [
      [1.78, 1.26, -0.1, 0],
      [0.22, 1.6, 0.89, 0],
    ],
    step: pull,
  },
}
