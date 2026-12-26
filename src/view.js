import * as T from 'three'
import { PixelPaint, pixelSize } from './pixel.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { connections } from './circuits.js'
import { Lines } from './lines.js'
import { workshopMotion, fitBelt } from './workshopMotion.js'
import { electricMotion } from './electricMotion.js'
import { toyMotion } from './toyMotion.js'
import { art } from './packs/art.js'
import { mat as M } from './materials.js'
import { model, fulcrum } from './models.js'
import { fitRail } from './scenery.js'
import { size, offset, rad, sports } from './parts.js'
import { facing } from './orientation.js'
import { group, V } from './shapes.js'

const canvas = document.querySelector('#board')
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: true,
  powerPreference: 'high-performance',
})
const workshopPaint = new PixelPaint()
const binPaint = new PixelPaint()
const scene = new T.Scene()
function lightStudio() {
  const pmrem = new T.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.022).texture
  pmrem.dispose()
  room.dispose()
}
lightStudio()
scene.environmentIntensity = 0.37
const key = new T.DirectionalLight(0xfff3d7, 3.3)
key.position.set(-5, 8, 12)
scene.add(key)
const rim = new T.DirectionalLight(0xfffbaa, 1.8)
rim.position.set(3, 6, -6)
scene.add(rim)
scene.add(new T.HemisphereLight(0xc0dcff, 0x87567b, 0.43))
const thumbs = {}
const studio = scene.clone()
studio.environment = scene.environment
const preview = new T.WebGLRenderTarget(46, 32, { depthBuffer: false })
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
  const m = model(type)
  if (type === 'seesaw') {
    const stand = fulcrum()
    stand.position.y = -1.05
    m.add(stand)
  }
  const h = size(type)[1]
  const center = V(0, h / 2 - offset(type), 0)
  camera.position.set(
    ...(sports[type] || type === 'bounce'
      ? [0, 0, 12]
      : type === 'domino' || type === 'wall' || type === 'gate'
        ? [10, 5, 5]
        : type === 'tower' || type === 'ramp'
          ? [4, 3.8, 11]
          : type === 'crate' || type === 'bucket' || type === 'button' || type === 'spring'
            ? [3, 3, 12]
            : [0.45, 0.8, 12]),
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
  const scale = Math.max(span.x / 2, span.y / 1.4) * 1.13
  camera.left = c.x - scale
  camera.right = c.x + scale
  camera.top = c.y + 0.7 * scale
  camera.bottom = c.y - 0.7 * scale
  camera.updateProjectionMatrix()
  studio.add(m)
  binPaint.draw(renderer, studio, camera, preview)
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
key.position.set(-11, 23, 14)
scene.add(key.target)
key.target.position.y = 8
const camera = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 130)
const pieces = group(scene)
const lines = new Lines(scene)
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
  return { m, stand, anim, obj, type: p.type }
}
let links = [],
  plan = {}
export function setPieces(items, setup = {}) {
  plan = setup
  links = plan.links ?? []
  particles.clear()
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
    m.scale.x = (facing(p) * (p.length || size(p.type)[0])) / size(p.type)[0]
    if (p.type === 'belt') fitBelt(objects[i].anim, p.length)
    if (p.type === 'pipe' || p.type === 'girder') fitRail(objects[i].obj, p.length)
    if (stand) stand.position.set(p.x, m.position.y - 1.05, 0)
  })
  lines.arrange(items, connections(items, plan), links)
  updateHints()
  dirty = renderer.shadowMap.needsUpdate = true
}
export function previewLead(items, indices, tail, joining = false) {
  const points = indices.map((i) => worldPos(items[i]).setZ(1))
  if (tail) points.push(tail)
  lines.preview(points, joining ? indices[0] : null)
  dirty = true
}
const failures = new Set(),
  oldRotation = new T.Quaternion()
