import R from '@dimforge/rapier3d-compat'
import { facing } from '../../orientation.js'
const xy = (x, y) => ({ x, y, z: 0 })

function latch(n, sim, cue) {
  n.active = true
  n.activatedAt = sim.time
  sim.sound(cue, 1, n.body.translation().x, n.type)
}

// Measure traction in the surface's frame. The load on each tire limits
// its grip, so a wheel that lifts off stops driving the chassis.
function truck(n, sim, dt) {
  const b = n.body,
    q = b.rotation(),
    f = facing(n)
  const c = 1 - 2 * q.z * q.z,
    s = 2 * q.w * q.z
  // Round tire contacts let the van ride over small seams between rails.
  // The tires share the chassis body, so sliding friction would act as a
  // locked brake. The contact impulses below provide rolling traction.
  n.tires ??= [-0.604, 0.604].map((x) =>
    sim.world.createCollider(
      R.ColliderDesc.ball(0.252)
        .setTranslation(x, -0.373, 0)
        .setDensity(2)
        .setFriction(0)
        .setFrictionCombineRule(R.CoefficientCombineRule.Min),
      b,
    ),
  )
  let wheels = 0,
    rollingSpeed = 0
  for (const tire of n.tires) {
    let support
    sim.world.contactPairsWith(tire, (other) => {
      sim.world.contactPair(tire, other, (m, flip) => {
        if (!m.numSolverContacts()) return
        const normal = m.normal(),
          side = flip ? -1 : 1
        if (side * (s * normal.x - c * normal.y) < 0.7) return
        let load = 0
        for (let i = 0; i < m.numContacts(); i++) load += m.contactImpulse(i)
        if (load > (support?.load ?? 0)) {
          support = {
            point: m.solverContactPoint(0),
            ground: other.parent(),
            x: -normal.y * side * f,
            y: normal.x * side * f,
            load,
          }
        }
      })
    })
    if (!support) continue
    const { point, ground, x, y, load } = support
    const v = b.velocityAtPoint(point),
      surface = ground.velocityAtPoint(point)
    const speed = (v.x - surface.x) * x + (v.y - surface.y) * y
    wheels++
    rollingSpeed += speed
    if (!n.active) latch(n, sim, 'motor')
    if (n.holdUntil > sim.time || speed >= 4.2) continue
    const mass = 1 / (b.invMass() + ground.invMass())
    const impulse = Math.min(10 * b.mass() * dt, 0.65 * load, (4.2 - speed) * mass * 0.5)
    b.applyImpulseAtPoint(xy(x * impulse, y * impulse), point, true)
    if (ground.isDynamic()) ground.applyImpulseAtPoint(xy(-x * impulse, -y * impulse), point, true)
  }
  if (wheels && n.braking && n.holdUntil <= sim.time) {
    sim.sound('motor', 0.52, b.translation().x, n.type)
    n.braking = false
  }
  if (wheels) n.wheelSpeed = rollingSpeed / wheels
  n.turns = (n.turns || 0) + ((n.wheelSpeed || 0) * dt) / 0.252
}

function depot(n, sim) {
  if (n.active) return
  const center = n.body.translation()
  for (const obj of sim.loose) {
    if (obj.type !== 'truck' || obj.spent) continue
    const p = obj.body.translation()
    const dx = p.x - center.x,
      dy = p.y - center.y
    if (Math.abs(dx * n.c + dy * n.s) > 0.68 || Math.abs(-dx * n.s + dy * n.c + 0.35) > 0.55) continue
    latch(n, sim, 'bell')
    for (const device of n.powerOutputs) if (!device.active) latch(device, sim, 'zap')
    break
  }
}

function signal(n, sim) {
  if (n.active) return
  const hit = n.body.collider(0)
  sim.world.contactPairsWith(hit, (other) => {
    if (n.active || !other.parent()?.isDynamic()) return
    sim.world.contactPair(hit, other, (m) => {
      if (!n.active && m.numSolverContacts()) latch(n, sim, 'switch')
    })
  })
}

