import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation, ready } from '../src/physics.js'
import { part } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'

await ready

const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y)

function setup(t, items) {
  const sim = new Simulation(items)
  t.after(() => sim.dispose())
  return sim
}

function advance(sim, ticks) {
  for (let i = 0; i < ticks; i++) sim.step()
}

function close(a, b) {
  assert.ok(Math.abs(a - b) < 0.001, a + ' differs from ' + b)
}

test('The hatch drops around the visible hinge only when hit from above', (t) => {
  for (const side of [-1, 1]) {
    const hatch = at('trapDoor', 0, 5)
    if (side < 0) flipPart(hatch)
    const sim = setup(t, [hatch, at('steel', 0.5 * side, 8)])
    const [door, load] = sim.nodes
    const pin = -side * 0.44 * 3.2
    for (let i = 0; i < 150; i++) {
      sim.step()
      const { z, w } = door.body.rotation()
      const center = door.body.translation()
      close(center.x + pin * (1 - 2 * z ** 2), pin)
      close(center.y + pin * 2 * z * w, 5.24)
    }
    assert.ok(door.active && load.body.translation().y < 3)
    close(door.sweep, -Math.PI / 2)
  }
  const sim = setup(t, [at('trapDoor', 0, 5), at('balloon', 0, 3)])
  advance(sim, 170)
  assert.equal(sim.nodes[0].active, false)
})

test('Springboard reach, length, mass and orientation affect the load at contact', (t) => {
  function shot(x, type = 'steel', length = 3.4, flip = false) {
    const board = { ...part('springboard'), length }
    if (flip) flipPart(board)
    const sim = setup(t, [board, at(type, x, 3)])
    advance(sim, 100)
    assert.ok(sim.nodes[0].active)
    return sim.loose[0].body.linvel()
  }
  const tip = shot(1)
  const reversed = shot(-1, 'steel', 3.4, true)
  close(tip.x, -reversed.x)
  close(tip.y, reversed.y)
  assert.ok(tip.y > shot(-1).y + 2)
  assert.ok(tip.y > shot(1, 'steel', 6.4).y + 1)
  assert.ok(shot(1, 'baseball').y > tip.y + 2)
})

test('A real pump stroke releases exactly one balloon at the opposite end', (t) => {
  for (const side of [-1, 1]) {
    const pump = part('bikePump')
    if (side < 0) flipPart(pump)
    const sim = setup(t, [pump, at('weight', side * -0.58, 6)])
    const [device] = sim.nodes
    let moving = false
    for (let i = 0; i < 240; i++) {
      sim.step()
      const y = device.handle.translation().y
      if (y > 1.38 && y < 2.19) moving = true
      close(y, 2.2 - (device.stroke ?? 0) * 0.83)
    }
    assert.ok(moving && device.released)
    const balloons = sim.loose.filter((piece) => piece.type === 'balloon')
    assert.equal(balloons.length, 1)
    close(balloons[0].body.translation().x, side * 0.76)
    assert.ok(balloons[0].body.linvel().y > 2)
  }
})

test('A blocked pump waits for room before releasing the balloon', (t) => {
  const sim = setup(t, [part('bikePump'), at('weight', -0.58, 6), at('wall', 1.25, 0.88)])
  advance(sim, 180)
  assert.equal(sim.nodes[0].stroke, 1)
  assert.equal(sim.loose.length, 1)
  sim.nodes[2].body.setEnabled(false)
  advance(sim, 5)
  assert.equal(sim.loose.length, 2)
})

test('Gravity pad lifts lighter loads higher and follows its local axis', (t) => {
  function speed(type, x, angle = 0) {
    const sim = setup(t, [at('gravityPad', 0, 3, angle), at(type, x, 4)])
    advance(sim, 30)
    return sim.loose[0].body.linvel()
  }
  assert.ok(speed('beach', 0).y > speed('steel', 0).y + 1)
  assert.ok(speed('beach', 1.9).y < 0)
  assert.ok(speed('beach', 0, 180).y < 0)
  const left = speed('beach', -0.5, 30)
  const right = speed('beach', 0.5, -30)
  assert.ok(left.x < -1)
  close(left.x, -right.x)
  close(left.y, right.y)
})
