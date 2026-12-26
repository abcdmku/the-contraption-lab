import * as T from 'three'
import { mat as M, standard } from './materials.js'
import { PI, group, mesh, box, cyl, ring, bolt, cable, orb } from './shapes.js'

const navy = standard(0x111537, 0.16, 0.48)
const silver = standard(0xc4dbf2, 0.24, 0.39)
const brass = standard(0xffb312, 0.27, 0.39)

// Cut both faces and bevel the edges of the same plate, including its spokes.
function wheelPlate(g, material, profile, depth, bevel) {
  mesh(
    g,
    new T.ExtrudeGeometry(profile, {
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 9,
    }),
    material,
    0,
    0,
    -depth / 2,
  )
}

function gear(g) {
  const wheel = group(g, 0, 0.76, 0, 'wheel')
  const outline = new T.Shape()
  const teeth = 12
  // A little clearance between teeth lets neighbouring cogs interleave.
  for (let i = 0; i < teeth; i++) {
    for (const [t, r] of [
      [-0.5, 0.57],
      [-0.28, 0.57],
      [-0.19, 0.665],
      [-0.105, 0.746],
      [0.105, 0.746],
      [0.19, 0.665],
      [0.28, 0.57],
    ]) {
      const a = ((i + t) * 2 * PI) / teeth
      const x = r * Math.cos(a),
        y = r * Math.sin(a)
      if (i === 0 && t === -0.5) outline.moveTo(x, y)
      else outline.lineTo(x, y)
    }
  }
  outline.closePath()
  // Swept spokes leave a visible direction cue even when the wheel turns
  // slowly. The apertures are real openings through both sides.
  const spokes = 5
  for (let i = 0; i < spokes; i++) {
    const a = (2 * PI * i) / spokes
    const hole = new T.Path()
    const point = (u, v) => new T.Vector2(u, v).rotateAround(new T.Vector2(), a)
    const profile = [
      [0.064, 0.245],
      [0.155, 0.318],
      [0.218, 0.41],
      [0.202, 0.455],
      [0.099, 0.485],
      [-0.042, 0.496],
      [-0.139, 0.472],
      [-0.16, 0.439],
      [-0.12, 0.338],
      [-0.061, 0.262],
      [-0.032, 0.24],
    ]
    hole.setFromPoints(profile.map(([x, y]) => point(x, y)))
    hole.closePath()
    outline.holes.push(hole)
  }
  wheelPlate(wheel, silver, outline, 0.158, 0.014)
  cyl(wheel, navy, 0, 0, 0, 0.224, 0.244, 'z', 48)
  for (const side of [-1, 1]) {
    ring(wheel, navy, 0, 0, 0.091 * side, 0.536, 0.029, 'z')
    ring(wheel, M.chrome, 0, 0, 0.095 * side, 0.576, 0.014, 'z')
    ring(wheel, M.copper, 0, 0, 0.119 * side, 0.188, 0.025, 'z')
    cyl(wheel, brass, 0, 0, 0.136 * side, 0.154, 0.044, 'z', 6)
    for (let j = 0; j < spokes; j++) {
      const stud = group(wheel)
      stud.rotation.z = ((j - 0.5) * 2 * PI) / spokes
      const r = j === 0 ? 0.092 : 0.054
      cyl(stud, navy, 0, 0.377, 0.095 * side, r, 0.014, 'z', 12)
      cyl(stud, j === 0 ? M.red : brass, 0, 0.377, 0.112 * side, r * 0.78, 0.027, 'z', 6)
    }
  }
  cyl(g, navy, 0, 0.76, 0, 0.074, 0.34, 'z')
}

