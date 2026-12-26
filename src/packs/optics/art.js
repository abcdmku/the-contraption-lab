import * as T from 'three'
import { mat as M, standard } from '../../materials.js'
import { group, box, cyl, orb, ring, bolt, rod, beam, mesh, PI } from '../../shapes.js'
import { beamSpeed, definitions, segmentLimit } from './rules.js'
import { facing } from '../../orientation.js'

const glass = standard(0x64dcff, 0.44, 0.14)
const violet = standard(0x823ede, 0.33, 0.29)
const solar = standard(0x183698, 0.42, 0.23)
const luminous = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    toneMapped: false,
    transparent: opacity < 1,
    depthWrite: opacity === 1,
    opacity,
  })
const core = luminous(0xfff5ae)
const green = luminous(0x70ff2e),
  cyan = luminous(0xa3ffff)
const spectrum = {
  red: { body: M.red, beam: luminous(0xff0027), halo: luminous(0xff1539, 0.32), bars: 1 },
  green: {
    body: standard(0x08ab39, 0.23, 0.35),
    beam: luminous(0x06ff36),
    halo: luminous(0x12d153, 0.37),
    bars: 2,
  },
  blue: {
    body: standard(0x1833e2, 0.26, 0.3),
    beam: luminous(0x1024ff),
    halo: luminous(0x111cce, 0.45),
    bars: 3,
  },
}

// Count the white notches to match an emitter with its filter by shape.
function marks(g, x, y, z, bars) {
  for (let i = 0; i < bars; i++) {
    box(g, M.paper, x + (i - (bars - 1) / 2) * 0.115, y, z, 0.061, 0.21, 0.02, 0)
  }
}

function indicator(g, x, y, z) {
  cyl(g, M.rubber, x, y, z, 0.125, 0.045, 'z')
  orb(g, M.cherry, x, y, z + 0.018, 0.086).scale.z = 0.55
  const led = group(g, x, y, z + 0.03, 'opticsReady')
  orb(led, green, 0, 0, 0, 0.099).scale.z = 0.6
  led.visible = false
}

function laser(g, { body, beam: ink, halo, bars }) {
  box(g, M.gun, -0.23, 0.105, 0, 1.5, 0.2, 0.89, 0.065)
  box(g, M.stripe, -0.23, 0.117, 0.451, 1.23, 0.112, 0.014)
  cyl(g, body, -0.23, 0.5, 0, 0.445, 1.5, 'x')
  for (let i = 0; i < 4; i++) cyl(g, M.gun, -0.92 + i * 0.127, 0.5, 0, 0.47, 0.064, 'x')
  for (const x of [-0.56, 0.437]) ring(g, M.chrome, x, 0.5, 0, 0.445, 0.03, 'x')
  cyl(g, M.iron, 0.585, 0.5, 0, 0.341, 0.28, 'x', 32, 0.4)
  cyl(g, M.brass, 0.781, 0.5, 0, 0.22, 0.314, 'x')
  ring(g, M.brass, 0.921, 0.5, 0, 0.226, 0.042, 'x')
  cyl(g, M.rubber, 0.941, 0.5, 0, 0.175, 0.063, 'x')
  orb(g, ink, 0.964, 0.5, 0, 0.125).scale.x = 0.265
  indicator(g, -0.322, 0.5, 0.434)
  marks(g, -0.024, 0.5, 0.449, bars)
  for (const k of [-1, 1])
    beam(g, M.white, [0.176, 0.5 + 0.17 * k, 0.422], [0.344, 0.5, 0.438], 0.072, 0.046)
  const flare = group(g, 0.991, 0.5, 0, 'opticsFlare')
  orb(flare, core, 0, 0, 0, 0.133)
  orb(flare, halo, 0, 0, 0, 0.205)
  flare.visible = false
  // Each segment is reusable. Scale its local +X axis from the last hit
  // toward the new one and animate a bright packet on top of it.
  for (let i = 0; i < segmentLimit; i++) {
    const shaft = group(g, 0, 0, 0, 'opticsRay' + i),
      pulse = group(g, 0, 0, 0, 'opticsPulse' + i)
    shaft.visible = pulse.visible = false
    cyl(shaft, ink, 0.5, 0, 0, 0.044, 1, 'x', 8).castShadow = false
    cyl(shaft, halo, 0.5, 0, 0, 0.11, 1, 'x', 8).castShadow = false
    cyl(shaft, core, 0.5, 0, 0.04, 0.013, 1, 'x', 6).castShadow = false
    orb(pulse, core, 0, 0, 0, 0.071).scale.x = 3.1
  }
}

