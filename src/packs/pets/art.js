import * as T from 'three'
import { group, mesh, box, cable, cyl, ring, rod, bolt, PI } from '../../shapes.js'
import { mat as M, standard } from '../../materials.js'

const ink = standard(0x15102f)
const coral = standard(0xff4608)
const finGold = standard(0xffab06)
const pink = standard(0xff5e8d)
const mint = standard(0x8bff38)
const iris = standard(0x00b700)
const steel = standard(0x6b96df, 0.3, 0.26)
const ice = standard(0xa1faff, 0.16, 0.2)
const water = standard(0x039de2, 0.2, 0.23, { side: T.BackSide })
const glass = standard(0x80eaff, 0.19, 0.13, { transparent: true, opacity: 0.14, depthWrite: false })
const sphere = new T.SphereGeometry(1, 20, 12)
function oval(g, paint, x, y, z, w, h = w, d = w) {
  const o = mesh(g, sphere, paint, x, y, z)
  o.scale.set(w, h, d)
  return o
}

// The same goldfish is visible through the glass, in flight, and on the floor.
function fish(g) {
  const rig = group(g, 0, 0, 0, 'goldfish')
  const tail = group(rig, -0.197, 0, 0, 'fishFin')
  for (const s of [-1, 1]) {
    oval(tail, finGold, -0.132, s * 0.07, 0, 0.164, 0.076, 0.052).rotation.z = -s * 0.55
    oval(tail, coral, -0.112, s * 0.064, 0.026, 0.113, 0.025, 0.027).rotation.z = -s * 0.55
  }
  oval(rig, finGold, -0.023, 0.151, 0, 0.158, 0.1, 0.048).rotation.z = -0.24
  oval(rig, coral, 0.084, 0, 0, 0.328, 0.224, 0.157)
  oval(rig, M.white, 0.074, -0.109, 0, 0.246, 0.124, 0.142)
  for (const s of [-1, 1]) {
    oval(rig, finGold, -0.045, -0.021, 0.139 * s, 0.118, 0.065, 0.043).rotation.z = 0.54
    oval(rig, M.paper, 0.243, 0.062, 0.115 * s, 0.112, 0.115, 0.051)
    oval(rig, ink, 0.269, 0.071, 0.151 * s, 0.065, 0.075, 0.035)
    oval(rig, M.paper, 0.293, 0.105, 0.178 * s, 0.021)
    oval(rig, coral, 0.401, -0.043 + s * 0.027, 0, 0.051, 0.035, 0.067)
  }
  return rig
}

function bowl(g) {
  const globe = group(g, 0, 0, 0, 'bowl')
  // Opaque water on the far hemisphere leaves the fish readable even
  // when a single game pixel covers the fish, glass and water together.
  const profile = [
    [0, 0.1],
    [0.54, 0.1],
    [0.76, 0.32],
    [0.93, 0.65],
    [0.98, 0.99],
    [0.93, 1.31],
    [0.82, 1.55],
    [0.69, 1.72],
    [0.63, 1.83],
    [0.69, 1.9],
  ]
  const shell = (points) =>
    new T.LatheGeometry(
      points.map(([x, y]) => new T.Vector2(x, y)),
      36,
    )
  mesh(globe, shell(profile), glass, 0, 0, 0)
  mesh(globe, shell(profile.slice(0, 7)), water, 0, 0, 0)
  ring(globe, ice, 0, 1.55, 0, 0.81, 0.024)
  ring(globe, M.blue, 0, 0.091, 0, 0.55, 0.079)
  ring(globe, ice, 0, 1.9, 0, 0.68, 0.05)
  ring(globe, M.paper, 0, 1.934, 0, 0.673, 0.024)
  cyl(globe, finGold, 0, 0.2, 0, 0.68, 0.137, 'y', 24, 0.54)
  for (const s of [-1, 1]) {
    cable(
      globe,
      M.paper,
      [
        [s * 0.71, 1.46, 0.452],
        [s * 0.815, 1.19, 0.517],
        [s * 0.827, 0.94, 0.556],
      ],
      0.035,
      10,
    )
    for (let i = 0; i < 3; i++) {
      const x = s * (0.32 + 0.113 * i)
      const h = 0.53 + 0.094 * i
      cable(
        globe,
        i === 1 ? M.jade : mint,
        [
          [x, 0.224, -0.29],
          [x - 0.078, 0.344, -0.283],
          [x + 0.044, h, -0.265],
        ],
        0.049,
        10,
      )
    }
  }
  const swimmer = fish(globe)
  swimmer.position.y = 0.983
  swimmer.scale.setScalar(1.2)
  for (let i = 0; i < 3; i++) {
    const bubble = group(globe, 0.51 + (i % 2) * 0.104, 1.103 + i * 0.141, 0.09, 'bubble' + i)
    ring(bubble, ice, 0, 0, 0, 0.053 - i * 0.009, 0.013, 'z')
  }
  for (let i = 0; i < 8; i++) {
    const drop = group(g, 0, 0, 0, 'splash' + i)
    if (i % 2) oval(drop, M.blue, 0, 0, 0, 0.067, 0.147, 0.075)
    else cyl(drop, ice, 0, 0, 0, 0.137, 0.052, 'z', 3)
    drop.visible = false
  }
}