function pulley(g) {
  const wheel = group(g, 0, 0.45, 0, 'wheel')
  // The channel between the two flanges takes a belt along local z=0.
  cyl(wheel, navy, 0, 0, 0, 0.331, 0.16, 'z', 48)
  ring(wheel, M.gun, 0, 0, 0, 0.323, 0.015, 'z')
  for (const side of [-1, 1]) {
    const flange = group(wheel, 0, 0, side * 0.097)
    const disc = new T.Shape()
    disc.absarc(0, 0, 0.431, 0, 2 * PI, false)
    for (let i = 0; i < 5; i++) {
      const a = (2 * PI * i) / 5
      const hole = new T.Path()
      hole.absarc(0.245 * Math.cos(a), 0.245 * Math.sin(a), 0.086, 0, 2 * PI, true)
      disc.holes.push(hole)
    }
    wheelPlate(flange, silver, disc, 0.038, 0.0075)
    ring(flange, brass, 0, 0, side * 0.018, 0.417, 0.033, 'z')
    ring(flange, navy, 0, 0, side * 0.026, 0.364, 0.024, 'z')
    cyl(flange, navy, 0, 0, side * 0.028, 0.157, 0.035, 'z')
    cyl(flange, M.copper, 0, 0, side * 0.044, 0.116, 0.018, 'z', 24)
    box(flange, M.blue, -0.251, 0, 0.038 * side, 0.191, 0.114, 0.022, 0.006)
    cyl(flange, M.paper, -0.274, 0, 0.052 * side, 0.041, 0.017, 'z', 10)
  }
  cyl(g, brass, 0, 0.45, 0, 0.081, 0.34, 'z', 6)
}

function jack(g) {
  const lift = group(g, 0, 0, 0, 'lift')
  const ram = group(g, 0, 0.17, 0, 'ram')
  box(g, M.iron, 0, 0.061, 0, 2.42, 0.122, 1.33, 0.053)
  box(g, M.red, 0, 0.119, 0, 2.215, 0.099, 1.18, 0.025)
  box(lift, M.iron, 0, 0.454, 0, 2.28, 0.09, 1.29, 0.018)
  for (let i = -2; i <= 2; i++) {
    box(lift, i % 2 ? M.honey : M.pine, 0, 0.57, i * 0.281, 2.5, 0.16, 0.276, 0.018)
  }
  for (const sign of [-1, 1]) {
    const x = sign * 0.822
    cyl(g, M.red, x, 0.239, 0, 0.293, 0.206)
    cyl(g, M.gun, x, 0.337, 0, 0.285, 0.05)
    cyl(g, M.brass, x, 0.367, 0, 0.212, 0.027)
    cyl(ram, M.chrome, x, 0.15, 0, 0.159, 0.3)
    cyl(lift, M.steel, x, 0.41, 0, 0.241, 0.054)
    for (const z of [-0.491, 0.491]) {
      cyl(lift, M.iron, x, 0.646, z, 0.038, 0.008, 'y', 8)
      cyl(g, M.steel, x, 0.19, z, 0.071, 0.077, 'y', 6)
    }
    box(lift, M.iron, 0, 0.553, 0.68 * sign, 2.4, 0.153, 0.04)
    box(lift, M.stripe, 0, 0.556, 0.687 * sign, 2.11, 0.105, 0.024, 0.002)
  }
  // The front-mounted pump is fixed to the base when the deck rises.
  cyl(g, M.iron, 0, 0.25, 0, 0.116, 1.28, 'x')
  cyl(g, M.red, 0, 0.252, 0.427, 0.132, 0.337, 'z')
  const pump = group(g, 0, 0.252, 0.596, 'pump')
  bolt(pump, 0, 0, 0, 0.088, 'z', M.brass)
  box(pump, M.yellow, 0.08, 0, 0.032, 0.16, 0.036, 0.024, 0.008)
  for (const x of [-0.254, 0.254]) cyl(g, M.brass, x, 0.25, 0, 0.13, 0.075, 'x', 8)
}

export function setJackHeight(model, extension) {
  model.getObjectByName('lift').position.y = extension
  model.getObjectByName('ram').scale.y = 1 + extension / 0.3
  model.getObjectByName('pump').rotation.z = -extension * 6.3
}

