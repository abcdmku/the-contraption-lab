// Geometry is in the same front elevation as the art. At each station the
// unit normal points across the throat, or away from the centre of a bend.
const radius = 0.875
function arc(x, y, r, start, sweep, steps) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((start + (sweep * i) / steps) * Math.PI) / 180
    const nx = Math.cos(a),
      ny = Math.sin(a)
    return [x + r * nx, y + r * ny, nx, ny, radius]
  })
}

export const profiles = {
  tube: [
    [-1.75, 1, 0, 1, radius],
    [1.75, 1, 0, 1, radius],
  ],
  elbow: arc(1.75, 3.5, 2.5, 180, 90, 18),
  funnel: [
    [0, 0, 1, 0, radius],
    [0, 0.69, 1, 0, radius],
    [0, 2.5, 1, 0, 2.125],
  ],
  halfPipe: arc(0, 2.5, 2.37, 180, 180, 36),
  arch: arc(0, -1.13, 3, 155, -130, 26),
  bankRamp: arc(1.6, 3.38, 3.25, 180, 90, 18),
}

// The same radial offsets form the inside and outside of the transparent
// sleeves. There is deliberately no sensor, motor or teleport at a bend.
export function section([x, y, nx, ny, r], side) {
  return [x + nx * side * r, y + ny * side * r]
}

// The cuff extends inward along the tangent. Expose only fittings of the
// standard bore for snapping, so the funnel's wide end stays open.
export function cuffSign(id, end) {
  return (end ? -1 : 1) * (id === 'tube' ? -1 : 1)
}

function ports(id, h) {
  const path = profiles[id]
  const mouths = []
  for (const end of [0, path.length - 1]) {
    const [x, y, nx, ny, r] = path[end]
    if (r !== radius) continue
    const sign = cuffSign(id, end)
    mouths.push([x, y - h / 2, sign * ny, -sign * nx])
  }
  return mouths
}

function track(id, name, w, h, detail, tubular = false) {
  const path = profiles[id]
  const colliders = []
  for (const side of tubular ? [-1, 1] : [0]) {
    for (let i = 1; i < path.length; i++) {
      const [x, y] = section(path[i - 1], side)
      const [u, v] = section(path[i], side)
      const dx = u - x,
        dy = v - y
      colliders.push([
        Math.hypot(dx, dy),
        tubular ? 0.16 : 0.26,
        (x + u) / 2,
        (y + v - h) / 2,
        (Math.atan2(dy, dx) * 180) / Math.PI,
      ])
    }
  }
  return {
    part: [name, w, h, tubular ? (id === 'funnel' ? 4.5 : 2) : 1.2, detail],
    friction: tubular ? 0.09 : 0.27,
    ports: tubular ? ports(id, h) : undefined,
    colliders,
  }
}

export const definitions = {
  tube: track(
    'tube',
    'Glass tube',
    3.5,
    2,
    'A clear, open-ended tube. Tilt it to get a ball rolling.',
    true,
  ),
  elbow: track(
    'elbow',
    'Pipe elbow',
    3.5,
    3.5,
    'Redirects a falling ball around a quarter turn. Flip to send it left.',
    true,
  ),
  funnel: track(
    'funnel',
    'Funnel',
    4.5,
    2.5,
    'The wide mouth guides stray balls into a narrow tube.',
    true,
  ),
  halfPipe: track(
    'halfPipe',
    'Half-pipe',
    5,
    2.5,
    'A curved cradle. A fast ball can ride up the other side.',
  ),
  arch: track('arch', 'Rail arch', 5.75, 2, 'A bridge with room to roll through the opening underneath.'),
  bankRamp: track(
    'bankRamp',
    'Curved ramp',
    3.5,
    3.5,
    'An open bank. Drop a ball near the high end to send it sideways.',
  ),
}
