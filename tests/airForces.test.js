import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'

await ready

function at(type, x, y, angle = 0, flip = false) {
  const p = part(type, x, 0, angle, y)
  if (flip) flipPart(p)
  return p
}

function run(t, items, frames, velocity) {
  const sim = new Simulation(items)
  t.after(() => sim.dispose())
  if (velocity) sim.loose[0].body.setLinvel({ ...velocity, z: 0 }, true)
  for (let i = 0; i < frames; i++) sim.step()
  return sim.nodes
}

test('mirroring a tilted glider reverses its launch without reversing lift', (t) => {
  const launch = (flip) => run(t, [at('glider', 0, 3, 30, flip)], 60)[0].body.translation()
  const a = launch(false),
    b = launch(true)
  assert.ok(a.x > 1.5 && a.y > 3.7)
  assert.ok(Math.abs(a.x + b.x) < 0.001 && Math.abs(a.y - b.y) < 0.001)
})

test('a glider stalls when it loses its forward airspeed', (t) => {
  const [coasting] = run(t, [at('glider', 0, 8)], 120)
  const [stalled] = run(t, [at('glider', 0, 8)], 120, { x: -4.6, y: 0 })
  assert.ok(stalled.body.linvel().y < 1.8 * coasting.body.linvel().y)
})

test('the open end of the canopy must face the oncoming air', (t) => {
  const [upright, inverted] = run(t, [at('parachute', -3, 8), at('parachute', 3, 8, 180)], 120)
  assert.ok(upright.body.translation().y > inverted.body.translation().y + 2)
  assert.ok(upright.inflation > 0.9 && inverted.inflation < 0.1)
})

test('only striking the bellows board sends a gust out of the visible nozzle', (t) => {
  for (const f of [-1, 1]) {
    const bellows = at('bellows', 0, 5, 0, f < 0)
    const [pump, , parcel] = run(
      t,
      [bellows, at('bowling', -0.93 * f, 6.75), at('parachute', 3.5 * f, 5.5)],
      90,
    )
    assert.ok(pump.active && parcel.body.linvel().x * f > 8)
    const [miss] = run(t, [bellows, at('baseball', 0.94 * f, 6.9)], 90)
    assert.equal(miss.active, false)
  }
})

test('opposing fans cancel at a pinwheel regardless of insertion order', (t) => {
  const wheel = at('pinwheel', 0, 4),
    left = at('fan', -4, 4),
    right = at('fan', 4, 4, 0, true)
  assert.ok(run(t, [wheel, left], 60)[0].turn < -1)
  assert.ok(run(t, [wheel, right], 60)[0].turn > 1)
  for (const fans of [
    [left, right],
    [right, left],
  ]) {
    const [idle] = run(t, [wheel, ...fans], 60)
    assert.equal(idle.active, false)
    assert.equal(idle.speed, 0)
  }
})

test('wind-up tires drive in the chosen direction only while touching a surface', (t) => {
  for (const f of [-1, 1]) {
    const mouse = at('clockMouse', 0, 2, 0, f < 0)
    const [falling] = run(t, [mouse], 60)
    assert.ok(Math.abs(falling.body.linvel().x) < 0.001)
    const [running] = run(t, [mouse, { ...at('plank', 0, 1), length: 10 }], 120)
    assert.ok(running.body.linvel().x * f > 3)
  }
})

test('the spring cat launches along its cushion normal and preserves sideways momentum', (t) => {
  const [mouse] = run(t, [at('clockMouse', 0, 6.04), at('catapultCat', 0, 5)], 1, { x: 1.4, y: -1 })
  assert.ok(mouse.body.linvel().y > 9)
  assert.ok(Math.abs(mouse.body.linvel().x - 1.4) < 0.01)
  for (const f of [-1, 1]) {
    const [flying, cat] = run(t, [at('clockMouse', 0, 7), at('catapultCat', 0, 3, 15, f < 0)], 110)
    assert.ok(cat.active && flying.body.linvel().x * f < -3)
  }
})

test('mice park at the base of a rotated wheel in its local coordinates', (t) => {
  const [mouse, wheel] = run(t, [at('clockMouse', 0, 6.75), at('mouseWheel', 0, 6, 90)], 2)
  assert.ok(wheel.active && mouse.parked === 'mouseWheel')
  const p = mouse.body.translation()
  assert.ok(Math.abs(p.x - 0.52) < 0.001 && Math.abs(p.y - 7.2) < 0.001)
})
