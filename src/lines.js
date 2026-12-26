import * as T from 'three'
import { V } from './shapes.js'
import { standard } from './materials.js'
import { size, rad } from './parts.js'
import { canLink, gearsMesh, outputKind } from './connections.js'
import { seesawAnchor } from './rope.js'

const axis = V(0, 1, 0)
const cylinder = new T.CylinderGeometry(1, 1, 1, 9)
const leadMaterial = standard(0xffffff, 0.29, 0.48)
const signalMaterial = new T.MeshBasicMaterial({ toneMapped: false })
const wire = new T.Color(0x172337)
const rubber = new T.Color(0x191526)
const ferrule = new T.Color(0xe48c24)
const rope = new T.Color(0xf39d20)
const live = new T.Color(0x75fcff)
const stripe = new T.Color(0xffdd51)
const aim = new T.Color(0xfff1a3)
const removeLead = new T.Color(0xff4330)
const aligned = new T.Color(0x9cff68)

// Segments share one draw call per layer. Grow the batch only when adding
// more leads, never recreate geometry or materials while a machine runs.
class Segments {
  constructor(scene, material) {
    this.scene = scene
    this.material = material
    this.pose = new T.Object3D()
    this.delta = V()
    this.count = 0
  }

  grow() {
    const old = this.mesh
    const mesh = new T.InstancedMesh(cylinder, this.material, old ? old.instanceMatrix.count * 2 : 64)
    mesh.frustumCulled = false
    mesh.setColorAt(0, wire)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array)
      mesh.instanceColor.array.set(old.instanceColor.array)
      this.scene.remove(old)
      old.dispose()
    }
    this.scene.add(mesh)
    this.mesh = mesh
  }

  rod(a, b, radius, color) {
    const length = this.delta.subVectors(b, a).length()
    if (length < 0.0001) return
    if (!this.mesh || this.count === this.mesh.instanceMatrix.count) this.grow()
    this.pose.position.lerpVectors(a, b, 0.5)
    this.pose.quaternion.setFromUnitVectors(axis, this.delta.normalize())
    this.pose.scale.set(radius, length + 0.012, radius)
    this.pose.updateMatrix()
    this.mesh.setMatrixAt(this.count, this.pose.matrix)
    this.mesh.setColorAt(this.count++, color)
  }

  finish() {
    if (!this.mesh) return
    const mesh = this.mesh
    mesh.count = this.count
    if (this.count) {
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, this.count * attr.itemSize)
        attr.needsUpdate = true
      }
    }
    this.count = 0
  }
}

function local(p, x, y, z) {
  const h = size(p.type)[1],
    a = rad(p.angle ?? 0)
  const c = Math.cos(a),
    s = Math.sin(a)
  return V(p.x + c * x - s * (y - h / 2), p.y + h / 2 + s * x + c * (y - h / 2), z)
}

// X is measured from the centreline, Y from the bottom of each model.
// The sign on symmetric devices picks the post closest to the other end.
function terminal(p, peer, sockets) {
  const [w, h, d] = size(p.type)
  const dy = peer.y + size(peer.type)[1] / 2 - p.y - h / 2,
    dx = peer.x - p.x
  const a = rad(p.angle ?? 0)
  const side = dx * Math.cos(a) + dy * Math.sin(a) < 0 ? -1 : 1
  const above = dy * Math.cos(a) - dx * Math.sin(a) > 0
  switch (p.type) {
    case 'outlet': {
      const preferred = above ? 1 : -1
      const side = sockets.get(p) === preferred ? -preferred : preferred
      sockets.set(p, side)
      return local(p, 0, 0.675 + side * 0.299, 0.214)
    }
    case 'lamp':
      return local(p, 0.292 * side, 0.093, 0.38)
    case 'fan':
      return local(p, 0.278 * side, 0.209, 0.62)
    case 'motor':
      return local(p, side > 0 ? 0.393 : 0.173, 1.53, -0.05)
    case 'switch':
      return local(p, -0.298, 0.131, 0.42)
    case 'mixer':
      return local(p, 0.52, 0.243, 0.368)
    case 'jack':
      return local(p, 0.78 * side, 0.098, 0.65)
    case 'bomb':
      return local(p, 0.205, 0.924, 0.12)
    case 'battery':
      return local(p, 0.42, 1.57, 0.134)
    case 'solar':
      return local(p, 0.58 * side, 0.146, 0.375)
    case 'relay':
      return local(p, 0.699 * side, 0.69, 0.09)
    case 'striker':
      return local(p, -0.763, 0.113, 0.443)
    case 'dynamo':
      return local(p, 0.78 * side, 0.069, 0.559)
    case 'pinwheel':
      return local(p, 0.37 * side, 0.11, 0.29)
    case 'mouseWheel':
      return local(p, 0.72 * side, 0.105, 0.49)
    case 'weighbridge':
      return local(p, 0.889 * side, 0.289, 0.55)
    case 'waterWheel':
      return local(p, 0, 1.2, 0.365)
    case 'waterPump':
      return local(p, 0.71 * side, 0.115, 0.49)
    case 'kettle':
      return local(p, -0.134, 0.088, 0.51)
    case 'depot':
      return local(p, 1.249 * side, 1.78, 0.728)
    case 'photocell':
      return local(p, 0.61 * side, 0.75, 0.32)
    default:
      return local(p, side * 0.39 * w, 0.25 * h, 0.5 * d)
  }
}

