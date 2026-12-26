import './library.css'
import { icon } from './icons.js'
import { sound } from './audio.js'
import { settingsFor } from './settings.js'

// Keep the bins independent of the tray order and saved part identifiers.
const bins = {
  Balls: 'ball steel bounce bowling basketball soccer beach eight baseball tennis golf superball',
  Construction: 'ramp tower plank wall bricks stone girder pipe logs hay crate block',
  Machines: 'spring seesaw belt rotor gear pulley jack weight magnet gate button trampoline',
  Props: 'bucket basket ballbox drum domino bell horn',
  Electricity: 'motor outlet switch battery solar dynamo relay striker lamp',
  Fireworks: 'candle match dynamite rocket bomb cannon',
  'Light & optics': 'magnifier flashlight laser mirror beamSplitter photocell lightCannon',
  'Wind & flight': 'fan balloon blimp bellows pinwheel glider parachute needle',
  Pinball: 'marble bumper flipper plunger rollover dropTarget ballReturn',
  Critters: 'clockMouse cheddar catapultCat mouseWheel mouseHouse',
  Kitchen: 'mixer egg skillet toast toaster kettle',
  Garden: 'rainCloud waterDrop waterWheel waterPump flowerPot',
  Transport: 'truck depot signal drawbridge freightLift',
  Factory: 'smelter sizer weighbridge ramPress brakeRoll',
  'Walls & floors': 'silverColumn yellowBrick timber reeds glass ice rubber',
  'Tubes & bends': 'tube elbow funnel halfPipe arch bankRamp',
  Billiards: 'cueBall stripeBall feltRail pocket poolCue boxingGlove',
  'Sparks & fuses': 'flint oilLamp detonator remoteBomb sparkler',
  'Power tools': 'drill vacuum powerSaw electromagnet',
  'Laser colors': 'greenLaser blueLaser redFilter greenFilter blueFilter prism',
  Pets: 'fishbowl baitFish curiousCat animalCage',
  Mechanisms: 'trapDoor springboard bikePump gravityPad',
  'Timers & more': 'eggTimer hopper metronome coffeeMaker coffeeDrop',
}

export function choosePart({ panel, parts, thumbnail, select }) {
  const entries = []
  const unfiled = new Set(Object.keys(parts))
  function file(group, id) {
    if (!unfiled.delete(id)) return
    const [title, , , , detail] = parts[id]
    const settings = settingsFor(id)
    const extra = settings.length ? ' Press P to tune.' : ''
    const terms = [id, settings.length ? 'tunable programmable' : '', ...settings.map((s) => s.label)]
      .join(' ')
      .toLowerCase()
    entries.push({ id, title, detail: detail + extra, group, terms })
  }
  for (const [group, keys] of Object.entries(bins)) {
    for (const key of keys.split(' ')) file(group, key)
  }
  for (const key of unfiled) file('Other', key)
  openLibrary(panel, entries, select, thumbnail)
}

export function choosePuzzle({ panel, levels, index, done, load }) {
  const entries = levels.map(({ title, goal, chapter }, id) => ({
    id,
    title,
    detail: goal,
    group: chapter || 'Workshop',
    solved: done.has(id),
    current: id === index,
  }))
  openLibrary(panel, entries, load)
}

