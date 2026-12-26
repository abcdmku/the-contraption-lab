import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part, size } from '../src/parts.js'
import { flipPart } from '../src/orientation.js'

await ready

function run(items, inspect) {
  const sim = new Simulation(items)
  try {
    return inspect(sim)
  } finally {
    sim.dispose()
  }
}

function close(a, b) {
  assert.ok(Math.abs(a - b) < 0.001, a + ' differs from ' + b)
}

function toss({ flipped = false, angle = 0, type = 'egg', vx = 0, down = 5 } = {}) {
  const pan = part('skillet', 0, 0, angle, 4)
  if (flipped) flipPart(pan)
  return run([pan], (sim) => {
    const n = sim.nodes[0]
    const height = 0.19 + size(type)[1] / 2
    const item = sim.spawn(type, -height * n.s, 4.24 + height * n.c, vx, -down)
    sim.step()
    assert.equal(n.active, true)
    const { x, y } = item.body.linvel()
    return { x, y, spin: item.body.angvel().z }
  })
}

test('A mirrored tilted skillet reverses the toss and its spin', () => {
  const a = toss({ angle: 15 }),
    b = toss({ angle: 15, flipped: true })
  assert.ok(a.x > 0 && a.y > 0 && a.spin < 0)
  close(a.x, -b.x)
  close(a.y, b.y)
  close(a.spin, -b.spin)
})

test('The pan responds to load, tangential momentum and impact speed', () => {
  const light = toss(),
    heavy = toss({ type: 'steel' })
  assert.ok(light.x > heavy.x && light.y > heavy.y)
  assert.ok(toss({ vx: 4 }).x > light.x)
  assert.ok(toss({ down: 14 }).y > light.y)
})

test('Landing on the handle does not fry an egg', () => {
  for (const side of [1, -1]) {
    const pan = part('skillet')
    if (side < 0) flipPart(pan)
    run([pan, part('egg', -side * 1.1, 0, 0, 2)], (sim) => {
      for (let i = 0; i < 120; i++) sim.step()
      assert.equal(sim.nodes[1].active, false)
      close(sim.nodes[1].body.translation().y, 0.805)
    })
  }
})

test('The kettle lid triggers steam from the spout on its mirrored side', () => {
  for (const side of [1, -1]) {
    const kettle = part('kettle')
    if (side < 0) flipPart(kettle)
    run([kettle, part('egg', -side * 0.6, 0, 0, 1.66), part('beach', side * 0.854, 0, 0, 2)], (sim) => {
      for (let i = 0; i < 24; i++) sim.step()
      assert.ok(sim.nodes[0].active)
      assert.ok(sim.nodes[2].body.linvel().y > 5)
      assert.ok(sim.nodes[1].body.linvel().y < 1)
    })
  }
})

test('A glancing steam jet spins a beach ball and cannot lift steel', () => {
  function steam(type, side) {
    const kettle = part('kettle')
    if (side < 0) flipPart(kettle)
    return run([kettle, part(type, side * 1.25, 0, 0, 2.3)], (sim) => {
      sim.nodes[0].active = true
      sim.step()
      const body = sim.nodes[1].body
      return { speed: body.linvel().y, spin: body.angvel().z }
    })
  }
  const light = steam('beach', 1)
  assert.ok(light.speed > 0 && light.spin < 0)
  assert.ok(steam('steel', 1).speed < 0)
  close(light.spin, -steam('beach', -1).spin)
})

test('Flipping a tilted pump mirrors its nozzle and launch vector', () => {
  function shot(side) {
    const pump = part('waterPump', 0, 0, 30, 4)
    if (side < 0) flipPart(pump)
    return run([pump, part('outlet', -side * 2, 0, 0, 4)], (sim) => {
      sim.nodes[1].active = true
      for (let i = 0; i < 30; i++) sim.step()
      const drop = sim.loose[0].body
      return { p: drop.translation(), v: drop.linvel() }
    })
  }
  const a = shot(1),
    b = shot(-1)
  assert.ok(a.v.x > 5 && a.v.y > 2)
  close(a.p.x, -b.p.x)
  close(a.p.y, b.p.y)
  close(a.v.x, -b.v.x)
  close(a.v.y, b.v.y)
})

test('A splash deflects off the wheel, which coasts and slows between hits', () => {
  function splash(side, speed) {
    const wheel = part('waterWheel')
    if (side < 0) flipPart(wheel)
    return run([wheel], (sim) => {
      const n = sim.nodes[0]
      const drop = sim.spawn('waterDrop', 0, 2.54, 0, -speed)
      sim.step()
      const spin = n.spin,
        vx = drop.body.linvel().x
      assert.ok(n.active && spin < 0)
      for (let i = 0; i < 60; i++) sim.step()
      assert.ok(n.wheelAngle < 0 && Math.abs(n.spin) < Math.abs(spin))
      return { spin, vx }
    })
  }
  const a = splash(1, 6),
    b = splash(-1, 6)
  assert.ok(Math.abs(a.vx) > 0.1)
  close(a.vx, -b.vx)
  assert.ok(Math.abs(splash(1, 10).spin) > Math.abs(a.spin))
})

test('Drops have to approach the soil to water a plant', () => {
  for (const vy of [6, -6]) {
    run([part('flowerPot')], (sim) => {
      const drop = sim.spawn('waterDrop', 0, 1.18, 0, vy)
      sim.step()
      assert.equal(sim.nodes[0].active, vy < 0)
      assert.equal(drop.spent, vy < 0)
    })
  }
})
