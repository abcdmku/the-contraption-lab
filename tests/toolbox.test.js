import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation, ready } from '../src/physics.js'
import { part } from '../src/parts.js'
import { canLink } from '../src/connections.js'
import { flipPart } from '../src/orientation.js'
import puzzles from '../src/packs/toolbox/puzzles.js'

await ready
const at = (type, x, y = 3) => part(type, x, 0, 0, y)
const bench = { ...at('pipe', 3.5), length: 4.8 }

function machine(t, type, pieces = [], mirror = false, plan = {}) {
  const items = [at('battery', -4), at('outlet', -2), at(type, 0), ...structuredClone(pieces)]
  if (mirror)
    for (const p of items) {
      p.x = -p.x
      flipPart(p)
    }
  const sim = new Simulation(items, plan)
  t.after(() => sim.dispose())
  return sim
}
function advance(sim, ticks) {
  for (let i = 0; i < ticks; i++) sim.step()
  return sim.nodes[3]
}

test('All four tools wait for a live connection and respect manual cuts and reattachment', (t) => {
  for (const type of ['drill', 'powerSaw', 'vacuum', 'electromagnet']) {
    assert.deepEqual(canLink(type, 'outlet'), { kind: 'wire', reverse: true })
    const cut = machine(t, type, [], false, { cuts: [[1, 2]] })
    const wired = machine(t, type, [], false, { cuts: [[1, 2]], cables: [[2, 1, 'wire']] })
    advance(cut, 90)
    advance(wired, 30)
    assert.equal(cut.nodes[2].active, false)
    assert.equal(wired.nodes[2].active, false)
    advance(wired, 60)
    assert.equal(wired.nodes[2].active, true)
  }
})

test('The drill hits a light load harder, pierces balloons and follows the bit direction', (t) => {
  for (const flip of [false, true]) {
    const speed = (type) => {
      const sim = machine(t, 'drill', [at(type, 2.05, 3.42), bench], flip)
      return advance(sim, 82).body.linvel().x * (flip ? -1 : 1)
    }
    const heavy = speed('steel')
    assert.ok(speed('baseball') > heavy && heavy > 2)
    const puncture = machine(t, 'drill', [at('balloon', 2.05, 2.75)], flip)
    assert.ok(advance(puncture, 115).spent)
  }
})

test('Saw teeth take time to cut a timber support and leave stone intact', (t) => {
  for (const material of ['timber', 'plank', 'stone']) {
    const sim = machine(t, 'powerSaw', [at(material, 2.55, 3.46)])
    assert.equal(advance(sim, 82).spent, false)
    assert.equal(advance(sim, 68).body.isEnabled(), material === 'stone')
  }
})

test('A return stroke keeps the cut in wood resting flush against the blade', (t) => {
  for (const flipped of [false, true]) {
    const flush = machine(t, 'powerSaw', [at('crate', 2)], flipped)
    const beyond = machine(t, 'powerSaw', [at('crate', 2.25)], flipped)
    assert.equal(advance(flush, 180).spent, true)
    assert.equal(advance(beyond, 180).spent, false)
  }
})

test('A barrier shields a ball from suction but lets a magnetic field through', (t) => {
  function speed(type, load, blocked) {
    const pieces = [at(load, 4, 3.42), bench]
    if (blocked) pieces.push(at('wall', 2.5))
    return advance(machine(t, type, pieces), 82).body.linvel().x
  }
  assert.ok(speed('vacuum', 'baseball', false) < -5)
  assert.ok(Math.abs(speed('vacuum', 'baseball', true)) < 0.001)
  assert.ok(Math.abs(speed('electromagnet', 'baseball', true)) < 0.001)
  assert.ok(speed('electromagnet', 'steel', true) < -3)
})

test('A powered coil holds a steel ball until the field switches off', (t) => {
  const level = puzzles.find((l) => l.target === 'steel')
  const sim = new Simulation([...level.fixed, ...level.solution], level)
  t.after(() => sim.dispose())
  const magnet = sim.nodes.find((n) => n.type === 'electromagnet')
  const ball = sim.loose[0].body
  advance(sim, 210)
  assert.ok(magnet.on && ball.translation().x > 0.9 && ball.translation().y > 8)
  advance(sim, 168)
  assert.ok(!magnet.on && ball.translation().y < 6)
})
