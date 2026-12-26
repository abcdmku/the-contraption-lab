import { sports } from './parts.js'
import { art } from './packs/art.js'
import { sport } from './sports.js'
import { mechanical } from './mechanical.js'
import { scenery } from './scenery.js'
import { electric } from './electric.js'
import { fire } from './fire.js'
import { toy } from './toys.js'
import * as T from 'three'
import { mat as M, standard, textMaterial } from './materials.js'
import { size, tilt, rampLength, rampMiddle } from './parts.js'
import {
  PI,
  half,
  group,
  mesh,
  box,
  beam,
  cyl,
  orb,
  ring,
  rod,
  cable,
  plate,
  bolt,
  target,
  arrow,
  batch,
} from './shapes.js'

// The enamel colors, recessed seams and raised edges are shared across the
// workshop. The smallest trim is one pixel wide in the normal side view.
const enamel = {
  gold: standard(0xffdc0c, 0.14, 0.44),
  vermilion: standard(0xf52a12, 0.16, 0.37),
  claret: standard(0x801525, 0.26, 0.41),
  mint: standard(0x14cc92, 0.28, 0.39),
  sea: standard(0x075270, 0.19, 0.41),
  ink: standard(0x141124, 0.06, 0.58),
}

function casting(g, shape, paint, z, depth, bevel = 0.014) {
  return mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      curveSegments: 6,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
    }),
    paint,
    0,
    0,
    z - depth / 2 + bevel,
  )
}

function cappedRail(g, paint, y, z, length, r, depth) {
  const x = length / 2 - r
  const shape = new T.Shape()
  shape.moveTo(-x, y - r)
  shape.lineTo(x, y - r)
  shape.absarc(x, y, r, -half, half, false)
  shape.lineTo(-x, y + r)
  shape.absarc(-x, y, r, half, PI + half, false)
  casting(g, shape, paint, z, depth, 0.008)
}

