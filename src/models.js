import { sports } from './parts.js'
import { art } from './packs/art.js'
import { sport } from './sports.js'
import { mechanical } from './mechanical.js'
import { scenery } from './scenery.js'
import { electric } from './electric.js'
import { fire } from './fire.js'
import { toy } from './toys.js'
import * as T from 'three'
import { mat as M, textMaterial } from './materials.js'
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

function ramp(g, type) {
  const d = size(type)[2],
    L = rampLength(type),
    t = tilt(type),
    m = rampMiddle(type),
    tower = type === 'tower'
  const deck = group(g, 0, m, 0)
  deck.rotation.z = t
  box(deck, M.oak, 0, -0.055, 0, L, 0.2, d, 0.042)
  for (let i = -2; i <= 2; i++)
    box(deck, i % 2 ? M.pine : M.honey, 0, 0.087, (i * d) / 5, L, 0.11, d / 5 - 0.011, 0.019)
  for (const side of [-1, 1]) {
    const z = side * (d * 0.5 - 0.072)
    box(deck, M.honey, 0, 0.07, z, L + 0.035, 0.34, 0.148, 0.023)
    box(deck, M.oak, 0, -0.094, z, L, 0.09, 0.152)
    for (let j = 0; j < 2; j++) {
      const x = (j - 0.5) * (L - 0.37)
      box(deck, M.iron, x, 0.054, z, 0.32, 0.37, 0.178)
      bolt(deck, x, 0.243, z, 0.054, 'y')
      bolt(deck, x, 0.044, z + 0.09, 0.076)
    }
    for (let x = -L / 2 + 0.52; x < L / 2 - 0.32; x += 0.65)
      cyl(deck, M.gun, x, 0.245, z, 0.032, 0.01, 'y', 8)
  }
  for (let i = 0; i < 3; i++) arrow(deck, L / 2 - 0.51 - 0.46 * i, 0.147, 0, 0.92, M.white)
  box(deck, M.honey, -L / 2, 0.25, 0, 0.14, 0.53, d + 0.04)
  for (const end of [-1, 1]) {
    const x = end * (L / 2 - 0.45) * Math.cos(t),
      h = m + x * Math.tan(t)
    box(g, M.iron, x, 0.08, 0, 0.6, 0.16, d + 0.1, 0.055)
    box(g, M.oak, x, h - 0.27, 0, 0.3, 0.29, d - 0.08)
    for (const side of [-1, 1]) {
      const z = side * (d * 0.5 - 0.25)
      beam(g, M.honey, [x, 0.11, z], [x, h - 0.17, z], 0.29, 0.29)
      box(g, M.iron, x, 0.25, z, 0.36, 0.35, 0.36)
      bolt(g, x, 0.28, z + 0.19, 0.069)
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
      cyl(coils, M.chrome, x, 0.202, z, 0.088, 0.4)
      const pts = []
      for (let i = 0; i <= 60; i++) {
        let a = i * 0.375
        pts.push([x + Math.sin(a) * 0.184, i * 0.006, z + Math.cos(a) * 0.184])
      }
      cable(coils, M.red, pts, 0.053, 64)
    }
  const top = group(g, 0, 0, 0, 'springtop')
  box(top, M.iron, 0, 0.606, 0, 2.12, 0.155, 1.84, 0.045)
  box(top, M.yellow, 0, 0.688, 0, 2.1, 0.104, 1.82, 0.042)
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
  const f = group(g)
  f.rotation.y = half
  box(f, M.gun, 0, 0.08, 0, 1.38, 0.16, 1.05, 0.07)
  box(f, M.aqua, 0, 0.22, 0, 1.3, 0.27, 0.97, 0.12)
  cyl(f, M.steel, 0, 0.48, 0, 0.164, 0.58)
  cyl(f, M.jade, 0, 0.49, 0, 0.23, 0.36)
  for (let i = -1; i <= 1; i++)
    box(f, i === -1 ? M.red : M.white, i * 0.19, 0.37, 0.314, 0.146, 0.08, 0.117)
  const motor = group(f, 0, 1.47, 0)
  // Cant the cage toward the player so the vanes are visible in side view.
  motor.rotation.y = -0.43
  cyl(motor, M.jade, 0, 0, -0.234, 0.46, 0.574, 'z', 48, 0.33)
  cyl(motor, M.aqua, 0, 0, -0.09, 0.91, 0.3, 'z', 48, 0.78, true)
  cyl(motor, M.iron, 0, 0, -0.14, 0.84, 0.06, 'z', 48)
  ring(motor, M.aqua, 0, 0, 0.067, 0.923, 0.084, 'z')
  ring(motor, M.jade, 0, 0, -0.157, 0.843, 0.054, 'z')
  const blades = group(motor, 0, 0, 0.1, 'blades')
  for (let i = 0; i < 5; i++) {
    const a = group(blades)
    a.rotation.z = i * PI * 0.4
    const b = orb(a, i === 0 ? M.yellow : M.aqua, 0.12, 0.484, 0, 0.38)
    b.scale.set(0.577, 1, 0.149)
    b.rotation.z = -0.49
    b.rotation.y = 0.37
  }
  for (let i = 1; i <= 5; i++) ring(motor, M.steel, 0, 0, 0.328 - i * i * 0.007, 0.18 * i, 0.016, 'z')
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    rod(motor, M.steel, [0, 0, 0.364], [0.91 * Math.cos(a), 0.91 * Math.sin(a), 0.152], 0.018)
  }
  cyl(motor, M.brass, 0, 0, 0.328, 0.216, 0.085, 'z')
  orb(motor, M.red, 0, 0, 0.374, 0.144).scale.z = 0.45
  cable(
    f,
    M.rubber,
    [
      [0.4, 0.19, -0.35],
      [0.85, 0.07, -0.44],
      [0.97, 0.048, 0.3],
      [1.48, 0.048, 0.28],
      [1.63, 0.048, -0.4],
    ],
    0.041,
  )
  box(f, M.gun, 1.63, 0.093, -0.58, 0.226, 0.18, 0.32)
  for (let x of [1.57, 1.69]) box(f, M.brass, x, 0.084, -0.81, 0.041, 0.072, 0.15)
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
      0.027,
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
  box(g, M.rubber, 0, 0.24, 0, 3.37, 0.436, 1.56, 0.17)
  for (const side of [-1, 1]) {
    box(g, M.gun, 0, 0.24, side * 0.78, 3.35, 0.39, 0.065, 0.03)
    for (const sign of [-1, 1]) {
      box(g, M.yellow, 0, 0.24 + sign * 0.172, side * 0.816, 3.1, 0.055, 0.054)
    }
  }
  for (const sign of [-1, 1]) {
    const axle = group(g, sign * 1.48, 0.24, 0, 'axle' + sign)
    const roller = group(axle, 0, 0, 0, 'roller' + sign)
    cyl(roller, M.iron, 0, 0, 0, 0.176, 1.73, 'z')
    for (const side of [-1, 1]) {
      ring(roller, M.brass, 0, 0, side * 0.86, 0.16, 0.034, 'z')
      box(roller, M.steel, 0, 0, side * 0.87, 0.057, 0.27, 0.023)
      cyl(roller, M.gun, 0, 0, side * 0.89, 0.061, 0.032, 'z', 6)
    }
  }
  // Combine repeating slats into four sections to keep the draw count low.
  for (let i = 0; i < 4; i++) {
    const tread = group(g, (i - 1.5) * 0.75, 0, 0, 'tread' + i)
    for (let j = -1; j <= 1; j++) {
      box(tread, M.iron, j * 0.25, 0.464, 0, 0.042, 0.026, 1.51, 0.007)
    }
    arrow(tread, 0, 0.482, 0, 1.18, M.yellow)
    for (const side of [-1, 1]) {
      for (const sign of [-1, 1]) {
        box(tread, M.yellow, 0, 0.24 + sign * 0.052, side * 0.821, 0.225, 0.059, 0.018, 0.006).rotation.z =
          -sign * 0.54
      }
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
          0.011,
        )
        break
      case 'domino':
        box(g, M.white, 0, 0, 0, w, h, d, 0.073)
        for (let s of [-1, 1]) {
          box(g, M.gun, 0.171 * s, 0, 0, 0.01, 0.032, 0.767)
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
      case 'plank':
      case 'wall':
        box(g, M.pine, 0, type === 'seesaw' ? 0 : h / 2, 0, w, type === 'seesaw' ? 0.22 : h, d, 0.035)
        if (type === 'wall') {
          for (let y of [0.12, 1.72]) box(g, M.iron, 0, y, 0, 0.32, 0.205, d)
        } else
          for (let s of [-1, 1]) {
            box(g, M.iron, s * (w / 2 - 0.18), type === 'seesaw' ? 0 : h / 2, 0, 0.232, 0.235, d + 0.023)
            bolt(g, s * (w / 2 - 0.18), type === 'seesaw' ? 0 : h / 2, d / 2 + 0.017)
          }
        if (type === 'seesaw') {
          cyl(g, M.steel, 0, 0, 0, 0.135, 1.64, 'z')
          bolt(g, 0, 0, 0.82, 0.119)
        }
        break
      case 'block':
        box(g, M.red, 0, 0, 0, w, h, d, 0.055)
        for (let i = -1; i <= 1; i++) cyl(g, M.walnut, i * 0.39, 0.316, 0, 0.132, 0.015)
        break
      case 'magnet':
        mesh(g, new T.TorusGeometry(0.55, 0.22, 10, 40, PI), M.red, -0.06, 0.66, 0).rotation.set(
          0,
          half,
          half,
        )
        for (let s of [-1, 1]) {
          box(g, M.red, 0.238, 0.64, s * 0.55, 0.65, 0.445, 0.448)
          box(g, M.chrome, 0.62, 0.64, s * 0.55, 0.31, 0.456, 0.451)
        }
        box(g, M.iron, 0, 0.195, 0, 1.49, 0.39, 1.5)
        break
      case 'bumper':
      case 'button':
        pad(g, type, w, h)
        break
      case 'drum':
        cyl(g, M.blue, 0, 0, 0, 0.58, h)
        for (let i = -1; i <= 1; i++) ring(g, M.steel, 0, i * 0.776, 0, 0.57, 0.045)
        cyl(g, M.chrome, 0.28, 0.825, 0, 0.108, 0.035)
        break
      case 'dynamite': {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) cyl(g, M.red, i * 0.29, 0.55, j * 0.29, 0.15, 1.1)
        for (let y of [0.23, 0.832]) box(g, M.iron, 0, y, 0, 0.916, 0.14, 0.909)
        plate(g, textMaterial('TNT'), 0, 0.54, 0.46, 0.79, 0.434)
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
        box(g, M.stripe, 0, h / 2, 0, w, 0.6, d)
        cyl(g, M.iron, 0, h / 2, 0, 0.24, 0.43, 'z')
        for (const side of [-1, 1]) {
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
  box(g, M.gun, 0, 0.07, 0, 1.34, 0.14, 1.62)
  for (const z of [-0.73, 0.73])
    for (const x of [-0.52, 0.52]) beam(g, M.yellow, [x, 0.14, z], [0, 1.05, z], 0.207, 0.137)
  stand = batch(g)
  return stand.clone()
}
