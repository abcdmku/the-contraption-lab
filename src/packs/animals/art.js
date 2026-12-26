import * as T from 'three'
import { group, box, mesh, ring, cyl, rod, cable, bolt, beam, PI } from '../../shapes.js'
import { mat as M, standard } from '../../materials.js'

const pink = standard(0xff7893, 0.06, 0.39),
  orange = standard(0xf07117, 0.04, 0.6),
  caramel = standard(0x9d3317, 0.05, 0.48)
const cheeseYellow = standard(0xffd32a, 0.03, 0.53),
  pits = standard(0xe67808, 0.03, 0.6)
const inky = standard(0x121021, 0.12, 0.2)
const eggGeometry = new T.SphereGeometry(1, 18, 12)
function oval(g, m, x, y, z, w, h = w, d = w) {
  const o = mesh(g, eggGeometry, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}

function clockMouse(g) {
  // Everything except the tire pattern is mirrored when the toy turns around.
  const rig = group(g, 0, 0, 0, 'mouseRig')
  const chassis = group(rig, 0, 0, 0, 'mouseChassis')
  oval(chassis, M.aqua, -0.14, -0.035, 0, 0.432, 0.298, 0.297)
  oval(chassis, M.white, -0.07, -0.137, 0, 0.406, 0.168, 0.304)
  const face = group(chassis, 0.24, 0.048, 0, 'mouseFace')
  oval(face, M.aqua, 0, 0, 0, 0.324, 0.273, 0.274)
  oval(face, M.white, 0.168, -0.09, 0, 0.217, 0.135, 0.237)
  oval(face, pink, 0.355, -0.044, 0, 0.075, 0.058, 0.078)
  for (const s of [-1, 1]) {
    const ear = group(face, -0.151, 0.184, 0.186 * s)
    ear.rotation.x = -s * 0.32
    oval(ear, M.jade, 0, 0, 0, 0.166, 0.187, 0.067)
    oval(ear, pink, 0.003, 0.009, 0.036 * s, 0.127, 0.142, 0.052)
    oval(face, M.paper, 0.13, 0.044, 0.226 * s, 0.088, 0.112, 0.042)
    oval(face, inky, 0.154, 0.045, 0.259 * s, 0.059, 0.083, 0.034)
    oval(face, M.paper, 0.172, 0.077, 0.292 * s, 0.017)
    for (let i = -1; i <= 1; i++)
      rod(face, M.iron, [0.123, -0.087, 0.227 * s], [0.332, -0.105 + i * 0.076, 0.306 * s], 0.009)
  }
  // A brass double-loop winding key above the toy's back.
  const key = group(chassis, -0.345, 0.192, 0, 'mouseKey')
  cyl(key, M.brass, 0, 0.094, 0, 0.034, 0.187)
  for (let s of [-1, 1]) ring(key, M.brass, s * 0.075, 0.174, 0, 0.062, 0.023, 'z')
  const tail = group(chassis, -0.5, -0.055, 0, 'mouseTail')
  cable(
    tail,
    pink,
    [
      [0, 0, 0],
      [-0.145, 0.047, 0.02],
      [-0.207, 0.197, 0.044],
      [-0.329, 0.209, 0.031],
      [-0.372, 0.119, 0],
    ],
    0.024,
    16,
  )
  for (let k = 0; k < 2; k++) {
    const x = 0.64 * k - 0.32
    const axle = group(rig, x, -0.29, 0, 'mouseAxle' + k)
    cyl(axle, M.iron, 0, 0, 0, 0.053, 0.655, 'z')
    for (const s of [-1, 1]) {
      cyl(axle, M.rubber, 0, 0, 0.267 * s, 0.16, 0.117, 'z', 20)
      cyl(axle, M.brass, 0, 0, 0.319 * s, 0.116, 0.023, 'z', 20)
      cyl(axle, M.red, 0, 0, 0.332 * s, 0.06, 0.012, 'z', 12)
      box(axle, M.white, 0.056, 0, 0.344 * s, 0.091, 0.022, 0.014)
    }
  }
}

function cheddar(g) {
  const wedge = group(g, 0, 0, 0, 'cheeseWedge')
  const triangle = new T.Shape()
  triangle.moveTo(-0.48, 0.01)
  triangle.lineTo(0.48, 0.01)
  triangle.lineTo(0.48, 0.696)
  triangle.closePath()
  const holes = [
    [-0.133, 0.122, 0.062],
    [0.221, 0.301, 0.085],
    [0.362, 0.111, 0.045],
  ]
  for (const [x, y, r] of holes) {
    const hole = new T.Path()
    hole.absarc(x, y, r, 0, 2 * PI, true)
    triangle.holes.push(hole)
  }
  const wedgeGeo = new T.ExtrudeGeometry(triangle, {
    depth: 0.67,
    bevelThickness: 0.021,
    bevelSize: 0.011,
    bevelSegments: 2,
    curveSegments: 12,
  })
  mesh(wedge, wedgeGeo, cheeseYellow, 0, 0.012, -0.335)
  for (const [x, y, r] of holes) cyl(wedge, pits, x, y + 0.012, 0, r, 0.54, 'z', 22)
  for (const [x, z, r] of [
    [-0.16, -0.156, 0.071],
    [0.05, 0.174, 0.112],
    [0.31, -0.118, 0.099],
  ]) {
    oval(wedge, pits, x, 0.025 + (x + 0.48) * 0.714, z, r, 0.011, r).rotation.z = 0.62
  }
  for (let i = 0; i < 5; i++) {
    const crumb = group(g, 0, 0, 0, 'cheeseCrumb' + i)
    box(crumb, cheeseYellow, 0, 0, 0, 0.116, 0.102, 0.14)
    crumb.visible = false
  }
}

function cat(g) {
  box(g, M.jade, 0, 0.096, 0, 1.99, 0.192, 0.98, 0.082)
  box(g, M.brass, 0, 0.162, 0, 1.96, 0.052, 0.96)
  for (const s of [-1, 1]) bolt(g, s * 0.812, 0.095, 0.488, 0.047)
  const springs = group(g, 0, 0.184, 0, 'catCoils')
  for (const x of [-0.66, 0, 0.66]) {
    const points = Array.from({ length: 25 }, (_, i) => [
      x + 0.19 * Math.cos((i * PI) / 6),
      i * 0.006,
      0.03 + 0.19 * Math.sin((i * PI) / 6),
    ])
    cable(springs, M.steel, points, 0.033, 32)
  }
  const pillow = group(g, 0, 0.29, 0, 'catPillow')
  box(pillow, M.red, 0, 0.036, 0, 1.96, 0.143, 0.958, 0.071)
  oval(pillow, orange, -0.262, 0.34, 0, 0.678, 0.343, 0.414)
  for (let i = 0; i < 4; i++) {
    oval(pillow, caramel, -0.66 + 0.2 * i, 0.505, 0.256, 0.045, 0.115, 0.094).rotation.z = 0.27
  }
  const tail = group(pillow, -0.815, 0.203, 0.215, 'catTail')
  cable(
    tail,
    orange,
    [
      [0, 0, 0],
      [-0.045, 0.063, 0.067],
      [0.146, 0.124, 0.157],
      [0.39, 0.054, 0.204],
      [0.677, 0.028, 0.201],
    ],
    0.101,
    24,
  )
  oval(tail, M.white, 0.68, 0.028, 0.2, 0.14, 0.101, 0.105)
  const head = group(pillow, 0.43, 0.375, 0.108, 'catFace')
  oval(head, orange, 0, 0, 0, 0.431, 0.315, 0.321)
  for (const s of [-1, 1]) {
    const ear = group(head, 0.251 * s, 0.215, 0)
    ear.rotation.z = -s * 0.355
    cyl(ear, orange, 0, 0, 0, 0.023, 0.337, 'y', 4, 0.204)
    cyl(ear, pink, 0, -0.021, 0.098, 0.017, 0.184, 'y', 4, 0.095)
    oval(head, M.white, 0.081 * s, -0.093, 0.292, 0.127, 0.086, 0.063)
    oval(pillow, M.white, 0.412 + 0.285 * s, 0.151, 0.352, 0.14, 0.09, 0.105)
    for (let i of [-1, 1])
      rod(head, M.rubber, [0.147 * s, -0.107, 0.32], [0.49 * s, -0.11 + i * 0.08, 0.34], 0.009)
  }
  const eyes = group(head, 0, 0.049, 0.29, 'catEyes')
  for (let s of [-1, 1]) {
    oval(eyes, inky, 0.153 * s, 0, 0, 0.07, 0.086, 0.04)
    oval(eyes, M.paper, 0.14 * s, 0.033, 0.04, 0.021)
  }
  eyes.scale.y = 0.16
  oval(head, pink, 0, -0.061, 0.344, 0.062, 0.051, 0.035)
}

function wheel(g) {
  box(g, M.blue, 0, 0.107, 0, 1.94, 0.214, 0.94, 0.06)
  for (const s of [-1, 1]) {
    beam(g, M.iron, [0.76 * s, 0.18, -0.46], [0, 1.24, -0.46], 0.112, 0.093)
    bolt(g, s * 0.72, 0.105, 0.482, 0.055)
  }
  const hoop = group(g, 0, 1.245, 0, 'mouseDrum')
  ring(hoop, M.copper, 0, 0, -0.378, 1.09, 0.068, 'z')
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12,
      x = Math.cos(a),
      y = Math.sin(a)
    if (i % 4 === 0) rod(hoop, M.yellow, [0, 0, -0.37], [1.08 * x, 1.08 * y, -0.37], 0.042)
    box(hoop, i % 2 ? M.aqua : M.blue, x * 1.032, y * 1.032, 0, 0.12, 0.195, 0.807).rotation.z = a
    cyl(hoop, i % 3 ? M.brass : M.red, x * 1.087, y * 1.087, 0.426, 0.046, 0.041, 'z', 10)
  }
  ring(hoop, M.yellow, 0, 0, 0.372, 1.087, 0.069, 'z')
  cyl(hoop, M.red, 0, 0, -0.32, 0.23, 0.17, 'z')
  bolt(hoop, 0, 0, -0.234, 0.08)
  const running = group(g, 0, 0, 0, 'mousePower')
  box(running, M.lime, 0, 0.11, 0.485, 0.8, 0.106, 0.022)
  running.visible = false
}

