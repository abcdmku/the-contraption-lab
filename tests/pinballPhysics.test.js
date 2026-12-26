import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part, rad } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { Simulation, ready } from '../src/physics.js'
await ready

function measure(items, probe) {
  const sim = new Simulation(items)
  try {
    return probe(sim, ...sim.nodes)
  } finally {
    sim.dispose()
  }
}
function close(a, b) {
  assert.ok(Math.abs(a - b) < 0.001, a + ' differs from ' + b)
}
function motion(ball) {
  const { x, y } = ball.body.translation()
  const { x: vx, y: vy } = ball.body.linvel()
  return { x, y, vx, vy, spin: ball.body.angvel().z }
}
function mirrored(a, b) {
  close(a.x, -b.x)
  close(a.y, b.y)
  close(a.vx, -b.vx)
  close(a.vy, b.vy)
  close(a.spin, -b.spin)
}

function swat({ x = 0, y = 8, angle = 0, flip = false, spin = 0, density = 6 } = {}) {
  const paddle = part('flipper', 0, 0, angle)
  if (flip) flipPart(paddle)
  return measure([paddle, part('steel', x, 0, 0, y)], (sim, arm, ball) => {
    ball.body.collider(0).setDensity(density)
    ball.body.recomputeMassPropertiesFromColliders()
    ball.body.setAngvel({ x: 0, y: 0, z: spin }, true)
    const hinge = flip ? -0.99 : 0.99
    for (let i = 0; i < 300; i++) {
      sim.step()
      if (!arm.active) continue
      // The visible bearing stays put throughout the kinematic stroke.
      const q = arm.body.rotation()
      const a = 2 * Math.atan2(q.z, q.w)
      const p = arm.body.translation()
      close(p.x + hinge * Math.cos(a), hinge * Math.cos(rad(paddle.angle)))
      close(p.y + hinge * Math.sin(a), 0.26 + hinge * Math.sin(rad(paddle.angle)))
      // Winding up should never catapult a ball from a distance.
      if (sim.time === arm.pulse) assert.ok(ball.body.linvel().y < 0)
      if (sim.time - arm.pulse >= 0.3) return motion(ball)
    }
    assert.fail('No flipper stroke')
  })
}

test('Flipping a paddle reflects the whole trajectory, including spin and a tilted hinge', () => {
  const a = swat()
  assert.ok(a.vx > 4 && a.vy > 2 && a.spin < 0)
  mirrored(a, swat({ flip: true }))
  mirrored(swat({ x: -0.3, angle: -15 }), swat({ x: 0.3, angle: -15, flip: true }))
})

test('Flipper impulse depends on lever arm, drop speed, incoming spin and load', () => {
  assert.ok(swat({ x: -0.5 }).vy > swat({ x: 0.5 }).vy + 2)
  assert.ok(swat({ y: 10 }).vx > swat({ y: 2 }).vx + 2)
  assert.ok(swat({ spin: -10 }).vx > swat({ spin: 10 }).vx + 0.1)
  assert.ok(swat({ density: 1 }).vy > swat({ density: 12 }).vy + 0.1)
})

function launch(type, flip = false) {
  const device = part('plunger', 0, 0, -30)
  if (flip) flipPart(device)
  return measure([device, part(type, flip ? -0.75 : 0.75, 0, 0, 3.5)], (sim, launcher, ball) => {
    const cap = launcher.body.collider(1)
    const rest = cap.translation()
    let travel = 0
    for (let i = 0; i < 200; i++) {
      sim.step()
      const p = cap.translation()
      travel = Math.max(travel, Math.hypot(p.x - rest.x, p.y - rest.y))
      if (!launcher.active) continue
      close(travel, 0.44)
      close(p.x, rest.x)
      close(p.y, rest.y)
      return motion(ball)
    }
    assert.fail('Plunger failed to fire')
  })
}

test('The plunger collider compresses, releases along its axis and lifts lighter loads higher', () => {
  const marble = launch('marble')
  assert.ok(marble.vx > 5 && marble.vy > launch('steel').vy + 2)
  mirrored(marble, launch('marble', true))
})

function shoot(type, speed, flip = false) {
  const exit = part('ballReturn', 0, 0, 30, 4)
  if (flip) flipPart(exit)
  const entrance = part('ballReturn', -6, 0, 0, 4)
  return measure([entrance, exit, part(type, -6, 0, 0, 4.5)], (sim, inlet, outlet, ball) => {
    ball.body.setLinvel({ x: 0, y: -speed, z: 0 }, true)
    sim.step()
    assert.ok(inlet.active && outlet.active)
    return motion(ball)
  })
}

test('Return rollers aim along the mirrored exit and retain part of incoming kinetic energy', () => {
  const a = shoot('steel', 6)
  assert.ok(a.x > 1 && a.vx > 0 && a.vy > 0 && a.spin < 0)
  mirrored(a, shoot('steel', 6, true))
  assert.ok(shoot('steel', 14).vx > a.vx + 1)
  assert.ok(shoot('marble', 6).vx > a.vx + 1)
})
