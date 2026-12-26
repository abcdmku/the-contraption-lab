import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part } from '../src/parts.js'
import { ready, Simulation } from '../src/physics.js'
import { flipPart } from '../src/orientation.js'
import { snapPlacement } from '../src/snap.js'
import puzzles from '../src/packs/tubes/puzzles.js'

await ready
const p = (type, x, y, angle = 0) => part(type, x, 0, angle, y)

function run(t, items, steps, level) {
  const sim = new Simulation(items, level)
  t.after(() => sim.dispose())
  for (let i = 0; i < steps && !sim.won; i++) sim.step()
  return sim
}

test('The glass tube has an open bore and solid walls after rotation', (t) => {
  const upright = p('tube', 0, 5, 90)
  const drop = p('bowling', 0, 11)
  const through = run(t, [upright, drop], 168).loose[0].body
  const free = run(t, [drop], 168).loose[0].body
  assert.deepEqual(through.translation(), free.translation())
  assert.deepEqual(through.linvel(), free.linvel())
  const atop = run(t, [p('tube', 0, 5), drop], 168).loose[0].body
  assert.ok(atop.translation().y > 7.45)
})

test('The funnel centers an off-axis bowling ball and lets it fall through', (t) => {
  for (const side of [-1, 1]) {
    const sim = run(t, [p('funnel', 0, 6), p('bowling', side * 1.4, 9)], 0)
    const ball = sim.loose[0].body
    const throatCenter = 6 + 0.69 / 2
    for (let i = 0; i < 240 && ball.translation().y > throatCenter; i++) sim.step()
    const { x, y } = ball.translation()
    // The 1.59-unit throat allows at most 0.235 clearance on each side.
    assert.ok(y <= throatCenter && Math.abs(x) < 0.235)
    for (let i = 0; i < 36; i++) sim.step()
    assert.ok(ball.translation().y < 6 - 0.56)
  }
})

test('Openings join flush, including reflected elbows and rotated tubes', () => {
  for (const sign of [-1, 1]) {
    const bend = p('elbow', 0, 4)
    if (sign < 0) flipPart(bend)
    const mouth = snapPlacement(p('funnel', -0.68 * sign, 7.43), [bend])
    assert.ok(Math.abs(mouth.x + 0.75 * sign) < 1e-6)
    assert.equal(mouth.y, 7.5)
    const pipe = snapPlacement(p('tube', 3.4 * sign, 4.05), [bend])
    assert.ok(Math.abs(pipe.x - 3.5 * sign) < 1e-6)
    assert.equal(pipe.y, 4)
  }
  const tilted = p('tube', 0, 4, 30)
  const next = snapPlacement(p('tube', 3, 5.75, 30), [tilted])
  assert.ok(Math.abs(next.x - 3.5 * Math.cos(Math.PI / 6)) < 1e-6)
  assert.equal(next.y, 5.75)
  // The wide mouth of an inverted funnel and a tube cannot form a joint.
  assert.equal(snapPlacement(p('funnel', -0.75, 7.5, 180), [p('elbow', 0, 4)]), null)
  assert.equal(snapPlacement(p('tube', 3.5, 4, 15), [p('elbow', 0, 4)]), null)
})

test('Reversing a bend reverses both travel and spin without adding lift', (t) => {
  for (const type of ['elbow', 'bankRamp']) {
    const [a, b] = [1, -1].map((side) => {
      const track = p(type, 0, 4)
      if (side < 0) flipPart(track)
      const x = type === 'elbow' ? -0.75 : -1
      return run(t, [track, p('steel', side * x, 11)], 180).loose[0].body
    })
    assert.ok(a.linvel().x > 5 && b.linvel().x < -5)
    assert.ok(Math.abs(a.translation().x + b.translation().x) < 0.01)
    assert.ok(Math.abs(a.linvel().y - b.linvel().y) < 0.01)
    assert.ok(Math.abs(a.angvel().z + b.angvel().z) < 0.01)
  }
})

test('The half-pipe carries momentum up its opposite bank and rolls back', (t) => {
  const sim = run(t, [p('halfPipe', 0, 2), p('bowling', -1.8, 7)], 240)
  const ball = sim.loose[0].body
  assert.ok(ball.translation().x > 1.5 && ball.translation().y > 4)
  for (let i = 0; i < 168; i++) sim.step()
  assert.ok(ball.translation().x < -1 && ball.translation().y > 2.5)
})

test('Each glassworks puzzle needs both placed parts to complete its intended route', (t) => {
  for (const level of puzzles) {
    for (const omit of level.solution) {
      const items = [...level.fixed, ...level.solution.filter((piece) => piece !== omit)]
      assert.equal(run(t, items, 1440, level).won, false, level.title + ' without ' + omit.type)
    }
  }
})
