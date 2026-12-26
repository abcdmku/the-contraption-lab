import '@fontsource/jersey-10/latin-400.css'
import './style.css'
import wordmark from './wordmark.png'
import * as view from './view.js'
import { parts, part, size, dynamic, adjustable, footprint, spheres } from './parts.js'
import { icon, stippling } from './icons.js'
import { trayCell, trayGrid, traySizer, trayIconScale } from './tray.js'
import { flipPart } from './orientation.js'
import { applySettings, settingsFor } from './settings.js'
import { Simulation, ready, dt } from './physics.js'
import { canLink, leads } from './connections.js'
import { snapPlacement, blockedBy } from './snap.js'
import { choosePuzzle, choosePart } from './library.js'
import { mute, unlock, sound, updateAudio, setVolumes } from './audio.js'
import { validateBuild, puzzleId } from './saves.js'
import { levels, free } from './levels.js'
import { theater } from './theater.js'
import { identify } from './identify.js'
import { findShow } from './demos/index.js'
import { machineFor } from './demos/playback.js'
const $ = (id) => document.getElementById(id)
const canvas = $('board'),
  panel = $('panel'),
  tray = $('shelf')
const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href = icon('hammer')
document.head.append(favicon)
$('objective').style.setProperty('--stippling', stippling())
$('tray-grip').style.setProperty('--grip-icon', 'url(' + icon('arrows-left-right') + ')')
function sprite(btn, name) {
  btn.innerHTML = '<img src="' + icon(name) + '" alt="">'
}
document.querySelectorAll('[data-icon]').forEach((btn) => sprite(btn, btn.dataset.icon))
document.querySelectorAll('button[title]').forEach((btn) => btn.setAttribute('aria-label', btn.title))
let index = 0,
  level,
  remix,
  items = [],
  links = [],
  cables = [],
  cuts = [],
  joining = false,
  undo = [],
  redo = [],
  firstPart = 0,
  slots = 5
let selected = -1,
  pending = null,
  drag = null,
  tether = [],
  sim = null,
  watch = -1,
  wonAt = 0,
  demo = null,
  elapsed = 0,
  slow = false