function ramp(g, type) {
  const d = size(type)[2],
    L = rampLength(type),
    t = tilt(type),
    m = rampMiddle(type),
    tower = type === 'tower'
  const deck = group(g, 0, m, 0)
  deck.rotation.z = t
  box(deck, M.walnut, 0, -0.055, 0, L, 0.2, d, 0.022)
  for (let i = -2; i <= 2; i++)
    box(deck, i % 2 ? M.pine : M.honey, 0, 0.087, (i * d) / 5, L, 0.11, d / 5 - 0.011, 0.019)
  for (const side of [-1, 1]) {
    const z = side * (d * 0.5 - 0.072)
    box(deck, M.pine, 0, 0.044, z, L + 0.01, 0.3, 0.148, 0.015)
    box(deck, M.walnut, 0, -0.094, z, L, 0.077, 0.16, 0.006)
    box(deck, enamel.gold, 0, 0.163, z, L, 0.064, 0.155, 0.006)
    // Painted downhill pointers on both fascias, visible even side-on.
    for (let i = -1; i <= 1; i++) {
      for (const s of [-1, 1]) {
        box(
          deck,
          enamel.claret,
          i * 0.34,
          0.034 + s * 0.049,
          z + side * 0.081,
          0.21,
          0.068,
          0.01,
          0,
        ).rotation.z = -s * 0.52
      }
    }
    for (let j = 0; j < 2; j++) {
      const x = (j - 0.5) * (L - 0.9)
      box(deck, enamel.ink, x, 0.033, z, 0.305, 0.36, 0.174)
      box(deck, M.steel, x, 0.033, z, 0.227, 0.365, 0.187)
      bolt(deck, x, 0.216, z, 0.048, 'y')
      const pin = group(deck, x, 0.033, z + side * 0.096)
      if (side < 0) pin.rotation.y = PI
      bolt(pin, 0, 0, 0, 0.071, 'z', M.brass)
    }
    for (let x = -L / 2 + 0.52; x < L / 2 - 0.32; x += 0.65)
      cyl(deck, M.gun, x, 0.195, z, 0.032, 0.01, 'y', 8)
  }
  for (let i = 0; i < 3; i++) arrow(deck, L / 2 - 0.51 - 0.46 * i, 0.147, 0, 0.92, M.white)
  box(deck, M.honey, -L / 2 + 0.047, 0.18, 0, 0.11, 0.53, d + 0.04)
  cyl(deck, enamel.vermilion, -L / 2 + 0.047, 0.44, 0, 0.071, d + 0.085, 'z', 16)
  for (const end of [-1, 1]) {
    const x = end * (L / 2 - 0.45) * Math.cos(t),
      h = m + x * Math.tan(t)
    box(g, enamel.ink, x, 0.048, 0, 0.62, 0.096, d + 0.05, 0.026)
    box(g, M.steel, x, 0.125, 0, 0.54, 0.073, d + 0.02, 0.018)
    if (h >= 0.55) box(g, M.oak, x, h - 0.27, 0, 0.3, 0.29, d - 0.08)
    for (const side of [-1, 1]) {
      const z = side * (d * 0.5 - 0.25)
      beam(g, M.honey, [x, 0.11, z], [x, h - 0.17, z], 0.29, 0.29)
      // The short ramp terminates directly on the shoe at the low end.
      if (h < 0.55) continue
      const foot = new T.Shape()
      foot.moveTo(x - 0.24, 0.16)
      foot.lineTo(x - 0.14, 0.48)
      foot.lineTo(x + 0.14, 0.48)
      foot.lineTo(x + 0.24, 0.16)
      foot.closePath()
      casting(g, foot, enamel.vermilion, z, 0.35)
      bolt(g, x, 0.29, z + 0.18, 0.071)
      box(g, M.iron, x, h - 0.32, z, 0.36, 0.23, 0.34)
      bolt(g, x, h - 0.32, z + 0.19, 0.072)
      if (end === -1 && tower) {
        box(g, M.oak, x, 1.41, 0, 0.28, 0.235, d - 0.1)
        beam(g, M.oak, [x, 1.48, z], [x + 1.32, h - 1.12, z], 0.19, 0.22)
      }
    }
  }
  const x = (L / 2 - 0.45) * Math.cos(t),
    height = m + x * Math.tan(t) - 0.32
  if (tower) {
    for (let z of [-0.76, 0.76]) {
      beam(g, M.pine, [-x, 0.28, z], [x, height, z], 0.204, 0.17)
      beam(g, M.honey, [-x, 1.46, z], [x, 0.29, z], 0.21, 0.17)
      for (let k of [-1, 1]) for (let h of [0.29, k < 0 ? 1.46 : height]) bolt(g, x * k, h, z + 0.09, 0.085)
    }
    for (const side of [-1, 1]) {
      beam(g, M.pine, [-x, 0.28, side * 0.63], [-x, 1.31, -side * 0.63], 0.17, 0.15)
      bolt(g, -x, 2.1, side * 0.68 + 0.15, 0.068)
    }
  }
}
function bucket(g) {
  const sides = M.red.clone()
  sides.side = T.DoubleSide
  cyl(g, sides, 0, 0.955, 0, 1.116, 1.74, 'y', 64, 0.922, true)
  cyl(g, M.red, 0, 0.11, 0, 0.94, 0.12, 'y', 64)
  for (let i of [0, 1]) {
    const y = 0.31 + 1.16 * i,
      r = 0.97 + 0.126 * i
    cyl(g, M.white, 0, y, 0, r, 0.18, 'y', 64, r - 0.021, true)
  }
  ring(g, M.chrome, 0, 1.8, 0, 1.113, 0.076)
  ring(g, M.chrome, 0, 0.093, 0, 0.936, 0.068)
  ring(g, M.red, 0, 0.18, 0, 0.935, 0.044)
  ring(g, M.steel, 0, 1.71, 0, 1.115, 0.026)
  const badge = group(g, 0, 0.91, 1.04)
  badge.rotation.x = 0.105
  cyl(badge, M.red, 0, 0, 0.005, 0.484, 0.04, 'z', 48)
  target(badge, 0, 0, 0.03, 0.435)
  const handle = group(g, 0, 1.4, 0)
  handle.rotation.x = -0.59
  mesh(handle, new T.TorusGeometry(1.14, 0.033, 10, 60, PI), M.chrome, 0, 0, 0).rotation.z = PI
  cyl(handle, M.rubber, 0, -1.118, 0, 0.081, 0.64, 'x')
  for (const sign of [-1, 1]) {
    cyl(g, M.chrome, sign * 1.089, 1.4, 0, 0.13, 0.115, 'x')
    cyl(handle, M.steel, 0.31 * sign, -1.118, 0, 0.086, 0.033, 'x')
  }
  // An enamelled flagpole, with a rippled fabric finish flag.
  cyl(g, M.brass, 0.52, 1.91, -0.85, 0.046, 3.63)
  orb(g, M.brass, 0.52, 3.77, -0.85, 0.108)
  const flag = new T.PlaneGeometry(1.36, 0.91, 30, 6),
    p = flag.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.68
    p.setZ(i, Math.sin(5.8 * u) * 0.15)
    p.setY(i, p.getY(i) + Math.sin(u * 4) * 0.055)
  }
  flag.computeVertexNormals()
  mesh(g, flag, M.flag, 1.23, 3.18, -0.85)
}
function spring(g) {
  box(g, M.gun, 0, 0.074, 0, 2.03, 0.148, 1.8, 0.052)
  box(g, M.steel, 0, 0.15, 0, 1.93, 0.085, 1.72)
  const coils = group(g, 0, 0.203, 0, 'springCoils')
  for (let x of [-0.71, 0.71])
    for (let z of [-0.58, 0.58]) {
      cyl(g, M.gun, x, 0.225, z, 0.148, 0.106)
      cyl(coils, M.steel, x, 0.202, z, 0.088, 0.4)
      const pts = []
      for (let i = 0; i <= 60; i++) {
        const a = i * 0.255
        pts.push([x + Math.sin(a) * 0.184, i * 0.006, z + Math.cos(a) * 0.184])
      }
      cable(coils, enamel.vermilion, pts, 0.047, 64)
    }
  const top = group(g, 0, 0, 0, 'springtop')
  box(top, M.iron, 0, 0.606, 0, 2.12, 0.155, 1.84, 0.045)
  box(top, enamel.gold, 0, 0.688, 0, 2.1, 0.104, 1.82, 0.042)
  for (let s of [-1, 1]) {
    plate(top, M.stripe, 0, 0.639, 0.927 * s, 2.05, 0.135).rotation.y = s < 0 ? PI : 0
    plate(top, M.stripe, 1.066 * s, 0.639, 0, 1.76, 0.135).rotation.y = half * s
    for (let k of [-1, 1]) bolt(top, 0.85 * s, 0.74, 0.72 * k, 0.059, 'y')
  }
  const t = group(top, 0, 0.752, 0)
  t.rotation.x = -half
  target(t, 0, 0, 0, 0.67)
}
function fan(g) {
  // Bell-shaped cast pedestal, speed selector and two wire sockets.
  const foot = group(g)
  foot.scale.z = 1.38
  cyl(foot, enamel.ink, 0, 0.054, 0, 0.556, 0.108)
  cyl(foot, enamel.sea, 0, 0.181, 0, 0.5, 0.16, 'y', 32, 0.55)
  cyl(foot, M.steel, 0, 0.264, 0, 0.493, 0.051)
  cyl(foot, enamel.mint, 0, 0.346, 0, 0.29, 0.12, 'y', 32, 0.49)
  for (const s of [-1, 1]) {
    cyl(g, M.brass, s * 0.278, 0.209, 0.594, 0.083, 0.091, 'z')
    cyl(g, enamel.ink, s * 0.278, 0.209, 0.638, 0.05, 0.017, 'z')
  }
  cyl(g, M.chrome, 0, 0.34, 0.51, 0.069, 0.18)
  orb(g, enamel.vermilion, 0, 0.449, 0.51, 0.094)
  cable(
    g,
    enamel.sea,
    [
      [0, 0.37, 0],
      [-0.21, 0.56, -0.09],
      [-0.31, 0.86, -0.17],
      [-0.31, 1.32, -0.17],
    ],
    0.122,
  )
  const motor = group(g, -0.052, 1.47, 0)
  // The cant exposes the whole blade sweep from the player's side view.
  motor.rotation.y = half - 0.49
  cyl(motor, enamel.sea, 0, 0, -0.235, 0.405, 0.346, 'z', 32, 0.305)
  orb(motor, enamel.mint, 0, 0, -0.392, 0.311).scale.z = 0.39
  for (let i = 0; i < 3; i++) ring(motor, M.steel, 0, 0, -0.36 + i * 0.061, 0.324 + i * 0.018, 0.02, 'z')
  cyl(motor, M.brass, 0, 0, -0.039, 0.177, 0.25, 'z')
  // Swept tin blades have a curled trailing edge and a contrasting tip.
  // Their open cage lets the scenery show through as the fan turns.
  const paddle = new T.Shape()
  paddle.moveTo(-0.06, 0.065)
  paddle.bezierCurveTo(-0.28, 0.24, -0.395, 0.46, -0.342, 0.647)
  paddle.bezierCurveTo(-0.296, 0.845, 0.266, 0.877, 0.282, 0.73)
  paddle.bezierCurveTo(0.307, 0.552, 0.046, 0.439, 0.095, 0.1)
  paddle.closePath()
  const blades = group(motor, 0, 0, 0.045, 'blades')
  for (let i = 0; i < 4; i++) {
    const vane = group(blades)
    vane.rotation.z = i * half + 0.45
    vane.rotation.order = 'ZXY'
    vane.rotation.y = 0.28
    casting(vane, paddle, i === 0 ? enamel.gold : enamel.vermilion, 0, 0.06)
    cable(
      vane,
      i === 0 ? enamel.claret : enamel.gold,
      [
        [-0.331, 0.6, 0.032],
        [-0.055, 0.686, 0.032],
        [0.248, 0.65, 0.032],
      ],
      0.032,
      12,
    )
    cyl(vane, M.steel, -0.064, 0.26, 0.046, 0.042, 0.031, 'z', 12)
  }
  ring(motor, enamel.sea, 0, 0, -0.143, 0.88, 0.05, 'z')
  ring(motor, M.steel, 0, 0, 0.201, 0.902, 0.048, 'z')
  ring(motor, M.chrome, 0, 0, 0.29, 0.565, 0.023, 'z')
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 0.16
    const x = 0.895 * Math.cos(a),
      y = 0.895 * Math.sin(a)
    rod(motor, M.iron, [x, y, -0.15], [x, y, 0.206], 0.034)
    rod(motor, M.steel, [0, 0, 0.4], [x, y, 0.206], 0.021)
    if (i % 2 === 0) rod(motor, M.iron, [0, 0, -0.228], [x, y, -0.145], 0.037)
  }
  cyl(motor, enamel.ink, 0, 0, 0.345, 0.229, 0.086, 'z')
  ring(motor, M.brass, 0, 0, 0.401, 0.178, 0.032, 'z')
  orb(motor, enamel.mint, 0, 0, 0.415, 0.143).scale.z = 0.58
  const breeze = new T.MeshBasicMaterial({
    color: 0xf2ffff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    toneMapped: false,
  })
  for (let i = 0; i < 6; i++) {
    const gust = group(g, 0, 1.47, -0.77, 'gust' + i)
    const wind = cable(
      gust,
      breeze,
      [
        [-0.56, 0, 0],
        [-0.09, 0.025, 0],
        [0.32, -0.03, 0],
        [0.56, 0, 0],
      ],
      0.041,
      10,
    )
    wind.castShadow = false
    gust.visible = false
  }
}
function crate(g) {
  const mark = textMaterial('↑↑', '#633815')
  box(g, M.oak, 0, 0.75, 0, 1.36, 1.42, 1.36, 0.03)
  for (let i = 0; i < 4; i++) {
    const a = group(g, 0, 0.75, 0)
    a.rotation.y = i * half
    for (let k = -2; k <= 2; k++)
      box(a, k % 2 ? M.honey : M.oak, k * 0.263, 0, 0.677, 0.257, 1.22, 0.05, 0.01)
    for (let k of [-1, 1]) {
      box(a, M.pine, 0, k * 0.654, 0.684, 1.49, 0.19, 0.134)
      box(a, M.honey, k * 0.645, 0, 0.692, 0.212, 1.126, 0.11)
      for (let j of [-1, 1]) cyl(a, M.gun, j * 0.626, k * 0.644, 0.756, 0.038, 0.016, 'z', 8)
    }
    beam(a, M.pine, [-0.51, -0.5, 0.71], [0.51, 0.5, 0.71], 0.225, 0.082)
    plate(a, mark, -0.26, 0.253, 0.71, 0.403, 0.38)
  }
  for (let i = -2; i <= 2; i++) box(g, i % 2 ? M.pine : M.honey, 0, 1.454, i * 0.266, 1.33, 0.076, 0.258)
}
function belt(g) {
  // The belt follows the two drive drums. In profile the open cheek plates
  // expose a row of little guide wheels and a bright traveling return seam.
  cappedRail(g, M.rubber, 0.24, 0, 3.4, 0.22, 1.52)
  for (const side of [-1, 1]) {
    cappedRail(g, enamel.ink, 0.24, 0.781 * side, 3.368, 0.202, 0.063)
    for (const s of [-1, 1]) {
      box(g, enamel.mint, 0, 0.24 + s * 0.159, side * 0.816, 2.91, 0.077, 0.033, 0.009)
      ring(g, M.steel, 1.48 * s, 0.24, side * 0.812, 0.187, 0.029, 'z')
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.363
      cyl(g, M.steel, x, 0.24, side * 0.814, 0.113, 0.018, 'z', 16)
      cyl(g, i % 2 === 0 ? enamel.sea : enamel.ink, x, 0.24, side * 0.829, 0.071, 0.025, 'z', 12)
      cyl(g, enamel.gold, x, 0.24, side * 0.845, 0.032, 0.018, 'z', 6)
    }
  }
  for (const sign of [-1, 1]) {
    const axle = group(g, sign * 1.48, 0.24, 0, 'axle' + sign)
    const roller = group(axle, 0, 0, 0, 'roller' + sign)
    cyl(roller, enamel.sea, 0, 0, 0, 0.176, 1.696, 'z')
    for (const side of [-1, 1]) {
      ring(roller, M.brass, 0, 0, side * 0.86, 0.147, 0.029, 'z')
      box(roller, M.white, 0, 0, side * 0.858, 0.059, 0.283, 0.021, 0)
      cyl(roller, enamel.vermilion, 0, 0, side * 0.887, 0.071, 0.05, 'z', 6)
    }
  }
  // Combine repeating slats into four sections to keep the draw count low.
  for (let i = 0; i < 4; i++) {
    const tread = group(g, (i - 1.5) * 0.75, 0, 0, 'tread' + i)
    for (let j = -1; j <= 1; j++) {
      box(tread, M.iron, j * 0.25, 0.464, 0, 0.06, 0.026, 1.51, 0.007)
    }
    arrow(tread, 0, 0.482, 0, 1.18, enamel.gold)
    for (const side of [-1, 1]) {
      box(tread, enamel.gold, 0, 0.434, side * 0.842, 0.31, 0.079, 0.022, 0)
      box(tread, enamel.gold, -0.225, 0.434, side * 0.842, 0.046, 0.079, 0.022, 0)
    }
  }
}
function pad(g, type, w, h) {
  const bumper = type === 'bumper'
  const cap = group(g, 0, 0, 0, 'padCap')
  cyl(g, M.iron, 0, 0.04, 0, w / 2, 0.08)
  cyl(cap, M.red, 0, h * 0.55, 0, w * 0.439, h * 0.9)
  if (bumper) {
    for (let i = 0; i < 4; i++) ring(cap, M.rubber, 0, 0.23 + i * 0.142, 0, 0.63, 0.07)
    cyl(cap, M.yellow, 0, 0.85, 0, 0.693, 0.169)
    ring(cap, M.white, 0, 1, 0, 0.45, 0.039)
    const flash = group(g, 0, 0.5, 0, 'bumperFlash')
    const glow = new T.MeshBasicMaterial({ color: 0xfff176, toneMapped: false })
    for (let i = 0; i < 10; i++) {
      const ray = group(flash)
      ray.rotation.z = (PI * i) / 5
      box(ray, glow, 0, 0.93, 0, 0.075, 0.28, 0.04).castShadow = false
    }
    flash.visible = false
  } else {
    const on = group(g, 0, 0, 0, 'pressedLight')
    cyl(on, M.lime, 0, 0.087, 0, 0.716, 0.043)
    on.visible = false
  }
}

