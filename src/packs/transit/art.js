import { mat as M, standard } from '../../materials.js'
import { group, box, cyl, rod, ring, bolt, plate, PI } from '../../shapes.js'

const sky = standard(0x8beafa, 0.35, 0.14)
const glow = standard(0x80ff23, 0.12, 0.2, { emissive: 0x439900 })
const stop = standard(0xff2400, 0.12, 0.2, { emissive: 0xa50200 })

function truck(g) {
  // Tin toy with an enamel cab, chrome bumpers, and a parcel in the bed.
  box(g, M.gun, 0, -0.244, 0, 1.95, 0.18, 0.74, 0.06)
  box(g, M.red, 0, -0.1, 0, 1.96, 0.25, 0.84, 0.065)
  box(g, M.red, 0.414, 0.215, 0, 0.695, 0.714, 0.81, 0.09)
  box(g, M.red, 0.815, 0.055, 0, 0.29, 0.33, 0.76, 0.045)
  box(g, M.yellow, 0.41, 0.56, 0, 0.747, 0.089, 0.852, 0.04)
  box(g, sky, 0.495, 0.336, 0, 0.56, 0.3, 0.838, 0.062)
  box(g, M.gun, 0.376, 0.335, 0, 0.034, 0.31, 0.85, 0.02)
  box(g, M.chrome, 0.208, 0.071, 0.416, 0.134, 0.052, 0.023)
  box(g, M.oak, -0.46, 0.259, 0, 0.837, 0.613, 0.69, 0.04)
  box(g, M.yellow, -0.457, 0.259, 0, 0.157, 0.625, 0.704)
  box(g, M.yellow, -0.457, 0.259, 0, 0.855, 0.104, 0.704)
  const key = group(g, -0.457, 0.325, 0.366, 'vanKey')
  cyl(key, M.iron, 0, 0, 0.015, 0.089, 0.07, 'z', 12)
  cyl(key, M.brass, 0, 0, 0.075, 0.06, 0.117, 'z', 12)
  for (const s of [-1, 1]) ring(key, M.brass, 0.126 * s, 0, 0.136, 0.103, 0.028, 'z')
  for (const side of [-1, 1]) {
    box(g, M.red, -0.465, 0.009, 0.375 * side, 0.991, 0.245, 0.101)
    box(g, M.white, -0.465, 0.032, 0.43 * side, 0.94, 0.047, 0.023)
    box(g, M.chrome, 0.94 * side, -0.209, 0, 0.129, 0.123, 0.945)
    cyl(g, M.white, 0.96, 0.03, 0.264 * side, 0.079, 0.053, 'x', 12)
    const w = group(g, side * 0.604, -0.372, 0, side < 0 ? 'vanRear' : 'vanFront')
    cyl(w, M.iron, 0, 0, 0, 0.081, 0.848, 'z', 10)
    for (const face of [-1, 1]) {
      cyl(w, M.rubber, 0, 0, 0.397 * face, 0.252, 0.19, 'z', 24)
      cyl(w, M.chrome, 0, 0, 0.492 * face, 0.148, 0.018, 'z', 20)
      cyl(w, M.yellow, 0, 0, 0.504 * face, 0.108, 0.022, 'z', 16)
      cyl(w, M.gun, 0.059, 0, 0.519 * face, 0.034, 0.015, 'z', 8)
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6
        box(
          w,
          M.iron,
          0.205 * Math.cos(a),
          0.205 * Math.sin(a),
          0.493 * face,
          0.064,
          0.028,
          0.01,
          0,
        ).rotation.z = a
      }
    }
  }
}

function depot(g) {
  for (const x of [-1.249, 1.249]) {
    box(g, M.gun, x, 0.117, -0.569, 0.31, 0.234, 0.34)
    box(g, M.blue, x, 0.897, -0.569, 0.206, 1.66, 0.22)
    for (const y of [0.36, 0.7, 1.04, 1.38]) box(g, M.white, x, y, -0.569, 0.212, 0.152, 0.228)
  }
  box(g, M.blue, 0, 1.79, 0, 2.798, 0.44, 1.43, 0.09)
  box(g, M.yellow, 0, 2.029, 0, 2.69, 0.141, 1.32, 0.055)
  plate(g, M.flag, 0, 1.779, 0.723, 2.56, 0.3)
  const sign = group(g, 0, 1.807, 0.757)
  cyl(sign, M.brass, 0, 0, 0, 0.303, 0.047, 'z')
  cyl(sign, M.gun, 0, 0, 0.037, 0.247, 0.039, 'z')
  for (const s of [-1, 1]) rod(sign, M.yellow, [-0.056, s * 0.135, 0.09], [0.087, 0, 0.09], 0.042)
  const check = group(g, 0, 1.807, 0.83, 'vanCheck')
  check.position.z = 0.921
  cyl(check, glow, 0, 0, 0.012, 0.241, 0.029, 'z')
  rod(check, M.gun, [-0.14, 0, 0.034], [-0.036, -0.092, 0.034], 0.035)
  rod(check, M.gun, [-0.036, -0.092, 0.034], [0.137, 0.103, 0.034], 0.035)
  check.visible = false
}

