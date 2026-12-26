// Original 32 by 32 toolbox sprites. Rasterize at integer positions to keep
// the one-pixel bevels and silhouettes sharp at every nearest-neighbour scale.
const cache = new Map()
const ink = '#110d20',
  white = '#fffef5',
  ivory = '#fff894',
  gold = '#ffce00'
const orange = '#fb8100',
  russet = '#ae4000',
  brown = '#592007'
const cyan = '#52faff',
  blue = '#1654f8',
  navy = '#0a1877'
const silver = '#b5cfed',
  gray = '#697aab',
  steel = '#313858'
const red = '#ff211e',
  maroon = '#8a0013'

function bitmap() {
  const pixels = Array.from({ length: 32 }, () => Array(32))
  function dot(c, x, y) {
    if (x >= 0 && x < 32 && y >= 0 && y < 32) pixels[y][x] = c
  }
  function rect(c, x, y, w, h) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(c, i, j)
  }
  function disc(c, x, y, r, ry = r) {
    for (let j = -ry; j <= ry; j++) {
      const dx = Math.round(r * Math.sqrt(1 - (j * j) / (ry * ry)))
      rect(c, x - dx, y + j, 2 * dx + 1, 1)
    }
  }
  function line(c, ...points) {
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i - 2],
        y = points[i - 1],
        dx = points[i] - x,
        dy = points[i + 1] - y
      const n = Math.max(1, Math.abs(dx), Math.abs(dy))
      for (let j = 0; j <= n; j++) dot(c, x + Math.round((j * dx) / n), y + Math.round((j * dy) / n))
    }
  }
  function poly(c, ...points) {
    points.push(points[0], points[1])
    for (let y = 0; y < 32; y++) {
      const hits = []
      for (let i = 2; i < points.length; i += 2) {
        const x1 = points[i - 2],
          y1 = points[i - 1],
          x2 = points[i],
          y2 = points[i + 1]
        if (y1 > y !== y2 > y) hits.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1))
      }
      hits.sort((a, b) => a - b)
      for (let i = 0; i < hits.length; i += 2) {
        for (let x = Math.ceil(hits[i]); x < hits[i + 1]; x++) dot(c, x, y)
      }
    }
    line(c, ...points)
  }
  return { dot, rect, disc, line, poly, pixels }
}

