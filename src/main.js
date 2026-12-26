import '@fontsource/jersey-10/latin-400.css'
import '@fontsource/changa-one/latin-400.css'
import '@fontsource/lilita-one/latin-400.css'
import '@phosphor-icons/web/fill/style.css'
import '@phosphor-icons/web/bold/style.css'
import './style.css'
import * as view from './view.js'
import { parts, part, size, dynamic, adjustable, footprint, spheres } from './parts.js'
import { icon } from './icons.js'
import { Simulation, ready, dt } from './physics.js'
import { mute, unlock, sound } from './audio.js'
import { levels, free } from './levels.js'
const $ = (id) => document.getElementById(id)
const canvas = $('board'),
  panel = $('panel'),
  tray = $('shelf')
const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href = icon('hammer')
document.head.append(favicon)
function sprite(btn, name) {
  btn.innerHTML = '<img src="' + icon(name) + '" alt="">'
}
document.querySelectorAll('[data-icon]').forEach((btn) => sprite(btn, btn.dataset.icon))
document.querySelectorAll('button[title]').forEach((btn) => btn.setAttribute('aria-label', btn.title))
let index = 0,
  level,
  items = [],
  links = [],
  undo = [],
  redo = [],
  page = 0,
  slots = 5
let selected = -1,
  pending = null,
  drag = null,
  tether = [],
  sim = null,
  watch = -1,
  wonAt = 0,
  elapsed = 0,
  slow = false
