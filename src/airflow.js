import R from '@dimforge/rapier3d-compat'
import { facing } from './orientation.js'

// Pinwheels and moving loads sample the same jet. Measure it from the
// blades or nozzle, and stop it at the first solid obstruction.
export function inJet(sim, source, target, point) {
  const center = source.body.translation()
  const { c, s, type } = source
  const dx = point.x - center.x,
    dy = point.y - center.y
  const x = facing(source) * (dx * c + dy * s)
  const offset = type === 'fan' ? 0.23 : 0
  const y = Math.abs(dy * c - dx * s - offset)
  if (type === 'fan') {
    if (x <= 0 || x >= 7 || y >= 1 + x * 0.085) return false
  } else if (type === 'horn') {
    if (x <= 0.8 || x >= 5 || y >= 0.45 + x * 0.15) return false
  } else if (x <= 1.07 || x >= 6.35 || y >= 0.62 + x * 0.125) return false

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
  const hit = sim.world.castRay(
    ray,
    1,
    true,
    R.QueryFilterFlags.EXCLUDE_SENSORS,
    undefined,
    undefined,
    source.body,
  )
  return !hit || hit.collider.parent().handle === target?.body.handle
}
