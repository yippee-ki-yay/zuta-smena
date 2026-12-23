// Printed dial and recessed liquid-crystal segments, drawn at independent
// resolutions. Only the small LCD needs an upload as the seconds advance.
type Ink = CanvasRenderingContext2D
type Pair = [number, number]
const white = '#edf2f1',
  gold = '#dbb886',
  red = '#ee5352'
function polygon(c: Ink, pts: Pair[], ink: string) {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = ink
  c.fill()
}

function label(c: Ink, text: string, x: number, y: number, w: number, h: number, color: string, italic = false) {
  c.save()
  c.font = '900 50px Arial, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.fillStyle = color
  c.translate(x, y + h * 0.5)
  if (italic) c.transform(1, 0, -0.185, 1, 0, 0)
  c.scale(w / c.measureText(text).width, h / 36)
  c.fillText(text, 0, 0)
  c.restore()
}

function maker(c: Ink) {
  // Squared terminals, wide counters and the characteristic flattened O.
  c.save()
  c.translate(50, 25)
  c.scale(1.055, 1.085)
  c.lineJoin = 'round'
  c.lineWidth = 2.56
  c.strokeStyle = white
  const path = (d: string) => c.stroke(new Path2D(d))
  path(
    'M12.5 4 Q12.5 1.45 9.25 1.45 L4.6 1.45 Q1.5 1.45 1.5 4 L1.5 7.8 Q1.5 10.4 4.6 10.4 L9.25 10.4 Q12.5 10.4 12.5 7.75'
  )
  polygon(
    c,
    [
      [14, 11.7],
      [18.6, 0.2],
      [23, 0.2],
      [27.76, 11.7],
      [24.54, 11.7],
      [23.63, 9.47],
      [17.98, 9.47],
      [17.14, 11.7],
    ],
    white
  )
  polygon(
    c,
    [
      [18.82, 7.12],
      [20.8, 2.34],
      [22.8, 7.12],
    ],
    '#070b10'
  )
  path(
    'M39.8 4 Q39.8 1.45 36.8 1.45 H31.9 Q29.3 1.45 29.3 3.6 Q29.3 5.5 31.9 5.6 L37.05 6.07 Q40 6.28 40 8.24 Q40 10.44 37.05 10.44 H32.2 Q29.3 10.44 29.3 7.73'
  )
  c.fillStyle = white
  c.fillRect(42.85, 0.15, 2.97, 11.55)
  c.beginPath()
  c.roundRect(48.9, 1.44, 11.3, 9.03, 2.9)
  c.stroke()
  c.restore()
}

