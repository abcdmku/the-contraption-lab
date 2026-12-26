import { parts, rad, spheres } from './parts.js'
import { facing } from './orientation.js'
import { contact } from './contact.js'
import { inJet } from './airflow.js'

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
// Wired drives get their start cue when the circuit actually goes live.
const selfStarting = { fan: 'whoosh', belt: 'motor', jack: 'squeak', rotor: 'motor', blimp: 'whoosh' }

function pulse(sim, node, sound) {
  node.active = true
  node.pulse = sim.time
  if (sound) sim.sound(sound, 1, node.x, node.type)
}

// Unloaded stroke energy, moving plate mass, elastic return of the impact.
const pads = {
  spring: { energy: 630, plateMass: 14, restitution: 0.2 },
  trampoline: { energy: 32, plateMass: 4, restitution: 1.025 },
  bumper: { energy: 62.5, plateMass: 0.8, restitution: 0.65 },
}

// A corner landing tips the load. For nearly parallel faces, distribute
// pressure across the overlap instead of using a single arbitrary vertex.
function leverArm(m, n, { point, normal }, com) {
  if (spheres.includes(n.type)) return 0
  const tangent = (p) => (p.x - com.x) * normal.y - (p.y - com.y) * normal.x
  const q = n.body.rotation()
  const angle = 2 * Math.atan2(q.z, q.w) - Math.atan2(normal.y, normal.x)
  const corner = Math.min(1, Math.max(0, Math.abs(Math.sin(2 * angle)) - 0.002) * 5)
  const flatBase = n.type === 'weight' && Math.sin(angle) < -0.99
  if (corner === 1 || (n.body.numColliders() > 1 && !flatBase)) return tangent(point)
  const offset = tangent(m.body.translation())
  const limit = parts[m.type][Math.abs(normal.y * m.c - normal.x * m.s) > 0.5 ? 1 : 2] / 2
  const span = parts[n.type][Math.abs(Math.sin(angle)) > 0.5 ? 1 : 2] / 2
  const mid = (Math.max(-span, offset - limit) + Math.min(span, offset + limit)) / 2
  return mid + (tangent(point) - mid) * corner
}

// Only the velocity along the contact normal changes. The effective mass
// at the point of impact accounts for rotation and a seesaw's fixed axle.
function rebound(m, n, hit) {
  const b = n.body,
    { normal } = hit,
    com = b.worldCom(),
    arm = leverArm(m, n, hit, com)
  const inverseMass = (n.type === 'seesaw' ? 0 : b.invMass()) + arm * arm * b.effectiveWorldInvInertia().m33
  if (inverseMass < 0.001) return false
  const mass = 1 / inverseMass
  const point = xy(com.x + arm * normal.y, com.y - arm * normal.x)
  const v = b.velocityAtPoint(point)
  const closing = -v.x * normal.x - v.y * normal.y
  if (closing < -0.12) return false
  const { energy, plateMass, restitution } = pads[m.type]
  const speed = Math.sqrt(
    (2 * energy * (m.strength ?? 1)) / (plateMass + mass) + (restitution * closing) ** 2,
  )
  const impulse = mass * (Math.min(21, speed) + closing)
  b.applyImpulseAtPoint(xy(impulse * normal.x, impulse * normal.y), point, true)
  return true
}