function filter(g, { body, beam: ink, bars }) {
  box(g, M.gun, 0, 0.25, 0, 2.36, 0.5, 0.48, 0.04)
  box(g, body, 0, 0.25, 0, 2.18, 0.4, 0.55, 0.048)
  for (const sign of [-1, 1]) {
    box(g, M.brass, sign * 1.15, 0.25, 0, 0.2, 0.5, 0.6, 0.04)
    bolt(g, sign * 1.15, 0.25, 0.3, 0.061)
    box(g, ink, 0, 0.36, sign * 0.275, 2.08, 0.054, 0.018, 0)
    marks(g, 0, 0.232, sign * 0.288, bars)
    for (const x of [-0.84, 0.48])
      beam(g, M.white, [x, 0.1, sign * 0.282], [x + 0.23, 0.39, sign * 0.282], 0.057, 0.015)
  }
  const gleam = group(g, 0, 0.25, 0.31, 'opticsGlint')
  beam(gleam, core, [-0.08, -0.17, 0], [0.08, 0.17, 0], 0.083, 0.021)
  gleam.visible = false
}

function prism(g) {
  const profile = new T.Shape()
  profile.moveTo(-1, 0)
  profile.lineTo(1, 0)
  profile.lineTo(0, 1.75)
  profile.closePath()
  const crystal = new T.ExtrudeGeometry(profile, {
    depth: 0.5,
    bevelSize: 0.024,
    bevelThickness: 0.039,
    bevelSegments: 2,
  })
  mesh(g, crystal, glass, 0, 0, -0.25)
  for (const z of [-0.288, 0.288]) {
    rod(g, M.chrome, [-0.93, 0.04, z], [0.93, 0.04, z], 0.033)
    for (const side of [-1, 1]) {
      rod(g, M.paper, [0, 1.69, z], [side * 0.93, 0.04, z], 0.035)
      orb(g, M.brass, side * 0.92, 0.078, z, 0.073)
    }
    rod(g, core, [-0.536, 0.66, z], [-0.14, 0.66, z], 0.046)
    for (const [i, ink] of [spectrum.red, spectrum.green, spectrum.blue].entries()) {
      rod(g, ink.beam, [-0.14, 0.66, z], [0.4 + i * 0.11, 0.87 - 0.3 * i, z], 0.046)
    }
  }
  const star = group(g, 0, 1.22, 0.34, 'prismStar')
  for (const angle of [0, PI / 2]) box(star, cyan, 0, 0, 0, 0.039, 0.39, 0.041, 0.012).rotation.z = angle
  star.visible = false
}

function reflector(g, split) {
  const trim = split ? violet : M.blue
  box(g, M.gun, 0, 0.25, 0, 2.5, 0.46, 0.59, 0.075)
  box(g, trim, 0, 0.25, 0, 2.37, 0.5, 0.64, 0.054)
  box(g, M.chrome, 0, 0.25, 0.314, 2.29, 0.34, 0.043)
  box(g, split ? M.aqua : glass, 0, 0.25, 0.338, 2.17, 0.242, 0.021)
  for (const x of [-0.84, -0.7, 0.56, 0.7]) {
    beam(g, M.white, [x, 0.15, 0.356], [x + 0.161, 0.35, 0.356], 0.056, 0.012)
  }
  for (const side of [-1, 1]) {
    box(g, split ? M.brass : M.steel, 1.142 * side, 0.25, 0, 0.183, 0.498, 0.688, 0.038)
    bolt(g, 1.142 * side, 0.25, 0.35, 0.062)
  }
  if (split) {
    const hub = group(g, 0, 0.25, 0.36)
    box(hub, violet, 0, 0, 0, 0.49, 0.49, 0.069, 0.055)
    for (const sign of [-1, 1]) {
      rod(hub, M.white, [-0.166, 0, 0.05], [0.166, sign * 0.155, 0.05], 0.028)
      orb(hub, M.yellow, 0.166, sign * 0.155, 0.05, 0.048)
    }
  }
  const glint = group(g, 0, 0.25, 0.435, 'opticsGlint')
  beam(glint, cyan, [-0.068, -0.106, 0], [0.068, 0.106, 0], 0.075, 0.024)
  glint.visible = false
}

function photocell(g) {
  const y = 0.75
  cyl(g, M.gun, 0, y, 0, 0.742, 0.611, 'z')
  cyl(g, M.yellow, 0, y, 0.25, 0.692, 0.175, 'z')
  cyl(g, solar, 0, y, 0.347, 0.55, 0.042, 'z')
  ring(g, M.chrome, 0, y, 0.386, 0.536, 0.029, 'z')
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.18,
      w = 2 * Math.sqrt(0.52 * 0.52 - a * a)
    box(g, glass, a, y, 0.38, 0.016, w, 0.016, 0)
    box(g, glass, 0, y + a, 0.38, w, 0.016, 0.016, 0)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    bolt(g, Math.cos(a) * 0.616, y + Math.sin(a) * 0.616, 0.34, 0.041)
  }
  cyl(g, M.iron, 0, y, 0.394, 0.288, 0.06, 'z')
  orb(g, M.cherry, 0, y, 0.413, 0.218).scale.z = 0.32
  const powered = group(g, 0, y, 0.486, 'opticsReady')
  orb(powered, green, 0, 0, 0, 0.253).scale.z = 0.3
  ring(powered, green, 0, 0, 0, 0.53, 0.041, 'z')
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5
    rod(
      powered,
      [green, core][i % 2],
      [Math.cos(a) * 0.312, Math.sin(a) * 0.312, 0],
      [Math.cos(a) * 0.455, Math.sin(a) * 0.455, 0],
      0.032,
    )
  }
  powered.visible = false
}

