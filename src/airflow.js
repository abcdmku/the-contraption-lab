import R from '@dimforge/rapier3d-compat'
import { facing } from './orientation.js'

// Axial limits and half-widths in part coordinates. Rendered streamlines use
// these same boundaries and the same solid-only ray query as actual loads.
export const jets = {
  fan: { offset: 0.23, start: 0, range: 7, width: 1, spread: 0.085 },
  horn: { offset: 0, start: 0.8, range: 5, width: 0.45, spread: 0.15, duration: 0.17 },
  bellows: { offset: 0, start: 1.07, range: 6.35, width: 0.62, spread: 0.125, duration: 0.27 },
  // The vacuum measures radial distance from the intake, not the motor.
  vacuum: { offset: 0, start: 0, range: 6, width: 0.86, spread: 0.42, intake: 1.24 },
}

export function jetObstacle(sim, source, ray, distance) {
  return sim.world.castRay(
    ray,
    distance,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    undefined,
    undefined,
    source.body,
  )
}

// Pinwheels and moving loads sample the same jet. Measure it from the
// blades or nozzle, and stop it at the first solid obstruction.
export function inJet(sim, source, target, point) {
  const center = source.body.translation()
  const { c, s, type } = source
  const { offset, start, range, width, spread } = jets[type]
  const dx = point.x - center.x,
    dy = point.y - center.y
  const x = facing(source) * (dx * c + dy * s)
  const y = Math.abs(dy * c - dx * s - offset)
  if (x <= start || x >= range || y >= width + x * spread) return false

  const ray = new R.Ray(
    { x: center.x - s * offset, y: center.y + c * offset, z: 0 },
    { x: dx + s * offset, y: dy - c * offset, z: 0 },
  )
  if (!sim.stepped) {
    // Rapier builds its spatial index at the end of the first step.
    for (const n of sim.nodes) {
      if (n === source || n === target || !n.body.isEnabled()) continue
      for (let i = 0; i < n.body.numColliders(); i++) {
        const shape = n.body.collider(i)
        if (shape.isEnabled() && !shape.isSensor() && shape.intersectsRay(ray, 1)) return false
      }
    }
    return true
  }
  const hit = jetObstacle(sim, source, ray, 1)
  return !hit || hit.collider.parent().handle === target?.body.handle
}
