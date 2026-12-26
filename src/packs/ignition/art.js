import * as T from 'three'
import { mat as M, standard } from '../../materials.js'
import { PI, group, mesh, box, cyl, orb, ring, rod, cable, bolt } from '../../shapes.js'
import { burnTime, sprayHeight, tips } from './rules.js'
import { facing } from '../../orientation.js'

const gold = standard(0xffc409, 0.37, 0.27)
const jade = standard(0x14902e, 0.22, 0.33)
const burnt = standard(0x762400, 0.24, 0.43)
const black = standard(0x120d25, 0.2, 0.39)
const hot = (color) => new T.MeshBasicMaterial({ color, toneMapped: false })
const flames = [hot(0xff4306), hot(0xffc300), hot(0xfffeed)]

function sparks(g, type, count) {
  const [x, y] = tips[type]
  for (let i = 0; i < count; ++i) {
    const spark = group(g, x, y, 0, 'ember' + i)
    spark.visible = false
    mesh(spark, new T.OctahedronGeometry(0.065), flames[i % 3], 0, 0, 0).castShadow = false
  }
}

function flint(g) {
  // Two irregular faces, pale on top and slate gray along the fractures.
  const striker = group(g, 0, 0, 0, 'striker')
  for (const s of [-1, 1]) {
    const rock = group(s < 0 ? g : striker, s * 0.34, 0.335, 0)
    rock.rotation.z = s * 0.16
    for (const [material, height, radius] of [
      [M.iron, -0.15, 0.32],
      [M.steel, -0.04, 0.37],
      [M.paper, 0.14, 0.28],
    ]) {
      const shard = mesh(rock, new T.DodecahedronGeometry(radius), material, 0, height, 0)
      shard.scale.set(1, 0.67, 1.18)
      shard.rotation.y = height * s * 4
    }
    for (let i = 0; i < 3; i++) {
      const x = 0.09 * i * s
      rod(rock, M.gun, [x - 0.11, 0.02, 0.37], [x, 0.135, 0.32], 0.017)
    }
  }
  cyl(g, burnt, 0, 0.12, 0.07, 0.144, 0.67, 'z', 8)
  bolt(g, 0, 0.12, 0.417, 0.093, 'z', gold)
  sparks(g, 'flint', 12)
}

function oilLamp(g) {
  const pot = group(g, -0.12, 0, 0)
  // Turned brass foot, fluted reservoir and an upturned hollow spout.
  const profile = [
    [0, 0],
    [0.33, 0],
    [0.35, 0.07],
    [0.16, 0.17],
    [0.12, 0.28],
    [0.32, 0.33],
    [0.45, 0.48],
    [0.495, 0.68],
    [0.3, 0.76],
    [0.27, 0.815],
    [0.1, 0.87],
    [0, 0.88],
  ].map(([x, y]) => new T.Vector2(x, y))
  mesh(pot, new T.LatheGeometry(profile, 40), gold, 0, 0, 0)
  ring(pot, burnt, 0, 0.073, 0, 0.32, 0.028)
  ring(pot, M.brass, 0, 0.29, 0, 0.195, 0.038)
  ring(pot, burnt, 0, 0.646, 0, 0.48, 0.032)
  ring(pot, gold, 0, 0.687, 0, 0.496, 0.041)
  cyl(pot, M.brass, 0, 0.9, 0, 0.054, 0.156)
  orb(pot, gold, 0, 0.968, 0, 0.081)
  cable(
    pot,
    gold,
    [
      [-0.39, 0.43, 0],
      [-0.72, 0.54, 0],
      [-0.72, 0.8, 0],
      [-0.53, 0.81, 0],
      [-0.47, 0.68, 0],
    ],
    0.067,
  )
  cable(
    pot,
    gold,
    [
      [0.36, 0.515, 0],
      [0.58, 0.56, 0],
      [0.77, 0.695, 0],
      [0.946, 0.859, 0],
    ],
    0.107,
  )
  ring(pot, M.brass, 0.94, 0.866, 0, 0.102, 0.032).rotation.z = -0.5
  const [x, y] = tips.oilLamp
  rod(g, black, [x - 0.04, y - 0.11, 0], [x, y, 0], 0.043)
  const flame = group(g, x, y, 0, 'fire')
  flame.visible = false
  const layers = [
    [0, 0],
    [0.13, 0.06],
    [0.155, 0.21],
    [0.073, 0.38],
    [0, 0.66],
  ].map(([r, h]) => new T.Vector2(r, h))
  for (let i = 0; i < 3; i++) {
    const layer = mesh(flame, new T.LatheGeometry(layers, 16), flames[i], 0, 0, i * 0.064)
    layer.scale.setScalar(1 - i * 0.24)
    layer.castShadow = false
  }
}

function sparkler(g) {
  cyl(g, black, 0, 0.04, 0, 0.31, 0.08)
  cyl(g, gold, 0, 0.16, 0, 0.137, 0.18, 'y', 24, 0.307)
  cyl(g, M.steel, 0, 0.48, 0, 0.038, 0.48)
  cyl(g, M.blue, 0, 0.88, 0, 0.128, 0.58)
  for (let i = 0; i < 3; i++) ring(g, M.paper, 0, 0.7 + i * 0.174, 0, 0.125, 0.036).rotation.z = 0.44
  orb(g, M.red, 0, 1.185, 0, 0.13)
  sparks(g, 'sparkler', 18)
}