let touch = false,
  follow = false,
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
  } catch {
    toast('Browser storage full or unavailable. Use Save machine to keep a copy.', 5000)
  }
}
const drawer = traySizer($('tray'), $('tray-grip'), read, save)
const puzzleIds = levels.map(puzzleId)
function resolveIndex(value) {
  if (value === -1 || value === puzzleId(free)) return -1
  if (Number.isInteger(value) && levels[value]) return value
  const i = puzzleIds.indexOf(value)
  return i < 0 ? null : i
}
let recent = resolveIndex(read('recent', 0)) ?? 0
const completed = read('done', [])
const done = new Set(
  (Array.isArray(completed) ? completed : []).map(resolveIndex).filter((i) => i != null && i >= 0),
)
const vol = read('volumes', {})
const volume = {
  music: Number.isFinite(vol.music) ? vol.music : 45,
  effects: Number.isFinite(vol.effects) ? vol.effects : 80,
}
const routing = () => ({ links, cables, cuts })
const rebuild = () => view.setPieces(items, routing())
const state = () => ({ build: items.slice(level.fixed.length), ...routing() })
const workspace = () => (remix ? 'remix.' + remix.id : puzzleId(level))
const stateKey = () => 'machine.' + workspace()
const goalText = () => (remix ? remix.title + ' • Your remix' : level.goal)
const fileData = () => ({ version: 2, id: puzzleId(level), index, remix: remix?.id, ...state() })
const persist = () => save(stateKey(), fileData())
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
  cables = data?.cables ?? []
  cuts = data?.cuts ?? []
  joining = false
  items = [...level.fixed, ...(data?.build || [])]
  selected = -1
  pending = null
  tether = []
  rebuild()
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
function load(i, show = null) {
  if (sim) stop()
  else if ($('run').classList.contains('running')) resetView()
  panel.close()
  drag = null
  firstPart = 0
  watch = -1
  index = i === -1 ? -1 : (i + levels.length) % levels.length
  level = index === -1 ? free : levels[index]
  remix = show
  save('current', workspace())
  if (index >= 0) {
    recent = index
    save('recent', puzzleIds[index])
  }
  undo = []
  redo = []
  $('goal').textContent = goalText()
  $('objective').title = index === -1 ? 'Free build' : 'Puzzle ' + (index + 1) + ' • ' + level.title
  $('world').classList.toggle(
    'aqua',
    remix
      ? remix.aqua
      : [
          'Workshop',
          'Balancing Act',
          'Water Works',
          'Breakfast Club',
          'Wind Tunnel',
          'Light Show',
          'Clockwork Critters',
        ].includes(level.chapter),
  )
  $('workshop').classList.toggle('on', level === free)
  $('workshop').title = level === free ? 'Parts catalog' : 'Free build'
  $('workshop').setAttribute('aria-label', $('workshop').title)
  $('hint').title = level === free ? 'Parts catalog (H)' : 'Puzzle hint (H)'
  $('hint').setAttribute('aria-label', $('hint').title)
  view.home()
  toggleHint(false)
  toast('')
  const legacyKey = remix ? null : index === -1 ? 'sandbox' : index < 14 ? 'puzzle' + index : null
  const data = read(stateKey(), legacyKey ? read(legacyKey, null) : null)
  let clean
  if (data) {
    try {
      clean = validateBuild(data, level)
    } catch {
      toast('This save could not be loaded. Starting fresh.')
    }
  }
  restore(clean ?? (remix ? machineFor(remix) : null))
  if (remix)
    toast(
      clean
        ? 'Your saved remix. Use the disk menu to restore the original.'
        : 'Edit any part. This copy saves separately.',
    )
}
function available(t) {
  return level.stock[t] - items.slice(level.fixed.length).filter((p) => p.type === t).length
}
function turnPage(direction) {
  const pages = Math.ceil(Object.keys(level.stock).length / slots)
  firstPart = ((Math.floor(firstPart / slots) + direction + pages) % pages) * slots
  inventory()
}
function inventory(resizing = false) {
  if (!tray.clientWidth || !tray.clientHeight) return
  const types = Object.keys(level.stock)
  const bottom = drawer.bottom()
  const { columns, rows, expanded } = trayGrid(
    tray.clientWidth,
    tray.clientHeight,
    types.length,
    bottom,
    level === free,
  )
  if (
    resizing &&
    slots === columns * rows &&
    tray.style.getPropertyValue('--columns') === String(columns) &&
    $('tray').classList.contains('expanded') === expanded
  )
    return
  $('tray').classList.toggle('expanded', expanded)
  slots = rows * columns
  // Anchor on a part, since the page containing it changes while dragging.
  const page = Math.floor(firstPart / slots)
  const pages = Math.ceil(types.length / slots)
  $('pages').hidden = pages === 1
  $('page-number').textContent = page + 1 + ' / ' + pages
  tray.style.setProperty('--columns', columns)
  tray.style.setProperty('--rows', rows)
  tray.replaceChildren()
  for (const t of types.slice(page * slots, (page + 1) * slots)) {
    const btn = document.createElement('button')
    const n = available(t)
    btn.className = 'part'
    btn.dataset.type = t
    btn.style.setProperty('--icon-scale', trayIconScale(size(t)))
    btn.classList.toggle('on', pending === t)
    btn.disabled = n <= 0 || !!sim
    btn.title = parts[t][0] + ' • ' + parts[t][4]
    btn.setAttribute('aria-label', parts[t][0])
    btn.innerHTML = trayCell(t, parts[t][0], view.thumbnail(t), n)
    tray.append(btn)
  }
}
function context() {
  const c = $('context'),
    p = item()
  c.replaceChildren()
  c.hidden = !!drag || !!sim || !p
  view.mark(p, drag?.mode === 'piece', p && blockedBy(p, items))
  if (c.hidden) return
  const label = document.createElement('span')
  label.className = 'name'
  label.textContent = parts[p.type][0] + (!spheres.includes(p.type) ? '  ' + p.angle + '°' : '')
  c.append(label)
  function action(name, title, fn) {
    const btn = document.createElement('button')
    sprite(btn, name)
    btn.title = title
    btn.setAttribute('aria-label', title)
    btn.onclick = fn
    c.append(btn)
  }
  c.classList.toggle('touch', touch)
  c.classList.toggle('raise', p.y < 3.4)
  if (touch) {
    for (const [dir, x, y] of [
      ['left', -1, 0],
      ['up', 0, 1],
      ['down', 0, -1],
      ['right', 1, 0],
    ]) {
      action('arrow-' + dir, 'Nudge ' + dir, () =>
        edit((p) => {
          p.x += x * 0.25
          p.y += y * 0.25
        }),
      )
    }
  }
  if (!spheres.includes(p.type)) {
    action('arrow-counter-clockwise', 'Rotate left (Q)', () => rotate(15))
    action('arrow-clockwise', 'Rotate right (R)', () => rotate(-15))
    action('arrows-left-right', 'Flip horizontally (X)', flip)
    c.lastElementChild.setAttribute('aria-pressed', !!p.flipped)
    c.lastElementChild.classList.toggle('on', !!p.flipped)
  }
  if (adjustable.includes(p.type)) {
    for (const s of [-1, 1])
      action(s < 0 ? 'minus' : 'plus', s < 0 ? 'Shorten' : 'Lengthen', () =>
        edit((p) => (p.length = clamp(snap((p.length || size(p.type)[0]) + 0.5 * s), 0.5, 19))),
      )
  }
  if (level === free) {
    if (settingsFor(p.type).length) action('settings', 'Tune part (P)', tunePart)
    action('copy', 'Duplicate part (D)', duplicate)
    if (Object.keys(parts).some((t) => canLink(p.type, t)))
      action('plug', 'Connect wire or drive belt (C)', () => startRope(true))
    action('link', 'Tie a rope (T)', () => startRope(false))
    if (
      links.some((l) => l.includes(selected)) ||
      leads(items, routing()).some((l) => l.from === selected || l.to === selected)
    )
      action('scissors', 'Disconnect this part', detach)
  }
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
  view.previewLead(items, [])
  toast('')
  refresh()
}
function detach() {
  const before = undoable()
  links = links.filter((l) => !l.includes(selected))
  for (const { from, to } of leads(items, routing())) {
    if (from === selected || to === selected) cuts.push([from, to])
  }
  cables = cables.filter(([a, b]) => a !== selected && b !== selected)
  rebuild()
  commit(before)
  sound('switch')
  toast('Disconnected. Use the plug to reconnect.')
}
function startRope(cable = false) {
  if (!item() || level !== free || drag || sim) return
  joining = cable
  tether = [selected]
  selected = -1
  refresh()
  view.previewLead(items, tether, null, joining)
  toast(
    cable
      ? 'Click a green socket to connect, or a red one to remove a lead. Esc cancels.'
      : 'Click pulleys to route the rope, then click the other end. Esc cancels.',
    10000,
  )
}
const pairMatch = (x, y, i, j) => (x === i && y === j) || (x === j && y === i)
function tie(i) {
  const from = tether[0]
  if (i < 0) {
    toast('Click a part to finish the connection. Esc cancels.')
    return
  }
  const tieHere = !joining && tether.length > 1 && i === tether.at(-1)
  if (tether.includes(i) && !tieHere) {
    toast('Pick a different part. Esc cancels.')
    return
  }
  const before = undoable()
  let note
  if (joining) {
    const pair = canLink(items[from].type, items[i].type)
    if (!pair) {
      const matches = Object.keys(parts)
        .filter((t) => canLink(items[from].type, t))
        .map((t) => parts[t][0])
      toast('Connect ' + parts[items[from].type][0] + ' to ' + matches.join(', ') + '.', 4800)
      return
    }
    const identical = ([x, y]) => pairMatch(x, y, from, i)
    const existing = leads(items, routing()).some((e) => identical([e.from, e.to]))
    if (!existing && cables.length >= 2048) {
      toast('No more spare leads.')
      return
    }
    cuts = cuts.filter((c) => !identical(c))
    cables = cables.filter((c) => !identical(c))
    if (existing) {
      cuts.push([from, i])
      note = 'Connection removed.'
    } else {
      cables.push(pair.reverse ? [i, from, pair.kind] : [from, i, pair.kind])
      note = pair.kind === 'wire' ? 'Wire attached.' : 'Drive belt attached.'
    }
  } else {
    if (items[i].type === 'pulley' && !tieHere) {
      tether.push(i)
      view.previewLead(items, tether)
      toast('Click the next part, or click this pulley again to tie here.')
      return
    }
    if (![from, i].some((k) => dynamic.includes(items[k].type))) {
      toast('One end of the rope needs a moving part.')
      return
    }
    const path = tieHere ? [...tether] : [...tether, i]
    if (links.length >= 180 || links.reduce((n, row) => n + row.length - 1, path.length - 1) > 2048) {
      toast('Out of rope.')
      return
    }
    if (
      links.some(
        (row) =>
          row.length === path.length &&
          [row, [...row].reverse()].some((r) => r.every((j, k) => path[k] === j)),
      )
    ) {
      toast('That rope is already attached.')
      return
    }
    links.push(path)
    note = 'Rope tied.'
  }
  tether = []
  joining = false
  rebuild()
  sound('switch')
  commit(before)
  toast(note)
}
function discard() {
  if (!item() || sim || drag) return
  const before = undoable()
  items.splice(selected, 1)
  const remap = (list) =>
    list
      .filter(([a, b]) => a !== selected && b !== selected)
      .map((row) => row.map((x, k) => (k < 2 && x > selected ? x - 1 : x)))
  cables = remap(cables)
  cuts = remap(cuts)
  links = links
    .filter((link) => !link.includes(selected))
    .map((link) => link.map((i) => (i > selected ? i - 1 : i)))
  selected = -1
  rebuild()
  commit(before)
  sound('drop')
}
function duplicate() {
  if (level !== free || !item() || sim || drag) return
  if (items.length >= 180) return toast('The workbench is full.')
  const before = undoable()
  const source = item()
  const [w, h] = footprint(source)
  const copy = { ...source }
  const dx = Math.ceil(w * 4) / 4 + 0.25
  const dy = Math.ceil(h * 4) / 4 + 0.25
  for (const [x, y] of [
    [dx, 0],
    [-dx, 0],
    [0, dy],
    [0, -dy],
    [dx, dy],
    [-dx, -dy],
  ]) {
    copy.x = source.x + x
    copy.y = source.y + y
    inside(copy)
    if (Math.hypot(copy.x - source.x, copy.y - source.y) < 0.24 || blockedBy(copy, items)) continue
    selected = items.length
    items.push(copy)
    rebuild()
    commit(before)
    sound('drop')
    return
  }
  toast('Make room beside this part first.')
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
function flip() {
  if (item() && !spheres.includes(item().type)) edit(flipPart)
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
  if (pending) firstPart = Object.keys(level.stock).indexOf(t)
  tether = []
  view.previewLead(items, [])
  refresh()
  toast(pending ? parts[t][0] + ' • ' + parts[t][4] : '')
}
function overBoard(e, element = canvas) {
  const b = element.getBoundingClientRect()
  return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom
}
function create(t, e) {
  if (!available(t) || items.length >= 180) {
    drag = null
    toast('The parts bin is empty.')
    return
  }
  drag = {
    mode: 'piece',
    id: e.pointerId,
    before: undoable(),
    fresh: true,
    x: e.clientX,
    y: e.clientY,
    dx: 0,
    dy: 0,
  }
  selected = items.length
  items.push(part(t))
  pending = null
  tether = []
  rebuild()
  movePiece(e)
  context()
}
function movePiece(e) {
  const point = view.toBoard(e.clientX, e.clientY),
    p = item()
  p.x = snap(point.x + drag.dx)
  p.y = snap(point.y + drag.dy - size(p.type)[1] / 2)
  inside(p)
  drag.moved = true
  if (!e.altKey) {
    const target =
      showHint &&
      level.solution?.find(
        (a) =>
          a.type === p.type &&
          Math.hypot(a.x - p.x, a.y - p.y) < 0.6 &&
          !items.some((o) => o !== p && o.type === a.type && Math.hypot(a.x - o.x, a.y - o.y) < 0.01),
      )
    if (target) {
      delete p.flipped
      delete p.length
      Object.assign(p, target)
    } else if (level === free) Object.assign(p, snapPlacement(p, items) ?? {})
  }
  view.arrange(items)
  view.mark(p, true, blockedBy(p, items))
}
function cancelDrag() {
  $('tray').classList.remove('return')
  if (!drag) return
  if (drag.mode === 'tray') drag.cancel()
  const before = drag.before
  drag = null
  if (before) restore(before)
}
function pointDown(e) {
  unlock()
  touch = e.pointerType === 'touch'
  if (drag?.mode === 'tray') return
  if (e.target === $('tray-grip') && !panel.open && !drag && e.button === 0) {
    e.preventDefault()
    drag = drawer.start(e)
    return
  }
  if (
    !panel.open &&
    touch &&
    e.target === canvas &&
    drag &&
    drag.mode !== 'pinch' &&
    drag.id !== e.pointerId
  ) {
    if (cinema.active()) cinema.manual()
    const first = drag
    cancelDrag()
    canvas.setPointerCapture(e.pointerId)
    drag = {
      mode: 'pinch',
      points: new Map([
        [first.id, { x: first.x, y: first.y }],
        [e.pointerId, { x: e.clientX, y: e.clientY }],
      ]),
    }
    return
  }
  if (panel.open || drag) return
  const btn = e.target.closest('#shelf .part')
  if (!btn && e.target !== canvas) return
  if (document.activeElement === $('tray-grip')) $('tray-grip').blur()
  e.preventDefault()
  document.body.setPointerCapture(e.pointerId)
  const x = e.clientX,
    y = e.clientY
  if (btn && !btn.disabled && e.button === 0) {
    drag = { mode: 'inventory', x, y, id: e.pointerId, type: btn.dataset.type }
    sound('pick')
    toast('')
    return
  }
  if (e.target !== canvas) return
  const i = view.pick(x, y, touch ? 20 : 0)
  if (cinema.active()) {
    if (e.button === 0 && !e.shiftKey && cinema.follow(i)) return
    if (touch && i >= 0) inspection.show(cinema.typeAt(i), x, y)
    drag = { mode: e.button === 1 || e.shiftKey ? 'pan' : 'orbit', x, y, id: e.pointerId }
    return
  }
  if (e.button === 2 || (e.altKey && !pending && !movable(i)))
    drag = { mode: 'orbit', x, y, id: e.pointerId }
  else if (e.button === 1 || e.shiftKey) drag = { mode: 'pan', x, y, id: e.pointerId }
  else if (sim) {
    if (i >= 0 && dynamic.includes(sim.nodes[i].type)) setFollow(true, i)
    else {
      if (touch && i >= 0) inspection.show(sim.nodes[i]?.type, x, y)
      drag = { mode: 'orbit', x, y, id: e.pointerId }
    }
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
      toast(parts[items[i].type][0] + '  /  ' + parts[items[i].type][4], 2800)
    }
    drag = { mode: 'pan', x, y, id: e.pointerId }
  }
}
function pointMove(e) {
  if (tether.length && !drag && !sim && e.target === canvas) {
    const tail = view.toBoard(e.clientX, e.clientY)
    tail.z = 1
    view.previewLead(items, tether, tail, joining)
    return
  }
  if (drag?.mode === 'pinch' && drag.points.has(e.pointerId)) {
    const [a, b] = [...drag.points.values()]
    const last = Math.hypot(b.x - a.x, b.y - a.y),
      p = drag.points.get(e.pointerId)
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    if (last > 5) view.magnify(Math.hypot(b.x - a.x, b.y - a.y) / last, (a.x + b.x) / 2, (a.y + b.y) / 2)
    view.orbit(dx * 0.5, dy * 0.5)
    return
  }
  if (!drag || e.pointerId !== drag.id) return
  if (drag.mode === 'tray') drag.move(e)
  else if (drag.mode === 'inventory') {
    if (overBoard(e)) create(drag.type, e)
  } else if (drag.mode === 'piece') {
    if (!drag.fresh && !drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < (touch ? 10 : 3))
      return
    $('tray').classList.toggle('return', !drag.fresh && overBoard(e, $('tray')))
    movePiece(e)
  } else {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (cinema.active() && (dx || dy)) cinema.manual()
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
  if (d.mode === 'tray') d.move(e, true)
  if (d.mode === 'inventory' && overBoard(e)) {
    create(d.type, e)
    if (drag) pointUp(e)
    return
  }
  drag = null
  if (d.mode === 'inventory') arm(d.type)
  if (d.mode !== 'piece') return
  $('tray').classList.remove('return')
  if (!overBoard(e)) {
    const i = selected
    restore(d.before)
    if (!d.fresh && overBoard(e, $('tray'))) {
      selected = i
      discard()
    }
    return
  }
  view.arrange(items)
  sound('drop')
  const blocked = blockedBy(item(), items)
  toast(blocked ? 'Overlaps ' + parts[blocked.type][0] + '. Adjust the position or angle.' : '')
  commit(d.before)
}
document.addEventListener('pointerdown', pointDown)
document.addEventListener('pointermove', pointMove)
document.addEventListener('pointerup', pointUp)
document.addEventListener('pointercancel', (e) => {
  if (drag?.mode !== 'tray' || drag.id === e.pointerId) cancelDrag()
})
$('tray-grip').onlostpointercapture = (e) => {
  if (drag?.mode === 'tray' && drag.id === e.pointerId) cancelDrag()
}
window.addEventListener('blur', cancelDrag)
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  e.preventDefault()
  if (cinema.active()) cinema.manual()
  view.magnify(Math.exp(-e.deltaY * 0.0013), e.clientX, e.clientY)
}
let scrollDistance = 0,
  lastScroll = 0
