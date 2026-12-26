import R from '@dimforge/rapier3d-compat'
import { facing } from '../../orientation.js'

// Limit loops between parallel mirrors and the branching factor of splitters.
export const segmentLimit = 16
// One board width in 1/12 second. Every branch spends the same distance
// budget, so a reflection doesn't introduce another startup delay.
export const beamSpeed = 288
// Exaggerated dispersion keeps three distinct paths readable at the scale
// of the board. Both faces use Snell's law, including internal reflection.
const index = { red: 1.33, green: 1.5, blue: 1.65 }

function emitter(name, band) {
  return {
    part: [name, 2, 1, 0.95, 'Emits a continuous ' + band + ' beam from its brass nozzle.'],
    band,
    step: trace,
  }
}

function plate(name, band) {
  return {
    part: [
      name,
      2.5,
      0.5,
      0.6,
      'Only ' + band + ' light crosses the glass. The brass caps block every color.',
    ],
    filter: band,
  }
}

export const definitions = {
  laser: emitter('Red laser', 'red'),
  greenLaser: emitter('Green laser', 'green'),
  blueLaser: emitter('Blue laser', 'blue'),
  redFilter: plate('Red filter', 'red'),
  greenFilter: plate('Green filter', 'green'),
  blueFilter: plate('Blue filter', 'blue'),
  prism: {
    part: ['Prism', 2, 1.75, 0.6, 'Bends beams toward its base. Blue bends the most and red the least.'],
    createCollider(R) {
      const points = [-0.3, 0.3].flatMap((z) => [-1, -0.875, z, 1, -0.875, z, 0, 0.875, z])
      return R.ColliderDesc.convexHull(new Float32Array(points))
    },
  },
  mirror: {
    part: ['Mirror', 2.5, 0.5, 0.7, 'Tilt the mirror 45 degrees to turn a beam through a right angle.'],
  },
  beamSplitter: {
    part: [
      'Beam splitter',
      2.5,
      0.5,
      0.7,
      'Reflects one beam like a mirror and lets another go straight through.',
    ],
  },
  photocell: {
    part: [
      'Photocell',
      1.5,
      1.5,
      0.85,
      'Turns green under a laser beam and powers outlets within 2.6 units.',
    ],
    sphere: true,
  },
  lightCannon: {
    part: [
      'Light cannon',
      2.5,
      1.5,
      1,
      'A beam striking the cannon fires one tennis ball through the barrel.',
    ],
  },
}

function refract(u, v, normal, band, inside) {
  // Rapier supplies the normal pointing back along the incoming ray.
  const scale = Math.hypot(normal.x, normal.y)
  if (scale < 0.001) return null
  const nx = normal.x / scale,
    ny = normal.y / scale
  const cosine = -(nx * u + ny * v)
  const ratio = inside ? index[band] : 1 / index[band]
  const square = 1 - ratio * ratio * (1 - cosine * cosine)
  if (square < 0) return { u: u + 2 * cosine * nx, v: v + 2 * cosine * ny, inside: true }
  const bend = ratio * cosine - Math.sqrt(square)
  return { u: ratio * u + bend * nx, v: ratio * v + bend * ny, inside: !inside }
}

function activate(n, sim, cue) {
  if (n.active) return
  n.active = true
  n.activatedAt = sim.time
  if (cue) sim.sound(cue, 0.55, n.x, n.type)
}

// A single flash on entry, including when a moving obstruction clears.
// Ignore the return trip through a prism and steady contact on later ticks.
function glint(hit, sim) {
  if (!hit.active) activate(hit, sim, 'spark')
  else if (sim.time - hit.pulse > 0.06) sim.sound('spark', 0.48, hit.x, hit.type)
  hit.pulse = sim.time
}

function receive(hit, sim) {
  if (hit.active) return
  const pos = hit.body.translation()
  if (hit.type === 'photocell') {
    activate(hit, sim, 'bell')
    for (const device of hit.powerOutputs) activate(device, sim, 'zap')
  } else if (hit.type === 'lightCannon') {
    activate(hit, sim, 'boom')
    const u = facing(hit) * hit.c,
      v = facing(hit) * hit.s
    sim.spawn('tennis', pos.x + 1.6 * u, pos.y + 1.6 * v, 12 * u, 12 * v)
  }
}

function trace(n, sim, dt) {
  // The first world step populates Rapier's ray-query index.
  const range = (sim.time - dt) * beamSpeed
  if (range <= 0) return
  activate(n, sim, 'zap')
  const origin = n.body.translation()
  const band = definitions[n.type].band
  const rays = (n.rays ??= [])
  rays.length = 0
  const dx = facing(n) * n.c,
    dy = facing(n) * n.s
  const fronts = [{ x: origin.x + dx, y: origin.y + dy, u: dx, v: dy, travel: 0, source: n }]
  // A short ray grows outward until the front strikes a real collider.
  // Each branch inherits the distance already travelled by its parent.
  for (let i = 0; i < fronts.length && i < segmentLimit; i++) {
    const { x, y, u, v, travel, source, inside } = fronts[i]
    const end = Math.min(
      u === 0 ? Infinity : ((u > 0 ? 12 : -12) - x) / u,
      v === 0 ? Infinity : ((v > 0 ? 16 : 0) - y) / v,
    )
    if (end <= 0) continue
    // Just inside the glass, cast against its own back face. Outside,
    // exclude the part that the segment has just left.
    const advance = inside ? 0.001 : 0
    const ray = new R.Ray({ x: x + u * advance, y: y + v * advance, z: 0 }, { x: u, y: v, z: 0 })
    const cast = inside
      ? source.body.collider(0).castRayAndGetNormal(ray, end, false)
      : sim.world.castRayAndGetNormal(
          ray,
          end,
          true,
          R.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          undefined,
          source.body,
        )
    const handle = cast?.collider?.parent()?.handle
    const hit = cast && (inside ? source : sim.nodes.find((o) => o.body.handle === handle))
    let distance = cast ? cast.timeOfImpact + advance : end
    const filter = definitions[hit?.type]?.filter
    let crosses = false
    if (hit?.type === 'mirror' || hit?.type === 'beamSplitter' || filter === band) {
      // Aim at the silvered plane inside the housing. Grazing hits on
      // the end caps are absorbed rather than reflected.
      const center = hit.body.translation()
      const normalSpeed = hit.c * v - hit.s * u
      if (Math.abs(normalSpeed) > 0.001) {
        const t = ((center.y - y) * hit.c - (center.x - x) * hit.s) / normalSpeed
        const offset = (x + t * u - center.x) * hit.c + (y + t * v - center.y) * hit.s
        if (t > 0 && Math.abs(offset) <= 1.05) {
          distance = t
          crosses = true
        }
      }
    }
    const length = Math.min(distance, range - travel)
    if (length > 0) rays.push({ x, y, u, v, length, travel })
    if (!hit || range < travel + distance) continue
    const next = { x: x + u * distance, y: y + v * distance, travel: travel + distance, source: hit }
    if (hit.type === 'prism') {
      const direction = refract(u, v, cast.normal, band, inside)
      if (direction) fronts.push({ ...next, ...direction })
      glint(hit, sim)
      continue
    }
    if (!crosses) {
      receive(hit, sim)
      continue
    }
    glint(hit, sim)
    if (filter) {
      fronts.push({ ...next, u, v })
      continue
    }
    const tangent = u * hit.c + v * hit.s
    fronts.push({ ...next, u: 2 * tangent * hit.c - u, v: 2 * tangent * hit.s - v })
    if (hit.type === 'beamSplitter') fronts.push({ ...next, u, v })
  }
}
