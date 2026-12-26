// One-shot mechanical sounds. Keep the mixer dormant until a user gesture.
let context, master, noise
let muted = false
const last = new Map()
const cooldown = { knock: 0.06, motor: 0.33, boom: 0.13, boing: 0.09, spark: 0.08, bell: 0.15, zap: 0.12 }

export function unlock() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  try {
    if (!context || context.state === 'closed') {
      const ctx = new Audio()
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -13
      limiter.ratio.value = 6
      limiter.attack.value = 0.002
      limiter.release.value = 0.1
      master = ctx.createGain()
      master.gain.value = muted ? 0 : 0.65
      master.connect(limiter).connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      context = ctx
      last.clear()
    }
    if (context.state !== 'running') context.resume().catch(() => {})
  } catch {
    // Audio can be unavailable in embedded browsers.
  }
}

export function mute(value) {
  muted = Boolean(value)
  if (context && context.state !== 'closed') {
    master.gain.setTargetAtTime(muted ? 0 : 0.65, context.currentTime, 0.004)
  }
}

export function sound(name, volume = 1) {
  const ctx = context
  if (muted || !ctx || ctx.state !== 'running' || !Number.isFinite(volume) || volume <= 0) return
  const now = ctx.currentTime
  if (now - (last.get(name) ?? -1) < (cooldown[name] ?? 0.04)) return
  last.set(name, now)
  const pitch = 0.94 + Math.random() * 0.12

  // Pitch curves also sweep the resonant filter of the shared noise sample.
  function layer(wave, hz, length, level, delay = 0, attack = 0.002) {
    const start = now + delay,
      end = start + length
    const gain = ctx.createGain()
    let source, frequency
    if (wave === 'noise') {
      source = ctx.createBufferSource()
      source.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 0.85
      frequency = filter.frequency
      source.connect(filter).connect(gain)
    } else {
      source = ctx.createOscillator()
      source.type = wave
      frequency = source.frequency
      source.connect(gain)
    }
    frequency.setValueAtTime(hz[0] * pitch, start)
    for (let i = 1; i < hz.length; i++) {
      frequency.exponentialRampToValueAtTime(hz[i] * pitch, start + (length * i) / (hz.length - 1))
    }
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(level * Math.min(volume, 1), start + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    gain.connect(master)
    source.onended = () => gain.disconnect()
    if (wave === 'noise') source.start(start, Math.random() * (1 - length))
    else source.start(start)
    source.stop(end)
  }
  function clack(delay, scale) {
    layer('noise', [3700, 1240], 0.048, 0.36 * scale, delay)
    layer('triangle', [700, 255], 0.063, 0.19 * scale, delay)
  }
  function ding(delay) {
    // Inharmonic resonances of a struck desk bell.
    layer('noise', [4200, 2200], 0.04, 0.14, delay)
    layer('sine', [1190], 0.77, 0.125, delay)
    layer('sine', [2875], 0.33, 0.06, delay)
    layer('sine', [4020], 0.21, 0.027, delay)
  }
  switch (name) {
    case 'click':
      clack(0, 0.69)
      break
    case 'pick':
      layer('triangle', [370, 1100], 0.115, 0.17)
      break
    case 'drop':
      clack(0, 0.8)
      layer('sine', [269, 86], 0.147, 0.27)
      clack(0.07, 0.33)
      break
    case 'switch':
      clack(0, 0.87)
      clack(0.061, 1)
      layer('square', [169, 105], 0.085, 0.063, 0.064)
      break
    case 'knock':
      layer('noise', [1610, 415], 0.09, 0.32)
      layer('sine', [285, 175], 0.155, 0.29)
      layer('triangle', [640, 350], 0.084, 0.089)
      break
    case 'boing':
      layer('triangle', [110, 598, 167, 484, 230, 396, 310], 0.48, 0.27, 0, 0.021)
      layer('sine', [780, 286, 838, 296, 540], 0.34, 0.095)
      break
    case 'bell':
      ding(0)
      break
    case 'win':
      // A ratcheting mechanism releasing a prize bell.
      for (let i = 0; i < 6; i++) clack(0.033 * i, 0.42 + i * 0.09)
      ding(0.21)
      break
    case 'fail':
      layer('sawtooth', [164, 144, 45], 0.51, 0.1, 0, 0.067)
      clack(0.4, 0.7)
      break
    case 'spark':
      for (const delay of [0, 0.028, 0.085]) layer('noise', [6400, 3400], 0.056, 0.27, delay)
      break
    case 'motor':
    case 'run':
      if (name === 'run') clack(0, 0.94)
      layer('sawtooth', [39, 119, 173], 0.53, 0.077, 0.018, 0.146)
      layer('noise', [300, 1560], 0.58, 0.14, 0.03, 0.12)
      break
    case 'stop':
      layer('triangle', [266, 88, 23], 0.29, 0.15)
      clack(0.16, 1)
      break
    case 'boom':
      layer('noise', [2100, 212], 0.29, 0.64)
      layer('noise', [445, 93], 0.89, 0.95, 0.017, 0.022)
      layer('sine', [139, 51, 27], 0.64, 0.48)
      break
    case 'pop':
      layer('noise', [2100, 460], 0.087, 0.41)
      layer('sine', [230, 950], 0.095, 0.3)
      break
    case 'whoosh':
      layer('noise', [210, 2700, 245], 0.46, 0.29, 0, 0.18)
      break
    case 'squeak':
      layer('triangle', [721, 1770, 1100, 1490, 910], 0.19, 0.12, 0, 0.032)
      break
    case 'zap':
      layer('square', [1650, 153, 40], 0.22, 0.087)
      layer('noise', [5170, 610], 0.21, 0.22)
      break
  }
}