function gate(g, w, d) {
  for (const y of [0.25, 1.23, 2.17]) box(g, M.stripe, 0, y, 0, w, 0.46, d)
  const green = group(g, 0, 0, 0, 'gateOpen')
  const red = group(g, 0, 0, 0, 'gateShut')
  for (const side of [-1, 1]) {
    box(g, M.iron, 0, 1.275, 1.35 * side, 0.32, 2.55, 0.24)
    plate(g, M.stripe, 0, 1.275, side * 1.475, 1.79, 0.254).rotation.set(0, side < 0 ? PI : 0, half)
    for (const y of [0.2, 2.35]) {
      cyl(g, M.gun, 0, y, 1.49 * side, 0.137, 0.074, 'z')
      cyl(green, M.lime, 0, y, 1.535 * side, 0.107, 0.03, 'z')
      cyl(red, M.cherry, 0, y, 1.535 * side, 0.107, 0.03, 'z')
    }
  }
  green.visible = false
}

function seesaw(g, w, d) {
  // A braced wooden balance bar with ruler marks. The eyelets line up
  // with the rope anchors, while only the beam turns around the spindle.
  box(g, M.walnut, 0, -0.03, 0, w, 0.166, d, 0.017)
  for (let i = -1; i <= 1; i++)
    box(g, i ? M.honey : M.pine, 0, 0.071, (i * d) / 3, w, 0.091, d / 3 - 0.015, 0.011)
  for (const side of [-1, 1]) {
    const face = group(g)
    if (side < 0) face.rotation.y = PI
    box(face, enamel.gold, 0, 0.018, d / 2, 4.37, 0.132, 0.017, 0)
    for (let i = -9; i <= 9; i++) {
      const h = i % 2 === 0 ? 0.084 : 0.048
      box(face, enamel.claret, i * 0.2, 0.084 - h / 2, d / 2 + 0.013, 0.033, h, 0.012, 0)
    }
    for (const end of [-1, 1]) {
      const x = end * (w / 2 - 0.18)
      box(face, enamel.vermilion, x, 0, d / 2 - 0.04, 0.35, 0.25, 0.105, 0.025)
      ring(face, M.brass, x, 0, d / 2 + 0.017, 0.108, 0.035, 'z')
      cyl(face, enamel.ink, x, 0, d / 2 + 0.022, 0.073, 0.03, 'z', 16)
    }
    cyl(face, enamel.ink, 0, 0, 0.839, 0.228, 0.073, 'z')
    ring(face, M.brass, 0, 0, 0.879, 0.172, 0.035, 'z')
    bolt(face, 0, 0, 0.888, 0.104)
  }
  for (const end of [-1, 1]) {
    box(g, enamel.vermilion, end * (w / 2 - 0.18), 0, 0, 0.349, 0.253, d - 0.042, 0.018)
    box(g, M.white, end * (w / 2 - 0.18), 0.13, 0, 0.088, 0.01, d - 0.082, 0)
  }
  cyl(g, M.steel, 0, 0, 0, 0.135, 1.72, 'z')
}