function axle(p, peer) {
  switch (p.type) {
    case 'motor':
      return [local(p, -0.49, 0.88, 0.427), 0.404]
    case 'gear':
      return [local(p, 0, 0.76, 0.143), 0.221]
    case 'pulley':
      return [local(p, 0, 0.45, 0), 0.36]
    case 'switch':
      return [local(p, 0, 0.426, 0.245), 0.103]
    case 'jack':
      return [local(p, 0, 0.252, 0.622), 0.142]
    case 'belt': {
      const x = ((p.length || 3.4) * 1.48) / 3.4
      const a = local(p, -x, 0.24, 0.866),
        b = local(p, x, 0.24, 0.866)
      const q = local(peer, 0, size(peer.type)[1] / 2, 0)
      return [a.distanceToSquared(q) < b.distanceToSquared(q) ? a : b, 0.164]
    }
    default:
      return [local(p, 0, size(p.type)[1] / 2, size(p.type)[2] / 2), 0.16]
  }
}

function leadPath(p, q, layer, sockets) {
  const a = terminal(p, q, sockets),
    b = terminal(q, p, sockets)
  // The metal collars hold the cable off the adjacent faceplate.
  for (const end of [a, b]) {
    const tip = end.clone()
    tip.z += 0.105
    layer.rod(end, tip, 0.111, ferrule)
    end.copy(tip)
    tip.z += 0.058
    layer.rod(end, tip, 0.083, rubber)
    end.copy(tip)
  }
  const out = a.clone(),
    back = b.clone()
  out.z += 0.24
  back.z += 0.24
  const length = a.distanceTo(b)
  const sag = Math.min(0.95, length * 0.22)
  out.y -= sag
  back.y -= sag
  // Give vertical leads a small side bow too.
  const bow = 0.57 * sag * Math.max(0, 1 - Math.abs(a.x - b.x))
  out.x -= bow
  back.x -= bow
  return new T.CubicBezierCurve3(a, out, back, b).getPoints(16)
}

function beltPath(p, q) {
  const [a, r] = axle(p, q),
    [b, s] = axle(q, p)
  const dx = b.x - a.x,
    dy = b.y - a.y,
    d = Math.hypot(dx, dy)
  if (d <= Math.abs(r - s) + 0.002) return []
  // Common outer tangents place both straight runs against unequal wheels.
  const heading = Math.atan2(dy, dx)
  const theta = Math.acos((r - s) / d)
  const points = []
  function arc(center, radius, start, end) {
    const steps = Math.ceil((end - start) * 5)
    for (let i = 0; i <= steps; i++) {
      const angle = heading + start + ((end - start) * i) / steps
      points.push(V(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle), center.z))
    }
  }
  arc(a, r, theta, 2 * Math.PI - theta)
  arc(b, s, -theta, theta)
  points.push(points[0])
  return points
}

function tiePoint(item, node, peer) {
  if (item.type === 'seesaw') return V().copy(seesawAnchor(item, peer, node?.body))
  const pos = node ? V().copy(node.body.translation()) : local(item, 0, size(item.type)[1] / 2, 0)
  if (item.type === 'weight') {
    const q = node?.body.rotation()
    const angle = q ? 2 * Math.atan2(q.z, q.w) : rad(item.angle ?? 0)
    pos.x -= Math.sin(angle) * 0.43
    pos.y += Math.cos(angle) * 0.43
    pos.z = 0.019
  } else if (item.type !== 'pulley') pos.z = size(item.type)[2] / 2
  return pos
}

