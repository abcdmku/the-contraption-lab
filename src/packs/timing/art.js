import { box, orb, cyl, ring, rod, bolt, group, PI } from '../../shapes.js'
import { mat as M, standard } from '../../materials.js'

const enamel = standard(0x1256ed, 0.2, 0.3)
const honey = standard(0xffd322, 0.25, 0.37)
const coffee = standard(0x612008, 0.11, 0.22)
const glint = standard(0xffebbb, 0.16, 0.19)
const hotter = standard(0xff4e05, 0.16, 0.35, { emissive: 0xfa3200, emissiveIntensity: 0.64 })

function eggTimer(g) {
  // Stepped enamel shell, clock hand and brass kitchen bell.
  box(g, M.rubber, 0, 0.07, 0, 1.27, 0.14, 0.84, 0.045)
  box(g, M.red, 0, 0.16, 0, 1.42, 0.19, 0.94, 0.063)
  cyl(g, M.cherry, 0, 0.71, 0, 0.726, 0.81, 'z', 40)
  ring(g, M.red, 0, 0.71, -0.401, 0.55, 0.042, 'z')
  cyl(g, M.gun, 0, 0.71, 0.401, 0.616, 0.09, 'z')
  cyl(g, M.white, 0, 0.71, 0.454, 0.516, 0.057, 'z')
  ring(g, M.chrome, 0, 0.71, 0.46, 0.556, 0.047, 'z')
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const r = i % 3 ? 0.449 : 0.421
    box(
      g,
      M.rubber,
      r * Math.sin(a),
      0.71 + r * Math.cos(a),
      0.49,
      i % 3 ? 0.035 : 0.066,
      i % 3 ? 0.077 : 0.132,
      0.021,
      0,
    ).rotation.z = -a
  }
  const hand = group(g, 0, 0.71, 0.529, 'timerHand')
  box(hand, M.red, 0, 0.116, 0, 0.059, 0.576, 0.056)
  cyl(hand, M.red, 0, 0.337, 0, 0.042, 0.15, 'y', 8, 0.093)
  cyl(hand, M.gun, 0, 0, 0.04, 0.086, 0.067, 'z')
  cyl(g, M.steel, 0, 1.383, 0, 0.122, 0.233)
  const cap = group(g, 0, 1.393, 0, 'timerCap')
  orb(cap, honey, 0, 0.012, 0, 0.469).scale.y = 0.39
  ring(cap, M.brass, 0, -0.012, 0, 0.46, 0.027)
  cyl(cap, M.gun, 0, 0.214, 0, 0.081, 0.098, 'y', 8)
}

function hopper(g) {
  for (const s of [-1, 1]) {
    const jaw = group(g, 1.02 * s, 1.28)
    jaw.rotation.z = (-s * (21 * PI)) / 180
    box(jaw, enamel, 0, 0, 0, 0.16, 1.08, 1.18, 0.03)
    box(jaw, M.chrome, 0, 0.485, 0, 0.224, 0.109, 1.244)
    box(jaw, M.aqua, 0, 0, 0.6, 0.059, 0.844, 0.029)
    box(g, M.gun, s * 0.9, 0.405, 0, 0.26, 0.81, 1.18)
    box(g, enamel, s * 0.916, 0.435, 0, 0.257, 0.69, 1.25)
    const shutter = group(g, 0.385 * s, 0.135, 0, 'shutter' + s)
    box(shutter, honey, 0, 0, 0, 0.77, 0.16, 1.18)
    for (let i = -1; i <= 1; i++)
      box(shutter, M.rubber, i * 0.235, 0, 0.583, 0.08, 0.17, 0.029, 0).rotation.z = -0.47
    for (const z of [-0.633, 0.633]) {
      cyl(g, M.rubber, s * 0.89, 0.174, z, 0.171, 0.056, 'z', 18)
      ring(g, M.chrome, s * 0.89, 0.174, z, 0.148, 0.025, 'z')
    }
    bolt(g, s * 0.89, 0.174, 0.663, 0.099, 'z', M.brass)
    bolt(g, s * 0.915, 0.67, 0.625, 0.06)
  }
  // The rear sight stays behind the load and points down the chute.
  box(g, M.iron, 0, 0.46, -0.594, 1.82, 0.56, 0.085)
  for (const side of [-1, 1])
    box(g, honey, 0.13 * side, 0.46, -0.535, 0.361, 0.098, 0.047).rotation.z = side * 0.72
}

