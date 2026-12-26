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
  slate({ rect, line, poly }) {
    // A clapperboard with a red screen and white play arrow.
    rect(steel, 3, 12, 26, 17)
    rect(white, 3, 12, 25, 16)
    rect(ink, 4, 13, 23, 14)
    rect(maroon, 5, 17, 21, 9)
    rect(red, 6, 18, 19, 8)
    line('#ff9070', 6, 18, 23, 18)
    poly(white, 13, 18, 20, 22, 13, 25)
    for (let x = 6; x < 24; x += 6) poly(white, x, 13, x + 3, 13, x + 1, 15, x - 2, 15)
    poly(ink, 2, 8, 26, 2, 27, 6, 3, 12)
    for (let x = 4; x < 24; x += 6) {
      const y = 8 - Math.round((x - 4) / 4)
      poly(white, x, y, x + 2, y - 1, x + 5, y + 1, x + 3, y + 2)
    }
    rect(gray, 3, 10, 4, 6)
    rect(silver, 3, 10, 3, 5)
    rect(ink, 4, 11, 1, 3)
  },
  pause({ rect, line }) {
    for (const x of [6, 18]) {
      rect(navy, x, 4, 8, 24)
      rect(blue, x + 1, 5, 6, 21)
      line(cyan, x + 1, 25, x + 1, 5, x + 6, 5)
      line(white, x + 2, 17, x + 2, 6, x + 5, 6)
    }
  },
  'arrow-left'(p) {
    pageArrow(p, false)
  },
  'arrow-right'(p) {
    pageArrow(p, true)
  },
  'arrow-up'(p) {
    pageArrow(p, false)
    turnPixels(p)
  },
  'arrow-down'(p) {
    pageArrow(p, true)
    turnPixels(p)
  },
  'arrow-counter-clockwise'(p) {
    rotateArrow(p, false)
  },
  'arrow-clockwise'(p) {
    rotateArrow(p, true)
  },
  'arrows-left-right'({ poly, line }) {
    poly(navy, 2, 15, 11, 6, 11, 12, 20, 12, 20, 6, 29, 15, 20, 24, 20, 18, 11, 18, 11, 24)
    line(cyan, 4, 15, 10, 9, 10, 13, 21, 13, 21, 9, 27, 15)
    line(blue, 6, 16, 25, 16)
    line(white, 5, 15, 26, 15)
  },
  settings({ rect, line, disc }) {
    rect(ink, 2, 2, 28, 28)
    rect(white, 3, 3, 26, 25)
    rect(steel, 4, 4, 25, 25)
    rect(blue, 5, 5, 22, 22)
    for (const [x, y] of [
      [9, 11],
      [16, 20],
      [23, 14],
    ]) {
      rect(navy, x - 2, 6, 4, 20)
      line(cyan, x, 7, x, 24)
      disc(ink, x, y, 4)
      disc(orange, x, y, 3)
      disc(gold, x, y - 1, 2)
      rect(white, x - 2, y - 2, 3, 1)
    }
  },
  plug({ rect, line, poly }) {
    for (let n = 0; n < 3; n++) line(steel, 3, 26 + n, 8, 26 + n, 14, 20 + n)
    for (let i = 0; i < 2; i++) {
      const d = i * 6
      poly(gray, 14 + d, 10 + d, 21 + d, 3 + d, 23 + d, 5 + d, 16 + d, 12 + d)
      line(white, 14 + d, 10 + d, 21 + d, 3 + d)
    }
    poly(navy, 7, 14, 13, 8, 24, 19, 18, 25, 12, 25, 7, 20)
    poly(blue, 8, 15, 13, 10, 22, 19, 17, 24, 12, 23, 8, 19)
    line(cyan, 9, 17, 13, 13, 20, 20)
    line(white, 10, 15, 13, 12)
    line(ink, 11, 19, 14, 22)
    rect(white, 11, 16, 2, 2)
  },
  link({ disc, line, rect }) {
    for (const k of [0, 10]) {
      for (let j = 0; j <= 5; j++) disc(steel, 24 - k - j, 7 + k + j, 5)
      for (let j = 0; j <= 5; j++) disc(silver, 24 - k - j, 7 + k + j, 4)
      for (let j = 0; j <= 5; j++) disc(ink, 24 - k - j, 7 + k + j, 2)
      line(white, 17 - k, 10 + k, 23 - k, 4 + k)
    }
    line(gray, 12, 20, 20, 12)
    line(white, 11, 20, 19, 12)
    rect(silver, 12, 19, 2, 2)
  },
  scissors({ poly, disc, line }) {
    for (const x of [8, 23]) {
      disc(maroon, x, 23, 5)
      disc(red, x, 22, 5)
      disc(ink, x, 22, 3)
      disc(gold, x, 22, 2)
      line(white, x - 4, 21, x - 2, 19)
    }
    poly(steel, 10, 18, 26, 2, 25, 8, 13, 20)
    poly(silver, 10, 18, 26, 2, 24, 7, 12, 19)
    poly(steel, 5, 2, 21, 18, 18, 20, 6, 8)
    poly(silver, 5, 2, 21, 18, 19, 19, 7, 7)
    line(white, 7, 5, 18, 16)
    disc(ink, 15, 14, 2)
    disc(gold, 15, 14, 1)
  },
  copy({ rect, line }) {
    for (const d of [0, 7]) {
      rect(navy, 4 + d, 3 + d, 16, 20)
      rect(silver, 5 + d, 4 + d, 14, 17)
      rect(white, 5 + d, 4 + d, 12, 16)
      for (let y = 8; y <= 16; y += 4) line(blue, 7 + d, y + d, 15 + d, y + d)
    }
  },
  trash({ rect, line, poly }) {
    poly(steel, 6, 10, 25, 10, 23, 28, 8, 28)
    poly(silver, 7, 11, 23, 11, 21, 26, 9, 26)
    for (let x = 10; x <= 20; x += 5) {
      line(gray, x, 13, x, 24)
      line(white, x + 1, 13, x + 1, 23)
    }
    rect(steel, 12, 3, 8, 4)
    rect(ink, 4, 6, 24, 5)
    rect(red, 4, 6, 23, 3)
    line(white, 6, 6, 23, 6)
  },
  x({ poly, line }) {
    poly(maroon, 3, 7, 7, 3, 16, 12, 24, 3, 28, 7, 20, 16, 28, 24, 24, 28, 16, 20, 7, 28, 3, 24, 12, 16)
    for (let i = -2; i <= 1; i++) {
      line(red, 6, 6 + i, 25, 25 + i)
      line(red, 25, 6 + i, 6, 25 + i)
    }
    line(white, 6, 5, 14, 13)
    line(white, 23, 5, 17, 11)
  },
  search({ poly, disc, line }) {
    poly(brown, 16, 18, 19, 15, 29, 25, 26, 29)
    line(orange, 18, 17, 28, 27)
    disc(steel, 12, 12, 10)
    disc(silver, 12, 12, 9)
    disc(navy, 12, 12, 8)
    disc(cyan, 12, 12, 7)
    disc('#1c92ff', 13, 13, 5)
    line(white, 6, 12, 7, 9, 10, 7, 13, 7)
  },
  solved({ poly, line }) {
    poly('#06491d', 2, 15, 7, 10, 13, 17, 25, 3, 29, 7, 13, 28)
    poly('#16c417', 3, 15, 7, 11, 13, 19, 25, 4, 28, 7, 13, 25)
    line('#c2ff37', 4, 15, 7, 12, 13, 20, 25, 5)
  },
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
  cursor({ poly, line }) {
    poly(ink, 5, 2, 26, 18, 17, 18, 23, 27, 17, 30, 11, 20, 5, 26)
    poly(gray, 6, 4, 23, 17, 15, 17, 21, 27, 18, 28, 11, 18, 6, 23)
    poly(white, 6, 4, 21, 16, 13, 16, 19, 27, 18, 27, 11, 17, 6, 22)
    line(silver, 8, 20, 11, 17, 17, 27)
    line(cyan, 7, 7, 16, 14)
    line(white, 8, 7, 16, 14)
  },
  undo(p) {
    curvedArrow(p, false)
  },
  redo(p) {
    curvedArrow(p, true)
  },
  minus(p) {
    keycap(p, false)
  },
  plus(p) {
    keycap(p, true)
  },
  prev(p) {
    pageArrow(p, false)
  },
  next(p) {
    pageArrow(p, true)
  },
  play({ poly, line }) {
    poly('#044428', 6, 3, 8, 3, 27, 15, 27, 17, 8, 29, 6, 29)
    poly('#039e0b', 7, 4, 25, 16, 7, 27)
    poly('#6efa05', 8, 5, 22, 15, 8, 24)
    line('#cdff84', 9, 21, 9, 7, 20, 15)
    line(white, 10, 8, 15, 12)
  },
  stop({ rect, line }) {
    rect(maroon, 4, 4, 24, 24)
    rect(red, 5, 5, 21, 21)
    line('#ff9775', 6, 24, 6, 6, 24, 6)
    line(white, 7, 14, 7, 7, 17, 7)
    rect('#cf1107', 8, 23, 17, 2)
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
  frame({ rect, disc, line }) {
    for (const x of [4, 27])
      for (const y of [4, 27]) {
        const u = x === 4 ? 1 : -1,
          v = y === 4 ? 1 : -1
        for (let i = -1; i <= 2; i++) {
          const shade = [white, cyan, blue, navy][i + 1]
          line(shade, x - u, y + v * i, x + u * 7, y + v * i)
          line(shade, x + u * i, y + v * 7, x + u * i, y + v * i)
        }
      }
    disc(steel, 16, 16, 7)
    disc(silver, 15, 15, 6)
    disc(white, 15, 15, 5)
    disc(maroon, 15, 15, 4)
    disc(red, 15, 14, 3)
    rect(white, 13, 13, 2, 1)
  },
}
function turnPixels({ pixels }) {
  const rows = pixels.map((row) => row.slice())
  for (let y = 0; y < 32; y++) {
    pixels[y] = []
    for (let x = 0; x < 32; x++) if (rows[31 - x][y]) pixels[y][x] = rows[31 - x][y]
  }
}
function keycap({ rect, line }, plus) {
  rect(steel, 3, 3, 26, 26)
  rect(gray, 4, 4, 24, 24)
  rect(silver, 4, 4, 22, 21)
  line(white, 5, 24, 5, 5, 25, 5)
  line(white, 6, 13, 6, 6, 16, 6)
  rect(white, 7, 14, 17, 5)
  rect(navy, 7, 13, 17, 5)
  if (plus) {
    rect(white, 13, 8, 5, 17)
    rect(navy, 13, 7, 5, 17)
  }
}
function pageArrow({ poly, line }, right) {
  const x = (n) => (right ? 31 - n : n)
  poly(brown, x(3), 16, x(16), 3, x(16), 10, x(27), 10, x(27), 21, x(16), 21, x(16), 28)
  poly(orange, x(4), 16, x(15), 5, x(15), 11, x(26), 11, x(26), 19, x(15), 19, x(15), 26)
  poly(gold, x(5), 15, x(14), 6, x(14), 12, x(25), 12, x(25), 17, x(14), 17, x(14), 23)
  line(white, x(6), 15, x(13), 8, x(13), 13, x(24), 13)
  line(ivory, x(8), 15, x(12), 11)
}
function rotateArrow({ disc, poly, line }, right) {
  const x = (n) => (right ? 31 - n : n)
  const arc = []
  for (let i = 0; i <= 40; i++) {
    const a = -2.6 + i * 0.12
    arc.push([x(Math.round(16 + 10 * Math.cos(a))), Math.round(16 + 10 * Math.sin(a))])
  }
  for (const [c, r] of [
    [navy, 3],
    [blue, 2],
    [cyan, 1],
  ]) {
    for (const [a, b] of arc) disc(c, a, b, r)
  }
  poly(navy, x(2), 6, x(16), 14, x(3), 19)
  poly(blue, x(3), 8, x(14), 14, x(4), 17)
  line(white, x(4), 9, x(11), 13)
}
function curvedArrow({ poly, line }, right) {
  const x = (n) => (right ? 31 - n : n)
  poly(
    navy,
    x(2),
    14,
    x(14),
    3,
    x(14),
    9,
    x(20),
    9,
    x(26),
    12,
    x(29),
    17,
    x(29),
    24,
    x(27),
    28,
    x(25),
    23,
    x(21),
    19,
    x(14),
    18,
    x(14),
    24,
  )
  poly(
    blue,
    x(3),
    14,
    x(13),
    5,
    x(13),
    10,
    x(20),
    10,
    x(25),
    13,
    x(28),
    18,
    x(28),
    24,
    x(25),
    20,
    x(21),
    17,
    x(13),
    16,
    x(13),
    22,
  )
  poly(
    '#16abfe',
    x(4),
    14,
    x(12),
    6,
    x(12),
    11,
    x(20),
    11,
    x(24),
    13,
    x(26),
    16,
    x(20),
    14,
    x(12),
    14,
    x(12),
    19,
  )
  line(cyan, x(4), 14, x(12), 6, x(12), 11, x(20), 11, x(24), 13)
  line(white, x(6), 13, x(11), 8)
  line(white, x(14), 11, x(18), 11)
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
  if (!Object.hasOwn(sprites, name)) throw new Error('Missing bitmap for ' + name)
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

// Stipple the ends of the objective plate with a small repeating ink screen.
export function stippling() {
  const c = document.createElement('canvas')
  c.width = 56
  c.height = 32
  const g = c.getContext('2d')
  const screen = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const d = screen[(y % 4) * 4 + (x % 4)]
      const edge = Math.abs(y - 15.5) / 16
      const t = (x - y * 0.36 + 5 - edge * edge * 6) / 50
      if (t > 0.86 - d / 22) continue
      g.fillStyle = t < 0.1 - d / 44 ? '#ffc10a' : t < 0.52 - d / 28 ? '#ffed00' : '#fff982'
      g.fillRect(x, y, 1, 1)
    }
  return 'url(' + c.toDataURL() + ')'
}
