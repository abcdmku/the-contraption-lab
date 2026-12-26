import { parts } from './parts.js'

// Idle inspection never captures a pointer or changes the selected part.
// Resolve the hit once the cursor settles, rather than raycasting on every move.
export function identify(canvas, partAt) {
  const label = document.createElement('div')
  label.className = 'part-note'
  label.role = 'tooltip'
  label.hidden = true
  const title = document.createElement('strong')
  const description = document.createElement('span')
  label.append(title, description)
  canvas.after(label)

  let timer
  function hide() {
    clearTimeout(timer)
    label.hidden = true
  }
  function show(type, x, y) {
    hide()
    if (!parts[type]) return
    title.textContent = parts[type][0]
    description.textContent = parts[type][4]
    label.hidden = false
    const b = canvas.getBoundingClientRect()
    const left = Math.min(b.width - label.offsetWidth - 6, x - b.left + 14)
    const above = y - b.top - label.offsetHeight - 18
    label.style.left = Math.max(6, left) + 'px'
    label.style.top =
      Math.max(4, above < 0 ? Math.min(b.height - label.offsetHeight - 5, y - b.top + 21) : above) + 'px'
    timer = setTimeout(hide, 4700)
  }

  canvas.addEventListener('pointermove', (e) => {
    hide()
    if (e.buttons || e.pointerType !== 'mouse') return
    const { clientX: x, clientY: y } = e
    timer = setTimeout(() => show(partAt(x, y), x, y), 260)
  })
  canvas.addEventListener('pointerleave', hide)
  canvas.addEventListener('wheel', hide)
  window.addEventListener('blur', hide)
  window.addEventListener('resize', hide)
  document.addEventListener('keydown', hide, true)
  document.addEventListener('pointerdown', hide, true)
  return { show, hide }
}