const burst = new T.MeshBasicMaterial({ color: 0xffe55c, toneMapped: false })
const particles = group(scene)
const sparkGeo = new T.OctahedronGeometry(0.13)
export function animate(sim, follow = -1, alpha = 1, frameTime = 1 / 60) {
  particles.clear()
  for (let i = 0; i < sim.nodes.length; i++) {
    const n = sim.nodes[i]
    if (!objects[i]) objects[i] = makePiece(n, i)
    const { m, anim: a, obj } = objects[i],
      t = sim.time,
      elapsed = t - n.pulse
    if (n.type !== 'jack') m.position.copy(n.body.translation())
    m.quaternion.copy(n.body.rotation())
    if (n.previous) {
      if (m.position.distanceToSquared(n.previous.pos) < 1) m.position.lerp(n.previous.pos, 1 - alpha)
      m.quaternion.slerp(oldRotation.copy(n.previous.rot), 1 - alpha)
    }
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
    try {
      if (art[n.type]) art[n.type].animate(n, a, t)
      else {
        workshopMotion(n, a, t, obj, sim)
        toyMotion(n, a, t, obj)
        electricMotion(
          n,
          a,
          t,
          obj,
          links.some((path) => path.includes(i)),
          sim,
        )
      }
    } catch (error) {
      if (!failures.has(n.type)) console.error('Animation error for ' + n.type, error)
      failures.add(n.type)
    }
  }
  lines.animate(sim)
  if (objects[follow]) {
    const pos = objects[follow].m.position
    focus.lerp(
      V(T.MathUtils.clamp(pos.x, -12, 12), T.MathUtils.clamp(pos.y, 0, 16), 0),
      1 - Math.exp(-34 * frameTime),
    )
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
  azimuth = 0
  elevation = 0.048
  zoom = 1
  updateCamera()
}
home()
function resize() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  renderer.setDrawingBufferSize(...pixelSize(w, h), 1)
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
export function magnify(k, x, y) {
  const next = T.MathUtils.clamp(zoom * k, 0.82, 5)
  if (next === zoom) return
  if (Number.isFinite(x) && Number.isFinite(y)) {
    // The board offset from the centre scales inversely with orthographic zoom.
    const anchor = toBoard(x, y)
    if (anchor) focus.lerp(anchor, 1 - zoom / next).clamp(V(-12, 0, 0), V(12, 16, 0))
  }
  zoom = next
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
export function pick(x, y, tolerancePixels = 0) {
  cast(x, y)
  if (dirty) pieces.updateMatrixWorld()
  for (const hit of ray.intersectObjects(objects.map((o) => o.m))) {
    let obj = hit.object
    while (obj.visible && obj.parent !== pieces) obj = obj.parent
    if (obj.visible && !hit.object.userData.effect) return obj.userData.index
  }
  if (!(tolerancePixels > 0)) return -1
  // On a miss, measure the gap to each visible silhouette in screen space.
  // An orthographic ray gives the same pixel scale at every depth.
  let best = ((tolerancePixels * (camera.top - camera.bottom)) / canvas.clientHeight) ** 2
  let nearest = -1
  const bounds = new T.Sphere()
  const a = V(),
    b = V(),
    c = V()
  for (const { m } of objects) {
    m.traverseVisible((mesh) => {
      if (!mesh.isMesh || mesh.userData.effect) return
      const { geometry, matrixWorld } = mesh
      if (!geometry.boundingSphere) geometry.computeBoundingSphere()
      bounds.copy(geometry.boundingSphere).applyMatrix4(matrixWorld)
      bounds.radius += Math.sqrt(best)
      if (!ray.ray.intersectsSphere(bounds)) return
      const pos = geometry.attributes.position,
        index = geometry.index
      const count = index?.count ?? pos.count
      for (let i = 0; i < count; i += 3) {
        a.fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(matrixWorld)
        b.fromBufferAttribute(pos, index ? index.getX(i + 1) : i + 1).applyMatrix4(matrixWorld)
        c.fromBufferAttribute(pos, index ? index.getX(i + 2) : i + 2).applyMatrix4(matrixWorld)
        const gap = Math.min(
          ray.ray.distanceSqToSegment(a, b),
          ray.ray.distanceSqToSegment(b, c),
          ray.ray.distanceSqToSegment(c, a),
        )
        if (gap <= best) {
          best = Math.max(0, gap)
          nearest = m.userData.index
        }
      }
    })
  }
  return nearest
}
export function mark(p, dragging = false, blocked = false) {
  yellow.color.setHex(blocked ? 0xff2212 : 0xffee15)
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
// Shade the guide as a two-ink halftone at the same pixel pitch as PixelPaint.
const hintMat = new T.ShaderMaterial({
  polygonOffset: true,
  polygonOffsetUnits: 4,
  vertexShader: `
    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }
  `,
  fragmentShader: `
    void main() {
      vec2 cell = floor(gl_FragCoord.xy * .5);
      float dotInk = mod(cell.x + cell.y, 2.);
      gl_FragColor = vec4(mix(vec3(1.,.52,.025),vec3(1.,1.,.6),dotInk),1.);
      #include <colorspace_fragment>
    }
  `,
})
function updateHints() {
  if (!ghost) return
  for (const frame of ghost.children) {
    frame.visible = !objects.some(
      ({ type, m }) =>
        type === frame.userData.type &&
        m.position.distanceToSquared(frame.position) < 0.0001 &&
        Math.abs(m.scale.x - frame.scale.x) < 0.001 &&
        m.quaternion.angleTo(frame.quaternion) < 0.001,
    )
  }
}
export function hint(points = []) {
  if (ghost) scene.remove(ghost)
  ghost = group(scene)
  for (const p of points) {
    const frame = group(ghost)
    frame.userData.type = p.type
    const m = model(p.type)
    if (p.type === 'pipe' || p.type === 'girder') fitRail(m, p.length)
    frame.add(m)
    m.traverse((o) => {
      if (o.isMesh) {
        o.material = hintMat
        o.castShadow = false
      }
    })
    m.position.y = p.type === 'seesaw' ? 0 : offset(p.type) - size(p.type)[1] / 2
    frame.position.copy(worldPos(p))
    frame.rotation.z = rad(p.angle)
    frame.scale.x = (facing(p) * (p.length || size(p.type)[0])) / size(p.type)[0]
  }
  updateHints()
  dirty = true
}
export function draw() {
  if (dirty) {
    workshopPaint.draw(renderer, scene, camera)
    dirty = false
  }
}
