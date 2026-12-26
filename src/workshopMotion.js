import { facing } from './orientation.js'
import { inJet } from './airflow.js'

// Cancel length scaling above the rotation, keeping the drum circular even
// as its axle moves with the end of an adjustable conveyor.
export function fitBelt(anim, length = 3.4) {
  anim.axle1.scale.x = anim['axle-1'].scale.x = 3.4 / length
}

// Animate from the simulation clock, so pausing and half speed also apply to
// moving surfaces. Only named group transforms change, never cached materials.
function beltMotion(n, a, time) {
  // Adjustable belts stretch the model along X. Compensate so their surface
  // travels at the same world-space speed as a ball on the belt.
  const direction = n.driveSign ?? 1
  const travel = direction * 4.75 * (n.strength ?? 1) * time
  const distance = (travel * 3.4) / (n.length || 3.4)
  a.roller1.rotation.z = a['roller-1'].rotation.z = -travel / 0.176
  for (let i = 0; i < 4; i++) {
    const tread = a['tread' + i]
    const phase = distance + (i + 0.5) * 0.75
    const x = phase - 3 * Math.floor(phase / 3) - 1.5
    tread.position.x = x
    // Foreshorten each section into an end roller before it wraps around.
    // Each tread carries a painted arrow pointing along the drive.
    tread.scale.x = direction * Math.max(0.001, Math.min(1, (1.5 - Math.abs(x)) / 0.33))
  }
}

function fanMotion(a, time, n, sim) {
  const origin = n.body.translation()
  a.blades.rotation.z = -time * 17
  for (let i = 0; i < 6; i++) {
    const gust = a['gust' + i]
    const lane = (i % 3) - 1
    const u = (time * (1.41 - lane * 0.09) + (i * 5) / 6) % 1
    const width = Math.sin(Math.PI * u)
    gust.visible = width > 0.05
    gust.position.x = 0.68 + u * 4.9
    gust.position.y = 1.47 + lane * (0.52 + 0.39 * u) + 0.08 * Math.sin(i + time * 7)
    if (sim && gust.visible) {
      const x = facing(n) * (gust.position.x + 0.56 * width)
      const y = gust.position.y - 1.21
      gust.visible = inJet(sim, n, null, {
        x: origin.x + x * n.c - y * n.s,
        y: origin.y + x * n.s + y * n.c,
      })
    }
    gust.rotation.z = lane * 0.08
    gust.scale.set(width, 0.5 + 0.7 * width, 1)
  }
}

export function workshopMotion(n, anim, time, obj, sim) {
  const dt = time - n.pulse
  switch (n.type) {
    case 'belt':
      if (!n.wired || n.active) beltMotion(n, anim, time - (n.activatedAt ?? 0))
      break
    case 'fan':
      if (!n.wired || n.active) fanMotion(anim, (time - (n.activatedAt ?? 0)) * (n.strength ?? 1), n, sim)
      break
    case 'spring': {
      // The collision fires the spring at maximum compression. The platform
      // and all four piston coils travel together from the fixed base.
      const dy = dt < 0.65 ? -0.21 * Math.cos(32 * dt) * Math.exp(-7.8 * dt) : 0
      anim.springtop.position.y = dy
      anim.springCoils.scale.y = 1 + dy / 0.36
      break
    }
    case 'bumper': {
      const kick = dt < 0.45 ? Math.cos(dt * 35) * Math.exp(-10 * dt) : 0
      anim.padCap.scale.set(1 + 0.12 * kick, 1 - 0.24 * kick, 1 + 0.12 * kick)
      anim.bumperFlash.visible = dt < 0.16
      if (anim.bumperFlash.visible) anim.bumperFlash.scale.setScalar(0.96 + dt * 2.2)
      break
    }
    case 'button':
      anim.padCap.scale.y = n.active ? 1 - 0.48 * Math.min(1, dt / 0.075) : 1
      anim.pressedLight.visible = n.active && dt >= 0.055
      break
    case 'gate':
      anim.gateShut.visible = !n.active
      anim.gateOpen.visible = n.active
      break
    case 'balloon':
      anim.balloonTail.rotation.z = 0.18 * Math.sin(time * 5.5)
      break
    case 'dynamite':
      anim.ember.rotation.z = time * 11
      anim.ember.scale.setScalar(0.95 + 0.28 * Math.sin(time * 31))
      break
  }
}
