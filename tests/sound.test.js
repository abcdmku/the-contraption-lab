import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clips, cueFor } from '../src/soundBank.js'

test('the sound bank distinguishes impact surfaces, air, glass and launchers', () => {
  const impacts = ['cueBall', 'plank', 'basketball', 'girder'].map((t) => cueFor('knock', t))
  assert.deepEqual(impacts, ['clack', 'wood', 'rubber', 'metal'])
  assert.equal(cueFor('knock', 'plank', 'basketball'), 'rubber')
  assert.equal(cueFor('knock', 'glass', 'soccer'), 'tink')
  assert.equal(cueFor('knock', 'steel', 'fishbowl'), 'tink')
  for (const track of ['tube', 'funnel', 'elbow']) assert.equal(cueFor('knock', track, 'steel'), 'tink')
  assert.equal(cueFor('glass', 'glass'), 'glass')
  assert.equal(cueFor('boom', 'lightCannon'), 'cannon')
  assert.equal(cueFor('whoosh', 'rocket'), 'rocket')
  assert.equal(cueFor('whoosh', 'fan'), 'rush')
  assert.equal(cueFor('zap', 'blueLaser'), 'laser')
  assert.equal(cueFor('zap', 'outlet'), 'relay')
  assert.equal(cueFor('spark', 'prism'), 'ricochet')
  assert.equal(cueFor('squeak', 'horn'), 'horn')
  assert.equal(cueFor('squeak', 'powerSaw'), 'cut')
  assert.equal(cueFor('shutter', 'animalCage'), 'latch')
  assert.equal(cueFor('squeak', 'truck'), 'brake')
  assert.equal(cueFor('knock', 'waterDrop'), 'drip')
})

test('each recording in the mixer has a distinct playable asset', () => {
  const files = new Set()
  for (const name of clips) {
    const buffer = readFileSync(new URL('../public/audio/' + name + '.mp3', import.meta.url))
    assert.ok(buffer.length > 1000, name)
    files.add(buffer.toString('base64'))
  }
  assert.equal(files.size, clips.length)
})
