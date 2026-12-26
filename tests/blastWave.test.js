import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dt, ready, Simulation } from '../src/physics.js'
import { part, size } from '../src/parts.js'
import { blastRadius } from '../src/blastWave.js'

await ready
const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y - size(type)[1] / 2)
function machine(t, items, sounds = []) {
  const sim = new Simulation(items, {}, (...args) => sounds.push(args))
  t.after(() => sim.dispose())
  return sim
}

test('blast cover attenuates partially exposed loads and fully shields objects across a gap', (t) => {
  function launch(cover) {
    const sim = machine(t, [at('dynamite', 0, 6), at('steel', 3, 6), ...cover])
    sim.explode(sim.nodes[0])
    return sim.loose[0].body.linvel().x
  }
  const open = launch([])
  const edge = launch([at('wall', 1.5, 6 - size('wall')[1] / 2)])
  assert.ok(edge > 0 && edge < open)
  assert.equal(launch([at('stone', 1.5, 6, 90)]), 0)
  assert.equal(launch([at('wall', 1.5, 6)]), 0)
  assert.equal(launch([at('rollover', 1.5, 6)]), open)
  const backed = launch([at('stone', 3 - (size('steel')[0] + size('stone')[1]) / 2, 6, 90)])
  assert.equal(backed, open)
})

test('an off-center blast rotates a pinned beam in opposite directions on opposite sides', (t) => {
  const speeds = [-1.6, 0, 1.6].map((x) => {
    const sim = machine(t, [at('dynamite', x, 5), at('seesaw', 0, 6.5)])
    sim.explode(sim.nodes[0])
    const beam = sim.loose[0].body
    assert.equal(beam.linvel().x, 0)
    return beam.angvel().z
  })
  assert.ok(speeds[2] > 0.2)
  assert.ok(Math.abs(speeds[0] + speeds[2]) < 1e-5)
  assert.ok(Math.abs(speeds[1]) < 1e-5)
})

test('a blast hits the exposed end of a long pane and leaves sheltered glass intact', (t) => {
  const sounds = []
  const sim = machine(
    t,
    [
      at('remoteBomb', 0, 6),
      { ...at('glass', 1.7, 9, 90), length: 7.5 },
      at('girder', -1, 6, 90),
      at('glass', -2, 6, 90),
      at('glass', 0, 1.6),
    ],
    sounds,
  )
  const [source, glass, , protectedPane, distant] = sim.nodes
  sim.explode(source)
  assert.ok(glass.active && !glass.body.collider(0).isEnabled())
  assert.ok(Math.abs(glass.hitX + 3) < 0.01 && glass.burst < 0)
  assert.ok(!protectedPane.active && !distant.active)
  assert.equal(sounds.filter(([name]) => name === 'glass').length, 1)
})

test('shock propagates through exposed TNT into a fuse without overriding a remote timer', (t) => {
  const sounds = []
  const sim = machine(
    t,
    [
      at('dynamite', -4, 6),
      at('dynamite', -2, 6),
      at('bomb', 0, 6),
      at('remoteBomb', -2, 8),
      at('wall', -5, 6),
      at('dynamite', -6, 6),
    ],
    sounds,
  )
  const [source, second, fuse, remote, , blocked] = sim.nodes
  sim.explode(source)
  sim.explode(source)
  assert.ok(!second.spent && !fuse.active)
  for (let i = 0; i < 0.2 / dt; i++) sim.step()
  assert.ok(second.spent && fuse.active && !fuse.spent)
  for (let i = 0; i < 0.7 / dt; i++) sim.step()
  assert.ok(fuse.spent && !remote.active && !blocked.spent)
  const blasts = sounds.filter(([name]) => name === 'boom')
  assert.equal(blasts.length, 3)
  assert.deepEqual(blasts[0], ['boom', 1, -4, 'dynamite'])
  assert.deepEqual(blasts[1], ['boom', 1, -2, 'dynamite'])
})

test('pressure falls with distance and stops at the visible radius', (t) => {
  const sim = machine(t, [
    at('dynamite', 0, 6),
    at('steel', 1.45, 6),
    at('steel', 3, 6),
    at('steel', blastRadius, 6),
  ])
  sim.explode(sim.nodes[0])
  const [near, far, outside] = sim.loose.map((n) => n.body.linvel().x)
  assert.ok(near > far && far > 0)
  assert.equal(outside, 0)
})

test('a hard landing sounds even when the load barely rebounds', (t) => {
  const sounds = []
  const sim = machine(t, [part('stone'), part('steel', 0, 0, 0, 1.45)], sounds)
  sim.loose[0].body.setLinvel({ x: 0, y: -4, z: 0 }, true)
  for (let i = 0; i < 30; i++) sim.step()
  const hit = sounds.find(([name]) => name === 'knock')
  assert.equal(hit?.[3], 'stone')
  assert.ok(hit[1] > 0.8)
})

test('billiard impacts use the contact position and material in either insertion order', (t) => {
  for (const type of ['cueBall', 'stripeBall']) {
    for (const reverse of [false, true]) {
      const sounds = []
      const items = [{ ...at('girder', 0, 4), length: 18 }, at(type, 7, 5.5)]
      const sim = machine(t, reverse ? items.reverse() : items, sounds)
      sim.loose[0].body.setLinvel({ x: 0, y: -6, z: 0 }, true)
      for (let i = 0; i < 45; i++) sim.step()
      const hit = sounds.find(([name]) => name === 'knock')
      assert.equal(hit?.[3], type)
      assert.ok(Math.abs(hit[2] - 7) < 0.01)
    }
  }
})
