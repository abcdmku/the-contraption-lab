import { contact } from '../../contact.js'
import { facing } from '../../orientation.js'

// The work needed to fracture one pane. Only the part of the impact
// traveling into the glass counts, so a fast glancing blow can slide by.
const fractureEnergy = 8

function shatter(n, sim, dt) {
  if (n.active) return
  const center = n.body.translation()
  const width = n.length ?? definitions.glass.part[1]
  for (const item of sim.loose) {
    const body = item.body
    if (item.spent || item.inLauncher || !body.isEnabled()) continue
    const p = body.translation()
    const distance = Math.hypot(p.x - center.x, p.y - center.y) - width / 2 - 0.14
    const hit = contact(n.body.collider(0), item, distance, dt)
    if (!hit || hit.closing <= 0) continue
    const { point, normal, closing } = hit
    const com = body.worldCom()
    const lever = (point.x - com.x) * normal.y - (point.y - com.y) * normal.x
    const invMass =
      (item.type === 'seesaw' ? 0 : body.invMass()) + lever * lever * body.effectiveWorldInvInertia().m33
    const remaining = closing ** 2 - 2 * fractureEnergy * invMass
    if (invMass < 1e-6 || remaining <= 0) continue

    // Remove only the fracture work from the incoming kinetic energy.
    const impulse = (closing - Math.sqrt(remaining)) / invMass
    body.applyImpulseAtPoint(
      { x: normal.x * impulse, y: normal.y * impulse, z: 0 },
      { x: point.x, y: point.y, z: 0 },
      true,
    )
    n.active = true
    n.pulse = n.activatedAt = sim.time
    n.body.collider(0).setEnabled(false)
    n.hitX = facing(n) * ((point.x - center.x) * n.c + (point.y - center.y) * n.s)
    n.burst = -Math.min(4, closing / 3) * (normal.y * n.c - normal.x * n.s)
    sim.sound('spark', 0.78, point.x)
    sim.sound('pop', 0.5, point.x)
    return
  }
}

function rail(name, height, detail, friction, properties = {}) {
  return { part: [name, 3.2, height, 1.2, detail], adjustable: true, friction, ...properties }
}

export const definitions = {
  silverColumn: rail('Silver column', 0.56, 'Riveted steel blocks with a smooth rolling surface.', 0.28),
  yellowBrick: rail('Yellow brick wall', 0.56, 'A hard wall of rough yellow bricks.', 0.86),
  timber: rail('Timber wall', 0.5, 'Interlocking strips of pale wood with moderate grip.', 0.51),
  reeds: rail('Reed bank', 0.54, 'A bed of reeds that slows sliding loads.', 1.45),
  glass: rail('Glass pane', 0.28, 'Holds light loads. A hard impact breaks the pane.', 0.17, {
    step: shatter,
  }),
  ice: rail('Ice', 0.5, 'Almost frictionless. Even a slight slope sends a brick sliding.', 0.012, {
    frictionRule: 'min',
  }),
  rubber: rail('Rubber tread', 0.46, 'Grips sliding loads tightly and bounces balls back.', 1.7, {
    frictionRule: 'max',
    restitution: 0.84,
  }),
}
