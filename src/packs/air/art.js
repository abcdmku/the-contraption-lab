import * as T from 'three'
import { mat as M, standard } from '../../materials.js'
import { PI, half, group, mesh, orb, cyl, box, ring, bolt, rod, cable } from '../../shapes.js'

// Filled on both sides so the folded paper reads from the orbit camera.
const fabrics = [0xed2418, 0xffbd17, 0x0074dc, 0x36b04d, 0xfffbed, 0x96bce7].map((c) =>
  standard(c, 0.09, 0.36, { side: T.DoubleSide }),
)
function triangle(g, m, a, b, c) {
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3))
  geom.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2))
  geom.computeVertexNormals()
  mesh(g, geom, m, 0, 0, 0)
}
function pinwheel(g) {
  box(g, M.jade, 0, 0.11, 0, 1.02, 0.22, 0.57, 0.06)
  cyl(g, M.brass, 0, 0.71, -0.13, 0.083, 1.18)
  for (const x of [-0.37, 0.37]) bolt(g, x, 0.11, 0.285, 0.044)
  const spool = group(g, 0, 1.24, 0, 'airSpool')
  for (let i = 0; i < 4; i++) {
    const a = group(spool)
    a.rotation.z = i * half
    const folded = [-0.23, 0.49, -0.045],
      tip = [-0.35, 0.815, 0.01],
      outer = [0.34, 0.62, 0.07]
    const crease = [0.13, 0.41, 0.26],
      center = [0, 0, 0.09]
    triangle(a, fabrics[i], center, folded, tip)
    triangle(a, fabrics[i], center, tip, crease)
    triangle(a, fabrics[i], crease, tip, outer)
    triangle(a, fabrics[i], center, crease, outer)
    triangle(a, fabrics[4], center, outer, [0.23, 0.47, 0.12])
    rod(a, M.white, tip, outer, 0.012)
  }
  cyl(g, M.brass, 0, 1.24, 0.12, 0.16, 0.29, 'z')
  orb(g, M.red, 0, 1.24, 0.268, 0.12)
  const light = group(g, 0, 0.11, 0.29, 'airIndicator')
  box(light, M.lime, 0, 0, 0, 0.44, 0.104, 0.08)
  light.visible = false
}
function bellows(g) {
  box(g, M.walnut, -0.32, 0.08, 0, 1.76, 0.16, 0.98, 0.037)
  box(g, M.brass, 0.49, 0.55, 0, 0.18, 0.51, 0.47)
  cyl(g, M.brass, 0.82, 0.56, 0, 0.117, 0.72, 'x', 20, 0.227)
  for (const x of [0.67, 1.139]) ring(g, M.copper, x, 0.56, 0, x < 1 ? 0.196 : 0.125, 0.039, 'x')
  for (const x of [-1, 0.31]) bolt(g, x, 0.079, 0.49, 0.04)
  const leather = group(g, -0.32, 0.16, 0, 'airLeather')
  box(leather, M.walnut, 0, 0.39, 0, 1.37, 0.78, 0.65, 0.05)
  for (let i = 0; i < 4; i++) {
    box(leather, M.red, 0, 0.096 + 0.195 * i, 0, 1.568, 0.153, 0.84, 0.07)
    box(leather, M.copper, 0, 0.14 + 0.195 * i, 0.425, 1.475, 0.029, 0.032, 0.01)
  }
  const press = group(g, -0.32, 1.026, 0, 'airPress')
  box(press, M.honey, 0, 0, 0, 1.76, 0.188, 0.98, 0.037)
  for (const x of [-0.66, 0.66]) bolt(press, x, 0, 0.49, 0.05)
  const air = group(g, 1.2, 0.56, 0, 'airGust')
  air.visible = false
  for (let i = -1; i <= 1; i++)
    cable(
      air,
      M.white,
      [
        [0, i * 0.046, 0],
        [0.4, i * 0.09, 0],
        [0.82, i * 0.17, 0],
        [1.28 - Math.abs(i) * 0.24, i * 0.32, 0],
      ],
      0.028,
      8,
    )
}
function glider(g) {
  const nose = [0.875, -0.04, 0],
    keel = [-0.7, -0.284, 0]
  for (const side of [-1, 1]) {
    const root = [-0.716, 0.055, 0.08 * side]
    triangle(g, fabrics[5], nose, root, keel)
    const wing = group(g, 0, 0, 0, side === 1 ? 'airStarboard' : 'airPort')
    const tail = [-0.875, 0.255, 0.64 * side]
    triangle(wing, fabrics[4], nose, root, tail)
    triangle(
      wing,
      fabrics[2],
      [-0.757, 0.25, 0.595 * side],
      [-0.43, 0.201, 0.472 * side],
      [-0.52, 0.106, 0.28 * side],
    )
    rod(wing, M.red, nose, tail, 0.019)
    rod(wing, M.blue, tail, root, 0.016)
  }
  rod(g, M.steel, nose, keel, 0.012)
  triangle(g, fabrics[0], [0.875, -0.041, 0.01], [0.5, -0.003, 0.141], [0.5, -0.09, 0.01])
}
function parachute(g) {
  const canopy = group(g, 0, 0.46, 0, 'airDome')
  for (let i = 0; i < 12; i++) {
    const angle = (i * PI) / 6
    const gore = new T.SphereGeometry(0.8, 5, 9, angle, PI / 6, 0.06, half - 0.06)
    gore.scale(1, 0.56, 1)
    mesh(canopy, gore, fabrics[i % 2 ? 4 : 0], 0, 0, 0)
    const x = -Math.cos(angle),
      z = Math.sin(angle)
    rod(g, M.gun, [x * 0.796, 0.46, z * 0.796], [x * 0.238, -0.49, z * 0.238], 0.012, 6)
    cable(
      canopy,
      M.white,
      Array.from({ length: 9 }, (_, k) => {
        const s = (k * PI) / 16
        return [0.8 * x * Math.sin(s), 0.45 * Math.cos(s), 0.8 * z * Math.sin(s)]
      }),
      0.01,
      10,
    )
  }
  box(g, M.honey, 0, -0.69, 0, 0.58, 0.46, 0.62, 0.042)
  for (const x of [-0.16, 0.16]) box(g, M.blue, x, -0.69, 0, 0.058, 0.48, 0.63, 0.01)
  box(g, M.red, 0, -0.69, 0, 0.593, 0.06, 0.635, 0.01)
}
function needle(g) {
  box(g, M.gun, 0, 0.08, 0, 0.97, 0.16, 0.91, 0.059)
  box(g, M.stripe, 0, 0.159, 0, 0.913, 0.15, 0.885, 0.021)
  cyl(g, M.red, 0, 0.32, 0, 0.27, 0.24)
  ring(g, M.brass, 0, 0.434, 0, 0.25, 0.041)
  const tip = group(g, 0, 0.435, 0, 'airPin')
  cyl(tip, M.steel, 0, 0.26, 0, 0.094, 0.53)
  cyl(tip, M.chrome, 0, 0.685, 0, 0.002, 0.397, 'y', 24, 0.092)
  ring(tip, M.brass, 0, 0.424, 0, 0.098, 0.025)
  const burst = group(g, 0, 1.32, 0, 'airBang')
  burst.visible = false
  for (let i = 0; i < 10; i++) {
    const a = group(burst)
    a.rotation.z = (PI * i) / 5
    triangle(a, fabrics[i % 2], [-0.095, 0.18, 0], [0.11, 0.18, 0], [0, 0.75 - (i % 2) * 0.21, 0.02])
  }
}
const builders = { glider, parachute, bellows, pinwheel, needle }
export function build(g, type) {
  builders[type](g)
}
export function animate(n, a, time) {
  const elapsed = time - n.pulse
  if (a.airSpool) {
    a.airSpool.rotation.z = n.turn || 0
    a.airIndicator.visible = n.active
  }
  if (a.airLeather) {
    const compression = Math.max(0, 1 - elapsed / 0.51) * Math.min(1, elapsed / 0.068)
    a.airLeather.scale.y = 1 - 0.64 * compression
    a.airPress.position.y = 1.026 - 0.5 * compression
    a.airGust.visible = elapsed < 0.33
    if (a.airGust.visible) {
      a.airGust.position.x = 1.2 + elapsed * 7
      a.airGust.scale.x = 0.5 + elapsed * 2
    }
  }
  if (a.airDome) {
    const air = n.inflation || 0
    a.airDome.scale.y = 0.25 + air * (0.75 + 0.038 * Math.cos(time * 7))
    a.airDome.rotation.y = air * Math.sin(time * 2) * 0.13
  }
  if (a.airPort) {
    a.airPort.rotation.x = Math.sin(time * 7) * 0.07
    a.airStarboard.rotation.x = -a.airPort.rotation.x
  }
  if (a.airPin) {
    a.airPin.position.y = 0.435 - 0.25 * Math.max(0, 1 - elapsed / 0.19)
    a.airBang.visible = elapsed < 0.39
    if (a.airBang.visible) a.airBang.scale.setScalar(0.47 + elapsed * 2)
  }
}
