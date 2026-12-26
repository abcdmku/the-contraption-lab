import * as T from 'three'
import { mat as M, standard } from './materials.js'
import { PI, group, mesh, box, cyl, orb, ring, rod, cable, bolt } from './shapes.js'

const wax = standard(0xffefd2, 0.025, 0.4)
const lacquer = standard(0x1421c4, 0.22, 0.24)
const enamel = standard(0x090a11, 0.33, 0.26)
const glass = standard(0xbdfbff, 0.18, 0.16, { transparent: true, opacity: 0.46, depthWrite: false })
const luminous = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    toneMapped: false,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  })
const blaze = luminous(0xff4a0a)
const amber = luminous(0xffcb16)
const white = luminous(0xfffee8)
const beam = luminous(0xfff885, 0.31)
const halo = luminous(0xffb822, 0.16)
const vapor = luminous(0xfffcdf, 0.55)

// These groups survive geometry batching, so every instance can ignite independently.
function light(g, x, y, z) {
  const effect = group(g, x, y, z, 'lit')
  effect.visible = false
  return effect
}

// A bent teardrop with a warm white core, shared by the wick, match and exhaust.
function flame(g, x, y, z, scale = 1) {
  const fx = light(g, x, y, z)
  const body = group(fx)
  body.scale.setScalar(scale)
  const profile = [
    [0, 0],
    [0.078, 0.029],
    [0.136, 0.114],
    [0.125, 0.182],
    [0.083, 0.276],
    [0.055, 0.342],
    [0, 0.463],
  ]
  const shape = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    18,
  )
  const points = shape.attributes.position
  for (let i = 0; i < points.count; i++) {
    const t = points.getY(i) / 0.463
    points.setX(i, points.getX(i) + 0.088 * t * t - 0.025 * Math.sin(5 * t))
  }
  for (const [mat, s, d] of [
    [blaze, 1, 0],
    [amber, 0.77, 0.066],
    [white, 0.45, 0.116],
  ]) {
    const layer = mesh(body, shape, mat, 0, 0.004, d)
    layer.scale.setScalar(s)
    layer.castShadow = false
  }
  const glow = orb(body, halo, 0, 0.193, 0, 0.243)
  glow.scale.y = 1.31
  glow.castShadow = false
  return fx
}

function candle(g) {
  cyl(g, M.iron, 0, 0.033, 0, 0.249, 0.066)
  cyl(g, M.brass, 0, 0.088, 0, 0.182, 0.085, 'y', 32, 0.26)
  cyl(g, M.brass, 0, 0.172, 0, 0.117, 0.131)
  cyl(g, M.brass, 0, 0.276, 0, 0.236, 0.108, 'y', 32, 0.126)
  ring(g, M.yellow, 0, 0.32, 0, 0.226, 0.026)
  cyl(g, wax, 0, 0.814, 0, 0.164, 0.989)
  ring(g, wax, 0, 1.3, 0, 0.143, 0.026)
  cyl(g, M.honey, 0, 1.309, 0, 0.111, 0.005)
  // Soft, irregular drips wrap around the wax rim.
  for (const [a, drop, r] of [
    [-0.87, 0.16, 0.035],
    [-0.36, 0.08, 0.044],
    [0.46, 0.29, 0.036],
    [1, 0.134, 0.039],
    [2.55, 0.18, 0.034],
  ]) {
    const x = 0.149 * Math.sin(a),
      z = 0.149 * Math.cos(a)
    cyl(g, wax, x, 1.3 - drop / 2, z, r * 1.16, drop, 'y', 12, r * 0.74)
    orb(g, wax, x, 1.3 - drop, z, r)
    orb(g, wax, x, 1.297, z, r * 1.16)
  }
  cable(
    g,
    M.rubber,
    [
      [0, 1.309, 0],
      [0, 1.39, 0],
      [-0.032, 1.45, 0],
    ],
    0.021,
  )
  flame(g, -0.014, 1.385, 0)
}

