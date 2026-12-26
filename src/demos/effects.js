import * as T from 'three'
import { dt } from '../physics.js'

// Keep all the sparks and chalk dots in one draw call. Their clock is the
// simulation clock so they freeze on pause and line up again after a seek.
const warm = [0xff3020, 0xffb008, 0xfffdad]
const cool = [0x1059ff, 0x00e7ff, 0xe2fffd]
const pink = [0xf40c7d, 0xff6ddb, 0xfffbef]
const colors = [warm, cool, pink]
export function stageEffects() {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({ toneMapped: false }),
    768,
  )
  mesh.frustumCulled = false
  mesh.count = 0
  const pose = new T.Matrix4()
  const tint = new T.Color()
  function dot(x, y, z, radius, color) {
    if (mesh.count === mesh.instanceMatrix.count) return
    pose.makeScale(radius, radius, radius).setPosition(x, y, z)
    mesh.setMatrixAt(mesh.count, pose)
    mesh.setColorAt(mesh.count++, tint.setHex(color))
  }

  function bloom(x, y, age) {
    const palette = colors[Math.round((Math.abs(x) - 4.12) / 3.04)]
    for (let i = 0; i < 36; i++) {
      const angle = i * 2.4 + x
      const speed = 2.7 + (i % 7) * 0.53
      for (let j = 0; j < 4; j++) {
        const t = age - j * 0.039
        if (t < 0) continue
        const d = speed * (1 - Math.exp(-2 * t))
        const r = (0.19 - 0.035 * j) * Math.min(1, (1.1 - age) * 3)
        dot(
          x + Math.cos(angle) * d,
          y + Math.sin(angle) * d - 3.8 * t * t,
          Math.sin(3 * angle) * 0.6,
          r,
          palette[j > 1 ? 0 : (i + j) % 4 === 0 ? 2 : 1],
        )
      }
    }
  }

  function draw(take) {
    mesh.count = 0
    if (take?.show.id === 'launch') {
      for (const n of take.sim.nodes) {
        const age = take.sim.time - n.pulse
        if (n.type === 'remoteBomb' && n.spent && n.y > 10 && age < 1.1) {
          const p = n.body.translation()
          bloom(p.x, p.y, age)
        }
      }
    }
    for (const { x, y, tick, stripe } of take?.chalk ?? []) {
      const f = 1 - ((take.tick - tick) * dt) / 0.46
      if (f > 0) dot(x, y, -0.1, 0.19 * f, stripe ? 0x92faff : 0xfff3a1)
    }
    if (mesh.count) {
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
  }
  return { mesh, draw }
}
