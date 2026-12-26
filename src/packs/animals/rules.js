import { facing } from '../../orientation.js'

function lightUp(node, sim, sound) {
  if (node.active) return
  node.active = true
  node.activatedAt = sim.time
  if (sound) sim.sound(sound, 0.7, node.body.translation().x, node.type)
}

// A mouse can arrive from either direction. Park it in the wheel or doorway,
// keeping the body still while the tires and key are animated separately.
function park(mouse, device) {
  const p = device.body.translation(),
    depth = device.type === 'mouseWheel' ? 0.52 : 0.39
  mouse.parked = device.type
  mouse.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  mouse.body.setTranslation({ x: p.x + device.s * depth, y: p.y - device.c * depth, z: 0 }, true)
  mouse.body.setRotation(device.body.rotation(), true)
  mouse.body.setEnabledTranslations(false, false, false, true)
  mouse.body.setGravityScale(0, true)
  mouse.body.setEnabled(false)
}

// Only the two tires can drive the wind-up mechanism. Use the supporting
// surface's tangent and motion so a jump coasts and a loose board recoils.
function traction(n, sim, dt) {
  const body = n.body
  let track
  for (let i = 1; i <= 2; i++) {
    const tire = body.collider(i)
    sim.world.contactPairsWith(tire, (floor) => {
      sim.world.contactPair(tire, floor, (contact, flipped) => {
        if (!contact.numSolverContacts()) return
        const normal = contact.normal(),
          direction = flipped ? 1 : -1
        const tx = direction * normal.y,
          ty = -direction * normal.x
        if (tx <= (track?.tx ?? 0.5)) return
        track = { tx, ty, point: contact.solverContactPoint(0), floor: floor.parent() }
      })
    })
  }
  if (!track) return
  const { tx, ty, point, floor } = track
  const v = body.linvel(),
    surface = floor.velocityAtPoint(point),
    relative = (v.x - surface.x) * tx + (v.y - surface.y) * ty
  const drive = facing(n) * n.facing
  if (drive * relative >= 3.4) return
  if (!n.wound) {
    n.wound = true
    sim.sound('click', 0.48, point.x, n.type)
  }
  const impulse = body.mass() * drive * Math.min(15 * dt, 3.4 - drive * relative)
  body.applyImpulse({ x: tx * impulse, y: ty * impulse, z: 0 }, true)
  if (floor.isDynamic())
    floor.applyImpulseAtPoint({ x: -tx * impulse, y: -ty * impulse, z: 0 }, point, true)
}

function driveMouse(n, sim, dt) {
  if (n.parked) return
  const body = n.body
  if (!n.facing) {
    n.facing = n.c < 0 ? -1 : 1
    // Older machines turned the mouse around by rotating it half a turn.
    // Keep that heading, but let both tires follow the actual slope.
    if (n.facing < 0) {
      const half = (n.a + Math.PI) / 2
      body.setRotation({ x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) }, true)
    }
    body.setAngularDamping(3)
  }
  const p = body.translation()
  let nearest = Infinity
  for (const cheese of sim.nodes) {
    if (cheese.type !== 'cheddar' || cheese.active) continue
    const c = cheese.body.translation()
    const dx = c.x - p.x,
      dy = c.y - p.y
    if (Math.abs(dy) > 1.2 || Math.abs(dx) > 5) continue
    if (Math.abs(dx) < 0.68 && Math.abs(dy) < 0.73) {
      lightUp(cheese, sim, 'squeak')
      n.fed = true
      n.pulse = sim.time
      continue
    }
    if (Math.abs(dx) < nearest && Math.abs(dx) > 0.1) {
      nearest = Math.abs(dx)
      // The model already mirrors the toy, so this turn is relative to it.
      n.facing = facing(n) * Math.sign(dx)
    }
  }
  traction(n, sim, dt)
}
function findMouse(n, sim, xRange, yRange, dy = 0) {
  const p = n.body.translation()
  return sim.loose.find((m) => {
    if (m.type !== 'clockMouse' || m.parked || m.spent) return false
    const q = m.body.translation(),
      dx = q.x - p.x,
      height = q.y - p.y
    return Math.abs(n.c * dx + n.s * height) < xRange && Math.abs(n.c * height - n.s * dx - dy) < yRange
  })
}
function spring(n, sim, dt) {
  if (sim.time - n.pulse < 0.32) return
  const plate = n.body.collider(0)
  for (const m of sim.loose) {
    if (m.type !== 'clockMouse' || m.parked || m.spent) continue
    const v = m.body.linvel(),
      speed = n.c * v.y - n.s * v.x
    if (speed > 0.15) continue
    for (let i = 0; i < m.body.numColliders(); i++) {
      const hit = plate.contactCollider(m.body.collider(i), 0.015 + dt * Math.max(0, -speed))
      if (!hit || hit.normal1.y * n.c - hit.normal1.x * n.s < 0.9) continue
      n.pulse = sim.time
      lightUp(n, sim)
      sim.sound('boing', 0.8, hit.point1.x, n.type)
      // Release stored spring energy along the cushion normal. Preserve
      // the full sideways speed and a fraction of the incoming energy.
      const impulse = m.body.mass() * (Math.hypot(9.4, speed * 0.45) - speed)
      m.body.applyImpulse({ x: -n.s * impulse, y: n.c * impulse, z: 0 }, true)
      return
    }
  }
}
function wheel(n, sim) {
  if (n.active) return
  const mouse = findMouse(n, sim, 0.72, 0.95)
  if (!mouse) return
  park(mouse, n)
  n.spin = facing(n) * facing(mouse) * (mouse.facing || 1)
  lightUp(n, sim, 'motor')
  for (const node of n.powerOutputs) lightUp(node, sim, 'zap')
}
function home(n, sim) {
  if (n.active) return
  const mouse = findMouse(n, sim, 0.65, 0.78, -0.25)
  if (!mouse?.fed) return
  park(mouse, n)
  lightUp(n, sim, 'bell')
}
export const definitions = {
  clockMouse: {
    part: ['Wind-up mouse', 1.24, 0.9, 0.71, 'Runs on wheels. Flip to start left. Follows nearby cheese.'],
    dynamic: true,
    density: 0.57,
    // The drive above supplies wheel traction. Leave only rolling resistance
    // here so rough tracks do not treat the tires like a sliding block.
    friction: 0.02,
    frictionRule: 'min',
    restitution: 0,
    step: driveMouse,
    // The chamfers at the wheel contacts prevent catching on seams between two tracks.
    colliders: [
      [1.2, 0.67, 0, 0.11],
      [0.226, 0.226, -0.32, -0.29, 45],
      [0.226, 0.226, 0.32, -0.29, 45],
    ],
  },
  cheddar: {
    part: ['Cheddar', 1, 0.72, 0.72, 'Attracts a mouse on the same level from up to 5 units away.'],
    sensor: true,
  },
  catapultCat: {
    part: ['Spring cat', 2, 1.04, 1, 'The sleeping cat springs awake when a mouse runs over it.'],
    step: spring,
  },
  mouseWheel: {
    part: ['Exercise wheel', 2.36, 2.4, 1, 'A running mouse powers all outlets within 3 units.'],
    sensor: true,
    step: wheel,
  },
  mouseHouse: {
    part: ['Mouse house', 2, 1.84, 1, 'A mouse settles in here after it eats cheese.'],
    sensor: true,
    step: home,
  },
}
