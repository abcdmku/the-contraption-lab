import * as T from 'three'

let seed = 77
export function rng() {
  seed = (1664525 * seed + 1013904223) >>> 0
  return seed / 4294967296
}
export function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  draw(g, w, h)
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 8
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function speckle(g, w, h, strength) {
  const image = g.getImageData(0, 0, w, h),
    data = image.data
  for (let i = 0; i < data.length; i += 4) {
    const v = (rng() - 0.5) * strength
    for (let j = 0; j < 3; j++) data[i + j] += v
  }
  g.putImageData(image, 0, 0)
}
function wood(g, w, h) {
  const base = g.createLinearGradient(0, 0, 0, h)
  for (let i = 0; i <= 16; i++)
    base.addColorStop(
      i / 16,
      ['#f8b568', '#c47832', '#e59d51', '#ecaa62', '#de8b3d'][Math.floor(rng() * 5)],
    )
  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 1650; i++) {
    const y = rng() * h,
      x = rng() * w,
      len = 10 + rng() * w * 0.77
    g.strokeStyle = rng() < 0.53 ? '#753005' : '#ffe6a3'
    g.globalAlpha = rng() * 0.32
    g.lineWidth = 0.3 + rng() * 1.9
    g.beginPath()
    for (let t = 0; t <= len; t += 7) {
      const u = x + t
      g.lineTo(
        u,
        y +
          Math.sin(u * 0.022 + y * 0.02) * 1.65 +
          Math.sin(u * 0.005 + y * 0.057) * 5 +
          Math.sin(u * 0.068 + y * 0.04) * 0.45,
      )
    }
    g.stroke()
  }
  g.globalAlpha = 1
  speckle(g, w, h, 19)
}
export const standard = (color, metalness = 0, roughness = 0.49, options = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...options })
const pine = paint(768, 256, wood)
const brushed = paint(384, 384, (g, w, h) => {
  g.fillStyle = '#efefef'
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < h * 4; i++) {
    g.fillStyle = rng() > 0.5 ? '#ffffff66' : '#3e3e4114'
    g.fillRect(rng() * w, rng() * h, rng() * w * 0.55, 1)
  }
  speckle(g, w, h, 24)
})
const stripe = paint(512, 128, (g, w, h) => {
  g.fillStyle = '#ffb20b'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#1d2024'
  for (let x = -128; x <= w + 128; x += 128) {
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x + 64, 0)
    g.lineTo(x - 12, h)
    g.lineTo(x - 76, h)
    g.fill()
  }
  for (let i = 0; i < 930; i++) {
    g.fillStyle = rng() > 0.5 ? '#fff9d350' : '#03030355'
    g.fillRect(rng() * w, rng() * h, rng() * 7, 1)
  }
  speckle(g, w, h, 24)
})
const checker = paint(256, 160, (g, w, h) => {
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 5; j++) {
      g.fillStyle = (i + j) % 2 ? '#fffbea' : '#12121a'
      g.fillRect(i * 32, j * 32, 32, 32)
    }
  speckle(g, w, h, 19)
})
function timber(color) {
  return standard(color, 0, 0.46, { map: pine, bumpMap: pine, bumpScale: 0.013 })
}
function metal(color, r = 0.34) {
  return standard(color, 0.72, r, { map: brushed, bumpMap: brushed, bumpScale: 0.004 })
}
export const mat = {
  pine: timber(0xffffff),
  honey: timber(0xf2c698),
  walnut: timber(0x92583d),
  oak: timber(0xc79466),
  steel: metal(0xc7d3de),
  chrome: standard(0xeff6ff, 0.93, 0.17),
  iron: metal(0x445063),
  gun: metal(0x263043),
  brass: metal(0xffb639, 0.25),
  copper: metal(0xeb8035, 0.3),
  rubber: standard(0x151824, 0.08, 0.69),
  white: standard(0xfff5d9, 0.19, 0.29),
  paper: standard(0xffffff, 0.02, 0.56),
  red: standard(0xda180c, 0.26, 0.28),
  cherry: new T.MeshPhysicalMaterial({
    color: 0xe20809,
    roughness: 0.17,
    metalness: 0.17,
    clearcoat: 1,
    clearcoatRoughness: 0.13,
  }),
  yellow: standard(0xffad0a, 0.24, 0.32),
  blue: standard(0x095dc9, 0.18, 0.3),
  aqua: standard(0x0d9e9b, 0.37, 0.29),
  jade: standard(0x007377, 0.32, 0.26),
  lime: standard(0x60bb31, 0.19, 0.35),
  stripe: standard(0xffffff, 0.14, 0.45, { map: stripe }),
  flag: standard(0xffffff, 0, 0.52, { map: checker, side: T.DoubleSide }),
}
export function textMaterial(text, color = '#fff6d4') {
  return standard('white', 0.1, 0.53, {
    transparent: true,
    map: paint(256, 128, (g) => {
      g.font = 'bold 84px Arial'
      g.textAlign = 'center'
      g.fillStyle = color
      g.fillText(text, 128, 94, 248)
    }),
  })
}