function cat(g) {
  // A black tuxedo cat with a white bib and socks, brass tag, and green eyes.
  const rig = group(g, 0, 0, 0, 'catRig')
  const torso = group(rig, 0, 0, 0, 'catBack')
  oval(torso, ink, -0.116, -0.105, 0, 0.5, 0.324, 0.321)
  oval(torso, M.paper, 0.084, -0.18, 0, 0.31, 0.25, 0.322)
  const tail = group(torso, -0.52, -0.097, 0, 'tuxTail')
  cable(
    tail,
    ink,
    [
      [0, 0, 0],
      [-0.156, 0.127, 0],
      [-0.217, 0.4, 0],
      [-0.152, 0.523, 0],
      [-0.033, 0.514, 0],
    ],
    0.073,
    18,
  )
  oval(tail, M.paper, -0.018, 0.495, 0, 0.089, 0.073, 0.074)
  cyl(torso, M.cherry, 0.267, -0.094, 0, 0.289, 0.127)
  for (const s of [-1, 1]) {
    cyl(torso, M.brass, 0.289, -0.157, s * 0.314, 0.079, 0.043, 'z')
    for (let i = 0; i < 2; i++) {
      const leg = group(rig, i ? 0.234 : -0.403, -0.239, s * 0.188, 'paw' + i + '_' + s)
      oval(leg, ink, 0, -0.126, 0, 0.111, 0.191, 0.099)
      oval(leg, M.paper, 0.038, -0.269, 0, 0.144, 0.083, 0.11)
    }
  }
  const head = group(torso, 0.282, 0.174, 0, 'tuxHead')
  oval(head, ink, 0, 0, 0, 0.35, 0.318, 0.309)
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.211, 0.248, 0)
    ear.rotation.z = -s * 0.34
    cyl(ear, ink, 0, 0, 0, 0.013, 0.36, 'y', 4, 0.186)
    for (const side of [-1, 1]) {
      cyl(ear, pink, 0, -0.022, side * 0.059, 0.007, 0.208, 'y', 4, 0.117)
      const eye = group(head, s * 0.146, 0.039, side * 0.254)
      oval(eye, mint, 0, 0, 0, 0.101, 0.117, 0.067)
      oval(eye, ink, 0.021, 0, side * 0.06, 0.038, 0.088, 0.027)
      oval(eye, M.paper, 0.035, 0.04, side * 0.078, 0.021)
      oval(head, M.paper, s * 0.075, -0.107, side * 0.277, 0.115, 0.085, 0.086)
      for (const angle of [-1, 1])
        rod(
          head,
          ink,
          [s * 0.113, -0.122, 0.33 * side],
          [s * 0.453, -0.14 + angle * 0.068, 0.36 * side],
          0.011,
        )
    }
    oval(head, pink, 0, -0.056, s * 0.352, 0.062, 0.048, 0.047)
  }
  const prize = group(head, 0.024, -0.237, 0.35, 'snack')
  oval(prize, coral, 0, 0, 0, 0.202, 0.094, 0.075)
  cyl(prize, finGold, -0.232, 0, 0, 0.12, 0.067, 'z', 3).rotation.z = PI / 2
  oval(prize, ink, 0.112, 0.026, 0.065, 0.027)
  prize.visible = false
}

