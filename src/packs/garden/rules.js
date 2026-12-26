import { facing } from '../../orientation.js'
import { contact } from '../../contact.js'

// Each source holds six drops. Drops stay in the physical world until
// absorbed, so a wooden slide or a conveyor can carry water between devices.
function release(n, sim, x, y, vx, vy) {
  const center = n.body.translation()
  const f = facing(n)
  n.pulse = sim.time
  n.drops = (n.drops || 0) + 1
  const spoutX = center.x + f * n.c * x - n.s * y
  sim.spawn(
    'waterDrop',
    spoutX,
    center.y + f * n.s * x + n.c * y,
    f * n.c * vx - n.s * vy,
    f * n.s * vx + n.c * vy,
  )
  sim.sound('drip', n.type === 'rainCloud' ? 0.35 : 0.5, spoutX, n.type)
}

function activate(n, sim, cue) {
  if (n.active) return
  n.active = true
  n.activatedAt = sim.time
  if (cue) sim.sound(cue, 0.62, n.body.translation().x, n.type)
}

// A splash transfers momentum across the slanted cup, then the drop can fall
// through to another machine. Integrate the wheel's motion between splashes.
function wheel(n, sim, dt) {
  const center = n.body.translation(),
    f = facing(n)
  const inertia = 0.012
  n.contacts ??= new WeakSet()
  n.spin = (n.spin || 0) * Math.exp(-1.3 * dt)
  for (const drop of sim.loose) {
    if (drop.type !== 'waterDrop' || drop.spent || drop.inLauncher) continue
    const pos = drop.body.translation()
    const dx = pos.x - center.x,
      dy = pos.y - center.y
    const r = Math.hypot(dx, dy)
    if (r > 1.36) {
      n.contacts.delete(drop)
      continue
    }
    if (r < 0.2 || n.contacts.has(drop)) continue
    const v = drop.body.linvel()
    if (Math.hypot(v.x, v.y) < 0.5 || dx * v.x + dy * v.y > 0) continue
    n.contacts.add(drop)
    const c = Math.cos(0.35),
      s = Math.sin(0.35)
    const nx = (s * dx - f * c * dy) / r,
      ny = (s * dy + f * c * dx) / r
    const lever = r * c
    const relative = v.x * nx + v.y * ny - n.spin * lever
    const impulse = relative / (1 / drop.body.mass() + lever ** 2 / inertia)
    if (Math.abs(impulse) < 1e-6) continue
    drop.body.applyImpulse({ x: -impulse * nx, y: -impulse * ny, z: 0 }, true)
    n.spin += (impulse * lever) / inertia
    if (!n.active) {
      activate(n, sim, 'motor')
      for (const o of n.powerOutputs) if (!o.active) activate(o, sim, 'zap')
    }
    if (sim.time - n.pulse > 0.1) sim.sound('drip', 0.45, pos.x, n.type)
    n.pulse = sim.time
  }
  n.wheelAngle = (n.wheelAngle || 0) + n.spin * dt
}

export const definitions = {
  rainCloud: {
    part: ['Rain cloud', 2.6, 1.24, 1.25, 'Releases six water drops in a short shower.'],
    step(n, sim) {
      const drift = [0, -0.38, 0.38, -0.23, 0.23, 0]
      const i = n.drops || 0
      if (i < drift.length && sim.time >= 0.22 + i * 0.32) {
        activate(n, sim, 'whoosh')
        release(n, sim, drift[i], -0.9, 0, -0.7)
      }
    },
  },
  waterDrop: {
    part: ['Water drop', 0.44, 0.44, 0.44, 'Rolls down ramps, turns waterwheels and waters flowers.'],
    dynamic: true,
    sphere: true,
    density: 0.95,
    friction: 0.12,
    restitution: 0.08,
  },
  waterWheel: {
    part: ['Waterwheel', 2.4, 2.4, 0.8, 'Falling water turns the wheel and powers nearby outlets.'],
    sensor: true,
    step: wheel,
  },
  waterPump: {
    part: ['Water pump', 2, 1.8, 1, 'Connect a live outlet nearby to fire six drops from the brass spout.'],
    colliders: [
      [2, 0.35, 0, -0.725],
      [1.08, 1.04, -0.276, -0.04],
      [0.82, 0.42, -0.276, 0.69],
      [0.32, 0.8, 0.44, -0.14],
      [0.61, 0.44, 0.695, 0.35],
    ],
    step(n, sim) {
      if (!n.active && n.powerInputs.some((o) => o.active)) activate(n, sim, 'switch')
      if (!n.active) return
      const i = n.drops || 0
      if (i < 6 && sim.time - n.activatedAt >= 0.18 + 0.32 * i) {
        release(n, sim, 1.26, 0.35, 7, 0)
      }
    },
  },
  flowerPot: {
    part: ['Flowerpot', 1.6, 2.3, 1.6, 'Get a water drop onto the soil to make the flower bloom.'],
    colliders: [[1.56, 0.95, 0, -0.675, 0]],
    step(n, sim, dt) {
      const center = n.body.translation()
      for (const drop of sim.loose) {
        if (drop.type !== 'waterDrop' || drop.spent || drop.inLauncher) continue
        const p = drop.body.translation()
        const distance = Math.hypot(p.x - center.x, p.y - center.y) - 1.4
        const hit = contact(n.body.collider(0), drop, distance, dt)
        if (!hit || hit.closing < -0.1 || hit.normal.y * n.c - hit.normal.x * n.s < 0.99) continue
        const x = (hit.point.x - center.x) * n.c + (hit.point.y - center.y) * n.s
        if (Math.abs(x) > 0.74) continue
        drop.spent = true
        drop.body.setEnabled(false)
        if (sim.time - n.pulse > 0.1) sim.sound('drip', 0.5, hit.point.x, n.type)
        n.pulse = sim.time
        activate(n, sim, 'bell')
      }
    },
  },
}
