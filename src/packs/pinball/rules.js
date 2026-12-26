import { size, spheres } from '../../parts.js'

const xy = (x, y) => ({ x, y, z: 0 })
function pulse(n, sim, cue) {
  n.active = true
  n.activatedAt ??= sim.time
  n.pulse = sim.time
  sim.sound(cue)
}

// Contacts and ejection velocities are expressed in the device's own plane.
function visitBalls(n, sim, fn) {
  const center = n.body.translation()
  for (const ball of sim.loose) {
    if (ball.spent || !spheres.includes(ball.type) || ball.inLauncher) continue
    const pos = ball.body.translation()
    const dx = pos.x - center.x,
      dy = pos.y - center.y
    if (Math.abs(dx) > 2.5 || Math.abs(dy) > 2.5) continue
    if (fn(ball, dx * n.c + dy * n.s, dy * n.c - dx * n.s, size(ball.type)[0] / 2)) break
  }
}
function fire(n, ball, along, normal) {
  const vx = along * n.c - normal * n.s,
    vy = normal * n.c + along * n.s
  ball.body.setLinvel(xy(vx, vy), true)
  ball.body.setAngvel({ x: 0, y: 0, z: -along / size(ball.type)[0] }, true)
}
function flipper(n, sim, dt) {
  if (sim.time - n.pulse < 0.42) return
  visitBalls(n, sim, (ball, x, y, r) => {
    const v = ball.body.linvel(),
      speed = v.y * n.c - v.x * n.s
    if (Math.abs(x) > 1.24 || speed > 0.12 || y < r + 0.17 || y > r + 0.29 - speed * dt) return
    fire(n, ball, 7.8, 8.8)
    pulse(n, sim, 'switch')
    return true
  })
}
function plunger(n, sim, dt) {
  const p = n.body.translation()
  if (n.loaded) {
    const ball = n.loaded
    const elapsed = sim.time - n.cocked
    const d = 0.9 + size(ball.type)[0] / 2 - 0.44 * Math.min(1, elapsed / 0.25)
    ball.body.setTranslation(xy(p.x - n.s * d, p.y + n.c * d), true)
    ball.body.setLinvel(xy(0, 0), true)
    if (elapsed >= 0.25) {
      ball.inLauncher = false
      n.loaded = null
      fire(n, ball, 0, 15.6)
      pulse(n, sim, 'boing')
    }
    return
  }
  if (sim.time - n.pulse < 0.4) return
  visitBalls(n, sim, (ball, x, y, r) => {
    const v = ball.body.linvel(),
      speed = v.y * n.c - v.x * n.s
    if (Math.abs(x) > 0.58 || speed > 0.12 || y < r + 0.7 || y > r + 0.94 - speed * dt) return
    n.loaded = ball
    ball.inLauncher = true
    n.cocked = sim.time
    sim.sound('click')
    return true
  })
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
    ball.body.setTranslation(xy(p.x + d * exit.c, p.y + d * exit.s), true)
    fire(exit, ball, 10, 0)
    pulse(n, sim, 'whoosh')
    pulse(exit, sim, 'click')
    return true
  })
}

export const definitions = {
  flipper: {
    part: ['Flipper', 2.5, 0.52, 0.8, 'Swats falling balls up and to the right. Turn it to aim.'],
    step: flipper,
  },
  plunger: {
    part: ['Plunger', 1.2, 1.8, 1, 'Catches a ball on its cap, winds up, then shoots it straight ahead.'],
    colliders: [[1.2, 1.28, 0, -0.26, 0]],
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
