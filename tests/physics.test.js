import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part, sports, size } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { snapPlacement } from '../src/snap.js'
import { validateBuild } from '../src/saves.js'
import { free, levels } from '../src/levels.js'
await ready

function simulate(t, items, level) {
  const sim = new Simulation(items, level)
  t.after(() => sim.dispose())
  return sim
}

test('Flip twice restores a rotated, resized part and saves keep its handedness', () => {
  const rail = { ...part('belt', -3, 0, 15, 4), length: 6 }
  const copy = { ...rail }
  flipPart(copy)
  assert.deepEqual(copy, { ...rail, angle: -15, flipped: true })
  const [loaded] = validateBuild({ version: 2, build: [copy] }, free).build
  assert.deepEqual(loaded, copy)
  flipPart(loaded)
  assert.deepEqual(loaded, rail)
  assert.throws(() => validateBuild({ build: [{ ...copy, flipped: 'false' }] }, free), /reflection/)
  const legacy = part('belt', 3, 0, 180)
  assert.deepEqual(validateBuild({ version: 1, build: [legacy] }, free).build, [legacy])
})

test('A flipped ramp reverses the contact slope and the rolling trajectory', (t) => {
  const a = part('ramp', 0, 0, 0, 3),
    b = { ...a }
  flipPart(b)
  const [left, right] = [a, b].map((ramp, i) => {
    const x = i ? 0.8 : -0.8
    const snapped = snapPlacement(part('bowling', x, 0, 0, 4.5), [ramp])
    assert.ok(snapped)
    const sim = simulate(t, [ramp, part('bowling', 0, 0, 0, 5)])
    for (let tick = 0; tick < 145; tick++) sim.step()
    const ball = sim.loose[0].body
    return { snapped, pos: ball.translation(), spin: ball.angvel().z }
  })
  assert.ok(left.pos.x > 1 && right.pos.x < -1)
  assert.ok(Math.abs(left.pos.x + right.pos.x) < 0.001)
  assert.ok(Math.abs(left.pos.y - right.pos.y) < 0.001)
  assert.ok(Math.abs(left.spin + right.spin) < 0.001)
  assert.equal(left.snapped.x, -right.snapped.x)
  assert.equal(left.snapped.y, right.snapped.y)
})

test('Each sports ball hits stone at its advertised rebound speed', (t) => {
  for (const [type, [, , , rebound]] of Object.entries(sports)) {
    const sim = simulate(t, [part(type, 0, 0, 0, 6), part('stone')])
    const body = sim.loose[0].body
    let incoming = 0
    for (let i = 0; i < 200 && body.linvel().y <= 0; i++) {
      incoming = -body.linvel().y
      sim.step()
    }
    assert.ok(Math.abs(body.linvel().y / incoming - rebound) < 0.01, type)
  }
})

test('Blast impulses preserve transverse motion and throw lighter balls farther', (t) => {
  const speeds = ['beach', 'bowling'].map((type) => {
    const shot = part(type, 2, 0, 0, 0.55 - size(type)[1] / 2)
    const sim = simulate(t, [part('dynamite'), shot])
    const ball = sim.loose[0].body
    ball.setLinvel({ x: 0, y: -3, z: 0 }, true)
    sim.explode(sim.nodes[0])
    assert.ok(Math.abs(ball.linvel().y + 3) < 0.001)
    return ball.linvel().x
  })
  assert.ok(speeds[0] > speeds[1] && speeds[1] > 0)
})

test('An asymmetric glider stays planar even after repeated impacts', (t) => {
  const sim = simulate(t, levels.find((l) => l.title === 'Paper Power').fixed)
  const body = sim.loose[0].body
  for (let i = 0; i < 1440; i++) {
    sim.step()
    const q = body.rotation()
    assert.ok(Math.abs(body.translation().z) < 1e-6 && Math.hypot(q.x, q.y) < 1e-6)
  }
})

test('Air pushes loads and pinwheels only when the path is clear', (t) => {
  for (const blocked of [true, false]) {
    for (const type of ['beach', 'pinwheel']) {
      const items = [part('fan'), part(type, 4, 0, 0, 1)]
      if (blocked) items.push(part('wall', 2, 0, 0, 0.5))
      const sim = simulate(t, items)
      for (let i = 0; i < 40; i++) sim.step()
      const n = sim.nodes[1]
      const speed = type === 'beach' ? n.body.linvel().x : n.speed
      if (blocked) assert.equal(speed, 0)
      else assert.ok(speed > 1)
    }
  }
})

test('Per-part settings survive import, change the live solver and stay out of puzzle stock', (t) => {
  const original = part('basketball', -2, 0, 0, 5)
  const tuned = { ...original, x: 2, gravity: -1, rebound: 0.9, grip: 0, massFactor: 3 }
  const saved = JSON.parse(JSON.stringify({ version: 2, build: [original, tuned] }))
  const { build } = validateBuild(saved, free)
  assert.deepEqual(build, [original, tuned])
  const sim = simulate(t, build)
  sim.step()
  const [a, b] = sim.loose.map((n) => n.body)
  assert.ok(a.linvel().y < 0 && b.linvel().y > 0)
  assert.ok(Math.abs(b.mass() / a.mass() - 3) < 0.001)
  assert.equal(b.collider(0).friction(), 0)
  assert.ok(Math.abs(b.collider(0).restitution() - 0.9) < 0.001)
  assert.equal(validateBuild({ build: [tuned] }, levels[0]).build[0].gravity, undefined)
  assert.throws(() => validateBuild({ build: [{ ...tuned, massFactor: -1 }] }, free), /massFactor/)
  const preview = validateBuild({ build: [{ ...tuned, rebound: 1.1 }] }, free)
  assert.equal(preview.build[0].rebound, 1)
})

test('A stronger flipper changes the shot with everything else held constant', (t) => {
  const speeds = [0.75, 1.5].map((strength) => {
    const sim = simulate(t, [{ ...part('flipper'), strength }, part('steel', 0, 0, 0, 6)])
    for (let i = 0; i < 170; i++) sim.step()
    return sim.loose[0].body.linvel().y
  })
  assert.ok(speeds[1] > speeds[0] + 1)
})