function house(g) {
  // Recessed doorway leaves room for the parked mouse in front of the back wall.
  box(g, M.walnut, 0, 0.627, -0.394, 1.77, 1.254, 0.182)
  box(g, M.gun, 0, 0.572, -0.28, 1.33, 1.143, 0.087)
  box(g, M.oak, 0, 0.057, 0, 1.954, 0.114, 1)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      box(g, j % 2 ? M.honey : M.pine, 0.763 * s, 0.221 + j * 0.217, 0.002, 0.279, 0.215, 0.896)
    beam(g, M.red, [s * 0.96, 1.16, 0.027], [0, 1.747, 0.027], 0.168, 1.036)
    beam(g, M.white, [s * 0.967, 1.154, 0.539], [0, 1.746, 0.539], 0.066, 0.034)
    bolt(g, s * 0.76, 0.265, 0.449, 0.048)
  }
  box(g, M.honey, 0, 1.256, 0.004, 1.618, 0.212, 0.896)
  box(g, M.honey, 0, 1.439, 0.004, 0.986, 0.204, 0.896)
  box(g, M.pine, 0, 1.598, 0.004, 0.417, 0.137, 0.896)
  cyl(g, M.brass, 0, 1.413, 0.48, 0.209, 0.129, 'z')
  oval(g, M.rubber, 0, 1.413, 0.551, 0.156, 0.156, 0.06)
  const signal = group(g, 0, 1.413, 0.576, 'mouseSafe')
  oval(signal, M.lime, 0, 0, 0, 0.154, 0.154, 0.069)
  signal.visible = false
}

