import { facing } from '../../orientation.js'
import { inJet } from '../../airflow.js'
import { size } from '../../parts.js'

function local(n, point) {
  const origin = n.body.translation(),
    dx = point.x - origin.x,
    dy = point.y - origin.y
  return [facing(n) * (n.c * dx + n.s * dy), n.c * dy - n.s * dx]
}
function latch(n, sim, cue) {
  if (n.active) return
  n.active = true
  n.activatedAt = sim.time
  if (cue) sim.sound(cue, 0.65, n.body.translation().x, n.type)
}
function push(n, x, y) {
  const mass = n.body.mass()
  n.body.applyImpulse({ x: mass * x, y: mass * y, z: 0 }, true)
}
// Probe the wood, never the spout. The velocity of the contact point also
// accounts for a tumbling object whose leading corner strikes the board.
function compression(n, piece, dt) {
  const body = piece.body,
    plate = n.body.collider(0),
    velocity = body.linvel(),
    reach = 0.015 + dt * (Math.hypot(velocity.x, velocity.y) + 2 * Math.abs(body.angvel().z))
  for (let i = 0; i < body.numColliders(); i++) {
    const hit = plate.contactCollider(body.collider(i), reach)
    if (!hit || hit.normal1.y * n.c - hit.normal1.x * n.s < 0.9) continue
    const v = body.velocityAtPoint(hit.point2),
      speed = n.s * v.x - n.c * v.y
    if (speed > 0.8 && hit.distance <= 0.015 + speed * dt)
      return Math.min(1, speed * Math.sqrt(body.mass()))
  }
  return 0
}

function bellows(n, sim, dt) {
  if (sim.time - n.pulse > 0.48) {
    let stroke = 0
    for (const piece of sim.loose) {
      if (!piece.spent && piece.body.isEnabled()) stroke = Math.max(stroke, compression(n, piece, dt))
    }
    if (stroke) {
      latch(n, sim)
      n.stroke = stroke
      n.pulse = sim.time
      sim.sound('whoosh', 0.35 + 0.55 * stroke, n.x + facing(n) * n.c * 1.2, n.type)
    }
  }
  if (sim.time - n.pulse > 0.27) return
  const f = facing(n)
  for (const piece of sim.loose) {
    if (piece.spent || piece.type === 'seesaw' || !piece.body.isEnabled()) continue
    const pos = piece.body.translation()
    if (!inJet(sim, n, piece, pos)) continue
    const [x] = local(n, pos)
    const v = piece.body.linvel()
    const delta = Math.min(
      12 * n.stroke - f * (v.x * n.c + v.y * n.s),
      (dt * n.stroke * (19 - 1.8 * x)) / Math.max(0.19, piece.body.mass()),
    )
    if (delta > 0) push(piece, f * delta * n.c, f * delta * n.s)
  }
}

function pinwheel(n, sim, dt) {
  const pos = n.body.translation(),
    hub = { x: pos.x - n.s * 0.165, y: pos.y + n.c * 0.165 }
  let torque = 0
  for (const source of sim.nodes) {
    const fan = source.type === 'fan' && (!source.wired || source.active)
    if (
      !fan &&
      !(source.type === 'bellows' && sim.time - source.pulse < 0.27) &&
      !(source.type === 'horn' && sim.time - source.pulse < 0.17)
    )
      continue
    if (!inJet(sim, source, n, hub)) continue
    const axis = source.c * n.c + source.s * n.s
    const direction = Math.abs(axis) > 1e-6 ? axis : source.s * n.c - source.c * n.s
    torque -= facing(n) * facing(source) * Math.sign(direction) * (source.stroke ?? source.strength ?? 1)
  }
  // Opposing jets compete, and a wheel has to slow before it can reverse.
  const target = 18 * Math.max(-1, Math.min(1, torque)),
    decay = Math.exp(-dt * (torque ? 5 : 1.8))
  n.omega = target + ((n.omega || 0) - target) * decay
  n.speed = Math.abs(n.omega)
  n.turn = (n.turn || 0) + n.omega * dt
  if (n.speed < 6) return
  latch(n, sim, 'zap')
  for (const out of n.powerOutputs) if (!out.active) latch(out, sim, 'switch')
}

