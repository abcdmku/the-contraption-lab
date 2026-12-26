import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation, ready } from '../src/physics.js'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import puzzles from '../src/packs/pets/puzzles.js'

await ready
const at = (type, x, y) => part(type, x, 0, 0, y)
function run(t, parts, frames, level) {
  const sim = new Simulation(parts, level)
  t.after(() => sim.dispose())
  for (let i = 0; i < frames; i++) sim.step()
  return sim
}

test('Glass needs a hard, direct impact and only releases one fish', (t) => {
  for (const [type, x, broken] of [
    ['beach', 0, false],
    ['steel', 1.52, false],
    ['steel', 0, true],
  ]) {
    const sim = run(t, [at('fishbowl', 0, 2), at(type, x, 6)], 180)
    assert.equal(sim.nodes[0].active, broken)
    assert.equal(sim.nodes[0].body.collider(0).isEnabled(), !broken)
    assert.equal(sim.loose.filter((n) => n.type === 'baitFish').length, Number(broken))
  }
})

test('Mirroring a bowl reflects the trajectory of the released fish', (t) => {
  const releases = [1, -1].map((sign) => {
    const bowl = at('fishbowl', 0, 2)
    if (sign < 0) flipPart(bowl)
    const fish = run(t, [bowl, at('steel', 0, 6)], 128).loose[1]
    assert.equal(fish.heading, sign)
    assert.ok(fish.body.linvel().x * sign > 2)
    return fish.body.translation()
  })
  assert.ok(Math.abs(releases[0].x + releases[1].x) < 0.001)
  assert.ok(Math.abs(releases[0].y - releases[1].y) < 0.001)
})

test('A cat runs after nearby fish only while its paws can push on a surface', (t) => {
  const cat = at('curiousCat', -4, 2.35)
  const snack = at('baitFish', 1.75, 2.35)
  const floor = { ...at('plank', 0, 2), length: 19 }
  const coast = run(t, [cat, snack], 60).nodes[0]
  assert.equal(coast.body.linvel().x, 0)
  const still = run(t, [floor, cat, at('baitFish', 8, 2.35)], 60).nodes[1]
  assert.ok(Math.abs(still.body.linvel().x) < 0.01)
  const fed = run(t, [cat, snack, floor], 260).nodes
  assert.ok(fed[0].active && fed[1].spent)
  assert.ok(!fed[1].body.isEnabled())
})

test('The cage admits a cat or mouse from its open side and closes a physical grille', (t) => {
  for (const type of ['curiousCat', 'clockMouse']) {
    for (const backwards of [false, true]) {
      const cage = at('animalCage', 1, 2.22)
      if (backwards) flipPart(cage)
      const items = [{ ...at('plank', 0, 2), length: 16 }, at(type, -4, 2.35), cage]
      if (type === 'curiousCat') items.push(at('baitFish', 1.75, 2.5))
      const [, pet, trap] = run(t, items, 480).nodes
      assert.equal(trap.active, !backwards)
      if (backwards) {
        assert.ok(pet.body.translation().x < 0)
      } else {
        assert.equal(trap.closed, 1)
        assert.ok(trap.body.collider(3).halfExtents().y > 0.79)
        assert.ok(Math.abs(pet.body.translation().x - 1) < 0.8)
      }
    }
  }
})

test('Animal Antics solutions require every supplied placement', (t) => {
  for (const level of puzzles)
    for (const piece of level.solution) {
      const items = [...level.fixed, ...level.solution.filter((p) => p !== piece)]
      assert.equal(run(t, items, 1440, level).won, false, level.title + ' without ' + piece.type)
    }
})
