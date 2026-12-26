import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { part as p } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'
import { ropeLine } from '../src/rope.js'
import { dt, ready, Simulation } from '../src/physics.js'

await ready

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' differs from ' + b)
function setup(t, path, reverse = false) {
  const link = path.map((_, i) => i)
  const sim = new Simulation(path, { links: [reverse ? link.reverse() : link] })
  t.after(() => sim.dispose())
  return sim
}

test('A centred rope uses the opposite seesaw eyelet after a flip and reverses the torque', (t) => {
  for (const sign of [1, -1]) {
    const board = p('seesaw', 0, 0, 0, 8)
    if (sign < 0) flipPart(board)
    const sim = setup(t, [board, p('weight', 0, 0, 0, 1)])
    close(sim.rig.lines()[0][0].x, -2.12 * sign)
    for (let i = 0; i < 20; i++) sim.step()
    assert.ok(sim.nodes[0].body.angvel().z * sign > 0.4)
  }
})

test('The physical line attaches at rotated weight hooks and balloon knots in both poses', (t) => {
  const path = [p('weight', -2, 0, 90, 2), p('balloon', 2, 0, -90, 10)]
  for (const sign of [1, -1]) {
    const sim = setup(t, path)
    for (const points of [ropeLine(path), sim.rig.lines()[0]]) {
      close(points[0].x, -2 - 0.43 * sign)
      close(points[0].y, 2.55)
      close(points.at(-1).x, 2 - 0.76 * sign)
      close(points.at(-1).y, 10.62)
    }
    path.forEach(flipPart)
  }
})

test('Pulley tension follows the visible tangent, rotates hooks and turns wheels in either tie order', (t) => {
  const path = [
    p('weight', -3, 0, 0, 3),
    p('pulley', -3, 0, 0, 10),
    p('pulley', 3, 0, 0, 10),
    p('weight', 3, 0, 0, 3),
  ]
  let previous
  for (const reverse of [false, true]) {
    const sim = setup(t, path, reverse)
    const [first, left, right, last] = sim.nodes
    first.body.setLinvel({ x: 0, y: -2, z: 0 }, true)
    sim.rig.step(dt)
    const points = sim.rig.lines()[0]
    if (reverse) points.reverse()
    const a = points.at(-1),
      b = points.at(-2)
    const v = last.body.linvel()
    assert.ok(v.x > 0 && v.y > 0)
    close(v.x / v.y, (b.x - a.x) / (b.y - a.y))
    assert.ok(first.body.angvel().z > 0 && last.body.angvel().z < 0)
    for (let i = 0; i < 18; i++) sim.step()
    const angle = sim.rig.wheelAngle(left)
    assert.ok(angle > 0.3)
    close(angle, sim.rig.wheelAngle(right))
    if (reverse) close(angle, previous)
    previous = angle
  }
})

async function createLines() {
  // Only texture initialization needs a canvas. Inspect the actual Three.js
  // paths rather than recomputing endpoint transforms in the test.
  const noop = () => {}
  const context = {
    createLinearGradient: () => ({ addColorStop: noop }),
    getImageData: () => ({ data: [] }),
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    putImageData: noop,
  }
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  const { Lines } = await import('../src/lines.js')
  delete globalThis.document
  return new Lines(new Scene())
}

test('Rotated and mirrored leads land on the outlet, mixer and motor axle', async () => {
  const lines = await createLines()
  const outlet = p('outlet', 0, 0, 90, 3),
    mixer = p('mixer', 5, 0, 0, 3)
  const motor = p('motor', -5, 0, 90, 3),
    pulley = p('pulley', -1, 0, 0, 3)
  for (const sign of [1, -1]) {
    if (sign < 0) [outlet, mixer, motor].forEach(flipPart)
    lines.arrange(
      [outlet, mixer, motor, pulley],
      [
        { from: 0, to: 1, kind: 'wire' },
        { from: 2, to: 3, kind: 'belt' },
      ],
    )
    const [wire, belt] = lines.paths
    close(wire.spans[0].a.x, 0.299)
    close(wire.spans[0].a.y, 3.675 + 0.166)
    close(wire.spans.at(-1).b.x, 5 - 0.52 * sign)
    close(wire.spans.at(-1).b.y, 3.243)
    const start = belt.spans[0].a
    close(Math.hypot(start.x - (-5 - 0.105 * sign), start.y - (3.775 - 0.49)), 0.404)
  }
})

test('A motor belt wraps the closer conveyor drum after resizing, rotating and flipping', async () => {
  const lines = await createLines()
  // The conveyor is centred at (0, 8) and slopes at 30 degrees. Mirror its
  // whole layout in X and place the motor beyond each of the two ends.
  for (const length of [0.5, 3.4, 6.8, 19]) {
    const conveyor = { ...p('belt', 0, 0, 30, 7.76), length }
    for (const sign of [1, -1]) {
      if (sign < 0) flipPart(conveyor)
      for (const side of [-1, 1]) {
        const dx = side * sign * Math.cos(Math.PI / 6)
        const dy = side * 0.5
        const motor = p('motor', dx * 12, 0, 0, 8 + dy * 12 - 0.775)
        lines.arrange([motor, conveyor], [{ from: 0, to: 1, kind: 'belt' }])
        const scale = length === 0.5 ? 0.5 / 0.92 : 1
        const offset = length / 2 - 0.22 * scale
        const arc = lines.paths[0].spans.map((span) => span.a).filter((p) => p.z === 0.866)
        assert.ok(arc.length >= 3)
        for (const point of arc)
          close(Math.hypot(point.x - dx * offset, point.y - 8 - dy * offset), 0.164 * scale)
      }
    }
  }
})
