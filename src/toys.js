import * as T from 'three'
import { mat as M, standard } from './materials.js'
import { PI, half, group, mesh, box, rod, cyl, orb, ring, bolt, cable } from './shapes.js'

const stroke = new T.MeshBasicMaterial({ color: 0xfff9e0, toneMapped: false })
const flash = new T.MeshBasicMaterial({ color: 0xffad0c, toneMapped: false })
const silver = standard(0xc3d6ee, 0.33, 0.25)
const gold = standard(0xffcb07, 0.19, 0.25)
const cobalt = standard(0x151ee8, 0.1, 0.28)
const smoke = new T.MeshBasicMaterial({
  color: 0xeff0ed,
  transparent: true,
  opacity: 0.57,
  depthWrite: false,
})

function soundArc(g, radius, angle) {
  const arc = mesh(g, new T.TorusGeometry(radius, 0.035, 6, 18, angle), stroke, 0, 0, 0)
  arc.rotation.z = -angle / 2
  arc.castShadow = false
  return arc
}

// Profiles are measured along the shaft, then out from its centerline.
function turned(g, material, profile) {
  const path = profile.map(([x, r]) => new T.Vector2(r, x))
  return mesh(g, new T.LatheGeometry(path, 48), material, 0, 0, 0)
}

function horn(g) {
  const body = group(g, 0, 0.4, 0)
  body.rotation.z = -half
  body.scale.z = 0.875
  const bulb = group(g, -0.311, 0.54, 0, 'bulb')
  cyl(bulb, M.gun, 0, 0.044, 0, 0.089, 0.096)
  cyl(bulb, silver, 0, 0.091, 0, 0.123, 0.068, 'y', 12)
  cyl(body, M.iron, 0, -0.758, 0, 0.164, 0.079)
  ring(body, silver, 0, -0.736, 0, 0.142, 0.021)
  // Give the polished barrel distinct bands at the scale of a tray icon.
  const path = [
    [-0.738, 0.158],
    [0.107, 0.158],
    [0.295, 0.166],
    [0.462, 0.207],
    [0.634, 0.291],
    [0.754, 0.369],
  ].map(([x, r]) => new T.Vector2(r, x))
  for (const [angle, arc, material] of [
    [-half, 0.78, silver],
    [-half + 0.78, 0.5, M.paper],
    [-half + 1.28, 0.35, M.gun],
    [-half + 1.63, 0.61, cobalt],
    [-half + 2.24, PI - 2.24, silver],
  ]) {
    for (const a of [angle, PI - angle - arc])
      mesh(body, new T.LatheGeometry(path, 6, a, arc), material, 0, 0, 0)
  }
  turned(body, M.iron, [
    [0.765, 0.37],
    [0.63, 0.25],
    [0.435, 0.148],
    [0.26, 0.103],
  ])
  ring(body, silver, 0, 0.765, 0, 0.365, 0.035)
  cyl(body, M.rubber, 0, 0.26, 0, 0.106, 0.024)
  const wave = group(g, 0.8, 0.4, 0, 'soundWave')
  wave.visible = false
  for (const r of [0.34, 0.55, 0.76]) soundArc(wave, r, 1.33)
}

