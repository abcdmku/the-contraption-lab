import { size, spheres } from '../../parts.js'
import { facing } from '../../orientation.js'

const xy = (x, y) => ({ x, y, z: 0 })
function pulse(n, sim, cue, x = n.body.translation().x) {
  n.active = true
  n.activatedAt ??= sim.time
  n.pulse = sim.time
  sim.sound(cue, 0.75, x, n.type)
}

// Contacts and ejection velocities are expressed in the device's own plane.
function visitBalls(n, sim, fn) {
  const center = n.body.translation()
  for (const ball of sim.loose) {
    if (ball.spent || !spheres.includes(ball.type) || ball.inLauncher) continue
    const pos = ball.body.translation()
    const dx = pos.x - center.x,
      dy = pos.y - center.y
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) continue
    if (fn(ball, facing(n) * (dx * n.c + dy * n.s), dy * n.c - dx * n.s, size(ball.type)[0] / 2)) break
  }
}
function vector(n, along, normal) {
  return xy(facing(n) * along * n.c - normal * n.s, normal * n.c + facing(n) * along * n.s)
}

const hinge = 0.99
const stroke = 0.53
const strikeAngle = 0.35
function flipper(n, sim, dt) {
  if (sim.time - n.pulse >= 0.45) {
    // Start the swing early enough for the rising face to meet a falling
    // ball. The motor slows under load. Rapier handles the moving contact.
    visitBalls(n, sim, (ball, x, y, r) => {
      const v = ball.body.linvel(),
        vy = v.y * n.c - v.x * n.s,
        vx = facing(n) * (v.x * n.c + v.y * n.s)
      if (vy > 0.12 || y < r + 0.17) return
      const speed = (3 * (n.strength ?? 1)) / Math.sqrt(1 + ball.body.mass() / 20)
      const lead = strikeAngle / speed
      const fall = 0.5 * sim.world.gravity.y * ball.body.gravityScale() * lead ** 2
      const hit = x + vx * lead + facing(n) * n.s * fall
      const reach = (0.26 + r + (hinge - hit) * Math.sin(strikeAngle)) / Math.cos(strikeAngle)
      if (Math.abs(hit) > 1.24 || y + vy * lead + n.c * fall > reach) return
      n.speed = speed
      pulse(n, sim, 'switch', n.x + facing(n) * hinge * n.c)
      return true
    })
  }
  if (!n.speed) return
  const time = sim.time - n.pulse + dt
  const sweep = Math.max(0, Math.min(stroke, time * n.speed, (0.45 - time) * 2.2))
  const s = facing(n) * hinge
  const angle = n.a - facing(n) * sweep
  n.body.setNextKinematicTranslation(
    xy(n.x + s * (n.c - Math.cos(angle)), n.y + 0.26 + s * (n.s - Math.sin(angle))),
  )
  n.body.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) })
  if (!sweep) {
    n.speed = 0
    sim.sound('click', 0.42, n.x + s * n.c, n.type)
  }
}
function plunger(n, sim, dt) {
  if (sim.time - n.pulse < 0.4) return
  const travel = 0.44
  if (!n.loaded) {
    visitBalls(n, sim, (ball, x, y, r) => {
      const v = ball.body.linvel(),
        vy = v.y * n.c - v.x * n.s,
        vx = facing(n) * (v.x * n.c + v.y * n.s)
      if (Math.abs(x) > 0.49 || vy > 0.12 || y < r + 0.85 || y > r + 0.91 - vy * dt) return
      // A latch winds the spring, retaining some impact energy. The cap's
      // own mass limits the speed even when launching a very light ball.
      const mass = ball.body.mass()
      n.omega = Math.sqrt((1480 + 0.15 * mass * (vy / travel) ** 2) / (1 + mass))
      n.offset = x
      n.drift = 0.05 * vx
      n.loaded = ball
      ball.inLauncher = true
      n.cocked = sim.time
      sim.sound('click', 0.55, ball.body.translation().x, n.type)
      return true
    })
  }
  if (!n.loaded) return
  const ball = n.loaded
  const elapsed = sim.time - n.cocked
  const wind = Math.min(1, elapsed / 0.25)
  const phase = Math.max(0, elapsed - 0.25) * n.omega
  n.squeeze = phase >= Math.PI / 2 || ball.spent ? 0 : wind * Math.cos(phase)
  n.body.collider(1).setTranslationWrtParent(xy(0, 0.785 - travel * n.squeeze))
  const p = n.body.translation()
  const d = 0.9 + size(ball.type)[0] / 2 - travel * n.squeeze
  const seat = vector(n, n.offset * (1 - wind), d)
  ball.body.setTranslation(xy(p.x + seat.x, p.y + seat.y), true)
  ball.body.setLinvel(xy(0, 0), true)
  if (phase >= Math.PI / 2 || ball.spent) {
    ball.inLauncher = false
    n.loaded = null
    if (ball.spent) return
    ball.body.setLinvel(vector(n, n.drift, travel * n.omega), true)
    pulse(n, sim, 'boing', p.x - 0.9 * n.s)
  }
}
function rollover(n, sim) {
  if (n.active) return
  visitBalls(n, sim, (_ball, x, y, r) => {
    if (Math.hypot(x, y) > 0.55 + r) return
    pulse(n, sim, 'bell')
    sim.open = true
    return true
  })
}
function drop(n, sim, dt) {
  if (n.active) return
  visitBalls(n, sim, (ball, x, y, r) => {
    const v = ball.body.linvel()
    const d = Math.hypot(Math.max(0, Math.abs(x) - 0.58), Math.max(0, Math.abs(y) - 0.77))
    if (d > r + 0.015 + dt * Math.hypot(v.x, v.y)) return
    n.body.collider(0).setEnabled(false)
    pulse(n, sim, 'pop')
    return true
  })
}