const sprites = {
  disk({ rect, line, poly }) {
    poly(navy, 3, 3, 24, 3, 28, 7, 28, 28, 3, 28)
    poly(blue, 4, 4, 23, 4, 26, 7, 26, 26, 4, 26)
    line(cyan, 4, 25, 4, 4, 23, 4)
    rect(ink, 8, 3, 15, 11)
    rect(silver, 9, 3, 13, 10)
    rect(white, 10, 3, 2, 10)
    rect(gray, 15, 3, 1, 10)
    rect(navy, 17, 4, 4, 8)
    line(ink, 17, 11, 17, 4, 20, 4)
    line(cyan, 9, 14, 22, 14)
    rect(ink, 7, 16, 18, 13)
    rect(white, 8, 17, 16, 11)
    rect(red, 8, 17, 16, 2)
    for (let y = 21; y <= 25; y += 2) rect(gray, 10, y, y === 25 ? 7 : 12, 1)
    rect(ink, 4, 25, 2, 2)
    rect(ink, 26, 25, 2, 2)
  },
  bulb({ rect, line, poly, disc }) {
    for (const ray of [
      [16, 1, 16, 2],
      [5, 3, 7, 5],
      [2, 11, 4, 11],
      [4, 20, 6, 18],
      [26, 3, 24, 5],
      [29, 11, 27, 11],
      [27, 20, 25, 18],
    ])
      line(gold, ...ray)
    rect(steel, 14, 27, 5, 3)
    rect(ink, 11, 21, 10, 7)
    for (let y = 22; y <= 26; y += 2) {
      rect(silver, 12, y, 8, 1)
      rect(white, 13, y, 3, 1)
      rect(gray, 18, y, 2, 1)
    }
    poly(russet, 8, 13, 24, 13, 20, 21, 12, 21)
    disc(orange, 16, 12, 8, 8)
    disc(gold, 15, 11, 7, 7)
    disc(ivory, 14, 10, 5, 5)
    poly(gold, 11, 15, 19, 15, 18, 20, 13, 20)
    line(brown, 15, 20, 13, 14, 15, 16, 17, 14, 19, 14, 17, 20)
    line(white, 10, 12, 11, 8, 14, 6, 17, 6)
    rect(white, 12, 8, 2, 2)
    line(ivory, 22, 12, 21, 15)
  },
  broom({ poly, line, disc }) {
    poly(brown, 3, 4, 6, 2, 18, 15, 14, 19)
    line(orange, 5, 4, 16, 16)
    line(ivory, 4, 4, 15, 16)
    disc(russet, 5, 4, 2)
    disc(gold, 5, 4, 1)
    poly(russet, 11, 18, 17, 12, 22, 14, 29, 21, 25, 26, 19, 29, 13, 24)
    poly(gold, 11, 18, 17, 13, 22, 15, 28, 21, 24, 25, 19, 28, 14, 23)
    for (let i = 0; i < 5; i++) {
      line(orange, 13 + i, 19 - i, 20 + i * 2, 28 - i * 2)
      line(ivory, 12 + i, 19 - i, 18 + i * 2, 26 - i * 2)
    }
    line(brown, 11, 18, 18, 12, 20, 14, 13, 21, 11, 18)
    line(red, 12, 18, 18, 13, 19, 14, 13, 20)
    line(white, 13, 18, 15, 16)
    line(russet, 15, 24, 20, 21, 24, 17)
  },
  question({ disc, line, pixels }) {
    const bands = ['#ff284d', '#ff8521', '#ffe221', '#36f35d', '#08e4fa', '#2563ff', '#bc4aff']
    const curve = [
      [7, 10],
      [8, 7],
      [11, 5],
      [14, 4],
      [19, 4],
      [22, 5],
      [24, 8],
      [24, 11],
      [22, 14],
      [17, 16],
      [15, 18],
    ]
    for (const [x, y] of curve) disc(navy, x + 1, y + 1, 3)
    for (const [x, y] of curve) disc(blue, x, y, 3)
    disc(navy, 16, 28, 3, 2)
    disc(blue, 15, 28, 3, 2)
    for (let y = 1; y <= 30; y++)
      for (let x = 1; x <= 30; x++) {
        if (pixels[y][x] !== blue) continue
        const shade = Math.min(6, Math.floor((y + x * 0.2) / 4.5))
        pixels[y][x] = !pixels[y - 1][x] || !pixels[y][x - 1] ? ivory : bands[shade]
      }
    line(white, 6, 10, 8, 6, 12, 4, 16, 4)
    line(white, 14, 27, 15, 26)
  },
  hand({ poly, line, rect }) {
    poly(
      russet,
      5,
      20,
      8,
      15,
      9,
      11,
      13,
      9,
      16,
      11,
      24,
      3,
      27,
      3,
      28,
      5,
      21,
      13,
      23,
      15,
      22,
      18,
      22,
      20,
      19,
      23,
      14,
      24,
      10,
      27,
    )
    poly(
      gold,
      5,
      20,
      8,
      15,
      9,
      11,
      13,
      9,
      16,
      11,
      24,
      3,
      27,
      3,
      27,
      5,
      19,
      13,
      22,
      15,
      21,
      18,
      20,
      21,
      12,
      23,
      9,
      25,
    )
    line(white, 6, 19, 9, 14, 10, 11, 13, 10)
    line(ivory, 14, 14, 24, 4, 26, 4)
    line(brown, 10, 15, 13, 12, 15, 13, 12, 17)
    line(brown, 20, 13, 17, 13, 15, 16, 17, 18, 20, 15)
    line(brown, 17, 18, 16, 20, 18, 21, 21, 18)
    line(orange, 12, 18, 14, 18, 16, 21)
    line(ivory, 16, 16, 18, 14)
    line(ivory, 18, 19, 20, 17)
    poly(ink, 2, 23, 6, 19, 13, 26, 9, 30)
    poly(silver, 3, 23, 6, 20, 12, 26, 9, 29)
    line(white, 4, 23, 6, 21, 10, 25)
    line(navy, 5, 25, 8, 28, 10, 26)
    rect(blue, 8, 25, 2, 2)
  },
  camera({ poly, line, rect, disc }) {
    poly(steel, 12, 19, 17, 19, 21, 29, 18, 29, 15, 24, 14, 24, 11, 29, 8, 29)
    line(silver, 9, 28, 13, 21)
    line(silver, 16, 21, 19, 28)
    for (const x of [8, 19]) {
      disc(ink, x, 8, 5)
      disc(silver, x, 8, 4)
      disc(gray, x, 8, 3)
      for (const [a, b] of [
        [0, -2],
        [2, 0],
        [0, 2],
        [-2, 0],
      ])
        disc(ink, x + a, 8 + b, 1)
      rect(white, x - 1, 4, 3, 1)
    }
    poly(ink, 20, 14, 28, 10, 29, 11, 29, 23, 27, 23, 20, 19)
    poly(steel, 20, 15, 27, 12, 27, 22, 20, 19)
    line(silver, 21, 16, 26, 13)
    rect(cyan, 28, 12, 1, 10)
    rect(ink, 3, 12, 19, 11)
    rect(steel, 4, 13, 17, 9)
    rect(gray, 4, 13, 17, 2)
    rect(white, 5, 13, 15, 1)
    rect(ink, 6, 16, 5, 5)
    disc(red, 8, 18, 1)
    rect(white, 7, 17, 1, 1)
    for (let x = 13; x <= 19; x += 2) rect(ink, x, 16, 1, 5)
  },
  flag({ line, dot, disc }) {
    line(brown, 11, 3, 4, 29, 6, 29, 13, 3)
    line(silver, 12, 3, 5, 29)
    for (let x = 0; x < 18; x++) {
      const wave = Math.round(-1.6 * Math.sin(0.36 * x))
      for (let y = 0; y < 15; y++) {
        const dark = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0
        const fold = x > 8 && x < 14
        dot(dark ? (fold ? ink : steel) : fold ? silver : white, 12 + x - Math.floor(y / 4), 5 + y + wave)
      }
    }
    disc(russet, 12, 3, 2)
    disc(gold, 12, 3, 1)
    dot(white, 11, 2)
  },
  speaker(p) {
    horn(p, false)
  },
  mute(p) {
    horn(p, true)
  },
  hammer({ poly, line, rect }) {
    poly(brown, 10, 13, 14, 9, 29, 25, 28, 28, 25, 29)
    poly(russet, 11, 13, 14, 10, 28, 25, 25, 28)
    line(orange, 12, 13, 25, 27)
    line(ivory, 14, 14, 25, 25)
    line(ink, 22, 22, 24, 20)
    poly('#005923', 2, 13, 9, 6, 11, 7, 16, 2, 21, 3, 26, 8, 20, 7, 15, 12, 16, 14, 9, 21)
    poly('#10bf29', 3, 13, 9, 7, 11, 8, 16, 3, 20, 4, 23, 6, 19, 6, 14, 11, 14, 14, 9, 19)
    poly('#85ff16', 3, 13, 9, 7, 12, 10, 6, 16)
    line(white, 3, 13, 9, 7, 10, 8)
    line('#96ff66', 11, 8, 16, 3, 20, 4)
    line('#033a19', 6, 17, 13, 10)
    line('#4fff06', 8, 18, 14, 12)
    rect(ink, 13, 8, 2, 2)
    rect(silver, 13, 8, 1, 1)
  },
  eye({ poly, line, disc }) {
    poly(ink, 2, 16, 8, 10, 14, 8, 20, 8, 25, 11, 29, 16, 23, 22, 17, 24, 11, 23, 6, 20)
    poly(silver, 3, 16, 9, 11, 15, 9, 20, 10, 25, 13, 28, 16, 22, 21, 16, 23, 10, 21)
    poly(white, 4, 16, 11, 12, 20, 12, 25, 15, 26, 17, 22, 20, 16, 22, 10, 20)
    disc(navy, 16, 16, 7)
    disc(blue, 16, 16, 6)
    disc(cyan, 16, 17, 5)
    disc(ink, 16, 16, 4)
    disc(white, 14, 13, 2)
    disc(white, 19, 18, 1)
    line(steel, 5, 12, 10, 8, 16, 7, 22, 8, 26, 11)
  },
}

