import { box, group, cyl, rod, cable, ring, bolt, orb, PI } from '../../shapes.js'
import { mat as M, standard } from '../../materials.js'

const sky = standard(0xbde8ff, 0.05, 0.6)
const shadow = standard(0x568adb, 0.02, 0.7)
const water = standard(0x0099ff, 0.29, 0.14, { emissive: 0x003592 })
const foam = standard(0x7dfbff, 0.1, 0.23, { emissive: 0x157a90 })
const clay = standard(0xc84016, 0.02, 0.72)
const soil = standard(0x522716)
const grass = standard(0x18862d, 0.02, 0.58)
const petal = standard(0xff2763, 0.06, 0.39)

function oval(g, m, x, y, z, w, h, d) {
  const o = orb(g, m, x, y, z, 0.1)
  o.scale.set(w * 10, h * 10, d * 10)
  return o
}

function drop(root) {
  const g = group(root, 0, 0, 0, 'gardenDrop')
  orb(g, water, 0, -0.028, 0, 0.193)
  cyl(g, water, 0, 0.11, 0, 0.023, 0.22, 'y', 18, 0.17)
  oval(g, foam, -0.081, -0.06, 0.157, 0.047, 0.091, 0.017).rotation.z = -0.33
  orb(g, M.paper, -0.068, 0.058, 0.139, 0.033)
  oval(g, foam, 0.11, -0.107, 0.112, 0.031, 0.035, 0.022)
}

function cloud(g) {
  const billow = group(g, 0, 0.54, 0, 'gardenCloud')
  oval(billow, shadow, 0, -0.182, 0, 1.23, 0.28, 0.54)
  for (const [x, y, r] of [
    [-0.87, -0.024, 0.423],
    [-0.48, 0.105, 0.476],
    [0.1, 0.145, 0.554],
    [0.52, 0.07, 0.434],
    [0.896, -0.047, 0.394],
  ]) {
    orb(billow, sky, x, y, 0, r)
    oval(billow, M.paper, x, y + 0.085, 0.194, r * 0.86, r * 0.735, r * 0.66)
  }
  for (let i = -1; i < 2; i++) oval(billow, water, i * 0.39, -0.466, 0.212, 0.06, 0.086, 0.067)
}

function pot(g) {
  cyl(g, clay, 0, 0.404, 0, 0.729, 0.79, 'y', 32, 0.514)
  cyl(g, M.copper, 0, 0.821, 0, 0.795, 0.211)
  ring(g, M.yellow, 0, 0.724, 0, 0.78, 0.027)
  ring(g, M.honey, 0, 0.92, 0, 0.776, 0.031)
  cyl(g, soil, 0, 0.93, 0, 0.738, 0.037)
  ring(g, M.yellow, 0, 0.2, 0, 0.576, 0.027)
  oval(g, water, 0, 0.467, 0.65, 0.116, 0.129, 0.034)
  cyl(g, water, 0, 0.595, 0.674, 0.001, 0.18, 'y', 12, 0.098)
  const leaves = group(g, 0, 0.946, 0, 'gardenLeaves')
  cyl(leaves, grass, 0, 0.421, 0, 0.048, 0.853)
  for (const s of [-1, 1]) {
    oval(leaves, s > 0 ? M.lime : grass, s * 0.233, 0.23, 0, 0.316, 0.113, 0.136).rotation.z = s * 0.56
    rod(leaves, grass, [0, 0.069, 0.118], [s * 0.4, 0.32, 0.097], 0.018)
  }
  const bloom = group(g, 0, 1.71, 0, 'gardenBloom')
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    oval(bloom, petal, Math.sin(a) * 0.288, Math.cos(a) * 0.288, 0, 0.156, 0.229, 0.138).rotation.z = -a
  }
  oval(bloom, M.yellow, 0, 0, 0.085, 0.25, 0.25, 0.2)
  for (const sign of [-1, 1]) orb(bloom, M.rubber, 0.079 * sign, 0.02, 0.262, 0.028)
  cable(
    bloom,
    soil,
    [
      [-0.09, -0.07, 0.267],
      [0, -0.117, 0.26],
      [0.09, -0.07, 0.267],
    ],
    0.013,
    9,
  )
  leaves.scale.y = 0.54
  bloom.position.y = 1.4
  bloom.scale.setScalar(0.35)
}

function wheel(g) {
  const axis = group(g, 0, 1.2, 0, 'gardenWheel')
  for (let i = 0; i < 8; i++) {
    const spoke = group(axis)
    spoke.rotation.z = (i * PI) / 4
    box(spoke, M.honey, 0, 0.547, 0, 0.14, 0.92, 0.206, 0.028)
    box(spoke, M.jade, 0, 1.038, 0, 0.34, 0.196, 0.676, 0.026).rotation.z = 0.35
    box(spoke, M.aqua, -0.136, 1.044, 0, 0.104, 0.286, 0.69, 0.026).rotation.z = 0.35
    bolt(spoke, 0, 0.859, 0.331, 0.055)
  }
  for (const s of [-1, 1]) {
    ring(axis, M.brass, 0, 0, s * 0.237, 0.86, 0.088, 'z')
    ring(axis, M.iron, 0, 0, s * 0.237, 0.71, 0.041, 'z')
  }
  cyl(axis, M.copper, 0, 0, 0, 0.27, 0.643, 'z')
  bolt(axis, 0, 0, 0.337, 0.164, 'z', M.brass)
  const led = group(g, 0, 1.2, 0.404, 'gardenCurrent')
  ring(led, foam, 0, 0, 0, 0.239, 0.032, 'z')
  led.visible = false
}

