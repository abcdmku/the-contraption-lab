import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Vector3 } from 'three'
import { ready, Simulation } from '../src/physics.js'
import { levels } from '../src/levels.js'
import { part, parts, size } from '../src/parts.js'
import { workshopMotion, fitBelt } from '../src/workshopMotion.js'
import { toyMotion } from '../src/toyMotion.js'

// Only texture painting needs a browser. Geometry, batching, cloning and
// animation all use the game's real Three.js code, without a WebGL context.
const noop = () => {}
const gradient = () => ({ addColorStop: noop })
function getContext() {
  return {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }),
    getImageData: () => ({ data: [] }),
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    arc: noop,
    beginPath: noop,
    fill: noop,
    fillRect: noop,
    fillText: noop,
    lineTo: noop,
    moveTo: noop,
    putImageData: noop,
    rotate: noop,
    stroke: noop,
    translate: noop,
  }
}
globalThis.document = { createElement: () => ({ getContext }) }
after(() => {
  delete globalThis.document
})
const { model, fulcrum } = await import('../src/models.js')
const { thumbnailCamera } = await import('../src/thumbnailPose.js')
const { art } = await import('../src/packs/art.js')
const { electricMotion } = await import('../src/electricMotion.js')
await ready

function makeRig(n) {
  const obj = model(n.type)
  const groups = {}
  obj.traverse((child) => {
    if (!child.name) return
    assert.ok(!groups[child.name], n.type + ' has duplicate group ' + child.name)
    groups[child.name] = child
  })
  if (n.type === 'belt') {
    obj.scale.x = (n.length || size(n.type)[0]) / size(n.type)[0]
    fitBelt(groups, n.length)
  }
  return { obj, groups }
}

function animate(sim, i, { obj, groups }) {
  const n = sim.nodes[i]
  if (art[n.type]) art[n.type].animate(n, groups, sim.time)
  else {
    workshopMotion(n, groups, sim.time, obj)
    toyMotion(n, groups, sim.time, obj)
    electricMotion(
      n,
      groups,
      sim.time,
      obj,
      sim.level.links?.some((path) => path.includes(i)),
      sim,
    )
  }
}

// Count only visible mesh transforms. Spinning an empty group, a hidden
// effect or the rigid body carrying the model must not count as animation.
function pose(obj, type) {
  obj.updateMatrixWorld()
  const meshes = new Map()
  obj.traverseVisible((mesh) => {
    if (!mesh.isMesh) return
    assert.ok(mesh.matrixWorld.elements.every(Number.isFinite), type + ' has an invalid pose')
    meshes.set(mesh, mesh.matrixWorld.clone())
  })
  return meshes
}

test('Tray previews fill the native raster without clipping, stretching or changing editor poses', () => {
  const preview = { width: 46, height: 32 }
  for (const type of Object.keys(parts)) {
    const obj = model(type)
    if (type === 'seesaw') {
      const stand = fulcrum()
      stand.position.y = -1.05
      obj.add(stand)
    }
    const camera = thumbnailCamera(type, obj, preview)
    const bounds = new Box3(),
      matrix = new Matrix4(),
      point = new Vector3()
    obj.traverseVisible((o) => {
      if (!o.isMesh) return
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(o.matrixWorld)
      const pts = o.geometry.attributes.position
      for (let i = 0; i < pts.count; i++)
        bounds.expandByPoint(point.fromBufferAttribute(pts, i).applyMatrix4(matrix))
    })
    const span = bounds.getSize(point)
    const w = (span.x * preview.width) / 2,
      h = (span.y * preview.height) / 2
    assert.ok(Math.abs(Math.max(w / 42, h / 28) - 1) < 1e-5, type)
    assert.ok(bounds.min.z >= -1 && bounds.max.z <= 1, type)
    const center = bounds.getCenter(point)
    assert.ok(Math.hypot(center.x, center.y) < 1e-5, type)
    if (['belt', 'button', 'skillet', 'poolCue', 'plank'].includes(type))
      assert.ok(h >= 14, type + ' is too thin to read')
    if (type === 'basketball') assert.ok(Math.abs(w - h) < 0.2)
  }
  assert.equal(model('toaster').getObjectByName('toasterBread').position.y, 1)
  assert.equal(model('jack').getObjectByName('lift').position.y, 0)
})

