import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { Simulation, ready } from '../src/physics.js'

await ready
const at = (type, x, y = 0, angle = 0) => part(type, x, 0, angle, y)

function listen(parts, ticks, setup) {
  const events = []
  const sim = new Simulation(parts, {}, (name, volume, x, type) => {
    if (name === 'knock') return // Generic impact sounds are separate from device actions.
    assert.ok(volume > 0 && volume <= 1 && Number.isFinite(x) && type, name)
    events.push({ name, type, x, time: sim.time })
  })
  try {
    setup?.(sim)
    for (let i = 0; i < ticks; i++) sim.step()
  } finally {
    sim.dispose()
  }
  return (type, name) => events.filter((e) => e.type === type && (!name || e.name === name))
}

test('Glider launch and canopy deployment sound once, and an inverted canopy stays silent', () => {
  const events = listen([at('glider', 6, 7), at('parachute', 4, 7), at('parachute', -4, 7, 180)], 120)
  const launch = events('glider', 'whoosh')
  const open = events('parachute', 'whoosh')
  assert.deepEqual(
    launch.map((e) => e.x),
    [6],
  )
  assert.deepEqual(
    open.map((e) => e.x),
    [4],
  )
  assert.ok(open[0].time > launch[0].time)
})

test('The mouse starts on traction and the cage clang follows the trigger at the door', () => {
  const mouse = at('clockMouse', -4, 2.35)
  assert.equal(listen([mouse], 120)('clockMouse').length, 0)
  const events = listen([at('animalCage', 1, 2.22), mouse, { ...at('plank', 0, 2), length: 16 }], 440)
  assert.equal(events('clockMouse', 'click').length, 1)
  const cage = events('animalCage')
  assert.deepEqual(
    cage.map((e) => e.name),
    ['switch', 'shutter'],
  )
  assert.ok(cage[1].time - cage[0].time >= 0.19)
  assert.ok(Math.abs(cage[1].x + 0.33) < 0.001)
})

test('A hard impact breaks the bowl once, a light one never does', () => {
  for (const type of ['steel', 'beach']) {
    const events = listen([at('fishbowl', 5, 2), at(type, 5, 6)], 180)
    assert.equal(events('fishbowl', 'glass').length, type === 'steel' ? 1 : 0)
  }
})

test('Horn and bell hits identify the device separately from timer and toaster dings', () => {
  const events = listen(
    [
      at('bell', -5),
      at('steel', -5, 3),
      at('horn', 4),
      at('steel', 3.6, 3),
      at('eggTimer', 0),
      at('toaster', 8),
    ],
    290,
  )
  for (const [type, x] of [
    ['bell', -5],
    ['horn', 4],
    ['eggTimer', 0],
    ['toaster', 8],
  ]) {
    const cue = type === 'horn' ? 'squeak' : 'bell'
    assert.ok(
      events(type, cue).some((e) => e.x === x),
      type,
    )
  }
})

test('Only food sizzles, and steam starts at the mirrored spout and stays on', () => {
  const kettle = at('kettle', -3)
  flipPart(kettle)
  const events = listen(
    [
      at('skillet', 3, 4),
      at('egg', 3.5, 6),
      at('skillet', 9, 4),
      at('steel', 9, 6),
      kettle,
      at('egg', -2.4, 1.66),
    ],
    120,
  )
  assert.deepEqual(
    events('skillet', 'sizzle').map((e) => Math.round(e.x * 10)),
    [35],
  )
  assert.equal(events('skillet', 'pop').length, 1)
  assert.deepEqual(
    events('kettle', 'kettle').map((e) => e.x),
    [-3.854],
  )
})

test('An egg and a weight arriving together produce one sizzle regardless of contact order', () => {
  const load = [at('steel', -0.3, 5), at('egg', 0.75, 5)]
  for (const items of [load, [...load].reverse()]) {
    const events = listen([at('skillet', 0, 4), ...items], 60)
    assert.deepEqual(
      events('skillet').map((e) => e.name),
      ['sizzle'],
    )
  }
})

test('Rain lands on the wheel and in the flowerpot with separate splash and activation cues', () => {
  const events = listen(
    [at('rainCloud', -4, 7), at('waterWheel', -4), at('rainCloud', 4, 7), at('flowerPot', 4)],
    420,
  )
  assert.equal(events('rainCloud', 'drip').length, 12)
  for (const [device, cue] of [
    ['waterWheel', 'motor'],
    ['flowerPot', 'bell'],
  ]) {
    assert.equal(events(device, 'drip').length, 6)
    assert.equal(events(device, cue).length, 1)
  }
})

test('Water and coffee pour only at their own spouts and the hopper opens once', () => {
  const pump = at('waterPump', -4, 7)
  flipPart(pump)
  const events = listen(
    [pump, at('outlet', -2, 7), at('coffeeMaker', 4, 7), at('hopper', 0)],
    420,
    (sim) => {
      sim.nodes[1].active = true
    },
  )
  assert.deepEqual(
    events('waterPump', 'drip').map((e) => e.x),
    Array(6).fill(-5.26),
  )
  assert.deepEqual(
    events('coffeeMaker', 'drip').map((e) => e.x),
    Array(4).fill(4.85),
  )
  assert.equal(events('hopper', 'shutter').length, 1)
})

test('Metronome clicks follow the moving bob and a flipper clacks on return', () => {
  const events = listen([at('metronome', 4), at('flipper', -2), at('steel', -2, 3)], 150)
  const ticks = events('metronome', 'click')
  assert.equal(ticks.length, 2)
  assert.ok(ticks[0].x > 5 && ticks[1].x < 3)
  const arm = events('flipper')
  assert.deepEqual(
    arm.map((e) => e.name),
    ['switch', 'click'],
  )
  assert.ok(arm[1].time - arm[0].time > 0.43)
})

test('Paired returns retain their own positions and a ball sinks only once', () => {
  const events = listen(
    [
      at('ballReturn', -6, 4),
      at('ballReturn', 6, 4),
      at('marble', -6, 4.5),
      at('pocket', -3, 2),
      at('cueBall', -3, 2.5),
    ],
    120,
  )
  assert.deepEqual(
    events('ballReturn').map((e) => [e.name, e.x]),
    [
      ['whoosh', -6],
      ['click', 6],
    ],
  )
  assert.deepEqual(
    events('pocket', 'pocket').map((e) => e.x),
    [-3],
  )
})