function blimp(g) {
  const envelope = group(g, 0.22, 0.075, 0)
  envelope.rotation.z = -half
  // The bright green gores and their darker seams meet at the nose and tail.
  const seams = []
  for (let i = 0; i <= 32; i++) {
    const angle = (PI * i) / 32
    seams.push(new T.Vector2(0.525 * Math.sin(angle), -1.017 * Math.cos(angle)))
  }
  const emerald = standard(0x00e524, 0.02, 0.22)
  const thread = standard(0x006a25, 0.05, 0.48)
  mesh(envelope, new T.LatheGeometry(seams, 48), emerald, 0, 0, 0)
  const stitch = seams.map(({ x, y }) => [0, y, x - 0.003])
  for (let k = 0; k < 12; k++) {
    const meridian = group(envelope)
    meridian.rotation.y = (k * PI) / 6
    cable(meridian, thread, stitch, 0.013)
  }
  // Swept fins clear the propeller behind the hull.
  const profile = new T.Shape()
  profile.moveTo(-0.396, 0.293)
  profile.lineTo(-0.848, 0.509)
  profile.lineTo(-1.063, 0.509)
  profile.lineTo(-0.99, 0.095)
  profile.lineTo(-0.747, 0.014)
  profile.closePath()
  const fin = new T.ExtrudeGeometry(profile, {
    depth: 0.034,
    bevelSize: 0.013,
    bevelThickness: 0.012,
    bevelSegments: 1,
  })
  for (let i = 0; i < 4; i++) {
    const vane = group(g, 0, 0.075, 0)
    vane.rotation.x = i * half
    mesh(vane, fin, gold, 0, 0, -0.017)
    rod(vane, cobalt, [-1.063, 0.509, 0], [-0.848, 0.509, 0], 0.022)
  }
  cyl(g, M.gun, -0.933, 0.075, 0, 0.086, 0.354, 'x')
  cyl(g, M.brass, -1.02, 0.075, 0, 0.105, 0.091, 'x')
  const prop = group(g, -1.139, 0.075, 0, 'prop')
  for (let s of [-1, 1]) {
    const blade = orb(prop, silver, 0, 0.163 * s, 0, 0.159)
    blade.scale.set(0.127, 1, 0.369)
    blade.rotation.y = 0.37
    box(prop, cobalt, 0, 0.293 * s, 0, 0.042, 0.045, 0.078)
  }
  orb(prop, gold, -0.035, 0, 0, 0.076)
  const wake = group(g, -1.22, 0.075, 0, 'slipstream')
  wake.visible = false
  for (let i = -1; i <= 1; i++) {
    const length = i === 0 ? 0.64 : 0.36
    rod(wake, stroke, [0, i * 0.14, 0], [-length, i * 0.19, 0], 0.02).castShadow = false
  }
  for (let side of [-1, 1]) {
    for (const x of [0.031, 0.232, 0.433])
      box(g, M.rubber, x, -0.488, 0.144 * side, 0.121, 0.105, 0.028, 0.01)
  }
  box(g, gold, 0.232, -0.495, 0, 0.644, 0.23, 0.3, 0.045)
}

function bell(g) {
  cyl(g, M.rubber, 0, 0.036, 0, 0.56, 0.072, 'y', 48)
  cyl(g, M.cherry, 0, 0.112, 0, 0.493, 0.145, 'y', 48, 0.575)
  ring(g, M.red, 0, 0.171, 0, 0.491, 0.036)
  cyl(g, M.gun, 0, 0.211, 0, 0.33, 0.124)
  const dome = group(group(g, 0, 0.27, 0, 'dome'), 0, -0.27, 0)
  turned(dome, gold, [
    [0.25, 0.51],
    [0.274, 0.51],
    [0.298, 0.475],
    [0.394, 0.455],
    [0.463, 0.433],
    [0.52, 0.399],
    [0.58, 0.346],
    [0.635, 0.283],
    [0.673, 0.198],
    [0.69, 0.117],
    [0.694, 0],
  ])
  ring(dome, gold, 0, 0.27, 0, 0.501, 0.032)
  ring(dome, M.copper, 0, 0.327, 0, 0.475, 0.021)
  cyl(dome, M.iron, 0, 0.694, 0, 0.123, 0.05)
  const clapper = group(g, 0, 0, 0, 'clapper')
  cyl(clapper, M.chrome, 0, 0.765, 0, 0.062, 0.128)
  cyl(clapper, silver, 0, 0.835, 0, 0.167, 0.05)
  orb(clapper, silver, 0, 0.855, 0, 0.16).scale.y = 0.155
  const lines = group(g, 0, 0.46, 0, 'ringing')
  lines.visible = false
  for (const side of [0, PI]) {
    const flank = group(lines)
    flank.rotation.z = side
    for (const r of [0.63, 0.81]) soundArc(flank, r, 0.92)
  }
}

