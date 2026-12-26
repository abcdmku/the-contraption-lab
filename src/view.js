import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { connections } from './circuits.js'
import { setJackHeight } from './mechanical.js'
import { mat as M } from './materials.js'
import { model, fulcrum } from './models.js'
import { size, offset, rad } from './parts.js'
import { group, plate, V } from './shapes.js'

const canvas = document.querySelector('#board')
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.94
const scene = new T.Scene()
function lightStudio() {
  const pmrem = new T.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.022).texture
  pmrem.dispose()
  room.dispose()
}
lightStudio()
scene.environmentIntensity = 0.67
const key = new T.DirectionalLight(0xffedd3, 2.54)
key.position.set(-5, 8, 12)
scene.add(key)
const rim = new T.DirectionalLight(0xffedc4, 1.46)
rim.position.set(3, 6, -6)
scene.add(rim)
scene.add(new T.HemisphereLight(0xe1f3ff, 0x907a8a, 0.72))
const thumbs = {}
const studio = scene.clone()
studio.environment = scene.environment
const preview = new T.WebGLRenderTarget(200, 140, { samples: 4 })
preview.texture.colorSpace = T.SRGBColorSpace
const stamp = document.createElement('canvas')
stamp.width = preview.width
stamp.height = preview.height
const ctx = stamp.getContext('2d')
const pixels = new Uint8Array(preview.width * preview.height * 4)
const imageData = ctx.createImageData(preview.width, preview.height)
export function thumbnail(type) {
  if (thumbs[type]) return thumbs[type]
  if (renderer.getContext().isContextLost()) return ''
  renderer.shadowMap.enabled = false
  const camera = new T.OrthographicCamera(-1, 1, 0.7, -0.7, 0.1, 50)
  renderer.setRenderTarget(preview)
  const m = model(type)
  const [w, h, d] = size(type)
  const center = V(0, h / 2 - offset(type), 0)
  camera.position.set(
    ...(type === 'fan' || type === 'domino' || type === 'wall' || type === 'gate'
      ? [10, 5, 5]
      : type === 'tower' || type === 'ramp'
        ? [4, 3.8, 11]
        : [5, 6, 11]),
  )
  camera.lookAt(center)
  camera.updateMatrixWorld()
  // Center the cropped model in each parts drawer.
  const bounds = new T.Box3()
  m.traverseVisible((o) => {
    if (!o.isMesh) return
    o.updateWorldMatrix(true, false)
    const matrix = new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld)
    const pts = o.geometry.attributes.position
    const v = V()
    for (let i = 0; i < pts.count; i++)
      bounds.expandByPoint(v.fromBufferAttribute(pts, i).applyMatrix4(matrix))
  })
  const span = bounds.getSize(V()),
    c = bounds.getCenter(V())
  const scale = Math.max(span.x / 2, span.y / 1.4) * 1.086
  camera.left = c.x - scale
  camera.right = c.x + scale
  camera.top = c.y + 0.7 * scale
  camera.bottom = c.y - 0.7 * scale
  camera.updateProjectionMatrix()
  studio.add(m)
  renderer.render(studio, camera)
  renderer.readRenderTargetPixels(preview, 0, 0, preview.width, preview.height, pixels)
  const stride = 4 * preview.width
  for (let i = 0; i < preview.height; i++)
    imageData.data.set(pixels.subarray(i * stride, (i + 1) * stride), (preview.height - i - 1) * stride)
  ctx.putImageData(imageData, 0, 0)
  thumbs[type] = stamp.toDataURL()
  studio.remove(m)
  renderer.setRenderTarget(null)
  renderer.shadowMap.enabled = true
  dirty = renderer.shadowMap.needsUpdate = true
  return thumbs[type]
}
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
key.castShadow = true
Object.assign(key.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 0.3, far: 34 })
key.shadow.mapSize.set(2048, 2048)
key.shadow.bias = -0.00018
key.shadow.normalBias = 0.018
key.shadow.radius = 4
renderer.shadowMap.autoUpdate = false
key.position.set(-3.5, 13.5, 18)
scene.add(key.target)
key.target.position.y = 8
const back = plate(scene, new T.ShadowMaterial({ opacity: 0.22, color: 0x13265e }), 0, 8, -1.03, 150, 120)
back.castShadow = false
const camera = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 130)
const pieces = group(scene),
  wires = group(scene),
  ropes = group(scene)
