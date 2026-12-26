import { part as p } from './parts.js'

const length = (points) =>
  points.slice(1).reduce((total, b, i) => total + Math.hypot(b.x - points[i].x, b.y - points[i].y), 0)

function end(body, point, guide) {
  const dx = point.x - guide.x,
    dy = point.y - guide.y
  const distance = Math.hypot(dx, dy)
  if (distance < 1e-7) return { massInv: 0, speed: 0 }
  const x = dx / distance,
    y = dy / distance
  const v = body.linvel()
  return { body, x, y, massInv: body.isDynamic() ? body.invMass() : 0, speed: v.x * x + v.y * y }
}

// The two end bodies share one length constraint across all fixed guides.
// A taut cable transfers momentum. A slack cable never pushes its endpoints apart.
export class Rig {
  constructor(nodes, links = []) {
    this.ropes = []
    for (const link of links) {
      const bodies = link.map((index) => nodes[index]?.body)
      if (bodies.length < 2 || bodies.some((body) => !body)) continue
      const points = () => bodies.map((body) => body.translation())
      this.ropes.push({ points, rest: length(points()), first: bodies[0], last: bodies.at(-1) })
    }
  }

  step(dt) {
    for (const { points, rest, first, last } of this.ropes) {
      const path = points()
      const stretch = length(path) - rest
      const a = end(first, path[0], path[1])
      const b = end(last, path.at(-1), path.at(-2))
      const massInv = a.massInv + b.massInv
      if (!massInv) continue
      // Allow slack to be taken up over this step. Correct any drift gradually
      // so that a collision at one end does not kick the other weight violently.
      const correction = stretch > 0 ? Math.min(3, (0.25 * stretch) / dt) : stretch / dt
      const impulse = (a.speed + b.speed + correction) / massInv
      if (impulse <= 0) continue
      for (const tip of [a, b]) {
        if (tip.massInv) tip.body.applyImpulse({ x: -tip.x * impulse, y: -tip.y * impulse, z: 0 }, true)
      }
    }
  }

  lines() {
    return this.ropes.map(({ points, rest }) => {
      const path = points()
      const span = length(path)
      const droop = Math.sqrt(Math.max(0, rest * rest - span * span)) / (2 * Math.max(span, 1e-6))
      const line = [{ x: path[0].x, y: path[0].y, z: 0.65 }]
      for (let i = 1; i < path.length; ++i) {
        const a = path[i - 1],
          b = path[i]
        const sag = droop * Math.abs(b.x - a.x)
        for (let j = 1; j <= 8; ++j) {
          const t = j / 8
          line.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) - 4 * sag * t * (1 - t), z: 0.65 })
        }
      }
      return line
    })
  }
}

export const pulleyPuzzle = {
  title: 'Counterweight',
  goal: 'Let the bowling ball escape.',
  fixed: [
    p('weight', -2, 0, 0, 7.75),
    p('pulley', -2, 0, 0, 14),
    p('pulley', 8.5, 0, 0, 14),
    p('weight', 8.5, 0, 0, 7.5),
    p('bowling', -8.5, 0, 0, 9),
    { ...p('plank', -7.25, 0, -15, 8.25), length: 6.75 },
    { ...p('girder', -1.5, 0, 0, 7.06), length: 5 },
    { ...p('bricks', 0.25, 0, 30, 2.75), length: 10 },
    { ...p('girder', 8.5, 0, 0, 3), length: 4 },
    { ...p('plank', -2.75, 0, 90, 11), length: 4.5 },
    { ...p('plank', -1.25, 0, 90, 11), length: 4.5 },
  ],
  stock: { weight: 1 },
  solution: [p('weight', 8.5, 0, 0, 9)],
  links: [[0, 1, 2, 3]],
  hint: 'Stack the spare weight on the right. As it falls, the left weight rises.',
  win: 'exit',
  target: 'bowling',
}
