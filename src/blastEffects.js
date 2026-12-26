import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { facing } from './orientation.js'
import { blastRadius, shields } from './blastWave.js'

const explosives = new Set(['dynamite', 'bomb', 'remoteBomb'])
const timber = new Set(['logs', 'plank', 'crate', 'wall', 'timber'])
export const hasBurst = (type) => type === 'balloon' || explosives.has(type) || timber.has(type)
const { sin, cos, PI, exp, min } = Math
const tau = 2 * PI
const slices = 96
const slice = tau / slices
const flame = [0xfffdab, 0xffdf10, 0xff8c0a, 0xf44103, 0xad2314]
const smoke = [0x463653, 0x695974, 0x9388a0, 0xc9bec8]
const splinters = [0xffe484, 0xc4601e, 0x803412, 0xea992d]
const flecks = [0xffffff, 0x77faff, 0x2583fa]
const latex = [0xff2e39, 0xfff886, 0xff8585]
// Sample the same cover that blocks blast pressure. Raycast once per event,
// then clip individual sectors as the wave reaches the intervening surfaces.
function waveMask(nodes, point) {
  const cover = shields(nodes, point)
  const radius = new Float32Array(slices).fill(blastRadius)
  if (cover.length) {
    for (let i = 0; i < slices; i++) {
      const a = i * slice
      const ray = new R.Ray(point, { x: cos(a), y: sin(a), z: 0 })
      for (const surface of cover) {
        const d = surface.castRay(ray, blastRadius, true)
        if (d >= 0) radius[i] = min(radius[i], d)
      }
    }
  }
  return radius
}

