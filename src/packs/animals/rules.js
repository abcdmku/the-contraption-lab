function lightUp(node, sim, sound) {
  if (node.active) return
  node.active = true
  node.activatedAt = sim.time
  if (sound) sim.sound(sound)
}

// A mouse can arrive from either direction. Park it in the wheel or doorway,
// keeping the body still while the tires and key are animated separately.
function park(mouse, device) {
  const p = device.body.translation()
  mouse.parked = device.type
  mouse.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
  mouse.body.setTranslation({ x: p.x, y: p.y - (device.type === 'mouseWheel' ? 0.52 : 0.39), z: 0 }, true)
  mouse.body.setEnabledTranslations(false, false, false, true)
  mouse.body.setGravityScale(0, true)
  mouse.body.setEnabled(false)
}

function driveMouse(n, sim, dt) {
  if (n.parked) return
  const body = n.body
  if (!n.facing) {
    n.facing = n.c < 0 ? -1 : 1
    body.setEnabledRotations(false, false, false, true)
    body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true)
  }
  const p = body.translation(),
    v = body.linvel()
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
      n.facing = Math.sign(dx)
    }
  }
  const steering = Math.max(-15 * dt, Math.min(15 * dt, n.facing * 3.4 - v.x))
  body.setLinvel({ x: v.x + steering, y: v.y, z: 0 }, true)
}
function findMouse(n, sim, xRange, yRange, dy = 0) {
  const p = n.body.translation()
  return sim.loose.find((m) => {
    if (m.type !== 'clockMouse' || m.parked || m.spent) return false
    const q = m.body.translation()
    return Math.abs(p.x - q.x) < xRange && Math.abs(p.y + dy - q.y) < yRange
  })
}
function spring(n, sim) {
  const m = findMouse(n, sim, 0.8, 0.18, 0.97)
  if (!m || sim.time - n.pulse < 0.32 || m.body.linvel().y > 0.15) return
  n.pulse = sim.time
  lightUp(n, sim)
  sim.sound('boing')
  m.body.setLinvel({ x: (m.facing || 1) * 3.4, y: 9.4, z: 0 }, true)
}
function wheel(n, sim) {
  if (n.active) return
  const mouse = findMouse(n, sim, 0.72, 0.95)
  if (!mouse) return
  park(mouse, n)
  n.spin = mouse.facing || 1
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
    friction: 0.14,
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