const builders = { clockMouse, cheddar, catapultCat: cat, mouseWheel: wheel, mouseHouse: house }
export function build(g, type) {
  builders[type](g)
}
export function animate(n, a, time) {
  const elapsed = time - n.activatedAt
  if (a.mouseRig) {
    const spin = n.parked === 'mouseHouse' ? 0 : time
    a.mouseRig.rotation.y = n.facing === -1 ? PI : 0
    a.mouseChassis.position.y = 0.026 * Math.sin(spin * 22)
    a.mouseFace.rotation.z = 0.091 * Math.sin(spin * 8) - 0.24 * Math.max(0, 1 - (time - n.pulse) * 3)
    a.mouseKey.rotation.y = spin * 7
    a.mouseTail.rotation.z = Math.sin(spin * 12) * 0.33
    a.mouseAxle0.rotation.z = a.mouseAxle1.rotation.z = -spin * 15
  }
  if (a.mouseDrum && n.active) {
    a.mouseDrum.rotation.z = -(n.spin || 1) * elapsed * 3.2
    a.mousePower.visible = true
  }
  if (a.mouseSafe && n.active) {
    a.mouseSafe.visible = true
    a.mouseSafe.scale.setScalar(1 + 0.11 * Math.sin(elapsed * 12))
  }
  if (a.cheeseWedge && n.active) {
    a.cheeseWedge.visible = false
    for (let i = 0; i < 5; i++) {
      const crumb = a['cheeseCrumb' + i]
      crumb.visible = elapsed < 0.46
      crumb.position.set(
        (i - 2) * elapsed * 0.91,
        0.34 + elapsed * (3.7 + 0.2 * (i % 2)) - elapsed * 8,
        0.393,
      )
      crumb.rotation.z = elapsed * 10
    }
  }
  if (a.catPillow) {
    const t = time - n.pulse
    const leap = Math.max(0, Math.sin(Math.min(1, t / 0.31) * PI))
    a.catPillow.position.y = 0.29 + leap * 0.46
    a.catCoils.scale.y = 1 + leap * 3.28
    a.catTail.rotation.z = 0.14 * Math.sin(time * 4) - leap * 0.37
    a.catFace.rotation.z = 0.041 * Math.sin(time * 3) + 0.22 * leap
    a.catEyes.scale.y = t < 1 ? 1 : 0.16
  }
}
