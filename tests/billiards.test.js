import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { ready, Simulation } from '../src/physics.js'
import puzzles from '../src/packs/billiards/puzzles.js'

await ready
const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
const vx = (speed) => ({ x: speed, y: 0, z: 0 })

function run(t, items, level) {
  const sim = new Simulation(items, level)
  t.after(() => sim.dispose())
  return sim
}

function advance(sim, ticks) {
  for (let i = 0; i < ticks; i++) sim.step()
}

test('Pool balls coast on the table while regular balls still fall', (t) => {
  const sim = run(t, [at('cueBall', -5, 5), at('stripeBall', 5, 5), at('eight', 0, 5)])
  const [cue, stripe, eight] = sim.nodes.map((n) => n.body)
  cue.setLinvel(vx(1), true)
  advance(sim, 120)
  assert.equal(cue.translation().y, 5.375)
  assert.ok(cue.linvel().x > 0.4 && cue.linvel().x < 0.5)
  assert.equal(eight.translation().y < 1, true)
  advance(sim, 240)
  assert.equal(cue.linvel().x, 0)
  assert.equal(stripe.translation().y, 5.375)
})

test('Glancing cue contacts cut the shot and spin it. Flipping reflects both.', (t) => {
  function shot(y, flip = false) {
    const cue = at('poolCue', flip ? 2.5 : -2.5, y)
    if (flip) flipPart(cue)
    const sim = run(t, [cue, at('cueBall', 0, 5)])
    const ball = sim.nodes[1].body
    advance(sim, 30)
    assert.equal(ball.linvel().x, 0)
    advance(sim, 36)
    const { x, y: vy } = ball.linvel()
    return [x, vy, ball.angvel().z]
  }
  const [straight, vertical] = shot(5.25)
  const [x, y, spin] = shot(5)
  const [back, lift, reverse] = shot(5, true)
  assert.ok(straight > x && x > 4 && y > 3 && spin > 2)
  assert.equal(vertical, 0)
  assert.ok(Math.abs(x + back) < 0.001)
  assert.ok(Math.abs(y - lift) < 0.001)
  assert.ok(Math.abs(spin + reverse) < 0.001)
  assert.equal(shot(4.75)[0], 0)
})

test('A square pool collision transfers momentum to the stripe', (t) => {
  const sim = run(t, [at('cueBall', -1, 7), at('stripeBall', 1, 7)])
  const [cue, stripe] = sim.nodes.map((n) => n.body)
  cue.setLinvel(vx(8), true)
  advance(sim, 27)
  assert.ok(stripe.linvel().x > 7 && cue.linvel().x < 0.6)
  const speed = stripe.linvel().x + cue.linvel().x
  assert.ok(speed < 8 && speed > 7.7)
})

test('Felt rails rebound along their full adjusted length', (t) => {
  for (const length of [3.5, 9]) {
    const sim = run(t, [{ ...at('feltRail', 1, 6, 90), length }, at('cueBall', -1, 9)])
    const ball = sim.nodes[1].body
    ball.setLinvel(vx(6), true)
    advance(sim, 50)
    assert.ok(length === 9 ? ball.linvel().x < -5 : ball.linvel().x > 5)
  }
})

test('A pool pocket catches a fast, centered shot and ignores a grazing pass', (t) => {
  for (const y of [5, 5.6]) {
    const sim = run(t, [at('pocket', 0, 4.5), at('stripeBall', -5, y)])
    const [pocket, ball] = sim.nodes
    ball.body.setLinvel(vx(28), true)
    advance(sim, 35)
    assert.equal(pocket.active, y === 5)
    assert.equal(ball.spent, y === 5)
    assert.equal(ball.body.isEnabled(), y !== 5)
  }
})

test('The glove needs a pad hit, punches left when flipped and retracts to its mount', (t) => {
  const punch = puzzles.find(({ title }) => title === 'Southpaw')
  for (const strike of [false, true]) {
    const [glove, steel] = structuredClone(punch.solution)
    if (!strike) steel.x = 2
    const sim = run(t, [...punch.fixed, glove, steel], punch)
    const driver = sim.nodes.find((n) => n.type === 'boxingGlove')
    let reach = 0
    for (let i = 0; i < 360; i++) {
      sim.step()
      reach = Math.max(reach, glove.x - driver.body.translation().x)
      assert.ok(Math.abs(driver.pad.translation().x - 5.87) < 1e-5)
    }
    assert.equal(sim.won, strike)
    assert.ok(strike ? reach > 1.68 : reach === 0)
    assert.equal(driver.body.translation().x, glove.x)
  }
})

test('A ball above the glove center rises while one below it dives in either orientation', (t) => {
  for (const sign of [-1, 1]) {
    for (const offset of [-0.25, 0.25]) {
      const glove = at('boxingGlove', 0, 4.75)
      if (sign < 0) flipPart(glove)
      const sim = run(t, [glove, at('steel', -0.87 * sign, 7), at('cueBall', 2.25 * sign, 5 + offset)])
      advance(sim, 80)
      const { x, y } = sim.nodes[2].body.linvel()
      assert.ok(x * sign > 10 && y * Math.sign(offset) > 3)
    }
  }
})
