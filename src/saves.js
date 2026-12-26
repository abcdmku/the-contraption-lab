import { canLink } from './connections.js'
import { applySettings } from './settings.js'
import { free } from './levels.js'
import { adjustable, dynamic, part, parts } from './parts.js'

export function puzzleId(level) {
  return level.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function check(ok, field) {
  if (!ok) throw new TypeError('Invalid machine ' + field)
}

function readParts(build, level) {
  check(Array.isArray(build) && build.length + level.fixed.length <= 180, 'size')
  const left = { ...level.stock }
  return build.map((item) => {
    const { type, x, y, z, angle, length, flipped } = item
    check(
      typeof type === 'string' &&
        Object.hasOwn(parts, type) &&
        Object.hasOwn(left, type) &&
        --left[type] >= 0,
      'inventory',
    )
    // A part's origin is at its base before rotation. A rotated part may
    // have a negative y, and a contact snap can land between grid lines.
    check(
      [x, y, angle].every(Number.isFinite) &&
        z === 0 &&
        Math.abs(x) <= 12 &&
        y >= -3 &&
        y <= 17 &&
        Math.abs(angle) <= 360,
      'position',
    )
    const p = part(type, x, 0, angle, y)
    check(flipped === undefined || typeof flipped === 'boolean', 'reflection')
    if (flipped) p.flipped = true
    if (level === free) applySettings(p, item)
    if (length != null) {
      check(adjustable.includes(type) && Number.isFinite(length) && length >= 0.5 && length <= 19, 'length')
      p.length = length
    }
    return p
  })
}

function readRopes(build, paths, legacy) {
  check(Array.isArray(paths) && paths.length <= 180, 'ropes')
  const result = []
  const seen = new Set()
  let segments = 0
  for (const path of paths) {
    check(Array.isArray(path) && path.length >= 2 && path.length <= build.length, 'rope length')
    segments += path.length - 1
    check(segments <= 2048 && new Set(path).size === path.length, 'rope path')
    for (const [i, k] of path.entries()) {
      check(Number.isInteger(k) && k >= 0 && k < build.length, 'rope anchor')
      if (i && i < path.length - 1) check(build[k].type === 'pulley', 'rope guide')
    }
    const a = path[0]
    const b = path.at(-1)
    const key = (a < b ? path : [...path].reverse()).join(',')
    const moving = dynamic.includes(build[a].type) || dynamic.includes(build[b].type)
    // The first editor allowed redundant ties. Salvage the rest of those machines.
    if (legacy && (!moving || seen.has(key))) continue
    check(moving && !seen.has(key), 'rope')
    seen.add(key)
    result.push([...path])
  }
  return result
}

// Both local storage and imported JSON go through this function. Copy only
// editor fields, since the simulator expands each part into a live node.
export function validateBuild(data, level) {
  check(data && (data.version === undefined || data.version === 1 || data.version === 2), 'version')
  check(data.id === undefined || data.id === puzzleId(level), 'puzzle')
  const build = readParts(data.build, level)
  if (level !== free) {
    return { build, links: (level.links ?? []).map((path) => [...path]), cables: [], cuts: [] }
  }

  const { links = [], cables = [], cuts = [] } = data
  const legacy = data.cables === undefined && data.cuts === undefined && data.version !== 2
  const seen = new Set()
  function readLead(row, cable) {
    check(Array.isArray(row) && row.length === (cable ? 3 : 2), 'lead')
    const [a, b, kind] = row
    check(Number.isInteger(a) && Number.isInteger(b) && a !== b && build[a] && build[b], 'terminal')
    const pair = canLink(build[a].type, build[b].type)
    check(pair && (!cable || kind === pair.kind), 'connector')
    const key = Math.min(a, b) * 180 + Math.max(a, b)
    check(!seen.has(key), 'duplicate lead')
    seen.add(key)
    if (!cable) return [a, b]
    return pair.reverse ? [b, a, kind] : [a, b, kind]
  }
  check(Array.isArray(cables) && cables.length <= 2048, 'cables')
  check(Array.isArray(cuts) && cuts.length <= (build.length * (build.length - 1)) / 2, 'cuts')
  return {
    build,
    links: readRopes(build, links, legacy),
    cables: cables.map((row) => readLead(row, true)),
    cuts: cuts.map((row) => readLead(row, false)),
  }
}
