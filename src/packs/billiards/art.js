import * as T from 'three'
import { mat as M, standard } from '../../materials.js'
import { group, box, cyl, orb, mesh, bolt, ring, cable, beam } from '../../shapes.js'

const ivory = standard(0xfff9eb, 0.13, 0.21)
const cobalt = standard(0x083ada, 0.2, 0.19)
const felt = standard(0x079659, 0.08, 0.64)
const leather = standard(0x71210a, 0.04, 0.55)
const gold = standard(0xffcc00, 0.23, 0.3)

function ball(g, striped) {
  if (!striped) {
    orb(g, ivory, 0, 0, 0, 0.375)
    for (let i = 0; i < 3; i++) {
      const mark = group(g)
      mark.rotation.y = (i * Math.PI * 2) / 3 - 0.32
      mark.rotation.x = -0.31
      cyl(mark, M.red, 0, 0, 0.374, 0.038, 0.006, 'z')
    }
    return
  }
  const shell = group(g)
  shell.rotation.z = -0.28
  orb(shell, ivory, 0, 0, 0, 0.375)
  const blue = new T.SphereGeometry(0.378, 48, 18, 0, Math.PI * 2, 0.96, Math.PI - 1.92)
  mesh(shell, blue, cobalt, 0, 0, 0)
  for (const side of [0, Math.PI]) {
    const badge = group(shell)
    badge.rotation.y = side
    cyl(badge, ivory, 0, 0, 0.357, 0.157, 0.049, 'z', 32)
    box(badge, M.rubber, -0.068, 0, 0.384, 0.035, 0.155, 0.012)
    ring(badge, M.rubber, 0.04, 0, 0.389, 0.062, 0.018, 'z').scale.x = 0.73
  }
}

function feltRail(g) {
  box(g, M.walnut, 0, 0.25, 0, 3.5, 0.5, 0.69, 0.045)
  for (const side of [-1, 1]) {
    box(g, felt, 0, 0.25 + 0.179 * side, 0, 3.5, 0.142, 0.75, 0.022)
    box(g, M.honey, 0, 0.25, 0.345 * side, 3.5, 0.137, 0.024, 0.005)
    for (const x of [-1.48, -0.74, 0, 0.74, 1.48]) {
      box(g, ivory, x, 0.25, 0.36 * side, 0.089, 0.089, 0.016, 0.004).rotation.z = Math.PI / 4
    }
  }
}

function pocket(g) {
  const rim = group(g, 0, 0.875, -0.3)
  cyl(rim, M.rubber, 0, 0, -0.07, 0.79, 0.26, 'z', 48)
  ring(rim, leather, 0, 0, 0.04, 0.73, 0.145, 'z')
  ring(rim, M.brass, 0, 0, 0.106, 0.827, 0.045, 'z')
  ring(rim, M.iron, 0, 0, 0.134, 0.62, 0.035, 'z')
  const lamps = group(rim, 0, 0, 0.19, 'pocketLamps')
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6
    const x = 0.726 * Math.cos(a),
      y = 0.726 * Math.sin(a)
    cyl(rim, M.brass, x, y, 0.189, 0.053, 0.018, 'z', 12)
    orb(lamps, gold, x, y, 0, 0.062)
  }
  lamps.visible = false
  // A sinking ball is visual only once it passes the lip of the pocket.
  for (const striped of [true, false]) {
    const sink = group(g, 0, 0.875, 0, striped ? 'sunkStripe' : 'sunkCue')
    ball(sink, striped)
    sink.visible = false
  }
}

function cue(g) {
  const stick = group(g, 0, 0.125, 0)
  cyl(stick, M.rubber, -1.675, 0, 0, 0.125, 0.15, 'x')
  cyl(stick, M.walnut, -1.04, 0, 0, 0.109, 1.12, 'x', 32, 0.122)
  cyl(stick, M.pine, 0.43, 0, 0, 0.08, 1.95, 'x', 32, 0.109)
  for (const x of [-1.55, -1.43, -0.61, -0.49]) cyl(stick, gold, x, 0, 0, 0.125, 0.067, 'x')
  cyl(stick, ivory, 1.51, 0, 0, 0.085, 0.22, 'x')
  cyl(stick, cobalt, 1.645, 0, 0, 0.086, 0.079, 'x')
  orb(stick, M.blue, 1.67, 0, 0, 0.08)
}