tray.onwheel = (e) => {
  if (level === free) {
    e.preventDefault()
    const now = performance.now()
    if (now - lastScroll > 180 || scrollDistance * e.deltaY < 0) scrollDistance = 0
    lastScroll = now
    scrollDistance += e.deltaY * (e.deltaMode ? 32 : 1)
    if (Math.abs(scrollDistance) < 76) return
    turnPage(Math.sign(scrollDistance))
    scrollDistance = 0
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
  resetView()
}
function resetView() {
  toast('')
  if (demo) {
    const previous = demo
    demo = null
    restore(previous)
  }
  if (follow) view.home()
  rebuild()
  $('goal').textContent = goalText()
  view.hint(showHint ? level.solution : [])
  $('run').classList.remove('running')
  sprite($('run').firstElementChild, 'play')
  $('run').lastElementChild.textContent = 'RUN'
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
  if (level !== free) {
    const conflict = items.findIndex((p, i) => movable(i) && blockedBy(p, items))
    if (conflict >= 0) {
      selected = conflict
      pending = null
      refresh()
      toast(
        'Move the red outlined ' +
          parts[item().type][0] +
          ' clear of the ' +
          parts[blockedBy(item(), items).type][0] +
          '.',
      )
      return
    }
  }
  if (follow) setFollow(true)
  deselect()
  view.hint([])
  sim = new Simulation(items, { ...level, ...routing() }, sound)
  elapsed = 0
  wonAt = 0
  if (follow) view.follow(items[watch])
  $('run').classList.add('running')
  sprite($('run').firstElementChild, 'stop')
  $('run').lastElementChild.textContent = 'STOP'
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
function tunePart() {
  const p = item()
  if (drag || sim || !p || level !== free) return
  const controls = settingsFor(p.type)
  if (!controls.length) return
  const values = {}
  modal(
    parts[p.type][0].toUpperCase(),
    '<div class="mix settings"></div>',
    [
      ['Apply', () => edit((piece) => applySettings(piece, values))],
      ['Reset to defaults', () => edit((piece) => applySettings(piece, {}))],
    ],
    '',
    'Cancel',
  )
  for (const { key, label, initial, min, max, step, unit } of controls) {
    const row = document.createElement('label')
    row.innerHTML = label + '<input type="range"><output></output>'
    const slider = row.querySelector('input'),
      output = row.querySelector('output')
    slider.setAttribute('aria-label', label)
    Object.assign(slider, { min, max, step, value: p[key] ?? initial })
    slider.oninput = () => {
      values[key] = slider.valueAsNumber
      output.value = unit === '%' ? Math.round(values[key] * 100) + '%' : values[key] + ' s'
      slider.setAttribute('aria-valuetext', output.value)
    }
    slider.oninput()
    panel.querySelector('.settings').append(row)
  }
  panel.querySelector('input').focus()
}
function menu() {
  modal(
    `<img class="wordmark" src="${wordmark}" alt="The Contraption Lab">`,
    '<h2>' +
      (remix ? goalText() : index === -1 ? 'Free build' : 'Puzzle ' + (index + 1) + ' • ' + level.title) +
      '</h2><p>' +
      done.size +
      ' of ' +
      levels.length +
      ' puzzles solved</p>',
    [
      ['Puzzles', puzzles],
      ['Demo Theater', cinema.gallery],
      ['Free build', () => load(-1)],
      ...(remix
        ? [
            [
              'Restore original',
              () => {
                stop()
                const before = undoable()
                restore(machineFor(remix))
                commit(before)
                toast('Original restored. Undo to bring back your changes.')
              },
            ],
          ]
        : []),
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
  const mix = document.createElement('div')
  mix.className = 'mix'
  for (const [key, title] of [
    ['music', 'Music'],
    ['effects', 'Effects'],
  ]) {
    const label = document.createElement('label')
    label.innerHTML =
      title + ' <input type="range" min="0" max="100" aria-label="' + title + ' volume"><output></output>'
    const input = label.querySelector('input'),
      out = label.querySelector('output')
    input.value = volume[key]
    out.value = input.value + '%'
    input.oninput = () => {
      volume[key] = input.valueAsNumber
      out.value = input.value + '%'
      setVolumes(volume.music / 100, volume.effects / 100)
      save('volumes', volume)
    }
    input.onchange = () => {
      if (key === 'effects') sound('bell')
    }
    mix.append(label)
  }
  panel.querySelector('.choices').before(mix)
}
function puzzles() {
  choosePuzzle({ panel, levels, index, done, load })
}
function help() {
  modal(
    'HOW TO PLAY',
    '<div class="info"><p>Drag parts from the tray into the scene or tap a part and then tap its destination. You can move the parts you add. The starting pieces stay put until you press Run.</p><p>Drag the gold handle to reveal more parts. Double-click it to reset. Point at any part on the board to see its name and how it works.</p><p>Press M for Demo Theater. Click a moving part to follow it. Remix opens a separate copy you can edit and save.</p><p>Turn a part with Q or R. Press X to mirror it left to right. In Free Build press P on a ball, timer or machine to tune it. Use the arrow keys to nudge it, or Delete to put it back.</p><p>Press Space to run or stop. The bulb reveals a hint. In free build the bulb opens the parts catalog. Select a part and use the plug (C) to add or remove a wire or belt. Use the chain (T) to tie a rope. Scissors detach all links. Hold Alt while placing to skip surface snapping.</p><p>Drag empty space to pan. Right-drag to orbit. Scroll to zoom. On touchscreens, drag with two fingers to orbit or pinch to zoom.</p><p>Turn on the movie camera to follow a moving part. Click another moving part to switch the view. The target resets the camera.</p></div>',
    [
      ['Puzzles', puzzles],
      ['Free build', () => load(-1)],
    ],
  )
}
function watchSolution() {
  if (!demo) demo = undoable()
  restore({ build: structuredClone(level.solution) })
  view.home()
  run()
  toast('Demonstration. Stop to return to your machine.')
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
    ['Watch solution', watchSolution],
  ])
}
function catalog() {
  choosePart({
    panel,
    parts,
    thumbnail: view.thumbnail,
    select(t) {
      stop()
      pending = null
      arm(t)
    },
  })
}
function toggleSound() {
  muted = !muted
  mute(muted)
  sprite($('sound'), muted ? 'mute' : 'speaker')
  sprite($('show-sound'), muted ? 'mute' : 'speaker')
  save('mute', muted)
  sound('click')
}
function exportBuild() {
  const data = new Blob([JSON.stringify(fileData())], { type: 'application/json' })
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
      if (!f.files.length) return
      if (f.files[0].size > 524288) throw Error()
      const data = JSON.parse(await f.files[0].text())
      const i = resolveIndex(data.version === 2 ? data.id : data.index)
      if (i == null || ![1, 2].includes(data.version)) throw Error()
      const clean = validateBuild(data, i === -1 ? free : levels[i])
      const destination = i === -1 ? (findShow(data.remix) ?? remix) : null
      if (data.remix != null && destination?.id !== data.remix) throw Error()
      load(i, destination)
      const before = undoable()
      restore(clean)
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
  if (!demo) {
    done.add(index)
    save(
      'done',
      [...done].map((i) => puzzleIds[i]),
    )
  }
  // Keep the final pose under the dialog. Rebuild only on returning to the editor.
  sim.dispose()
  sim = null
  wonAt = 0
  panel.addEventListener(
    'close',
    () => {
      if (!sim && $('run').classList.contains('running')) resetView()
    },
    { once: true },
  )
  if (demo) {
    modal(
      'DEMONSTRATION',
      '<h2>' +
        level.title +
        '</h2><p>Try building it yourself. Your machine is ready where you left it.</p>',
      [
        [
          'Show placement',
          () => {
            resetView()
            view.home()
            toggleHint(true)
          },
        ],
        ['Watch again', watchSolution],
      ],
      '',
      'Back to machine',
    )
    return
  }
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
      [
        'Replay',
        () => {
          resetView()
          run()
        },
      ],
      ['Free build', () => load(-1)],
    ],
    '',
    'Back to machine',
  )
}
const cinema = theater({
  toggleSound,
  isMuted: () => muted,
  enter() {
    cancelDrag()
    deselect()
    view.hint([])
  },
  restore() {
    cancelDrag()
    rebuild()
    if (sim) view.animate(sim, follow ? watch : -1, elapsed / dt, 0)
    else view.hint(showHint ? level.solution : [])
    refresh()
  },
  remix: (show) => load(-1, show),
})
const handlers = {
  run,
  menu,
  demos: cinema.gallery,
  levels: puzzles,
  objective: puzzles,
  prev: () => load(index === -1 ? recent : index === 0 ? levels.length - 1 : index - 1),
  next: () => load(index === -1 ? recent : index + 1),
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
  left: () => turnPage(-1),
  right: () => turnPage(1),
  reset: () => {
    const before = undoable()
    restore(null)
    commit(before)
    toggleHint(false)
    toast('Parts returned. Undo to bring them back.')
  },
  workshop: () => (level === free ? catalog() : load(-1)),
}
const inspection = identify(canvas, (x, y) => {
  if (panel.open || drag || tether.length || pending) return
  const i = view.pick(x, y)
  return cinema.active() ? cinema.typeAt(i) : (sim?.nodes ?? items)[i]?.type
})
for (const [id, fn] of Object.entries(handlers))
  $(id).onclick = () => {
    sound('click', 0.36)
    fn()
  }
