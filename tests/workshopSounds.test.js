import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part } from '../src/parts.js'
import transit from '../src/packs/transit/puzzles.js'

await ready
const at = (type, x, y = 3, angle = 0) => part(type, x, 0, angle, y)

function record(t, items, level = {}) {
  const cues = []
  const sim = new Simulation(items, level, (name, volume, x, type, other) => {
    // Physics also emits collisions between two bodies. Record device cues only.
    if (other !== undefined) return
    assert.ok(volume > 0 && volume <= 1 && Number.isFinite(x) && type, name)
    cues.push({ name, type, x, time: sim.time })
  })
  t.after(() => sim.dispose())
  const events = (type) => cues.filter((c) => c.type === type)
  return {
    events,
    names: (type) => events(type).map((c) => c.name),
    advance(ticks) {
      for (let i = 0; i < ticks; i++) sim.step()
    },
  }
}

test('Self-starting drives spin up only once and the magnet responds to metal', (t) => {
  const run = record(t, [
    at('belt', 3, 5),
    at('fan', 5),
    at('rotor', -4),
    at('blimp', -2, 8),
    at('magnet', -5, 12),
    at('steel', -2.5, 12.17),
  ])
  run.advance(80)
  for (const type of ['belt', 'rotor']) assert.deepEqual(run.names(type), ['motor'])
  for (const type of ['fan', 'blimp']) assert.deepEqual(run.names(type), ['whoosh'])
  assert.deepEqual(run.names('magnet'), ['zap'])
  const idle = record(t, [at('magnet', -5), at('baseball', -2.5, 3.17)])
  idle.advance(80)
  assert.deepEqual(idle.names('magnet'), [])
})

test('Gate and jack start and land once at opposite ends of their travel', (t) => {
  const run = record(t, [at('jack', -2, 4, 90), at('gate', 3, 7, 90), at('button', 6), at('steel', 6, 5)])
  run.advance(40)
  assert.deepEqual(run.names('jack'), ['squeak'])
  assert.deepEqual(run.names('gate'), [])
  run.advance(300)
  assert.deepEqual(run.names('jack'), ['squeak', 'knock'])
  assert.deepEqual(run.names('gate'), ['motor', 'knock'])
  assert.deepEqual(
    run.events('jack').map((c) => c.x),
    [-2, -4.4],
  )
  assert.deepEqual(
    run.events('gate').map((c) => c.x),
    [3, 6],
  )
})

test('A wired jack waits through both relay clicks and avoids a duplicate start', (t) => {
  const run = record(t, [at('battery', -6), at('relay', -3), at('outlet', 0), at('jack', 2)])
  run.advance(120)
  assert.deepEqual(run.names('relay'), ['click'])
  assert.deepEqual(run.names('jack'), [])
  run.advance(360)
  assert.deepEqual(run.names('relay'), ['click', 'switch'])
  assert.deepEqual(run.names('jack'), ['squeak', 'knock'])
  assert.ok(run.events('jack')[0].time > run.events('outlet')[0].time)
})

test('Steam ram marks both stroke limits each cycle and the smelter drops one marble', (t) => {
  const run = record(t, [at('smelter', -3, 4), at('steel', -3, 6), at('ramPress', 6)])
  run.advance(720)
  const cycle = ['whoosh', 'knock', 'switch']
  assert.deepEqual(run.names('ramPress'), [...cycle, ...cycle])
  assert.ok(run.events('ramPress')[1].x > 8)
  assert.deepEqual(run.names('smelter'), ['spark', 'drop'])
})

test('The pump vents at its outlet and the falling hatch clunks only at full swing', (t) => {
  const run = record(t, [
    at('bikePump', -5, 0),
    at('weight', -5.58, 6),
    at('trapDoor', 4),
    at('steel', 4.5, 5),
  ])
  run.advance(270)
  assert.deepEqual(run.names('bikePump'), ['squeak', 'whoosh'])
  assert.ok(run.events('bikePump')[0].x < -5 && run.events('bikePump')[1].x > -5)
  assert.deepEqual(run.names('trapDoor'), ['switch', 'knock'])
  assert.ok(run.events('trapDoor')[1].time > run.events('trapDoor')[0].time)
})

test('Saw bites only into wood and snaps it later at the teeth', (t) => {
  for (const type of ['plank', 'stone']) {
    const run = record(t, [at('battery', -4), at('outlet', -2), at('powerSaw', 0), at(type, 2.55, 3.46)])
    run.advance(180)
    if (type === 'stone') {
      assert.deepEqual(run.names('powerSaw'), ['motor'])
      continue
    }
    assert.deepEqual(run.names('powerSaw'), ['motor', 'squeak'])
    assert.deepEqual(run.names(type), ['knock'])
    const bite = run.events('powerSaw')[1],
      snap = run.events(type)[0]
    assert.ok(bite.x > 0 && bite.x < 1.4 && Math.abs(bite.x - snap.x) < 0.01)
    assert.ok(snap.time - bite.time >= 0.31)
  }
})

test('The coil clicks off between its pulses and the drill pops one balloon', (t) => {
  const supply = [at('battery', -4), at('outlet', -2)]
  const coil = record(t, [...supply, at('electromagnet', 0)])
  coil.advance(610)
  assert.deepEqual(coil.names('electromagnet'), ['zap', 'switch', 'zap'])
  const drill = record(t, [...supply, at('drill', 0), at('balloon', 2.05, 2.75)])
  drill.advance(180)
  assert.deepEqual(drill.names('drill'), ['motor'])
  assert.deepEqual(drill.names('balloon'), ['pop'])
  assert.ok(drill.events('balloon')[0].x > 2)
})

test('The drawbridge sounds at the far pier and the truck brakes and restarts on each lift', (t) => {
  const bridge = record(t, [at('drawbridge', -3), at('signal', 8), at('ball', 8, 5)])
  bridge.advance(260)
  assert.deepEqual(bridge.names('drawbridge'), ['motor', 'knock'])
  assert.ok(bridge.events('drawbridge')[1].x > 0)
  const level = transit.find((p) => p.title === 'The High Road')
  const run = record(t, [...level.fixed, ...level.solution], level)
  run.advance(1200)
  assert.deepEqual(run.names('truck'), ['motor', 'squeak', 'motor', 'squeak', 'motor'])
  assert.deepEqual(run.names('freightLift'), ['motor', 'knock', 'motor', 'knock'])
  assert.ok(run.events('truck')[2].x < 0 && run.events('truck')[4].x > 0)
  assert.deepEqual(run.names('depot'), ['bell'])
})
