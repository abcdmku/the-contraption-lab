import * as T from 'three'
import { box, orb, cyl, ring, cable, bolt, group, mesh, rod, PI } from '../../shapes.js'
import { mat as M, standard } from '../../materials.js'

const cream = standard(0xffd199, 0, 0.7)
const crust = standard(0x9d3b0d, 0, 0.66)
const butter = standard(0xffe442, 0.09, 0.24)
const glow = standard(0xff4100, 0, 0.25, { emissive: 0xff3400, emissiveIntensity: 1.6 })
const steam = standard(0xeefbff, 0, 0.78, { transparent: true, opacity: 0.64, depthWrite: false })
const roundDetail = new T.SphereGeometry(1, 14, 10)

function egg(g) {
  const shell = group(g, 0, 0, 0, 'eggShell')
  orb(shell, M.white, 0, -0.05, 0, 0.35).scale.y = 1.03
  orb(shell, M.white, 0, 0.08, 0, 0.291).scale.y = 1.16
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      y = Math.sin(4 * i) * 0.125,
      r = Math.sqrt(0.346 ** 2 - y ** 2)
    orb(shell, cream, r * Math.sin(a), y - 0.05, r * Math.cos(a), 0.024)
  }
  const fried = group(g, 0, 0, 0, 'eggFried')
  fried.visible = false
  orb(fried, M.white, 0, 0, 0, 0.39).scale.z = 0.2
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    const r = 0.13 + 0.03 * Math.cos(i * 2)
    mesh(fried, roundDetail, M.white, 0.27 * Math.cos(a), 0.26 * Math.sin(a), 0).scale.set(r, r, 0.53 * r)
  }
  for (const sign of [-1, 1]) {
    orb(fried, M.yellow, 0.025, 0.04, 0.065 * sign, 0.21).scale.z = 0.75
    orb(fried, butter, -0.045, 0.14, 0.186 * sign, 0.033)
  }
}

function toast(g) {
  const loaf = new T.Shape()
  loaf.moveTo(-0.37, -0.385)
  loaf.lineTo(-0.37, 0.14)
  loaf.bezierCurveTo(-0.61, 0.48, -0.06, 0.497, 0, 0.394)
  loaf.bezierCurveTo(0.06, 0.497, 0.61, 0.48, 0.37, 0.14)
  loaf.lineTo(0.37, -0.385)
  loaf.quadraticCurveTo(0.37, -0.455, 0.31, -0.455)
  loaf.lineTo(-0.31, -0.455)
  loaf.quadraticCurveTo(-0.37, -0.455, -0.37, -0.385)
  const slice = (scale, material, depth, bevel) => {
    const geometry = new T.ExtrudeGeometry(loaf, {
      curveSegments: 8,
      bevelSegments: 2,
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
    })
    mesh(g, geometry, material, 0, 0, -depth / 2).scale.set(scale, scale, 1)
  }
  slice(1, crust, 0.175, 0.04)
  slice(0.928, cream, 0.262, 0.012)
  for (let i = 0; i < 19; i++) {
    const x = 0.31 * Math.sin(i * 1.29),
      y = 0.345 * Math.cos(i * 2.43)
    cyl(g, M.oak, x, y, 0, 0.013 + 0.005 * Math.sin(i), 0.29, 'z', 6)
  }
  const pat = group(g, 0, 0, 0, 'toastButter')
  pat.visible = false
  for (const z of [-0.178, 0.178]) box(pat, butter, 0, 0.01, z, 0.37, 0.26, 0.095, 0.04).rotation.z = 0.36
}

function toaster(g) {
  for (const x of [-0.58, 0.58]) box(g, M.rubber, x, 0.08, 0, 0.29, 0.16, 0.78, 0.06)
  box(g, M.chrome, 0, 0.226, 0, 1.76, 0.234, 1, 0.081)
  box(g, M.aqua, 0, 0.69, 0, 1.77, 0.98, 1, 0.17)
  box(g, M.chrome, 0, 1.155, 0, 1.52, 0.15, 0.8, 0.07)
  box(g, M.rubber, 0, 1.213, 0, 1.26, 0.056, 0.396, 0.04)
  const tip = group(g, 0, 1, 0, 'toasterBread')
  box(tip, crust, 0, 0, 0, 0.92, 0.47, 0.28, 0.106)
  box(tip, cream, 0, 0, 0, 0.77, 0.42, 0.283, 0.087)
  box(g, M.white, 0, 0.302, 0.489, 1.525, 0.06, 0.044)
  for (let i = 0; i < 3; i++) box(g, M.jade, -0.55, 0.624 + i * 0.11, 0.497, 0.32, 0.05, 0.045)
  box(g, M.gun, 0.527, 0.765, 0.492, 0.115, 0.59, 0.064, 0.03)
  const lever = group(g, 0.527, 0.544, 0.615, 'toasterLever')
  box(lever, M.red, 0, 0, 0, 0.37, 0.13, 0.202, 0.048)
  cyl(g, M.steel, 0, 0.74, 0.508, 0.25, 0.07, 'z')
  cyl(g, M.gun, 0, 0.74, 0.555, 0.189, 0.075, 'z')
  const dial = group(g, 0, 0.74, 0.594, 'toasterDial')
  box(dial, M.white, 0, 0.117, 0, 0.04, 0.13, 0.03)
  const heating = group(g, 0, 0.74, 0.594, 'toasterHeat')
  cyl(heating, glow, 0, 0, 0.019, 0.06, 0.05, 'z')
}