export function printDial(c: Ink) {
  c.canvas.width = 780
  c.canvas.height = 678
  c.scale(3, 3)
  const g = c.createLinearGradient(24, -60, 171, 226)
  g.addColorStop(0, '#1d2837')
  g.addColorStop(0.39, '#090c14')
  g.addColorStop(1, '#06060d')
  c.fillStyle = g
  c.fillRect(0, 0, 260, 226)
  for (const [k, color, size] of [
    [1, '#0060a8', 3.8],
    [0.949, '#cec6b3', 1.34],
  ] as const) {
    c.save()
    c.translate(130, 113)
    c.scale(k, k)
    c.lineWidth = size
    c.strokeStyle = color
    c.beginPath()
    c.moveTo(-75, -101)
    for (let j = 0; j < 2; j++) {
      c.lineTo(75, -101)
      c.bezierCurveTo(91, -101, 94, -92, 102, -80)
      c.bezierCurveTo(118, -55, 118, -48, 118, 0)
      c.bezierCurveTo(118, 48, 118, 55, 102, 80)
      c.bezierCurveTo(94, 92, 91, 101, 75, 101)
      c.scale(-1, -1)
    }
    c.closePath()
    c.stroke()
    c.restore()
  }
  maker(c)
  label(c, 'ALARM CHRONO', 168, 32, 86, 7.6, gold)
  polygon(
    c,
    [
      [41, 54],
      [51, 44.65],
      [216, 44.65],
      [216, 62.7],
      [51, 62.7],
    ],
    '#15548a'
  )
  const blueWhite = '#d7e6f6'
  label(c, 'E', 64, 53.5, 9.1, 10.3, blueWhite, true)
  label(c, 'LECTRO', 93, 54.9, 46.7, 7.5, blueWhite, true)
  label(c, 'L', 122.4, 53.5, 8.34, 10.3, blueWhite, true)
  label(c, 'UMINESCENCE', 165.1, 54.9, 77.5, 7.5, blueWhite, true)
  for (const [x, y] of [
    [31, 63],
    [31, 166],
    [229, 166],
  ]) {
    c.fillStyle = red
    c.beginPath()
    c.arc(x, y, 3.85, 0, 2 * Math.PI)
    c.fill()
  }
  for (const [x, y, l, text, a] of [
    [31, 89, 33, 'LIGHT', 1],
    [31, 142, 33, 'MODE', 1],
    [229, 111, 76, 'START/STOP', -1],
  ] as const) {
    c.save()
    c.translate(x, y)
    c.rotate((a * Math.PI) / 2)
    label(c, text, 0, 0, l, 7.1, white)
    c.restore()
  }
  c.fillStyle = '#313138'
  c.beginPath()
  c.roundRect(43, 69, 174, 88, 10)
  c.fill()
  c.fillStyle = '#111920'
  c.beginPath()
  c.roundRect(44, 70, 172, 86, 9)
  c.fill()
  label(c, 'ILLUMINATOR', 130, 169, 106, 10.25, red, true)
  for (const s of [-1, 1]) {
    const x = 130 + s * 57
    polygon(
      c,
      [
        [x, 164],
        [x, 174],
        [x + s * 10, 171],
        [x + s * 10, 167],
      ],
      red
    )
  }
  c.fillStyle = '#a9a396'
  c.fillRect(39.5, 181, 181, 1.22)
  label(c, 'WATER', 77, 194.4, 47, 7.7, gold)
  label(c, 'RESIST', 183, 194.4, 47, 7.7, gold)
  label(c, 'WR', 130, 194, 29, 8.45, gold, true)
  c.strokeStyle = gold
  c.lineWidth = 1.6
  c.stroke(new Path2D('M109 186.7 H151 V195 L146.5 201.4 H113.5 L109 195 Z'))
}

const masks = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f]
function digit(c: Ink, n: number, x: number, y: number, w: number, h: number, ink: string) {
  const mask = masks[n]
  const t = w * 0.216
  c.save()
  c.transform(1, 0, -0.058, 1, x + h * 0.058, y)
  for (let j = 0; j < 7; j++) {
    const on = !!(mask & (1 << j))
    const across = j % 3 === 0
    const u = across ? w * 0.5 : j < 3 ? w - t * 0.5 : t * 0.5
    const v = across
      ? j === 0
        ? t * 0.5
        : j === 3
          ? h - t * 0.5
          : h * 0.5
      : j === 1 || j === 5
        ? h * 0.25 + t * 0.25
        : h * 0.75 - t * 0.25
    const a = (across ? w * 0.5 - t * 0.5 : h * 0.25 - t * 0.25) - 0.18,
      b = t * 0.46
    c.beginPath()
    for (const [x, y] of [
      [-a, 0],
      [-a + b, -b],
      [a - b, -b],
      [a, 0],
      [a - b, b],
      [-a + b, b],
    ]) {
      c.lineTo(u + (across ? x : y), v + (across ? y : x))
    }
    c.fillStyle = on ? ink : 'rgba(25,52,52,.044)'
    c.fill()
  }
  c.restore()
}

