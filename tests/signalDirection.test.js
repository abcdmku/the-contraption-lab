import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dt, ready, Simulation } from '../src/physics.js'
import { part, size } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { connections } from '../src/circuits.js'

await ready

function centered(type, x, y, angle = 0) {
  return part(type, x, 0, angle, y - size(type)[1] / 2)
}

function mirror(p) {
  const copy = { ...p, x: -p.x }
  flipPart(copy)
  return copy
}

function build(t, parts, seconds = dt) {
  const sim = new Simulation(parts)
  t.after(() => sim.dispose())
  for (let i = 0; i < seconds / dt; i++) sim.step()
  return sim
}

test('a reflected laser splits at the glass and fires the cannon along its new barrel axis', (t) => {
  const parts = [
    centered('laser', -6, 8),
    centered('beamSplitter', 0, 8, 45),
    centered('photocell', 0, 12),
    centered('lightCannon', 5, 8, 30),
  ]
  for (const sign of [1, -1]) {
    // Sample the launch while the ball is still rising, before gravity
    // has had time to take it past the apex.
    const [laser, splitter, cell, cannon, shot] = build(t, sign > 0 ? parts : parts.map(mirror), 0.12).nodes
    assert.ok(splitter.active && cell.active && cannon.active)
    const [beam, reflected, straight] = laser.rays
    assert.equal(beam.x, -5 * sign)
    assert.equal(beam.u, sign)
    assert.ok(Math.abs(reflected.x) < 1e-5 && reflected.v > 0.99)
    assert.equal(straight.u, sign)
    assert.equal(shot.type, 'tennis')
    assert.ok(shot.body.translation().x * sign > 6)
    assert.ok(shot.body.linvel().x * sign > 10 && shot.body.linvel().y > 3)
  }
})

test('flipping only the mirror steers the beam to the other photocell', (t) => {
  const parts = [
    centered('laser', -5, 8),
    centered('mirror', 0, 8, 45),
    centered('photocell', 0, 12),
    centered('photocell', 0, 4),
  ]
  const lit = () =>
    build(t, parts, 1)
      .nodes.slice(2)
      .map((n) => n.active)
  assert.deepEqual(lit(), [true, false])
  flipPart(parts[1])
  assert.deepEqual(lit(), [false, true])
})

test('the flashlight, lens focal point and offset bomb wick follow their visible ends', () => {
  const parts = [centered('flashlight', -2.5, 8), centered('magnifier', 0, 7.76), centered('bomb', 1, 7.51)]
  flipPart(parts[2])
  const edges = [
    { from: 0, to: 1, kind: 'light' },
    { from: 1, to: 2, kind: 'light' },
  ]
  assert.deepEqual(connections(parts), edges)
  assert.deepEqual(connections(parts.map(mirror)), edges)
  flipPart(parts[0])
  assert.deepEqual(connections(parts), edges.slice(1))
  flipPart(parts[1])
  assert.deepEqual(connections(parts), [])
  // A flip moves the fuse across the bomb casing.
  parts[2].x = 1.55
  flipPart(parts[1])
  assert.deepEqual(connections(parts), edges.slice(1))
  flipPart(parts[2])
  assert.deepEqual(connections(parts), [])
})

test('a solar panel charges only in front of the flashlight and in clear view', (t) => {
  const parts = [
    centered('flashlight', 0, 8),
    centered('solar', 3.5, 8),
    centered('solar', -3.5, 8),
    centered('marble', 0, 8.66),
  ]
  const charges = () =>
    build(t, parts, 0.75)
      .nodes.slice(1, 3)
      .map((n) => n.charge)
  assert.deepEqual(charges(), [1, 0])
  flipPart(parts[0])
  assert.deepEqual(charges(), [0, 1])
  parts.push(centered('wall', -1.5, 8))
  assert.deepEqual(charges(), [0, 0])
})

test('a falling ball can temporarily interrupt the beam between the flashlight and lens', (t) => {
  const parts = [
    centered('flashlight', -2.5, 8),
    centered('magnifier', 0, 7.76),
    centered('marble', -2.5, 8.66),
    centered('bowling', -1.3, 8.25),
  ]
  const sim = build(t, parts, 0.25)
  assert.equal(sim.nodes[0].active, true)
  assert.equal(sim.nodes[1].active, false)
  for (let i = 0; i < 0.5 / dt; i++) sim.step()
  assert.equal(sim.nodes[1].active, true)
  parts[3] = centered('wall', -1.3, 8)
  assert.equal(build(t, parts, 1).nodes[1].active, false)
})

test('a flipped motor reverses both gears and their mesh still reverses torque', (t) => {
  const parts = [
    centered('battery', -8, 6),
    centered('outlet', -6, 6),
    centered('motor', -4, 6),
    centered('gear', -1, 6),
    centered('gear', 0.5, 6),
  ]
  const torque = () =>
    build(t, parts, 2)
      .nodes.slice(3)
      .map((n) => n.driveSign)
  assert.deepEqual(torque(), [1, -1])
  flipPart(parts[2])
  assert.deepEqual(torque(), [-1, 1])
})

test('the electric striker sweeps its facing side and transfers less speed to heavy loads', (t) => {
  function speed(type, sign, blocked = false) {
    const striker = centered('striker', 0, 8)
    if (sign < 0) flipPart(striker)
    const parts = [striker, centered(type, 1.75 * sign, 8), centered(type, -1.75 * sign, 8)]
    if (blocked) parts.push(centered('wall', 1.18 * sign, 8))
    const sim = build(t, parts)
    const [ram, front, rear] = sim.nodes
    ram.active = true
    front.body.setLinvel({ x: 0, y: 1, z: 0 }, true)
    sim.step()
    assert.equal(rear.body.linvel().x, 0)
    const v = front.body.linvel()
    assert.ok(Math.abs(v.y - (1 - 9.81 * dt)) < 0.01)
    return v.x
  }
  const fast = speed('golf', 1)
  assert.ok(fast > speed('steel', 1) && fast > 10)
  assert.ok(Math.abs(speed('golf', -1) + fast) < 0.01)
  assert.equal(speed('golf', -1, true), 0)
})

test('the generator needs an approaching contact, including the tip of a tall domino', (t) => {
  function hit(mover, x, y) {
    const sim = build(t, [centered('dynamo', 0, 8), mover], 0)
    sim.nodes[1].body.setLinvel({ x, y, z: 0 }, true)
    sim.step()
    return sim.nodes[0].active
  }
  const side = centered('marble', 1.25, 8)
  assert.equal(hit(side, 3, 0), false)
  assert.equal(hit(side, 0, 3), false)
  assert.equal(hit(side, -3, 0), true)
  assert.equal(hit(centered('domino', 0, 9.64), 0, -3), true)
})

test('an off-center striker impact turns a domino and a centered strike mostly translates it', (t) => {
  function fire(offset) {
    const sim = build(t, [centered('striker', 0, 8), centered('domino', 1.75, 8 + offset)])
    sim.nodes[0].active = true
    sim.step()
    return sim.nodes[1].body
  }
  const center = fire(0)
  const tip = fire(0.7)
  assert.ok(Math.abs(center.angvel().z) < 0.1)
  assert.ok(tip.angvel().z > 5)
  assert.ok(center.linvel().x > tip.linvel().x)
})
