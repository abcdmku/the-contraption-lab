// Draw on a common 64-unit grid. Supersampling keeps diagonals smooth at any rail size.
const icons = new Map()
export function icon(name) {
  if (icons.has(name)) return icons.get(name)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 192
  const g = canvas.getContext('2d')
  g.scale(3, 3)
  g.lineCap = g.lineJoin = 'round'
  const ink = '#121836',
    shine = '#ffffff',
    red = '#f33921'
  function grad(y, end, ...stops) {
    const v = g.createLinearGradient(0, y, 0, end)
    stops.forEach((c, i) => v.addColorStop(i / (stops.length - 1), c))
    return v
  }
  const steel = grad(5, 56, '#fff', '#d5f4ff', '#8da7cb', '#435882')
  const blue = grad(6, 56, '#94f5ff', '#1d9fff', '#165aeb', '#172987')
  const brass = grad(16, 56, '#fffbc6', '#ffdf39', '#ffad0a', '#e56a08')
  const path = (p, fill, stroke = ink, w = 2.8) => {
    if (typeof p === 'string') p = new Path2D(p)
    if (fill) {
      g.fillStyle = fill
      g.fill(p)
    }
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = w
      g.stroke(p)
    }
  }
  const line = (p, color = shine, w = 2) => path(p, null, color, w)
  function box(x, y, w, h, r, ...paint) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    path(p, ...paint)
  }
  function dot(x, y, r, ...paint) {
    const p = new Path2D()
    p.arc(x, y, r, 0, Math.PI * 2)
    path(p, ...paint)
  }
  switch (name) {
    case 'disk':
      path('M8 6H47L57 16V55Q57 59 53 59H10Q6 59 6 55V10Q6 6 8 6Z', blue)
      line('M9 52V10H13')
      box(17, 6, 28, 20, 1.5, steel, ink, 2)
      box(34, 9, 7, 14, 1, ink, null)
      box(13, 32, 37, 27, 2, '#fffff1', ink, 2.3)
      box(14, 33, 35, 6, 1, red, null)
      line('M19 45H44M19 51H38', '#517ab1', 2.2)
      break
    case 'bulb':
      for (let i = -3; i <= 3; i++) {
        g.save()
        g.translate(32, 27)
        g.rotate(i * 0.62)
        line('M0 -22V-26', ink, 3.8)
        line('M0 -22V-26', '#fff8bc', 1.4)
        g.restore()
      }
      box(27, 50, 10, 10, 4, ink)
      path(
        'M23 45C23 37 15 37 15 26A17 17 0 0 1 49 26C49 37 41 37 41 45Z',
        grad(10, 43, '#fffffa', '#fff89b', '#ffdf24', '#ff9410'),
      )
      line('M29 43L26 28L32 32L38 28L35 43', '#ab5610', 2.3)
      line('M21 24Q22 17 30 15', shine, 4)
      box(23, 44, 18, 12, 3, grad(44, 56, '#fff', '#a9c9ef', '#425b85'))
      line('M24 50L40 48M25 54L40 52', ink, 1.7)
      break
    case 'broom':
      g.translate(32, 32)
      g.rotate(-0.76)
      g.translate(-32, -32)
      box(28, -4, 8, 42, 4, '#b64417')
      line('M31 0V28', '#ffbf63', 2.5)
      path('M22 35Q33 26 42 35Q43 47 51 54Q38 62 14 58Q21 47 22 35Z', brass)
      line('M21 56L26 45M28 56L30 44M36 56L35 45M44 54L40 44', '#98430c', 1.9)
      line('M19 54L24 43M32 54V45', '#fff78c', 2)
      box(20, 33, 24, 8, 3, grad(33, 41, '#ff8966', red, '#a6090b'))
      line('M23 36H36', '#ffb785')
      break
    case 'question':
      dot(32, 33, 26, '#182678')
      dot(32, 30.5, 25, blue)
      line('M12 25A21 21 0 0 1 34 10', '#c2faff', 3)
      g.font = 'bold 46px Arial'
      g.textAlign = 'center'
      g.fillStyle = ink
      g.fillText('?', 32, 49)
      g.fillStyle = shine
      g.fillText('?', 32, 46)
      break
    case 'cursor':
      path(
        'M12 4L53 34L35 36L46 55L35 60L25 39L12 52Z',
        grad(12, 54, '#fff', '#fffffe', '#adc8f3'),
        ink,
        3.6,
      )
      line('M17 41V14L39 30', '#fff', 3)
      line('M27 36L37 55M35 33L46 32', '#7896d0', 2.8)
      break
    case 'undo':
    case 'redo':
      if (name === 'redo') {
        g.translate(64, 0)
        g.scale(-1, 1)
      }
      path('M4 25L27 6V18C50 17 60 30 58 54C52 41 43 33 27 34V46Z', blue, ink, 3.4)
      line('M10 25L23 14M29 22Q43 21 49 30', '#aff8ff', 2.7)
      break
    case 'frame':
      for (let i = 0; i < 4; i++) {
        path('M7 24V7H24V14H14V24Z', blue)
        line('M10 20V10H21', '#bdffff', 1.7)
        g.translate(64, 0)
        g.rotate(Math.PI / 2)
      }
      dot(32, 32, 12, grad(19, 43, '#fff', '#bad7ff', '#7d9fda'))
      dot(32, 32, 6, red, ink, 2)
      line('M29 30L31 29')
      break
    case 'minus':
    case 'plus':
      box(4, 6, 56, 53, 9, grad(8, 55, '#fff', '#deefff', '#80a4d1'), ink, 4)
      line('M10 46V16Q10 12 16 12H49', shine, 3)
      line('M18 32H46' + (name === 'plus' ? 'M32 18V46' : ''), ink, 8)
      break
    case 'speaker':
    case 'mute':
      box(4, 21, 20, 23, 4, blue)
      line('M8 39V26H13', '#bfffff')
      path('M16 21L35 7V57L16 44Z', blue)
      line('M20 41V24L31 16', '#9feaff', 2.6)
      if (name === 'mute') {
        const x = 'M43 24L58 40M43 40L58 24'
        line(x, ink, 9)
        line(x, red, 5)
      } else {
        const waves = 'M43 23Q50 32 43 41M51 16Q65 32 51 48'
        line(waves, ink, 7)
        line(waves, '#fcfeff', 3)
      }
      break
    case 'flag':
      g.translate(9, -5)
      g.rotate(0.24)
      line('M10 12V62', ink, 8)
      line('M10 12V62', '#a6caff', 3)
      const wave = (x) => 3 * Math.sin((x - 11) * 0.15 - 2)
      function cloth(x, y, w, h) {
        const p = new Path2D()
        for (let j = 0; j <= w; j++) p.lineTo(x + j, y + wave(x + j))
        for (let j = w; j >= 0; j--) p.lineTo(x + j, y + h + wave(x + j))
        p.closePath()
        return p
      }
      path(cloth(11, 10, 45, 32), shine)
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++)
          if ((i + j) % 2 === 0) path(cloth(11 + i * 9, 10 + j * 8, 9, 8), ink, null)
      dot(10, 8, 4, brass)
      break
    case 'camera':
      path('M27 39L14 59H23L31 46L40 59H48L35 39Z', steel)
      for (const x of [16, 38]) {
        dot(x, 15, 11, steel)
        for (let i = 0; i < 4; i++)
          dot(x + 5 * Math.cos((i * Math.PI) / 2), 15 + 5 * Math.sin((i * Math.PI) / 2), 2.5, ink, null)
      }
      path('M42 29L60 21V48L42 39Z', blue)
      box(4, 24, 42, 21, 4, grad(24, 45, '#94c9ff', '#3854a5', '#242361'))
      line('M9 28H40', '#c0ebff')
      dot(16, 35, 4.5, red, ink, 2)
      line('M27 34H38M27 39H38', '#bdedff', 1.6)
      break
    case 'hammer':
      g.translate(32, 32)
      g.rotate(-0.76)
      g.translate(-32, -32)
      box(27, 14, 11, 51, 4, grad(25, 60, '#ffcf67', '#ed7129', '#c33413'))
      line('M30 31V59', '#ffcb69', 2.5)
      path(
        'M7 8H17V11H25V8H38V11Q53 11 57 26Q45 19 38 24V28H25V23H17V26H7Z',
        grad(8, 27, '#fff', '#a9e8ff', '#507ebf', '#234177'),
      )
      line('M17 12V22M26 11V24M38 12V22', ink, 1.6)
      line('M10 11H14M29 11H35M40 14L47 16', shine, 2.5)
      break
    default:
      throw new Error('Unknown toolbar icon ' + name)
  }
  icons.set(name, canvas.toDataURL())
  return icons.get(name)
}
