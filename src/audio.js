// The song streams from the game itself. Short cues are decoded once so that
// a collision never has to wait for the network or a media element to start.
let context, master, effects, music, song, noise, pauseTimer
let muted = false,
  playing = false,
  starting = false
let musicVolume = 0.45,
  effectsVolume = 0.8
const samples = new Map()
const voices = new Set()
const beds = new Map()
const last = new Map()
const cooldown = {
  knock: 0.066,
  motor: 0.33,
  boom: 0.14,
  boing: 0.11,
  spark: 0.11,
  bell: 0.12,
  zap: 0.16,
  glass: 0.13,
}
const clips = [
  'tap',
  'wood',
  'clack',
  'toggle',
  'chime',
  'rubber',
  'metal',
  'glass',
  'spring',
  'start',
  'boom',
  'cannon',
  'burst',
  'rocket',
  'spark',
  'laser',
  'rush',
  'air',
  'drive',
]
  .map((name) => 'fx-' + name)
  .concat('win')
const url = (name) => new URL('audio/' + name + '.mp3', document.baseURI)
const clamp = (v) => Math.max(0, Math.min(v, 1))
const pan = (x) => (Number.isFinite(x) ? Math.max(-0.72, Math.min(0.72, x * 0.06)) : 0)

function fade(param, target, seconds = 0.018) {
  param.setTargetAtTime(target, context.currentTime, seconds)
}

function bus(ctx, destination, level) {
  const gain = ctx.createGain()
  gain.gain.value = level
  gain.connect(destination)
  return gain
}

function spatial(x) {
  if (!context.createStereoPanner) return effects
  const panner = context.createStereoPanner()
  panner.pan.value = pan(x)
  panner.connect(effects)
  return panner
}

function loadClips(ctx) {
  for (const name of clips) {
    if (samples.has(name)) continue
    samples.set(name, null)
    fetch(url(name))
      .then((res) => {
        if (!res.ok) throw new Error('Unavailable sound')
        return res.arrayBuffer()
      })
      .then((raw) => ctx.decodeAudioData(raw))
      .then((buffer) => {
        if (ctx === context) samples.set(name, buffer)
      })
      .catch(() => {
        if (ctx === context) samples.delete(name)
      })
  }
}

function startAudio() {
  if (!context || typeof document === 'undefined' || document.hidden) return
  if (!muted && effectsVolume > 0) loadClips(context)
  if (muted || !musicVolume) {
    if (song && !pauseTimer)
      pauseTimer = setTimeout(() => {
        pauseTimer = undefined
        if (muted || !musicVolume) song?.pause()
      }, 140)
    return
  }
  clearTimeout(pauseTimer)
  pauseTimer = undefined
  if (starting || (song && !song.paused) || !context.createMediaElementSource) return
  if (!song) {
    const player = document.createElement('audio')
    player.loop = true
    player.preload = 'none'
    player.src = url('workshop')
    context.createMediaElementSource(player).connect(music)
    song = player
  }
  // play() must be called during the unlocking gesture on mobile browsers.
  starting = true
  song
    .play()
    .catch(() => {})
    .finally(() => {
      starting = false
    })
}

const musicLevel = () => musicVolume * (playing ? 0.58 : 0.88)

export function setVolumes(musicValue, effectsValue) {
  if (Number.isFinite(musicValue)) musicVolume = clamp(musicValue)
  if (Number.isFinite(effectsValue)) effectsVolume = clamp(effectsValue)
  if (!context || context.state === 'closed') return
  fade(effects.gain, effectsVolume)
  fade(music.gain, musicLevel())
  startAudio()
}

export function unlock() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return
  try {
    if (!context || context.state === 'closed') {
      const ctx = new Audio()
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -7
      limiter.knee.value = 5
      limiter.ratio.value = 6
      limiter.attack.value = 0.002
      limiter.release.value = 0.1
      limiter.connect(ctx.destination)
      master = bus(ctx, limiter, muted ? 0 : 0.84)
      effects = bus(ctx, master, effectsVolume)
      music = bus(ctx, master, 0)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      context = ctx
      song = undefined
      starting = false
      samples.clear()
      beds.clear()
      voices.clear()
      last.clear()
      fade(music.gain, musicLevel(), 0.3)
    }
    if (context.state !== 'running') context.resume().catch(() => {})
    startAudio()
  } catch {
    // Audio can be unavailable in embedded browsers.
  }
}

export function mute(value) {
  muted = Boolean(value)
  if (context && context.state !== 'closed') {
    fade(master.gain, muted ? 0 : 0.84, 0.006)
    startAudio()
  }
}

if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (!context || context.state === 'closed') return
    if (document.hidden) {
      song?.pause()
      context.suspend().catch(() => {})
    } else {
      unlock()
    }
  })

// Per-source cleanup covers normal completion as well as short release tails.
function track(source, gain) {
  voices.add(source)
  source.onended = () => {
    voices.delete(source)
    gain.disconnect()
  }
}