function rocket(g) {
  // The launcher uses a reinforced brass shoe around the exhaust nozzle.
  cyl(g, M.iron, 0, 0.05, 0, 0.381, 0.1)
  cyl(g, M.brass, 0, 0.131, 0, 0.269, 0.105, 'y', 24, 0.368)
  cyl(g, M.gun, 0, 0.275, 0, 0.145, 0.186, 'y', 24, 0.219)
  ring(g, M.copper, 0, 0.194, 0, 0.206, 0.025)
  cyl(g, lacquer, 0, 0.943, 0, 0.253, 1.148)
  for (const a of [0, PI, -PI / 2, PI / 2]) {
    const fin = group(g)
    fin.rotation.y = a
    fin.scale.x = Math.abs(a) === PI / 2 ? 0.86 : 1.08
    const outline = new T.Shape()
    outline.moveTo(0.164, 0.384)
    outline.lineTo(0.451, 0.141)
    outline.lineTo(0.436, 0.562)
    outline.lineTo(0.195, 0.842)
    outline.closePath()
    const shape = new T.ExtrudeGeometry(outline, {
      depth: 0.062,
      bevelThickness: 0.011,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
    mesh(fin, shape, M.yellow, 0, 0, -0.031)
  }
  for (const y of [0.381, 0.488, 1.46]) ring(g, M.brass, 0, y, 0, 0.25, 0.029)
  cyl(g, lacquer, 0, 1.742, 0, 0.012, 0.475, 'y', 32, 0.286)
  orb(g, M.red, 0, 1.963, 0, 0.036)
  cyl(g, M.white, 0, 1.429, 0, 0.26, 0.067)
  // Front-facing roundel on the blue enamel casing.
  cyl(g, M.brass, 0, 1.106, 0.227, 0.145, 0.058, 'z')
  cyl(g, M.aqua, 0, 1.106, 0.261, 0.111, 0.026, 'z')
  orb(g, white, -0.04, 1.148, 0.276, 0.031)
  flame(g, 0, 0.176, 0.05, 1.46).rotation.z = PI
  for (let i = 0; i < 4; i++) {
    const puff = group(g, 0, 0, 0, 'exhaust' + i)
    puff.visible = false
    orb(puff, vapor, 0, 0, 0, 0.214).castShadow = false
    orb(puff, vapor, i % 2 ? 0.157 : -0.157, -0.083, 0.018, 0.151).castShadow = false
  }
}

function bomb(g) {
  orb(g, enamel, 0, 0.49, 0, 0.49)
  const collar = group(g, 0.204, 0.912, 0)
  collar.rotation.z = -0.46
  cyl(collar, M.iron, 0, 0.036, 0, 0.147, 0.157)
  ring(collar, M.brass, 0, 0.109, 0, 0.132, 0.027)
  const fuse = group(g, 0.249, 1.01, 0, 'fuse')
  cable(
    fuse,
    M.honey,
    [
      [0, 0, 0],
      [0.055, 0.125, 0],
      [0.137, 0.144, 0],
      [0.199, 0.076, 0],
    ],
    0.038,
  )
  orb(fuse, M.rubber, 0.199, 0.076, 0, 0.041)
  const fx = light(g, 0.448, 1.086, 0)
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9,
      r = i % 2 ? 0.171 : 0.235
    rod(fx, i % 2 ? blaze : amber, [0, 0, 0], [r * Math.cos(a), r * Math.sin(a), 0], 0.017)
  }
  orb(fx, white, 0, 0, 0.026, 0.079)
}

function match(g) {
  box(g, M.iron, 0, 0.074, 0, 0.76, 0.148, 0.586, 0.044)
  box(g, M.yellow, 0, 0.16, 0, 0.694, 0.082, 0.625)
  for (const x of [-0.264, 0.264]) bolt(g, x, 0.083, 0.287, 0.044)
  const coil = []
  for (let i = 0; i <= 80; i++) {
    const a = (8 * PI * i) / 80
    coil.push([0.199 * Math.cos(a), i * 0.005, 0.199 * Math.sin(a)])
  }
  cable(group(g, 0, 0.205, 0, 'matchSpring'), M.chrome, coil, 0.04, 90)
  const stem = group(g, 0, 0, 0, 'matchStem')
  cyl(stem, M.iron, 0, 0.636, 0, 0.254, 0.094)
  ring(stem, M.brass, 0, 0.688, 0, 0.151, 0.046)
  box(stem, M.pine, 0, 0.895, 0, 0.117, 0.479, 0.119, 0.009)
  orb(stem, M.red, 0, 1.143, 0, 0.124).scale.y = 1.265
  flame(stem, 0, 1.176, 0.103, 1.18)
}

function magnifier(g) {
  box(g, M.gun, 0, 0.067, 0, 0.692, 0.134, 0.46, 0.055)
  box(g, M.brass, 0, 0.143, 0, 0.563, 0.064, 0.334)
  cyl(g, M.brass, 0, 0.366, 0, 0.072, 0.433)
  cyl(g, M.copper, 0, 0.482, 0, 0.125, 0.148)
  ring(g, M.brass, 0, 0.995, 0, 0.456, 0.069, 'z')
  ring(g, M.iron, 0, 0.995, 0.028, 0.391, 0.022, 'z')
  orb(g, glass, 0, 0.995, 0, 0.391).scale.z = 0.251
  cable(
    g,
    white,
    [
      [-0.304, 1.069, 0.082],
      [-0.238, 1.194, 0.089],
      [-0.15, 1.269, 0.088],
    ],
    0.024,
  )
  orb(g, white, -0.079, 1.293, 0.083, 0.025)
  const focus = light(g, 0, 0.995, 0)
  cyl(focus, beam, 0.54, 0, 0, 0.018, 1.068, 'x', 20, 0.338).castShadow = false
  orb(focus, amber, 1.074, 0, 0, 0.06)
  const glint = group(focus, 1.074, 0, 0.12, 'glint')
  for (let i = 0; i < 4; ++i) {
    const ray = box(glint, i % 2 ? amber : white, 0, 0, 0, i % 2 ? 0.28 : 0.49, 0.04, 0.026)
    ray.rotation.z = (i * PI) / 4
    ray.castShadow = false
  }
}

function flashlight(g) {
  const body = group(g, 0, 0.365, 0)
  cyl(body, M.steel, -0.204, 0, 0, 0.204, 1.069, 'x')
  cyl(body, M.iron, -0.684, 0, 0, 0.216, 0.126, 'x')
  for (let j = 0; j < 5; j++) ring(body, M.iron, -0.54 + j * 0.08, 0, 0, 0.205, 0.019, 'x')
  box(body, M.gun, 0.049, 0.213, 0, 0.283, 0.088, 0.197)
  box(group(g, 0, 0, 0, 'lightSwitch'), M.red, 0.024, 0.64, 0, 0.149, 0.061, 0.136)
  ring(body, M.brass, 0.286, 0, 0, 0.216, 0.042, 'x')
  cyl(body, M.chrome, 0.464, 0, 0, 0.334, 0.313, 'x', 32, 0.217)
  cyl(body, M.gun, 0.649, 0, 0, 0.361, 0.133, 'x')
  ring(body, M.brass, 0.71, 0, 0, 0.321, 0.039, 'x')
  cyl(body, M.white, 0.72, 0, 0, 0.282, 0.049, 'x')
  const glow = light(g, 0.749, 0.365, 0)
  cyl(glow, beam, 1.14, 0, 0, 0.671, 2.28, 'x', 32, 0.269).castShadow = false
  cyl(glow, amber, 0, 0, 0, 0.295, 0.043, 'x').castShadow = false
}

const builders = { candle, rocket, bomb, match, magnifier, flashlight }
export function fire(g, type) {
  builders[type](g)
}