const ray = new T.Raycaster()
const yellow = new T.LineBasicMaterial({
  color: 0xffee15,
  toneMapped: false,
  depthTest: false,
  transparent: true,
})
const line = new T.BufferGeometry().setFromPoints([
  V(-0.5, -0.5, 0),
  V(0.5, -0.5, 0),
  V(0.5, 0.5, 0),
  V(-0.5, 0.5, 0),
])
const cursor = new T.LineLoop(line, yellow)
cursor.renderOrder = 500
cursor.visible = false
scene.add(cursor)
const grid = new T.GridHelper(24, 48, 0xffffff, 0xe5edff)
grid.rotation.x = Math.PI / 2
grid.position.set(0, 8, -0.91)
grid.material.transparent = true
grid.material.opacity = 0.19
grid.visible = false
scene.add(grid)
let objects = [],
  ghost,
  azimuth,
  elevation,
  zoom,
  focus,
  dirty = true
const cordGeo = new T.CylinderGeometry(1, 1, 1, 8)
function cord(parent, a, b, r = 0.038, m = M.rubber) {
  const pos = V().copy(a),
    dir = V().subVectors(b, a)
  const line = new T.Mesh(cordGeo, m)
  line.position.copy(pos.lerp(b, 0.5))
  line.scale.set(r, dir.length(), r)
  line.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
  parent.add(line)
}
function cords(lines) {
  ropes.clear()
  for (const points of lines)
    for (let i = 1; i < points.length; i++) cord(ropes, points[i - 1], points[i], 0.036, M.brass)
}
function makePiece(p, i) {
  const m = group(pieces)
  const obj = model(p.type)
  const [w, h] = size(p.type)
  obj.position.y = offset(p.type) - h / 2
  if (p.type === 'seesaw') obj.position.y = 0
  m.add(obj)
  m.userData.index = i
  const stand = p.type === 'seesaw' ? fulcrum() : null
  if (stand) pieces.add(stand)
  const anim = {}
  obj.traverse((o) => {
    if (o.name) anim[o.name] = o
  })
  return { m, stand, anim, obj }
}
let links = []
export function setPieces(items, paths = []) {
  links = paths
  pieces.clear()
  objects = items.map(makePiece)
  arrange(items)
}
const worldPos = (p) => V(p.x, p.y + size(p.type)[1] / 2, 0)
export function arrange(items) {
  items.forEach((p, i) => {
    const { m, stand } = objects[i]
    m.position.copy(worldPos(p))
    m.rotation.z = rad(p.angle)
    m.scale.x = (p.length || size(p.type)[0]) / size(p.type)[0]
    if (stand) stand.position.set(p.x, m.position.y - 1.05, 0)
  })
  wires.clear()
  for (const { from, to, kind } of connections(items)) {
    if (kind !== 'wire' && kind !== 'belt') continue
    const a = worldPos(items[from]),
      b = worldPos(items[to])
    if (kind === 'belt') {
      if (items[from].type === 'gear' && items[to].type === 'gear') continue
      const v = V(a.y - b.y, b.x - a.x, 0)
        .normalize()
        .multiplyScalar(0.22)
      a.z = b.z = 0.28
      cord(wires, a.add(v), b.add(v), 0.026)
      cord(wires, a.addScaledVector(v, -2), b.addScaledVector(v, -2), 0.026)
    } else {
      a.z = b.z = -0.14
      const m = a.clone().lerp(b, 0.5)
      m.y -= 0.24
      cord(wires, a, m)
      cord(wires, m, b)
    }
  }
  cords(links.map((path) => path.map((i) => worldPos(items[i]).setZ(0.65))))
  dirty = renderer.shadowMap.needsUpdate = true
}
const burst = new T.MeshBasicMaterial({ color: 0xffe55c, toneMapped: false })
const particles = group(scene)
const sparkGeo = new T.OctahedronGeometry(0.13)
export function animate(sim, follow = -1) {
  particles.clear()
  for (let i = 0; i < sim.nodes.length; i++) {
    const n = sim.nodes[i]
    if (!objects[i]) objects[i] = makePiece(n, i)
    const { m, anim: a, obj } = objects[i],
      t = sim.time,
      elapsed = t - n.pulse
    if (n.type !== 'jack') m.position.copy(n.body.translation())
    else setJackHeight(obj, n.extension || 0)
    m.quaternion.copy(n.body.rotation())
    m.visible = !n.spent
    if (n.spent && elapsed < 0.55) {
      for (let i = 0; i < 24; i++) {
        const o = new T.Mesh(sparkGeo, i % 3 === 0 ? M.red : burst),
          angle = i * 2.4
        o.position
          .copy(m.position)
          .add(V(Math.cos(angle), Math.sin(angle), 0.4).multiplyScalar(elapsed * (3 + (i % 5))))
        o.scale.setScalar(1.7 - elapsed * 3)
        particles.add(o)
      }
    }
    if (a.blades) a.blades.rotation.z = t * 21
    if (a.prop) a.prop.rotation.x = t * 32
    if (a.springtop) a.springtop.position.y = -0.18 * Math.max(0, 1 - elapsed * 7)
    if (a.mat) a.mat.position.y = -0.08 * Math.max(0, 1 - elapsed * 8)
    if (a.wheel && (n.active || links.some((path) => path.includes(i)))) a.wheel.rotation.z = t * 4
    if (a.lit) a.lit.visible = n.active
    if (a.whisk && n.active) a.whisk.rotation.y = t * 19
    if (a.lever && n.active) a.lever.rotation.z = -Math.PI / 2
    if (a.pulley && n.active) a.pulley.rotation.z = t * 9
    if (n.type === 'button' && n.active) m.scale.y = 0.33
  }
  if (sim.rig.ropes.length) cords(sim.rig.lines())
  if (objects[follow]) {
    const pos = objects[follow].m.position
    focus.lerp(V(T.MathUtils.clamp(pos.x, -12, 12), T.MathUtils.clamp(pos.y, 0, 16), 0), 0.46)
    updateCamera()
  }
  dirty = renderer.shadowMap.needsUpdate = true
}
function updateCamera() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const span = Math.max((24.24 * h) / w, 16.16) / zoom
  camera.top = span * 0.5
  camera.bottom = -camera.top
  camera.right = (camera.top * w) / h
  camera.left = -camera.right
  const dir = V(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  )
  camera.position.copy(focus).addScaledVector(dir, 45)
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  dirty = true
}
export function home() {
  focus = V(0, 8, 0)
  azimuth = -0.052
  elevation = 0.104
  zoom = 1
  updateCamera()
}
home()
function resize() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  renderer.setDrawingBufferSize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(3000000 / (w * h))))
  updateCamera()
}
resize()
new ResizeObserver(resize).observe(canvas)
canvas.addEventListener('webglcontextrestored', () => {
  lightStudio()
  studio.environment = scene.environment
  key.shadow.map = null
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  resize()
})
export function orbit(dx, dy) {
  azimuth = T.MathUtils.clamp(azimuth - dx * 0.007, -1.26, 1.26)
  elevation = T.MathUtils.clamp(elevation + dy * 0.006, -1.08, 1.08)
  updateCamera()
}
export function pan(dx, dy) {
  const k = (camera.top * 2) / canvas.clientHeight
  focus.x -= (k * dx) / Math.cos(azimuth)
  focus.y += (k * dy) / Math.cos(elevation)
  focus.clamp(V(-12, 0, 0), V(12, 16, 0))
  updateCamera()
}
export function magnify(k) {
  zoom = T.MathUtils.clamp(zoom * k, 0.82, 5)
  updateCamera()
}
export function follow(p) {
  focus.copy(worldPos(p))
  zoom = 2.1
  updateCamera()
}
function cast(x, y) {
  const b = canvas.getBoundingClientRect()
  ray.setFromCamera({ x: ((x - b.x) / b.width) * 2 - 1, y: 1 - ((y - b.y) / b.height) * 2 }, camera)
}
export function toBoard(x, y) {
  cast(x, y)
  return ray.ray.intersectPlane(new T.Plane(V(0, 0, 1), 0), V())
}
export function pick(x, y) {
  cast(x, y)
  for (const hit of ray.intersectObjects(objects.map((o) => o.m))) {
    let obj = hit.object
    while (obj.visible && obj.parent !== pieces) obj = obj.parent
    if (obj.visible) return obj.userData.index
  }
  return -1
}
export function mark(p, dragging = false) {
  cursor.visible = !!p
  grid.visible = !!p && dragging
  if (p) {
    const [w, h] = size(p.type)
    cursor.scale.set((p.length || w) + 0.12, h + 0.12, 1)
    cursor.position.copy(worldPos(p))
    cursor.rotation.z = rad(p.angle)
  }
  dirty = true
}
const hintMat = new T.MeshBasicMaterial({
  color: 0xffed5a,
  transparent: true,
  opacity: 0.49,
  depthWrite: false,
  toneMapped: false,
})
export function hint(points = []) {
  if (ghost) scene.remove(ghost)
  ghost = group(scene)
  for (const p of points) {
    const frame = group(ghost)
    const m = model(p.type)
    frame.add(m)
    m.traverse((o) => {
      if (o.isMesh) {
        o.material = hintMat
        o.castShadow = false
      }
    })
    m.position.y = offset(p.type) - size(p.type)[1] / 2
    frame.position.copy(worldPos(p))
    frame.rotation.z = rad(p.angle)
    frame.scale.x = (p.length || size(p.type)[0]) / size(p.type)[0]
  }
  dirty = true
}
export function draw() {
  if (dirty) {
    renderer.render(scene, camera)
    dirty = false
  }
}
