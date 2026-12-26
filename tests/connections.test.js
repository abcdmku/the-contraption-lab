import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part, size } from '../src/parts.js'
import { ready, Simulation, dt } from '../src/physics.js'
import { connections } from '../src/circuits.js'
import { canLink } from '../src/connections.js'

await ready

const p = (type, x, y = 4, angle = 0) => part(type, x, 0, angle, y)
function run(t, items, plan = {}, seconds = 1) {
  const sim = new Simulation(items, plan)
  t.after(() => sim.dispose())
  for (let tick = 0; tick < seconds / dt; tick++) sim.step()
  return sim.nodes
}

test('lead compatibility follows the power source, even in reverse click order', () => {
  assert.deepEqual(canLink('lamp', 'outlet'), { kind: 'wire', reverse: true })
  assert.deepEqual(canLink('outlet', 'lamp'), { kind: 'wire', reverse: false })
  assert.deepEqual(canLink('belt', 'gear'), { kind: 'belt', reverse: true })
  assert.deepEqual(canLink('relay', 'outlet'), { kind: 'wire', reverse: false })
  assert.equal(canLink('outlet', 'outlet'), null)
  assert.equal(canLink('motor', 'lamp'), null)
  assert.equal(canLink('gear', 'crate'), null)
  assert.equal(canLink('outlet', 'constructor'), null)
})

test('remote wire powers a lamp once, including after the circuit refreshes for a projectile', (t) => {
  const items = [p('lamp', -10), p('outlet', 2), p('battery', 4), p('cannon', -4)]
  const plan = {
    cables: [
      [0, 1, 'wire'],
      [1, 0, 'wire'],
    ],
  }
  const lead = connections(items, plan).filter((edge) => edge.to === 0)
  assert.deepEqual(lead, [{ from: 1, to: 0, kind: 'wire', manual: true }])
  assert.equal(run(t, items, plan)[0].active, true)
  assert.equal(
    run(t, items, {
      cables: [
        [0, 1, 'belt'],
        [1, 1, 'wire'],
        [1, 77, 'wire'],
      ],
    })[0].active,
    false,
  )
})

test('cuts block automatic power in either direction and explicit leads restore it', (t) => {
  const items = [p('battery', 0), p('outlet', 2), p('mixer', 4)]
  assert.equal(run(t, items)[2].active, true)
  for (const cut of [
    [0, 1],
    [1, 2],
    [2, 1],
    [1, 0],
  ]) {
    assert.equal(run(t, items, { cuts: [cut] })[2].active, false)
    const restored = { cuts: [cut], cables: [[...cut, 'wire']] }
    assert.equal(connections(items, restored).length, 2)
    assert.equal(run(t, items, restored)[2].active, true)
  }
})

test('one visible belt between gear and pulley transmits power in either direction', (t) => {
  for (const pair of [
    ['gear', 'pulley'],
    ['pulley', 'gear'],
  ]) {
    const items = [
      p(pair[0], -8),
      p(pair[1], -5),
      p('motor', 3),
      p('outlet', 5),
      p('battery', 7),
      p('belt', -10),
    ]
    const plan = {
      cables: [
        [1, 2, 'belt'],
        [5, 0, 'belt'],
      ],
    }
    const leads = connections(items, plan)
    assert.equal(leads.filter((e) => e.kind === 'belt' && !e.manual).length, 1)
    const driven = run(t, items, plan, 2)
    assert.equal(driven[5].wired, true)
    assert.equal(driven[5].active, true)
    assert.equal(driven[5].source, 0)
    assert.equal(run(t, items, { ...plan, cuts: [[0, 1]] }, 2)[5].active, false)
  }
})

test('meshing gears reverse direction and distant belt-driven gears preserve it', (t) => {
  const items = [
    p('battery', -8),
    p('outlet', -6),
    p('motor', -4),
    p('gear', -1),
    p('gear', 0.5),
    p('gear', 6),
    p('gear', 7.5),
  ]
  // The idler at 0.5 only meshes with its neighbor, out of range of the motor.
  const remote = [5, 4, 'belt']
  const signs = (cables) =>
    run(t, items, { cables }, 2)
      .slice(3)
      .map((n) => n.driveSign)
  assert.deepEqual(signs([remote]), [1, -1, -1, 1])
  assert.deepEqual(signs([remote, [3, 4, 'belt']]), [1, 1, 1, -1])
  items[4].x = 0.75
  assert.deepEqual(signs([remote]), [1, 1, 1, -1])
})