function weight(g) {
  // This loose part rotates about the centre of its full collision volume.
  const profile = [
    [0, -0.55],
    [0.445, -0.55],
    [0.5, -0.501],
    [0.5, -0.427],
    [0.339, 0.104],
    [0.3, 0.15],
    [0, 0.15],
  ]
  mesh(
    g,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      48,
    ),
    M.gun,
    0,
    0,
    0,
  )
  ring(g, M.iron, 0, -0.44, 0, 0.486, 0.014)
  ring(g, M.iron, 0, 0.099, 0, 0.323, 0.019)
  cyl(g, M.iron, 0, 0.169, 0, 0.203, 0.052, 'y', 8)
  cyl(g, M.brass, 0, 0.201, 0, 0.099, 0.049, 'y', 6)
  cable(
    g,
    M.steel,
    [
      [0, 0.21, 0],
      [0, 0.276, 0],
      [-0.122, 0.363, 0],
      [-0.094, 0.475, 0],
      [0.016, 0.509, 0],
      [0.12, 0.451, 0],
      [0.133, 0.385, 0],
    ],
    0.04,
  )
  orb(g, M.chrome, 0.133, 0.385, 0, 0.041)
  for (const sign of [-1, 1]) {
    const badge = group(g, 0, -0.174, 0.425 * sign)
    badge.rotation.y = sign < 0 ? PI : 0
    badge.rotateX(-0.293)
    cyl(badge, M.brass, 0, 0, 0, 0.173, 0.039, 'z', 32)
    cyl(badge, M.iron, 0, 0, 0.021, 0.141, 0.018, 'z', 32)
    box(badge, M.yellow, 0, 0.033, 0.035, 0.047, 0.12, 0.015, 0.004)
    for (let i of [-1, 1])
      box(badge, M.yellow, 0.031 * i, -0.042, 0.035, 0.043, 0.11, 0.015, 0.004).rotation.z = -i * 0.785
  }
}

function trampoline(g) {
  // The spring hooks span the gap between the blue mat and padded rim.
  const deck = group(g, 0, 0, 0, 'trampolineDeck')
  const supports = group(g, 0, 0, 0, 'trampolinePosts')
  const mat = group(deck, 0, 0, 0, 'mat')
  cyl(mat, M.blue, 0, 0.476, 0, 0.833, 0.054, 'y', 64)
  ring(mat, M.white, 0, 0.501, 0, 0.723, 0.012)
  ring(mat, M.paper, 0, 0.501, 0, 0.121, 0.011)
  ring(mat, M.white, 0, 0.477, 0, 0.834, 0.02)
  ring(deck, M.steel, 0, 0.371, 0, 1.112, 0.044)
  const profile = [
    [1.025, 0.36],
    [1.025, 0.486],
    [1.05, 0.52],
    [1.173, 0.52],
    [1.2, 0.491],
    [1.2, 0.366],
    [1.18, 0.351],
    [1.049, 0.351],
    [1.025, 0.36],
  ]
  const points = profile.reverse().map((p) => new T.Vector2(...p))
  for (let i = 0; i < 16; i++) {
    const segment = group(deck)
    segment.rotation.y = (i * PI) / 8
    mesh(segment, new T.LatheGeometry(points, 6, 0, PI / 8), i % 2 ? M.white : M.blue, 0, 0, 0)
    const coil = [
      [0, 0.477, 0.827],
      [0, 0.453, 0.865],
    ]
    for (let j = 0; j <= 28; j++) {
      const a = (2 * PI * j) / 7
      coil.push([0.022 * Math.sin(a), 0.45 + 0.022 * Math.cos(a), 0.872 + j * 0.0047])
    }
    coil.push([0, 0.455, 1.046])
    cable(segment, M.chrome, coil, 0.009, 36)
    if (i % 2 === 0) {
      const leg = group(supports)
      leg.rotation.y = segment.rotation.y
      cyl(leg, M.chrome, 0, 0.191, 1.115, 0.052, 0.382)
      const feet = group(g)
      feet.rotation.y = segment.rotation.y
      cyl(feet, M.rubber, 0, 0.046, 1.115, 0.074, 0.092)
      cyl(segment, M.steel, 0, 0.302, 1.115, 0.064, 0.052)
    }
  }
}

const builders = { gear, pulley, jack, weight, trampoline }
export function mechanical(g, type) {
  builders[type](g)
}
