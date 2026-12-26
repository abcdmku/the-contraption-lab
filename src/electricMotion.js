import { setJackHeight } from './mechanical.js'
import { size } from './parts.js'

// Drive from simulated time so half-speed runs and replays stay synchronized.
const spin = (seconds) => seconds - (1 - Math.exp(-10 * seconds)) / 10
const click = (seconds) => 1 - Math.exp(-23 * seconds) * Math.cos(22 * seconds)

function wheelAngle(n, time, linked, sim) {
  const radius = n.type === 'gear' ? 0.66 : 0.35
  if (n.active) {
    return ((n.driveSign ?? 1) * 2.9 * spin(time - (n.activatedAt ?? 0))) / radius
  }
  if (!linked) return 0
  // The first free span measures how much cable passed over each guide.
  // A stationary suspended load must leave the wheels at rest.
  for (const path of sim?.level?.links || []) {
    if (!path.some((index) => sim.nodes[index] === n)) continue
    const first = sim.nodes[path[0]],
      next = sim.nodes[path[1]]
    const x = first.x - next.x
    const y = first.y + size(first.type)[1] / 2 - next.y - size(next.type)[1] / 2
    const a = first.body.translation(),
      b = next.body.translation()
    const travel = Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(x, y)
    const last = sim.nodes[path.at(-1)]
    return (travel * (last.x < first.x ? -1 : 1)) / radius
  }
  return (2.9 * time) / radius
}

export function electricMotion(n, anim, time, obj, linked, sim) {
  const age = n.active ? Math.max(0, time - (n.activatedAt ?? 0)) : 0
  if (anim.powerPilot) anim.powerPilot.visible = n.active
  switch (n.type) {
    case 'motor': {
      const phase = 8.3 * spin(age)
      anim.pulley.rotation.z = phase
      anim.motorHousing.position.y = 0.88 + 0.014 * Math.sin(phase * 5)
      break
    }
    case 'switch':
      anim.lever.rotation.z = -Math.PI * 0.5 * click(age)
      break
    case 'outlet':
      anim.socketPower.visible = n.active
      break
    case 'lamp':
      anim.lit.visible = n.active
      anim.lampRays.scale.setScalar(1 + 0.28 * Math.exp(-6 * age) + 0.075 * Math.sin(7 * age))
      anim.lampRays.rotation.z = 0.075 * Math.sin(4 * age)
      break
    case 'mixer': {
      const phase = spin(age) * 16
      anim.mixerSpeed.rotation.z = -1.06 * click(age)
      anim.whisk.rotation.y = phase
      anim.whisk.position.y = 1.047 + 0.03 * Math.sin(phase)
      anim.cream.visible = n.active
      anim.cream.rotation.y = phase * 0.41
      anim.cream.scale.y = (1 - 0.99 * Math.exp(-12 * age)) * (1 + 0.18 * Math.sin(phase * 1.5))
      break
    }
    case 'pulley':
    case 'gear':
      anim.wheel.rotation.z = wheelAngle(n, time, linked, sim)
      break
    case 'jack':
      setJackHeight(obj, n.extension || 0)
      break
    case 'trampoline': {
      // Compress the supports as well as the fabric so a bounce also reads
      // from the front, where the padded rim hides most of the mat.
      const dt = time - n.pulse
      const depth = dt >= 0 && dt < 0.55 ? Math.exp(-8 * dt) * Math.cos(31 * dt) : 0
      anim.trampolineDeck.position.y = -0.145 * depth
      anim.trampolinePosts.scale.y = 1 - (0.145 * depth) / 0.382
      anim.mat.position.y = -0.055 * depth
      break
    }
  }
}
