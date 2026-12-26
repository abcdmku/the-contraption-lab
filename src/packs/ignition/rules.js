import { contact } from '../../contact.js'

// Locations are in the artwork's own frame, measured up from the base.
export const tips = {
  flint: [0.42, 0.55],
  oilLamp: [0.83, 0.95],
  sparkler: [0, 1.24],
  remoteBomb: [0.46, 1.02],
}
export const sprayHeight = 2.65
export const burnTime = { flint: 0.52, sparkler: 1.45 }
const stroke = 0.31
const strokeTime = 0.11

// Only the upper striking surface trips these two parts. Use the speed at
// the point of contact so a falling domino works as well as a dropped ball.
function struck(n, sim, dt) {
  const face = n.body.collider(0)
  const center = face.translation()
  for (const piece of sim.loose) {
    if (piece.spent || piece.inLauncher || !piece.body.isEnabled()) continue
    const p = piece.body.translation()
    const hit = contact(face, piece, Math.hypot(p.x - center.x, p.y - center.y) - 0.75, dt)
    if (hit && hit.closing > 0.65 && hit.normal.y * n.c - hit.normal.x * n.s > 0.65) return true
  }
  return false
}

function flint(n, sim, dt) {
  if (sim.time - n.pulse < burnTime.flint || !struck(n, sim, dt)) return
  n.active = true
  n.activatedAt = n.pulse = sim.time
  sim.sound('spark', 0.85, n.x, n.type)
}

function press(n, sim, dt) {
  if (!n.active) {
    if (!struck(n, sim, dt)) return
    n.active = true
    n.activatedAt = n.pulse = sim.time
    sim.sound('switch', 0.85, n.x, n.type)
  }
  if (n.drop === stroke) return
  n.drop = stroke * Math.min(1, (sim.time - n.pulse) / strokeTime)
  for (const i of [0, 2]) {
    const y = definitions.detonator.colliders[i][3] - n.drop
    n.body.collider(i).setTranslationWrtParent({ x: 0, y, z: 0 })
  }
}

// Each receiver tunes to its closest transmitter. Exactly equidistant
// transmitters share a receiver, independent of insertion order.
function pair(receiver, nodes) {
  let nearest = Infinity
  const controls = []
  const p = receiver.body.translation()
  for (const n of nodes) {
    if (n.type !== 'detonator') continue
    const q = n.body.translation()
    const distance = Math.hypot(p.x - q.x, p.y - q.y)
    if (distance < nearest) {
      nearest = distance
      controls.length = 0
    }
    if (distance === nearest) controls.push(n)
  }
  return controls
}

function receiver(n, sim) {
  if (!n.active) {
    n.controls ??= pair(n, sim.nodes)
    if (!n.controls.some((m) => m.active && sim.time - m.pulse >= strokeTime + 0.09)) return
    n.active = true
    n.activatedAt = sim.time
    sim.sound('zap', 0.6, n.x, n.type)
  }
  if (sim.time - n.activatedAt >= (n.delay ?? definitions.remoteBomb.defaultDelay)) sim.explode(n)
}

export const definitions = {
  flint: {
    part: [
      'Flint rocks',
      1.36,
      0.68,
      0.89,
      'Drop something on the gray stones to scatter sparks toward a wick.',
    ],
    colliders: [
      [0.96, 0.25, 0, 0.215],
      [1.3, 0.43, 0, -0.125],
    ],
    step: flint,
  },
  oilLamp: {
    part: [
      'Oil lamp',
      1.86,
      1.05,
      0.97,
      'Light the wick on the gold spout. Its flame lights other wicks, lenses and solar panels.',
    ],
    colliders: [
      [0.7, 0.3, -0.12, -0.375],
      [1.3, 0.5, -0.25, 0.025],
      [0.69, 0.2, 0.59, 0.17, 29],
      [0.4, 0.21, -0.12, 0.38],
    ],
  },
  sparkler: {
    part: [
      'Sparkler',
      0.62,
      1.28,
      0.62,
      'Ignite the red tip. The short fountain of sparks lights wicks up to 2.65 units ahead.',
    ],
    colliders: [
      [0.62, 0.25, 0, -0.515],
      [0.25, 1.03, 0, 0.125],
    ],
  },
  detonator: {
    part: [
      'Detonator',
      1.36,
      1.4,
      0.9,
      'Hit the red handle from above to set off the remote bombs closest to this transmitter.',
    ],
    colliders: [
      [1.28, 0.22, 0, 0.59],
      [1.3, 0.82, 0, -0.29],
      [0.17, 0.47, 0, 0.355],
    ],
    step: press,
  },
  remoteBomb: {
    defaultDelay: 0.5,
    part: [
      'Remote bomb',
      1.51,
      1.46,
      1,
      'Listens to its nearest detonator. A flame on the short side fuse also sets it off.',
    ],
    colliders: [
      [1.46, 0.63, 0, -0.415],
      [0.91, 0.47, -0.18, 0.135],
    ],
    step: receiver,
  },
}
