import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part, size, rad, tilt, rampMiddle } from '../src/parts.js'
import { levels } from '../src/levels.js'
import { snapPlacement, blockedBy } from '../src/snap.js'
import { ready, Simulation } from '../src/physics.js'

const at = (type, x, y, angle = 0) => part(type, x, 0, angle, y)
function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} is not close to ${expected}`)
}

test('rails of different thicknesses meet on the upper surface, including reversed belts', () => {
  const base = Object.freeze(at('plank', 0, 2))
  const belt = Object.freeze(at('belt', 3.5, 1.75, 180))
  const result = snapPlacement(belt, [belt, base])
  close(result.x, 3.4)
  close(result.y, 1.74)
  const girder = { ...at('girder', -2, 5), length: 5.5 }
  const brick = snapPlacement(at('bricks', 2.25, 5), [girder])
  close(brick.x, 2.35)
  close(brick.y, 4.88)
})

test('sloping and vertical rails retain their orientation at the joint', () => {
  const slope = snapPlacement(at('plank', 3.25, 3.75, 30), [at('plank', 0, 3)])
  const s = Math.sin(rad(30)),
    c = Math.cos(rad(30))
  close(slope.x - 1.7 * c - 0.11 * s, 1.7)
  close(slope.y + 0.11 - 1.7 * s + 0.11 * c, 3.22)
  const pipes = snapPlacement(at('pipe', 2.1, 5.25, -90), [at('pipe', 2, 2, 90)])
  close(pipes.x, 2)
  close(pipes.y, 5.2)
  const corner = snapPlacement(at('pipe', 2, 4.5, 90), [at('plank', 0, 3)])
  close(corner.x - 0.21, 1.7)
  close(corner.y + 0.21 - 1.6, 3.22)
})

test('a ball meets an angled surface at its true radius, not at a bounding-box corner', () => {
  const plank = at('plank', 0, 3, -30)
  const ball = snapPlacement(at('ball', 0, 3.25), [plank])
  close(ball.x * 0.5 + (ball.y + 0.56 - 3.11) * Math.cos(rad(30)), 0.11 + 0.56)
  const tower = at('tower', 0, 1)
  const deck = snapPlacement(at('ball', 0, 3.75), [tower])
  const t = tilt('tower')
  close(-deck.x * Math.sin(t) + (deck.y + 0.56 - tower.y - rampMiddle('tower')) * Math.cos(t), 0.14 + 0.56)
})

test('a block on an incline rests on its low corner, or the whole face if parallel', () => {
  const support = at('girder', 0, 4, 30)
  const s = 0.5,
    c = Math.cos(rad(30))
  const block = snapPlacement(at('block', 0, 5), [support])
  close(-(block.x + 0.7) * s + (block.y - 4.22) * c, 0.22)
  const parallel = snapPlacement(at('block', 0, 4.5, -150), [support])
  close(-parallel.x * s + (parallel.y + 0.32 - 4.22) * c, 0.22 + 0.32)
})

test('no attraction to empty space, ceilings, sensors, other loose balls or unrelated parts', () => {
  const ball = at('ball', 0, 2.25)
  const plank = at('plank', 0, 2)
  assert.equal(snapPlacement(ball, [ball]), null)
  assert.equal(snapPlacement(ball, [plank], 0), null)
  assert.equal(snapPlacement(ball, [plank], 0.01), null)
  assert.equal(snapPlacement(at('ball', 0, 2.5), [plank]), null)
  assert.equal(snapPlacement(at('ball', 2, 2.25), [plank]), null)
  assert.equal(snapPlacement(at('ball', 0, 1), [plank]), null)
  assert.equal(snapPlacement(ball, [at('ball', 0, 1.125)]), null)
  assert.equal(snapPlacement(at('outlet', 0, 2.25), [plank]), null)
  assert.equal(snapPlacement(at('balloon', 0, 2.25), [plank]), null)
  const sensor = at('rollover', 0, 2.2)
  close(snapPlacement(ball, [plank, sensor]).y, 2.22)
})

test('rejects corrections that push the piece through another object or outside the board', () => {
  const moving = at('plank', 3.25, 2)
  const obstacle = at('block', 5.75, 2)
  assert.equal(snapPlacement(moving, [at('plank', 0, 2), obstacle]), null)
  assert.equal(snapPlacement(at('plank', 10.25, 2), [at('plank', 7, 2)]), null)
  assert.equal(snapPlacement(at('ball', 0, 14.875), [at('plank', 0, 14.75)]), null)
})

test('a rolling ball crosses from a conveyor onto a plank with flush running faces', async () => {
  await ready
  const belt = at('belt', -1.7, 2)
  const plank = at('plank', 1.75, 2.25)
  Object.assign(plank, snapPlacement(plank, [belt]))
  close(belt.y + size(belt.type)[1], plank.y + size(plank.type)[1])
  close(belt.x + size(belt.type)[0] / 2, plank.x - size(plank.type)[0] / 2)
  const ball = at('ball', -2.75, 2.5)
  Object.assign(ball, snapPlacement(ball, [belt, plank]))
  const sim = new Simulation([belt, plank, ball])
  try {
    const initialY = ball.y + size(ball.type)[1] / 2
    const body = sim.nodes[2].body
    for (let i = 0; i < 105; i++) {
      const x = body.translation().x
      sim.step()
      assert.ok(body.translation().x > x)
    }
    assert.ok(Math.abs(body.translation().y - initialY) < 0.005)
    assert.ok(body.translation().x > 0.5)
  } finally {
    sim.dispose()
  }
})

test('deep overlaps are flagged, but all puzzle solutions are placeable', () => {
  const weight = at('weight', -2, 7.75)
  assert.equal(blockedBy(at('weight', -2, 7.5), [weight]), weight)
  const rail = at('girder', -10, 12.5)
  assert.equal(blockedBy(at('girder', -10.25, 12.5), [rail]), rail)
  for (const level of levels) {
    const items = [...level.fixed, ...level.solution]
    for (const p of level.solution) assert.equal(blockedBy(p, items), null, level.title + ' ' + p.type)
  }
})
