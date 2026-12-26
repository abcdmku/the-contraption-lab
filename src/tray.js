export function trayIconScale([width, height]) {
  // Preview frames are 46 by 32. Compress the range of real sizes so a
  // marble is still legible and a long rail fits without clipping.
  const span = Math.max(width / 2.6, height / 1.8)
  return Math.max(0.48, Math.min(1, span ** 0.56))
}

// The tray grows across the board on desktop and up from the bottom on phones.
// Keep the short side of each cell large enough to pick up a part.
export function trayGrid(width, height, count, bottom, free) {
  if (bottom) {
    const capacity = Math.max(1, Math.floor(height / 58))
    const rows = Math.min(count, capacity)
    const columns = free ? Math.max(3, Math.floor(width / 56)) : Math.ceil(count / rows)
    return { columns, rows, expanded: capacity > 1 }
  }
  const capacity = Math.max(1, Math.floor(width / 76))
  const columns = Math.min(count, capacity)
  const rows = free ? Math.max(4, Math.floor(height / 76)) : Math.ceil(count / columns)
  return { columns, rows, expanded: capacity > 1 }
}

export function traySizer(panel, grip, read, save) {
  const bottom = () => getComputedStyle(panel).flexDirection === 'row'
  const key = (vertical) => (vertical ? 'tray-height' : 'tray-width')
  for (const vertical of [false, true]) {
    const saved = read(key(vertical), 0)
    if (Number.isFinite(saved) && saved > 0) panel.style.setProperty('--' + key(vertical), saved + 'px')
  }

  function limits() {
    const vertical = bottom()
    const style = getComputedStyle(panel)
    return {
      vertical,
      min: parseFloat(vertical ? style.minHeight : style.minWidth),
      max: parseFloat(vertical ? style.maxHeight : style.maxWidth),
      size: vertical ? panel.offsetHeight : panel.offsetWidth,
    }
  }
  function sync() {
    const { vertical, min, max, size } = limits()
    grip.setAttribute('aria-orientation', vertical ? 'horizontal' : 'vertical')
    grip.setAttribute('aria-valuemin', Math.round(min))
    grip.setAttribute('aria-valuemax', Math.round(max))
    grip.setAttribute('aria-valuenow', size)
  }
  new ResizeObserver(sync).observe(panel)
  sync()

  function set({ vertical, min, max }, value, persist) {
    const length = value <= Math.round(min) ? 0 : Math.min(max, Math.round(value))
    panel.style.setProperty('--' + key(vertical), length + 'px')
    if (persist) save(key(vertical), length)
  }
  grip.ondblclick = () => set(limits(), 0, true)
  grip.onkeydown = (e) => {
    const bounds = limits()
    const { vertical, size, max } = bounds
    const actions = {
      [vertical ? 'ArrowUp' : 'ArrowLeft']: size + 80,
      [vertical ? 'ArrowDown' : 'ArrowRight']: size - 80,
      Home: 0,
      End: max,
    }
    if (!Object.hasOwn(actions, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    set(bounds, actions[e.key], true)
  }
  function start(e) {
    const bounds = limits()
    const property = '--' + key(bounds.vertical)
    const before = panel.style.getPropertyValue(property)
    const axis = bounds.vertical ? 'clientY' : 'clientX'
    const origin = e[axis]
    grip.setPointerCapture(e.pointerId)
    return {
      mode: 'tray',
      id: e.pointerId,
      move(event, persist = false) {
        set(bounds, bounds.size + origin - event[axis], persist)
      },
      cancel() {
        panel.style.setProperty(property, before)
        if (grip.hasPointerCapture(e.pointerId)) grip.releasePointerCapture(e.pointerId)
      },
    }
  }
  return { start, bottom }
}
