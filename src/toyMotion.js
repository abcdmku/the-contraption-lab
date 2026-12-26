import { facing } from './orientation.js'

const { sin, cos, PI, exp } = Math
const progress = (t, duration) => Math.max(0, Math.min(1, t / duration))

// Absolute time keeps repeated runs deterministic, even when frames are dropped.
function burn(n, a, age) {
  const flame = a.lit
  const wind = sin(15 * age + n.x) + 0.6 * sin(27 * age + n.y)
  const fit = 0.22 + 0.78 * progress(age, 0.085)
  if (n.type === 'rocket') {
    flame.rotation.z = PI + 0.05 * wind
    flame.scale.set(1.3 + 0.09 * wind, (1.9 + 0.42 * sin(42 * age)) * fit, 1)
    for (let i = 0; i < 4; ++i) {
      const puff = a['exhaust' + i]
      const t = (age * 3.5 + 1 - i * 0.25) % 1
      puff.visible = age > i / 14
      puff.position.set(0.14 * t * sin(age * 6 + i), -0.55 - t * 1.85, -0.06)
      puff.scale.setScalar(0.08 + 0.98 * sin(t * PI))
    }
    return
  }
  // The flame rises against gravity even if the player turned the candle.
  flame.rotation.z = -facing(n) * n.a + 0.16 * wind
  flame.scale.set(fit * (1.06 - 0.07 * wind), fit * (1.23 + 0.15 * wind), fit)
  if (n.type === 'match') {
    const strike = -0.23 * cos(29 * age) * exp(-7 * age)
    a.matchStem.position.y = strike
    a.matchSpring.scale.y = 1 + strike / 0.4
  }
}

function fuse(a, age) {
  const remaining = 1 - progress(age, 0.65)
  a.fuse.scale.setScalar(remaining)
  a.lit.position.set(0.249 + remaining * 0.199, 1.01 + remaining * 0.076, 0)
  a.lit.rotation.z = age * 10
  a.lit.scale.setScalar(1.45 + 0.48 * sin(age * 41))
}

function fireCannon(a, t) {
  // Fast recoil stopped by a damped carriage spring.
  const kick = Math.min(1, t * 24) * exp(-5.7 * t) * cos(7 * t)
  a.cannonBarrel.position.x = -0.31 * kick
  a.cannonBarrel.rotation.z = -PI / 2 + 0.074 * kick
  const flash = a.muzzleFlash
  flash.visible = t < 0.16
  flash.position.x = 0.99 + a.cannonBarrel.position.x
  flash.scale.setScalar(1.1 - progress(t, 0.16))
  for (let i = 0; i < 3; i++) {
    const smoke = a['smoke' + i]
    const k = (t - i * 0.055) / 0.54
    smoke.visible = k > 0 && k < 1
    if (!smoke.visible) continue
    smoke.position.set(1 + k * (1.4 - i * 0.28), 0.99 + k * (k * 0.64 + (i - 1) * 0.59), -0.08)
    smoke.scale.setScalar(sin(PI * k))
  }
}

function dispense(a, time) {
  // The simulated ball takes over just below the hatch at 0.25 seconds.
  const drop = progress(time - 0.09, 0.16)
  const slide = drop * drop
  a.feedBall.visible = time < 0.25
  a.feedBall.position.set(-0.303 * (1 - slide), 0.65 - 0.93 * slide, 0.095 * (1 - drop))
  a.feedBall.rotation.z = -1.19 - 1.7 * slide
  const gate = progress(time - 0.05, 0.08) - progress(time - 0.27, 0.13)
  a.doorLeft.position.x = -gate * 0.31
  a.doorRight.position.x = gate * 0.31
  const settle = progress(time - 0.17, 0.24)
  a.reserveBall.position.set(-0.285 * settle, 1.131 - 0.48 * settle ** 3, 0.095)
  a.reserveBall.rotation.z = -0.58 + settle * 1.27
}

export function toyMotion(n, a, time) {
  if (n.type === 'blimp') {
    a.prop.rotation.x = time * 33
    const gust = (time * 3.2) % 1
    a.slipstream.visible = true
    a.slipstream.position.x = -1.22 - 0.74 * gust
    a.slipstream.scale.x = sin(PI * gust)
  }
  if (n.type === 'ballbox') dispense(a, time)
  if (!n.active || n.spent) return
  const age = Math.max(0, time - (n.activatedAt ?? n.pulse))
  if (a.lit) a.lit.visible = true
  switch (n.type) {
    case 'rocket':
    case 'match':
    case 'candle':
      burn(n, a, age)
      break
    case 'bomb':
      fuse(a, age)
      break
    case 'flashlight':
      a.lightSwitch.position.x = 0.1 * progress(age, 0.08)
      a.lit.scale.x = progress(age, 0.14)
      a.lit.scale.y = a.lit.scale.z = 1 + 0.04 * sin(13 * age)
      break
    case 'magnifier':
      a.lit.scale.y = a.lit.scale.z = 1 + 0.09 * sin(15 * age)
      a.glint.rotation.z = age * 2.8
      a.glint.scale.setScalar(0.9 + 0.32 * sin(16 * age))
      break
    case 'bell':
      a.clapper.position.y = -0.11 * exp(-10 * age) * Math.abs(cos(24 * age))
      a.dome.rotation.z = 0.22 * exp(-4.9 * age) * sin(56 * age)
      a.ringing.visible = age < 0.48
      a.ringing.scale.setScalar(1 + 0.36 * progress(age, 0.48))
      break
    case 'horn': {
      const press = (1 - progress(age, 0.27)) ** 2
      a.bulb.scale.set(1 + 0.23 * press, 1 - 0.48 * press, 1 + 0.09 * press)
      const k = progress(age, 0.36)
      a.soundWave.visible = k < 1
      a.soundWave.position.x = 0.8 + 1.1 * k
      a.soundWave.scale.setScalar(0.74 + 0.7 * sin(PI * k))
      break
    }
    case 'cannon':
      fireCannon(a, age)
      break
  }
}
