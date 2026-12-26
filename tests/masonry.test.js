import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation, ready } from '../src/physics.js'
import { part, size, adjustable } from '../src/parts.js'
import { definitions } from '../src/packs/masonry/rules.js'
import puzzles from '../src/packs/masonry/puzzles.js'
import { snapPlacement } from '../src/snap.js'
import { validateBuild } from '../src/saves.js'
import { free } from '../src/levels.js'

await ready

function machine(t, items, level) {
  const sim = new Simulation(items, level)
  t.after(() => sim.dispose())
  return sim
}
function slide(t, type, load = 'block') {
  const stage = { ...part(type), length: 14 }
  const sim = machine(t, [stage, part(load, 0, 0, 0, size(type)[1])])
  const body = sim.loose[0].body
  body.setLinvel({ x: 5, y: 0, z: 0 }, true)
  for (let i = 0; i < 50; i++) sim.step()
  return body
}

test('All masonry variants resize, support snapped loads and survive a saved build', () => {
  for (const type of Object.keys(definitions)) {
    assert.ok(adjustable.includes(type))
    const track = { ...part(type), length: 9 }
    const h = size(type)[1]
    const snapped = snapPlacement(part('steel', 3, 0, 0, h + 0.05), [track])
    assert.ok(Math.abs(snapped.y - h) < 1e-6, type)
    assert.deepEqual(validateBuild({ build: [track] }, free).build, [track])
  }
})

test('A sliding brick skates over ice, slows on timber and stops on rubber', (t) => {
  const ice = slide(t, 'ice'),
    wood = slide(t, 'timber'),
    rubber = slide(t, 'rubber')
  assert.ok(ice.linvel().x > 4.7)
  assert.ok(wood.linvel().x < 3 && wood.linvel().x > 2)
  assert.ok(Math.abs(rubber.linvel().x) < 0.02)
  assert.ok(ice.translation().x > wood.translation().x && wood.translation().x > rubber.translation().x)
})

test('Grippy tread spins a sliding ball into rolling contact', (t) => {
  const ball = slide(t, 'rubber', 'steel')
  assert.ok(ball.angvel().z < -6)
  assert.ok(Math.abs(ball.linvel().x + 0.48 * ball.angvel().z) < 0.04)
  assert.ok(Math.abs(slide(t, 'ice', 'steel').angvel().z) < 1)
})

test('Glass responds to energy normal to the pane, not sideways speed', (t) => {
  function strike(type, vx, vy) {
    const sim = machine(t, [{ ...part('glass'), length: 12 }, part(type, 0, 0, 0, 0.29)])
    const [glass, load] = sim.nodes
    load.body.setLinvel({ x: vx, y: vy, z: 0 }, true)
    sim.step()
    return { glass, load }
  }
  assert.equal(strike('steel', 10, -1).glass.active, false)
  assert.equal(strike('beach', 0, -7).glass.active, false)
  const { glass, load } = strike('steel', 3, -7)
  assert.ok(glass.active && !glass.body.collider(0).isEnabled())
  const v = load.body.linvel()
  assert.ok(v.y < -6 && v.y > -7)
  assert.ok(Math.abs(v.x - 3) < 0.02)
})

test('Glass panels can shatter from either side after rotation and extension', (t) => {
  for (const sign of [-1, 1]) {
    const sim = machine(t, [
      { ...part('glass', 0, 0, 90, 6), length: 10 },
      part('steel', -sign * 0.64, 0, 0, 9),
    ])
    sim.loose[0].body.setLinvel({ x: 10 * sign, y: 0, z: 0 }, true)
    sim.step()
    assert.ok(sim.nodes[0].active)
    assert.ok(sim.loose[0].body.linvel().x * sign > 9)
  }
})

for (const puzzle of puzzles) {
  test(puzzle.title + ' needs both placements in its intended solution', (t) => {
    for (const single of puzzle.solution) {
      const sim = machine(t, [...puzzle.fixed, single], puzzle)
      for (let tick = 0; tick < 1440 && !sim.won; tick++) sim.step()
      assert.equal(sim.won, false, single.type)
    }
  })
}
