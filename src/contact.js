// Ask the actual collider for the contact point and outward normal. Include
// one step of closing speed so a fast ball can't bounce passively first.
export function contact(surface, n, distance, dt) {
  const b = n.body,
    v = b.linvel(),
    radius = n.contactRadius
  const reach = 0.02 + dt * (Math.hypot(v.x, v.y) + Math.abs(b.angvel().z) * radius)
  if (distance > radius + reach) return
  let nearest
  for (let i = 0; i < b.numColliders(); i++) {
    const shape = b.collider(i)
    if (shape.isSensor()) continue
    const hit = surface.contactCollider(shape, reach)
    if (!hit || (nearest && hit.distance >= nearest.distance)) continue
    const { normal1: normal, point2: point } = hit
    const velocity = b.velocityAtPoint(point)
    const closing = -velocity.x * normal.x - velocity.y * normal.y
    if (hit.distance <= 0.02 + dt * Math.max(0, closing))
      nearest = { normal, point, closing, distance: hit.distance }
  }
  return nearest
}