function pump(g) {
  box(g, M.gun, 0, 0.115, 0, 1.99, 0.21, 1, 0.047)
  box(g, M.aqua, 0, 0.266, 0, 1.864, 0.176, 0.889, 0.042)
  cyl(g, M.jade, -0.276, 0.842, 0, 0.509, 1.079)
  for (const y of [0.348, 1.324]) cyl(g, M.brass, -0.276, y, 0, 0.539, 0.119)
  const plunger = group(g, -0.276, 1.35, 0, 'gardenPiston')
  cyl(plunger, M.chrome, 0, 0.149, 0, 0.123, 0.34)
  cyl(plunger, M.red, 0, 0.352, 0, 0.097, 0.832, 'x')
  cable(
    g,
    M.copper,
    [
      [0.408, 0.313, 0],
      [0.439, 0.98, 0],
      [0.605, 1.24, 0],
      [0.921, 1.25, 0],
    ],
    0.158,
    16,
  )
  cyl(g, M.brass, 0.887, 1.25, 0, 0.223, 0.225, 'x')
  cyl(g, M.rubber, 1.001, 1.25, 0, 0.144, 0.013, 'x')
  cyl(g, M.iron, -0.276, 0.838, 0.46, 0.345, 0.161, 'z')
  cyl(g, M.white, -0.276, 0.838, 0.545, 0.302, 0.024, 'z')
  ring(g, M.chrome, -0.276, 0.838, 0.55, 0.317, 0.03, 'z')
  for (let i = -3; i <= 3; i++) {
    const a = (i * PI) / 7
    box(
      g,
      i === 3 ? M.red : M.gun,
      -0.276 + 0.233 * Math.sin(a),
      0.838 + 0.233 * Math.cos(a),
      0.57,
      0.014,
      0.048,
      0.01,
      0,
    ).rotation.z = -a
  }
  const needle = group(g, -0.276, 0.838, 0.582, 'gardenNeedle')
  box(needle, M.red, 0, 0.083, 0, 0.031, 0.226, 0.018)
  cyl(needle, M.gun, 0, 0, 0.01, 0.05, 0.034, 'z', 12)
  needle.rotation.z = 1.25
  for (const s of [-1, 1]) bolt(g, s * 0.796, 0.118, 0.501, 0.054)
}

const builders = { rainCloud: cloud, waterDrop: drop, flowerPot: pot, waterWheel: wheel, waterPump: pump }
export function build(g, type) {
  builders[type](g)
}

export function animate(n, anim, time) {
  const age = n.active ? Math.max(0, time - n.activatedAt) : 0
  const impulse = Math.max(0, 1 - (time - n.pulse) * 4)
  if (anim.gardenDrop) {
    // Keep the rounded end of the droplet facing into its direction of travel.
    const v = n.body.linvel(),
      q = n.body.rotation()
    const speed = Math.hypot(v.x, v.y)
    const stretch = 1 + Math.min(0.32, speed * 0.023)
    const o = anim.gardenDrop
    o.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch))
    o.rotation.z = (speed > 0.2 ? Math.atan2(v.x, -v.y) : 0) - 2 * Math.atan2(q.z, q.w)
  }
  if (anim.gardenCloud) {
    const o = anim.gardenCloud
    o.position.y = 0.54 + 0.05 * Math.sin(4 * time)
    o.scale.set(1 + 0.066 * impulse, 1 - 0.159 * impulse, 1)
  }
  if (anim.gardenPiston) {
    anim.gardenPiston.position.y = 1.35 - 0.217 * impulse
    anim.gardenNeedle.rotation.z = n.active ? -0.685 - 0.547 * impulse : 1.25
  }
  if (anim.gardenWheel && n.active) {
    const coast = Math.max(0, time - n.pulse)
    anim.gardenWheel.rotation.z = n.spin * 5 * (age - coast + (1 - Math.exp(-coast * 1.3)) / 1.3)
    anim.gardenCurrent.visible = true
  }
  if (anim.gardenBloom) {
    const opening = Math.min(1, age / 0.365),
      grow = opening * (2 - opening)
    anim.gardenLeaves.scale.y = 0.54 + 0.46 * grow
    const o = anim.gardenBloom
    o.position.y = 1.4 + 0.327 * grow
    o.scale.setScalar(0.35 + 0.65 * grow + 0.1 * Math.sin(grow * PI))
    o.rotation.z = 0.12 * grow * Math.sin(age * 6) + 0.19 * impulse
  }
}