function signal(g) {
  box(g, M.gun, 0, 0.875, 0, 0.893, 1.749, 0.676, 0.11)
  box(g, M.yellow, 0, 0.877, 0.285, 0.828, 1.647, 0.193, 0.066)
  box(g, M.iron, 0, 0.875, 0.386, 0.689, 1.527, 0.064)
  for (const y of [0.532, 1.213]) {
    cyl(g, M.rubber, 0, y, 0.444, 0.285, 0.11, 'z', 24)
    ring(g, M.brass, 0, y, 0.505, 0.255, 0.024, 'z')
    box(g, M.gun, 0, y + 0.3, 0.48, 0.633, 0.081, 0.356, 0.033)
    const lens = group(g, 0, y, 0.512, y < 1 ? 'vanGreen' : 'vanRed')
    cyl(lens, y < 1 ? glow : stop, 0, 0, 0, 0.223, 0.071, 'z', 24)
    box(lens, M.white, -0.064, 0.091, 0.04, 0.112, 0.05, 0.009)
    lens.visible = y > 1
  }
}

function drawbridge(g) {
  box(g, M.iron, 0, 2, 0, 0.336, 3.965, 1.356)
  box(g, M.honey, -0.168, 2, 0, 0.067, 3.98, 1.359)
  for (const side of [-1, 1]) {
    box(g, M.red, 0.049, 2, 0.684 * side, 0.283, 3.941, 0.071)
    for (let i = 0; i < 6; i++)
      box(g, M.white, 0.047, 0.514 + i * 0.606, 0.685 * side, 0.296, 0.26, 0.082).rotation.z = -0.32
  }
  cyl(g, M.gun, 0, 0.2, 0, 0.238, 1.466, 'z', 20)
  bolt(g, 0, 0.2, 0.755, 0.136, 'z', M.brass)
  bolt(g, 0, 3.839, 0.719, 0.082)
}

function lift(g) {
  box(g, M.gun, 0, 0.25, 0, 3.484, 0.465, 1.425, 0.07)
  box(g, M.yellow, 0, 0.418, 0, 3.49, 0.164, 1.441, 0.056)
  plate(g, M.stripe, 0, 0.207, 0.718, 3.264, 0.199)
  box(g, M.red, 0, 0.491, 0, 1.103, 0.033, 1.391)
  const frame = group(g, 0, 0, 0, 'vanHydraulics')
  for (const x of [-0.92, 0.92]) {
    cyl(frame, M.chrome, x, -0.5, 0, 0.124, 1, 'y', 14)
    cyl(frame, M.blue, x, -0.8, 0, 0.17, 0.4, 'y', 14)
    cyl(frame, M.brass, x, -0.6, 0, 0.196, 0.052, 'y', 14)
    bolt(g, x, 0.2, 0.737, 0.094, 'z', M.brass)
  }
  frame.visible = false
}

const builders = { truck, depot, signal, drawbridge, freightLift: lift }
export function build(g, type) {
  builders[type](g)
}
export function animate(n, anim, time) {
  if (anim.vanRear) {
    anim.vanFront.rotation.z = anim.vanRear.rotation.z = -(n.turns || 0)
    anim.vanKey.rotation.z = (n.turns || 0) * 0.17
  }
  if (anim.vanRed) {
    anim.vanGreen.visible = n.active
    anim.vanRed.visible = !n.active
  }
  if (anim.vanCheck) {
    anim.vanCheck.visible = n.active
    if (n.active) anim.vanCheck.scale.setScalar(1 + 0.1 * Math.sin(14 * (time - n.activatedAt)))
  }
  if (anim.vanHydraulics) {
    anim.vanHydraulics.visible = n.rise > 0.01
    anim.vanHydraulics.scale.y = n.rise || 0.001
  }
}
