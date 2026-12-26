import { contact } from '../../contact.js'
import { facing } from '../../orientation.js'

function activate(n, sim, cue, x) {
  n.active = true
  n.activatedAt = sim.time
  sim.sound(cue, 0.8, x, n.type)
}

function crack(n, sim, dt) {
  if (n.active) return
  const p = n.body.translation()
  const glass = n.body.collider(0)
  for (const other of sim.loose) {
    if (other.spent || !other.body.isEnabled()) continue
    const q = other.body.translation()
    const hit = contact(glass, other, Math.hypot(q.x - p.x, q.y - p.y) - 0.98, dt)
    if (!hit || hit.closing <= 0) continue
    const energy = 0.5 * other.body.mass() * hit.closing ** 2
    if (energy < 4) continue
    activate(n, sim, 'glass', hit.point.x)
    glass.setEnabled(false)
    // The fish jumps out of the broken bowl in its local forward direction.
    // Transfer some of the shock while keeping the striker free to continue.
    const f = facing(n)
    const launch = f * Math.min(3.8, 1.5 + 0.26 * Math.sqrt(energy))
    const fish = sim.spawn(
      'baitFish',
      p.x + f * 0.53 * n.c,
      p.y + f * 0.53 * n.s,
      launch * n.c - 1.7 * n.s,
      launch * n.s + 1.7 * n.c,
    )
    fish.body.setRotation(n.body.rotation(), true)
    fish.heading = f
    break
  }
}

// Feet push against a real surface. A belt, loose plank, or moving lift
// changes the pace of the chase, and a falling cat can't run on thin air.
function footing(n, sim) {
  const body = n.body,
    feet = body.collider(0)
  let support
  sim.world.contactPairsWith(feet, (shape) => {
    sim.world.contactPair(feet, shape, (patch, flipped) => {
      if (!patch.numSolverContacts()) return
      const normal = patch.normal()
      const direction = flipped ? 1 : -1
      const up = normal.y * direction
      if (up <= (support?.tx ?? 0.64)) return
      support = {
        tx: up,
        ty: -normal.x * direction,
        floor: shape.parent(),
        point: patch.solverContactPoint(0),
      }
    })
  })
  return support
}

function chase(n, sim, dt) {
  const body = n.body,
    p = body.translation()
  n.pace = 0
  if (n.active) return
  let target,
    distance = 10
  for (const fish of sim.loose) {
    if (fish.type !== 'baitFish' || fish.spent || !fish.body.isEnabled()) continue
    const q = fish.body.translation()
    const r = Math.hypot(q.x - p.x, q.y - p.y)
    if (r >= distance || Math.abs(q.y - p.y) > 2.1) continue
    distance = r
    target = fish
  }
  if (!target) return
  const dx = target.body.translation().x - p.x
  const sign = Math.sign(dx) || facing(n)
  n.heading = sign * facing(n)
  const hit = contact(body.collider(0), target, distance - 1, dt)
  if (hit) {
    activate(n, sim, 'squeak', hit.point.x)
    target.body.setEnabled(false)
    target.spent = true
    return
  }
  const step = footing(n, sim)
  if (!step || Math.abs(dx) < 0.1) return
  const { tx, ty, floor, point } = step
  const v = body.linvel(),
    u = floor.velocityAtPoint(point)
  const relative = (v.x - u.x) * tx + (v.y - u.y) * ty
  const impulse = sign * body.mass() * Math.max(0, Math.min(14 * dt, 3.9 - sign * relative))
  body.applyImpulse({ x: tx * impulse, y: ty * impulse, z: 0 }, true)
  if (floor.isDynamic())
    floor.applyImpulseAtPoint({ x: -tx * impulse, y: -ty * impulse, z: 0 }, point, true)
  n.pace = Math.min(1, Math.abs(relative) / 3.9)
  n.stride = (n.stride ?? 0) + dt * n.pace * 18
}

function catchPet(n, sim) {
  const p = n.body.translation()
  const f = facing(n)
  if (!n.active) {
    for (const animal of sim.loose) {
      if (animal.type !== 'curiousCat' && animal.type !== 'clockMouse') continue
      if (animal.spent || !animal.body.isEnabled()) continue
      const q = animal.body.translation()
      const dx = q.x - p.x,
        dy = q.y - p.y
      const x = f * (dx * n.c + dy * n.s),
        y = dy * n.c - dx * n.s
      if (x < -0.18 || x > 0.72 || Math.abs(y) > 0.51) continue
      activate(n, sim, 'switch', q.x)
      break
    }
  }
  if (!n.active || n.closed === 1) return
  // The telescopic grille closes from the lintel down, in cage coordinates.
  n.closed = Math.min(1, (sim.time - n.activatedAt) / 0.19) ** 2
  const door = n.body.collider(3)
  const h = 0.04 + 0.76 * n.closed
  door.setHalfExtents({ x: 0.06, y: h, z: 0.54 })
  door.setTranslationWrtParent({ x: -1.33 * f, y: 0.8 - h, z: 0 })
  if (n.closed === 1) sim.sound('shutter', 0.85, p.x - 1.33 * f * n.c + 0.8 * n.s, n.type)
}

export const definitions = {
  fishbowl: {
    part: [
      'Fishbowl',
      1.96,
      1.96,
      1.96,
      'A hard hit breaks the glass. Flip the bowl to aim the jumping fish.',
    ],
    createCollider: (R) => R.ColliderDesc.ball(0.98),
    step: crack,
  },
  baitFish: {
    part: [
      'Bait fish',
      0.91,
      0.5,
      0.32,
      'A loose fish attracts a cat on the same floor from up to ten units away.',
    ],
    dynamic: true,
    density: 0.86,
    friction: 0.58,
    restitution: 0.16,
    createCollider: (R) => R.ColliderDesc.roundCuboid(0.34, 0.14, 0.05, 0.11),
  },
  curiousCat: {
    part: [
      'Curious cat',
      1.5,
      1.18,
      0.82,
      'Chases the nearest loose fish. Its paws need something to push against.',
    ],
    dynamic: true,
    density: 0.64,
    friction: 0.08,
    restitution: 0,
    createCollider: (R) => R.ColliderDesc.roundCuboid(0.49, 0.36, 0.16, 0.23),
    step: chase,
  },
  animalCage: {
    part: [
      'Animal cage',
      2.8,
      1.84,
      1.08,
      'A cat or wind-up mouse trips the door. Flip to move the entrance.',
    ],
    colliders: [
      [2.4, 0.12, 0.2, -0.86],
      [2.8, 0.12, 0, 0.86],
      [0.12, 1.6, 1.33],
      [0.12, 0.08, -1.33, 0.76],
      // Bevel the threshold so paws and little wheels can get in.
      [0.42, 0.036, -1.205, -0.88, 16],
    ],
    step: catchPet,
  },
}
