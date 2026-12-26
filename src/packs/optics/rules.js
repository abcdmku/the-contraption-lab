import R from '@dimforge/rapier3d-compat'

// Limit loops between parallel mirrors and the branching factor of splitters.
export const segmentLimit = 16
const speed = 15

export const definitions = {
  laser: {
    part: ['Ruby laser', 2, 1, 0.95, 'Emits a continuous red beam from its brass nozzle.'],
    step: trace,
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

function activate(n, sim, cue) {
  if (n.active) return
  n.active = true
  n.activatedAt = sim.time
  if (cue) sim.sound(cue, 0.55)
}

function receive(hit, sim) {
  if (hit.active) return
  const pos = hit.body.translation()
  if (hit.type === 'photocell') {
    activate(hit, sim, 'bell')
    for (const device of hit.powerOutputs) activate(device, sim, 'zap')
  } else if (hit.type === 'lightCannon') {
    activate(hit, sim, 'pop')
    sim.spawn('tennis', pos.x + 1.6 * hit.c, pos.y + 1.6 * hit.s, 12 * hit.c, 12 * hit.s)
  }
}

function trace(n, sim) {
  const range = (sim.time - 0.2) * speed
  if (range <= 0) return
  activate(n, sim, 'zap')
  const origin = n.body.translation()
  const rays = (n.rays ??= [])
  rays.length = 0
  const fronts = [{ x: origin.x + n.c, y: origin.y + n.s, u: n.c, v: n.s, travel: 0, source: n }]
  // A short ray grows outward until the front strikes a real collider.
  // Each branch inherits the distance already travelled by its parent.
  for (let i = 0; i < fronts.length && i < segmentLimit; i++) {
    const { x, y, u, v, travel, source } = fronts[i]
    const end = Math.min(
      u === 0 ? Infinity : ((u > 0 ? 12 : -12) - x) / u,
      v === 0 ? Infinity : ((v > 0 ? 16 : 0) - y) / v,
    )
    if (end <= 0) continue
    const ray = new R.Ray({ x, y, z: 0 }, { x: u, y: v, z: 0 })
    const cast = sim.world.castRay(
      ray,
      end,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      source.body,
    )
    const handle = cast?.collider.parent()?.handle
    const hit = cast && sim.nodes.find((o) => o.body.handle === handle)
    let distance = cast?.timeOfImpact ?? end
    let reflects = false
    if (hit?.type === 'mirror' || hit?.type === 'beamSplitter') {
      // Aim at the silvered plane inside the housing. Grazing hits on
      // the end caps are absorbed rather than reflected.
      const center = hit.body.translation()
      const normalSpeed = hit.c * v - hit.s * u
      if (Math.abs(normalSpeed) > 0.001) {
        const t = ((center.y - y) * hit.c - (center.x - x) * hit.s) / normalSpeed
        const offset = (x + t * u - center.x) * hit.c + (y + t * v - center.y) * hit.s
        if (t > 0 && Math.abs(offset) <= 1.16) {
          distance = t
          reflects = true
        }
      }
    }
    const length = Math.min(distance, range - travel)
    if (length > 0) rays.push({ x, y, u, v, length, travel })
    if (!hit || range < travel + distance) continue
    if (!reflects) {
      receive(hit, sim)
      continue
    }
    activate(hit, sim, 'spark')
    hit.pulse = sim.time
    const next = { x: x + u * distance, y: y + v * distance, travel: travel + distance, source: hit }
    const tangent = u * hit.c + v * hit.s
    fronts.push({ ...next, u: 2 * tangent * hit.c - u, v: 2 * tangent * hit.s - v })
    if (hit.type === 'beamSplitter') fronts.push({ ...next, u, v })
  }
}
