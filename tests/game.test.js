import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation, dt } from '../src/physics.js'
import { part, parts, dynamic, size, spheres } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { definitions } from '../src/packs/registry.js'
import { levels } from '../src/levels.js'
await ready

function testRun(level, answer) {
  const sim = new Simulation([...level.fixed, ...answer], level)
  try {
    for (let t = 0; t < 12 / dt && !sim.won; t++) sim.step()
    for (const n of sim.nodes) {
      const p = n.body.translation()
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y))
      assert.ok(Math.abs(p.z) < 1e-5, n.type + ' left the motion plane')
    }
    return sim.won
  } finally {
    sim.dispose()
  }
}
function reflected(p) {
  const copy = { ...p, x: -p.x }
  if (!spheres.includes(copy.type)) flipPart(copy)
  return copy
}

for (const level of levels) {
  test(level.title, () => {
    const remaining = { ...level.stock }
    for (const p of level.solution) {
      assert.ok(--remaining[p.type] >= 0, 'Unavailable part ' + p.type)
      assert.equal((p.angle % 15) + 0, 0)
      assert.ok(Number.isInteger(p.y * 4) && Number.isInteger(p.x * 4))
    }
    assert.equal(testRun(level, []), false, 'Puzzle started solved')
    assert.equal(testRun(level, level.solution), true, 'Solution failed')
    assert.equal(testRun(level, [...level.solution].reverse()), true, 'Solution depends on insertion order')
  })
  test(level.title + ' also works reflected left to right', () => {
    const mirrored = {
      ...level,
      fixed: level.fixed.map(reflected),
      zones: level.zones?.map((z) => ({ ...z, x: -z.x - z.w })),
    }
    assert.ok(testRun(mirrored, level.solution.map(reflected)))
  })
}
test('All parts instantiate, simulate and release their physics world', () => {
  for (const type of Object.keys(parts)) {
    const sim = new Simulation([part(type, 0, 0, 0, 6)])
    try {
      for (let i = 0; i < 125; i++) sim.step()
      const p = sim.nodes[0].body.translation()
      assert.ok(Number.isFinite(p.y))
      assert.equal(p.z, 0)
      if (
        dynamic.includes(type) &&
        type !== 'seesaw' &&
        type !== 'blimp' &&
        definitions[type]?.gravity !== 0
      )
        assert.notEqual(p.y, 6 + size(type)[1] / 2)
    } finally {
      sim.dispose()
    }
  }
})
test('Opening the gate requires impact', () => {
  const sim = new Simulation([part('button'), part('gate', 2), part('baseball', 0, 0, 0, 5)])
  try {
    assert.equal(sim.open, false)
    for (let i = 0; i < 200; i++) sim.step()
    assert.ok(sim.open)
    assert.ok(sim.nodes[1].body.translation().y < 0)
  } finally {
    sim.dispose()
  }
})
