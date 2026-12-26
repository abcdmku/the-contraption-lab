import * as T from 'three'
import { mat as M, standard } from '../../materials.js'
import { bolt, cable, cyl, group, mesh, ring } from '../../shapes.js'
import { cuffSign, profiles, section } from './rules.js'

const glass = new T.MeshBasicMaterial({
  color: 0x8efbff,
  transparent: true,
  opacity: 0.12,
  side: T.DoubleSide,
  depthWrite: false,
})
const gold = standard(0xffcf00, 0.35, 0.24)
const enamel = standard(0x112978, 0.18, 0.27)
const stripe = standard(0x00e9f7, 0.15, 0.24)

// Sweep an open jacket around the path. Rings lie in the plane of the
// opening so the two mouths stay clear even when viewed along the bore.
function jacket(g, path) {
  const vertices = [],
    faces = []
  const around = 32
  for (const [i, p] of path.entries()) {
    for (let j = 0; j < around; j++) {
      const angle = (2 * Math.PI * j) / around
      vertices.push(...section(p, Math.cos(angle)), p[4] * Math.sin(angle))
      if (!i) continue
      const a = i * around + j,
        b = i * around + ((j + 1) % around)
      faces.push(a - around, a, b, a - around, b, b - around)
    }
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geom.setIndex(faces)
  geom.computeVertexNormals()
  mesh(g, geom, glass, 0, 0, 0).castShadow = false
}

function sleeve(g, type) {
  const path = profiles[type]
  jacket(g, path)
  for (const side of [-1, 1]) {
    const edge = path.map((p) => [...section(p, side), 0])
    cable(g, enamel, edge, 0.079)
    cable(
      g,
      stripe,
      edge.map(([x, y]) => [x, y, 0.062]),
      0.042,
    )
    // Slender highlights on both faces leave the middle clear to follow the ball.
    const line = path.map((p) => [...section(p, 0.68), side * p[4] * 0.733])
    cable(g, M.paper, line, 0.024)
  }
  for (const end of [0, path.length - 1]) {
    const [x, y, nx, ny, r] = path[end]
    const cuff = group(g, x, y)
    cuff.rotation.z = Math.atan2(ny, nx)
    const direction = cuffSign(type, end)
    cyl(cuff, gold, 0, direction * 0.128, 0, r + 0.052, 0.2, 'y', 40, r + 0.052, true)
    ring(cuff, M.brass, 0, direction * 0.079, 0, r, 0.088)
    ring(cuff, enamel, 0, direction * 0.24, 0, r + 0.023, 0.046)
    for (let i = 0; i < 8; i++) {
      const lug = group(cuff)
      lug.rotation.y = (i * Math.PI) / 4
      bolt(lug, 0, direction * 0.136, r + 0.052, 0.049)
    }
  }
  if (type === 'funnel') ring(g, M.chrome, 0, 0.69, 0, 0.88, 0.064)
  if (type === 'elbow') {
    const [x, y] = path[path.length >> 1]
    const clamp = group(g, x, y)
    clamp.rotation.z = Math.PI / 4
    ring(clamp, M.steel, 0, 0, 0, 0.895, 0.048)
  }
}

function track(g, type) {
  const path = profiles[type]
  const [metal, accent] =
    type === 'arch' ? [M.gun, gold] : type === 'bankRamp' ? [M.red, M.white] : [enamel, stripe]
  // One continuous extrusion avoids seams and keeps the underside hollow.
  const outline = new T.Shape()
  const lip = 0.13 / path[0][4]
  for (const [i, p] of path.entries()) outline[i ? 'lineTo' : 'moveTo'](...section(p, lip))
  for (const p of [...path].reverse()) outline.lineTo(...section(p, -lip))
  outline.closePath()
  const rail = new T.ExtrudeGeometry(outline, {
    depth: 1.16,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.02,
    bevelSegments: 1,
  })
  mesh(g, rail, metal, 0, 0, -0.58)
  for (const z of [-0.6, 0.6]) {
    for (const side of [-1, 1])
      cable(
        g,
        M.steel,
        path.map((p) => [...section(p, side * 0.13), z]),
        0.031,
      )
    for (let i = 0; i < path.length - 2; i += 3)
      cable(
        g,
        accent,
        path.slice(i, i + 3).map(([x, y]) => [x, y, z]),
        0.069,
        6,
      )
    for (const [x, y] of [path[0], path.at(-1)]) {
      const cap = group(g, x, y, z)
      if (z < 0) cap.rotation.y = Math.PI
      bolt(cap, 0, 0, 0, 0.089, 'z', M.brass)
    }
  }
}

export function build(g, type) {
  if (['tube', 'elbow', 'funnel'].includes(type)) sleeve(g, type)
  else track(g, type)
}

export function animate() {}