function horn({ poly, line, rect }, muted) {
  poly(navy, 3, 11, 9, 11, 17, 4, 19, 4, 19, 27, 17, 27, 9, 21, 3, 21)
  poly(blue, 4, 12, 10, 12, 17, 6, 17, 25, 10, 20, 4, 20)
  line(cyan, 4, 19, 4, 12, 10, 12, 17, 6)
  line(white, 5, 13, 8, 13)
  line(navy, 9, 12, 9, 20)
  line(cyan, 10, 13, 10, 19)
  line(white, 18, 5, 18, 25)
  if (muted) {
    for (let j = -1; j <= 1; j++) {
      line(maroon, 19, 11 + j, 29, 21 + j)
      line(maroon, 19, 21 + j, 29, 11 + j)
    }
    for (let j = 0; j <= 1; j++) {
      line(red, 19, 10 + j, 29, 20 + j)
      line(red, 19, 20 + j, 29, 10 + j)
    }
    rect(white, 19, 10, 2, 1)
  } else {
    for (let j = 0; j < 2; j++) {
      line(j ? white : cyan, 22 + j, 12, 24 + j, 15, 24 + j, 17, 22 + j, 20)
      line(j ? white : cyan, 25 + j, 8, 28 + j, 13, 28 + j, 19, 25 + j, 24)
    }
  }
}

export function icon(name) {
  if (cache.has(name)) return cache.get(name)
  if (!Object.hasOwn(sprites, name)) return ''
  const img = bitmap()
  sprites[name](img)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')
  // A shared one-pixel ink outline separates each tool from the gold panel.
  for (const outline of [true, false]) {
    img.pixels.forEach((row, y) =>
      row.forEach((color, x) => {
        ctx.fillStyle = outline ? ink : color
        if (outline) ctx.fillRect(x - 1, y - 1, 3, 3)
        else ctx.fillRect(x, y, 1, 1)
      }),
    )
  }
  const url = canvas.toDataURL('image/png')
  cache.set(name, url)
  return url
}
