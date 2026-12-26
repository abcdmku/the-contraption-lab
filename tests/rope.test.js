import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation, dt } from '../src/physics.js'
import { part as p } from '../src/parts.js'
import { seesawAnchor } from '../src/rope.js'

await ready

function setup(t, items, links) {
  const sim = new Simulation(items, { links })
  t.after(() => sim.dispose())
  return sim
}

test('A seesaw uses the nearest bolt in setup and keeps it as the board turns', (t) => {
  const board = p('seesaw', 0, 0, 0, 8)
  const guide = p('pulley', 0, 0, 0, 13)
  const weight = p('weight', 6, 0, 0, 3)
  const sim = setup(t, [board, guide, weight], [[0, 1, 2]])
  const tie = seesawAnchor(board, guide)
  assert.ok(Math.abs(tie.x + 2.12) < 1e-6, 'A centred guide selects the left bolt')
  assert.ok(seesawAnchor({ ...board, angle: 45 }, guide).x > 0)
  const path = sim.rig.lines()[0]
  assert.equal(path.length, 17)
  assert.ok(Math.hypot(path[0].x - tie.x, path[0].y - tie.y) < 1e-6)
  sim.nodes[0].body.setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }, true)
  const rotated = sim.rig.lines()[0][0]
  assert.ok(Math.abs(rotated.x) < 1e-6 && Math.abs(rotated.y - (tie.y - 2.12)) < 1e-6)
})

test('A hanging weight pulls down the attached seesaw end in either rope direction', (t) => {
  for (const side of [-1, 1]) {
    const parts = [p('seesaw', 0, 0, 0, 9), p('weight', side * 2.12, 0, 0, 2)]
    const sim = setup(t, parts, [side === 1 ? [0, 1] : [1, 0]])
    const board = sim.nodes[0].body
    const pivot = board.translation()
    for (let i = 0; i < 40; i++) sim.step()
    assert.ok(board.rotation().z * side < -0.1)
    assert.ok(Math.abs(board.translation().y - pivot.y) < 1e-5)
    const rope = sim.rig.lines()[0]
    const bolt = rope.at(side === 1 ? 0 : -1)
    assert.ok(bolt.y < pivot.y - 0.4)
    assert.ok(Math.abs(Math.hypot(bolt.x, bolt.y - pivot.y) - 2.12) < 1e-5)
  }
})

test('A rising bolt lifts a weight at its own speed and a falling bolt cannot push it', (t) => {
  const sim = setup(t, [p('seesaw', 0, 0, 0, 9), p('weight', 2.12, 0, 0, 2)], [[0, 1]])
  const [board, weight] = sim.nodes.map((node) => node.body)
  board.setAngvel({ x: 0, y: 0, z: -1 }, true)
  sim.rig.step(dt)
  assert.equal(weight.linvel().y, 0)
  board.setAngvel({ x: 0, y: 0, z: 1 }, true)
  sim.rig.step(dt)
  assert.ok(weight.linvel().y > 0)
  assert.ok(Math.abs(weight.linvel().y - 2.12 * board.angvel().z) < 1e-5)
})

test('A spent endpoint or guide drops its rope and releases its load independently', (t) => {
  const items = [
    p('bomb', -4, 0, 0, 12),
    p('weight', -4, 0, 0, 3),
    p('pulley', 4, 0, 0, 12),
    p('weight', 4, 0, 0, 3),
    p('pulley', -8, 0, 0, 12),
  ]
  for (const link of [
    [0, 1],
    [1, 0],
    [4, 0, 1],
  ]) {
    const sim = setup(t, items, [link, [2, 3]])
    for (let i = 0; i < 20; i++) sim.step()
    assert.equal(sim.rig.lines().length, 2)
    const before = sim.nodes[1].body.translation().y
    sim.explode(sim.nodes[0])
    const lines = sim.rig.lines()
    assert.equal(lines.length, 1)
    assert.equal(lines[0][0].x, 4)
    for (let i = 0; i < 60; i++) sim.step()
    assert.ok(sim.nodes[1].body.translation().y < before - 1)
    assert.ok(Math.abs(sim.nodes[3].body.translation().y - before) < 0.01)
  }
})