function cage(g) {
  for (const y of [0.06, 1.78]) {
    const roof = y > 1
    box(g, M.blue, roof ? 0 : 0.2, y, 0, roof ? 2.8 : 2.4, 0.12, 1.08, 0.028)
    for (const s of [-1, 1]) {
      box(g, steel, roof ? 0 : 0.2, y + 0.031, 0.532 * s, roof ? 2.757 : 2.357, 0.034, 0.047)
      for (const x of [-1.305, 1.305]) bolt(g, x, y, 0.537 * s, 0.046, 'z', M.brass)
    }
  }
  box(g, steel, -1.205, 0.04, 0, 0.42, 0.036, 1.08, 0.007).rotation.z = (16 * PI) / 180
  for (const z of [-0.48, 0.48]) {
    for (const x of [-1.33, 1.33]) box(g, M.iron, x, 0.92, z, 0.109, 1.6, 0.115)
    for (const x of [-0.99, -0.49, 0, 0.49, 0.99]) cyl(g, M.chrome, x, 0.92, z, 0.026, 1.6)
  }
  for (const z of [-0.31, 0, 0.31]) cyl(g, M.iron, 1.332, 0.92, z, 0.041, 1.6)
  box(g, M.yellow, 0.264, 0.146, 0, 0.957, 0.064, 0.841)
  const gate = group(g, -1.33, 1.72, 0, 'grille')
  for (const z of [-0.334, 0, 0.334]) cyl(gate, M.steel, 0, -0.5, z, 0.044, 1)
  box(gate, M.yellow, 0, -0.5, 0.548, 0.144, 1, 0.067)
  gate.scale.y = 0.08
  const bar = group(g, -1.33, 1.64, 0, 'crossbar')
  box(bar, M.yellow, 0, 0.04, 0, 0.163, 0.08, 1.066)
  for (const s of [-1, 1]) cyl(bar, M.red, 0, 0.04, 0.578 * s, 0.098, 0.079, 'z', 12)
  const light = group(g, 0, 1.78, 0.576, 'locked')
  cyl(light, iris, 0, 0, 0, 0.134, 0.06, 'z')
  oval(light, mint, 0, 0, 0.039, 0.099, 0.099, 0.041)
  light.visible = false
}

const models = { curiousCat: cat, baitFish: fish, animalCage: cage, fishbowl: bowl }
export function build(g, type) {
  models[type](g)
}
export function animate(n, a, t) {
  if (a.goldfish) {
    a.goldfish.rotation.y = n.heading === -1 ? PI : 0
    a.fishFin.rotation.y = Math.sin(t * 15) * 0.74
  }
  if (a.bowl) {
    a.bowl.visible = !n.active
    if (!n.active) {
      a.goldfish.position.x = 0.128 * Math.sin(t * 2.8)
      a.goldfish.position.y = 0.985 + 0.09 * Math.sin(t * 5)
      for (let i = 0; i < 3; i++) a['bubble' + i].position.y = 1.135 + ((i * 0.134 + t * 0.32) % 0.396)
    } else {
      const age = t - n.activatedAt
      for (let i = 0; i < 8; i++) {
        const piece = a['splash' + i]
        piece.visible = age < 0.57
        const vx = (i - 3.5) * 1.17
        piece.position.set(vx * age, 0.84 + age * (1.3 + (i % 3)) - 4.905 * age * age, 0.48)
        piece.rotation.z = vx * age * 2
        piece.scale.setScalar(Math.max(0.01, 1 - age * 1.67))
      }
    }
  }
  if (a.catRig) {
    const stride = n.stride || 0,
      pace = n.pace || 0
    a.catRig.scale.x = n.heading ?? 1
    a.tuxTail.rotation.z = Math.sin(t * 5) * 0.28
    a.catBack.position.y = 0.014 * Math.sin(t * 6) + 0.037 * pace * Math.abs(Math.sin(stride))
    a.tuxHead.rotation.z = n.active ? -0.15 : Math.sin(t * 3.7) * 0.079
    a.snack.visible = n.active
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const paw = a['paw' + i + '_' + s],
          phase = s * (i ? 1 : -1)
        paw.rotation.z = phase * Math.cos(stride) * pace * 0.73
        paw.position.y = -0.239 + Math.max(0, phase * Math.sin(stride)) * pace * 0.065
      }
  }
  if (a.grille) {
    const drop = (n.closed || 0) * 1.52
    a.grille.scale.y = 0.08 + drop
    a.crossbar.position.y = 1.64 - drop
    a.locked.visible = n.closed === 1
  }
}
