import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part, size } from '../src/parts.js'
import { dt, ready, Simulation } from '../src/physics.js'
import { flipPart } from '../src/orientation.js'
import { segmentLimit } from '../src/packs/optics/rules.js'

await ready

const center = (type, x, y, angle = 0) => part(type, x, 0, angle, y - size(type)[1] / 2)
const lasers = ['laser', 'greenLaser', 'blueLaser']
const filters = ['redFilter', 'greenFilter', 'blueFilter']

function run(t, items, ticks = 180) {
  const sim = new Simulation(items)
  t.after(() => sim.dispose())
  for (let i = 0; i < ticks; i++) sim.step()
  return sim.nodes
}

test('Every laser crosses the board in under a tenth of a second, including a filter', (t) => {
  for (const [i, type] of lasers.entries()) {
    const sim = new Simulation([
      center(type, -11, 8),
      center(filters[i], 0, 8, 90),
      center('photocell', 11, 8),
    ])
    t.after(() => sim.dispose())
    const [source, filter, target] = sim.nodes
    sim.step()
    sim.step()
    assert.ok(source.active && source.rays[0].length > 0 && !target.active)
    while (sim.time + dt < 0.1) sim.step()
    assert.ok(filter.active && target.active, type)
    assert.ok(source.activatedAt < filter.activatedAt && filter.activatedAt < target.activatedAt)
  }
})

test('a mirror sounds once per beam arrival and again when a falling blocker clears', (t) => {
  const flashes = []
  const sim = new Simulation(
    [center('laser', -9, 8), center('ball', -4, 10), center('mirror', 0, 8, 45)],
    {},
    (name, volume, x, type) => {
      if (type === 'mirror' && name === 'spark') flashes.push(sim.time)
    },
  )
  t.after(() => sim.dispose())
  for (let i = 0; i < 180; i++) sim.step()
  assert.equal(flashes.length, 2)
  assert.ok(flashes[0] < 0.05 && flashes[1] > 0.6)
})

test('Only matching laser and filter pairs light the cell', (t) => {
  for (const [i, source] of lasers.entries()) {
    for (const [j, filter] of filters.entries()) {
      const [emitter, pane, cell] = run(t, [
        center(source, -8, 5),
        center(filter, 0, 5, 90),
        center('photocell', 8, 5),
      ])
      assert.equal(pane.active, i === j, source + ' through ' + filter)
      assert.equal(cell.active, i === j)
      assert.equal(emitter.rays.length, i === j ? 2 : 1)
    }
  }
})

test('A filter needs a clear crossing through the glass, not an edge or end cap', (t) => {
  for (const [height, angle] of [
    [5, 0],
    [6.15, 90],
  ]) {
    const [, pane, cell] = run(t, [
      center('blueLaser', -8, 5),
      center('blueFilter', 0, height, angle),
      center('photocell', 8, 5),
    ])
    assert.equal(pane.active, false)
    assert.equal(cell.active, false)
  }
})

test('Splitting and reflecting a beam preserve its color on both branches', (t) => {
  const [source, , , , , above, ahead] = run(t, [
    center('greenLaser', -8, 5),
    center('beamSplitter', -2, 5, 45),
    center('mirror', -2, 12, 45),
    center('greenFilter', 2, 12, 90),
    center('redFilter', 2, 5, 90),
    center('photocell', 6, 12),
    center('photocell', 6, 5),
  ])
  assert.ok(above.active)
  assert.equal(ahead.active, false)
  assert.ok(source.rays.length <= segmentLimit)
})

test('A prism bends each color differently and the blue ray reflects inside the glass', (t) => {
  const paths = lasers.map((type) => {
    const [laser] = run(t, [center(type, -9, 12), center('prism', -3, 12)])
    for (const [i, ray] of laser.rays.entries()) {
      assert.ok(Math.abs(Math.hypot(ray.u, ray.v) - 1) < 1e-5)
      if (!i) continue
      const prev = laser.rays[i - 1]
      assert.ok(Math.abs(ray.x - (prev.x + prev.length * prev.u)) < 1e-5)
      assert.ok(Math.abs(ray.y - (prev.y + prev.length * prev.v)) < 1e-5)
      assert.ok(Math.abs(ray.travel - prev.travel - prev.length) < 1e-5)
    }
    return laser.rays
  })
  assert.deepEqual(
    paths.map((rays) => rays.length),
    [3, 3, 4],
  )
  const [red, green, blue] = paths.map((rays) => rays.at(-1))
  assert.ok(red.u > green.u && green.u > 0 && blue.u < 0)
  assert.ok(red.v < 0 && red.v > green.v && green.v > blue.v)
})

test('Turning the prism upside down bends the beam up, and Flip mirrors this path', (t) => {
  const up = [center('laser', -9, 5), center('prism', -3, 5, 180), center('photocell', 6, 9)]
  for (const sign of [1, -1]) {
    const [laser, , cell] = run(t, up)
    const outgoing = laser.rays.at(-1)
    assert.ok(cell.active)
    assert.ok(sign * outgoing.u > 0 && outgoing.v > 0)
    for (const p of up) {
      p.x *= -1
      flipPart(p)
    }
  }
})