const days = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
// The day windows are cut from narrow LCD strokes too, rather than
// ordinary type. End the strokes short to leave the small segment gaps.
const letters: Record<string, string> = {
  A: 'M1 8V2L2 1H10L11 2V8 M1 10V17 M11 10V17 M2 9H10',
  E: 'M1 8V2L2 1H11 M1 10V16L2 17H11 M2 9H10',
  F: 'M1 8V2L2 1H11 M1 10V17 M2 9H10',
  H: 'M1 1V8 M1 10V17 M11 1V8 M11 10V17 M2 9H10',
  M: 'M1 1V8 M1 10V17 M11 1V8 M11 10V17 M2 1L6 7L10 1',
  O: 'M1 8V2L2 1H10L11 2V8 M1 10V16L2 17H10L11 16V10',
  R: 'M1 8V2L2 1H10L11 2V8 M1 10V17 M2 9H10 M6 10L11 17',
  S: 'M11 1H2L1 2V8 M2 9H10 M11 10V16L10 17H1',
  T: 'M1 1H11 M6 2V8 M6 9V17',
  U: 'M1 1V8 M11 1V8 M1 10V16L2 17H10L11 16V10',
  W: 'M1 1V8 M11 1V8 M1 10V17 M11 10V17 M2 17L6 11L10 17',
}

export function display(c: Ink, seconds: number, night: boolean) {
  c.setTransform(2, 0, 0, 2, 0, 0)
  const ink = night ? '#022632' : '#091410'
  c.fillStyle = '#10191e'
  c.fillRect(0, 0, 170, 84)
  const g = c.createLinearGradient(0, 0, 2, 84)
  for (const [u, a, b] of [
    [0, '#625f50', '#096781'],
    [0.09, '#aab4a4', '#1cabc4'],
    [0.49, '#bec8b7', '#48d3e5'],
    [0.94, '#b3bfad', '#2ec8dc'],
    [1, '#858c7c', '#0c8194'],
  ] as const)
    g.addColorStop(u, night ? b : a)
  c.fillStyle = g
  c.beginPath()
  c.roundRect(0.6, 0.4, 168.8, 83.2, 8)
  c.fill()
  const hr = Math.floor(seconds / 3600) % 24,
    min = Math.floor(seconds / 60) % 60,
    sec = seconds % 60
  const pair = (v: number, x: number, y: number, w: number, h: number, gap: number) => {
    digit(c, Math.floor(v / 10), x, y, w, h, ink)
    digit(c, v % 10, x + w + gap, y, w, h, ink)
  }
  pair(hr, 11, 37, 19.6, 38.4, 4)
  pair(min, 68, 37, 19.6, 38.4, 4)
  pair(sec, 117, 47, 14.5, 28.4, 4.1)
  const date = new Date(Date.UTC(2026, 11, 22) + Math.floor(seconds / 86400) * 86400000)
  pair(date.getUTCDate(), 123, 10, 10.5, 19.3, 5)
  const day = days[date.getUTCDay()]
  c.save()
  c.transform(1, 0, -0.04, 1, 78, 10.4)
  c.lineWidth = 2.39
  c.strokeStyle = ink
  for (const glyph of day) {
    c.stroke(new Path2D(letters[glyph]))
    c.translate(16.4, 0)
  }
  c.restore()
  label(c, '24H', 24, 24, 18, 8, ink)
  c.fillStyle = ink
  for (let j = 0; j < 4; j++) c.fillRect(13 + j * 3, 9, 1.7, 6)
  c.beginPath()
  c.moveTo(27, 9)
  c.lineTo(31, 7.8)
  c.lineTo(31, 15.8)
  c.lineTo(27, 14.5)
  c.fill()
  c.strokeStyle = ink
  c.lineWidth = 1.3
  c.stroke(new Path2D('M37 14 L38.4 12 V10 C38.4 7 42.6 7 42.6 10 V12 L44 14 Z M39 16 H42'))
  c.fillStyle = sec % 2 === 0 ? ink : 'rgba(0,26,26,.27)'
  for (const y of [49, 65]) {
    c.beginPath()
    c.arc(61, y, 2.56, 0, 2 * Math.PI)
    c.fill()
  }
}