function metronome(g) {
  box(g, M.walnut, 0, 0.15, 0, 1.61, 0.3, 0.9, 0.072)
  box(g, M.brass, 0, 0.26, 0, 1.61, 0.079, 0.916, 0.016)
  box(g, M.oak, 0, 0.525, 0, 1.25, 0.571, 0.851, 0.082)
  for (const s of [-1, 1]) {
    box(g, M.walnut, 0.524 * s, 0.495, 0, 0.085, 0.429, 0.859).rotation.z = 0.13 * s
    bolt(g, 0.571 * s, 0.12, 0.455, 0.062)
  }
  for (let i = -3; i <= 3; i++)
    box(g, i ? M.brass : M.white, i * 0.125, 0.749, 0.43, 0.034, 0.091, 0.032, 0).rotation.z = -i * 0.25
  const arm = group(g, 0, 0.6, 0, 'beatArm')
  // The rod exits a slot in the cabinet, then rises to a rubber striker.
  box(arm, honey, 0, 0.93, 0, 0.136, 1.86, 0.34)
  box(arm, M.iron, 0, 1.035, 0.17, 0.039, 1.165, 0.025, 0)
  cyl(arm, M.brass, 0, 1.125, 0, 0.178, 0.261, 'y', 8, 0.21)
  ring(arm, M.iron, 0, 1.118, 0, 0.183, 0.029)
  orb(arm, M.cherry, 0, 1.86, 0, 0.285)
  ring(arm, M.brass, 0, 1.86, 0, 0.276, 0.023)
  cyl(g, M.gun, 0, 0.6, 0.431, 0.211, 0.119, 'z')
  ring(g, M.brass, 0, 0.6, 0.49, 0.173, 0.03, 'z')
  bolt(g, 0, 0.6, 0.5, 0.107)
}

function coffeeMaker(g) {
  box(g, M.rubber, -0.41, 0.083, 0, 1.47, 0.166, 1.03, 0.052)
  box(g, enamel, -0.41, 0.19, 0, 1.48, 0.118, 1.12, 0.043)
  box(g, M.jade, -0.47, 0.892, 0, 1.17, 1.33, 1.02, 0.105)
  box(g, M.aqua, -0.49, 0.918, 0.002, 0.95, 1.241, 1.093, 0.071)
  box(g, M.chrome, 0, 1.599, 0, 2.17, 0.108, 1.091)
  box(g, enamel, 0, 1.812, 0, 2.15, 0.365, 1.12, 0.077)
  box(g, M.white, -0.252, 1.803, 0.564, 1.282, 0.063, 0.04)
  for (let i = 0; i < 3; i++) box(g, M.gun, 0.61 + i * 0.129, 1.818, 0.564, 0.06, 0.198, 0.04)
  // Exposed brew group and a clear level gauge.
  cyl(g, M.gun, 0.85, 1.472, 0, 0.253, 0.159)
  cyl(g, M.copper, 0.85, 1.424, 0, 0.241, 0.11, 'y', 24, 0.117)
  cyl(g, M.brass, 0.85, 1.33, 0, 0.115, 0.09)
  ring(g, M.iron, 0.85, 1.29, 0, 0.092, 0.023)
  box(g, M.gun, -0.487, 0.774, 0.561, 0.7, 0.713, 0.1, 0.043)
  box(g, glint, -0.487, 0.774, 0.615, 0.591, 0.601, 0.045)
  const liquid = group(g, -0.487, 0.476, 0.65, 'coffeeLevel')
  box(liquid, coffee, 0, 0.293, 0, 0.557, 0.586, 0.04)
  for (let i = 0; i < 3; i++) box(g, M.white, -0.681, 0.63 + 0.145 * i, 0.681, 0.19, 0.031, 0.03, 0)
  rod(g, M.white, [-0.328, 0.531, 0.679], [-0.328, 1.02, 0.679], 0.024)
  cyl(g, M.gun, -0.666, 1.317, 0.555, 0.137, 0.137, 'z')
  const heat = group(g, -0.666, 1.317, 0.64, 'brewLight')
  orb(heat, hotter, 0, 0, 0, 0.103)
  bolt(g, -0.251, 1.308, 0.564, 0.09)
}

function coffeeDrop(g) {
  orb(g, coffee, 0, 0, 0, 0.2)
  orb(g, glint, -0.066, 0.094, 0.15, 0.036)
}

const builders = { eggTimer, hopper, metronome, coffeeMaker, coffeeDrop }
export function build(g, type) {
  builders[type](g)
}

export function animate(n, a, time) {
  switch (n.type) {
    case 'eggTimer': {
      a.timerHand.rotation.z = -2 * PI * (n.elapsed ?? 0)
      const t = time - n.pulse
      a.timerCap.rotation.z = 0.372 * Math.sin(71 * t) * Math.exp(-4 * t)
      break
    }
    case 'hopper': {
      for (const s of [-1, 1]) {
        const shutter = a['shutter' + s]
        const open = n.opening ?? 0
        shutter.visible = open < 1
        shutter.scale.x = Math.max(0.001, 1 - open)
        shutter.position.x = 0.385 * s * (1 + open)
      }
      break
    }
    case 'metronome':
      a.beatArm.rotation.z = n.swing ?? 0
      break
    case 'coffeeMaker':
      a.brewLight.scale.setScalar(n.active ? 0.27 : 0.47 + 0.53 * (n.heat ?? 0))
      a.coffeeLevel.scale.y = 1 - 0.23 * (n.poured ?? 0)
      break
  }
}