// A guide takes the rope on its outside edge. The sign of its bend picks the
// winding direction. Opposite signs on adjacent guides give a crossed span.
function guideRadius(points, i) {
  if (i === 0 || i === points.length - 1) return 0
  const a = points[i - 1],
    b = points[i],
    c = points[i + 1]
  return ((b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 0 ? -1 : 1) * 0.372
}

function rim(center, r, angle) {
  return V(center.x + r * Math.cos(angle), center.y + r * Math.sin(angle), center.z)
}

// Match the acceleration and gear reversals in electricMotion.
function beltTravel(source, age) {
  return (source.driveSign ?? 1) * 2.9 * (age - (1 - Math.exp(-10 * age)) / 10)
}

// Small broken rays show where the torch spreads or the lens focuses.
// They use the run-time pulse layer, so starting the machine hides them.
function aimGuides(layer, items, edges) {
  function dash(a, b, color) {
    const count = Math.max(1, Math.round(a.distanceTo(b) / 0.25))
    const u = V(),
      v = V()
    for (let i = 0; i < count; i++) {
      u.lerpVectors(a, b, (i + 0.16) / count)
      v.lerpVectors(a, b, (i + 0.65) / count)
      layer.rod(u, v, 0.018, color)
    }
  }
  const linked = new Set()
  for (const { from, to, kind } of edges) {
    if (kind !== 'light') continue
    const p = items[from],
      q = items[to]
    if (!p || !q) continue
    linked.add(from)
    if (q.type === 'magnifier' && p.type === 'lamp') dash(local(p, 0, 1.12, 0), local(q, 0, 1, 0), aim)
  }
  for (let i = 0; i < items.length; i++) {
    const p = items[i]
    if (p.type !== 'flashlight' && p.type !== 'magnifier') continue
    const color = linked.has(i) ? aligned : aim
    for (const sign of [-1, 1]) {
      if (p.type === 'flashlight') {
        dash(local(p, 0.75, 0.365 + sign * 0.23, 0), local(p, 3.25, 0.365 + sign * 0.64, 0), color)
      } else {
        dash(local(p, 0, 1 + sign * 0.31, 0), local(p, 1.075, 1, 0), color)
        layer.rod(
          local(p, 0.99, 1 - sign * 0.085, 0.16),
          local(p, 1.16, 1 + sign * 0.085, 0.16),
          0.023,
          color,
        )
      }
    }
  }
}

export class Lines {
  constructor(scene) {
    this.fixed = new Segments(scene, leadMaterial)
    this.rope = new Segments(scene, leadMaterial)
    this.marks = new Segments(scene, signalMaterial)
    this.guide = new Segments(scene, signalMaterial)
    this.paths = []
    this.links = []
    this.cursor = V()
    this.tail = V()
    this.a = V()
    this.b = V()
  }

  arrange(items, edges = [], links = []) {
    this.items = items
    this.edges = edges
    this.links = links
    this.paths = []
    this.preview([])
    aimGuides(this.marks, items, edges)
    this.marks.finish()
    const seen = new Set()
    const sockets = new Map()
    for (const { from, to, kind, manual } of edges) {
      if (kind !== 'belt' && kind !== 'wire') continue
      const p = items[from],
        q = items[to]
      if (!p || !q || from === to) continue
      const key = kind + Math.min(from, to) + ',' + Math.max(from, to)
      if (seen.has(key)) continue
      if (gearsMesh(p, q, manual)) continue
      seen.add(key)
      const belt = kind === 'belt'
      const points = belt ? beltPath(p, q) : leadPath(p, q, this.fixed, sockets)
      let total = 0
      const spans = []
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i],
          len = a.distanceTo(b)
        if (len < 0.0001) continue
        this.fixed.rod(a, b, belt ? 0.031 : 0.044, belt ? rubber : wire)
        spans.push({ a, b, len, start: total })
        total += len
      }
      const reversible = outputKind(q.type, p.type) === kind
      if (total > 0.01) this.paths.push({ from, to, belt, spans, total, reversible })
    }
    this.fixed.finish()
    this.drawRopes()
  }

  drawRopes(sim) {
    const lines = sim?.rig.lines()
    let active = 0
    for (const link of this.links) {
      if (link.length < 2 || link.some((j) => !this.items[j])) continue
      if (sim && link.some((j) => sim.nodes[j].spent)) continue
      const anchors = link.map((j, i) =>
        tiePoint(this.items[j], sim?.nodes[j], this.items[link[i ? i - 1 : 1]]),
      )
      const samples = lines?.[active++]
      const steps = samples ? (samples.length - 1) / (anchors.length - 1) : 1
      let angle = 0
      for (let j = 1; j < anchors.length; j++) {
        const p = anchors[j - 1],
          q = anchors[j]
        const r = guideRadius(anchors, j - 1),
          s = guideRadius(anchors, j)
        const dx = q.x - p.x,
          dy = q.y - p.y,
          d = Math.hypot(dx, dy)
        const startAngle = angle
        angle = Math.atan2(dy, dx) + Math.acos(T.MathUtils.clamp((r - s) / Math.max(d, 0.001), -1, 1))
        const a = rim(p, r, angle),
          b = rim(q, s, angle)
        if (r) {
          // A tight U-turn wraps farther than a semicircle. Taking only the
          // shortest arc would put the cord underneath the wheel.
          const direction = -Math.sign(r)
          const turn =
            direction * T.MathUtils.euclideanModulo(direction * (angle - startAngle), 2 * Math.PI)
          const arcs = Math.ceil(Math.abs(turn) * 5)
          let prev = rim(p, r, startAngle)
          for (let k = 1; k <= arcs; k++) {
            const edge = rim(p, r, startAngle + (turn * k) / arcs)
            this.rope.rod(prev, edge, 0.043, rope)
            prev = edge
          }
        }
        this.a.copy(a)
        for (let k = 1; k <= steps; k++) {
          const end = this.b.lerpVectors(a, b, k / steps)
          if (samples) {
            const start = (j - 1) * steps
            end.y +=
              samples[start + k].y - T.MathUtils.lerp(samples[start].y, samples[start + steps].y, k / steps)
          }
          this.rope.rod(this.a, end, 0.043, rope)
          this.a.copy(end)
        }
      }
    }
    this.rope.finish()
  }

  animate(sim) {
    // Once a load blows, retire the whole lead including its plug.
    if (this.paths.some(({ from, to }) => sim.nodes[from].spent || sim.nodes[to].spent)) {
      this.arrange(
        this.items,
        this.edges.filter(({ from, to }) => !sim.nodes[from].spent && !sim.nodes[to].spent),
        this.links,
      )
    }
    if (this.links.length) this.drawRopes(sim)
    for (const { from, to, belt, total, spans, reversible } of this.paths) {
      const origin = sim.nodes[from],
        target = sim.nodes[to]
      if (!origin || !target || origin.spent || target.spent) continue
      const reverse =
        reversible && target.active && (!origin.active || target.activatedAt < origin.activatedAt)
      const source = reverse ? target : origin
      if (!source.active) continue
      const age = Math.max(0, sim.time - (source.activatedAt ?? 0))
      const spacing = total / Math.max(1, Math.round(total / (belt ? 1.1 : 1.65)))
      const travel = belt ? beltTravel(source, age) : age * (reverse ? -4.1 : 4.1)
      const width = Math.min(0.11, spacing * 0.35)
      let pos = T.MathUtils.euclideanModulo(travel, spacing)
      if (pos + width > spacing) pos -= spacing
      for (const { a, b, len, start } of spans) {
        while (pos < start + len) {
          // Wrap a stripe across several short segments on a wheel rim.
          this.cursor.lerpVectors(a, b, Math.max(0, (pos - start) / len))
          this.tail.lerpVectors(a, b, Math.min(1, (pos + width - start) / len))
          this.marks.rod(this.cursor, this.tail, belt ? 0.041 : 0.061, belt ? stripe : live)
          if (pos + width > start + len) break
          pos += spacing
        }
      }
    }
    this.marks.finish()
  }

  preview(path, source = null) {
    if (source != null) {
      const from = this.items[source]
      const linked = new Set()
      for (const edge of this.edges) {
        if (edge.from === source) linked.add(edge.to)
        if (edge.to === source) linked.add(edge.from)
      }
      for (const [i, p] of this.items.entries()) {
        if (i === source || !canLink(from.type, p.type)) continue
        const [, h, d] = size(p.type)
        const at = V(p.x, p.y + h / 2, d / 2 + 0.24)
        const marker = linked.has(i) ? removeLead : aligned
        this.guide.rod(at, at.clone().add(V(0, 0, 0.03)), 0.223, rubber)
        at.z += 0.04
        this.guide.rod(at, at.clone().add(V(0, 0, 0.03)), 0.167, marker)
        at.z += 0.04
        this.guide.rod(at, at.clone().add(V(0, 0, 0.03)), 0.076, rubber)
      }
    }
    let last
    for (const point of path) {
      const next = Array.isArray(point) ? V(...point) : V(point.x, point.y, point.z ?? 1)
      if (last) this.guide.rod(last, next, 0.046, stripe)
      this.guide.rod(next, V(next.x, next.y, next.z + 0.086), 0.115, live)
      last = next
    }
    this.guide.finish()
  }
}
