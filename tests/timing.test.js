import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { Simulation, ready } from '../src/physics.js'
import puzzles from '../src/packs/timing/puzzles.js'

await ready
function run(t, items, level, sound) {
  const sim = new Simulation(items, level, sound)
  t.after(() => sim.dispose())
  return sim
}
function advance(sim, steps) {
  for (let i = 0; i < steps; i++) sim.step()
}

test('The egg timer sounds once and the gate waits for the countdown', (t) => {
  let rings = 0
  const sim = run(t, [{ ...part('eggTimer'), delay: 0.75 }, part('gate', 4)], {}, (cue) => {
    if (cue === 'bell') rings++
  })
  const gate = sim.nodes[1].body
  advance(sim, 89)
  assert.equal(sim.open, false)
  assert.equal(rings, 0)
  assert.ok(gate.translation().y > 1)
  advance(sim, 90)
  assert.equal(sim.open, true)
  assert.equal(rings, 1)
  assert.ok(gate.translation().y < 0)
})

test('A hopper supports a real load, even after it sleeps, then opens both shutters', (t) => {
  const sim = run(t, [{ ...part('hopper', 0, 0, 0, 5), delay: 4 }, part('bowling', 0, 0, 0, 7)])
  const [valve, load] = sim.nodes
  advance(sim, 479)
  assert.ok(Math.abs(load.body.translation().y - 5.775) < 0.02)
  assert.equal(valve.active, false)
  advance(sim, 12)
  assert.ok(valve.opening > 0.2 && valve.opening < 0.8)
  advance(sim, 72)
  assert.ok(load.body.translation().y < 4)
  assert.equal(valve.body.collider(0).isEnabled(), false)
  assert.equal(valve.body.collider(1).isEnabled(), false)
})

test('Metronome period and handedness control actual striking velocity', (t) => {
  function swing(side, delay) {
    const device = { ...part('metronome', 0, 0, 0, 2.75), delay }
    if (side === -1) flipPart(device)
    const sim = run(t, [
      device,
      part('steel', side, 0, 0, 4.75),
      { ...part('plank', side * 4.25, 0, 0, 4.5), length: 7 },
    ])
    advance(sim, 36)
    return sim.loose[0].body.linvel().x
  }
  const fast = swing(1, 1.2)
  const slow = swing(1, 2.4)
  assert.ok(fast > slow * 1.5 && slow > 1)
  assert.ok(Math.abs(swing(-1, 1.2) + fast) < 0.001)
})

test('Coffee pours from the mirrored spout in four distinct drops after brewing', (t) => {
  function brew(mirror) {
    const device = { ...part('coffeeMaker', 0, 0, 30, 10), delay: 0.5 }
    if (mirror) flipPart(device)
    const sim = run(t, [device])
    advance(sim, 59)
    assert.equal(sim.loose.length, 0)
    advance(sim, 12)
    assert.equal(sim.loose.length, 1)
    const first = sim.loose[0].body.translation()
    advance(sim, 400)
    assert.equal(sim.loose.length, 4)
    assert.ok(sim.loose.every((n) => n.type === 'coffeeDrop'))
    return first
  }
  const a = brew(false),
    b = brew(true)
  assert.ok(a.x > 0.6 && Math.abs(a.x + b.x) < 0.001)
  assert.equal(a.y, b.y)
})

test('Each reference timing puzzle needs every part in its solution', (t) => {
  for (const l of puzzles)
    for (const item of l.solution) {
      const sim = run(t, [...l.fixed, ...l.solution.filter((p) => p !== item)], l)
      advance(sim, 1440)
      assert.equal(sim.won, false, l.title + ' without ' + item.type)
    }
})
