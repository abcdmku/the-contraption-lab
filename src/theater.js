import './theater.css'
import { sound, updateAudio } from './audio.js'
import { dt } from './physics.js'
import { icon } from './icons.js'
import { dynamic } from './parts.js'
import * as view from './view.js'
import { shows, findShow } from './demos/index.js'
import { Take } from './demos/playback.js'
import { directedShot } from './demos/direction.js'
import { stageEffects } from './demos/effects.js'

const $ = (id) => document.getElementById(id)
const clock = (seconds) => '0:' + String(seconds).padStart(2, '0')
const number = (index) => String(index + 1).padStart(2, '0')
const posters = {
  cascade: ['basketball', 'rollover', 'beach'],
  domino: ['bell', 'domino', 'bowling'],
  breakfast: ['egg', 'kettle', 'mixer'],
  bankshot: ['stripeBall', 'eight', 'cueBall'],
  spectrum: ['greenLaser', 'prism', 'blueLaser'],
  launch: ['sparkler', 'rocket', 'bomb'],
  gale: ['balloon', 'fan', 'pinwheel'],
  rescue: ['cheddar', 'clockMouse', 'curiousCat'],
}

function marquee(panel, play) {
  const root = document.createElement('div')
  root.className = 'marquee'
  root.innerHTML = `
    <h1>DEMO THEATER</h1>
    <div class="posters"></div>
    <div class="billing" aria-live="polite"></div>
    <div class="tickets">
      <button class="all-shows" autofocus><img src="${icon('play')}" alt="">Play all</button>
      <button class="back">Back</button>
    </div>`
  const note = root.querySelector('.billing')
  note.textContent = 'Pick a machine or play them all. Remix any one in the workshop.'
  const select = (i, all) => {
    panel.close()
    play(i, all)
  }
  shows.forEach((show, i) => {
    const ticket = document.createElement('button')
    ticket.className = 'ticket ' + show.id
    ticket.setAttribute('aria-label', 'Play ' + show.title)
    ticket.innerHTML = `
      <span class="poster">
        <span class="print">${posters[show.id].map((t) => '<img alt="" src="' + view.thumbnail(t) + '">').join('')}</span>
        <span class="serial">${number(i)}</span>
        <span class="runtime">${Math.ceil(show.duration)}s</span>
      </span>
      <span class="show-title">${show.title}</span>`
    ticket.onfocus = ticket.onpointerenter = () => {
      note.textContent = show.blurb
    }
    ticket.onclick = () => select(i, false)
    root.querySelector('.posters').append(ticket)
  })
  root.querySelector('.all-shows').onclick = () => select(0, true)
  root.querySelector('.back').onclick = () => panel.close()
  panel.replaceChildren(root)
  panel.showModal()
}

