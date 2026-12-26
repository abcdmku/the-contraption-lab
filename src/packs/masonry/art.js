import * as T from 'three'
import { paint, standard, mat as M } from '../../materials.js'
import { box, group, mesh, orb } from '../../shapes.js'
import { facing } from '../../orientation.js'
import { definitions } from './rules.js'

// Draw the repeating face of a rail on a small pixel grid. Pick the repeat
// count from the object's transform, so extending one copy leaves every
// other copy alone and rivets and mortar keep their original proportions.
function finish(type, draw) {
  const w = 128,
    h = 24
  const map = paint(w, h, (ctx) => {
    function dab(color, x, y, dx = 1, dy = 1) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, dx, dy)
    }
    draw(dab, w, h)
  })
  map.magFilter = T.NearestFilter
  map.minFilter = T.NearestMipmapLinearFilter
  map.anisotropy = 1
  const material = standard(0xffffff, type === 'silverColumn' ? 0.29 : 0.04, type === 'ice' ? 0.17 : 0.63, {
    map,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      float repeats = max(1., floor(length(modelMatrix[0].xyz)*6. + .5)) / 6.;
      vMapUv.x *= abs(normal.x) > .5 ? .375 : repeats;
      if (abs(normal.y) > .5) vMapUv.y *= 2.;`,
    )
  }
  return material
}

function column(dab, w, h) {
  dab('#363549', 0, 0, w, h)
  for (let x = 0; x < w; x += 32) {
    dab('#cfdae4', x + 1, 1, 30, 21)
    dab('#ffffff', x + 1, 1, 29, 2)
    dab('#ffffff', x + 1, 3, 2, 16)
    dab('#84849d', x + 3, 18, 28, 4)
    dab('#9896a7', x + 27, 3, 4, 17)
    dab('#57546c', x + 29, 4, 2, 17)
    dab('#afa9c3', x + 4, 5, 21, 11)
    dab('#ece8ff', x + 7, 5, 8, 1)
    for (const y of [7, 15])
      for (const dx of [7, 23]) {
        dab('#3d3657', x + dx - 2, y - 2, 5, 5)
        dab('#665b7d', x + dx - 1, y - 1, 3, 3)
        dab('#ffffff', x + dx - 1, y - 1, 2, 2)
      }
  }
}

function yellow(dab, w, h) {
  dab('#fffee9', 0, 0, w, h)
  for (let course = 0; course < 2; course++) {
    const y = course * 12
    for (let x = -course * 16; x < w; x += 32) {
      dab('#c37500', x + 1, y + 1, 30, 10)
      dab(course ? '#f6bf04' : '#fee30d', x + 1, y + 1, 29, 8)
      dab('#ffff83', x + 1, y + 1, 23, 1)
      dab('#fff76e', x + 1, y + 1, 2, 6)
      dab('#eaa005', x + 8, y + 7, 17, 2)
      dab('#fffb59', x + 11, y + 4, 5, 1)
    }
  }
}

function wood(dab, w, h) {
  dab('#ffb985', 0, 0, w, h)
  for (let y = 0; y < h; y += 12) {
    dab('#702f1f', 0, y + 11, w, 1)
    dab('#ffddba', 0, y + 1, w, 2)
    for (let i = 0; i < 28; i++) {
      dab(i % 2 ? '#ffd7b2' : '#bb7049', (i * 85) % w, y + 3 + ((i * 13) % 7), 4 + ((i * 23) % 12))
    }
    for (let x = y ? 4 : 36; x < w; x += 64) {
      dab('#773423', x, y, 2, 12)
      dab('#fff1d5', x + 2, y, 1, 10)
      dab('#52291e', x + 5, y + 5, 3, 3)
      dab('#ffe2ba', x + 5, y + 5)
    }
  }
}

function turf(dab, w, h) {
  dab('#12290b', 0, 0, w, h)
  for (let i = 0; i < w; i += 2) {
    const len = 5 + ((i * 29) % 17)
    dab('#29830d', i, 0, 2, len)
    dab(i % 6 ? '#22bc22' : '#9af22b', i, 0, 1, len - 2)
    dab('#7a4919', i, h - 5 + (i % 5), 2, 4)
  }
}
function frost(dab, w, h) {
  dab('#64d9ff', 0, 0, w, h)
  dab('#cffeff', 0, 0, w, 6)
  dab('#2e98ed', 0, h - 7, w, 5)
  dab('#334c9b', 0, h - 2, w, 2)
  for (let y = 0; y < h; y++) {
    for (let x = -32; x < w; x += 32) {
      dab('#223da2', x, y, 1)
      dab('#d4fffd', x + 1, y, 2)
      dab('#effffe', x + 24 - y, y, 3)
      dab('#92ebff', x + 29 - y, y, 2)
    }
  }
}
function tread(dab, w, h) {
  dab('#100c22', 0, 0, w, h)
  for (let y = 2; y < h - 2; y++) {
    for (let x = -16; x < w; x += 16) {
      const offset = x + Math.floor(Math.abs(y - h / 2) * 0.77)
      dab('#39344c', offset, y, 10)
      dab('#726785', offset, y, 2)
    }
  }
  dab('#ffae06', 0, 1, w, 2)
  dab('#e58009', 0, h - 4, w, 2)
}
const patterns = {
  silverColumn: column,
  yellowBrick: yellow,
  timber: wood,
  reeds: turf,
  ice: frost,
  rubber: tread,
}
const materials = {}

function foliage(g) {
  const green = standard(0x13ad0e),
    lime = standard(0x72de10),
    pink = standard(0xff398d)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const x = (i - 15.5) * 0.1
      const h = 0.12 + ((17 * i) % 11) / 65
      const blade = box(g, i % 3 ? green : lime, x, 0.5, side * 0.59, 0.049, h, 0.055, 0)
      blade.rotation.z = 0.15 * ((i % 7) - 3)
    }
    for (const x of [-1.08, 0.72]) {
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2
        orb(g, pink, x + 0.065 * Math.cos(a), 0.46 + 0.065 * Math.sin(a), side * 0.62, 0.055)
      }
      orb(g, M.yellow, x, 0.46, side * 0.661, 0.045)
    }
  }
}

const shardCount = 12
function glass(g) {
  const pane = group(g, 0, 0.14, 0, 'pane')
  const edge = standard(0x1ec4eb, 0.18, 0.13)
  const blue = standard(0x9ae8ff, 0.09, 0.1, { transparent: true, opacity: 0.6 })
  box(pane, blue, 0, 0, 0, 3.2, 0.28, 1.2, 0.014)
  for (const side of [-1, 1]) {
    box(pane, edge, 0, -0.109, side * 0.588, 3.2, 0.059, 0.026, 0)
    box(pane, M.paper, 0, 0.107, side * 0.588, 3.2, 0.055, 0.026, 0)
    for (const x of [-1.21, -1.04, -0.31, 0.53, 0.75, 1.35])
      box(pane, M.paper, x, 0, side * 0.603, 0.085, 0.235, 0.009, 0).rotation.z = -0.68
  }
  for (let i = 0; i < shardCount; i++) {
    const shard = group(g, 0, 0.14, 0, 'shard' + i)
    shard.visible = false
    const shape = new T.Shape()
    shape.moveTo(-0.17, -0.12)
    shape.lineTo(0.15, -0.12)
    shape.lineTo(i % 2 ? 0.08 : -0.12, 0.14)
    shape.closePath()
    mesh(
      shard,
      new T.ExtrudeGeometry(shape, { depth: 0.065, bevelEnabled: false }),
      i % 3 ? edge : M.paper,
      0,
      0,
      0,
    )
  }
}

export function build(g, type) {
  if (type === 'glass') return glass(g)
  const [, w, h, d] = definitions[type].part
  const material = (materials[type] ??= finish(type, patterns[type]))
  box(g, material, 0, h / 2, 0, w, h, d, type === 'ice' ? 0.037 : 0.012)
  if (type === 'reeds') foliage(g)
}

export function animate(n, a, time) {
  if (!a.pane || !n.active) return
  a.pane.visible = false
  const t = time - n.pulse,
    length = n.length ?? 3.2
  // Convert gravity to the pane's own frame so shards always fall down,
  // even when the pane is vertical, tilted or reflected.
  const fall = 4.905 * t * t
  for (let i = 0; i < shardCount; i++) {
    const chip = a['shard' + i]
    chip.visible = t < 0.65
    if (!chip.visible) continue
    const x = length * ((i + 0.5) / shardCount - 0.5)
    const spray = Math.tanh((x - n.hitX) * 3)
    chip.position.x = ((x + spray * t - fall * facing(n) * n.s) * 3.2) / length
    chip.position.y = 0.14 + t * (n.burst + (i % 4) * 0.75) - fall * n.c
    chip.rotation.z = (i % 2 ? 1 : -1) * (6 + i) * t
    chip.rotation.x = (i % 5) * t
    chip.scale.setScalar(Math.min(1, (0.65 - t) * 4))
  }
}