function ballReturn(n, sim) {
  // Pair the first two wells, then the next two, in placement order.
  const wells = sim.nodes.filter((o) => o.type === 'ballReturn')
  const exit = wells[wells.indexOf(n) ^ 1]
  if (!exit) return
  visitBalls(n, sim, (ball, x, y, r) => {
    if (Math.hypot(x, y) > 0.52 + r * 0.33 || sim.time < (ball.returnUntil || 0)) return
    ball.returnUntil = sim.time + 0.32
    const p = exit.body.translation(),
      d = 0.88 + r
    const out = vector(exit, d, 0)
    ball.body.setTranslation(xy(p.x + out.x, p.y + out.y), true)
    // Feed rollers redirect the incoming energy and transfer some of their
    // own to the ball. A heavier ball slows the rollers down.
    const v = ball.body.linvel()
    const mass = ball.body.mass()
    const speed = Math.sqrt((1.4 * 10 ** 2 + 0.35 * mass * (v.x ** 2 + v.y ** 2)) / (1.4 + mass))
    ball.body.setLinvel(vector(exit, speed, 0), true)
    const spin = 0.65 * ball.body.angvel().z - (0.35 * facing(exit) * speed) / r
    ball.body.setAngvel({ x: 0, y: 0, z: spin }, true)
    pulse(n, sim, 'whoosh')
    pulse(exit, sim, 'click')
    return true
  })
}

export const definitions = {
  flipper: {
    part: ['Flipper', 2.5, 0.52, 0.8, 'The tip hits hardest. Flip to reverse the swing or rotate to aim.'],
    kinematic: true,
    restitution: 0.4,
    friction: 0.02,
    createCollider(R) {
      return R.ColliderDesc.capsule(hinge, 0.26)
        .setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 })
        .setFrictionCombineRule(R.CoefficientCombineRule.Min)
    },
    step: flipper,
  },
  plunger: {
    part: ['Plunger', 1.2, 1.8, 1, 'Catches a ball on its cap, winds up, then shoots it straight ahead.'],
    colliders: [
      [1.2, 1.28, 0, -0.26],
      [0.98, 0.23, 0, 0.785],
    ],
    step: plunger,
  },
  rollover: {
    part: [
      'Rollover star',
      1.32,
      1.32,
      0.25,
      'Pass a ball through the star to light it and lower all gates.',
    ],
    sensor: true,
    step: rollover,
  },
  dropTarget: {
    part: ['Drop target', 1.16, 1.54, 0.4, 'A ball knocks the bullseye down and keeps going.'],
    step: drop,
  },
  ballReturn: {
    part: [
      'Ball return',
      1.7,
      1.7,
      0.45,
      'Place a pair. A ball entering one shoots out of the other along its arrow.',
    ],
    sensor: true,
    step: ballReturn,
  },
}
