import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part, size } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'

await ready
const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
function mirror(p) {
  const copy = { ...p, x: -p.x }
  flipPart(copy)
  return copy
}
function machine(t, items, plan) {
  const sim = new Simulation(items, plan)
  t.after(() => sim.dispose())
  return sim
}
function advance(sim, steps) {
  for (let i = 0; i < steps; i++) sim.step()
}
function close(a, b) {
  assert.ok(Math.abs(a - b) < 0.001, `${a} does not match ${b}`)
}

test('Mirroring a launcher reverses horizontal travel and preserves height and vertical speed', (t) => {
  for (const items of [
    [at('cannon', 0, 4, 30)],
    [at('ballbox', 0, 4, 45)],
    [at('blimp', 0, 4, 15)],
    [at('fan', 0, 0), at('beach', 2.5, 1)],
    [at('spring', 0, 0, -15), at('baseball', 0, 1)],
    [at('belt', 0, 0), at('baseball', 0, 0.48)],
  ]) {
    const [a, b] = [items, items.map(mirror)].map((build) => {
      const sim = machine(t, build)
      advance(sim, 44)
      return sim.loose[0].body
    })
    assert.ok(a.linvel().x > 0.5, items[0].type)
    close(a.translation().x, -b.translation().x)
    close(a.translation().y, b.translation().y)
    close(a.linvel().x, -b.linvel().x)
    close(a.linvel().y, b.linvel().y)
  }
})

test('A horn senses the bulb end and blows from its mouth regardless of assembly order', (t) => {
  function run(sign, reverse, strikerSide) {
    const horn = at('horn', 0, 2)
    if (sign < 0) flipPart(horn)
    const pieces = [horn, at('beach', 2.5 * sign, 2), at('steel', strikerSide * sign, 2.85)]
    const sim = machine(t, reverse ? pieces.reverse() : pieces)
    advance(sim, 22)
    return sim.loose.find((n) => n.type === 'beach').body.linvel().x
  }
  const speed = run(1, false, -0.5)
  assert.ok(speed > 1)
  close(run(-1, false, -0.5), -speed)
  close(run(1, true, -0.5), speed)
  close(run(1, false, 0.5), 0)
})

test('A flipped horseshoe moves the strong side of its field to the other end', (t) => {
  const magnet = at('magnet', 0, 0)
  function attraction(device, type) {
    const sim = machine(t, [device, at(type, 2.5, 0.17)])
    sim.step()
    return -sim.loose[0].body.linvel().x
  }
  const front = attraction(magnet, 'steel')
  const back = attraction(mirror(magnet), 'steel')
  assert.ok(back > 0 && front > 1.3 * back)
  close(attraction(magnet, 'baseball'), 0)
})

test('A bumper reflects the normal velocity without erasing tangent speed or spin', (t) => {
  const sim = machine(t, [part('bumper'), at('ball', 0.25, 1.01)])
  const b = sim.loose[0].body
  b.setLinvel({ x: 3, y: -4, z: 0 }, true)
  b.setAngvel({ x: 0, y: 0, z: -2 }, true)
  sim.step()
  assert.ok(b.linvel().y > 6)
  close(b.linvel().x, 3)
  assert.ok(b.angvel().z < -1.99)
})

test('Stored energy, load and incoming speed affect pad launches', (t) => {
  function launch(pad, type, speed) {
    const sim = machine(t, [part(pad), at(type, 0, size(pad)[1] + 0.01)])
    const b = sim.loose[0].body
    b.setLinvel({ x: 0, y: -speed, z: 0 }, true)
    sim.step()
    return b.linvel().y
  }
  for (const pad of ['spring', 'trampoline', 'bumper']) {
    const light = launch(pad, 'baseball', 2)
    const heavy = launch(pad, 'bowling', 2)
    assert.ok(light > heavy && heavy > 0, pad)
    assert.ok(launch(pad, 'baseball', 12) > light + 0.1, pad)
  }
})

test('A spring tips an overhanging load but lifts a centered flat load evenly', (t) => {
  function spin(x) {
    const sim = machine(t, [part('spring'), at('weight', x, 0.75)])
    sim.step()
    return sim.loose[0].body.angvel().z
  }
  close(spin(0), 0)
  assert.ok(spin(1.1) < -1)
  assert.ok(spin(-1.1) > 1)
})

test('Slatted conveyors accelerate under load and transmit reversed motor drive', (t) => {
  function pickup(type) {
    const sim = machine(t, [part('belt'), at(type, 0, 0.48)])
    sim.step()
    return sim.loose[0].body.linvel().x
  }
  const light = pickup('baseball')
  const heavy = pickup('weight')
  assert.ok(light < 4.75 && light > heavy && heavy > 0)
  const sim = machine(
    t,
    [
      part('switch', -10),
      part('outlet', -8),
      mirror(part('motor', 6)),
      part('belt'),
      at('ball', 0, 0.48),
      at('baseball', -10, 1.1),
    ],
    { cables: [[2, 3, 'belt']] },
  )
  advance(sim, 45)
  close(sim.loose[0].body.linvel().x, 0)
  advance(sim, 70)
  assert.ok(sim.loose[0].body.linvel().x < -3)
})

test('Only the touching corner of a tilted domino trips a button', (t) => {
  for (const angle of [45, -45]) {
    const sim = machine(t, [at('button', 0, 2), at('domino', 1.2, 1.925, angle)])
    sim.step()
    assert.equal(sim.open, angle < 0)
  }
})

test('Gates and jacks slide on their local axis and a reflected rotor turns backwards', (t) => {
  const parts = [at('gate', 0, 3, 90), at('jack', 0, 6, 90), at('rotor', 0, 9)]
  for (const sign of [1, -1]) {
    const sim = machine(t, sign > 0 ? parts : parts.map(mirror))
    sim.open = true
    advance(sim, 48)
    const [gate, jack, rotor] = sim.nodes
    close(gate.body.translation().x, 3 * sign)
    close(gate.body.translation().y, 3 + size('gate')[1] / 2)
    close(jack.body.translation().x, -0.6 * sign)
    close(rotor.body.angvel().z, 3.7 * sign)
  }
})