function drawbridge(n, sim) {
  if (!n.active) {
    if (!sim.nodes.some((o) => o.type === 'signal' && o.active)) return
    latch(n, sim, 'motor')
  }
  // Rotate about the hinge, not the center. In the default orientation
  // the pin sits .2 units above the bottom of the raised four-unit span.
  const t = Math.min(1, (sim.time - n.activatedAt) / 0.8)
  const a = n.a - facing(n) * Math.PI * 0.5 * (t * t * (3 - 2 * t))
  if (t === 1 && !n.lowered) {
    // The far end strikes the opposite pier.
    sim.sound('knock', 0.84, n.x + 1.8 * n.s - 3.8 * Math.sin(a), n.type)
    n.lowered = true
  }
  n.body.setNextKinematicTranslation(
    xy(n.x + 1.8 * (n.s - Math.sin(a)), n.y + 2 + 1.8 * (Math.cos(a) - n.c)),
  )
  n.body.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })
}

function freightLift(n, sim) {
  if (!n.active) {
    const platform = n.body.collider(0)
    sim.world.contactPairsWith(platform, (other) => {
      if (n.active || !other.parent()?.isDynamic()) return
      const load = other.parent(),
        p = load.translation(),
        base = n.body.translation()
      const x = (p.x - base.x) * n.c + (p.y - base.y) * n.s
      const y = (p.y - base.y) * n.c - (p.x - base.x) * n.s
      if (Math.abs(x) > 0.55 || y < 0.18) return
      sim.world.contactPair(platform, other, (m) => {
        if (!n.active && m.numSolverContacts()) {
          latch(n, sim, 'motor')
          const cargo = sim.loose.find((obj) => obj.body.handle === load.handle)
          if (cargo?.type === 'truck') {
            cargo.holdUntil = sim.time + 1.86
            cargo.braking = true
            // The wheel brake arrests rolling along the lift deck only.
            const v = load.linvel()
            const brake = -load.mass() * (v.x * n.c + v.y * n.s)
            if (Math.abs(brake) > 0.5 * load.mass()) sim.sound('squeak', 0.53, p.x, cargo.type)
            load.applyImpulse(xy(brake * n.c, brake * n.s), true)
          }
        }
      })
    })
  }
  if (!n.active) return
  const t = Math.min(1, (sim.time - n.activatedAt) / 1.8)
  const rise = 4 * t * t * (3 - 2 * t)
  if (rise === 4 && n.rise !== rise) sim.sound('knock', 0.63, n.x - n.s * rise, n.type)
  n.rise = rise
  n.body.setNextKinematicTranslation(xy(n.x - n.s * rise, n.y + 0.25 + n.c * rise))
}

export const definitions = {
  truck: {
    part: [
      'Wind-up truck',
      2,
      1.25,
      1,
      'Drives forward on solid ground. Stops briefly to ride a freight lift.',
    ],
    dynamic: true,
    density: 1.4,
    friction: 0.25,
    colliders: [
      [2, 0.63, 0, -0.017, 0],
      [1.65, 0.32, -0.1, 0.46, 0],
    ],
    step: truck,
  },
  depot: {
    part: ['Depot', 2.8, 2.1, 1.5, 'A truck passing under this arch powers outlets within three units.'],
    sensor: true,
    step: depot,
  },
  signal: {
    part: ['Traffic signal', 0.9, 1.75, 0.7, 'Hit the light to turn it green and lower every drawbridge.'],
    step: signal,
  },
  drawbridge: {
    part: [
      'Drawbridge',
      0.4,
      4,
      1.4,
      'Lowers when a traffic signal turns green. Flip to reverse its swing.',
    ],
    kinematic: true,
    step: drawbridge,
  },
  freightLift: {
    part: ['Freight lift', 3.5, 0.5, 1.45, 'Raises its load four units when the center is pressed.'],
    kinematic: true,
    step: freightLift,
  },
}