function horseshoe(g) {
  // A bent square-section iron bar, with both poles visible from the side.
  const arch = new T.Shape()
  arch.moveTo(0.49, 1.235)
  arch.lineTo(-0.142, 1.235)
  arch.absarc(-0.142, 0.65, 0.585, half, PI + half, false)
  arch.lineTo(0.49, 0.065)
  arch.lineTo(0.49, 0.402)
  arch.absarc(-0.142, 0.65, 0.248, -half, half, true)
  arch.lineTo(0.49, 0.898)
  arch.lineTo(0.49, 1.235)
  arch.closePath()
  casting(g, arch, enamel.vermilion, 0, 0.882, 0.034)
  for (const s of [-1, 1]) {
    const y = 0.65 + 0.417 * s
    box(g, enamel.ink, 0.441, y, 0, 0.064, 0.403, 0.897, 0.012)
    box(g, M.steel, 0.595, y, 0, 0.298, 0.408, 0.899, 0.024)
    box(g, M.chrome, 0.732, y, 0, 0.044, 0.351, 0.863, 0.011)
    box(g, M.white, 0.182, y, 0.444, 0.218, 0.061, 0.016, 0)
    if (s > 0) box(g, M.white, 0.182, y, 0.444, 0.061, 0.218, 0.017, 0)
  }
}

