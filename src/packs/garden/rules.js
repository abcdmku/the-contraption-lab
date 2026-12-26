// Each source holds six drops. Drops stay in the physical world until
// absorbed, so a wooden slide or a conveyor can carry water between devices.
function release(n, sim, x, y, vx, vy) {
  const center = n.body.translation()
  n.pulse = sim.time
  n.drops = (n.drops || 0) + 1
  sim.spawn(
    'waterDrop',
    center.x + n.c * x - n.s * y,
    center.y + n.s * x + n.c * y,
    n.c * vx - n.s * vy,
    n.s * vx + n.c * vy,
  )
}

function activate(n, sim, cue) {
  if (n.active) return
  n.active = true
  n.activatedAt = sim.time
  if (cue) sim.sound(cue, 0.62)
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
    step(n, sim) {
      const center = n.body.translation()
      for (const drop of sim.loose) {
        if (drop.type !== 'waterDrop' || drop.spent) continue
        const pos = drop.body.translation(),
          v = drop.body.linvel()
        const dx = pos.x - center.x,
          dy = pos.y - center.y
        if (Math.hypot(dx, dy) > 1.36 || Math.hypot(v.x, v.y) < 0.5) continue
        if (!n.active) {
          n.spin = dx * v.y - dy * v.x > 0 ? 1 : -1
          activate(n, sim, 'motor')
          for (const o of n.powerOutputs) if (!o.active) activate(o, sim, 'zap')
        }
        n.pulse = sim.time
      }
    },
  },
  waterPump: {
    part: ['Water pump', 2, 1.8, 1, 'Connect a live outlet nearby to fire six drops from the brass spout.'],
    step(n, sim) {
      if (!n.active && n.powerInputs.some((o) => o.active)) activate(n, sim, 'switch')
      if (!n.active) return
      const i = n.drops || 0
      if (i < 6 && sim.time - n.activatedAt >= 0.18 + 0.32 * i) {
        release(n, sim, 1.26, 0.35, 7, 0)
        sim.sound('pop', 0.28)
      }
    },
  },
  flowerPot: {
    part: ['Flowerpot', 1.6, 2.3, 1.6, 'Get a water drop onto the soil to make the flower bloom.'],
    colliders: [[1.56, 0.95, 0, -0.675, 0]],
    step(n, sim) {
      const center = n.body.translation()
      for (const drop of sim.loose) {
        if (drop.type !== 'waterDrop' || drop.spent) continue
        const p = drop.body.translation(),
          dx = p.x - center.x,
          dy = p.y - center.y
        const x = dx * n.c + dy * n.s,
          y = dy * n.c - dx * n.s
        if (Math.abs(x) > 0.83 || y < -0.2 || y > 0.15) continue
        drop.spent = true
        drop.body.setEnabled(false)
        n.pulse = sim.time
        activate(n, sim, 'bell')
      }
    },
  },
}
