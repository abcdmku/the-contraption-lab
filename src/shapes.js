import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mat as M } from './materials.js'
const cache = new Map()
export const PI = Math.PI,
  half = PI / 2
export const V = (...p) => new T.Vector3(...p)
function geo(key, f) {
  if (!cache.has(key)) cache.set(key, f())
  return cache.get(key)
}
export function group(parent, x = 0, y = 0, z = 0, name = '') {
  const obj = new T.Group()
  obj.position.set(x, y, z)
  obj.name = name
  parent?.add(obj)
  return obj
}
export function mesh(g, geometry, mat, x, y, z) {
  const m = new T.Mesh(geometry, mat)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
export function box(g, m, x, y, z, w, h, d, r = 0.02) {
  return mesh(
    g,
    geo('b' + [w, h, d, r], () => (r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d))),
    m,
    x,
    y,
    z,
  )
}
export function cyl(g, m, x, y, z, r, h, axis = 'y', n = 32, bottom = r, open = false) {
  const o = mesh(
    g,
    geo('c' + [r, h, n, bottom, open], () => new T.CylinderGeometry(r, bottom, h, n, 1, open)),
    m,
    x,
    y,
    z,
  )
  if (axis === 'z') o.rotation.x = half
  if (axis === 'x') o.rotation.z = -half
  return o
}
export function orb(g, m, x, y, z, r) {
  return mesh(
    g,
    geo('s' + r, () => new T.SphereGeometry(r, r < 0.15 ? 12 : 48, r < 0.15 ? 8 : 32)),
    m,
    x,
    y,
    z,
  )
}
export function ring(g, m, x, y, z, r, t, axis = 'y') {
  const o = mesh(
    g,
    geo('r' + [r, t], () => new T.TorusGeometry(r, t, 8, 56)),
    m,
    x,
    y,
    z,
  )
  if (axis === 'y') o.rotation.x = -half
  if (axis === 'x') o.rotation.y = half
  return o
}
export function rod(g, m, p, q, r, n = 10) {
  const a = V(...p),
    b = V(...q),
    c = a.clone().lerp(b, 0.5)
  const o = cyl(g, m, c.x, c.y, c.z, r, a.distanceTo(b), 'y', n)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize())
  return o
}
export function beam(g, m, p, q, w, d) {
  const a = V(...p),
    b = V(...q),
    c = a.clone().lerp(b, 0.5)
  const o = box(g, m, c.x, c.y, c.z, a.distanceTo(b), w, d, 0.025)
  o.quaternion.setFromUnitVectors(V(1, 0, 0), b.sub(a).normalize())
  return o
}
export function cable(g, m, points, r, n = 32) {
  const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)))
  return mesh(g, new T.TubeGeometry(curve, n, r, 8), m, 0, 0, 0)
}
export function plate(g, m, x, y, z, w, h, flat = false) {
  const o = mesh(
    g,
    geo('p' + [w, h], () => new T.PlaneGeometry(w, h)),
    m,
    x,
    y,
    z,
  )
  if (flat) o.rotation.x = -half
  o.castShadow = false
  return o
}
export function bolt(g, x, y, z, r = 0.09, axis = 'z', metal = M.steel) {
  const a = group(g, x, y, z)
  if (axis === 'y') a.rotation.x = -half
  if (axis === 'x') a.rotation.y = half
  cyl(a, M.gun, 0, 0, 0, r * 1.38, 0.025, 'z', 16)
  cyl(a, metal, 0, 0, 0.03, r, 0.055, 'z', 6)
  box(a, M.iron, 0, 0, 0.059, r * 1.42, 0.021, 0.006, 0).rotation.z = 0.62
}
export function target(g, x, y, z, r) {
  for (let i = 0; i < 5; i++)
    cyl(g, i % 2 ? M.red : M.white, x, y, z + i * 0.007, r * (5 - i) * 0.2, 0.024, 'z', 48)
}
export function arrow(g, x, y, z, s, material = M.white) {
  for (const sign of [-1, 1])
    box(g, material, x, y, z + sign * s * 0.216, s * 0.54, 0.012, s * 0.17, 0.003).rotation.y = sign * 0.95
}
// Batch the static surfaces of each model. Named groups keep their own transform for animation.
export function batch(root) {
  const byMat = new Map()
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const visit = (node) => {
    for (const child of [...node.children]) {
      if (child.name) {
        batch(child)
        root.attach(child)
        continue
      }
      if (!child.isMesh) {
        visit(child)
        continue
      }
      const key = child.material.uuid + child.castShadow
      if (!byMat.has(key)) byMat.set(key, [])
      const geom = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone()
      geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, child.matrixWorld))
      byMat.get(key).push({ geom, child })
    }
  }
  visit(root)
  root.remove(...root.children.filter((c) => !c.name))
  for (const arr of byMat.values()) {
    const { child } = arr[0]
    const merged = mesh(root, mergeGeometries(arr.map((a) => a.geom)), child.material, 0, 0, 0)
    merged.castShadow = child.castShadow
    for (const a of arr) a.geom.dispose()
  }
  return root
}
