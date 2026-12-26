import { size } from '../../parts.js'

function local(n, point) {
  const origin = n.body.translation(),
    dx = point.x - origin.x,
    dy = point.y - origin.y
  return [n.c * dx + n.s * dy, n.c * dy - n.s * dx]
}
function latch(n, sim, cue) {
  if (n.active) return
  n.active = true
  n.activatedAt = sim.time
  if (cue) sim.sound(cue)
}
function push(n, x, y) {
  const v = n.body.linvel()
  n.body.setLinvel({ x: v.x + x, y: v.y + y, z: 0 }, true)
}
// Only the upper face pumps. A weight has to be lifted before it can pump again.
function bellows(n, sim, dt) {
  if (sim.time - n.pulse > 0.48)
    for (const piece of sim.loose) {
      if (piece.spent) continue
      const [x, y] = local(n, piece.body.translation())
      const vel = piece.body.linvel()
      const speed = n.s * vel.x - n.c * vel.y
      if (
        Math.abs(x + 0.28) < 0.78 &&
        speed > 0.8 &&
        Math.abs(y - 0.56 - size(piece.type)[1] / 2) < 0.05 + speed * dt
      ) {
        latch(n, sim)
        n.pulse = sim.time
        sim.sound('whoosh')
        break
      }
    }
  if (sim.time - n.pulse > 0.27) return
  for (const piece of sim.loose) {
    if (piece.spent || piece.type === 'seesaw') continue
    const [x, y] = local(n, piece.body.translation())
    if (x < 1.07 || x > 6.35 || Math.abs(y) > 0.62 + 0.125 * x) continue
    const v = piece.body.linvel()
    const delta = Math.min(
      12 - v.x * n.c - v.y * n.s,
      (dt * (19 - 1.8 * x)) / Math.max(0.19, piece.body.mass()),
    )
    if (delta > 0) push(piece, delta * n.c, delta * n.s)
  }
}

function pinwheel(n, sim, dt) {
  const pos = n.body.translation()
  let windy = false
  for (const source of sim.nodes) {
    const fan = source.type === 'fan' && (!source.wired || source.active)
    if (
      !fan &&
      !(source.type === 'bellows' && sim.time - source.pulse < 0.27) &&
      !(source.type === 'horn' && sim.time - source.pulse < 0.17)
    )
      continue
    const [x, y] = local(source, pos)
    if (
      x > 0.55 &&
      x < (fan ? 7 : source.type === 'horn' ? 5 : 6.35) &&
      Math.abs(y - (fan ? 0.23 : 0)) < (fan ? 1 : 0.62) + 0.12 * x
    ) {
      windy = true
      n.direction = source.c >= 0 ? -1 : 1
      break
    }
  }
  n.speed = (n.speed || 0) + (windy ? 18 : 0) * dt * 5
  n.speed *= Math.exp(-dt * (windy ? 5 : 1.8))
  n.turn = (n.turn || 0) + (n.direction || 1) * n.speed * dt
  if (n.speed < 6) return
  latch(n, sim, 'zap')
  for (const out of n.powerOutputs) if (!out.active) latch(out, sim, 'switch')
}

function needle(n, sim) {
  for (const balloon of sim.loose) {
    if (balloon.spent || balloon.type !== 'balloon') continue
    const [x, y] = local(n, balloon.body.translation())
    if (Math.hypot(x, y - 0.66) > 0.64) continue
    latch(n, sim)
    n.pulse = sim.time
    balloon.pulse = sim.time
    balloon.spent = true
    balloon.body.setEnabled(false)
    sim.sound('pop')
  }
}
// Lightweight paper has a little launch speed and loses height at a much
// slower rate than a ball. Wind can still change its speed and heading.
function glide(n, sim, dt) {
  if (!n.launched) {
    n.launched = true
    push(n, 4.6 * n.c, 4.6 * n.s)
  }
  const v = n.body.linvel()
  if (v.y < -0.2) push(n, 0, Math.min(-v.y, dt * 1.25 * v.y * v.y))
}

function descend(n, sim, dt) {
  const v = n.body.linvel()
  // Approximate a cupped canopy with quadratic drag. Horizontal resistance
  // damps the impulse from a gust gradually, leaving the parcel in motion.
  n.inflation = Math.min(1, Math.max(0, -v.y) * 0.9)
  if (!n.body.isSleeping()) push(n, -v.x * dt * 0.85, v.y < 0 ? Math.min(-v.y, dt * 3.15 * v.y * v.y) : 0)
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
    density: 0.16,
    gravity: 0.22,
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
