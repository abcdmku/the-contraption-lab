import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { inJet } from '../src/airflow.js'
import { windEffects } from '../src/wind.js'

await ready
const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const barrier = { ...at('pipe', 2.5, 4.2, 90), length: 6 }
const ball = { ...at('ball', 4, 3.88), gravity: 0 }

function machine(t, items, ticks, plan) {
  const sim = new Simulation(items, plan)
  t.after(() => sim.dispose())
  for (let i = 0; i < ticks; i++) sim.step()
  return sim
}

// Read actual world-space stroke endpoints, including short curls, rather
// than testing a second implementation of the rendering math.
function strokes(sim, fx = windEffects()) {
  fx.draw(sim)
  const { mesh } = fx
  const m = mesh.instanceMatrix.array
  return Array.from({ length: mesh.count }, (_, i) => {
    const j = i * 16
    return [-0.5, 0.5].map((d) => ({ x: m[j + 12] + d * m[j], y: m[j + 13] + d * m[j + 1] }))
  }).flat()
}

test('a solid wall cuts both the fan stream and the force, while a pinwheel samples both', (t) => {
  const fan = at('fan', 0, 3)
  for (const blocked of [false, true]) {
    const sim = machine(t, [fan, blocked ? barrier : at('pinwheel', 2.5, 3), ball], 24)
    const points = strokes(sim)
    const speed = sim.nodes[2].body.linvel().x
    assert.ok(points.length > 0)
    assert.ok(points.every((p) => inJet(sim, sim.nodes[0], null, p)))
    if (blocked) {
      assert.ok(points.every((p) => p.x < 2.3))
      assert.ok(Math.abs(speed) < 0.001)
    } else {
      assert.ok(points.some((p) => p.x > 5))
      assert.ok(sim.nodes[1].active)
      assert.ok(speed > 2)
    }
  }
})

test('rotated jets mirror through the nozzle and do not advance while paused', (t) => {
  const fan = at('fan', -1, 5, 35)
  const opposite = { ...fan, x: 1 }
  flipPart(opposite)
  const fx = windEffects()
  const sim = machine(t, [fan], 26)
  const a = strokes(sim, fx)
  assert.deepEqual(strokes(sim, fx), a)
  assert.ok(a.some((p) => p.y > 9))
  assert.ok(a.every((p) => inJet(sim, sim.nodes[0], null, p)))
  const b = strokes(machine(t, [opposite], 26), fx)
  assert.equal(a.length, b.length)
  for (let i = 0; i < a.length; i++) {
    assert.ok(Math.abs(a[i].x + b[i].x) < 1e-5)
    assert.ok(Math.abs(a[i].y - b[i].y) < 1e-5)
  }
  sim.step()
  assert.notDeepEqual(strokes(sim, fx), a)
  assert.equal(strokes(null, fx).length, 0)
})

test('a wired fan waits for current and stronger airflow moves a load faster', (t) => {
  const run = (strength, ticks) =>
    machine(t, [at('battery', -4, 3), at('outlet', -2, 3), { ...at('fan', 0, 3), strength }, ball], ticks, {
      cables: [[1, 2, 'wire']],
    })
  const waiting = run(1, 12)
  assert.equal(strokes(waiting).length, 0)
  assert.equal(waiting.loose[0].body.linvel().x, 0)
  const weak = run(0.5, 80),
    strong = run(1.8, 80)
  assert.ok(strokes(weak).length > 0 && strokes(strong).length > 0)
  assert.ok(strong.loose[0].body.linvel().x > weak.loose[0].body.linvel().x * 2)
})

test('a horn and bellows draw a burst only while the struck device is blowing', (t) => {
  for (const items of [
    [at('horn', 0, 4), at('steel', -0.5, 5.5), at('beach', 2.5, 4)],
    [at('bellows', 0, 5), at('bowling', -0.93, 6.75), at('parachute', 3.5, 5.5)],
  ]) {
    const sim = machine(t, items, 10)
    const fx = windEffects()
    assert.equal(strokes(sim, fx).length, 0)
    for (let i = 0; i < 45; i++) sim.step()
    const points = strokes(sim, fx)
    assert.ok(points.length > 0)
    assert.ok(points.every((p) => inJet(sim, sim.nodes[0], null, p)))
    assert.ok(sim.nodes[2].body.linvel().x > 3)
    for (let i = 0; i < 40; i++) sim.step()
    assert.equal(strokes(sim, fx).length, 0)
  }
})

test('vacuum streaks converge on the intake and stop behind a solid obstruction', (t) => {
  const parts = [at('battery', -4, 3), at('outlet', -2, 3), at('vacuum', 0, 3), ball]
  const open = machine(t, parts, 82)
  const blocked = machine(t, [...parts, barrier], 82)
  const points = strokes(open)
  const clipped = strokes(blocked)
  assert.ok(points.some((p) => p.x > 3))
  assert.ok(clipped.length && clipped.every((p) => p.x < 2.3 && p.x > 1.24))
  assert.ok(points.every((p, i) => i % 2 === 0 || p.x < points[i - 1].x))
  assert.ok(open.loose[0].body.linvel().x < -1)
  assert.ok(Math.abs(blocked.loose[0].body.linvel().x) < 0.001)
})

test('a nearby baffle keeps a bellows puff visible on the pressure side', (t) => {
  const sim = machine(
    t,
    [at('bellows', 0, 5), at('bowling', -0.93, 6.75), { ...barrier, x: 2.1, y: 5.5 }, { ...ball, y: 5 }],
    61,
  )
  const points = strokes(sim)
  assert.ok(points.length > 0 && points.every((p) => p.x > 1.07 && p.x < 1.9))
  assert.equal(sim.nodes[3].body.linvel().x, 0)
})
