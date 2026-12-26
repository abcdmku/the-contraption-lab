import * as T from 'three'
import { mat as M, paint, standard } from './materials.js'
import { PI, group, mesh, box, cyl, ring, bolt, cable, orb } from './shapes.js'

const navy = standard(0x111537, 0.16, 0.48)
const silver = standard(0xc4dbf2, 0.24, 0.39)
const brass = standard(0xffcf09, 0.21, 0.32)
const cobalt = standard(0x1523ef, 0.08, 0.27)

// The metal reflects a cold sky above a warm floor. Keep the horizon still
// while the four holes and the teeth turn through the reflection.
function gearMetal() {
  const bands = [
    '#86cdff',
    '#86cdff',
    '#9bdcff',
    '#bcecff',
    '#dcffff',
    '#ffffff',
    '#ffffff',
    '#cff2ff',
    '#8b290c',
    '#ed7406',
    '#ff9e26',
    '#ffd376',
    '#ffe785',
    '#fff909',
    '#fff909',
    '#ffc813',
  ]
  const map = paint(1, bands.length, (ctx) => {
    bands.forEach((color, i) => {
      ctx.fillStyle = color
      ctx.fillRect(0, i, 1, 1)
    })
  })
  map.wrapT = T.ClampToEdgeWrapping
  map.magFilter = T.NearestFilter
  map.minFilter = T.NearestMipmapLinearFilter
  const metal = standard(0xffffff, 0.15, 0.37, { map })
  metal.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      vMapUv = vec2(0.5, 0.5 + (modelMatrix * vec4(position, 0.0)).y / 1.52);`,
    )
  }
  return metal
}

// Cut both faces and bevel the edges of the same plate.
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
  const teeth = 10
  // A little clearance between teeth lets neighbouring cogs interleave.
  for (let i = 0; i < teeth; i++) {
    for (const [t, r] of [
      [-0.5, 0.585],
      [-0.275, 0.585],
      [-0.18, 0.74],
      [0.18, 0.74],
      [0.275, 0.585],
    ]) {
      const a = ((i + t) * 2 * PI) / teeth
      const x = r * Math.cos(a),
        y = r * Math.sin(a)
      if (i === 0 && t === -0.5) outline.moveTo(x, y)
      else outline.lineTo(x, y)
    }
  }
  outline.closePath()
  for (let i = 0; i < 4; i++) {
    const a = (PI * i) / 2
    const hole = new T.Path()
    hole.absarc(0.406 * Math.cos(a), 0.406 * Math.sin(a), 0.141, 0, 2 * PI, true)
    outline.holes.push(hole)
  }
  wheelPlate(wheel, gearMetal(), outline, 0.158, 0.02)
  cyl(wheel, navy, 0, 0, 0, 0.221, 0.256, 'z', 48)
  for (const side of [-1, 1]) {
    ring(wheel, silver, 0, 0, side * 0.13, 0.188, 0.033, 'z')
    cyl(wheel, cobalt, 0, 0, side * 0.133, 0.135, 0.042, 'z', 12)
    box(wheel, M.paper, -0.047, 0.073, side * 0.155, 0.093, 0.052, 0.018)
  }
  cyl(g, M.chrome, 0, 0.76, 0, 0.066, 0.34, 'z', 6)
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
    for (let i = 0; i < 3; i++) {
      const a = (2 * PI * i) / 3
      const hole = new T.Path()
      hole.absarc(0.249 * Math.cos(a), 0.249 * Math.sin(a), 0.098, 0, 2 * PI, true)
      disc.holes.push(hole)
    }
    wheelPlate(flange, silver, disc, 0.038, 0.0075)
    ring(flange, M.chrome, 0, 0, side * 0.018, 0.416, 0.034, 'z')
    ring(flange, cobalt, 0, 0, side * 0.026, 0.372, 0.019, 'z')
    cyl(flange, navy, 0, 0, side * 0.029, 0.147, 0.035, 'z')
    box(flange, M.lime, -0.189, 0, 0.039 * side, 0.32, 0.098, 0.026, 0.01)
    cyl(flange, M.paper, -0.288, 0, 0.055 * side, 0.041, 0.017, 'z', 10)
  }
  cyl(g, brass, 0, 0.45, 0, 0.081, 0.34, 'z', 6)
}

function jack(g) {
  const lift = group(g, 0, 0, 0, 'lift')
  const ram = group(g, 0, 0.17, 0, 'ram')
  box(g, navy, 0, 0.061, 0, 2.42, 0.122, 1.33, 0.053)
  box(g, M.red, 0, 0.119, 0, 2.215, 0.099, 1.18, 0.025)
  box(lift, navy, 0, 0.454, 0, 2.28, 0.09, 1.29, 0.018)
  box(lift, silver, 0, 0.552, 0, 2.5, 0.176, 1.37, 0.022)
  for (let i = -2; i <= 2; i++) box(lift, M.iron, 0, 0.643, i * 0.198, 1.39, 0.014, 0.049, 0.006)
  for (const sign of [-1, 1]) {
    const x = sign * 0.822
    cyl(g, M.red, x, 0.239, 0, 0.293, 0.206)
    cyl(g, M.gun, x, 0.337, 0, 0.285, 0.05)
    cyl(g, brass, x, 0.362, 0, 0.248, 0.052)
    cyl(ram, silver, x, 0.15, 0, 0.159, 0.3)
    cyl(lift, M.steel, x, 0.41, 0, 0.241, 0.054)
    for (const z of [-0.491, 0.491]) {
      cyl(lift, M.iron, x, 0.643, z, 0.038, 0.014, 'y', 8)
      cyl(g, M.steel, x, 0.19, z, 0.071, 0.077, 'y', 6)
    }
    box(lift, M.stripe, 0, 0.553, 0.687 * sign, 1.91, 0.158, 0.024, 0.002)
    for (const end of [-1, 1]) {
      cyl(lift, M.iron, end * 1.094, 0.553, 0.688 * sign, 0.058, 0.024, 'z', 6)
      cyl(g, brass, end * 0.78, 0.098, 0.65 * sign, 0.085, 0.046, 'z')
    }
  }
  // The front-mounted pump is fixed to the base when the deck rises.
  cyl(g, M.iron, 0, 0.25, 0, 0.116, 1.28, 'x')
  cyl(g, M.red, 0, 0.252, 0.427, 0.132, 0.337, 'z')
  const pump = group(g, 0, 0.252, 0.596, 'pump')
  bolt(pump, 0, 0, 0, 0.103, 'z', brass)
  box(pump, silver, 0.082, 0, 0.056, 0.151, 0.044, 0.024, 0.008)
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
  // Three hoops show the compression from the side, even when the mat is edge-on.
  const deck = group(g, 0, 0, 0, 'trampolineDeck')
  const supports = group(g, 0, 0, 0, 'trampolinePosts')
  const mat = group(deck, 0, 0, 0, 'mat')
  cyl(mat, M.paper, 0, 0.473, 0, 0.867, 0.066, 'y', 64)
  cyl(mat, brass, 0, 0.503, 0, 0.651, 0.018, 'y', 64)
  cyl(mat, M.paper, 0, 0.51, 0, 0.52, 0.018, 'y', 64)
  ring(mat, cobalt, 0, 0.47, 0, 0.856, 0.041)
  for (const [parent, y] of [
    [deck, 0.45],
    [supports, 0.268],
    [g, 0.07],
  ]) {
    for (const side of [0, PI]) {
      const hoop = group(parent, 0, y, 0)
      hoop.rotation.y = side
      // Red wraps alternate with the bare cobalt tubes.
      for (const [start, arc, color] of [
        [-0.41, 0.82, M.cherry],
        [0.41, PI - 0.82, cobalt],
      ]) {
        mesh(hoop, new T.TorusGeometry(1.13, 0.07, 10, 32, arc), color, 0, 0, 0).rotation.set(
          -PI / 2,
          0,
          start - PI / 2,
        )
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const segment = group(deck)
    segment.rotation.y = (i * PI) / 8
    cyl(segment, silver, 0, 0.462, 0.977, 0.033, 0.291, 'z')
    if (i % 2 === 0) continue
    const leg = group(supports)
    leg.rotation.y = segment.rotation.y
    cyl(leg, silver, 0, 0.212, 1.13, 0.046, 0.38)
    cyl(leg, brass, 0, 0.152, 1.13, 0.058, 0.069)
  }
}

const builders = { gear, pulley, jack, weight, trampoline }
export function mechanical(g, type) {
  builders[type](g)
}
