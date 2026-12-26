import { conveyorAxle, size } from './parts.js'

export function namedGroups(obj) {
  const groups = {}
  obj.traverse((o) => {
    if (o.name) groups[o.name] = o
  })
  return groups
}

// Each conveyor clone owns its transforms and shares the batched meshes.
// Only grow the rows when the size changes, never on an animation frame.
export function fitBelt(a, length = size('belt')[0]) {
  const rail = a.conveyor
  if (rail.userData.length === length) return
  const { x, scale } = conveyorAxle(length)
  rail.scale.x = size('belt')[0] / length
  const span = length - 0.44
  a.beltMiddle.scale.x = span
  for (const sign of [-1, 1]) {
    a['beltEnd' + sign].position.x = (sign * span) / 2
    const axle = a['axle' + sign]
    axle.position.x = sign * x
    axle.scale.set(scale, scale, 1)
  }

  const pairs = Math.max(0, Math.floor((span - 0.34) / 0.72))
  for (let i = a.guides.children.length; i < pairs; i++) {
    const pair = a.guidePair.clone()
    pair.name = ''
    a.guides.add(pair)
  }
  a.guides.children.forEach((pair, i) => {
    pair.visible = i < pairs
    pair.position.x = (i - (pairs - 1) / 2) * 0.72
  })

  // Short builds use one slat, so the arrow can still move between the
  // drums without scaling the markings into the body of the conveyor.
  const compact = length < 0.9
  const run = length - (compact ? 0.28 : 0.58)
  a.treadShort.visible = compact
  a.tread0.visible = !compact
  const count = Math.max(1, Math.round(run / 0.75))
  for (let i = 1; i < count; i++) {
    if (a['tread' + i]) continue
    const tread = a.tread0.clone()
    tread.name = 'tread' + i
    a[tread.name] = tread
    rail.add(tread)
  }
  for (let i = count; a['tread' + i]; i++) a['tread' + i].visible = false
  rail.userData = { length, run, count, compact, radius: 0.176 * scale }
  moveTreads(a, 0, 1)
}

function moveTreads(a, travel, direction) {
  const { count, run, radius, compact } = a.conveyor.userData
  a.roller1.rotation.z = a['roller-1'].rotation.z = -travel / radius
  for (let i = 0; i < count; i++) {
    const tread = compact ? a.treadShort : a['tread' + i]
    const phase = travel / run + (i + 0.5) / count
    tread.position.x = (phase - Math.floor(phase) - 0.5) * run
    tread.scale.x = direction
    tread.visible = true
  }
}

function beltMotion(n, a, time) {
  const direction = n.driveSign ?? 1
  moveTreads(a, direction * 4.75 * (n.strength ?? 1) * time, direction)
}

export function workshopMotion(n, anim, time, obj, sim) {
  const dt = time - n.pulse
  switch (n.type) {
    case 'belt':
      if (!n.wired || n.active) beltMotion(n, anim, time - (n.activatedAt ?? 0))
      break
    case 'fan':
      if (!n.wired || n.active)
        anim.blades.rotation.z = -17 * (time - (n.activatedAt ?? 0)) * (n.strength ?? 1)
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
