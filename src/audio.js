import { clips, cueFor, beams, mixFor } from './soundBank.js'
import { burnTime } from './packs/ignition/rules.js'
export { cueFor } from './soundBank.js'

// The song streams from the game itself. Short cues are decoded once so that
// a collision never has to wait for the network or a media element to start.
let context, master, effects, music, song, noise, pauseTimer
let muted = false,
  playing = false,
  starting = false
let musicVolume = 0.45,
  effectsVolume = 0.8
const samples = new Map()
const voices = new Map()
const beds = new Map()
const last = new Map()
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
        samples.set(name, buffer)
      })
      .catch(() => {
        samples.delete(name)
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

const musicLevel = () => musicVolume * (playing ? 0.38 : 0.8)

export function setVolumes(musicValue, effectsValue) {
  if (Number.isFinite(musicValue)) musicVolume = clamp(musicValue)
  if (Number.isFinite(effectsValue)) effectsVolume = clamp(effectsValue)
  // Decode while the workshop loads. Offline decoding needs no user
  // gesture, and its buffers can be played on the unlocked live context.
  if (!context && !muted && effectsVolume && !samples.size && globalThis.OfflineAudioContext) {
    try {
      loadClips(new OfflineAudioContext(1, 1, 48000))
    } catch {
      // unlock() also loads the bank on browsers without offline decoding.
    }
  }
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
      currentWorld = null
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

// Free the oldest low-priority voice first. A pile of bouncing balls must
// never prevent a new launch, break, laser or explosion from being heard.
function release(source, gain) {
  const now = context.currentTime
  gain.gain.cancelScheduledValues(now)
  fade(gain.gain, 0, 0.006)
  source.stop(now + 0.035)
  voices.delete(source)
}

function reserve(priority) {
  if (voices.size < 32) return true
  let victim
  for (const entry of voices) {
    if (entry[1].priority <= priority && (!victim || entry[1].priority < victim[1].priority)) victim = entry
  }
  if (!victim) return false
  release(victim[0], victim[1].gain)
  return true
}

function track(source, gain, priority, inWorld) {
  voices.set(source, { gain, priority, inWorld })
  source.onended = () => {
    voices.delete(source)
    gain.disconnect()
  }
}

const foreground = new Set(['rocket', 'laser', 'glass', 'boom', 'cannon'])
export function sound(name, volume = 1, x = 0, material = '', other = '') {
  const ctx = context
  if (
    muted ||
    !effectsVolume ||
    !ctx ||
    ctx.state === 'closed' ||
    document.hidden ||
    !Number.isFinite(volume) ||
    volume <= 0
  )
    return
  // A source scheduled during resume() starts with the audio clock, even
  // if the first pointer event arrives while the context is suspended.
  const now = ctx.currentTime
  const cue = cueFor(name, material, other)
  const priority =
    name === 'win' ? 4 : foreground.has(cue) ? 3 : name === 'knock' || name === 'drip' ? 1 : 2
  const channel = name + '/' + cue
  const prev = last.get(channel)
  const span = cue === 'boom' ? 0.48 : 0.06
  const count = prev && now - prev.start < span ? prev.count + 1 : 1
  // Preserve distinct sources and their panning in simultaneous volleys.
  // Attenuate dense groups and bound low-level contact noise.
  if (priority === 1 && count > 8) return
  last.set(channel, { start: count === 1 ? now : prev.start, count })
  const pitch = 0.96 + Math.random() * 0.08
  const weight = clamp(volume)
  const strength = weight / Math.sqrt(count)
  const output = spatial(x)
  const inWorld = Boolean(material)

  function sample(clip, level, rate = 1, delay = 0, rank = priority) {
    const buffer = samples.get(clip)
    if (!buffer || !reserve(rank)) return false
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate * pitch
    const gain = bus(ctx, output, level * strength)
    source.connect(gain)
    track(source, gain, rank, inWorld)
    source.start(now + delay)
    return true
  }
  const accent = (clip, level, rate, delay) => sample('fx-' + clip, level, rate, delay, 0)
  if (cue && samples.get('fx-' + cue)) {
    const [gain, rate] = mixFor(name, cue, material)
    if (name === 'knock') {
      const speed = 1.22 - 0.36 * weight
      sample('fx-' + cue, cue === 'rubber' ? 0.43 : cue === 'tink' ? 0.92 : 0.6, speed)
      if (weight > 0.74 && cue === 'metal') accent('wood', 0.25, 0.58)
    } else if (name === 'boom') {
      if (cue === 'cannon') {
        sample('fx-cannon', 0.75, 1.17)
        accent('boom', 0.48, 1.65)
      } else sample('fx-boom', 0.65, 0.93)
      if (material === 'remoteBomb') accent('burst', 0.38, 1.12, 0.03)
    } else {
      sample('fx-' + cue, gain, rate)
      if (name === 'run') accent('toggle', 0.44, 0.83)
      if (name === 'boing') accent('clack', 0.35, 0.74)
      if (name === 'pocket') accent('wood', 0.54, 0.67, 0.08)
      if (cue === 'rocket') accent('rush', 0.5, 0.85)
      if (cue === 'glass') accent('tink', 0.56, 0.8, 0.04)
    }
    return
  }

  // Pitch curves also sweep the resonant filter of the shared noise sample.
  function layer(wave, hz, length, level, delay = 0, attack = 0.002) {
    if (!reserve(priority)) return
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
    gain.gain.linearRampToValueAtTime(level * strength, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    gain.connect(output)
    track(source, gain, priority, inWorld)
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
  if (cue === 'tink') {
    layer('sine', [2370, 2350], 0.31, 0.28)
    layer('sine', [3741], 0.16, 0.16)
    return
  }
  if (cue === 'relay') {
    clack(0, 1)
    layer('sawtooth', [320, 123], 0.11, 0.095)
    return
  }
  if (cue === 'rocket') {
    layer('noise', [230, 930, 2800], 0.87, 0.8, 0, 0.08)
    layer('sine', [610, 880, 1800, 3200], 0.91, 0.22, 0, 0.13)
    return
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
    case 'shutter':
    case 'switch':
      clack(0, 0.87)
      clack(0.061, 1)
      layer('square', [169, 105], 0.085, 0.063, 0.064)
      break
    case 'knock':
      if (cue === 'metal') {
        layer('sine', [883, 872], 0.26, 0.16)
        layer('sine', [2350, 2340], 0.17, 0.075)
        layer('noise', [3700, 920], 0.035, 0.3)
      } else if (cue === 'rubber') {
        layer('noise', [1150, 280], 0.068, 0.26)
        layer('sine', [315, 118, 82], 0.224, 0.39)
      } else if (cue === 'drip') {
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
      layer('noise', [4800, 1000], 0.38, 0.73)
      for (const [i, hz] of [2400, 3270, 1770, 3910, 2830].entries())
        layer('sine', [hz, hz * 0.94], 0.29, 0.2, 0.015 * i * i)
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
    case 'drip':
      layer('sine', [380, 1290], 0.12, 0.31)
      break
    case 'pocket':
      clack(0, 1)
      clack(0.08, 0.7)
      break
    case 'sizzle':
      layer('noise', [5000, 2900], 0.75, 0.4)
      break
    case 'kettle':
      layer('sine', [710, 1360, 1570], 0.77, 0.18, 0, 0.2)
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

// Keep one continuous source per sound family, regardless of board size.
// The rocket exhaust follows the rockets, not their original launch pads.
const loops = {
  air: ['air', 1.04, 5200, 0.105],
  steam: ['air', 1.65, 8700, 0.105],
  motor: ['drive', 0.88, 3100, 0.17],
  belt: ['drive', 0.62, 1650, 0.13],
  gears: ['gears', 0.91, 5100, 0.28],
  thrust: ['thrust', 0.88, 4700, 0.48],
  fuse: ['fuse', 1.08, 10500, 0.51],
  laser: ['beam', 0.66, 6500, 0.117],
  greenLaser: ['beam', 0.8, 6900, 0.11],
  blueLaser: ['beam', 0.98, 7100, 0.095],
}
function stopLoop(name) {
  const bed = beds.get(name)
  if (!bed) return
  fade(bed.gain.gain, 0, 0.022)
  bed.source.stop(context.currentTime + 0.14)
  beds.delete(name)
}

function machineBed(name, { count, sumX, age }, time) {
  const [clip, speed, hz, level] = loops[name]
  const loop = samples.get('fx-' + clip)
  let bed = beds.get(name)
  if (bed && loop && bed.source.buffer !== loop) {
    stopLoop(name)
    bed = null
  }
  const x = sumX / count
  const rise = name === 'thrust' ? clamp(age / count / 1.3) : 0
  const rate = speed + 0.46 * rise
  if (!bed) {
    const source = context.createBufferSource()
    source.buffer = loop || noise
    source.loop = true
    source.playbackRate.value = rate
    const filter = context.createBiquadFilter()
    filter.type = loop ? 'lowpass' : 'bandpass'
    filter.frequency.value = loop ? hz : 480
    filter.Q.value = loop ? 0.52 : 1.25
    const out = spatial(x)
    const gain = bus(context, out, 0)
    source.connect(filter).connect(gain)
    source.onended = () => gain.disconnect()
    source.start(0, Math.random() * source.buffer.duration)
    bed = { source, filter, gain, out }
    beds.set(name, bed)
  }
  if (bed.out.pan) fade(bed.out.pan, pan(x), 0.045)
  if (name === 'thrust') fade(bed.source.playbackRate, rate, 0.033)
  const flutter = Math.sin(time * (beams[name] ? 14 : 4.2))
  fade(bed.filter.frequency, (loop ? hz : 480) * (1 + 0.08 * flutter), 0.035)
  fade(bed.gain.gain, level * (1 + 0.09 * flutter) * Math.min(1.45, Math.sqrt(count)), 0.024)
}

const driven = new Set(['motor', 'mixer', 'dynamo', 'gear', 'drill', 'powerSaw'])
function runningLoop(n, t) {
  if (n.spent) return
  if (n.active) {
    if (n.type === 'rocket') return 'thrust'
    if (n.type === 'kettle') return 'steam'
    if (beams[n.type] && n.rays?.length) return n.type
    if (n.type === 'bomb' || (n.type === 'sparkler' && t - n.activatedAt < burnTime.sparkler)) return 'fuse'
    if (driven.has(n.type)) return 'motor'
    if (n.type === 'truck' && !n.braking && Math.abs(n.wheelSpeed) > 0.1) return 'gears'
  }
  if (n.type === 'rotor') return 'motor'
  if (n.type === 'belt' && (!n.wired || n.active)) return 'belt'
  if (
    (n.type === 'fan' && (!n.wired || n.active)) ||
    (n.type === 'vacuum' && n.active) ||
    n.type === 'blimp' ||
    (n.type === 'pinwheel' && n.speed > 1)
  )
    return 'air'
}

let lastMix = -1,
  currentWorld
export function updateAudio(sim) {
  if (!context || context.state === 'closed') return
  if (playing !== Boolean(sim)) {
    playing = Boolean(sim)
    fade(music.gain, musicLevel(), 0.15)
  }
  const world = !muted && effectsVolume ? sim : null
  if (world !== currentWorld || (world && world.time < lastMix)) {
    for (const [source, voice] of voices) {
      if (voice.inWorld) release(source, voice.gain)
    }
    for (const name of beds.keys()) stopLoop(name)
    last.clear()
    lastMix = -1
    currentWorld = world
  }
  // Record the world even during resume(). Otherwise the first running
  // frame would discard the initial shots scheduled on the suspended clock.
  if (context.state !== 'running' || !world || world.time - lastMix < 0.025) return
  lastMix = world.time
  const active = new Map()
  for (const n of world.nodes) {
    const name = runningLoop(n, world.time)
    if (!name) continue
    const p = n.body.translation()
    if (Math.abs(p.x) > 14 || p.y < -1 || p.y > 17) continue
    let group = active.get(name)
    if (!group) {
      group = { count: 0, sumX: 0, age: 0 }
      active.set(name, group)
    }
    group.count++
    group.sumX += p.x
    group.age += world.time - (n.activatedAt ?? 0)
  }
  for (const name of beds.keys()) if (!active.has(name)) stopLoop(name)
  for (const [name, group] of active) machineBed(name, group, world.time)
}
