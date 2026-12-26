import R from '@dimforge/rapier3d-compat'
import { facing } from '../../orientation.js'

const vec = (x, y) => ({ x, y, z: 0 })
const turn = (a) => ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })
const delay = (n) => n.delay ?? definitions[n.type].defaultDelay

function trigger(n, sim, sound, x = n.x) {
  n.active = true
  n.activatedAt = n.pulse = sim.time
  sim.sound(sound, 0.7, x, n.type)
}

function timer(n, sim) {
  n.elapsed = Math.min(1, sim.time / delay(n))
  if (n.active || n.elapsed < 1) return
  trigger(n, sim, 'bell')
  sim.open = true
}

// Two steel shutters carry the actual load until the timer expires. Their
// retraction leaves the throat open for anything that arrives afterwards.
function hopper(n, sim) {
  const time = sim.time - delay(n)
  if (time < 0 || n.opening === 1) return
  if (!n.active) trigger(n, sim, 'shutter', n.x + 0.765 * n.s)
  const t = Math.min(1, time / 0.18)
  n.opening = t * t * (3 - 2 * t)
  for (const side of [-1, 1]) {
    const shutter = n.body.collider(side < 0 ? 0 : 1)
    const fraction = 1 - n.opening
    if (!fraction) shutter.setEnabled(false)
    else {
      shutter.setHalfExtents({ x: 0.385 * fraction, y: 0.08, z: 0.59 })
      shutter.setTranslationWrtParent(vec(facing(n) * side * 0.385 * (1 + n.opening), -0.765))
    }
  }
}

function beat(n, sim) {
  // The cabinet remains fixed. Moving contact on the pendulum transfers
  // momentum through the solver, including glancing or off-centre blows.
  if (!n.arm) {
    const p = n.body.translation()
    n.arm = sim.world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(p.x + n.s * 0.8, p.y - n.c * 0.8, 0)
        .setRotation(turn(n.a)),
    )
    n.arm.userData = { type: n.type }
    sim.world.createCollider(R.ColliderDesc.cuboid(0.068, 0.93, 0.17).setTranslation(0, 0.93, 0), n.arm)
    sim.world.createCollider(
      R.ColliderDesc.ball(0.285).setTranslation(0, 1.86, 0).setRestitution(0.53),
      n.arm,
    )
  }
  const cycles = sim.time / delay(n)
  n.swing = -0.86 * Math.sin(2 * Math.PI * cycles)
  n.arm.setNextKinematicRotation(turn(n.a + facing(n) * n.swing))
  const count = Math.floor(cycles * 2 + 0.5)
  if (count > (n.ticks ?? 0)) {
    n.ticks = count
    n.active = true
    n.pulse = sim.time
    sim.sound('click', 0.35, n.arm.collider(1).translation().x, n.type)
  }
}

function brew(n, sim) {
  const time = sim.time - delay(n)
  n.heat = Math.min(1, sim.time / delay(n))
  if (time < 0) return
  if (!n.active) trigger(n, sim, 'switch')
  const i = n.poured ?? 0
  if (i >= 4 || time < 0.3 * i) return
  const p = n.body.translation()
  const f = facing(n)
  const x = 0.85 * f
  const spoutX = p.x + x * n.c - 0.05 * n.s
  sim.spawn('coffeeDrop', spoutX, p.y + x * n.s + 0.05 * n.c, n.s * 1.5, -n.c * 1.5)
  n.poured = i + 1
  n.pulse = sim.time
  sim.sound('drip', 0.48, spoutX, n.type)
}

export const definitions = {
  eggTimer: {
    part: ['Egg timer', 1.48, 1.66, 1, 'Rings once after the countdown and lowers all gates.'],
    defaultDelay: 2,
    colliders: [
      [1.42, 1.18, 0, -0.19],
      [0.94, 0.42, 0, 0.6],
    ],
    step: timer,
  },
  hopper: {
    part: [
      'Timed hopper',
      2.6,
      1.8,
      1.18,
      'Load the chute from above. The shutters slide open after a delay.',
    ],
    defaultDelay: 1.5,
    colliders: [
      [0.77, 0.16, -0.385, -0.765],
      [0.77, 0.16, 0.385, -0.765],
      [0.26, 0.81, -0.9, -0.495],
      [0.26, 0.81, 0.9, -0.495],
      [0.16, 1.08, -1.02, 0.38, 21],
      [0.16, 1.08, 1.02, 0.38, -21],
    ],
    step: hopper,
  },
  metronome: {
    part: ['Metronome', 1.62, 2.8, 0.9, 'The brass arm bats objects on each stroke. Flip to start left.'],
    defaultDelay: 1.2,
    colliders: [
      [1.62, 0.34, 0, -1.23],
      [1.24, 0.48, 0, -0.83],
    ],
    step: beat,
  },
  coffeeMaker: {
    part: [
      'Coffee maker',
      2.3,
      2,
      1.12,
      'Brews four drops. Aim the spout at a switch, a bell or a basket.',
    ],
    defaultDelay: 1.5,
    colliders: [
      [1.48, 0.24, -0.41, -0.88],
      [1.17, 1.33, -0.47, -0.1],
      [2.15, 0.44, 0, 0.78],
      [0.46, 0.24, 0.85, 0.44],
    ],
    step: brew,
  },
  coffeeDrop: {
    part: [
      'Coffee drop',
      0.4,
      0.4,
      0.4,
      'A tiny drop of espresso. It rolls along tracks and hardly bounces.',
    ],
    dynamic: true,
    sphere: true,
    density: 1.07,
    friction: 0.23,
    restitution: 0.03,
  },
}
