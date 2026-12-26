import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part, size } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'

await ready

function at(type, x, y, angle = 0, flip = false) {
  const item = part(type, x, 0, angle, y)
  if (flip) flipPart(item)
  return item
}

function run(t, items, steps, setup) {
  const sim = new Simulation(items)
  t.after(() => sim.dispose())
  setup?.(sim.nodes)
  for (let i = 0; i < steps; i++) sim.step()
  return sim.nodes
}

test('A flipped truck drives left on its wheels, and has no traction in flight', (t) => {
  for (const sign of [-1, 1]) {
    const truck = at('truck', 0, 0.44, 0, sign < 0)
    const [moving] = run(t, [truck, { ...at('girder', 0, 0), length: 12 }], 120)
    assert.ok(moving.body.translation().x * sign > 2)
    assert.ok(Math.abs(moving.body.linvel().x * sign - 4.2) < 0.1)
    assert.ok(moving.turns > 0)
    const [falling] = run(t, [truck], 120)
    assert.ok(Math.abs(falling.body.linvel().x) < 1e-5)
    assert.equal(falling.turns, 0)
  }
})

test('Driving off a loose brick transfers equal opposite momentum to it', (t) => {
  const [truck, brick] = run(
    t,
    [at('truck', 0, 1.08), at('block', 0, 0.44), at('girder', 0, 0)],
    12,
    ([, block, road]) => {
      block.body.collider(0).setFriction(0)
      road.body.collider(0).setFriction(0)
    },
  )
  const momentum = (n) => n.body.mass() * n.body.linvel().x
  assert.ok(momentum(truck) > 1)
  assert.ok(Math.abs(momentum(truck) + momentum(brick)) < 0.001)
})

test('A mirrored drawbridge swings about its hinge even when tilted', (t) => {
  for (const sign of [-1, 1]) {
    const [span] = run(t, [at('drawbridge', 0, 2, 30, sign < 0), at('signal', 8, 3), at('ball', 8, 5)], 160)
    const q = span.body.rotation(),
      p = span.body.translation()
    assert.ok(span.active)
    assert.ok(Math.abs(p.x + 1.8 * (2 * q.z * q.w) - 1.8 * span.s) < 1e-5)
    assert.ok(Math.abs(p.y - 1.8 * (1 - 2 * q.z ** 2) - (4 - 1.8 * span.c)) < 1e-5)
    assert.ok(p.x * sign > 2)
  }
})

test('The sorter carries speed through the bend and swaps both outlets on flip', (t) => {
  function eject(type, flipped, speed) {
    const ball = at(type, 0, 5.8 - size(type)[1] / 2)
    const [, cargo] = run(t, [at('sizer', 0, 5, 30, flipped), ball], 1, ([, n]) => {
      n.body.setLinvel({ x: 0, y: -speed, z: 0 }, true)
    })
    return cargo.body
  }
  for (const type of ['golf', 'bowling']) {
    const a = eject(type, false, 8),
      b = eject(type, true, 8)
    assert.ok(a.linvel().x * (type === 'golf' ? -1 : 1) > 4)
    assert.ok(Math.abs(a.linvel().x + b.linvel().x) < 1e-5)
    assert.ok(Math.abs(a.linvel().y - b.linvel().y) < 1e-5)
    assert.ok(Math.abs(a.translation().x + b.translation().x) < 1e-5)
    assert.ok(Math.abs(eject(type, false, 1).linvel().x) < Math.abs(a.linvel().x))
  }
})

test('The steam ram pushes at its mirrored face while the housing remains solid', (t) => {
  for (const sign of [-1, 1]) {
    const [ram, ball, , resting] = run(
      t,
      [
        at('ramPress', 0, 5, 0, sign < 0),
        at('ball', sign * 1.5, 5),
        { ...at('girder', 0, 4.56), length: 12 },
        at('golf', 0, 6.19),
      ],
      120,
    )
    assert.ok(ram.body.collider(0).translation().x * sign > 2.7)
    assert.ok(ball.body.linvel().x * sign > 5)
    assert.ok(Math.abs(resting.body.translation().y - 6.445) < 0.01)
  }
})

test('The scale waits for upper plate contact from a heavy load', (t) => {
  const scale = at('weighbridge', 0, 0)
  const load = at('steel', 0, 0.715)
  assert.equal(run(t, [scale, load], 1)[0].active, false)
  assert.equal(run(t, [load, scale], 30)[1].active, true)
  assert.equal(run(t, [scale, at('beach', 0, 1)], 120)[0].active, false)
  assert.equal(run(t, [scale, at('steel', 1.78, 0)], 120)[0].active, false)
})

test('The scale counts weight transmitted through a stack', (t) => {
  const base = [at('weighbridge', 0, 0), at('block', 0, 0.68)]
  assert.equal(run(t, base, 60)[0].active, false)
  assert.equal(run(t, [...base, at('block', 0, 1.32)], 60)[0].active, true)
})
