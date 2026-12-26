import { parts, rad, spheres } from './parts.js'
import { connections } from './circuits.js'

const devices = new Set([
  'spring',
  'trampoline',
  'belt',
  'fan',
  'magnet',
  'bumper',
  'button',
  'dynamite',
  'horn',
  'bell',
])
const xy = (x, y) => ({ x, y, z: 0 })

function pulse(sim, node, sound) {
  node.active = true
  node.pulse = sim.time
  if (sound) sim.sound(sound)
}

// Work in the device's coordinate system. Local X follows the belt or
// direction of airflow and local Y points out of the spring plate.
function interact(sim, dt, m, c, s) {
  const origin = m.body.translation()
  const hw = (m.length || parts[m.type][1]) / 2,
    hh = parts[m.type][2] / 2
  for (const n of sim.loose) {
    if (n.spent || n.type === 'seesaw') continue
    const b = n.body,
      p = b.translation(),
      dx = p.x - origin.x,
      dy = p.y - origin.y
    const x = dx * c + dy * s,
      y = dy * c - dx * s
    const v = b.linvel(),
      vx = v.x * c + v.y * s,
      vy = v.y * c - v.x * s
    const push = (along, normal) =>
      b.setLinvel(xy(v.x + along * c - normal * s, v.y + along * s + normal * c), true)
    if (m.type === 'fan') {
      if (x > 0 && x < 7 && Math.abs(y - 0.23) < 1 + x * 0.085 && vx < 15) {
        const force = (20 - 2.2 * x) / Math.max(0.22, b.mass())
        push(Math.min(15 - vx, force * dt), 0)
      }
      continue
    }
    if (m.type === 'magnet') {
      if (n.type !== 'steel' && n.type !== 'weight') continue
      const r = Math.hypot(x, y)
      if (r > 0.02 && r < 5) {
        const k = (dt * 42) / ((r + 0.45) * r)
        push(-k * x, -k * y)
      }
      continue
    }
    // Compare gap against one step of approach so even fast impacts trigger.
    let rx = parts[n.type][1] / 2,
      ry = parts[n.type][2] / 2
    if (!spheres.includes(n.type)) {
      const q = b.rotation(),
        a = 2 * Math.atan2(q.z, q.w) - rad(m.angle)
      const co = Math.abs(Math.cos(a)),
        si = Math.abs(Math.sin(a))
      const w = rx,
        h = ry
      rx = w * co + h * si
      ry = w * si + h * co
    }
    const gapX = Math.abs(x) - hw - rx,
      gapY = Math.abs(y) - hh - ry
    // A ball near a corner should not trigger a switch until its round
    // surface reaches the switch, even when its bounding box overlaps.
    const touching = spheres.includes(n.type)
      ? Math.hypot(Math.max(0, Math.abs(x) - hw), Math.max(0, Math.abs(y) - hh)) <=
        rx + 0.02 + dt * Math.hypot(vx, vy)
      : gapX <= 0.02 + dt * Math.abs(vx) && gapY <= 0.02 + dt * Math.abs(vy)
    const onFace = Math.abs(x) <= hw + 0.04 && gapY > -0.1 && gapY <= 0.02 + dt * Math.abs(vy)
    const ready = sim.time - m.pulse > 0.17
    switch (m.type) {
      case 'spring':
      case 'trampoline':
        if (onFace && y > 0 && vy <= 0.12 && ready) {
          const speed = m.type === 'spring' ? 9.6 : Math.max(4.5, -vy * 1.07)
          push(0, Math.min(speed, 21) - vy)
          pulse(sim, m, 'boing')
        }
        break
      case 'belt':
        // A belt can be turned through 180 degrees to run right-to-left.
        if (onFace) push(4.75 - vx, 0)
        break
      case 'bumper':
        if (touching && ready) {
          const r = Math.max(0.01, Math.hypot(x, y))
          push((9 * x) / r - vx, (9 * y) / r - vy)
          pulse(sim, m, 'boing')
        }
        break
      case 'button':
        if (touching && !m.active) {
          sim.open = true
          pulse(sim, m, 'switch')
        }
        break
      case 'dynamite':
        if (touching && Math.hypot(vx, vy) > 0.8) {
          pulse(sim, m)
          sim.explode(m)
          return
        }
        break
      case 'bell':
        if (touching && ready && Math.hypot(vx, vy) > 0.35) pulse(sim, m, 'bell')
        break
      case 'horn':
        if (touching && x < 0 && ready && Math.hypot(vx, vy) > 0.35) pulse(sim, m, 'squeak')
        if (x > hw && x < 5 && Math.abs(y) < 0.45 + x * 0.15 && sim.time - m.pulse < 0.17 && vx < 14)
          push(Math.min(14 - vx, (dt * 40) / Math.max(0.25, b.mass())), 0)
        break
    }
  }
}

export function drive(sim, dt) {
  for (const n of sim.nodes) {
    if (n.spent) continue
    const a = n.a ?? rad(n.angle),
      c = n.c ?? Math.cos(a),
      s = n.s ?? Math.sin(a)
    switch (n.type) {
      case 'gate':
        if (sim.open) {
          if (!n.active) pulse(sim, n)
          const dy = Math.min(3, 9 * (sim.time - n.pulse))
          n.body.setNextKinematicTranslation(xy(n.x, n.y + parts.gate[2] / 2 - dy))
        }
        break
      case 'rotor': {
        const t = (a + sim.time * 3.7) / 2
        n.body.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(t), w: Math.cos(t) })
        break
      }
      case 'jack': {
        // A loose jack operates immediately. A jack wired to a motor or
        // outlet waits for that part of the machine to turn on.
        n.wired ??= connections(sim.nodes).some((link) => sim.nodes[link.to] === n)
        const elapsed = n.wired ? sim.time - (n.activatedAt ?? sim.time) : sim.time
        n.extension = Math.min(2.4, elapsed * 1.5)
        n.body.setNextKinematicTranslation(
          xy(n.x - s * n.extension, n.y + parts.jack[2] / 2 + c * n.extension),
        )
        break
      }
      case 'blimp': {
        const v = n.body.linvel(),
          q = n.body.rotation(),
          heading = 2 * Math.atan2(q.z, q.w)
        const f = Math.cos(heading),
          g = Math.sin(heading)
        const thrust = Math.max(0, 4 - v.x * f - v.y * g) * 2 * dt
        n.body.setLinvel(xy(v.x + thrust * f, v.y + thrust * g), true)
        break
      }
      case 'cannon':
      case 'ballbox':
        if (!n.active && sim.time >= 0.25) {
          const pos = n.body.translation()
          if (n.type === 'cannon') {
            pulse(sim, n, 'boom')
            sim.spawn('baseball', pos.x + 1.35 * c - 0.34 * s, pos.y + 1.35 * s + 0.34 * c, 12 * c, 12 * s)
          } else {
            pulse(sim, n, 'switch')
            sim.spawn('superball', pos.x + 1.13 * s, pos.y - 1.13 * c, 1.6 * s, -1.6 * c)
          }
        }
        break
      default:
        if (devices.has(n.type)) interact(sim, dt, n, c, s)
    }
  }
}