function radio(g, x, y, z) {
  const signal = group(g, x, y, z, 'signal')
  signal.visible = false
  orb(signal, flames[2], 0, 0, 0, 0.096)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const r = 0.23 + i * 0.15
      mesh(signal, new T.TorusGeometry(r, 0.035, 6, 16, 1.53), flames[i + 1], 0, 0, 0).rotation.z =
        (s < 0 ? PI : 0) - 0.765
    }
  }
}

function detonator(g) {
  box(g, M.gun, 0, 0.065, 0, 1.31, 0.13, 0.886)
  box(g, M.oak, 0, 0.43, 0, 1.2, 0.645, 0.82, 0.04)
  for (const s of [-1, 1]) {
    box(g, M.iron, 0.48 * s, 0.42, 0, 0.12, 0.74, 0.86)
    for (const y of [0.193, 0.623]) bolt(g, 0.48 * s, y, 0.431, 0.046)
  }
  box(g, M.brass, 0, 0.748, 0, 1.3, 0.11, 0.896)
  box(g, black, 0, 0.425, 0.424, 0.63, 0.55, 0.039)
  box(g, gold, 0, 0.425, 0.452, 0.55, 0.47, 0.026)
  rod(g, M.cherry, [-0.15, 0.3, 0.49], [0, 0.533, 0.49], 0.052)
  rod(g, M.cherry, [0.15, 0.3, 0.49], [0, 0.533, 0.49], 0.052)
  const key = group(g, 0, 0, 0, 'key')
  cyl(key, M.chrome, 0, 1.035, 0, 0.083, 0.51)
  cyl(key, M.cherry, 0, 1.29, 0, 0.113, 1.29, 'x')
  for (const s of [-1, 1]) cyl(key, burnt, s * 0.61, 1.29, 0, 0.123, 0.061, 'x')
  radio(key, 0, 1.565, 0)
}

function remoteBomb(g) {
  for (let i = 0; i < 3; i++) {
    const y = i === 1 ? 0.443 : 0.21
    const z = (i - 1) * 0.286
    cyl(g, M.cherry, 0, y, z, 0.196, 1.42, 'x')
    for (const s of [-1, 1]) {
      cyl(g, M.paper, s * 0.713, y, z, 0.148, 0.035, 'x')
      cyl(g, M.iron, s * 0.35, y, z, 0.205, 0.087, 'x')
    }
  }
  box(g, jade, -0.18, 0.858, 0, 0.89, 0.464, 0.62, 0.06)
  for (let i = 0; i < 4; i++) box(g, black, -0.29 + i * 0.114, 0.87, 0.316, 0.048, 0.25, 0.023, 0)
  cyl(g, black, -0.478, 0.845, 0.323, 0.109, 0.04, 'z')
  orb(g, M.lime, -0.478, 0.845, 0.366, 0.063)
  cyl(g, M.steel, -0.48, 1.233, 0, 0.033, 0.344)
  orb(g, M.red, -0.48, 1.401, 0, 0.067)
  radio(g, -0.48, 1.401, 0)
  const [x, y] = tips.remoteBomb
  cable(
    g,
    black,
    [
      [0.67, 0.44, 0],
      [0.73, 0.77, 0],
      [0.63, 0.995, 0],
      [x, y, 0],
    ],
    0.041,
  )
  orb(g, burnt, x, y, 0, 0.055)
}

const builders = { flint, oilLamp, sparkler, detonator, remoteBomb }
export function build(g, type) {
  builders[type](g)
}

export function animate(n, a, time) {
  const age = time - (n.activatedAt ?? -10)
  if (a.key) a.key.position.y = -(n.drop || 0)
  if (a.signal) {
    a.signal.visible = n.active && !n.spent && (!a.key || age < 0.52)
    a.signal.scale.setScalar(0.58 + ((age * 6) % 1))
  }
  if (a.fire) {
    a.fire.visible = n.active
    a.fire.rotation.z = -facing(n) * n.a + Math.sin(age * 22) * 0.1
    a.fire.scale.y = 1 + Math.sin(age * 43) * 0.12
  }
  if (!a.ember0) return
  const rock = n.type === 'flint'
  if (rock) a.striker.position.x = -0.119 * Math.max(0, 1 - age * 4)
  const [x, y] = tips[n.type]
  for (let i = 0; a['ember' + i]; i++) {
    const spark = a['ember' + i]
    const flight = rock ? 0.38 : 0.46
    const delay = (i * 0.073) % (rock ? 0.14 : flight)
    const t = rock ? age - delay : (age - delay) % flight
    spark.visible = age >= delay && age < burnTime[n.type] && t >= 0 && t < flight
    if (!spark.visible) continue
    const u = t / flight
    const dx = (rock ? 1.45 : 0.97) * Math.cos(i * 2.43) * u
    const dy = rock ? 3.75 * u * (1 - u) : sprayHeight * u * (1.34 - 0.34 * u)
    spark.position.set(x + dx, y + dy, 0.22 * Math.sin(i * 5 + u))
    spark.scale.set(1 - u * 0.66, 1.96 - u, 1)
    spark.rotation.z = -dx
  }
}