export function theater({ enter, restore, remix, toggleSound, isMuted }) {
  const panel = $('panel'),
    effects = stageEffects(),
    main = document.querySelector('main'),
    world = $('world'),
    slider = $('shuttle')
  let take,
    storedCamera,
    wasAqua,
    index,
    playingAll,
    paused,
    seeking,
    rebuilding = false,
    lastIcon,
    pending = null,
    fraction = 0,
    speed = 1,
    watch = -1,
    directed = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const gallery = () => marquee(panel, play)
  const ended = () => take.tick === take.end
  const active = () => !!take

  function screen(visible) {
    main.classList.toggle('screening', visible)
    view.stageLayer(effects.mesh, visible)
    $('bill').hidden = $('deck').hidden = !visible
    if (visible) {
      storedCamera = view.framing()
      wasAqua = world.classList.contains('aqua')
      enter()
    } else {
      delete world.dataset.stage
      world.classList.toggle('aqua', wasAqua)
      view.frameShot(storedCamera)
      restore()
    }
  }

  function leave(edit = false) {
    if (!take) return
    const show = take.show
    take.dispose()
    take = null
    screen(false)
    sound('stop')
    if (edit) remix(show)
    else $('demos').focus({ preventScroll: true })
  }

  function paint(alpha = 1, delta = 0) {
    if (watch >= 0) {
      const n = take.sim.nodes[watch],
        p = n?.body.translation()
      if (!n || n.spent || Math.abs(p.x) > 14 || p.y < -2 || p.y > 18) home()
    }
    if (directed) view.frameShot(directedShot(take.show, take.sim.time))
    effects.draw(take)
    view.animate(take.sim, watch, alpha, delta)
  }

  function play(i, all = false) {
    if (!take) screen(true)
    else take.dispose()
    index = (i + shows.length) % shows.length
    const show = shows[index]
    take = new Take(show, sound)
    playingAll = all
    paused = seeking = rebuilding = false
    pending = null
    fraction = 0
    watch = -1
    world.classList.toggle('aqua', !!show.aqua)
    world.dataset.stage = show.id
    $('feature').textContent = number(index) + '  /  ' + show.title
    slider.max = take.end
    view.home()
    view.setPieces(take.machine.build, take.machine)
    paint()
    sync()
    sound('run')
  }

  function sync() {
    const state = ended() ? 'Replay' : paused ? 'Play' : 'Pause'
    if (state !== lastIcon) {
      lastIcon = state
      $('pause').querySelector('img').src = icon(state === 'Pause' ? 'pause' : 'play')
      $('pause').title = state + ' demo (Space)'
      $('pause').setAttribute('aria-label', $('pause').title)
      $('pause').classList.toggle('ready', state !== 'Pause')
    }
    $('director').setAttribute('aria-pressed', directed)
    $('director').classList.toggle('on', directed)
    if (!seeking && pending === null) position(take.tick)
    if ($('cue').textContent !== take.caption) $('cue').textContent = take.caption
  }

  function position(tick) {
    slider.value = tick
    slider.style.setProperty('--played', (100 * tick) / take.end + '%')
    const endSeconds = Math.ceil(take.end * dt)
    const time = clock(tick === take.end ? endSeconds : Math.floor(tick * dt)) + ' / ' + clock(endSeconds)
    if ($('counter').textContent !== time) {
      $('counter').textContent = time
      slider.setAttribute('aria-valuetext', time)
    }
  }

  function manual() {
    directed = false
    watch = -1
    $('director').classList.remove('on')
    $('director').setAttribute('aria-pressed', false)
  }
  function home() {
    manual()
    view.home()
  }
  function follow(i) {
    const n = take.sim.nodes[i]
    if (!n || n.spent || !dynamic.includes(n.type)) return false
    manual()
    watch = i
    const { x, y } = n.body.translation()
    view.frameShot([x, y, 2.1, 0, 0.05])
    return true
  }
  function toggleCamera() {
    if (directed) home()
    else {
      directed = true
      watch = -1
      paint()
      sync()
    }
  }
  function pause() {
    if (ended()) return play(playingAll && index === shows.length - 1 ? 0 : index, playingAll)
    paused = !paused
    sync()
  }
  function changeSpeed() {
    speed = speed === 1 ? 0.5 : speed === 0.5 ? 2 : 1
    $('speed').textContent = speed + '×'
  }
  slider.oninput = () => {
    seeking = true
    position(slider.valueAsNumber)
  }
  function finishSeek() {
    if (!seeking || !take) return
    pending = slider.valueAsNumber
    seeking = false
    if (pending === take.end) paused = true
  }
  slider.onchange = slider.onpointercancel = slider.onlostpointercapture = slider.onblur = finishSeek
  window.addEventListener('pointerup', finishSeek)
  window.addEventListener('blur', finishSeek)

  function frame(delta) {
    try {
      const running = !panel.open && !seeking && !paused && pending === null
      updateAudio(running ? take.sim : null)
      if (panel.open || seeking) return
      if (pending !== null) {
        if (pending < take.tick) {
          take.rewind()
          rebuilding = true
        }
        fraction = 0
        if (!take.advance(pending, true, performance.now() + 12)) {
          if ($('cue').textContent !== 'Seeking…') $('cue').textContent = 'Seeking…'
          return
        }
        pending = null
        if (rebuilding) view.setPieces(take.machine.build, take.machine)
        rebuilding = false
        paint(1, 1)
      } else if (running) {
        fraction += (delta * speed) / dt
        const ticks = Math.floor(fraction)
        fraction -= ticks
        take.advance(take.tick + ticks)
        paint(ended() ? 1 : fraction, delta)
        if (ended()) {
          if (playingAll && index + 1 < shows.length) return play(index + 1, true)
          paused = true
          sound('bell')
        }
      } else return
      sync()
    } catch (error) {
      console.error('Demo stopped', error)
      leave()
    }
  }

  const actions = {
    shows: gallery,
    leave: () => leave(),
    before: () => play(index - 1, playingAll),
    after: () => play(index + 1, playingAll),
    restart: () => play(index, playingAll),
    pause,
    speed: changeSpeed,
    director: toggleCamera,
    'show-home': home,
    'show-sound': toggleSound,
    remix: () => leave(true),
  }
  for (const [id, action] of Object.entries(actions)) {
    $(id).onclick = () => {
      sound('click', 0.36)
      action()
    }
  }
  function key(e) {
    const k = e.key.toLowerCase()
    if (e.target === slider && k.startsWith('arrow')) {
      e.preventDefault()
      const direction = k === 'arrowup' || k === 'arrowright' ? 1 : -1
      slider.value = slider.valueAsNumber + direction * (e.shiftKey ? 1 : Math.round(1 / dt))
      position(slider.valueAsNumber)
      seeking = true
      finishSeek()
      return
    }
    const action = {
      escape: actions.leave,
      ' ': pause,
      arrowleft: actions.before,
      arrowright: actions.after,
      r: actions.restart,
      m: gallery,
      f: toggleCamera,
      0: home,
      '+': () => zoom(1.25),
      '=': () => zoom(1.25),
      '-': () => zoom(0.8),
    }[k]
    if (!action || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    if (!e.repeat) action()
  }
  function zoom(scale) {
    manual()
    view.magnify(scale)
  }

  function fromURL() {
    const url = new URL(location.href)
    const id = url.searchParams.get('demo')
    if (!id) return
    const show = findShow(id)
    if (show || id === 'all') {
      play(show ? shows.indexOf(show) : 0, id === 'all')
      // A deep link starts before the browser will allow Web Audio. The
      // speaker replays the opening, even if the last shot already fired.
      // Other controls unlock sound without changing the playhead.
      if (!isMuted() && !navigator.userActivation?.hasBeenActive) {
        const speaker = $('show-sound')
        const original = speaker.onclick
        const label = (text) => {
          speaker.title = text
          speaker.setAttribute('aria-label', text)
        }
        label('Replay with sound')
        speaker.classList.add('silent-start')
        function heard() {
          label('Toggle sound')
          speaker.classList.remove('silent-start')
          speaker.onclick = original
          window.removeEventListener('pointerdown', gesture)
          window.removeEventListener('keydown', gesture)
        }
        function gesture(e) {
          if (!speaker.contains(e.target)) heard()
        }
        speaker.onclick = () => {
          heard()
          if (take) play(index, playingAll)
        }
        window.addEventListener('pointerdown', gesture)
        window.addEventListener('keydown', gesture)
      }
    } else gallery()
    url.searchParams.delete('demo')
    history.replaceState(history.state, '', url)
  }
  const typeAt = (i) => take?.sim.nodes[i]?.type
  return { active, frame, gallery, key, manual, follow, fromURL, typeAt }
}