function cannon(g) {
  const barrel = group(g, 0, 0.99, 0, 'cannonBarrel')
  barrel.rotation.z = -half
  barrel.scale.x = 0.965
  turned(barrel, M.rubber, [
    [-0.88, 0.019],
    [-0.857, 0.109],
    [-0.78, 0.21],
    [-0.639, 0.284],
    [-0.47, 0.307],
    [0.36, 0.235],
    [0.758, 0.219],
    [0.83, 0.26],
    [0.991, 0.26],
    [0.991, 0.173],
    [0.245, 0.173],
  ])
  cyl(barrel, M.rubber, 0, 0.278, 0, 0.178, 0.022)
  orb(barrel, M.brass, 0, -0.93, 0, 0.07)
  for (const [x, r] of [
    [-0.61, 0.288],
    [-0.39, 0.302],
    [0.375, 0.236],
    [0.812, 0.251],
    [0.98, 0.254],
  ]) {
    ring(barrel, M.brass, 0, x, 0, r, 0.019)
  }
  cyl(barrel, M.brass, 0, 0.896, 0, 0.267, 0.105, 'y', 48, 0.267, true)
  ring(barrel, M.iron, 0, 0.983, 0, 0.179, 0.016)
  const bang = group(g, 0.99, 0.99, 0, 'muzzleFlash')
  bang.visible = false
  for (let i = -2; i <= 2; i++) {
    const flare = group(bang)
    flare.rotation.z = i * 0.63
    const reach = i === 0 ? 1.04 : 0.53
    cyl(flare, flash, reach / 2, 0, 0, 0.008, reach, 'x', 10, 0.18).castShadow = false
    cyl(flare, stroke, reach / 4, 0, 0.117, 0.008, reach / 2, 'x', 10, 0.113).castShadow = false
  }
  for (let i = 0; i < 3; i++) {
    const puff = group(g, 1, 0.99, 0, 'smoke' + i)
    puff.visible = false
    orb(puff, smoke, 0, 0, 0, 0.24).castShadow = false
    orb(puff, smoke, -0.16, 0.084, 0, 0.15).castShadow = false
  }
  box(g, M.oak, -0.092, 0.582, 0, 1.59, 0.207, 0.618, 0.06)
  for (let side of [-1, 1]) {
    box(g, M.red, -0.185, 0.739, side * 0.245, 0.798, 0.327, 0.12, 0.051)
    const pin = group(g, -0.433, 0.839, 0.314 * side)
    pin.rotation.y = side < 0 ? PI : 0
    bolt(pin, 0, 0, 0, 0.047, 'z', M.brass)
    for (const x of [-0.571, 0.433]) {
      const wheel = group(g, x, 0.367, 0.403 * side)
      ring(wheel, M.gun, 0, 0, 0, 0.31, 0.057, 'z')
      ring(wheel, M.red, 0, 0, 0, 0.277, 0.047, 'z')
      for (let i = 0; i < 5; i++) box(wheel, M.red, 0, 0, 0, 0.52, 0.052, 0.072).rotation.z = (PI * i) / 5
      cyl(wheel, M.red, 0, 0, 0, 0.112, 0.134, 'z')
      cyl(wheel, M.brass, 0, 0, 0.067 * side, 0.071, 0.051, 'z', 8)
    }
  }
}

function ballbox(g) {
  const window = standard(0xabedff, 0.08, 0.13, { transparent: true, opacity: 0.17, depthWrite: false })
  box(g, M.gun, 0, 0.91, -0.469, 1.441, 1.311, 0.124)
  box(g, M.iron, 0, 0.905, -0.396, 1.26, 1.219, 0.045)
  for (const sign of [-1, 1]) {
    box(g, M.blue, 0.682 * sign, 0.895, 0, 0.16, 1.372, 1.061, 0.037)
    box(g, M.steel, 0.572 * sign, 0.923, 0.453, 0.068, 1.249, 0.043)
    box(g, M.gun, 0.427 * sign, 0.076, 0, 0.262, 0.152, 0.716)
  }
  box(g, M.yellow, 0, 1.59, 0, 1.55, 0.22, 1.075, 0.054)
  box(g, M.red, 0, 0.247, 0, 1.55, 0.272, 1.075, 0.055)
  for (const x of [-0.655, 0.655])
    for (const y of [0.241, 1.583]) {
      cyl(g, M.iron, x, y, 0.54, 0.053, 0.014, 'z', 8)
      box(g, M.steel, x, y, 0.548, 0.066, 0.014, 0.004, 0).rotation.z = 0.755
    }
  for (const [x, y, m, name] of [
    [-0.303, 0.651, M.red, 'feedBall'],
    [0.277, 0.653, M.lime],
    [0.002, 1.131, M.yellow, 'reserveBall'],
    [-0.398, 1.239, M.blue],
    [0.39, 1.237, M.cherry],
  ]) {
    const ball = group(g, x, y, y > 1.2 ? -0.16 : 0.095, name)
    const r = y > 1.2 ? 0.19 : name === 'feedBall' ? 0.25 : 0.279
    orb(ball, m, 0, 0, 0, r)
    ball.rotation.z = x * 2 - 0.58
    ring(ball, M.white, 0, 0, 0, r * 0.97, 0.014)
  }
  const glass = box(g, window, 0, 0.922, 0.468, 1.228, 1.119, 0.035, 0.011)
  glass.castShadow = false
  // Chevrons separate as the trapdoor opens.
  for (const s of [-1, 1]) {
    const door = group(g, 0, 0, 0, s < 0 ? 'doorLeft' : 'doorRight')
    box(door, M.rubber, s * 0.149, 0.087, 0, 0.298, 0.09, 0.918)
    box(door, M.white, s * 0.109, 0.238, 0.537, 0.3, 0.067, 0.025, 0.008).rotation.z = s * 0.697
  }
}

const builders = { horn, blimp, bell, cannon, ballbox }
export function toy(g, type) {
  builders[type](g)
}