function glove(g) {
  const base = group(g, 0, 0.625, 0, 'gloveMount')
  box(base, cobalt, -0.87, -0.085, 0, 0.76, 1.08, 0.86, 0.07)
  box(base, M.steel, -1.154, -0.085, 0, 0.152, 1.075, 0.88)
  for (const y of [-0.438, 0.268]) bolt(base, -1.15, y, 0.443, 0.065)
  box(base, gold, -0.87, 0.54, 0, 0.65, 0.17, 0.85, 0.05)
  for (const d of [-1, 1])
    beam(base, ivory, [-0.91, -0.085 + d * 0.168, 0.437], [-0.72, -0.085, 0.437], 0.081, 0.032)
  const spring = group(base, -0.5, 0, 0, 'gloveSpring')
  const coils = Array.from({ length: 97 }, (_, i) => {
    const a = (Math.PI * i) / 12
    return [(0.53 * i) / 96, Math.sin(a) * 0.22, Math.cos(a) * 0.22]
  })
  cable(spring, M.chrome, coils, 0.046, 108)
  const fist = group(g, 0, 0.625, 0)
  cyl(fist, M.red, 0.18, 0, 0, 0.344, 0.36, 'x')
  cyl(fist, ivory, 0.065, 0, 0, 0.355, 0.114, 'x')
  cyl(fist, leather, 0.295, 0, 0, 0.357, 0.079, 'x')
  orb(fist, M.cherry, 0.77, 0, 0, 0.48).scale.set(1, 1, 0.93)
  orb(fist, M.red, 0.509, -0.154, 0, 0.258).scale.y = 1.17
  for (const side of [-1, 1]) {
    cable(
      fist,
      leather,
      [
        [0.325, -0.219, side * 0.16],
        [0.55, -0.15, side * 0.35],
        [0.764, -0.202, side * 0.392],
      ],
      0.026,
    )
    orb(fist, M.cherry, 0.55, -0.139, side * 0.294, 0.185).scale.set(1.14, 0.8, 0.77)
  }
}

const builders = {
  cueBall: (g) => ball(group(g, 0, 0, 0, 'poolRoll'), false),
  stripeBall: (g) => ball(group(g, 0, 0, 0, 'poolRoll'), true),
  pocket,
  poolCue: cue,
  boxingGlove: glove,
  feltRail,
}

export function build(g, type) {
  builders[type](g)
}

// The body carries side spin. Roll the painted shell on the felt as well,
// by the distance travelled in the current local frame divided by radius.
function rollBall(n, shell) {
  const p = n.body.translation()
  const last = shell.userData.last ?? { x: n.x, y: n.y + 0.375 }
  const dx = p.x - last.x,
    dy = p.y - last.y
  shell.userData.last = p
  const distance = Math.hypot(dx, dy)
  if (distance < 1e-7 || distance > 2) return
  const q = n.body.rotation()
  const local = new T.Vector3(dx, dy, 0).applyQuaternion(new T.Quaternion(0, 0, -q.z, q.w))
  shell.rotateOnWorldAxis(new T.Vector3(-local.y, local.x, 0).normalize(), distance / 0.375)
}

export function animate(n, a, time) {
  if (a.poolRoll) rollBall(n, a.poolRoll)
  if (a.gloveMount) {
    const reach = n.extension || 0
    a.gloveMount.position.x = -reach
    a.gloveSpring.scale.x = 1 + reach / 0.53
  }
  if (a.pocketLamps) {
    a.pocketLamps.visible = n.active
    const u = Math.min(1, Math.max(0, (time - n.pulse) / 0.3))
    a.pocketLamps.rotation.z = Math.PI * 0.5 * u
    a.sunkStripe.visible = u < 1 && n.caught === 'stripeBall'
    a.sunkCue.visible = u < 1 && n.caught === 'cueBall'
    if (u < 1 && n.caught) {
      const sink = n.caught === 'stripeBall' ? a.sunkStripe : a.sunkCue
      sink.position.set((1 - u) * n.offX, 0.875 + (1 - u) * n.offY, -0.28 * u)
      sink.scale.setScalar(1 - u * u)
    }
  }
}
