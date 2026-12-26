import R from '@dimforge/rapier3d-compat'
import { size, spheres } from '../../parts.js'
import { facing } from '../../orientation.js'

function trigger(n, sim, sound) {
  n.active = true
  n.pulse = n.activatedAt = sim.time
  sim.sound(sound, 1, n.x, n.type)
}

// A small capture region inside the mouth keeps the feed rolls from
// collecting balls just brushing the outside of the casing.
function feed(n, sim, process) {
  const origin = n.body.translation()
  for (const cargo of sim.loose) {
    if (cargo.spent || cargo.inLauncher) continue
    const p = cargo.body.translation()
    const dx = p.x - origin.x,
      dy = p.y - origin.y
    const x = n.c * dx + n.s * dy,
      y = n.c * dy - n.s * dx
    if (Math.abs(x) > 0.91 || Math.abs(y) > 0.41) {
      if (cargo.lastMill === n) cargo.lastMill = null
      continue
    }
    if (cargo.lastMill === n) continue
    if (process(cargo)) cargo.lastMill = n
  }
}

function local(n, x, y) {
  x *= facing(n)
  return { x: n.c * x - n.s * y, y: n.s * x + n.c * y, z: 0 }
}

const scrap = new Set(['steel', 'weight', 'drum'])

// The piston face rides on the moving body. Keep the cylinder bolted to
// the bench and extend only the narrow shaft between the two.
function pistonHousing(n, sim) {
  const body = sim.world.createRigidBody(
    R.RigidBodyDesc.fixed()
      .setTranslation(n.x, n.y + 0.625, 0)
      .setRotation(n.body.rotation()),
  )
  body.userData = { type: n.type }
  sim.world.createCollider(
    R.ColliderDesc.cuboid(0.65, 0.56, 0.5).setTranslation(-0.2 * facing(n), 0, 0),
    body,
  )
  return sim.world.createCollider(R.ColliderDesc.cuboid(0.124, 0.24, 0.24), body)
}

export const definitions = {
  smelter: {
    part: ['Smelter', 2.2, 2, 1.32, 'Feed in a steel ball, barrel or weight. A marble drops out below.'],
    sensor: true,
    step(n, sim) {
      feed(n, sim, (part) => {
        if (!scrap.has(part.type)) return false
        part.spent = true
        part.body.setEnabled(false)
        trigger(n, sim, 'spark')
        n.batch = (n.batch || 0) + 1
        return true
      })
      if (n.batch && sim.time - n.pulse > 0.46) {
        const pos = n.body.translation(),
          v = local(n, 0, -1.33)
        sim.spawn('marble', pos.x + v.x, pos.y + v.y, v.x, v.y)
        n.batch--
        n.pulse = sim.time
        sim.sound('drop', 0.76, pos.x + v.x, n.type)
      }
    },
  },
  sizer: {
    part: [
      'Ball sorter',
      2.4,
      1.6,
      1.16,
      'Small balls take the narrow pipe. Large balls take the wide pipe. Flip to swap sides.',
    ],
    sensor: true,
    step(n, sim) {
      feed(n, sim, (part) => {
        if (!spheres.includes(part.type)) return false
        const sign = size(part.type)[0] < 0.8 ? -1 : 1
        const center = n.body.translation(),
          tip = local(n, sign * 1.08, 0)
        part.body.setTranslation({ x: center.x + tip.x, y: center.y + tip.y, z: 0 }, true)
        // The driven rollers add work and retain a quarter of the incoming
        // kinetic energy through the bend, up to the roller speed limit.
        const v = part.body.linvel()
        const speed = Math.min(9, Math.hypot(5, 0.5 * v.x, 0.5 * v.y))
        part.body.setLinvel(local(n, sign * speed, 0), true)
        n.direction = sign
        trigger(n, sim, 'switch')
        return true
      })
    },
  },
  weighbridge: {
    part: [
      'Weighbridge',
      2.6,
      0.68,
      1.24,
      'Drop a heavy load on the scale to open gates and power nearby outlets.',
    ],
    step(n, sim, dt) {
      if (n.active) return
      const plate = n.body.collider(0)
      const ratedMass = 1.45,
        threshold = ratedMass * 9.81 * dt
      let impulse = 0,
        heavy = false
      sim.world.contactPairsWith(plate, (other) => {
        const load = other.parent()
        if (!load?.isDynamic()) return
        sim.world.contactPair(plate, other, (m, reversed) => {
          if (!m.numSolverContacts()) return
          // Only a real load against the upper face depresses the plate.
          const normal = m.normal()
          const up = (reversed ? -1 : 1) * (normal.y * n.c - normal.x * n.s)
          if (up < 0.8) return
          let normalImpulse = 0
          for (let i = 0; i < m.numContacts(); i++) normalImpulse += m.contactImpulse(i) * up
          impulse += normalImpulse
          if (load.mass() >= ratedMass && normalImpulse >= threshold) heavy = true
        })
      })
      // A heavy impact trips it directly. Lighter objects can build up a
      // sustained load on the plate, even when stacked on top of each other.
      n.pressed = impulse >= threshold ? (n.pressed || 0) + dt : 0
      if (!heavy && n.pressed < 0.06) return
      trigger(n, sim, 'bell')
      sim.open = true
      for (const node of n.powerOutputs) if (!node.active) trigger(node, sim, 'zap')
    },
  },
  ramPress: {
    part: ['Steam ram', 1.7, 1.25, 1, 'The piston thrusts forward every three seconds. Turn it to aim.'],
    kinematic: true,
    colliders: [[0.21, 1.245, 0.743]],
    step(n, sim) {
      const t = sim.time % 3
      const reach = Math.min(2, Math.max(0, (t - 0.65) * 6), Math.max(0, (2.55 - t) * 2))
      if (reach > 0 && !n.stroke) trigger(n, sim, 'whoosh')
      if (reach !== n.stroke) {
        if (reach === 2) sim.sound('knock', 0.74, n.x + local(n, reach + 0.743, 0).x, n.type)
        if (!reach && n.stroke) sim.sound('switch', 0.48, n.x, n.type)
        n.shaft ??= pistonHousing(n, sim)
        const half = 0.124 + reach / 2
        n.shaft.setHalfExtents({ x: half, y: 0.24, z: 0.24 })
        n.shaft.setTranslationWrtParent({ x: facing(n) * (0.39 + half), y: 0, z: 0 })
      }
      n.stroke = reach
      const v = local(n, reach, 0)
      n.body.setNextKinematicTranslation({ x: n.x + v.x, y: n.y + 0.625 + v.y, z: 0 })
    },
  },
  brakeRoll: {
    part: ['Brake rollers', 2.25, 1.48, 1.1, 'Catch a moving ball and send it straight down the chute.'],
    sensor: true,
    step(n, sim) {
      feed(n, sim, (part) => {
        if (!spheres.includes(part.type)) return false
        const center = n.body.translation()
        part.body.setTranslation(center, true)
        part.body.setLinvel(local(n, 0, -3), true)
        part.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
        trigger(n, sim, 'motor')
        return true
      })
    },
  },
}
