// The whole dial is one small canvas, redrawn as the seconds hand moves on.
const { PI, cos, sin } = Math
export const side = 320
const middle = side / 2

/** A straight mark along the ray at `turn` of a full circle, from `a` to `b`. */
function baton(c: CanvasRenderingContext2D, turn: number, a: number, b: number, width: number, ink: string, tip = width) {
  const x = sin(turn * 2 * PI),
    y = -cos(turn * 2 * PI)
  c.fillStyle = ink
  c.beginPath()
  for (const [r, w] of [
    [a, width],
    [b, tip],
    [b, -tip],
    [a, -width],
  ])
    c.lineTo(middle + x * r - y * w * 0.5, middle + y * r + x * w * 0.5)
  c.fill()
}

export function drawDial(c: CanvasRenderingContext2D, seconds: number, night: boolean) {
  const rays = c.createConicGradient(0.4, middle, middle)
  // Brushed from the centre, so opposite quarters catch the light.
  const [dull, bright] = night ? ['#0b0d10', '#171a1e'] : ['#2a2d32', '#5d636b']
  for (let i = 0; i <= 8; i++) rays.addColorStop(i / 8, i % 2 ? bright : dull)
  c.fillStyle = rays
  c.fillRect(0, 0, side, side)
  c.strokeStyle = night ? '#1f2328' : '#17191d'
  c.lineWidth = 9
  c.beginPath()
  c.arc(middle, middle, 154, 0, 2 * PI)
  c.stroke()
  const steel = night ? '#5f676c' : '#e9edf0',
    lume = night ? '#a9ffd2' : '#f4f6ea'
  for (let i = 0; i < 60; i++) if (i % 5) baton(c, i / 60, 137, 146, 2.2, steel)
  for (let i = 0; i < 12; i++) {
    if (i) baton(c, i / 12, i % 3 ? 114 : 106, 145, 9, steel)
    else for (const s of [-1, 1]) baton(c, s * 0.0085, 108, 145, 7, steel)
    baton(c, i / 12, i % 3 ? 118 : 110, 141, i ? 4.4 : 0, lume)
  }
  const hour = seconds / 43200,
    minute = seconds / 3600
  c.shadowColor = '#000a'
  c.shadowBlur = 5
  c.shadowOffsetX = c.shadowOffsetY = 2.5
  baton(c, hour, -20, 82, 13, steel, 8)
  baton(c, minute, -24, 124, 10, steel, 6)
  baton(c, seconds / 60, -34, 132, 2.6, '#e8573d')
  c.shadowColor = 'transparent'
  baton(c, hour, 22, 76, 6.5, lume, 4)
  baton(c, minute, 22, 117, 5, lume, 3)
  c.fillStyle = steel
  c.beginPath()
  c.arc(middle, middle, 8, 0, 2 * PI)
  c.fill()
}
