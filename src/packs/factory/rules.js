import { size, spheres } from '../../parts.js'

function trigger(n, sim, sound) {
  n.active = true
  n.pulse = n.activatedAt = sim.time
  sim.sound(sound)
}

// A small capture region inside the mouth keeps the feed rolls from
// collecting balls just brushing the outside of the casing.
function feed(n, sim, process) {
  const origin = n.body.translation()
  for (const cargo of sim.loose) {
    if (cargo.spent) continue
    const p = cargo.body.translation()
    const dx = p.x - origin.x,
      dy = p.y - origin.y
    const x = n.c * dx + n.s * dy,
      y = n.c * dy - n.s * dx
    if (Math.abs(x) > 0.91 || Math.abs(y) > 0.41) {
      if (cargo.lastMill === n) cargo.lastMill = null
      continue
    }
    if (cargo.lastMill === n) continue
    if (process(cargo)) cargo.lastMill = n
  }
}

function local(n, x, y) {
  return { x: n.c * x - n.s * y, y: n.s * x + n.c * y, z: 0 }
}

const scrap = new Set(['steel', 'weight', 'drum'])

export const definitions = {
  smelter: {
    part: ['Smelter', 2.2, 2, 1.32, 'Feed in a steel ball, barrel or weight. A marble drops out below.'],
    sensor: true,
    step(n, sim) {
      feed(n, sim, (part) => {
        if (!scrap.has(part.type)) return false
        part.spent = true
        part.body.setEnabled(false)
        trigger(n, sim, 'spark')
        n.batch = (n.batch || 0) + 1
        return true
      })
      if (n.batch && sim.time - n.pulse > 0.46) {
        const pos = n.body.translation(),
          v = local(n, 0, -1.33)
        sim.spawn('marble', pos.x + v.x, pos.y + v.y, v.x, v.y)
        n.batch--
        n.pulse = sim.time
        sim.sound('drop')
      }
    },
  },
  sizer: {
    part: [
      'Ball sorter',
      2.4,
      1.6,
      1.16,
      'Small balls go left through the narrow pipe. Large balls go right.',
    ],
    sensor: true,
    step(n, sim) {
      feed(n, sim, (part) => {
        if (!spheres.includes(part.type)) return false
        const sign = size(part.type)[0] < 0.8 ? -1 : 1
        const center = n.body.translation(),
          tip = local(n, sign * 1.08, 0)
        part.body.setTranslation({ x: center.x + tip.x, y: center.y + tip.y, z: 0 }, true)
        part.body.setLinvel(local(n, sign * 6, 0), true)
        n.direction = sign
        trigger(n, sim, 'switch')
        return true
      })
    },
  },
  weighbridge: {
    part: [
      'Weighbridge',
      2.6,
      0.68,
      1.24,
      'Drop a heavy load on the scale to open gates and power nearby outlets.',
    ],
    step(n, sim) {
      if (n.active) return
      const center = n.body.translation()
      for (const part of sim.loose) {
        if (part.spent || part.body.mass() < 1.45 || part.type === 'seesaw') continue
        const p = part.body.translation(),
          dx = p.x - center.x,
          dy = p.y - center.y
        const x = n.c * dx + n.s * dy,
          y = n.c * dy - n.s * dx
        const [w, h] = size(part.type)
        const q = part.body.rotation(),
          angle = 2 * Math.atan2(q.z, q.w) - n.a
        const edge = spheres.includes(part.type)
          ? w / 2
          : (w * Math.abs(Math.sin(angle)) + h * Math.abs(Math.cos(angle))) / 2
        if (Math.abs(x) > 1.32 || Math.abs(y - edge - 0.34) > 0.05) continue
        trigger(n, sim, 'bell')
        sim.open = true
        for (const node of n.powerOutputs) if (!node.active) trigger(node, sim, 'zap')
        return
      }
    },
  },
  ramPress: {
    part: ['Steam ram', 1.7, 1.25, 1, 'The piston thrusts forward every three seconds. Turn it to aim.'],
    kinematic: true,
    step(n, sim) {
      const t = sim.time % 3
      const reach = Math.min(2, Math.max(0, (t - 0.65) * 6), Math.max(0, (2.55 - t) * 2))
      if (reach > 0 && !n.stroke) trigger(n, sim, 'whoosh')
      n.stroke = reach
      const v = local(n, reach, 0)
      n.body.setNextKinematicTranslation({ x: n.x + v.x, y: n.y + 0.625 + v.y, z: 0 })
    },
  },
  brakeRoll: {
    part: ['Brake rollers', 2.25, 1.48, 1.1, 'Catch a moving ball and send it straight down the chute.'],
    sensor: true,
    step(n, sim) {
      feed(n, sim, (part) => {
        if (!spheres.includes(part.type)) return false
        const center = n.body.translation()
        part.body.setTranslation(center, true)
        part.body.setLinvel(local(n, 0, -3), true)
        part.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
        trigger(n, sim, 'motor')
        return true
      })
    },
  },
}
