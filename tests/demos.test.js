import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, dt } from '../src/physics.js'
import { parts } from '../src/parts.js'
import { free } from '../src/levels.js'
import { validateBuild, puzzleId } from '../src/saves.js'
import { shows, findShow } from '../src/demos/index.js'
import { machineFor, Take } from '../src/demos/playback.js'
import { directedShot } from '../src/demos/direction.js'
import { stageEffects } from '../src/demos/effects.js'

await ready

test('the demo reel has unique links and each machine can be edited and saved independently', () => {
  assert.equal(shows.length, 8)
  assert.equal(findShow('invalid'), undefined)
  for (const show of shows) {
    assert.equal(findShow(show.id), show)
    assert.ok(parts[show.icon])
    const data = machineFor(show)
    const saved = JSON.stringify({ ...data, id: puzzleId(free), version: 2 })
    const loaded = validateBuild(JSON.parse(saved), free)
    // Reflection can produce -0, which a JSON machine file stores as 0.
    assert.equal(JSON.stringify(loaded), JSON.stringify(data))
    data.build[0].x += 1
    assert.equal(JSON.stringify(machineFor(show)), JSON.stringify(loaded))
    assert.equal(show.cues[0][0], 0)
    for (const [i, [time, caption]] of show.cues.entries()) {
      assert.ok(caption && time < show.duration)
      if (i) assert.ok(time > show.cues[i - 1][0])
    }
  }
})

test('Laser Loom frames both launches and finishes its camera move before the reel ends', (t) => {
  const show = findShow('spectrum')
  const take = new Take(show)
  t.after(() => take.dispose())
  take.advance(Math.round(3 / dt))
  const launch = take.sim.nodes.find((n) => n.type === 'rocket').activatedAt
  assert.ok(launch < 3)
  assert.deepEqual(directedShot(show, launch).slice(0, 3), [0, 8, 1])
  assert.deepEqual(directedShot(show, show.duration), directedShot(show, Infinity))
})

test('Spiral Snooker pulls back in time to see both banks and the paired targets', (t) => {
  const show = findShow('bankshot')
  const take = new Take(show)
  t.after(() => take.dispose())
  const balls = take.sim.nodes.filter((node) => node.type === 'cueBall')
  assert.equal(balls.length, 2)
  const [, [start], [end]] = show.cues
  for (let tick = Math.round(start / dt); tick <= Math.round(end / dt); tick += 4) {
    take.advance(tick)
    const [cx, cy, zoom, yaw, pitch] = directedShot(show, tick * dt)
    // A 3:2 viewport has the smallest visible span on both axes.
    for (const ball of balls) {
      const { x, y } = ball.body.translation()
      const dx = (x - cx) * Math.cos(yaw)
      const dy = (y - cy) * Math.cos(pitch) - (x - cx) * Math.sin(yaw) * Math.sin(pitch)
      assert.ok(Math.abs(dx) + 0.4 <= 12.12 / zoom && Math.abs(dy) + 0.4 <= 8.08 / zoom)
    }
  }
})

function pose(take) {
  return take.sim.nodes.map(({ type, body, spent, active }) => [
    type,
    body.translation(),
    body.rotation(),
    spent,
    active,
  ])
}

for (const show of shows) {
  test(show.title + ' reaches its finale in real time and after a silent rewind', (t) => {
    const sounds = []
    const take = new Take(show, (name) => sounds.push(name))
    t.after(() => take.dispose())
    const halfway = Math.floor(take.end / 2)
    const snapshots = []
    // Vary render cadence independently of the 120 Hz physics clock.
    for (const tick of [halfway, take.end]) {
      while (take.tick < tick) {
        take.advance(Math.min(tick, take.tick + 1 + (take.tick % 11)))
        const [x, y, zoom, yaw, pitch] = directedShot(show, take.tick * dt)
        assert.ok(Math.abs(x) <= 12 && y >= 0 && y <= 16 && zoom >= 1 && zoom <= 3)
        assert.ok(Math.abs(yaw) < 0.4 && Math.abs(pitch) < 0.4)
      }
      snapshots.push(pose(take))
    }
    assert.ok(show.check(take.sim))
    assert.equal(take.caption, show.cues.at(-1)[1])
    assert.ok(sounds.length)
    sounds.length = 0
    take.rewind()
    assert.equal(take.caption, show.cues[0][1])
    assert.equal(take.advance(halfway, true, -1), false)
    assert.ok(take.tick > 0 && take.tick < halfway)
    assert.equal(take.advance(halfway, true), true)
    assert.deepEqual(pose(take), snapshots[0])
    take.advance(take.end + 20, true)
    assert.equal(take.tick, take.end)
    assert.deepEqual(pose(take), snapshots[1])
    assert.ok(show.check(take.sim))
    assert.deepEqual(sounds, [])
  })
}

test('the chalk trails and firework effects are tied to simulation time', (t) => {
  const effects = stageEffects()
  for (const [id, seconds] of [
    ['bankshot', 1.7],
    ['launch', 7],
    ['launch', 8.2],
    ['launch', 9.3],
  ]) {
    const take = new Take(findShow(id))
    t.after(() => take.dispose())
    take.advance(Math.round(seconds / dt), true)
    effects.draw(take)
    assert.ok(effects.mesh.count > 4)
    const matrices = effects.mesh.instanceMatrix.array.slice(0, effects.mesh.count * 16)
    assert.ok(matrices.every(Number.isFinite))
    take.rewind()
    effects.draw(take)
    assert.equal(effects.mesh.count, 0)
    while (take.tick < Math.round(seconds / dt)) take.advance(take.tick + 1)
    effects.draw(take)
    assert.deepEqual(effects.mesh.instanceMatrix.array.slice(0, effects.mesh.count * 16), matrices)
  }
})
