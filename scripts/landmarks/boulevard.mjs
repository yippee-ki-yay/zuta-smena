// Driving tests double as the Narodna radio preview. All views use the
// game's two normal cameras. The passing test puts a Q3 in a clear lane.
export const boulevard = [
  ['power', 91, 2, false],
  ['double', 217, 2, false],
  ['sava', 68, 2, true],
  ['belville', 91, 2, true],
  ['delta', 101, 0, false],
  ['station', 86, 1, false],
  ['yellow', 69, 2, false],
  ['mall', 104, 2, false],
  ['market', 112, 0, false],
  ['ablok', 94, 1, false],
  ['fuel', 119, 2, true],
]

const shots = {
  // Street, starting x/z, travel direction, speed, two chase-view angles.
  power: ['Belvil', -4008, 624, -1, 0],
  double: ['Jurija Gagarina'],
  sava: ['Belvil', -3892, 635, -1, 0],
  belville: ['Belvil', -3898, 635, -1, 9.6, -0.99, -0.226],
  delta: ['Delta City', -4227, 614, -1, 10.8, -1.31, -0.76],
  station: ['Blok 42', -3441, 665, -1, 9, -0.98, -0.35],
  yellow: ['Agostina Neta', -4377, 636, 1, 0],
  mall: ['Delta City', -4377, 636, 1, 8.7, 0.47, -0.15],
  market: ['Blok 70', -5281, 669, 1, 9, 3.87, 3.28],
  ablok: ['A Blok', -4558, 598, -1, 8.4, -1.084, -0.47],
  fuel: ['Blok 70', -5503, 708, 1, 10.57, 1.84, 2.59],
}

export async function boulevardShot(g, id, leadVehicle) {
  const { view: v, state: s, traffic, roads, physics } = g
  const [, x, z, dir, speed] = shots[id]
  v.mode = speed ? 0 : 1
  traffic.density = 1
  physics.setTransmission('auto')
  if (id === 'double') {
    const seg = roads.byId.get(188128385).segments[1]
    const lead = leadVehicle(seg, 2, 0.32, 12, 3, 9.3, '#888d94')
    const start = lead.route.target(-18)
    if (!(await g.go(start.x, start.z, seg.angle, false, undefined, true))) throw Error('Test lane missing')
    const c = Math.cos(seg.angle),
      d = Math.sin(seg.angle)
    traffic.cars = [
      lead,
      ...traffic.cars.filter(
        a =>
          a.id !== lead.id && (Math.abs(a.x - s.x) > 202 || Math.abs((a.x - s.x) * c + (a.z - s.z) * d) > 5.55)
      ),
    ]
    traffic.density = 0
    physics.reset(s.x, s.y, s.z, s.heading, 12.02)
    return lead
  }
  if (!(await g.go(x, z, (dir * Math.PI) / 2))) throw Error('Missing stop ' + id)
  if (speed) physics.reset(s.x, s.y, s.z, s.heading, speed)
}

export function drive(g, id, i, n) {
  const { view: v, command, keys, state: s } = g
  if (id === 'double') {
    if (i === 13) keys.add('KeyF')
    if (i === 15) keys.delete('KeyF')
    if (i === 40) keys.add('KeyW')
    if (i === 49) command('camera')
    if (i === 58) keys.add('KeyN')
    if (i === 154) keys.delete('KeyN')
    if (i === 186) keys.delete('KeyW')
    if (i > 78) {
      v.orbit = -0.27 * Math.sin(((i - 78) / (n - 78)) * Math.PI)
      v.hold = 4
    }
  } else if (shots[id][4]) {
    const [, , , , , a, b] = shots[id]
    const t = i / n
    v.orbit = a + (b - a) * t - s.heading
    v.tilt = -0.119 - 0.024 * Math.sin(t * Math.PI)
    v.hold = 9
  } else {
    if (i === 0) command('console')
    if (i === 12) command(id === 'power' ? 'power' : 'tuneNext')
    if (i === n - 11) command('center')
  }
}

export function caption(g, ctx, id, width, height) {
  const { radio, view: v } = g
  const label = radio.powered ? radio.current.name : 'Žuta Smena'
  const number = String(radio.index.narodna + 1).padStart(2, '0')
  const section =
    id === 'double' ? (v.inCabin ? 'F    /    DOUBLE FLASH' : 'JURIJA GAGARINA') : shots[id][0].toUpperCase()
  const unit = Math.min(width / 1920, height / 1080)
  ctx.save()
  ctx.scale(unit, unit)
  ctx.textAlign = 'left'
  const gradient = ctx.createLinearGradient(0, 0, 0, 204)
  gradient.addColorStop(0, 'rgba(5,9,12,.74)')
  gradient.addColorStop(1, 'rgba(5,9,12,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1920, 204)
  ctx.shadowBlur = 6
  ctx.shadowColor = 'rgba(0,0,0,.62)'
  ctx.fillStyle = '#ffc43d'
  ctx.font = '800 20px "Manrope Variable",sans-serif'
  ctx.fillText(radio.powered ? 'NARODNA   /   ' + number : 'NOVI BEOGRAD', 49, 54)
  ctx.fillStyle = '#fff'
  ctx.font = 'italic 700 49px "Barlow Condensed",sans-serif'
  ctx.fillText(label.toUpperCase(), 47, 108)
  ctx.textAlign = 'right'
  ctx.font = 'bold 21px "Manrope Variable",sans-serif'
  ctx.fillText(section, 1874, 57)
  ctx.restore()
}
