import R from '@dimforge/rapier3d-compat'
import { contact } from '../../contact.js'
import { facing } from '../../orientation.js'
import { size } from '../../parts.js'

const xy = (x, y) => ({ x, y, z: 0 })

function pulse(n, sim, cue, x = n.x) {
  n.active = true
  n.activatedAt ??= sim.time
  n.pulse = sim.time
  sim.sound(cue, 1, x, n.type)
}

// Look only for a closing impact on the broad upper face. A ball glancing
// off the hinge or striking the underside cannot release the latch.
function strike(n, sim, surface, dt) {
  let strongest
  for (const load of sim.loose) {
    if (load.spent || load.inLauncher || !load.body.isEnabled()) continue
    const hit = contact(surface, load, 0, dt)
    if (!hit || hit.closing < 0.05 || n.c * hit.normal.y - n.s * hit.normal.x < 0.9) continue
    const mass = load.body.mass()
    const energy = 0.5 * mass * hit.closing ** 2
    if (!strongest || energy > strongest.energy) strongest = { mass, energy, point: hit.point }
  }
  return strongest
}

// Both boards move their entire rigid body round a fixed bearing. Contact
// velocity, spin and rebound are solved at the actual point on the board.
function swing(n, length, angle) {
  const hinge = facing(n) * length * 0.44
  const a = n.a + facing(n) * angle
  n.body.setNextKinematicTranslation(
    xy(n.x + hinge * (Math.cos(a) - n.c), n.y + 0.24 + hinge * (Math.sin(a) - n.s)),
  )
  n.body.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })
  n.sweep = angle
}

const doorWidth = 3.2
const boardWidth = 3.4

function trapDoor(n, sim, dt) {
  if (!n.active) {
    const hit = strike(n, sim, n.body.collider(0), dt)
    if (!hit) return
    const along = (hit.point.x - n.x) * n.c + (hit.point.y - n.y - 0.24) * n.s
    const arm = 0.44 * doorWidth + facing(n) * along
    if (arm * hit.energy < 0.08) return
    n.speed = Math.min(10, 5.5 + Math.sqrt(hit.energy * arm))
    pulse(n, sim, 'switch', hit.point.x)
  }
  if (n.sweep !== -Math.PI / 2) {
    swing(n, doorWidth, -Math.min(Math.PI / 2, n.speed * (sim.time - n.pulse + dt)))
    if (n.sweep === -Math.PI / 2) sim.sound('knock', 0.6, n.body.nextTranslation().x, n.type)
  }
}

function springboard(n, sim, dt) {
  const length = n.length ?? boardWidth
  if (!n.speed) {
    const hit = strike(n, sim, n.body.collider(0), dt)
    if (!hit) return
    // Lengthening the beam raises its moment of inertia. A load close
    // to the free end slows the shaft but leaves the board much faster.
    const along = (hit.point.x - n.x) * n.c + (hit.point.y - n.y - 0.24) * n.s
    const arm = length * 0.44 + facing(n) * along
    if (arm <= 0) return
    const inertia = 3 + 0.18 * length ** 3 + hit.mass * arm ** 2
    n.speed = Math.sqrt((190 + 0.18 * hit.energy) / inertia)
    pulse(n, sim, 'boing', hit.point.x)
  }
  const elapsed = sim.time - n.pulse + dt
  const sweep = Math.max(0, Math.min(0.34, n.speed * elapsed, (0.36 + 0.34 / n.speed - elapsed) * 1.25))
  swing(n, length, sweep)
  if (!sweep) {
    n.speed = 0
    sim.sound('click', 0.52, n.x, n.type)
  }
}

function pumpPoint(n, x, y) {
  x *= facing(n)
  return xy(n.x + n.c * x - n.s * (y - 1.16), n.y + 1.16 + n.s * x + n.c * (y - 1.16))
}

function bikePump(n, sim, dt) {
  if (n.released) return
  if (!n.handle) {
    const p = pumpPoint(n, -0.58, 2.2)
    n.handle = sim.world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, 0).setRotation(n.body.rotation()),
    )
    n.handle.userData = { type: n.type }
    sim.world.createCollider(R.ColliderDesc.cuboid(0.64, 0.12, 0.14), n.handle)
  }
  if (!n.active) {
    const hit = strike(n, sim, n.handle.collider(0), dt)
    if (!hit || hit.energy < 0.45) return
    n.duration = 0.12 + 0.25 / Math.sqrt(1 + hit.energy)
    pulse(n, sim, 'squeak', hit.point.x)
  }
  n.stroke = Math.min(1, (sim.time - n.pulse + dt) / n.duration)
  n.handle.setNextKinematicTranslation(pumpPoint(n, -0.58, 2.2 - n.stroke * 0.83))
  if (n.stroke === 1) {
    const p = pumpPoint(n, 0.76, 1.4)
    const radius = size('balloon')[0] / 2
    // A blocked valve waits until the outlet is clear.
    if (
      sim.world.intersectionWithShape(
        p,
        n.body.rotation(),
        new R.Ball(radius),
        R.QueryFilterFlags.EXCLUDE_SENSORS,
      )
    )
      return
    const speed = 0.8 / n.duration
    sim.spawn('balloon', p.x, p.y, -n.s * speed, n.c * speed)
    n.released = true
    sim.sound('whoosh', 0.78, p.x, n.type)
  }
}

function gravityPad(n, sim, dt) {
  const center = n.body.translation()
  let lifting = false
  for (const piece of sim.loose) {
    const body = piece.body
    if (piece.spent || piece.inLauncher || piece.type === 'seesaw' || !body.isEnabled()) continue
    const p = body.translation()
    const x = p.x - center.x,
      y = p.y - center.y
    const across = x * n.c + y * n.s
    const height = y * n.c - x * n.s - 0.28
    if (height <= 0 || height > 4.5 || Math.abs(across) >= 1.32) continue
    const v = body.linvel()
    const speed = v.y * n.c - v.x * n.s
    const field = (31 - 3.5 * height) * (1 - 0.4 * across ** 2)
    const delta = Math.min(Math.max(0, 11 - speed), (dt * field) / (1 + 0.18 * body.mass()))
    body.applyImpulse(xy(-n.s * delta * body.mass(), n.c * delta * body.mass()), true)
    lifting = true
  }
  if (lifting && !n.lifting && sim.time - n.pulse > 0.3) pulse(n, sim, 'zap')
  n.lifting = lifting
}

export const definitions = {
  trapDoor: {
    part: ['Trapdoor', doorWidth, 0.48, 1.2, 'A strike on top drops the hatch. Flip to swap hinge ends.'],
    kinematic: true,
    step: trapDoor,
  },
  springboard: {
    part: [
      'Springboard',
      boardWidth,
      0.48,
      1.15,
      'Drop a load on the striped end. Stretch the board to change its leverage.',
    ],
    kinematic: true,
    adjustable: true,
    step: springboard,
  },
  bikePump: {
    part: [
      'Bike pump',
      2.8,
      2.32,
      0.85,
      'Strike the handle to inflate and release one balloon from the hose.',
    ],
    colliders: [
      [1.25, 0.17, -0.58, -1.075],
      [0.5, 1.1, -0.58, -0.44],
      [0.42, 0.62, 0.76, -0.85],
    ],
    step: bikePump,
  },
  gravityPad: {
    part: [
      'Gravity pad',
      2.64,
      0.56,
      1.2,
      'A lifting field carries loose parts away from the blue face. Rotate to aim.',
    ],
    step: gravityPad,
  },
}