function brick(g, w, h, d) {
  // Through-holes and chipped corners give the loose brick a readable
  // profile even when seen from above while orbiting the board.
  const x = w / 2 - 0.023,
    y = d / 2 - 0.023
  const shape = new T.Shape()
  shape.moveTo(-x + 0.061, -y)
  shape.lineTo(x - 0.095, -y)
  shape.lineTo(x, -y + 0.073)
  shape.lineTo(x, y - 0.054)
  shape.lineTo(x - 0.066, y)
  shape.lineTo(-x + 0.108, y)
  shape.lineTo(-x, y - 0.089)
  shape.lineTo(-x, -y + 0.049)
  shape.closePath()
  for (const i of [-1, 0, 1]) {
    const hole = new T.Path()
    hole.absarc(i * 0.42, 0, 0.165, 0, 2 * PI, true)
    shape.holes.push(hole)
  }
  const body = group(g)
  body.rotation.x = -half
  casting(body, shape, standard(0xc13314, 0, 0.9), 0, h, 0.023)
  for (const s of [-1, 1]) {
    box(g, enamel.claret, -0.24 * s, 0.253, (d / 2) * s, 0.487, 0.047, 0.01, 0)
    box(g, M.copper, 0.312 * s, 0.253, (d / 2) * s, 0.308, 0.047, 0.01, 0)
    for (let i = 0; i < 6; i++) {
      box(
        g,
        i % 2 ? M.copper : enamel.claret,
        (i - 2.5) * 0.205,
        Math.sin(i * 8) * 0.164,
        (d / 2) * s,
        0.081,
        0.042,
        0.012,
        0,
      )
    }
  }
}

