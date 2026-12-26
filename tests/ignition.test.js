import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation, ready } from '../src/physics.js'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import puzzles from '../src/packs/ignition/puzzles.js'

await ready

const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
function machine(t, items, level) {
  const sim = new Simulation(items, level)
  t.after(() => sim.dispose())
  return sim
}
function advance(sim, steps) {
  for (let i = 0; i < steps; i++) sim.step()
}

test('Only the spout within reach of the flint sparks catches fire', (t) => {
  const oil = puzzles[0]
  for (const flipped of [false, true]) {
    const lamp = p('oilLamp', -3.5, 5)
    if (flipped) flipPart(lamp)
    const sim = machine(t, [...oil.fixed, lamp, oil.solution[1]], oil)
    advance(sim, 480)
    assert.equal(sim.nodes.find((n) => n.type === 'oilLamp').active, flipped)
    assert.equal(sim.won, flipped)
  }
})

test('Sparkler showers follow the tilted tip, with an upper limit and finite burn time', (t) => {
  const setup = [p('sparkler', 0, 4, -90), p('candle', 3, 3.25), p('candle', 0, 5.75)]
  const sim = machine(t, setup)
  sim.nodes[0].active = true
  sim.nodes[0].activatedAt = 0
  advance(sim, 100)
  assert.equal(sim.nodes[1].active, true)
  assert.equal(sim.nodes[2].active, false)

  const blocked = machine(t, [...setup, p('wall', 1.75, 4)])
  blocked.nodes[0].active = true
  blocked.nodes[0].activatedAt = 0
  advance(blocked, 200)
  assert.equal(blocked.nodes[1].active, false)
  blocked.nodes.at(-1).body.setEnabled(false)
  advance(blocked, 200)
  assert.equal(blocked.nodes[1].active, false)
})

test('A tap on the side of the detonator case cannot fire a remote bomb', (t) => {
  const sim = machine(t, [p('detonator', 0, 2), p('baseball', -2, 2.25), p('remoteBomb', 6, 2)])
  sim.nodes[1].body.setLinvel({ x: 9, y: 0, z: 0 }, true)
  advance(sim, 200)
  assert.equal(sim.nodes[0].active, false)
  assert.equal(sim.nodes[2].spent, false)
})

test('Receivers share the closest transmitter and honor individual delays', (t) => {
  const sim = machine(t, [
    p('detonator', -5, 5),
    p('detonator', 5, 5),
    p('baseball', -5, 7),
    p('remoteBomb', -7, 1),
    p('remoteBomb', 7, 1),
    { ...p('remoteBomb', -2, 1), delay: 2 },
  ])
  const [left, right, , quick, idle, slow] = sim.nodes
  advance(sim, 165)
  assert.equal(left.active, true)
  assert.equal(right.active, false)
  for (const i of [0, 2]) {
    const lowered = left.body.collider(i).translation().y
    const raised = right.body.collider(i).translation().y
    assert.ok(Math.abs(raised - lowered - left.drop) < 1e-5)
  }
  assert.equal(quick.spent, true)
  assert.equal(idle.active, false)
  assert.equal(slow.active, true)
  assert.equal(slow.spent, false)
  advance(sim, 240)
  assert.equal(slow.spent, true)
  assert.equal(idle.active, false)
})

test('An ordinary spring match can ignite the short fuse without a radio', (t) => {
  const sim = machine(t, [p('remoteBomb', 0, 3), p('match', 1.5, 3), p('baseball', 1.5, 6)])
  advance(sim, 240)
  assert.equal(sim.nodes[0].spent, true)
})

test('Each ignition puzzle needs every part of its demonstration', (t) => {
  for (const puzzle of puzzles)
    for (const missing of puzzle.solution) {
      const sim = machine(t, [...puzzle.fixed, ...puzzle.solution.filter((p) => p !== missing)], puzzle)
      advance(sim, 720)
      assert.equal(sim.won, false, puzzle.title + ' without ' + missing.type)
    }
})
