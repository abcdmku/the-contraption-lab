import { size, spheres } from '../../parts.js'
import { facing } from '../../orientation.js'
import { contact } from '../../contact.js'

const vector = (x, y) => ({ x, y, z: 0 })

function start(node, sim) {
  node.active = true
  node.activatedAt = sim.time
}

// Only the pan or lid can trigger the device. The handle and spout are
// separate solid colliders and never register as the active face.
function plateContact(n, index, obj, dt) {
  if (obj.spent || obj.inLauncher || !obj.body.isEnabled() || obj.type === 'seesaw') return
  const center = n.body.translation(),
    p = obj.body.translation()
  const distance = Math.hypot(p.x - center.x, p.y - center.y) - 1.5
  const hit = contact(n.body.collider(index), obj, distance, dt)
  if (hit && hit.closing >= -0.1 && hit.normal.y * n.c - hit.normal.x * n.s > 0.99) return hit
}

function skillet(n, sim, dt) {
  if (sim.time - n.pulse < 0.31) return
  let cue, x
  for (const item of sim.loose) {
    const hit = plateContact(n, 0, item, dt)
    if (!hit) continue
    const cooking = (item.type === 'egg' || item.type === 'toast') && !item.active
    if (cooking) start(item, sim)
    // A pan toss is one action even if several objects land together.
    if (!cue || cooking) {
      cue = cooking ? 'sizzle' : 'pop'
      x = hit.point.x
    }
    start(n, sim)
    n.pulse = sim.time
    // A finite-mass pan sweeps sideways while its spring releases energy.
    // The rebound retains part of the incident normal speed. The lip adds
    // a small rolling impulse to any spin the object already had.
    const f = facing(n),
      body = item.body
    const mass = body.mass(),
      center = body.worldCom(),
      v = body.linvel()
    const tangent = v.x * n.c + v.y * n.s
    const sweep = (mass * (9 * f - tangent) * 0.7) / (mass + 0.7)
    let arm = -f * size(item.type)[0] * 0.025
    if (!spheres.includes(item.type)) {
      const q = body.rotation(),
        tilt = 2 * Math.atan2(q.z, q.w) - n.a
      if (Math.abs(Math.sin(2 * tilt)) > 0.01)
        arm = (hit.point.x - center.x) * n.c + (hit.point.y - center.y) * n.s
    }
    const load = 1 / (body.invMass() + arm * arm * body.effectiveWorldInvInertia().m33)
    const speed = Math.sqrt(46 / (load + 0.5) + (hit.closing * 0.25) ** 2)
    const lift = load * (speed + hit.closing)
    body.applyImpulseAtPoint(
      vector(sweep * n.c - lift * n.s, sweep * n.s + lift * n.c),
      vector(center.x + arm * n.c, center.y + arm * n.s),
      true,
    )
  }
  if (cue) sim.sound(cue, 0.75, x, n.type)
}

function toaster(n, sim) {
  if (n.active || sim.time < (n.delay ?? definitions.toaster.defaultDelay)) return
  const p = n.body.translation()
  const slice = sim.spawn('toast', p.x - 1.18 * n.s, p.y + 1.18 * n.c, -13.5 * n.s, 13.5 * n.c)
  slice.body.setRotation({ x: 0, y: 0, z: Math.sin(n.a / 2), w: Math.cos(n.a / 2) }, true)
  start(n, sim)
  sim.sound('bell', 0.75, slice.body.translation().x, n.type)
}

function kettle(n, sim, dt) {
  const origin = n.body.translation()
  if (!n.active) {
    const pluggedIn = n.powerInputs.some((o) => o.active)
    const pressed = sim.loose.some((o) => plateContact(n, 1, o, dt))
    if (!pluggedIn && !pressed) return
    start(n, sim)
    sim.sound('kettle', 0.78, origin.x + facing(n) * n.c * 0.854 - n.s * 0.805, n.type)
  }
  // A continuous jet leaves the spout in the kettle's local +Y direction.
  for (const o of sim.loose) {
    if (o.spent || o.inLauncher || o.type === 'seesaw') continue
    const p = o.body.translation(),
      dx = p.x - origin.x,
      dy = p.y - origin.y
    const x = facing(n) * (dx * n.c + dy * n.s) - 0.854,
      y = dy * n.c - dx * n.s - 0.805
    if (y < 0 || y > 4.75) continue
    // Objects intercept only the part of the widening plume they cover.
    // A glancing jet on a wide load also applies torque about its center.
    const [width, height, depth] = size(o.type)
    let radius = width / 2
    if (!spheres.includes(o.type)) {
      const q = o.body.rotation(),
        a = 2 * Math.atan2(q.z, q.w) - n.a
      radius = (width * Math.abs(Math.cos(a)) + height * Math.abs(Math.sin(a))) / 2
    }
    const spread = 0.42 + y * 0.12
    const left = Math.max(-spread, x - radius),
      right = Math.min(spread, x + radius)
    if (right <= left) continue
    const arm = facing(n) * ((left + right) / 2 - x)
    const v = o.body.linvel()
    const mass = o.body.mass()
    const force = (13 - y) * Math.min(1, 0.34 * (right - left) * depth)
    const impulse = Math.min(mass * (11 - (v.y * n.c - v.x * n.s)), dt * force)
    if (impulse > 0)
      o.body.applyImpulseAtPoint(
        vector(-n.s * impulse, n.c * impulse),
        vector(p.x + arm * n.c, p.y + arm * n.s),
        true,
      )
  }
}

export const definitions = {
  egg: {
    part: ['Egg', 0.8, 0.8, 0.8, 'Roll it into a skillet to fry it sunny side up.'],
    dynamic: true,
    sphere: true,
    density: 0.85,
    restitution: 0.13,
  },
  skillet: {
    part: [
      'Skillet',
      2.8,
      0.48,
      1.8,
      'Tosses things up and away from the handle. Fries eggs and butters toast.',
    ],
    colliders: [
      [1.94, 0.42, 0.26, -0.03],
      [0.88, 0.2, -0.95, 0.065],
    ],
    step: skillet,
  },
  toast: {
    part: ['Toast', 0.92, 1, 0.29, 'A light slice. Give it a pat of butter by landing it on a skillet.'],
    dynamic: true,
    density: 0.62,
    restitution: 0.08,
  },
  toaster: {
    defaultDelay: 0.85,
    part: ['Toaster', 1.8, 1.24, 1, 'Pops out toast after a short delay. Tilt to aim.'],
    step: toaster,
  },
  kettle: {
    part: [
      'Tea kettle',
      2,
      1.65,
      1.25,
      'Tap the lid or power a nearby outlet. The steam lifts light objects above the spout.',
    ],
    colliders: [
      [1.4, 1.15, -0.134, -0.25],
      [1.13, 0.5, -0.135, 0.575],
      [0.3, 0.82, 0.854, 0.395],
      [0.5, 0.3, 0.62, 0, 45],
    ],
    step: kettle,
  },
}
