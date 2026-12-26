import * as T from 'three'
import { mat as M, standard } from './materials.js'
import { PI, half, group, mesh, box, rod, cyl, orb, ring, bolt } from './shapes.js'

const stroke = new T.MeshBasicMaterial({ color: 0xfff9e0, toneMapped: false })
const flash = new T.MeshBasicMaterial({ color: 0xffad0c, toneMapped: false })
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
  const bulb = group(g, -0.122, 0.4, 0, 'bulb')
  bulb.rotation.z = -half
  orb(bulb, M.rubber, 0, -0.328, 0, 0.306).scale.y = 1.144
  for (let i = -2; i <= 2; i++) {
    const distance = i * 0.067
    ring(bulb, M.gun, 0, -0.328 + distance, 0, 0.303 * Math.sqrt(1 - (distance / 0.35) ** 2), 0.011)
  }
  cyl(body, M.rubber, 0, -0.118, 0, 0.127, 0.207)
  cyl(body, M.brass, 0, -0.078, 0, 0.153, 0.132, 'y', 12)
  for (const y of [-0.139, -0.017, 0.136]) ring(body, M.chrome, 0, y, 0, 0.136, 0.015)
  turned(body, M.brass, [
    [-0.024, 0.109],
    [0.14, 0.11],
    [0.25, 0.113],
    [0.403, 0.132],
    [0.502, 0.16],
    [0.576, 0.19],
    [0.64, 0.231],
    [0.692, 0.277],
    [0.73, 0.33],
    [0.749, 0.37],
    [0.768, 0.366],
    [0.737, 0.301],
    [0.701, 0.25],
    [0.657, 0.208],
    [0.592, 0.167],
    [0.512, 0.13],
    [0.401, 0.098],
    [0.24, 0.08],
  ])
  ring(body, M.brass, 0, 0.77, 0, 0.37, 0.03)
  cyl(body, M.rubber, 0, 0.248, 0, 0.082, 0.024)
  cyl(body, M.copper, 0, 0.112, 0, 0.133, 0.036)
  const wave = group(g, 0.8, 0.4, 0, 'soundWave')
  wave.visible = false
  for (const r of [0.34, 0.55, 0.76]) soundArc(wave, r, 1.33)
}

function blimp(g) {
  const envelope = group(g, 0.145, 0.075, 0)
  envelope.rotation.z = -half
  envelope.scale.z = 0.55 / 0.532
  // Stitched fabric panels run along the hull. Each panel curves to both poles.
  const seams = []
  for (let i = 0; i <= 32; i++) {
    const angle = (PI * i) / 32
    seams.push(new T.Vector2(0.532 * Math.sin(angle), -1.094 * Math.cos(angle)))
  }
  const emerald = standard(0x13b62d, 0.14, 0.34)
  for (let k = 0; k < 16; k++) {
    const color = k % 8 === 0 ? M.yellow : k % 2 === 1 ? emerald : M.lime
    mesh(envelope, new T.LatheGeometry(seams, 5, (k * PI) / 8, PI / 8), color, 0, 0, 0)
  }
  for (const x of [-0.558, 0.558]) {
    const r = 0.532 * Math.sqrt(1 - (x / 1.094) ** 2)
    ring(envelope, M.yellow, 0, x, 0, r, 0.018)
  }
  orb(envelope, M.brass, 0, 1.052, 0, 0.053)
  // The tail fins meet the rear collar just in front of the spinner.
  for (let i = 0; i < 4; i++) {
    const fin = group(g, -0.838, 0.075, 0)
    fin.rotation.x = i * half
    box(fin, M.lime, 0.116, 0.219, 0, 0.324, 0.438, 0.056, 0.025).rotation.z = -0.29
    box(fin, M.yellow, 0.161, 0.408, 0, 0.321, 0.058, 0.058, 0.024).rotation.z = -0.1
  }
  cyl(g, M.gun, -0.989, 0.075, 0, 0.086, 0.244, 'x')
  cyl(g, M.brass, -1.02, 0.075, 0, 0.105, 0.091, 'x')
  const prop = group(g, -1.139, 0.075, 0, 'prop')
  for (let s of [-1, 1]) {
    const blade = orb(prop, M.honey, 0, 0.196 * s, 0, 0.182)
    blade.scale.set(0.127, 1, 0.369)
    blade.rotation.y = 0.37
    box(prop, M.red, 0, 0.34 * s, 0, 0.042, 0.045, 0.078)
  }
  orb(prop, M.red, -0.035, 0, 0, 0.076)
  const wake = group(g, -1.22, 0.075, 0, 'slipstream')
  wake.visible = false
  for (let i = -1; i <= 1; i++) {
    const length = i === 0 ? 0.64 : 0.36
    rod(wake, stroke, [0, i * 0.14, 0], [-length, i * 0.19, 0], 0.02).castShadow = false
  }
  // Portholes on each side of the underslung pilot cabin.
  for (let side of [-1, 1]) {
    for (let x of [-0.199, 0.502]) rod(g, M.iron, [x, -0.271, 0.285 * side], [x, -0.495, 0.1 * side], 0.016)
    for (let x of [-0.048, 0.125, 0.298]) {
      cyl(g, M.brass, x, -0.5, 0.152 * side, 0.07, 0.039, 'z', 20)
      cyl(g, M.blue, x, -0.5, 0.175 * side, 0.049, 0.016, 'z', 20)
    }
  }
  box(g, M.yellow, 0.125, -0.495, 0, 0.685, 0.23, 0.31, 0.102)
  box(g, M.jade, 0.125, -0.584, 0, 0.5, 0.05, 0.26, 0.025)
}

function bell(g) {
  cyl(g, M.rubber, 0, 0.036, 0, 0.56, 0.072, 'y', 48)
  cyl(g, M.red, 0, 0.112, 0, 0.493, 0.145, 'y', 48, 0.575)
  ring(g, M.cherry, 0, 0.171, 0, 0.491, 0.036)
  cyl(g, M.gun, 0, 0.211, 0, 0.33, 0.124)
  const dome = group(group(g, 0, 0.27, 0, 'dome'), 0, -0.27, 0)
  turned(dome, M.brass, [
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
  ring(dome, M.brass, 0, 0.27, 0, 0.501, 0.032)
  ring(dome, M.copper, 0, 0.327, 0, 0.475, 0.013)
  cyl(dome, M.iron, 0, 0.694, 0, 0.123, 0.05)
  const clapper = group(g, 0, 0, 0, 'clapper')
  cyl(clapper, M.chrome, 0, 0.765, 0, 0.062, 0.128)
  cyl(clapper, M.chrome, 0, 0.835, 0, 0.167, 0.05)
  orb(clapper, M.chrome, 0, 0.855, 0, 0.16).scale.y = 0.155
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
