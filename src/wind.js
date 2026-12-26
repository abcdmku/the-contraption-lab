import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { jets, jetObstacle, inJet } from './airflow.js'
import { facing } from './orientation.js'

const white = new T.Color(0xffffff)
const ice = new T.Color(0x85faff)
const blue = new T.Color(0x1792ff)
const dust = new T.Color(0xffef73)

// One low-poly batch for all jets. Sample positions from the simulation
// clock, so a rewind, pause, or change in display rate never ages the wind.
export function windEffects() {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ toneMapped: false }),
    4096,
  )
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0, white)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  const pose = new T.Matrix4()
  const ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 })
  const point = { x: 0, y: 0 }

  function stroke(x, y, z, dx, dy, size, color) {
    const length = Math.hypot(dx, dy)
    if (length < 0.015 || mesh.count >= mesh.instanceMatrix.count) return
    // The long edge follows the streamline and the other two remain square.
    const k = size / length
    pose.set(dx, -dy * k, 0, x + dx / 2, dy, dx * k, 0, y + dy / 2, 0, 0, size, z, 0, 0, 0, 1)
    mesh.setMatrixAt(mesh.count, pose)
    mesh.setColorAt(mesh.count++, color)
  }

  function emit(sim, n, jet) {
    const { offset, range, spread, width, intake = 0, duration } = jet
    const age = sim.time - (duration ? n.pulse : (n.activatedAt ?? 0))
    if (duration ? age >= duration : (n.wired || intake) && !n.active) return
    const { c, s } = n
    const face = facing(n)
    const center = n.body.translation()
    const origin = ray.origin
    origin.x = center.x + face * c * intake - s * offset
    origin.y = center.y + face * s * intake + c * offset
    const nozzle = n.type === 'fan' ? 0.59 : jet.start + 0.05
    const power = n.stroke ?? n.strength ?? 1
    const speed = 8.5 * Math.sqrt(power)
    const sign = intake ? -1 : 1

    for (let i = -3; i <= 3; i++) {
      // Short outer lanes mark the edges near the blades. The long inner
      // lanes show the full reach, terminating against walls or moving loads.
      const lane = i * (Math.abs(i) === 3 ? 0.6 : 0.43)
      const flutter = i && !duration ? 0.046 * Math.sin(4.6 * age + i) : 0
      const slope = (lane + flutter) * (spread + width / range)
      const dir = ray.dir
      dir.x = face * c - s * slope
      dir.y = face * s + c * slope
      let end = intake ? range / Math.hypot(1, slope) : range
      if (Math.abs(slope) > spread) end = Math.min(end, width / (Math.abs(slope) - spread))
      const hit = jetObstacle(sim, n, ray, end)
      const reach = (hit?.timeOfImpact ?? end) - nozzle - 0.055
      if (reach < 0.18) continue

      // A single puff occupies the open gap for one stroke. Steady jets
      // keep a fixed cadence, even when a moving ball clips the streaks.
      const span = duration ? reach : end - nozzle
      const length = Math.min(span * 0.45, (0.83 + 0.13 * (i % 3)) * Math.sqrt(power))
      const phase = ((i + 3) * 0.618 + Math.abs(n.x) * 0.13 + Math.abs(n.y) * 0.31) % 1
      const stride = span + length * 1.55
      const count = !duration && stride > 4 ? 2 : 1
      for (let j = 0; j < count; j++) {
        const u = duration
          ? age / duration + 0.053 * Math.abs(i)
          : (1 + phase + j / count + (age * speed * (1 - Math.abs(i) * 0.08)) / stride) % 1
        const head = stride * u
        const z = -0.15 + 0.26 * Math.sin(1.67 * i + 4 * u)
        const thick = duration ? 0.16 : 0.11
        function dash(from, to, scale, color) {
          const lo = Math.max(intake ? end - nozzle - reach : 0, head - length * from)
          const hi = Math.min(intake ? end - nozzle : reach, head - length * to)
          if (hi <= lo) return
          const d = intake ? end - lo : nozzle + lo
          const span = sign * (hi - lo)
          stroke(
            origin.x + d * dir.x,
            origin.y + d * dir.y,
            z,
            span * dir.x,
            span * dir.y,
            scale * thick,
            color,
          )
        }
        // Bright, blunt heads and separated pixel tails read in either
        // direction. The vacuum draws ochre specks back into its intake.
        dash(0.49, 0, 1, white)
        dash(0.8, 0.49, 0.75, ice)
        dash(1, 0.8, 0.45, blue)
        dash(1.44, 1.28, 0.79, intake ? dust : ice)

        // Curl the tips of alternating fan streamers as they leave the cage.
        // Test the curl against its own sightlines, not just the straight jet.
        if (n.type !== 'fan' || Math.abs(i) !== 1 || j !== 0) continue
        const radius = 0.22 * Math.min(1, head - 1, reach - head)
        if (radius < 0.055) continue
        const baseX = origin.x + (nozzle + head) * dir.x
        const baseY = origin.y + (nozzle + head) * dir.y
        let x = baseX,
          y = baseY
        for (let k = 1; k <= 9; k++) {
          const a = k * 0.62
          const r = radius * (1 - 0.052 * k)
          const dx = face * r * Math.sin(a)
          const dy = i * (radius - r * Math.cos(a))
          point.x = baseX + dx * c - dy * s
          point.y = baseY + dx * s + dy * c
          if (!inJet(sim, n, null, point)) break
          stroke(x, y, z, point.x - x, point.y - y, 0.12 - k * 0.006, k < 5 ? white : ice)
          x = point.x
          y = point.y
        }
      }
    }
  }

  function draw(sim) {
    mesh.count = 0
    if (!sim?.stepped) return
    for (const n of sim.nodes) {
      const jet = jets[n.type]
      if (jet && !n.spent && n.body.isEnabled()) emit(sim, n, jet)
    }
    if (!mesh.count) return
    for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, mesh.count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  return { mesh, draw }
}
