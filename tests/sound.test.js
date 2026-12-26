import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cueFor } from '../src/audio.js'

test('the sound bank distinguishes impact surfaces, air, glass and launchers', () => {
  const impacts = ['cueBall', 'plank', 'basketball', 'girder'].map((t) => cueFor('knock', t))
  assert.deepEqual(impacts, ['clack', 'wood', 'rubber', 'metal'])
  assert.equal(cueFor('knock', 'plank', 'basketball'), 'rubber')
  const sounds = new Set([...impacts, 'drive', 'air', 'burst'])
  for (const event of ['run', 'click', 'stop', 'glass', 'spark', 'bell', 'boing', 'zap', 'boom', 'whoosh'])
    sounds.add(cueFor(event))
  sounds.add(cueFor('boom', 'cannon'))
  sounds.add(cueFor('whoosh', 'rocket'))
  assert.equal(sounds.size, 19)
  const files = new Set()
  for (const name of sounds) {
    const buffer = readFileSync(new URL('../public/audio/fx-' + name + '.mp3', import.meta.url))
    assert.ok(buffer.length > 1000, name)
    files.add(buffer.toString('base64'))
  }
  assert.equal(files.size, sounds.size)
})
