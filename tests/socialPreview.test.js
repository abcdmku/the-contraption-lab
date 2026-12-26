import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Link crawlers see the initial HTML without running the game.
const head = readFileSync(new URL('../index.html', import.meta.url), 'utf8').split('</head>')[0]
const tags = new Map()
for (const [tag] of head.matchAll(/<meta\s[^>]+>/g)) {
  const name = tag.match(/(?:name|property)="([^"]+)"/)?.[1]
  if (name) tags.set(name, tag.match(/content="([^"]+)"/)?.[1])
}

test('share metadata exposes the game and its large image without JavaScript', () => {
  const site = 'https://abcdmku.github.io/the-contraption-lab/'
  assert.equal(tags.get('og:url'), site)
  assert.equal(tags.get('twitter:card'), 'summary_large_image')
  for (const prefix of ['og', 'twitter']) {
    assert.equal(tags.get(prefix + ':title'), 'The Contraption Lab')
    assert.ok(tags.get(prefix + ':description'))
    const image = new URL(tags.get(prefix + ':image'))
    assert.equal(image.origin + image.pathname, site + 'preview.png')
    assert.equal(image.href, tags.get('og:image'))
    assert.ok(tags.get(prefix + ':image:alt'))
  }
})

test('the shared screenshot matches its advertised format and size', () => {
  const png = readFileSync(new URL('../public/preview.png', import.meta.url))
  assert.equal(tags.get('og:image:type'), 'image/png')
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(png.readUInt32BE(16), Number(tags.get('og:image:width')))
  assert.equal(png.readUInt32BE(20), Number(tags.get('og:image:height')))
})
