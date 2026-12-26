import R from '@dimforge/rapier3d-compat'
import { facing } from './orientation.js'
import { size, spheres } from './parts.js'

export const blastRadius = 5
const solid = new Set([
  'wall',
  'bricks',
  'stone',
  'girder',
  'pipe',
  'plank',
  'logs',
  'timber',
  'silverColumn',
  'yellowBrick',
  'ice',
  'rubber',
  'ramp',
  'tower',
  'gate',
  'glass',
])
const xy = (x, y) => ({ x, y, z: 0 })

// Test the colliders directly. This also works on the first frame, before
// Rapier has put the shapes in its scene query index.
export function shields(nodes, center) {
  const shapes = []
  for (const n of nodes) {
    if (!solid.has(n.type) || !n.body.isEnabled()) continue
    const p = n.body.translation()
    if (Math.hypot(p.x - center.x, p.y - center.y) > blastRadius + n.contactRadius) continue
    for (let i = 0; i < n.body.numColliders(); i++) {
      const shape = n.body.collider(i)
      if (shape.isEnabled() && !shape.isSensor()) shapes.push(shape)
    }
  }
  return shapes
}

function exposed(center, p, cover) {
  const ray = new R.Ray(center, xy(p.x - center.x, p.y - center.y))
  return !cover.some((shape) => shape.intersectsRay(ray, 1))
}

// A load resting directly on a platform receives the shock through the
// platform. A load separated from the far side by air is in its shadow.
function separates(shape, body) {
  for (let i = 0; i < body.numColliders(); i++) {
    if (shape.contactCollider(body.collider(i), 0.012)) return false
  }
  return true
}

// Taper even very light, speed-limited objects over the final unit of travel.
function pressure(radius, area, limit) {
  return Math.min(1, blastRadius - radius) * Math.min(limit, (19 - 3 * radius) * area)
}

function push(n, center, shields) {
  const b = n.body,
    p = b.translation()
  const dx = p.x - center.x,
    dy = p.y - center.y,
    r = Math.hypot(dx, dy)
  if (r > blastRadius + n.contactRadius) return
  const cover = shields.filter((shape) => separates(shape, b))
  const [width, height] = size(n.type)
  const w = n.length ?? width,
    h = n.type === 'seesaw' ? 0.24 : height
  const limit = 24 * b.mass()
  if (spheres.includes(n.type)) {
    if (r === 0 || r >= blastRadius) return
    // Sample across the diameter so a ball peeking over a wall catches
    // part of the wave. Pressure on a sphere always acts through its centre.
    let visible = 0
    for (const fraction of [-1, 0, 1]) {
      const offset = (fraction * w) / (3 * r)
      if (exposed(center, xy(p.x - dy * offset, p.y + dx * offset), cover)) visible++
    }
    if (!visible) return
    const area = Math.PI * (w / 2) ** 2
    const impulse = ((visible / 3) * pressure(r, area, limit)) / r
    b.applyImpulse(xy(dx * impulse, dy * impulse), true)
    return
  }

  // Apply pressure along the long face of an oriented load. One exposed
  // end can tip a domino or turn a pinned seesaw even with its centre hidden.
  const q = b.rotation(),
    c = 1 - 2 * q.z ** 2,
    s = 2 * q.w * q.z
  const spanX = w > h ? w * c : -h * s,
    spanY = w > h ? w * s : h * c
  for (let i = -2; i <= 2; i++) {
    const point = xy(p.x + (spanX * i) / 5, p.y + (spanY * i) / 5)
    const x = point.x - center.x,
      y = point.y - center.y,
      d = Math.hypot(x, y)
    if (!d || d >= blastRadius || !exposed(center, point, cover)) continue
    const impulse = pressure(d, w * h, limit) / (5 * d)
    b.applyImpulseAtPoint(xy(x * impulse, y * impulse), point, true)
  }
}

// Use the nearest surface of a long pane, not its possibly distant centre.
function shatter(sim, n, center, cover) {
  const pane = n.body.collider(0)
  const hit = pane.projectPoint(center, true)?.point
  if (!hit) return
  const dx = hit.x - center.x,
    dy = hit.y - center.y,
    r = Math.hypot(dx, dy)
  if (
    r > 3 ||
    !exposed(
      center,
      hit,
      cover.filter((shape) => shape.handle !== pane.handle),
    )
  )
    return
  const p = n.body.translation()
  n.active = true
  n.pulse = n.activatedAt = sim.time
  n.hitX = facing(n) * ((hit.x - p.x) * n.c + (hit.y - p.y) * n.s)
  n.burst = (4 * (dy * n.c - dx * n.s)) / Math.max(0.01, r)
  pane.setEnabled(false)
  sim.sound('glass', 0.9, hit.x, 'glass')
}

export function blastWave(sim, center) {
  const cover = shields(sim.nodes, center)
  for (const n of sim.nodes) {
    if (n.spent || n.active || !n.body.isEnabled()) continue
    if (n.type === 'glass') shatter(sim, n, center, cover)
    // Only conventional fuses and impact charges react to a nearby blast.
    // The electronic receivers keep their programmed timing.
    if (n.type !== 'dynamite' && n.type !== 'bomb') continue
    const p = n.body.translation()
    if (Math.hypot(p.x - center.x, p.y - center.y) > 2.5 || !exposed(center, p, cover)) continue
    if (n.type === 'dynamite') n.cookOffAt ??= sim.time + 0.09
    else {
      n.active = true
      n.activatedAt = sim.time
      sim.sound('spark', 0.75, p.x, n.type)
    }
  }
  for (const item of sim.loose) {
    if (!item.spent && !item.inLauncher && item.body.isEnabled()) push(item, center, cover)
  }
}