test('nearby gears and pulleys cannot disable free-standing jacks or conveyors', (t) => {
  for (const driver of ['gear', 'pulley']) {
    const items = [p('jack', 0), p(driver, 2.25), p('belt', 5)]
    const loose = run(t, items)
    assert.ok(loose[0].extension > 1)
    assert.equal(loose[2].wired, false)
    const belted = run(t, items, {
      cables: [
        [1, 0, 'belt'],
        [1, 2, 'belt'],
      ],
    })
    assert.equal(belted[0].extension, 0)
    assert.equal(belted[2].wired, true)
    assert.equal(belted[2].active, false)
  }
})

test('pulley guides sharing a rope do not also acquire an automatic drive belt', (t) => {
  const items = [p('pulley', -1), p('pulley', 1), p('weight', -1, 1), p('weight', 1, 1)]
  const plan = { links: [[2, 0, 1, 3]] }
  assert.equal(connections(items).length, 1)
  assert.deepEqual(connections(items, plan), [])
  assert.equal(connections(items, { ...plan, cables: [[0, 1, 'belt']] }).length, 1)
  assert.equal(run(t, items, plan)[0].active, false)
})

test('a connected fan waits for power before blowing on a pinwheel', (t) => {
  const items = [p('outlet', -9), p('fan', -4), p('pinwheel', 0), p('outlet', 2), p('lamp', 4)]
  const plan = { cables: [[0, 1, 'wire']] }
  const stopped = run(t, items, plan)
  assert.equal(stopped[1].wired, true)
  assert.equal(stopped[2].active, false)
  assert.equal(run(t, items)[4].active, true)
  assert.equal(run(t, [...items, p('battery', -11)], plan, 2)[4].active, true)
  assert.equal(run(t, items, { cuts: [[2, 3]] })[4].active, false)
})

test('a hand-wired time relay still observes its delay before powering a remote appliance', (t) => {
  const items = [p('relay', -4), p('battery', -10), p('outlet', 4), p('waterPump', 10)]
  const plan = {
    cables: [
      [0, 1, 'wire'],
      [2, 0, 'wire'],
      [2, 3, 'wire'],
    ],
  }
  assert.equal(run(t, items, plan, 1)[3].active, false)
  assert.equal(run(t, items, plan, 2)[3].active, true)
})

test('outlet leads drawn for auxiliary devices match their simulated connections', (t) => {
  const generators = ['pinwheel', 'mouseWheel', 'weighbridge', 'waterWheel', 'photocell', 'depot']
  for (const type of [...generators, 'kettle', 'waterPump']) {
    const items = generators.includes(type) ? [p(type, 0), p('outlet', 2)] : [p('outlet', 0), p(type, 2)]
    const check = (plan, expected) => {
      const [source, sink] = run(t, items, plan, 0)
      assert.equal(connections(items, plan).length, expected ? 1 : 0, type)
      assert.equal(source.powerOutputs.includes(sink), expected, type)
      assert.equal(sink.powerInputs.includes(source), expected, type)
    }
    check({}, true)
    check({ cuts: [[1, 0]] }, false)
    items[1].x = 10
    check({}, false)
    check({ cables: [[1, 0, 'wire']] }, true)
  }
})

test('actuators respond to edge contact with narrow or long parts', (t) => {
  for (const type of ['switch', 'flashlight', 'match']) {
    const target = p(type, 0)
    const [width, height] = size(type)
    const [length, diameter] = size('blimp')
    const blimp = p('blimp', -(width + length) / 2, target.y + (height - diameter) / 2)
    for (const mover of [p('drum', 0, target.y + height), blimp, p('domino', 0, target.y + height)]) {
      assert.equal(run(t, [target, mover], {}, dt)[0].active, true, mover.type + ' touching ' + type)
      mover.x -= 4
      assert.equal(run(t, [target, mover], {}, dt)[0].active, false)
    }
  }
})