function cannon(g) {
  const barrel = group(g, 0.1, 0.75, 0, 'opticsBarrel')
  cyl(barrel, M.jade, 0.297, 0, 0, 0.344, 1.46, 'x', 32, 0.411)
  cyl(barrel, M.brass, 0.959, 0, 0, 0.432, 0.255, 'x')
  cyl(barrel, M.rubber, 1.092, 0, 0, 0.324, 0.019, 'x')
  ring(barrel, M.chrome, 1.09, 0, 0, 0.39, 0.055, 'x')
  for (const x of [-0.34, 0.325, 0.525]) ring(barrel, M.brass, x, 0, 0, 0.39 - 0.05 * x, 0.05, 'x')
  box(g, M.aqua, -0.544, 0.848, 0, 1.303, 1.198, 0.794, 0.136)
  box(g, M.iron, -0.544, 0.906, 0.391, 1.03, 0.683, 0.124, 0.057)
  for (let k = 0; k < 5; k++) box(g, solar, -0.938 + 0.132 * k, 0.948, 0.463, 0.101, 0.414, 0.024)
  indicator(g, -0.189, 0.957, 0.445)
  box(g, M.brass, -0.32, 0.334, 0, 1.707, 0.213, 0.783, 0.054)
  for (const side of [-1, 1])
    for (const x of [-0.896, 0.248]) {
      cyl(g, M.rubber, x, 0.29, side * 0.403, 0.29, 0.175, 'z')
      cyl(g, M.red, x, 0.29, side * 0.492, 0.202, 0.057, 'z')
      bolt(g, x, 0.29, side * 0.521, 0.077)
    }
}

export function build(g, type) {
  const { band, filter: pass } = definitions[type]
  if (band) laser(g, spectrum[band])
  else if (pass) filter(g, spectrum[pass])
  else if (type === 'prism') prism(g)
  else if (type === 'photocell') photocell(g)
  else if (type === 'lightCannon') cannon(g)
  else reflector(g, type === 'beamSplitter')
}

export function animate(n, anim, time) {
  if (anim.prismStar) {
    anim.prismStar.visible = time - n.pulse < 0.14
    anim.prismStar.rotation.z = time * 3
    anim.prismStar.scale.setScalar(0.8 + 0.37 * Math.sin(time * 9))
  }
  if (anim.opticsReady) {
    anim.opticsReady.visible = n.active
    if (n.active) anim.opticsReady.rotation.z = (time - n.activatedAt) * 2.7
  }
  if (anim.opticsGlint) {
    anim.opticsGlint.visible = time - n.pulse < 0.14
    anim.opticsGlint.position.x = 0.94 * Math.sin(time * 5)
  }
  if (anim.opticsBarrel) {
    const recoil = n.active ? Math.max(0, 1 - (time - n.activatedAt) * 3.4) : 0
    anim.opticsBarrel.position.x = 0.1 - 0.41 * recoil
  }
  if (!anim.opticsFlare) return
  anim.opticsFlare.visible = n.active
  anim.opticsFlare.scale.setScalar(1 + 0.23 * Math.sin(time * 17))
  for (let i = 0; i < segmentLimit; i++) {
    const ray = n.rays?.[i],
      shaft = anim['opticsRay' + i],
      pulse = anim['opticsPulse' + i]
    shaft.visible = pulse.visible = !!ray
    if (!ray) continue
    const x = ray.x - n.x,
      y = ray.y - n.y - 0.5
    // Undo the laser's rotation and reflection for each world-space bounce.
    const sign = facing(n)
    shaft.position.set(sign * (x * n.c + y * n.s), 0.5 + y * n.c - x * n.s, 0.346)
    shaft.rotation.z = pulse.rotation.z = Math.atan2(
      ray.v * n.c - ray.u * n.s,
      sign * (ray.u * n.c + ray.v * n.s),
    )
    shaft.scale.x = ray.length
    // Keep a glint moving through the whole light path, including reflected
    // and split branches. Short segments no longer restart the animation.
    const place = (((time * (beamSpeed / 4) - ray.travel) % 24) + 24) % 24
    pulse.visible = place < ray.length
    pulse.position.set(
      shaft.position.x + place * Math.cos(shaft.rotation.z),
      shaft.position.y + place * Math.sin(shaft.rotation.z),
      0.42,
    )
    pulse.scale.x = Math.min(3.2, ray.length * 2)
  }
}