function skillet(g) {
  const pan = group(g, -0.02, 0.2, 0, 'skilletPan')
  cyl(pan, M.iron, 0.28, 0.023, 0, 0.974, 0.29, 'y', 40, 0.795)
  cyl(pan, M.gun, 0.28, 0.169, 0, 0.906, 0.021)
  ring(pan, M.chrome, 0.28, 0.172, 0, 0.953, 0.037)
  box(pan, M.steel, -0.7, 0.077, 0, 0.45, 0.13, 0.24)
  box(pan, M.walnut, -1.055, 0.106, 0, 0.62, 0.2, 0.287, 0.09)
  bolt(pan, -1.219, 0.11, 0.125, 0.043)
  cyl(g, M.copper, 0.26, 0.072, 0, 0.777, 0.126)
  ring(g, glow, 0.26, 0.132, 0, 0.733, 0.048)
  for (const d of [-1, 1]) rod(pan, butter, [0.393, 0.072, 0.963], [0.237, 0.072 + d * 0.075, 0.963], 0.033)
  const sparks = group(g, 0.26, 0.332, 0, 'skilletSizzle')
  sparks.visible = false
  for (let i = 0; i < 6; i++)
    orb(sparks, butter, -0.54 + i * 0.208, 0.08 + 0.17 * Math.sin(i * 4), 0.58, 0.051)
}

function kettle(g) {
  cyl(g, M.iron, -0.134, 0.088, 0, 0.507, 0.146)
  orb(g, M.cherry, -0.134, 0.644, 0, 0.606).scale.set(1.16, 0.91, 1)
  ring(g, M.chrome, -0.134, 0.315, 0, 0.53, 0.047)
  cable(
    g,
    M.rubber,
    [
      [-0.69, 0.88, 0],
      [-0.78, 1.37, 0],
      [-0.14, 1.56, 0],
      [0.38, 1.39, 0],
      [0.43, 0.956, 0],
    ],
    0.084,
  )
  for (const x of [-0.665, 0.381]) bolt(g, x, 0.96, 0.255, 0.073, 'z', M.brass)
  const lid = group(g, -0.134, 1.137, 0, 'kettleLid')
  cyl(lid, M.chrome, 0, 0, 0, 0.231, 0.143, 'y', 32, 0.417)
  orb(lid, M.gun, 0, 0.121, 0, 0.139).scale.y = 0.76
  cable(
    g,
    M.chrome,
    [
      [0.364, 0.57, 0],
      [0.714, 0.817, 0],
      [0.854, 1.14, 0],
      [0.854, 1.56, 0],
    ],
    0.12,
    17,
  )
  cyl(g, M.brass, 0.854, 1.534, 0, 0.15, 0.151)
  cyl(g, M.iron, 0.854, 1.615, 0, 0.102, 0.022)
  cyl(g, M.white, -0.145, 0.68, 0.591, 0.244, 0.06, 'z')
  ring(g, M.brass, -0.145, 0.68, 0.633, 0.231, 0.032, 'z')
  const needle = group(g, -0.145, 0.68, 0.627, 'kettleNeedle')
  box(needle, M.gun, 0, 0.083, 0.013, 0.035, 0.196, 0.026)
  cyl(needle, M.brass, 0, 0, 0.033, 0.049, 0.05, 'z', 12)
  for (let i = 0; i < 8; i++) {
    const puff = group(g, 0.854, 1.63, 0, 'kettleSteam' + i)
    puff.visible = false
    mesh(puff, roundDetail, steam, 0, 0, 0).scale.setScalar(0.24)
    mesh(puff, roundDetail, steam, 0.2, 0.08, 0).scale.setScalar(0.17)
  }
}
const builders = { egg, toast, toaster, skillet, kettle }
export function build(g, type) {
  builders[type](g)
}
export function animate(n, a, time) {
  const t = n.active ? time - n.activatedAt : 0
  if (a.eggShell) {
    a.eggShell.visible = !n.active
    a.eggFried.visible = n.active
    a.eggFried.scale.setScalar(1 + 0.2 * Math.exp(-6 * t) * Math.sin(19 * t))
  }
  if (a.toastButter) {
    a.toastButter.visible = n.active
    a.toastButter.scale.setScalar(1 + 0.23 * Math.exp(-5 * t) * Math.sin(19 * t))
  }
  if (a.toasterLever) {
    a.toasterLever.position.y = 0.544 + (n.active ? 0.41 : 0)
    a.toasterHeat.visible = !n.active
    a.toasterDial.rotation.z = 1.85 - 3.7 * Math.min(1, time / (n.delay ?? 0.85))
    a.toasterBread.visible = !n.active
    a.toasterBread.position.y = 1.03 + 0.185 * Math.min(1, time / 0.12)
  }
  if (a.skilletPan) {
    const kick = Math.sin(Math.min(1, (time - n.pulse) / 0.31) * PI)
    a.skilletPan.rotation.z = -0.21 * kick
    a.skilletPan.position.y = 0.2 + 0.171 * kick
    a.skilletSizzle.visible = kick > 0.01
    a.skilletSizzle.position.y = 0.33 + Math.min(1, (time - n.pulse) / 0.32)
    a.skilletSizzle.scale.setScalar(kick)
  }
  if (a.kettleLid) {
    a.kettleLid.position.y = 1.137 + 0.04 * Math.sin(t * 35)
    a.kettleNeedle.rotation.z = 1.27 - 2.44 * Math.min(1, t * 4)
    for (let i = 0; i < 8; i++) {
      const u = (t * 0.88 + i / 8) % 1,
        puff = a['kettleSteam' + i]
      puff.visible = n.active && u < t * 0.88
      puff.scale.setScalar(Math.sin(u * PI) * (1 + u * 0.66))
      puff.position.set(0.854 + 0.25 * Math.sin(i * 3 + t * 5) * u, 1.63 + u * 4.75, 0)
    }
  }
}
