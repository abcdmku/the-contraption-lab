import * as T from 'three'
import { mat as M } from '../../materials.js'
import { group, box, cyl, bolt, cable, mesh, ring, orb, target, beam } from '../../shapes.js'

const glow = new T.MeshBasicMaterial({ color: 0xffeb41, toneMapped: false })
const green = new T.MeshBasicMaterial({ color: 0x66ff67, toneMapped: false })
function marquee(g, n, r, z, m) {
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n
    orb(g, m, Math.cos(a) * r, Math.sin(a) * r, z, 0.052)
  }
}
function chevron(g, x, y, z, s, m) {
  for (const sign of [1, -1])
    beam(g, m, [x - s * 0.42, y + sign * s * 0.64, z], [x + s * 0.13, y, z], s * 0.32, 0.039)
}

function flipper(g) {
  const anchor = group(g, -0.99, 0.26, 0, 'arcadeArm')
  const layer = (r, width, z, m) => {
    box(anchor, m, 0.99, 0, z, 1.98, 2 * r, width, 0.015)
    for (const x of [0, 1.98]) cyl(anchor, m, x, 0, z, r, width, 'z')
  }
  layer(0.26, 0.66, 0, M.rubber)
  layer(0.223, 0.71, 0, M.red)
  layer(0.166, 0.731, 0, M.white)
  for (let i = 0; i < 4; i++) chevron(anchor, 0.55 + 0.35 * i, 0, 0.38, 0.19, M.red)
  cyl(anchor, M.brass, 1.98, 0, 0.37, 0.119, 0.04, 'z')
  cyl(anchor, M.chrome, 0, 0, 0.375, 0.185, 0.055, 'z')
  bolt(anchor, 0, 0, 0.404, 0.113)
  cyl(g, M.gun, -0.99, 0.26, -0.355, 0.256, 0.16, 'z')
}

function plunger(g) {
  box(g, M.gun, 0, 0.135, 0, 1.2, 0.27, 1, 0.06)
  box(g, M.blue, 0, 0.35, 0, 1.1, 0.29, 0.95, 0.05)
  for (let i of [-1, 1]) {
    bolt(g, i * 0.43, 0.15, 0.49, 0.065)
    cyl(g, M.chrome, i * 0.48, 0.855, 0, 0.081, 0.94)
    cyl(g, M.brass, i * 0.48, 1.27, 0, 0.118, 0.12)
    box(g, M.yellow, i * 0.46, 0.39, 0.49, 0.084, 0.16, 0.054)
  }
  const slider = group(g, 0, 1.52, 0, 'arcadeCap')
  cyl(slider, M.iron, 0, -0.45, 0, 0.12, 1)
  cyl(slider, M.steel, 0, 0, 0, 0.35, 0.21)
  cyl(slider, M.cherry, 0, 0.162, 0, 0.49, 0.184)
  cyl(slider, M.rubber, 0, 0.244, 0, 0.44, 0.072)
  const coil = group(g, 0, 0.495, 0, 'arcadeSpring')
  const pts = Array.from({ length: 113 }, (_, i) => {
    const a = i * 0.125 * Math.PI
    return [0.3 * Math.cos(a), (0.94 * i) / 112, 0.3 * Math.sin(a)]
  })
  cable(coil, M.brass, pts, 0.048, 120)
  const mark = group(g, 0, 0.266, 0.52)
  mark.rotation.z = Math.PI / 2
  chevron(mark, 0, 0, 0, 0.22, M.white)
}

function star(g, r, z, m) {
  const path = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5,
      s = i % 2 ? r * 0.54 : r
    path[i ? 'lineTo' : 'moveTo'](-s * Math.sin(a), s * Math.cos(a))
  }
  path.closePath()
  mesh(
    g,
    new T.ExtrudeGeometry(path, {
      depth: 0.035,
      bevelThickness: 0.013,
      bevelSize: 0.016,
      bevelSegments: 1,
    }),
    m,
    0,
    0,
    z,
  )
}
function rollover(g) {
  const base = group(g, 0, 0.66, -0.36)
  cyl(base, M.gun, 0, 0, 0, 0.66, 0.15, 'z', 48)
  cyl(base, M.blue, 0, 0, 0.078, 0.55, 0.05, 'z', 48)
  ring(base, M.chrome, 0, 0, 0.061, 0.602, 0.055, 'z')
  star(base, 0.47, 0.109, M.brass)
  star(base, 0.36, 0.168, M.yellow)
  const win = group(base, 0, 0, 0, 'arcadeWin')
  star(win, 0.39, 0.24, glow)
  marquee(win, 12, 0.592, 0.14, green)
  win.visible = false
}

