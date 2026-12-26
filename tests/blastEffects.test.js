import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blastEffects, hasBurst } from '../src/blastEffects.js'
import { blastRadius } from '../src/blastWave.js'
import { part } from '../src/parts.js'
import { Simulation, ready } from '../src/physics.js'

await ready

function scene(t, ...parts) {
  const sim = new Simulation(parts)
  t.after(() => sim.dispose())
  return sim
}

function advance(sim, steps) {
  for (let i = 0; i < steps; i++) sim.step()
}

function snapshot({ mesh }) {
  return mesh.children.map((pool) => {
    assert.ok(pool.count <= pool.instanceMatrix.count)
    return [pool.instanceMatrix, pool.instanceColor].map((a) => {
      const data = a.array.slice(0, pool.count * a.itemSize)
      assert.ok(data.every(Number.isFinite))
      return data
    })
  })
}

test('timed charges bloom at the disabled body, reaching the physical blast radius before the smoke clears', (t) => {
  const fx = blastEffects()
  const front = fx.mesh.getObjectByName('shockwaves')
  const smoke = fx.mesh.getObjectByName('billows')
  for (const type of ['bomb', 'remoteBomb', 'dynamite']) {
    const sim = scene(t, part(type, 3, 0, 15, 5))
    const n = sim.nodes[0]
    assert.ok(hasBurst(type))
    fx.draw(sim)
    assert.ok(fx.mesh.children.every((pool) => !pool.count))
    sim.explode(n)
    advance(sim, 9)
    fx.draw(sim)
    const r = front.instanceMatrix.array[0]
    assert.ok(front.count && r > 0 && r < blastRadius)
    assert.ok(smoke.count > 10)
    assert.equal(front.instanceMatrix.array[12], n.body.translation().x)
    assert.equal(front.instanceMatrix.array[13], n.body.translation().y)
    const frozen = snapshot(fx)
    fx.draw(null)
    assert.ok(fx.mesh.children.every((pool) => !pool.count))
    fx.draw(sim)
    assert.deepEqual(snapshot(fx), frozen)
    advance(sim, 31)
    fx.draw(sim)
    assert.ok(Math.abs(front.instanceMatrix.array[0] - blastRadius) < 0.01)
    advance(sim, 22)
    fx.draw(sim)
    assert.equal(front.count, 0)
    assert.ok(smoke.count)
    advance(sim, 90)
    fx.draw(sim)
    assert.ok(fx.mesh.children.every((pool) => !pool.count))
  }
})

test('the advancing wave stops behind a vertical shield and spreads on the unblocked side', (t) => {
  const wall = { ...part('stone', 2, 0, 90, 5), length: 14 }
  const sim = scene(t, part('bomb', 0, 0, 0, 5), wall)
  const fx = blastEffects()
  sim.explode(sim.nodes[0])
  const front = fx.mesh.getObjectByName('shockwaves')
  advance(sim, 3)
  fx.draw(sim)
  const initial = front.count
  advance(sim, 16)
  fx.draw(sim)
  assert.ok(front.count > initial / 2 && front.count < initial)
  for (let i = 0; i < front.count; i++) {
    // First column is the rotated, scaled radial axis of each sector.
    assert.ok(front.instanceMatrix.array[i * 16] < 2)
  }
})

test('the glass flash originates at the real off-axis impact and respects reflection', (t) => {
  const fx = blastEffects()
  for (const flipped of [true, false]) {
    const pane = { ...part('glass', 1, 0, 0, 3), length: 5, flipped }
    const sim = scene(t, pane, part('steel', 2.5, 0, 0, 6))
    for (let i = 0; i < 140 && !sim.nodes[0].active; i++) sim.step()
    assert.ok(sim.nodes[0].active)
    fx.draw(sim)
    const chips = fx.mesh.getObjectByName('sparks')
    assert.ok(chips.count > 0)
    assert.ok(Math.abs(chips.instanceMatrix.array[12] - 2.5) < 0.02)
    assert.equal(fx.mesh.getObjectByName('shockwaves').count, 0)
    snapshot(fx)
  }
})

test('sideways rocket smoke trails the moving nozzle, and overlapping launches stay within the pool', (t) => {
  const fx = blastEffects()
  const sim = scene(t, part('rocket', 0, 0, -90, 3))
  const rocket = sim.nodes[0]
  rocket.active = true
  rocket.activatedAt = 0
  advance(sim, 72)
  fx.draw(sim)
  const puffs = fx.mesh.getObjectByName('billows')
  assert.ok(puffs.count > 1)
  const first = puffs.instanceMatrix.array[12]
  assert.ok(first < rocket.body.translation().x)
  assert.ok(puffs.instanceMatrix.array[(puffs.count - 1) * 16 + 12] < first - 2)
  fx.draw({ time: sim.time, nodes: Array(180).fill(rocket) })
  assert.equal(puffs.count, puffs.instanceMatrix.count)
  snapshot(fx)
})
