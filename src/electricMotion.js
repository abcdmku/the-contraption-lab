import { setJackHeight } from './mechanical.js'
import { facing } from './orientation.js'

// Drive from simulated time so half-speed runs and replays stay synchronized.
const spin = (seconds) => seconds - (1 - Math.exp(-10 * seconds)) / 10
const click = (seconds) => 1 - Math.exp(-23 * seconds) * Math.cos(22 * seconds)

function wheelAngle(n, age, linked, sim) {
  // The drive and rope provide world-space rotation. A mirrored parent
  // reverses the sense of the child wheel's local rotation.
  const sign = facing(n)
  if (!n.active) return linked ? sign * sim.rig.wheelAngle(n) : 0
  const radius = n.type === 'gear' ? 0.66 : 0.35
  return (sign * (n.driveSign ?? sign) * 2.9 * spin(age)) / radius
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
      anim.wheel.rotation.z = wheelAngle(n, age, linked, sim)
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