function openLibrary(panel, entries, choose, thumbnail) {
  const puzzles = !thumbnail
  const pageSize = puzzles ? 9 : 12
  const title = puzzles ? 'CHOOSE A PUZZLE' : 'PARTS BIN'
  const groups = new Map()
  for (const item of entries) {
    if (!groups.has(item.group)) groups.set(item.group, [])
    groups.get(item.group).push(item)
  }
  const current = entries.find((item) => item.current)
  let group = (current || entries[0]).group
  let page = current ? Math.floor(groups.get(group).indexOf(current) / pageSize) : 0
  const count = (items) =>
    puzzles ? items.filter((item) => item.solved).length + '/' + items.length : items.length

  const root = document.createElement('div')
  root.className = 'library'
  root.innerHTML = `
    <div class="lib-heading">
      <h1>${title}</h1>
      <label><img src="${icon('search')}" alt="">
        <input type="search" autocomplete="off" aria-label="Search all ${puzzles ? 'puzzles' : 'parts'}"
          placeholder="${puzzles ? 'Title or number' : 'Find a part'}">
      </label>
    </div>
    <div class="lib-book">
      <div class="lib-tabs" role="group" aria-label="${puzzles ? 'Chapters' : 'Bins'}"></div>
      <select aria-label="${puzzles ? 'Chapter' : 'Bin'}">
        <option disabled value="">Search results</option>
      </select>
      <div class="lib-page">
        <div class="lib-steps">
          <button aria-label="Previous page"><img src="${icon('prev')}" alt=""></button>
          <span aria-live="polite"></span>
          <button aria-label="Next page"><img src="${icon('next')}" alt=""></button>
        </div>
        <div class="lib-grid ${puzzles ? 'lib-levels' : 'lib-parts'}"></div>
      </div>
    </div>
    <div class="lib-note"></div>
    <div class="lib-actions">
      <span>${count(entries)} ${puzzles ? 'solved' : 'parts'}</span>
      ${puzzles ? '<button class="lib-free">Free build</button>' : ''}
      <button class="lib-back">Back</button>
    </div>`
  const find = (selector) => root.querySelector(selector)
  const search = find('input')
  const tabs = find('.lib-tabs')
  const selector = find('select')
  const grid = find('.lib-grid')
  const note = find('.lib-note')
  const [prev, label, next] = find('.lib-steps').children
  const groupNames = [...groups.keys()]
  function close(id) {
    sound('click')
    panel.close()
    if (id !== undefined) choose(id)
  }
  find('.lib-back').onclick = () => close()
  if (puzzles) find('.lib-free').onclick = () => close(-1)

  function changeGroup(name, lastPage = false) {
    sound('click')
    group = name
    search.value = ''
    page = lastPage ? Math.ceil(groups.get(group).length / pageSize) - 1 : 0
    render()
  }
  for (const [name, items] of groups) {
    const button = document.createElement('button')
    button.textContent = name
    const counter = document.createElement('span')
    counter.textContent = count(items)
    button.append(counter)
    button.onclick = () => changeGroup(name)
    tabs.append(button)
    selector.add(new Option(name + '   (' + count(items) + ')', name))
  }
  selector.onchange = () => changeGroup(selector.value)
  search.oninput = () => {
    page = 0
    render()
  }
  search.onkeydown = (event) => {
    if (event.isComposing) return
    if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      grid.firstElementChild.click()
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      grid.firstElementChild.focus()
    }
  }

  function render() {
    const query = search.value.trim().toLowerCase()
    const results = query
      ? entries.filter(
          (item) =>
            item.title.toLowerCase().includes(query) ||
            item.group.toLowerCase().includes(query) ||
            (puzzles ? item.id + 1 === Number(query.replace(/^#/, '')) : item.terms.includes(query)),
        )
      : groups.get(group)
    const total = Math.ceil(results.length / pageSize)
    const active = groupNames.indexOf(group)
    selector.value = query ? '' : group
    for (const [i, tab] of [...tabs.children].entries()) {
      tab.setAttribute('aria-pressed', !query && active === i)
    }
    if (!query && panel.open) tabs.children[active].scrollIntoView({ block: 'nearest' })
    label.textContent =
      (query ? results.length + ' found' : group) + (total > 1 ? '  •  ' + (page + 1) + '/' + total : '')
    for (const [button, step] of [
      [prev, -1],
      [next, 1],
    ]) {
      const target = page + step
      const sameGroup = target >= 0 && target < total
      const adjacent = !query && groupNames[active + step]
      button.disabled = !sameGroup && !adjacent
      button.title = sameGroup ? 'Page ' + (target + 1) : adjacent || ''
      button.onclick = () => {
        if (sameGroup) {
          sound('click')
          page = target
          render()
        } else if (adjacent) changeGroup(adjacent, step < 0)
      }
    }

    const visible = results.slice(page * pageSize, (page + 1) * pageSize)
    grid.replaceChildren()
    grid.scrollTop = 0
    note.textContent =
      visible.find((item) => item.current)?.detail ||
      (puzzles ? 'Pick a puzzle to play.' : 'Pick a part, then place it in the workshop.')
    if (!visible.length) {
      const reset = document.createElement('button')
      reset.textContent = 'No matches. Clear search'
      reset.onclick = () => changeGroup(group)
      grid.append(reset)
    }
    for (const item of visible) {
      const button = document.createElement('button')
      button.title = item.detail
      button.setAttribute('aria-description', item.detail)
      if (puzzles) {
        const number = document.createElement('span')
        number.textContent = String(item.id + 1).padStart(2, '0')
        button.append(number, item.title)
        if (item.current) button.setAttribute('aria-current', 'true')
        if (item.solved) {
          const check = document.createElement('img')
          check.src = icon('solved')
          check.setAttribute('aria-label', 'Solved')
          check.setAttribute('role', 'img')
          button.append(check)
        }
      } else {
        const image = document.createElement('img')
        image.alt = ''
        image.src = thumbnail(item.id)
        button.append(image, item.title)
      }
      button.onmouseenter = button.onfocus = () => {
        note.textContent = item.detail
      }
      button.onclick = () => close(item.id)
      grid.append(button)
    }
  }
  root.onkeydown = (event) => {
    if (event.target === selector || event.target === search) return
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      const step = event.key === 'PageUp' ? prev : next
      if (!step.disabled) {
        step.click()
        grid.firstElementChild.focus()
      }
    } else if (event.key.startsWith('Arrow')) {
      const list = event.target.parentElement
      if (list !== grid && list !== tabs) return
      const columns = list === tabs ? 1 : getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const step = { ArrowDown: columns, ArrowUp: -columns, ArrowLeft: -1, ArrowRight: 1 }[event.key]
      event.preventDefault()
      const i = [...list.children].indexOf(event.target)
      list.children[i + step]?.focus()
    }
  }
  panel.replaceChildren(root)
  render()
  const initial = find('[aria-current]') || grid.firstElementChild
  initial.autofocus = true
  if (!panel.open) panel.showModal()
  tabs.children[groupNames.indexOf(group)].scrollIntoView({ block: 'nearest' })
  initial.focus()
}