function dropTarget(g) {
  box(g, M.gun, 0, 0.125, 0, 1.16, 0.25, 0.4, 0.047)
  box(g, M.brass, 0, 0.2, 0.207, 1.12, 0.073, 0.03)
  for (const i of [-1, 1]) bolt(g, 0.434 * i, 0.092, 0.192, 0.045)
  const paddle = group(g, 0, 0.25, 0, 'arcadePaddle')
  box(paddle, M.iron, 0, 0.387, 0, 0.37, 0.82, 0.139)
  box(paddle, M.cherry, 0, 0.713, 0, 1.115, 1.145, 0.205, 0.11)
  ring(paddle, M.brass, 0, 0.713, 0.112, 0.48, 0.045, 'z')
  target(paddle, 0, 0.713, 0.113, 0.445)
  const won = group(g, 0, 0.11, 0.206, 'arcadeLamp')
  for (let i = -1; i <= 1; i++) orb(won, green, i * 0.18, 0, 0, 0.062)
  won.visible = false
}
function ballReturn(g) {
  const base = group(g, 0, 0.85, -0.33)
  cyl(base, M.jade, 0, 0, 0, 0.85, 0.33, 'z', 48)
  ring(base, M.chrome, 0, 0, 0.135, 0.786, 0.062, 'z')
  cyl(base, M.rubber, 0, 0, 0.16, 0.594, 0.067, 'z', 48)
  ring(base, M.brass, 0, 0, 0.17, 0.59, 0.056, 'z')
  marquee(base, 12, 0.685, 0.181, M.yellow)
  const dial = group(base, 0, 0, 0.2, 'arcadeDial')
  marquee(dial, 4, 0.685, 0.016, glow)
  const arrows = group(base, 0, 0, 0.225, 'arcadeArrows')
  chevron(arrows, -0.087, 0, 0, 0.55, M.aqua)
  chevron(arrows, 0.268, 0, 0, 0.55, M.white)
  const flash = group(base, 0, 0, 0.25, 'arcadeFlash')
  ring(flash, green, 0, 0, 0, 0.55, 0.047, 'z')
  flash.visible = false
}
const builders = { flipper, plunger, rollover, dropTarget, ballReturn }
export function build(g, type) {
  builders[type](g)
}

export function animate(n, a, time) {
  const elapsed = time - n.pulse
  if (a.arcadeArm) {
    const t = Math.min(1, elapsed / 0.42)
    a.arcadeArm.rotation.z = 0.53 * Math.min(1, t * 7, (1 - t) * 1.42)
  }
  if (a.arcadeCap) {
    const squeeze = n.loaded ? Math.min(1, (time - n.cocked) / 0.25) : Math.max(0, 1 - elapsed / 0.05)
    a.arcadeSpring.scale.y = 1 - 0.47 * squeeze
    a.arcadeCap.position.y = 1.52 - 0.44 * squeeze
  }
  if (a.arcadeWin) {
    a.arcadeWin.visible = n.active
    a.arcadeWin.rotation.z = Math.min(1, elapsed * 2) * Math.PI * 2
    a.arcadeWin.scale.setScalar(1 + 0.14 * Math.max(0, 1 - elapsed * 1.6))
  }
  if (a.arcadePaddle) {
    a.arcadePaddle.rotation.x = n.active
      ? Math.sin(Math.min(1, elapsed * 4) * Math.PI * 0.5) * Math.PI * 0.5
      : 0
    a.arcadeLamp.visible = n.active
  }
  if (a.arcadeDial) {
    a.arcadeDial.rotation.z = time * 1.85
    a.arcadeFlash.visible = elapsed < 0.38
    a.arcadeFlash.scale.setScalar(0.55 + Math.min(elapsed, 0.38) * 2.25)
    a.arcadeArrows.position.x = 0.055 * Math.sin(8 * time)
  }
}