// Local X follows the belt or airflow. Local Y points out of the plate
// and stays put when a part is mirrored horizontally.
function interact(sim, dt, m, c, s) {
  if ((m.type === 'fan' || m.type === 'belt') && m.wired && !m.active) return
  const origin = m.body.translation(),
    f = facing(m),
    ax = f * c,
    ay = f * s
  const hw = (m.length || parts[m.type][1]) / 2,
    hh = parts[m.type][2] / 2
  let attracting = false
  for (const n of sim.loose) {
    if (n.spent || n.inLauncher || !n.body.isEnabled()) continue
    const b = n.body,
      p = b.translation(),
      dx = p.x - origin.x,
      dy = p.y - origin.y
    const x = dx * ax + dy * ay,
      y = dy * c - dx * s
    const v = b.linvel(),
      vx = v.x * ax + v.y * ay
    const push = (delta) => b.applyImpulse(xy(delta * b.mass() * ax, delta * b.mass() * ay), true)
    if (m.type === 'fan') {
      if (vx < 15 && inJet(sim, m, n, p)) {
        const force = ((m.strength ?? 1) * (20 - 2.2 * x)) / Math.max(0.22, b.mass())
        push(Math.min(15 - vx, force * dt))
      }
      continue
    }
    if (m.type === 'magnet') {
      if (n.type !== 'steel' && n.type !== 'weight') continue
      // Sum the attraction to the two exposed ends of the horseshoe.
      for (const pole of [-0.417, 0.417]) {
        const u = 0.73 - x,
          w = pole - y,
          r = Math.hypot(u, w)
        if (r < 0.02 || r > 5) continue
        attracting = true
        const k = (dt * 58) / ((r + 0.45) * r)
        b.applyImpulse(xy((u * ax - w * s) * k, (u * ay + w * c) * k), true)
      }
      continue
    }
    const hit = contact(m.body.collider(0), n, Math.max(Math.abs(x) - hw, Math.abs(y) - hh), dt)
    if (!hit) continue
    const face = hit.normal.y * c - hit.normal.x * s
    const ready = sim.time - m.pulse > 0.17
    switch (m.type) {
      case 'spring':
      case 'trampoline':
      case 'bumper':
        if (ready && (face > 0.99 || m.type === 'bumper') && rebound(m, n, hit)) pulse(sim, m, 'boing')
        break
      case 'belt':
        // Slats grip on landing, then the drive has finite torque to move
        // the load. A heavy weight takes longer to catch up with the belt.
        if (Math.abs(face) > 0.99) {
          const slip = 4.75 * (m.strength ?? 1) * (m.driveSign ?? 1) - vx
          const traction = (65 * dt) / (0.7 + b.mass()) + 1.4 * Math.max(0, hit.closing)
          push(Math.max(-traction, Math.min(traction, slip)))
        }
        break
      case 'button':
        if (!m.active) {
          sim.open = true
          pulse(sim, m, 'switch')
        }
        break
      case 'dynamite':
        if (hit.closing > 0.8) {
          pulse(sim, m)
          sim.explode(m)
          return
        }
        break
      case 'bell':
        if (ready && hit.closing > 0.35) pulse(sim, m, 'bell')
        break
      case 'horn':
        if (x < 0 && ready && hit.closing > 0.35) pulse(sim, m, 'squeak')
        break
    }
  }
  if (m.type === 'magnet') {
    if (attracting && !m.attracting && sim.time - (m.lastPull ?? -1) > 0.45) {
      sim.sound('zap', 0.4, m.x, m.type)
      m.lastPull = sim.time
    }
    m.attracting = attracting
  }
  // Deliver a blast in the same tick even if the receiver was added first.
  if (m.type === 'horn' && sim.time - m.pulse < 0.17)
    for (const n of sim.loose) {
      if (n.spent || n.inLauncher || !n.body.isEnabled()) continue
      const b = n.body
      if (!inJet(sim, m, n, b.translation())) continue
      const v = b.linvel(),
        vx = v.x * ax + v.y * ay
      const impulse = b.mass() * Math.min(14 - vx, (dt * 40) / Math.max(0.25, b.mass()))
      if (impulse > 0) b.applyImpulse(xy(ax * impulse, ay * impulse), true)
    }
}

export function drive(sim, dt) {
  for (const n of sim.nodes) {
    if (n.spent) continue
    const a = n.a ?? rad(n.angle),
      c = n.c ?? Math.cos(a),
      s = n.s ?? Math.sin(a)
    if (!sim.stepped && !n.wired && selfStarting[n.type]) sim.sound(selfStarting[n.type], 0.48, n.x, n.type)
    switch (n.type) {
      case 'gate':
        if (sim.open) {
          if (!n.active) pulse(sim, n, 'motor')
          const dy = Math.min(3, 9 * (sim.time - n.pulse))
          const x = n.x + s * dy
          if (dy === 3 && n.travel !== dy) sim.sound('knock', 0.8, x, n.type)
          n.travel = dy
          n.body.setNextKinematicTranslation(xy(x, n.y + parts.gate[2] / 2 - c * dy))
        }
        break
      case 'rotor': {
        const t = (a + facing(n) * sim.time * 3.7 * (n.strength ?? 1)) / 2
        n.body.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(t), w: Math.cos(t) })
        break
      }
      case 'jack': {
        // A loose jack operates immediately. A jack wired to a motor or
        // outlet waits for that part of the machine to turn on.
        const elapsed = n.wired ? sim.time - (n.activatedAt ?? sim.time) : sim.time
        const extension = Math.min(2.4, elapsed * 1.5)
        const x = n.x - s * extension
        if (extension === 2.4 && n.extension !== extension) sim.sound('knock', 0.64, x, n.type)
        n.extension = extension
        n.body.setNextKinematicTranslation(xy(x, n.y + parts.jack[2] / 2 + c * extension))
        break
      }
      case 'blimp': {
        const v = n.body.linvel(),
          q = n.body.rotation(),
          heading = 2 * Math.atan2(q.z, q.w)
        const f = facing(n) * Math.cos(heading),
          g = facing(n) * Math.sin(heading)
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
            const ax = facing(n) * c,
              ay = facing(n) * s
            sim.spawn(
              'baseball',
              pos.x + 1.35 * ax - 0.34 * s,
              pos.y + 1.35 * ay + 0.34 * c,
              12 * (n.strength ?? 1) * ax,
              12 * (n.strength ?? 1) * ay,
            )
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