let follow = false,
  muted = false,
  notice,
  showHint = false
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('lab.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
const save = (key, v) => {
  try {
    localStorage.setItem('lab.' + key, JSON.stringify(v))
  } catch {}
}
const done = new Set(read('done', []))
const state = () => ({ build: items.slice(level.fixed.length), links })
const stateKey = () => (level === free ? 'sandbox' : 'puzzle' + index)
const persist = () => save(stateKey(), state())
const snap = (n) => Math.round(n * 4) / 4
const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
const undoable = () => structuredClone(state())
const item = () => items[selected]
const movable = (i) => i >= level.fixed.length
function toast(message, ms = 2600) {
  clearTimeout(notice)
  $('toast').textContent = message
  $('toast').hidden = !message
  if (message) notice = setTimeout(() => ($('toast').hidden = true), ms)
}
function restore(data) {
  links = data?.links ?? level.links ?? []
  items = [...level.fixed, ...(data?.build || [])]
  selected = -1
  pending = null
  tether = []
  view.setPieces(items, links)
  refresh()
}
function commit(before) {
  if (JSON.stringify(before) !== JSON.stringify(state())) {
    undo.push(before)
    if (undo.length > 80) undo.shift()
    redo = []
    persist()
  }
  refresh()
}
function toggleHint(on) {
  showHint = on
  view.hint(on ? level.solution : [])
  $('hint').classList.toggle('on', on)
}
function load(i) {
  if (sim) stop()
  panel.close()
  drag = null
  page = 0
  watch = -1
  index = i === -1 ? -1 : (i + levels.length) % levels.length
  level = index === -1 ? free : levels[index]
  save('current', index)
  undo = []
  redo = []
  $('goal').textContent = level.goal
  $('objective').title = index === -1 ? 'Free build' : 'Puzzle ' + (index + 1) + ' • ' + level.title
  $('world').classList.toggle('aqua', index >= 9)
  $('workshop').classList.toggle('on', level === free)
  $('workshop').title = level === free ? 'Parts catalog' : 'Free build'
  $('workshop').setAttribute('aria-label', $('workshop').title)
  $('hint').title = level === free ? 'Parts catalog (H)' : 'Puzzle hint (H)'
  $('hint').setAttribute('aria-label', $('hint').title)
  view.home()
  toggleHint(false)
  restore(read(stateKey(), null))
  toast('')
}
function available(t) {
  return level.stock[t] - items.slice(level.fixed.length).filter((p) => p.type === t).length
}
function inventory() {
  const types = Object.keys(level.stock)
  slots =
    level === free
      ? Math.max(4, Math.min(8, Math.floor(tray.clientHeight / 76)))
      : Math.min(5, types.length)
  const pages = Math.ceil(types.length / slots)
  page = (page + pages) % pages
  $('pages').hidden = pages === 1
  tray.style.setProperty('--slots', Math.max(slots, Math.min(5, types.length)))
  tray.replaceChildren()
  for (const t of types.slice(page * slots, (page + 1) * slots)) {
    const btn = document.createElement('button')
    const n = available(t)
    btn.className = 'part'
    btn.dataset.type = t
    btn.classList.toggle('on', pending === t)
    btn.disabled = n <= 0 || !!sim
    btn.title = parts[t][0] + ' • ' + parts[t][4]
    btn.setAttribute('aria-label', parts[t][0])
    btn.innerHTML =
      '<img draggable="false" src="' +
      view.thumbnail(t) +
      '" alt=""><span>' +
      (n === Infinity ? '∞' : n) +
      '</span>'
    tray.append(btn)
  }
}
function context() {
  const c = $('context'),
    p = item()
  c.replaceChildren()
  c.hidden = !!drag || !!sim || !p
  view.mark(p, drag?.mode === 'piece')
  if (c.hidden) return
  const label = document.createElement('span')
  label.className = 'name'
  label.textContent = parts[p.type][0] + (!spheres.includes(p.type) ? '  ' + p.angle + '°' : '')
  c.append(label)
  function action(name, title, fn) {
    const btn = document.createElement('button')
    btn.innerHTML = '<i class="ph-bold ph-' + name + '"></i>'
    btn.title = title
    btn.setAttribute('aria-label', title)
    btn.onclick = fn
    c.append(btn)
  }
  if (!spheres.includes(p.type)) {
    action('arrow-counter-clockwise', 'Rotate left (Q)', () => rotate(15))
    action('arrow-clockwise', 'Rotate right (R)', () => rotate(-15))
    action('arrows-left-right', 'Flip (X)', () => rotate(180))
  }
  if (adjustable.includes(p.type)) {
    for (const s of [-1, 1])
      action(s < 0 ? 'minus' : 'plus', s < 0 ? 'Shorten' : 'Lengthen', () =>
        edit((p) => (p.length = clamp(snap((p.length || size(p.type)[0]) + 0.5 * s), 0.5, 19))),
      )
  }
  if (level === free) action('link', 'Tie a rope to this part', startRope)
  action('trash', 'Return to tray (Del)', discard)
  action('x', 'Deselect', deselect)
}
function refresh() {
  inventory()
  $('undo').disabled = !undo.length || !!sim
  $('redo').disabled = !redo.length || !!sim
  $('reset').disabled = !!sim || items.length === level.fixed.length
  $('hint').disabled = !!sim
  $('select').classList.toggle('on', !pending && !sim && !tether.length)
  canvas.style.cursor = pending || tether.length ? 'crosshair' : sim ? 'default' : 'grab'
  context()
}
function deselect() {
  selected = -1
  pending = null
  tether = []
  toast('')
  refresh()
}
function startRope() {
  tether = [selected]
  selected = -1
  refresh()
  toast('Click pulleys to route the rope, then click the other end. Esc cancels.', 10000)
}
function tie(i) {
  if (i < 0 || tether.includes(i)) return
  tether.push(i)
  if (items[i].type === 'pulley') {
    toast('Rope over pulley. Click the next part.')
    return
  }
  const before = undoable()
  links.push(tether)
  tether = []
  view.setPieces(items, links)
  sound('switch')
  commit(before)
  toast('Rope tied.')
}
function discard() {
  if (!item() || sim || drag) return
  const before = undoable()
  items.splice(selected, 1)
  links = links
    .filter((link) => !link.includes(selected))
    .map((link) => link.map((i) => (i > selected ? i - 1 : i)))
  selected = -1
  view.setPieces(items, links)
  commit(before)
  sound('drop')
}
function inside(p) {
  const [w, h] = footprint(p),
    hy = size(p.type)[1] / 2
  p.x = clamp(p.x, -12 + w / 2, 12 - w / 2)
  p.y = clamp(p.y, h / 2 - hy, 16 - h / 2 - hy)
}
function edit(fn) {
  if (!item() || sim) return
  const before = undoable()
  fn(item())
  inside(item())
  view.arrange(items)
  if (drag) context()
  else commit(before)
  sound('click')
}
function rotate(n) {
  edit((p) => {
    p.angle = ((p.angle + n + 540) % 360) - 180
  })
}
function history(from, to) {
  if (!from.length || sim || drag) return
  to.push(undoable())
  restore(from.pop())
  persist()
  sound('click')
}
function arm(t) {
  if (sim || !available(t)) return
  selected = -1
  pending = pending === t ? null : t
  tether = []
  refresh()
  toast(pending ? parts[t][0] + ' • ' + parts[t][4] : '')
}
function overBoard(e) {
  const b = canvas.getBoundingClientRect()
  return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom
}
function create(t, e) {
  if (!available(t) || items.length >= 180) {
    drag = null
    toast('The parts bin is empty.')
    return
  }
  drag = { mode: 'piece', id: e.pointerId, before: undoable(), fresh: true, dx: 0, dy: 0 }
  selected = items.length
  items.push(part(t))
  pending = null
  view.setPieces(items, links)
  movePiece(e)
  context()
}
function movePiece(e) {
  const point = view.toBoard(e.clientX, e.clientY),
    p = item()
  p.x = snap(point.x + drag.dx)
  p.y = snap(point.y + drag.dy - size(p.type)[1] / 2)
  inside(p)
  view.arrange(items)
  view.mark(p, true)
}
function cancelDrag() {
  if (!drag) return
  const before = drag.before
  drag = null
  if (before) restore(before)
}
function pointDown(e) {
  unlock()
  if (e.pointerType === 'touch' && e.target === canvas && drag && ['orbit', 'pan'].includes(drag.mode)) {
    canvas.setPointerCapture(e.pointerId)
    drag = {
      mode: 'pinch',
      points: new Map([
        [drag.id, { x: drag.x, y: drag.y }],
        [e.pointerId, { x: e.clientX, y: e.clientY }],
      ]),
    }
    return
  }
  if (panel.open || drag) return
  const btn = e.target.closest('.part')
  if (!btn && e.target !== canvas) return
  e.preventDefault()
  document.body.setPointerCapture(e.pointerId)
  const x = e.clientX,
    y = e.clientY
  if (btn && !btn.disabled && e.button === 0) {
    drag = { mode: 'inventory', id: e.pointerId, type: btn.dataset.type }
    sound('pick')
    toast('')
    return
  }
  if (e.target !== canvas) return
  const i = view.pick(x, y)
  if (e.button === 2 || e.altKey) drag = { mode: 'orbit', x, y, id: e.pointerId }
  else if (e.button === 1 || e.shiftKey) drag = { mode: 'pan', x, y, id: e.pointerId }
  else if (sim) {
    if (i >= 0 && dynamic.includes(sim.nodes[i].type)) setFollow(true, i)
    else drag = { mode: 'orbit', x, y, id: e.pointerId }
  } else if (tether.length) tie(i)
  else if (pending) create(pending, e)
  else if (i >= 0 && movable(i)) {
    selected = i
    const point = view.toBoard(x, y),
      p = item()
    drag = {
      mode: 'piece',
      id: e.pointerId,
      before: undoable(),
      dx: p.x - point.x,
      dy: p.y + size(p.type)[1] / 2 - point.y,
      x,
      y,
    }
    context()
    sound('pick')
  } else {
    deselect()
    if (i >= 0) {
      if (dynamic.includes(items[i].type)) watch = i
      toast(parts[items[i].type][0] + ' • Fixed starting position', 1350)
    } else drag = { mode: 'pan', x, y, id: e.pointerId }
  }
}
function pointMove(e) {
  if (drag?.mode === 'pinch' && drag.points.has(e.pointerId)) {
    const [a, b] = [...drag.points.values()]
    const last = Math.hypot(b.x - a.x, b.y - a.y),
      p = drag.points.get(e.pointerId)
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    if (last > 5) view.magnify(Math.hypot(b.x - a.x, b.y - a.y) / last)
    view.orbit(dx * 0.5, dy * 0.5)
    return
  }
  if (!drag || e.pointerId !== drag.id) return
  if (drag.mode === 'inventory') {
    if (overBoard(e)) create(drag.type, e)
  } else if (drag.mode === 'piece') {
    if (!drag.fresh && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return
    movePiece(e)
  } else {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (drag.mode === 'orbit') view.orbit(dx, dy)
    else view.pan(dx, dy)
    drag.x = e.clientX
    drag.y = e.clientY
  }
}
function pointUp(e) {
  if (drag?.mode === 'pinch') {
    drag = null
    return
  }
  if (!drag || e.pointerId !== drag.id) return
  const d = drag
  if (d.mode === 'inventory' && overBoard(e)) {
    create(d.type, e)
    if (drag) pointUp(e)
    return
  }
  drag = null
  if (d.mode === 'inventory') arm(d.type)
  if (d.mode !== 'piece') return
  if (!overBoard(e)) {
    const i = selected
    restore(d.before)
    if (!d.fresh && e.clientX > canvas.getBoundingClientRect().right) {
      selected = i
      discard()
    }
    return
  }
  const p = item()
  const target = level.solution?.find(
    (a) => a.type === p.type && Math.hypot(a.x - p.x, a.y - p.y) < (showHint ? 0.6 : 0.28),
  )
  if (target) {
    p.x = target.x
    p.y = target.y
    if (showHint) Object.assign(p, target)
  }
  view.arrange(items)
  sound('drop')
  toast('')
  commit(d.before)
}
document.addEventListener('pointerdown', pointDown)
document.addEventListener('pointermove', pointMove)
document.addEventListener('pointerup', pointUp)
document.addEventListener('pointercancel', cancelDrag)
window.addEventListener('blur', cancelDrag)
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  e.preventDefault()
  view.magnify(Math.exp(-e.deltaY * 0.0013))
}
tray.onwheel = (e) => {
  if (level === free) {
    page += Math.sign(e.deltaY)
    inventory()
  }
}
tray.onclick = (e) => {
  if (e.detail === 0 && e.target.closest('.part')) arm(e.target.closest('.part').dataset.type)
}
function setFollow(on, index) {
  follow = on
  $('camera').classList.toggle('on', on)
  if (on) {
    if (index !== undefined) watch = index
    else if (selected >= 0 && dynamic.includes(item()?.type)) watch = selected
    if (!dynamic.includes((sim?.nodes || items)[watch]?.type)) {
      watch = items.findIndex((p) => p.type === level.target && dynamic.includes(p.type))
      if (watch < 0) watch = items.findIndex((p) => dynamic.includes(p.type))
    }
    const p = (sim?.nodes || items)[watch]
    if (!p) {
      setFollow(false)
      toast('Add a moving part first.')
      return
    }
    if (sim) view.follow(p)
    else toast('Camera will follow the ' + parts[p.type][0].toLowerCase() + ' when you run.')
  } else view.home()
}
function stop() {
  if (!sim) return
  sim.dispose()
  sim = null
  wonAt = 0
  toast('')
  if (follow) view.home()
  view.setPieces(items, links)
  $('run').classList.remove('running')
  $('run').innerHTML = '<i class="ph-fill ph-play"></i><span>RUN</span>'
  $('run').title = 'Run machine (Space)'
  $('run').setAttribute('aria-label', $('run').title)
  refresh()
  sound('stop')
}
function run() {
  if (sim) {
    stop()
    return
  }
  if (drag || panel.open) return
  if (!items.length) {
    toast('Drag a part into the blue area to begin.')
    return
  }
  if (follow) setFollow(true)
  deselect()
  toggleHint(false)
  sim = new Simulation(items, { ...level, links }, sound)
  elapsed = 0
  wonAt = 0
  if (follow) view.follow(items[watch])
  $('run').classList.add('running')
  $('run').innerHTML = '<i class="ph-fill ph-stop"></i><span>STOP</span>'
  $('run').title = 'Stop and edit (Space)'
  $('run').setAttribute('aria-label', $('run').title)
  sound('run')
  refresh()
}
function modal(title, body, actions = [], classes = '', back = 'Back') {
  panel.innerHTML =
    '<div class="paper"><h1>' + title + '</h1>' + body + '<div class="choices ' + classes + '"></div></div>'
  function add(parent, label, fn) {
    const b = document.createElement('button')
    b.innerHTML = label
    b.onclick = () => {
      sound('click')
      panel.close()
      fn?.()
    }
    parent.append(b)
  }
  for (const [label, fn] of actions) add(panel.querySelector('.choices'), label, fn)
  if (back) add(panel.querySelector('.paper'), back)
  if (!panel.open) panel.showModal()
}
function menu() {
  modal(
    'THE CONTRAPTION LAB',
    '<h2>' +
      (index === -1 ? 'Free build' : 'Puzzle ' + (index + 1) + ' • ' + level.title) +
      '</h2><p>' +
      done.size +
      ' of ' +
      levels.length +
      ' puzzles solved</p>',
    [
      ['Puzzles', puzzles],
      ['Free build', () => load(-1)],
      ['How to play', help],
      [
        slow ? 'Half speed' : 'Full speed',
        () => {
          slow = !slow
          menu()
        },
      ],
      [
        muted ? 'Sound off' : 'Sound on',
        () => {
          toggleSound()
          menu()
        },
      ],
      [
        'Full screen',
        () => {
          if (document.fullscreenElement) document.exitFullscreen()
          else
            document.documentElement.requestFullscreen?.().catch(() => toast('Full screen is unavailable.'))
        },
      ],
      ['Save machine', exportBuild],
      ['Load machine', importBuild],
    ],
    '',
    'Resume',
  )
}
function puzzles() {
  modal(
    'CHOOSE A PUZZLE',
    '',
    levels
      .map((l, i) => [
        String(i + 1).padStart(2, '0') + ' &nbsp; ' + l.title + (done.has(i) ? '<span>✓</span>' : ''),
        () => load(i),
      ])
      .concat([['Free build', () => load(-1)]]),
    'puzzles',
  )
}
function help() {
  modal(
    'HOW TO PLAY',
    '<div class="info"><p>Drag parts from the tray into the scene or tap a part and then tap its destination. You can move the parts you add. The starting pieces stay put until you press Run.</p><p>Turn a selected part with Q or R. Flip it with X. Use the arrow keys to nudge it, or Delete to put it back.</p><p>Press Space to run or stop. The bulb reveals a hint. In free build the bulb opens the parts catalog. Use the link tool to tie a rope.</p><p>Drag empty space to pan. Right-drag to orbit. Scroll to zoom. On touchscreens, drag with two fingers to orbit or pinch to zoom.</p><p>Turn on the movie camera to follow a moving part. Click another moving part to switch the view. The eye resets the camera.</p></div>',
    [
      ['Puzzles', puzzles],
      ['Free build', () => load(-1)],
    ],
  )
}
function showTip() {
  if (sim) return
  if (level === free) {
    catalog()
    return
  }
  if (showHint) {
    toggleHint(false)
    toast('')
    return
  }
  modal('HINT', '<h2>' + level.title + '</h2><p>' + level.hint + '</p>', [
    [
      'Show placement',
      () => {
        view.home()
        toggleHint(true)
        toast('Drop your parts onto the gold shapes.')
      },
    ],
    [
      'Try solution',
      () => {
        const before = undoable()
        restore({ build: structuredClone(level.solution), links: level.links })
        commit(before)
        view.home()
        toast('Press Run to see how it works.')
      },
    ],
  ])
}
function catalog() {
  modal(
    'PARTS BIN',
    '<p>Select a part, then click in the scene to place it.</p>',
    Object.keys(parts).map((t) => [
      parts[t][0],
      () => {
        stop()
        page = Math.floor(Object.keys(parts).indexOf(t) / slots)
        pending = null
        arm(t)
      },
    ]),
    'puzzles',
  )
}
function toggleSound() {
  muted = !muted
  mute(muted)
  sprite($('sound'), muted ? 'mute' : 'speaker')
  save('mute', muted)
  sound('click')
}
function exportBuild() {
  const data = new Blob([JSON.stringify({ version: 1, index, ...state() })], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = 'contraption-' + (index === -1 ? 'machine' : index + 1) + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
function importBuild() {
  const f = document.createElement('input')
  f.type = 'file'
  f.accept = '.json'
  f.onchange = async () => {
    try {
      if (f.files[0].size > 100000) throw Error()
      const { version, index: i, build, links: saved } = JSON.parse(await f.files[0].text())
      const l = i === -1 ? free : levels[i]
      if (
        version !== 1 ||
        !Number.isInteger(i) ||
        !l ||
        !Array.isArray(build) ||
        build.length > 180 ||
        !Array.isArray(saved) ||
        saved.length > 180
      )
        throw Error()
      const left = { ...l.stock }
      for (const p of build) {
        if (
          !Object.hasOwn(left, p.type) ||
          --left[p.type] < 0 ||
          ![p.x, p.y, p.angle].every(Number.isFinite) ||
          Math.abs(p.x) > 12 ||
          p.y < -3 ||
          p.y > 17 ||
          p.z !== 0 ||
          Math.abs(p.angle) > 360 ||
          (p.length != null &&
            (!adjustable.includes(p.type) || !Number.isFinite(p.length) || p.length < 0.5 || p.length > 19))
        )
          throw Error()
      }
      if (
        saved.some(
          (link) =>
            !Array.isArray(link) ||
            link.length < 2 ||
            link.length > 180 ||
            link.some((k) => !Number.isInteger(k) || k < 0 || k >= build.length + l.fixed.length),
        )
      )
        throw Error()
      load(i)
      const before = undoable()
      restore({
        build: build.map(({ type, x, y, angle, length }) => ({ ...part(type, x, 0, angle, y), length })),
        links: i === -1 ? saved : l.links,
      })
      commit(before)
      toast('Machine loaded.')
    } catch {
      toast('That file is not a valid machine.')
    }
  }
  f.click()
}
function victory() {
  const time = wonAt.toFixed(2)
  done.add(index)
  save('done', [...done])
  stop()
  sound('win')
  modal(
    'PUZZLE SOLVED!',
    '<h2>' +
      level.title +
      '</h2><p>' +
      time +
      ' seconds &nbsp; • &nbsp; ' +
      done.size +
      ' of ' +
      levels.length +
      ' solved</p>',
    [
      [
        index === levels.length - 1 ? 'Choose puzzle' : 'Next puzzle',
        () => (index === levels.length - 1 ? puzzles() : load(index + 1)),
      ],
      ['Replay', run],
      ['Free build', () => load(-1)],
    ],
    '',
    'Back to machine',
  )
}
const handlers = {
  run,
  menu,
  levels: puzzles,
  objective: puzzles,
  prev: () => load(index <= 0 ? levels.length - 1 : index - 1),
  next: () => load(index + 1),
  hint: showTip,
  help,
  sound: toggleSound,
  select: () => {
    stop()
    deselect()
  },
  home: () => setFollow(false),
  camera: () => setFollow(!follow),
  zoomin: () => view.magnify(1.25),
  zoomout: () => view.magnify(0.8),
  undo: () => history(undo, redo),
  redo: () => history(redo, undo),
  left: () => {
    page--
    inventory()
  },
  right: () => {
    page++
    inventory()
  },
  reset: () => {
    const before = undoable()
    restore(null)
    commit(before)
    toggleHint(false)
    toast('Parts returned. Undo to bring them back.')
  },
  workshop: () => (level === free ? catalog() : load(-1)),
}
for (const [id, fn] of Object.entries(handlers))
  $(id).onclick = () => {
    sound('click', 0.36)
    fn()
  }
document.addEventListener('keydown', (e) => {
  unlock()
  if (panel.open || (e.repeat && e.key === ' ')) return
  const k = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z' || k === 'y') {
      e.preventDefault()
      if (k === 'y' || e.shiftKey) handlers.redo()
      else handlers.undo()
    }
    return
  }
  if (k === 'escape') {
    if (sim) stop()
    else if (drag) cancelDrag()
    else if (pending || item() || tether.length) deselect()
    else if (showHint) toggleHint(false)
    else menu()
  } else if (k === ' ') {
    e.preventDefault()
    run()
  } else if (k === 'f') handlers.camera()
  else if (k === '0') handlers.home()
  else if (k === '=' || k === '+') handlers.zoomin()
  else if (k === '-') handlers.zoomout()
  else if (k === '?') help()
  else if (!sim) {
    if (k === 'h') showTip()
    if (k === 'q') rotate(15)
    if (k === 'r' || k === 'e') rotate(-15)
    if (k === 'x') rotate(180)
    if (k === 'backspace' || k === 'delete') discard()
    if (k.startsWith('arrow')) {
      e.preventDefault()
      edit((p) => {
        p.x += k === 'arrowright' ? 0.25 : k === 'arrowleft' ? -0.25 : 0
        p.y += k === 'arrowup' ? 0.25 : k === 'arrowdown' ? -0.25 : 0
      })
    }
  }
})
let last = 0,
  reminded = false
function frame(t) {
  if (sim && !panel.open) {
    elapsed += Math.min((t - last) * 0.001, 0.12) * (slow ? 0.5 : 1)
    while (elapsed >= dt) {
      sim.step()
      elapsed -= dt
      if (sim.won && !wonAt) wonAt = sim.time
    }
    view.animate(sim, follow ? watch : -1)
    if (wonAt && sim.time > wonAt + 0.49) victory()
    else if (!wonAt && sim.time >= 8 && !reminded && level !== free) {
      reminded = true
      toast('Press Stop to adjust your machine, or use the bulb for a hint.', 5000)
    }
  } else if (!sim) reminded = false
  last = t
  view.draw()
  requestAnimationFrame(frame)
}
if (read('mute', false)) toggleSound()
await ready
load(read('current', 0))
view.draw()
$('loading').remove()
window.addEventListener('resize', inventory)
requestAnimationFrame(frame)