test('All models have visible geometry and their animated groups respond during play', () => {
  const pending = new Set()
  for (const type of Object.keys(parts)) {
    const { obj, groups } = makeRig(part(type))
    assert.ok(pose(obj, type).size, type + ' has no visible mesh')
    if (Object.keys(groups).length) pending.add(type)
  }
  const bumper = { fixed: [part('bumper'), part('ball', 0, 0, 0, 2)], solution: [] }
  for (const level of [...levels, bumper]) {
    const items = [...level.fixed, ...level.solution]
    // Also sample items created after play starts, such as a slice of toast.
    const sim = new Simulation(items, level)
    try {
      const rigs = new Map()
      let stop = level === bumper ? 1 : 12
      for (let tick = 0; sim.time < stop && pending.size; tick++) {
        if (tick % 12 === 0) {
          for (const [i, n] of sim.nodes.entries()) {
            if (!pending.has(n.type)) continue
            if (!rigs.has(i)) rigs.set(i, makeRig(n))
            const rig = rigs.get(i)
            animate(sim, i, rig)
            const next = pose(rig.obj, n.type)
            const prev = rig.previous
            if (
              prev &&
              (prev.size !== next.size ||
                [...next].some(([mesh, matrix]) => !prev.get(mesh)?.equals(matrix)))
            )
              pending.delete(n.type)
            rig.previous = next
          }
        }
        sim.step()
        if (sim.won) stop = Math.min(stop, sim.time + 0.5)
      }
    } finally {
      sim.dispose()
    }
  }
  assert.deepEqual([...pending], [], 'Models with animation groups that never changed on screen')
})

test('A wired fan, lamp and extended conveyor wait for power and animate once driven', () => {
  const items = [
    part('switch', -10),
    part('outlet', -8),
    part('motor', -6),
    part('fan', -1),
    { ...part('belt', 4), length: 6.8 },
    part('lamp', 10),
    part('baseball', -10, 0, 0, 2),
  ]
  const sim = new Simulation(items, {
    cables: [
      [1, 3, 'wire'],
      [2, 4, 'belt'],
      [1, 5, 'wire'],
    ],
  })
  try {
    const rigs = items.map(makeRig)
    const { blades } = rigs[3].groups
    const { tread1, roller1 } = rigs[4].groups
    const { lit } = rigs[5].groups
    function advance(ticks) {
      for (let i = 0; i < ticks; i++) sim.step()
      rigs.forEach((rig, i) => animate(sim, i, rig))
      rigs.forEach((rig) => rig.obj.updateMatrixWorld())
    }
    const start = tread1.position.x
    advance(30)
    assert.equal(lit.visible, false)
    assert.equal(Math.abs(blades.rotation.z), 0)
    assert.equal(Math.abs(roller1.rotation.z), 0)
    assert.equal(tread1.position.x, start)
    advance(108)
    assert.equal(lit.visible, true)
    assert.ok(pose(lit, 'lamp').size)
    assert.ok(Math.abs(blades.rotation.z) > 1)
    assert.ok(Math.abs(blades.matrixWorld.elements[10]) > 0.25, 'fan blades turned edge-on')
    assert.ok(roller1.rotation.z < 0)
    assert.ok(Math.abs(roller1.matrixWorld.getMaxScaleOnAxis() - 1) < 1e-6, 'stretched drum')
    const x = tread1.matrixWorld.elements[12]
    advance(6)
    const distance = tread1.matrixWorld.elements[12] - x
    assert.ok(Math.abs(distance - 4.75 * 0.05) < 1e-6, 'belt surface speed differs from the physics')
    assert.equal(makeRig(part('lamp')).groups.lit.visible, false, 'replay inherited a lit bulb')
  } finally {
    sim.dispose()
  }
})
