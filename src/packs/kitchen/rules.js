import { size, spheres } from '../../parts.js'

const vector = (x, y) => ({ x, y, z: 0 })

function start(node, sim) {
  node.active = true
  node.activatedAt = sim.time
}

// Project the moving footprint onto local Y. A tumbling piece of toast hits
// on its leading corner, rather than waiting for the center to cross the pan.
function plateContact(n, obj, x, y, dt) {
  const [w, h] = size(obj.type)
  const q = obj.body.rotation()
  const a = 2 * Math.atan2(q.z, q.w) - n.a
  const radius = spheres.includes(obj.type)
    ? w / 2
    : (w * Math.abs(Math.sin(a)) + h * Math.abs(Math.cos(a))) / 2
  const v = obj.body.linvel()
  const speed = v.y * n.c - v.x * n.s
  const gap = y - size(n.type)[1] / 2 - radius
  return (
    Math.abs(x) < size(n.type)[0] / 2 && speed <= 0.15 && gap > -0.14 && gap <= 0.05 + Math.abs(speed) * dt
  )
}

function skillet(n, sim, dt) {
  const center = n.body.translation()
  for (const item of sim.loose) {
    if (item.spent || item.type === 'seesaw') continue
    const p = item.body.translation()
    const dx = p.x - center.x,
      dy = p.y - center.y
    const x = dx * n.c + dy * n.s,
      y = dy * n.c - dx * n.s
    if (!plateContact(n, item, x, y, dt)) continue
    if ((item.type === 'egg' || item.type === 'toast') && !item.active) start(item, sim)
    if (sim.time - n.pulse > 0.1) sim.sound('pop')
    start(n, sim)
    n.pulse = sim.time
    item.body.setLinvel(vector(6.8 * n.c - 8.4 * n.s, 6.8 * n.s + 8.4 * n.c), true)
    item.body.setAngvel({ x: 0, y: 0, z: -6 }, true)
  }
}

function toaster(n, sim) {
  if (n.active || sim.time < 0.85) return
  const p = n.body.translation()
  const slice = sim.spawn('toast', p.x - 1.18 * n.s, p.y + 1.18 * n.c, -13.5 * n.s, 13.5 * n.c)
  slice.body.setRotation({ x: 0, y: 0, z: Math.sin(n.a / 2), w: Math.cos(n.a / 2) }, true)
  start(n, sim)
  sim.sound('bell')
}

function kettle(n, sim, dt) {
  const origin = n.body.translation()
  if (!n.active) {
    const pluggedIn = n.powerInputs.some((o) => o.active)
    const pressed = sim.loose.some((o) => {
      if (o.spent) return false
      const p = o.body.translation(),
        dx = p.x - origin.x,
        dy = p.y - origin.y
      const x = dx * n.c + dy * n.s
      return x > -0.7 && x < 0.43 && plateContact(n, o, x, dy * n.c - dx * n.s, dt)
    })
    if (!pluggedIn && !pressed) return
    start(n, sim)
    sim.sound('squeak')
  }
  // A continuous jet leaves the spout in the kettle's local +Y direction.
  for (const o of sim.loose) {
    if (o.spent || o.type === 'seesaw') continue
    const p = o.body.translation(),
      dx = p.x - origin.x,
      dy = p.y - origin.y
    const x = dx * n.c + dy * n.s - 0.88,
      y = dy * n.c - dx * n.s - 0.75
    if (y < 0 || y > 4.75 || Math.abs(x) > 0.42 + y * 0.12) continue
    const v = o.body.linvel()
    const dv = Math.min(11 - (v.y * n.c - v.x * n.s), (dt * (13 - y)) / Math.max(0.25, o.body.mass()))
    if (dv > 0) o.body.setLinvel(vector(v.x - n.s * dv, v.y + n.c * dv), true)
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
      'Flips anything that lands on top up and to the right. Fries eggs and butters toast.',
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
    step: kettle,
  },
}
