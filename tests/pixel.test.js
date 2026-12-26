import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pixelSize } from '../src/pixel.js'
import { icon } from '../src/icons.js'

test('the game keeps a low resolution raster at different screen scales', () => {
  for (const scale of [1, 2, 3, 4, 5]) {
    assert.deepEqual(pixelSize(540 * scale, 360 * scale), [540, 360])
  }
  assert.deepEqual(pixelSize(1079, 720), [540, 360])
  assert.deepEqual(pixelSize(390, 627), [390, 627])
})

test('tool and action bitmaps have distinct silhouettes and draw on whole pixels', (t) => {
  const canvas = () => {
    const pixels = Array(32 * 32).fill('')
    const ctx = {
      fillRect(x, y, w, h) {
        assert.ok([x, y, w, h].every(Number.isInteger))
        for (let j = y; j < y + h; j++)
          for (let i = x; i < x + w; i++) {
            if (i >= 0 && i < 32 && j >= 0 && j < 32) pixels[j * 32 + i] = this.fillStyle
          }
      },
    }
    return {
      getContext: () => ctx,
      toDataURL() {
        assert.deepEqual([this.width, this.height], [32, 32])
        assert.ok(pixels.filter(Boolean).length > 40)
        assert.ok(new Set(pixels).size > 3)
        return pixels.join(',')
      },
    }
  }
  globalThis.document = { createElement: canvas }
  t.after(() => {
    delete globalThis.document
  })
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const names = new Set([
    ...Array.from(html.matchAll(/data-icon="([^"]+)"/g), (m) => m[1]),
    'mute',
    'stop',
    'search',
    'solved',
    'copy',
    'link',
    'plug',
    'scissors',
    'trash',
    'x',
    'arrow-counter-clockwise',
    'arrow-clockwise',
    'arrows-left-right',
  ])
  const seen = new Set()
  for (const name of names) {
    const url = icon(name)
    assert.ok(!seen.has(url), name)
    seen.add(url)
  }
  for (const dir of ['up', 'down', 'left', 'right']) assert.ok(icon('arrow-' + dir))
})