document.addEventListener('keydown', (e) => {
  unlock()
  if (panel.open || (e.repeat && e.key === ' ')) return
  const k = e.key.toLowerCase()
  if (cinema.active()) return cinema.key(e)
  if (k === 'm' && !e.ctrlKey && !e.metaKey && !drag) return cinema.gallery()
  if (drag?.mode === 'tray') {
    if (k === 'escape') cancelDrag()
    return
  }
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
    if (k === 'h' && !drag) showTip()
    if (k === 'c' && item() && Object.keys(parts).some((t) => canLink(item().type, t))) startRope(true)
    if (k === 't') startRope(false)
    if (k === 'd' && !e.repeat) duplicate()
    if (k === 'p' && !e.repeat) tunePart()
    if (k === 'q') rotate(15)
    if (k === 'r' || k === 'e') rotate(-15)
    if (k === 'x' && !e.repeat) flip()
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
  requestAnimationFrame(frame)
  const delta = Math.min(0.12, (t - last) * 0.001)
  if (cinema.active()) {
    cinema.frame(delta)
    last = t
    view.draw()
    return
  }
  updateAudio(sim && !panel.open ? sim : null)
  if (sim && !panel.open) {
    try {
      elapsed += Math.min((t - last) * 0.001, 0.12) * (slow ? 0.5 : 1)
      while (elapsed >= dt) {
        sim.step(elapsed < 2 * dt)
        elapsed -= dt
        if (sim.won && !wonAt) wonAt = sim.time
      }
      if (level.count > 1) {
        const text = level.goal + '  (' + (sim.progress ?? 0) + '/' + level.count + ')'
        if ($('goal').textContent !== text) $('goal').textContent = text
      }
      view.animate(sim, follow ? watch : -1, elapsed / dt, delta)
      if (wonAt && sim.time > wonAt + (level.win === 'power' ? 1.85 : 0.8)) victory()
      else if (!wonAt && sim.time >= 12 && !reminded && level !== free) {
        reminded = true
        toast('Press Stop to adjust your machine, or use the bulb for a hint.', 5000)
      }
    } catch (error) {
      console.error('Machine stopped', error)
      stop()
      toast('Machine stopped unexpectedly. Your build is still here.')
    }
  } else if (!sim) reminded = false
  last = t
  view.draw()
}
if (read('mute', false)) toggleSound()
setVolumes(volume.music / 100, volume.effects / 100)
await ready
const current = read('current', 0)
const savedRemix = typeof current === 'string' && current.startsWith('remix.') && findShow(current.slice(6))
if (savedRemix) load(-1, savedRemix)
else load(resolveIndex(current) ?? 0)
cinema.fromURL()
view.draw()
$('loading').remove()
new ResizeObserver(() => inventory(true)).observe(tray)
requestAnimationFrame(frame)