function drum(g, h) {
  // Rolled lips, corrugations and a stamped oil-drop badge.
  cyl(g, M.blue, 0, 0, 0, 0.574, h, 'y', 40)
  for (const s of [-1, 1]) {
    ring(g, enamel.ink, 0, s * 0.769, 0, 0.569, 0.054)
    ring(g, M.steel, 0, s * 0.794, 0, 0.573, 0.035)
    ring(g, enamel.sea, 0, s * 0.407, 0, 0.57, 0.051)
    ring(g, M.steel, 0, s * 0.448, 0, 0.575, 0.034)
    cyl(g, enamel.gold, 0, s * 0.579, 0, 0.58, 0.085, 'y', 40)
  }
  cyl(g, enamel.ink, 0.28, 0.836, 0, 0.136, 0.038, 'y', 16)
  cyl(g, M.steel, 0.28, 0.867, 0, 0.101, 0.054, 'y', 6)
  box(g, enamel.ink, 0.28, 0.895, 0, 0.141, 0.008, 0.036, 0).rotation.y = 0.57
  cyl(g, enamel.ink, 0, 0, 0.551, 0.338, 0.083, 'z')
  cyl(g, enamel.gold, 0, 0, 0.601, 0.29, 0.021, 'z')
  const drop = new T.Shape()
  drop.moveTo(0, 0.208)
  drop.bezierCurveTo(-0.056, 0.124, -0.151, 0.053, -0.151, -0.061)
  drop.bezierCurveTo(-0.151, -0.245, 0.151, -0.245, 0.151, -0.061)
  drop.bezierCurveTo(0.151, 0.053, 0.056, 0.124, 0, 0.208)
  casting(g, drop, enamel.ink, 0.627, 0.031, 0.006)
  cyl(g, M.white, -0.074, -0.051, 0.646, 0.032, 0.013, 'z', 12)
}