function needle(n, sim, dt) {
  for (const balloon of sim.loose) {
    if (balloon.spent || balloon.type !== 'balloon') continue
    const p = balloon.body.translation(),
      v = balloon.body.linvel(),
      origin = n.body.translation(),
      x = p.x - origin.x + n.s * 0.66,
      y = p.y - origin.y - n.c * 0.66
    const speed2 = v.x * v.x + v.y * v.y
    const closest = speed2 ? Math.max(0, Math.min(dt, -(x * v.x + y * v.y) / speed2)) : 0
    if (Math.hypot(x + v.x * closest, y + v.y * closest) > size(balloon.type)[0] / 2) continue
    latch(n, sim)
    n.pulse = sim.time
    balloon.pulse = sim.time
    balloon.spent = true
    balloon.body.setEnabled(false)
    sim.sound('pop', 0.85, p.x, n.type)
  }
}
// Use the actual pose after collisions. Paper resists motion through the
// wing in either direction, while a canopy only catches air from beneath.
function drag(n, dt, canopy) {
  const q = n.body.rotation(),
    c = q.w * q.w - q.z * q.z,
    s = 2 * q.w * q.z,
    v = n.body.linvel(),
    normal = c * v.y - s * v.x,
    along = c * v.x + s * v.y
  if (canopy) n.inflation = Math.min(1, Math.max(0, -normal) * 0.9)
  if (n.body.isSleeping()) return
  const resist = canopy ? (normal < 0 ? 3.15 : 0.12) : 1.25
  const normalDrag = -normal * Math.min(1, dt * resist * Math.abs(normal))
  // A paper wing carries most of its weight at cruising speed. It stalls
  // when it loses forward speed or turns edge-on to gravity.
  const airspeed = Math.max(0, facing(n) * along)
  const lift = canopy ? 0 : dt * c * Math.min(7.65, 0.43 * airspeed * airspeed)
  const slow = canopy ? -along * dt * 0.85 : 0
  push(n, c * slow - s * (normalDrag + lift), s * slow + c * (normalDrag + lift))
}

function glide(n, sim, dt) {
  if (!n.launched) {
    n.launched = true
    sim.sound('whoosh', 0.45, n.body.translation().x, n.type)
    push(n, facing(n) * 4.6 * n.c, facing(n) * 4.6 * n.s)
  }
  drag(n, dt, false)
}

function descend(n, sim, dt) {
  drag(n, dt, true)
  if (!n.deployed && n.inflation >= 0.75) {
    n.deployed = true
    sim.sound('whoosh', 0.58, n.body.translation().x, n.type)
  }
}

export const definitions = {
  bellows: {
    part: ['Bellows', 2.4, 1.12, 1, 'Drop a weight onto the wood to send a gust out of the nozzle.'],
    colliders: [
      [1.75, 1.12, -0.325, 0, 0],
      [0.65, 0.24, 0.875, 0, 0],
    ],
    step: bellows,
  },
  pinwheel: {
    part: ['Pinwheel', 1.84, 2.15, 0.58, 'Aim a fan or bellows at the blades to power nearby outlets.'],
    sensor: true,
    step: pinwheel,
  },
  glider: {
    part: ['Paper glider', 1.75, 0.58, 1.28, 'Coasts in the direction of the nose. Rotate before launch.'],
    dynamic: true,
    density: 0.42,
    // The leading edge and keel converge at the nose. Keep the same paper
    // mass as a uniform sheet, without a solid box in front of the tip.
    colliders: [
      [1.75, 0.07, 0, 0.073, -9.6],
      [1.58, 0.07, 0.0875, -0.127, 8.8],
      [0.46, 0.34, -0.561, -0.015, -10],
    ],
    friction: 0.18,
    step: glide,
  },
  parachute: {
    part: ['Parachute', 1.6, 1.84, 1.6, 'Drops a parcel slowly. Use a gust to steer the canopy.'],
    dynamic: true,
    density: 0.16,
    colliders: [
      [0.58, 0.46, 0, -0.69, 0],
      [1.6, 0.34, 0, 0.7, 0],
    ],
    step: descend,
  },
  needle: {
    part: ['Balloon pin', 0.98, 1.32, 0.96, 'Guide a balloon to the silver tip to pop it.'],
    sensor: true,
    step: needle,
  },
}