const resonant = new Set([
  'iron',
  'metal',
  'steel',
  'girder',
  'pipe',
  'gear',
  'drum',
  'gate',
  'weight',
  'pulley',
  'cannon',
])
const padded = new Set([
  'rubber',
  'ball',
  'tennis',
  'bounce',
  'soccer',
  'basketball',
  'beach',
  'balloon',
  'hay',
])
// One shared, decoded sample bank. Variation follows the impact and the
// surface. Keep sustained machinery on separate buses from short one-shots.
export function cueFor(name, material, other) {
  if (name === 'knock') {
    if (material === 'cueBall' || material === 'stripeBall') return 'clack'
    if (padded.has(material) || padded.has(other)) return 'rubber'
    if (resonant.has(material) || material === 'silverColumn') return 'metal'
    if (material === 'waterDrop' || material === 'coffeeDrop') return null
    return 'wood'
  }
  if (name === 'boom') return material === 'cannon' || material === 'lightCannon' ? 'cannon' : 'boom'
  if (name === 'whoosh') return material === 'rocket' ? 'rocket' : 'rush'
  return {
    click: 'tap',
    pick: 'tap',
    drop: 'wood',
    switch: 'toggle',
    bell: 'chime',
    glass: 'glass',
    boing: 'spring',
    spark: 'spark',
    motor: 'start',
    run: 'start',
    stop: 'toggle',
    zap: 'laser',
    pop: 'rubber',
  }[name]
}
const mix = {
  click: [0.32, 1.32],
  pick: [0.31, 1.15],
  drop: [0.53, 0.86],
  switch: [0.55, 1],
  bell: [0.65, 1],
  glass: [0.59, 1.06],
  boing: [0.46, 1.33],
  spark: [0.24, 1.4],
  motor: [0.42, 1.13],
  run: [0.59, 1.32],
  stop: [0.53, 0.82],
  zap: [0.42, 1.1],
  pop: [0.46, 2.04],
}
export function sound(name, volume = 1, x = 0, material = '', other = '') {
  const ctx = context
  if (muted || !effectsVolume || !ctx || ctx.state !== 'running' || !Number.isFinite(volume) || volume <= 0)
    return
  if (voices.size >= 24 && !['win', 'boom', 'glass'].includes(name)) return
  const now = ctx.currentTime
  const cue = cueFor(name, material, other)
  const channel = name + ':' + cue + (x < -1 ? ':L' : x > 1 ? ':R' : '')
  if (now - (last.get(channel) ?? -1) < (cooldown[name] ?? 0.04)) return
  last.set(channel, now)
  const pitch = 0.94 + Math.random() * 0.12
  const output = spatial(x)
  function sample(cue, level, rate = 1, delay = 0) {
    const buffer = samples.get(cue)
    if (!buffer || voices.size >= 32) return false
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate * pitch
    const gain = bus(ctx, output, level * clamp(volume))
    track(source, gain)
    source.start(now + delay)
    return true
  }
  if (cue && samples.get('fx-' + cue)) {
    const [gain, rate] = mix[name] ?? [0.55, 1]
    const weight = clamp(volume)
    if (name === 'knock') {
      const speed = 1.22 - 0.36 * weight
      sample('fx-' + cue, cue === 'rubber' ? 0.43 : 0.6, speed)
      if (weight > 0.74 && cue === 'metal') sample('fx-wood', 0.25, 0.58)
    } else if (name === 'boom') {
      sample('fx-boom', cue === 'cannon' ? 0.46 : 0.76, cue === 'cannon' ? 1.65 : 0.93)
      if (cue === 'cannon') sample('fx-cannon', 0.45, 1.17)
      if (material === 'remoteBomb') sample('fx-burst', 0.48, 1.12, 0.03)
    } else {
      sample('fx-' + cue, gain, rate)
      if (name === 'run') sample('fx-toggle', 0.44, 0.83)
      if (name === 'boing') sample('fx-clack', 0.35, 0.74)
      if (cue === 'rocket') sample('fx-rush', 0.38, 0.85)
    }
    return
  }

  // Pitch curves also sweep the resonant filter of the shared noise sample.
  function layer(wave, hz, length, level, delay = 0, attack = 0.002) {
    if (voices.size >= 32) return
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
    gain.connect(output)
    track(source, gain)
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
      break
    case 'switch':
      clack(0, 0.87)
      clack(0.061, 1)
      layer('square', [169, 105], 0.085, 0.063, 0.064)
      break
    case 'knock':
      if (resonant.has(material)) {
        layer('sine', [883, 872], 0.26, 0.16)
        layer('sine', [2350, 2340], 0.17, 0.075)
        layer('noise', [3700, 920], 0.035, 0.3)
      } else if (padded.has(material)) {
        layer('noise', [1150, 280], 0.068, 0.26)
        layer('sine', [315, 118, 82], 0.224, 0.39)
      } else if (material === 'waterDrop') {
        layer('sine', [350, 1430], 0.084, 0.23)
        layer('noise', [2200, 1100], 0.138, 0.17)
      } else {
        const hard = material === 'stone' || material === 'bricks'
        layer('noise', [1610, 415], 0.09, 0.32)
        layer('sine', hard ? [428, 235] : [285, 175], 0.155, 0.2)
      }
      break
    case 'boing':
      layer('triangle', [110, 598, 167, 484, 230, 396, 310], 0.48, 0.27, 0, 0.021)
      layer('sine', [780, 286, 838, 296, 540], 0.34, 0.095)
      break
    case 'bell':
      ding(0)
      break
    case 'win':
      sample('fx-toggle', 0.41, 0.92)
      if (!sample('win', 0.68, 1, 0.12)) ding(0.15)
      sample('fx-chime', 0.4, 1, 0.22)
      break
    case 'fail':
      layer('sawtooth', [164, 144, 45], 0.51, 0.1, 0, 0.067)
      clack(0.4, 0.7)
      break
    case 'glass':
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

// Mix one band of air, one of moving machinery and one of conveyor rattle
// across the whole board. Even a crowded sandbox only needs three sources.
function machineBed(name, count, sumX, hz, gain, time) {
  let bed = beds.get(name)
  const loop = samples.get(name === 'air' ? 'fx-air' : 'fx-drive')
  if (bed && (!count || (loop && bed.source.buffer !== loop))) {
    fade(bed.gain.gain, 0, 0.025)
    bed.source.stop(context.currentTime + 0.16)
    beds.delete(name)
    bed = null
  }
  if (!count) return
  if (!bed) {
    const source = context.createBufferSource()
    source.buffer = loop || noise
    source.loop = true
    if (loop) source.playbackRate.value = name === 'belt' ? 0.62 : name === 'air' ? 1.04 : 0.88
    const filter = context.createBiquadFilter()
    filter.type = loop ? 'lowpass' : 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = loop ? 0.52 : name === 'motor' ? 5 : 0.9
    const out = spatial(sumX / count)
    const gainNode = bus(context, out, 0)
    source.connect(filter).connect(gainNode)
    source.onended = () => gainNode.disconnect()
    source.start(0, Math.random() * 0.8)
    bed = { source, filter, gain: gainNode, out }
    beds.set(name, bed)
  }
  if (loop) {
    hz = name === 'air' ? 5200 : name === 'motor' ? 3100 : 1650
    gain = name === 'air' ? 0.105 : name === 'motor' ? 0.17 : 0.13
    gain *= 1 + 0.09 * Math.sin(4.2 * time)
  }
  if (bed.out.pan) fade(bed.out.pan, pan(sumX / count), 0.09)
  fade(bed.filter.frequency, hz * (1 + 0.08 * Math.sin(time * 6)), 0.06)
  fade(bed.gain.gain, gain * Math.min(1.55, Math.sqrt(count)), 0.04)
}
const driven = new Set(['motor', 'mixer', 'dynamo', 'gear', 'drill', 'powerSaw'])
let lastMix = -1
export function updateAudio(sim) {
  if (!context || context.state !== 'running') return
  if (playing !== Boolean(sim)) {
    playing = Boolean(sim)
    fade(music.gain, musicLevel(), 0.19)
    lastMix = -1
  }
  if (!sim || muted || !effectsVolume) {
    for (const name of beds.keys()) machineBed(name, 0)
    return
  }
  const t = sim.time
  if (t >= lastMix && t - lastMix < 0.033) return
  lastMix = t
  let air = 0,
    ax = 0,
    rotary = 0,
    rx = 0,
    belt = 0,
    bx = 0
  for (const n of sim.nodes) {
    if (n.spent) continue
    if (
      (n.type === 'fan' && (!n.wired || n.active)) ||
      (n.type === 'vacuum' && n.active) ||
      n.type === 'blimp' ||
      (n.type === 'pinwheel' && n.speed > 1)
    ) {
      const p = n.body.translation()
      if (Math.abs(p.x) > 14 || p.y < -1 || p.y > 17) continue
      air++
      ax += p.x
    } else if (n.type === 'rotor' || (n.active && driven.has(n.type))) {
      rotary++
      rx += n.x
    } else if (n.type === 'belt' && (!n.wired || n.active)) {
      belt++
      bx += n.x
    }
  }
  machineBed('air', air, ax, 550, 0.084 + 0.019 * Math.sin(17 * t), t)
  machineBed('motor', rotary, rx, 260, 0.2 + 0.04 * Math.sin(25 * t), t)
  machineBed('belt', belt, bx, 1250, 0.02 + 0.049 * Math.pow(Math.max(0, Math.cos(39.8 * t)), 2), t)
}