function make(type) {
  const g = group(),
    [w, h, d] = size(type)
  if (art[type]) art[type].build(g, type)
  else if (type in sports) sport(g, type)
  else if (['bricks', 'stone', 'girder', 'pipe', 'logs', 'basket', 'hay'].includes(type)) scenery(g, type)
  else if (['gear', 'pulley', 'weight', 'jack', 'trampoline'].includes(type)) mechanical(g, type)
  else if (['motor', 'outlet', 'switch', 'lamp', 'mixer'].includes(type)) electric(g, type)
  else if (['bomb', 'match', 'candle', 'magnifier', 'rocket', 'flashlight'].includes(type)) fire(g, type)
  else if (['horn', 'blimp', 'cannon', 'ballbox', 'bell'].includes(type)) toy(g, type)
  else
    switch (type) {
      case 'ramp':
      case 'tower':
        ramp(g, type)
        break
      case 'bucket':
        bucket(g)
        break
      case 'spring':
        spring(g)
        break
      case 'fan':
        fan(g)
        break
      case 'crate':
        crate(g)
        break
      case 'ball':
        orb(g, M.cherry, 0, 0, 0, 0.56)
        break
      case 'steel':
        orb(g, M.chrome, 0, 0, 0, 0.48)
        break
      case 'bounce':
        sport(g, 'rainbow')
        break
      case 'balloon':
        orb(g, M.lime, 0, 0, 0, 0.62).scale.y = 1.09
        cyl(g, M.lime, 0, -0.696, 0, 0.03, 0.13, 'y', 16, 0.12)
        cable(
          group(g, 0, -0.76, 0, 'balloonTail'),
          M.white,
          [
            [0, 0, 0],
            [0.16, -0.39, 0],
            [0.024, -0.74, 0],
            [0.095, -1.04, 0],
          ],
          0.025,
        )
        break
      case 'domino':
        box(g, M.white, 0, 0, 0, w, h, d, 0.073)
        box(g, enamel.ink, 0, 0, 0, w + 0.008, 0.049, d + 0.008, 0.016)
        for (let s of [-1, 1]) {
          cyl(g, M.brass, 0, 0, (d / 2) * s, 0.058, 0.023, 'z', 12)
          for (let k of [-1, 1])
            for (let j of [-1, 1])
              cyl(g, M.gun, 0.172 * s, 0.45 + k * 0.193, j * 0.2, 0.068, 0.012, 'x', 20)
          for (let j = -1; j <= 1; j++)
            cyl(g, M.gun, 0.172 * s, -0.45 + j * 0.2, j * 0.2, 0.068, 0.012, 'x', 20)
        }
        break
      case 'belt':
        belt(g)
        break
      case 'seesaw':
        seesaw(g, w, d)
        break
      case 'plank':
      case 'wall':
        box(g, M.pine, 0, h / 2, 0, w, h, d, 0.017)
        if (type === 'wall') {
          for (let y of [0.12, 1.72]) box(g, M.iron, 0, y, 0, 0.32, 0.205, d)
        } else
          for (let s of [-1, 1]) {
            box(g, M.iron, s * (w / 2 - 0.18), h / 2, 0, 0.232, 0.235, d + 0.023)
            box(g, M.walnut, 0, 0.042, (s * d) / 2, w, 0.064, 0.021, 0)
            bolt(g, s * (w / 2 - 0.18), h / 2, d / 2 + 0.017, 0.078, 'z', M.brass)
          }
        break
      case 'block':
        brick(g, w, h, d)
        break
      case 'magnet':
        horseshoe(g)
        break
      case 'bumper':
      case 'button':
        pad(g, type, w, h)
        break
      case 'drum':
        drum(g, h)
        break
      case 'dynamite': {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) cyl(g, M.red, i * 0.29, 0.55, j * 0.29, 0.15, 1.1)
        for (let y of [0.204, 0.871]) {
          box(g, enamel.ink, 0, y, 0, 0.916, 0.14, 0.909)
          for (const x of [-0.326, 0.326]) cyl(g, M.brass, x, y, 0.458, 0.04, 0.02, 'z', 8)
        }
        box(g, M.white, 0, 0.54, 0.44, 0.84, 0.427, 0.041)
        plate(g, textMaterial('TNT', '#201526'), 0, 0.54, 0.465, 0.86, 0.52)
        cable(
          g,
          M.rubber,
          [
            [0, 1, 0],
            [0, 1.35, 0],
            [0.45, 1.27, 0],
          ],
          0.034,
        )
        const ember = group(g, 0.463, 1.27, 0, 'ember')
        const glow = new T.MeshBasicMaterial({ color: 0xfff47c, toneMapped: false })
        orb(ember, glow, 0, 0, 0, 0.081).castShadow = false
        for (let i = 0; i < 3; i++) {
          box(ember, glow, 0, 0, 0, 0.38, 0.034, 0.028).rotation.z = (PI * i) / 3
        }
        break
      }
      case 'gate':
        gate(g, w, d)
        break
      case 'rotor':
        cappedRail(g, enamel.ink, h / 2, 0, w, 0.296, d)
        cappedRail(g, M.stripe, h / 2, 0, w - 0.053, 0.237, d + 0.02)
        cyl(g, enamel.ink, 0, h / 2, 0, 0.298, 0.43, 'z')
        for (const side of [-1, 1]) {
          for (const end of [-1, 1]) {
            cyl(g, enamel.vermilion, 1.418 * end, h / 2, side * 0.157, 0.209, 0.052, 'z', 20)
            cyl(g, M.white, 1.418 * end, h / 2, side * 0.19, 0.083, 0.04, 'z', 16)
          }
          cyl(g, M.red, 0, h / 2, side * 0.227, 0.207, 0.06, 'z')
          cyl(g, M.steel, 0, h / 2, side * 0.27, 0.094, 0.04, 'z', 6)
        }
        break
    }
  return batch(g)
}
const models = new Map()
export function model(type) {
  if (!models.has(type)) models.set(type, make(type))
  return models.get(type).clone()
}
let stand
export function fulcrum() {
  if (stand) return stand.clone()
  const g = group()
  box(g, enamel.ink, 0, 0.052, 0, 1.34, 0.104, 1.62)
  box(g, M.steel, 0, 0.132, 0, 1.27, 0.072, 1.58, 0.018)
  const frame = new T.Shape()
  frame.moveTo(-0.606, 0.157)
  frame.lineTo(-0.23, 1.088)
  frame.quadraticCurveTo(0, 1.44, 0.23, 1.088)
  frame.lineTo(0.606, 0.157)
  frame.closePath()
  const cutout = new T.Path()
  cutout.moveTo(-0.308, 0.317)
  cutout.lineTo(0.308, 0.317)
  cutout.lineTo(0.091, 0.739)
  cutout.lineTo(-0.091, 0.739)
  cutout.closePath()
  frame.holes.push(cutout)
  for (const z of [-0.73, 0.73]) {
    casting(g, frame, enamel.vermilion, z, 0.113, 0.022)
    for (const x of [-0.459, 0.459]) bolt(g, x, 0.258, z + 0.059, 0.058, 'z', M.brass)
  }
  stand = batch(g)
  return stand.clone()
}
