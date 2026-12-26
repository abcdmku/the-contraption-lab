// These distances also drive the leads drawn while arranging a machine.
const sources = new Set(['battery', 'solar', 'dynamo', 'relay', 'outlet'])
const sinks = new Set(['outlet', 'striker', 'relay'])
// In the editor, an outlet is the only wired part outside this pack.
const midY = (p) =>
  p.body ? p.body.translation().y : p.y + (p.type === 'outlet' ? 1.35 : definitions[p.type].part[2]) / 2
function radius(n) {
  const shape = n.body.collider(0).shape
  return shape.radius ?? Math.min(shape.halfExtents.x, shape.halfExtents.y)
}
export function canPower(a, b) {
  return sources.has(a) && sinks.has(b) && !(a === 'outlet' && b === 'outlet')
}
function connected(a, b) {
  if (a === b || !canPower(a.type, b.type)) return false
  const r = a.type === 'relay' || b.type === 'relay' ? 3.5 : 2.85
  return Math.hypot(a.x - b.x, midY(a) - midY(b)) <= r
}

export function powerConnections(items) {
  const result = []
  for (let i = 0; i < items.length; i++) {
    const a = items[i]
    if (!sources.has(a.type)) continue
    for (let j = 0; j < items.length; j++) {
      const b = items[j]
      if (connected(a, b) && !(j < i && connected(b, a))) result.push({ from: i, to: j, kind: 'wire' })
    }
  }
  return result
}

function energize(n, sim, cue) {
  n.active = true
  n.activatedAt = sim.time
  sim.sound(cue, 0.64)
}
function transmit(n, sim) {
  if (!n.active || n.sent || sim.time - n.activatedAt < 0.15) return
  n.sent = true
  for (const target of n.powerOutputs ?? sim.nodes.filter((m) => connected(n, m))) {
    if (!target.active && target.type === 'outlet') energize(target, sim, 'zap')
  }
}
function powered(n, sim) {
  n.inputs ??= n.powerInputs ?? sim.nodes.filter((m) => connected(m, n))
  return n.inputs.some((m) => m.active && !m.spent && sim.time - (m.activatedAt || 0) > 0.15)
}
function illuminated(panel, source) {
  if (!source.active || source.spent) return false
  const dx = panel.x - source.x,
    dy = midY(panel) - midY(source)
  if (source.type === 'lamp' || source.type === 'candle') return Math.hypot(dx, dy) <= 3.65
  if (source.type === 'flashlight') {
    const along = dx * source.c + dy * source.s
    return along > 0.8 && along <= 5 && Math.abs(dy * source.c - dx * source.s) <= 0.86
  }
  return false
}

export const definitions = {
  battery: {
    part: [
      'Battery',
      1.45,
      1.65,
      0.91,
      'Powers a nearby outlet, relay or striker as soon as the machine starts.',
    ],
    step(n, sim) {
      if (!n.active && sim.time >= 0.18) energize(n, sim, 'switch')
      transmit(n, sim)
    },
  },
  solar: {
    part: [
      'Solar panel',
      2.1,
      1.55,
      0.83,
      'A nearby flame, lit bulb or flashlight beam charges this panel. Connect it to an outlet.',
    ],
    step(n, sim, dt) {
      if (!n.active) {
        const light = sim.nodes.some((m) => illuminated(n, m))
        n.charge = Math.min(1, Math.max(0, (n.charge || 0) + (light ? dt * 2.5 : -dt)))
        if (n.charge >= 1) energize(n, sim, 'spark')
      }
      transmit(n, sim)
    },
  },
  dynamo: {
    part: [
      'Generator',
      1.9,
      1.45,
      1.2,
      'Run the generator with a nearby spinning gear or a moving object hitting its casing.',
    ],
    step(n, sim, dt) {
      if (!n.active) {
        const driven = sim.nodes.some(
          (m) => m.type === 'gear' && m.active && Math.hypot(m.x - n.x, midY(m) - midY(n)) <= 2.35,
        )
        const impact = sim.loose.some((m) => {
          if (m.spent) return false
          const pos = m.body.translation(),
            v = m.body.linvel(),
            speed = Math.hypot(v.x, v.y)
          if (speed < 1.25) return false
          const dx = pos.x - n.x,
            dy = pos.y - midY(n)
          const x = Math.max(0, Math.abs(dx * n.c + dy * n.s) - 0.95)
          const y = Math.max(0, Math.abs(dy * n.c - dx * n.s) - 0.725)
          return Math.hypot(x, y) <= radius(m) + speed * dt + 0.02
        })
        if (driven || impact) energize(n, sim, 'motor')
      }
      transmit(n, sim)
    },
  },
  relay: {
    part: [
      'Time relay',
      1.6,
      1.5,
      0.8,
      'Bridges longer gaps in a circuit. Waits one second before passing power along.',
    ],
    step(n, sim) {
      if (n.started === undefined && powered(n, sim)) {
        n.started = sim.time
        sim.sound('click')
      }
      if (!n.active && sim.time - n.started >= 1) energize(n, sim, 'switch')
      transmit(n, sim)
    },
  },
  striker: {
    part: [
      'Electric striker',
      2,
      1.2,
      0.93,
      'When powered, the red plunger knocks objects in front of it in the arrow direction.',
    ],
    step(n, sim) {
      if (!n.active && powered(n, sim)) energize(n, sim, 'switch')
      if (!n.active || sim.time - n.pulse < 0.42) return
      for (const m of sim.loose) {
        if (m.spent || m.type === 'seesaw') continue
        const pos = m.body.translation(),
          dx = pos.x - n.x,
          dy = pos.y - midY(n)
        const r = radius(m)
        const gap = dx * n.c + dy * n.s - 1 - r
        if (gap < -0.1 || gap > 0.9 || Math.abs(dy * n.c - dx * n.s) > 0.42 + r * 0.6) continue
        // A spring-return, impulse-driven plunger transfers motion along its own axis.
        const v = m.body.linvel(),
          delta = 11 - (v.x * n.c + v.y * n.s)
        if (delta <= 0) continue
        m.body.applyImpulse({ x: delta * m.body.mass() * n.c, y: delta * m.body.mass() * n.s, z: 0 }, true)
        n.pulse = sim.time
        sim.sound('knock')
        break
      }
    },
  },
}