// Light the low-poly faces in a few fixed bands, so smoke stays legible against
// both the blue workshop and a dark sky without adding a light per particle.
function billows() {
  const shape = new T.IcosahedronGeometry(1, 1)
  const normal = shape.getAttribute('normal')
  const colors = []
  for (let i = 0; i < normal.count; i++) {
    const sun = normal.getY(i) - 0.47 * normal.getX(i) + 0.4 * normal.getZ(i)
    const v = sun > 0.7 ? 1 : sun > 0 ? 0.76 : 0.41
    colors.push(v, v, v)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return shape
}

// The wave lies in the plane in which the simulation applies the impulse.
// Fade just the last edge of the ring, leaving the trajectory visible inside.
function shockMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 local;
      varying float fade;
      void main() {
        local = position.xy;
        fade = instanceColor.r;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 local;
      varying float fade;
      void main() {
        float d = length(local);
        float front = smoothstep(.96, .983, d);
        vec3 light = mix(vec3(1., .25, .015), vec3(1., .97, .52), front);
        gl_FragColor = vec4(light, fade * (.33 * smoothstep(.81, .98, d) + .64 * front));
        #include <colorspace_fragment>
      }
    `,
  })
}

// Everything is a function of the event timestamp and its world-space origin.
// Starting at a late frame, pausing, or replaying gives exactly the same burst.
export function blastEffects() {
  const mesh = new T.Group()
  const pose = new T.Matrix4(),
    scale = new T.Vector3(),
    tint = new T.Color()
  function batch(name, geometry, material, count) {
    const pool = new T.InstancedMesh(geometry, material, count)
    pool.name = name
    pool.frustumCulled = false
    pool.setColorAt(0, tint)
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pool.instanceColor.setUsage(T.DynamicDrawUsage)
    pool.count = 0
    mesh.add(pool)
    return pool
  }
  const clouds = batch(
    'billows',
    billows(),
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    512,
  )
  const sparks = batch(
    'sparks',
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ toneMapped: false }),
    1536,
  )
  const fronts = batch(
    'shockwaves',
    new T.RingGeometry(0.8, 1, 3, 1, -slice / 2, slice),
    shockMaterial(),
    slices * 32,
  )
  const masks = new WeakMap()

  function stamp(pool, x, y, z, w, h, d, angle, color) {
    if (pool.count >= pool.instanceMatrix.count || w <= 0 || h <= 0) return
    pose
      .makeRotationZ(angle)
      .scale(scale.set(w, h, d))
      .setPosition(x, y, z)
    pool.setMatrixAt(pool.count, pose)
    pool.setColorAt(pool.count++, tint.setHex(color))
  }
  function puff(x, y, z, r, color, twist) {
    stamp(clouds, x, y, z, r, r * 0.91, r, twist, color)
  }
  function flare(x, y, z, width, height, angle, color) {
    stamp(sparks, x, y, z, width, height, height, angle, color)
  }
  function detonate(n, nodes, t, seed) {
    const point = n.body.translation()
    const { x, y } = point
    if (!masks.has(n)) masks.set(n, waveMask(nodes, point))
    const radius = masks.get(n)
    const growth = 1 - exp(-16 * (t + 0.038))
    if (t < 0.34) {
      const life = t / 0.34
      const r = blastRadius * (1 - (1 - life) ** 2.1)
      if (r > 0) {
        tint.setRGB(min(1, 3 * (1 - life)), 0, 0)
        scale.set(r, r, 1)
        for (let i = 0; i < slices && fronts.count < fronts.instanceMatrix.count; i++) {
          if (r > radius[i]) continue
          pose
            .makeRotationZ(i * slice)
            .scale(scale)
            .setPosition(x, y, 0)
          fronts.setMatrixAt(fronts.count, pose)
          fronts.setColorAt(fronts.count++, tint)
        }
      }
    }

    // A crown of tapered spikes gives the first few frames a drawn starburst.
    if (t < 0.27) {
      const size = growth * (1 - (t / 0.27) ** 2)
      for (let i = 0; i < 15; i++) {
        const angle = seed + (i * tau) / 15
        const r = size * (1.25 + ((i * 7) % 5) * 0.14)
        flare(x + r * cos(angle), y + r * sin(angle), -0.11, r, size * 0.21, angle, flame[1 + (i % 3)])
      }
    }
    // Overlapping hot lobes cool into rising soot. Turn and offset each lobe
    // in depth so the burst has volume when the player orbits the board.
    for (let i = 0; i < 11; i++) {
      const a = seed + (i * tau) / 11
      const u = t / (0.84 + ((i * 5) % 7) * 0.063)
      if (u >= 1) continue
      const r = growth * (0.69 + 0.17 * sin(a * 3) + t * 0.64)
      const radius = (0.71 + 0.11 * sin(a * 7)) * growth * min(1, (1 - u) * 1.5)
      const dx = cos(a) * r + u * 0.26 * sin(a * 2 + 7 * t)
      const dy = sin(a) * r + t * t * 2.25
      const z = 0.49 * cos(a * 4) - 0.19
      const color = u < 0.32 ? flame[2 + Math.floor(9 * u)] : smoke[Math.floor((u - 0.32) * 5.8)]
      puff(x + dx, y + dy, z, radius, color, a + 4 * u)
      if (u < 0.36) puff(x + dx * 0.83, y + dy * 0.83, z + 0.3, radius * 0.84, flame[Math.floor(10 * u)], a)
    }
    if (t < 0.44) {
      const r = growth * min(1, (0.44 - t) * 4)
      puff(x, y + t, 0.32, 1.12 * r, flame[Math.floor(t * 11)], seed)
      puff(x, y + t, 0.87, 0.78 * r, t < 0.17 ? 0xfffff4 : flame[Math.floor(t * 8)], -seed)
    }

    // Air resistance shortens the trails, gravity curves them downwards.
    for (let i = 0; i < 28; i++) {
      const u = t / (0.48 + (i % 7) * 0.091)
      if (u >= 1) continue
      const a = seed + i * 2.4
      const initial = 5.8 + ((i * 3) % 11) * 0.73
      const speed = initial * exp(-2.8 * t)
      const d = (initial - speed) / 2.8
      if (d > radius[((Math.round(a / slice) % slices) + slices) % slices]) continue
      const dx = cos(a),
        dy = sin(a)
      const angle = Math.atan2(dy * speed - 9.81 * t, dx * speed)
      const r = min(1, (1 - u) * 3)
      const xx = x + d * dx,
        yy = y + d * dy - 4.905 * t * t
      const z = d * sin(a * 5) * 0.33
      flare(xx, yy, z, r * (0.08 + speed * 0.028), r * 0.07, angle, flame[Math.floor(4 * u)])
      if (u < 0.58) flare(xx, yy, z + 0.05, 0.09, 0.04, angle, 0xffffcf)
    }
  }

  function exhaust(n, t) {
    const { x, y } = n.body.translation()
    // Trace back along the rocket's quadratic flight path. Old smoke stays
    // where it was emitted instead of accelerating with the rocket.
    for (let i = 0; i < 20; i++) {
      const lag = (((t * 40) % 1) + i) / 40
      if (lag > t) break
      const along = 0.87 + 9 * lag * (2 * t - lag) + 2 * lag
      const seed = Math.round((t - lag) * 40)
      const across = sin(2.4 * seed) * (0.05 + 0.75 * lag)
      const r = min(1, (0.5 - lag) * 6) * (0.09 + 0.36 * lag)
      puff(
        x + n.s * along + n.c * across,
        y - n.c * along + n.s * across + lag * lag,
        -0.15 + 0.19 * cos(seed),
        r,
        lag < 0.09 ? 0xffb235 : seed % 2 ? 0xfff5c9 : 0xccbed3,
        seed,
      )
    }
  }

  function fragments(n, t, seed) {
    const glass = n.type === 'glass',
      balloon = n.type === 'balloon'
    const m = facing(n)
    const { x, y } = n.body.translation()
    const dx = m * (n.hitX ?? 0)
    const originX = x + n.c * dx,
      originY = y + n.s * dx
    const colors = glass ? flecks : balloon ? latex : splinters
    if ((glass || balloon) && t < 0.16) {
      const size = (1 - t / 0.16) * 0.88
      for (let i = 0; i < 4; i++) {
        flare(originX, originY, 0.68, size * (i % 2 ? 0.63 : 1), size * 0.11, (i * PI) / 4, 0xffffff)
      }
    }
    // Large glass shards come from the pane model. These are fine splinters
    // ejected from the actual fracture, in the direction of the impact.
    for (let i = 0; i < 17; i++) {
      const u = t / (0.36 + (i % 6) * 0.068)
      if (u >= 1) continue
      const a = seed + 2.4 * i
      const r = min(1, (1 - u) * 3)
      const spread = (2.7 + (i % 5) * 0.54) * t
      const along = cos(a) * spread * m
      const up = sin(a) * spread + (n.burst ?? 0.9) * t
      const angle = a + t * (i % 2 ? 1 : -1) * (6 + i)
      flare(
        originX + n.c * along - n.s * up,
        originY + n.s * along + n.c * up - 4.905 * t * t,
        sin(a * 7) * t * 1.2,
        r * (glass ? 0.11 : 0.19),
        r * 0.051,
        angle,
        colors[i % colors.length],
      )
    }
  }
  function draw(sim) {
    for (const pool of mesh.children) pool.count = 0
    if (!sim) return
    for (const n of sim.nodes) {
      if (n.type === 'rocket' && n.active) {
        const t = sim.time - n.activatedAt
        if (t >= 0 && t < 2.6) exhaust(n, t)
        continue
      }
      const t = sim.time - n.pulse
      if (t < 0 || t >= 1.23) continue
      const seed = n.x * 3.417 + n.y * 2.317
      if (n.spent && explosives.has(n.type)) detonate(n, sim.nodes, t, seed)
      else if (t < 0.71 && ((n.spent && hasBurst(n.type)) || (n.type === 'glass' && n.active))) {
        fragments(n, t, seed)
      } else if (n.type === 'cannon' && n.active && t < 0.24) {
        const p = n.body.translation(),
          f = facing(n)
        for (let i = 0; i < 12; i++) {
          const a = n.a + (i - 5.5) * 0.095
          const dist = (4 + ((i * 5) % 7)) * t
          flare(
            p.x + f * (1.09 * n.c + dist * cos(a)) - 0.34 * n.s,
            p.y + f * (1.09 * n.s + dist * sin(a)) + 0.34 * n.c - 4.905 * t * t,
            0.13 * cos(i),
            0.25 - t,
            (0.24 - t) * 0.28,
            a,
            flame[i % 3],
          )
        }
      }
    }
    for (const pool of mesh.children) {
      if (!pool.count) continue
      for (const attribute of [pool.instanceMatrix, pool.instanceColor]) {
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, pool.count * attribute.itemSize)
        attribute.needsUpdate = true
      }
    }
  }
  return { mesh, draw }
}
