import R from '@dimforge/rapier3d-compat'
import { facing } from '../../orientation.js'
import { contact } from '../../contact.js'

const xy = (x, y) => ({ x, y, z: 0 })

// Pool balls move on the felt in the board's plane. Rolling resistance
// takes a small amount of speed from them until they come to rest.
function roll(n, sim, dt) {
  if (n.body.isSleeping() || n.inLauncher) return
  const { x, y } = n.body.linvel()
  const speed = Math.hypot(x, y)
  if (speed === 0) return
  const fraction = Math.min(1, (0.52 * dt) / speed)
  n.body.setLinvel(xy(x * (1 - fraction), y * (1 - fraction)), false)
}

const billiard = {
  sphere: true,
  dynamic: true,
  gravity: 0,
  density: 1.8,
  restitution: 0.91,
  friction: 0.09,
  step: roll,
}

function pocket(n, sim, dt) {
  const center = n.body.translation()
  for (const ball of sim.loose) {
    if ((ball.type !== 'cueBall' && ball.type !== 'stripeBall') || ball.spent || ball.inLauncher) continue
    const p = ball.body.translation(),
      v = ball.body.linvel()
    const x = p.x - center.x,
      y = p.y - center.y
    // Sweep a tick of travel so a ball cannot skip the mouth at high speed.
    const speed2 = v.x * v.x + v.y * v.y
    const t = speed2 ? Math.max(0, Math.min(dt, -(x * v.x + y * v.y) / speed2)) : 0
    if (Math.hypot(x + t * v.x, y + t * v.y) > 0.47) continue
    ball.body.setEnabled(false)
    ball.spent = ball.active = n.active = true
    n.pulse = sim.time
    n.caught = ball.type
    n.offX = facing(n) * (n.c * x + n.s * y)
    n.offY = n.c * y - n.s * x
    sim.sound('pocket', 0.7 + 0.2 * Math.min(1, Math.sqrt(speed2) / 8), p.x, n.type)
  }
}

// Move the actual striking surface. A glancing shot and a square shot
// produce different directions because Rapier resolves the tip contact.
function stroke(n, length) {
  const reach = length * facing(n)
  n.body.setNextKinematicTranslation(
    xy(n.x + reach * n.c, n.y + definitions[n.type].part[2] / 2 + reach * n.s),
  )
}

function poolCue(n, sim) {
  const t = sim.time - 0.25
  if (t < 0) return
  if (!n.active) {
    n.active = true
    sim.sound('click', 0.55, n.x + 1.75 * facing(n) * n.c, n.type)
  }
  // Follow through, then ease the cue back.
  const out = Math.sin((Math.min(1, t / 0.16) * Math.PI) / 2)
  const back = Math.cos((Math.min(1, Math.max(0, (t - 0.2) / 0.34)) * Math.PI) / 2)
  stroke(n, 0.8 * out * back)
}

function boxingGlove(n, sim, dt) {
  // The trigger and spring mount stay fixed while the glove moves.
  if (!n.pad) {
    // A glancing blow rolls off the rounded knuckles.
    n.body.collider(0).setShape(new R.Ball(0.48))
    const mount = sim.world.createRigidBody(
      R.RigidBodyDesc.fixed()
        .setTranslation(n.x, n.y + 0.625, 0)
        .setRotation(n.body.rotation()),
    )
    mount.userData = { type: n.type }
    const box = (x, y, w, h) =>
      sim.world.createCollider(
        R.ColliderDesc.cuboid(w / 2, h / 2, 0.43).setTranslation(facing(n) * x, y, 0),
        mount,
      )
    box(-0.87, -0.085, 0.76, 1.08)
    n.pad = box(-0.87, 0.54, 0.65, 0.17)
    n.coil = box(-0.25, 0, 0.5, 0.49)
  }
  if (sim.time - n.pulse > 0.75) {
    const pad = n.pad.translation()
    for (const piece of sim.loose) {
      if (piece.spent || piece.inLauncher || !piece.body.isEnabled()) continue
      const pos = piece.body.translation()
      const gap = Math.hypot(pos.x - pad.x, pos.y - pad.y) - 0.34
      const hit = contact(n.pad, piece, gap, dt)
      if (!hit || hit.closing < 0.2 || hit.normal.y * n.c - hit.normal.x * n.s < 0.5) continue
      n.active = true
      n.pulse = sim.time
      sim.sound('boing', 0.85, hit.point.x, n.type)
      break
    }
  }
  const elapsed = sim.time - n.pulse
  const phase = Math.min(1, Math.min(elapsed / 0.24, Math.max(0, 0.65 - elapsed) / 0.32))
  const extension = 1.7 * Math.sin((phase * Math.PI) / 2)
  if (n.extension !== extension) {
    const half = (0.5 + extension) / 2
    n.coil.setHalfExtents({ x: half, y: 0.245, z: 0.245 })
    n.coil.setTranslationWrtParent(xy(facing(n) * (half - 0.5), 0))
    n.extension = extension
    stroke(n, extension)
  }
}

export const definitions = {
  cueBall: {
    ...billiard,
    part: [
      'Cue ball',
      0.75,
      0.75,
      0.75,
      'Waits for a hit, then coasts in a straight line across the table.',
    ],
  },
  stripeBall: {
    ...billiard,
    part: ['Striped ball', 0.75, 0.75, 0.75, 'Knock the stripe into a pocket with the white cue ball.'],
  },
  feltRail: {
    part: [
      'Felt cushion',
      3.5,
      0.5,
      0.75,
      'A lively rubber bank under green felt. Adjust the length and angle.',
    ],
    adjustable: true,
    friction: 0.08,
    restitution: 0.96,
  },
  pocket: {
    part: ['Pool pocket', 1.75, 1.75, 0.5, 'Sinks cue balls and striped balls that cross its mouth.'],
    sensor: true,
    step: pocket,
  },
  poolCue: {
    part: ['Pool cue', 3.5, 0.25, 0.25, 'Strikes once at the start. Aim the blue tip just behind a ball.'],
    kinematic: true,
    friction: 0.3,
    createCollider(R) {
      return R.ColliderDesc.capsule(1.67, 0.08).setRotation({
        x: 0,
        y: 0,
        z: Math.SQRT1_2,
        w: Math.SQRT1_2,
      })
    },
    step: poolCue,
  },
  boxingGlove: {
    part: ['Boxing glove', 2.5, 1.25, 1, 'Hit the gold pad to fire the spring-loaded glove.'],
    kinematic: true,
    colliders: [
      [0.96, 0.96, 0.77],
      [0.31, 0.68, 0.16],
    ],
    step: boxingGlove,
  },
}
