import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ready, Simulation } from '../src/physics.js'
import { part } from '../src/parts.js'
import { Take } from '../src/demos/playback.js'
import { findShow } from '../src/demos/index.js'
import { clips } from '../src/soundBank.js'

await ready

// Follow each live Web Audio connection, all the way from the scheduled
// sample through the panner, volume controls and limiter to the destination.
const param = () => ({
  value: 1,
  cancelScheduledValues() {},
  setTargetAtTime(next) {
    this.value = next
  },
})
function node(props) {
  return {
    ...props,
    connect(next) {
      this.output = next
      return next
    },
    disconnect() {
      this.output = null
    },
  }
}
async function mixer(t) {
  const started = []
  const saved = new Map()
  function replace(k, v) {
    saved.set(k, globalThis[k])
    globalThis[k] = v
  }
  t.after(() => {
    for (const [k, v] of saved) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  })
  const destination = {}
  const ctx = {
    state: 'running',
    currentTime: 0,
    sampleRate: 48000,
    destination,
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createDynamicsCompressor: () =>
      node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createGain: () => node({ gain: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createBufferSource: () =>
      node({
        playbackRate: param(),
        start() {
          started.push(this)
        },
        stop(at) {
          this.stopAt = at
        },
      }),
    decodeAudioData: async (name) => ({ name, duration: 1 }),
  }
  replace('document', { baseURI: 'https://game.example/workshop/', addEventListener() {} })
  replace(
    'AudioContext',
    class {
      constructor() {
        return ctx
      }
    },
  )
  replace('OfflineAudioContext', globalThis.AudioContext)
  let requests = 0
  replace('fetch', async (url) => {
    requests++
    return { ok: true, arrayBuffer: async () => url.pathname.split('/').at(-1).slice(0, -4) }
  })
  const api = await import('../src/audio.js?' + encodeURIComponent(t.name))
  api.setVolumes(0, 0.8)
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(requests, clips.length)
  api.unlock()
  assert.equal(requests, clips.length, 'unlock reuses the decoded bank')
  function checkOutput(source) {
    for (let p = source; p; p = p.output) {
      if (p === destination) return
      if (p.gain) assert.ok(p.gain.value > 0, source.buffer.name + ' is muted')
    }
    assert.fail(source.buffer.name + ' has no path to the speakers')
  }
  const recordings = (name) => started.filter((s) => s.buffer.name === 'fx-' + name)
  return { ...api, started, ctx, recordings, checkOutput }
}

test('starting a run while the audio clock resumes keeps the first shot', async (t) => {
  const { sound, ctx, recordings, updateAudio, checkOutput } = await mixer(t)
  const take = new Take(findShow('spectrum'), sound)
  t.after(() => take.dispose())
  ctx.state = 'suspended'
  updateAudio(take.sim)
  take.advance(3)
  ctx.state = 'running'
  updateAudio(take.sim)
  assert.equal(recordings('laser').length, 4)
  for (const s of recordings('laser')) {
    assert.equal(s.stopAt, undefined)
    checkOutput(s)
  }
})

test('a pocket still sounds after a cluster of billiard impacts', async (t) => {
  const { sound, recordings, checkOutput } = await mixer(t)
  for (let i = 0; i < 10; i++) sound('knock', 0.7, 3, 'cueBall', 'stripeBall')
  assert.equal(recordings('clack').length, 8)
  sound('pocket', 0.84, 6, 'pocket')
  assert.equal(recordings('clack').length, 9)
  checkOutput(recordings('clack').at(-1))
  checkOutput(recordings('wood')[0])
})

test('the steam jet continues after the whistle and stops with the kettle', async (t) => {
  const { recordings, updateAudio, checkOutput } = await mixer(t)
  const kettle = { type: 'kettle', active: true, body: { translation: () => ({ x: 2, y: 5 }) } }
  const sim = { time: 2, nodes: [kettle] }
  updateAudio(sim)
  const [steam] = recordings('air')
  assert.ok(steam.loop)
  checkOutput(steam)
  kettle.active = false
  sim.time += 0.1
  updateAudio(sim)
  assert.ok(steam.stopAt)
})

test('a crowded board preserves every simultaneous launch, beam and shatter at the output', async (t) => {
  const { sound, ctx, started, recordings, checkOutput } = await mixer(t)
  for (let i = 0; i < 40; i++) {
    ctx.currentTime += 0.01
    sound('knock', 0.6, 1, 'plank')
  }
  for (const x of [-10, -8, 5, 7]) {
    sound('whoosh', 0.65, x, 'rocket')
    sound('zap', 0.55, x, 'greenLaser')
    sound('glass', 0.88, x, 'glass')
  }
  for (const name of ['rocket', 'laser', 'glass']) {
    const sources = recordings(name)
    assert.equal(sources.length, 4, name)
    assert.deepEqual(
      sources.map((s) => s.output?.output?.pan.value),
      [-10, -8, 5, 7].map((x) => x * 0.06),
    )
    for (const s of sources) {
      assert.equal(s.stopAt, undefined)
      checkOutput(s)
    }
  }
  assert.equal(started.filter((s) => s.stopAt === undefined).length, 32)
})

test('Laser Loom powers up, silences skipped events and restores live beams and exhaust after seeking', async (t) => {
  const { ctx, sound, updateAudio, started, recordings, checkOutput, mute, setVolumes } = await mixer(t)
  const take = new Take(findShow('spectrum'), sound)
  t.after(() => take.dispose())
  updateAudio(take.sim)
  take.advance(12)
  ctx.currentTime = take.sim.time
  updateAudio(take.sim)
  assert.equal(recordings('laser').length, 4)
  assert.equal(recordings('beam').length, 3)
  assert.ok(recordings('ricochet').length)
  for (const s of started) checkOutput(s)
  updateAudio(null)
  assert.ok(started.every((s) => s.stopAt < ctx.currentTime + 0.2))
  const paused = started.length
  take.advance(380, true)
  assert.equal(started.length, paused)
  updateAudio(take.sim)
  assert.equal(recordings('rocket').length, 0, 'no stale launch on seek')
  assert.equal(recordings('beam').length, 6)
  const [exhaust] = recordings('thrust')
  assert.ok(exhaust.loop)
  checkOutput(exhaust)
  const rate = exhaust.playbackRate.value
  take.advance(420)
  updateAudio(take.sim)
  assert.ok(exhaust.playbackRate.value > rate)
  take.advance(540)
  updateAudio(take.sim)
  assert.ok(exhaust.stopAt)
  mute(true)
  updateAudio(take.sim)
  assert.ok(recordings('beam').every((s) => s.stopAt))
  mute(false)
  setVolumes(0, 0)
  const quiet = started.length
  sound('glass', 1, 2, 'glass')
  updateAudio(take.sim)
  assert.equal(started.length, quiet)
})

test('a landing on the opposite side cannot silence a light glass tap', (t) => {
  const impacts = []
  const sim = new Simulation(
    [
      part('glass', -6, 0, 0, 2),
      part('glass', 6, 0, 0, 2),
      part('tennis', -6, 0, 0, 2.75),
      part('tennis', 6, 0, 0, 2.75),
    ],
    {},
    (name, volume, x, type) => {
      if (name === 'knock' && type === 'glass') impacts.push([sim.time, Math.sign(x)])
    },
  )
  t.after(() => sim.dispose())
  for (let i = 0; i < 50; i++) sim.step()
  assert.ok(impacts.length >= 2)
  assert.equal(impacts[0][0], impacts[1][0])
  assert.equal(impacts[0][1], -impacts[1][1])
})
