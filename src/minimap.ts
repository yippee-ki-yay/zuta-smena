import { ground as airfield } from './airport/field'
import './minimap.css'
import { Buckets } from './geo'
import { grayOutside, inService, zonePath } from './area'

type Point = { x: number, z: number }
type Road = { idx: number, width: number, points: Point[] }
type Polygon = number[][]

/** All coordinates are in world metres. Each ring is [x, z, x, z, ...]. */
export interface MapSource {
  roads: Road[]
  water: Polygon[]
  green: Polygon[]
}

const CELL = 320
const HALF = 450
const SCALE = 1.28 // backing pixels per metre of cached cartography
const ORANGE = '#ff642f'
const INK = '#19242e'
const PAPER = '#fffaf0'
const classes = [
  // colour, usual stroke width on the ground, reference road width
  ['#70818c', 2.9, 4.5], ['#a8b3b9', 5.0, 5.9], ['#c6cdd0', 6.5, 6.4],
  ['#dbdddc', 7.4, 6.7], ['#ece8db', 8.4, 7], ['#fff1cb', 9.3, 7.9],
] as const

// The runways, taxiways and aprons of the airport.
const paved = new Buckets<Polygon>(CELL)
for (const polygon of airfield) {
  const xs = polygon[0].map(p => p[0]), zs = polygon[0].map(p => p[1])
  paved.insert(polygon.map(ring => ring.flat()), Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs))
}

/** A small spatial index, shared across all subsequent redraws of this map. */
class Grid {
  private roads = new Buckets<Road>(CELL)
  private green = new Buckets<Polygon>(CELL)
  private water = new Buckets<Polygon>(CELL)

  constructor(data: MapSource) {
    for (const road of data.roads) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
      for (const p of road.points) {
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x)
        z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z)
      }
      if (road.points.length > 1) this.roads.insert(road, x0, z0, x1, z1)
    }
    for (const layer of ['green', 'water'] as const) {
      for (const polygon of data[layer]) {
        const ring = polygon[0]
        if (!ring?.length) continue
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
        for (let i = 0; i < ring.length; i += 2) {
          x0 = Math.min(x0, ring[i]); x1 = Math.max(x1, ring[i])
          z0 = Math.min(z0, ring[i + 1]); z1 = Math.max(z1, ring[i + 1])
        }
        this[layer].insert(polygon, x0, z0, x1, z1)
      }
    }
  }

  around(x: number, z: number) {
    return { roads: this.roads.within(x, z, HALF), green: this.green.within(x, z, HALF),
      water: this.water.within(x, z, HALF) }
  }
}

function drawAreas(c: CanvasRenderingContext2D, polygons: Set<Polygon>, fill: string, shore: string) {
  c.fillStyle = fill
  c.lineWidth = 1.6
  c.strokeStyle = shore
  for (const polygon of polygons) {
    c.beginPath()
    for (const ring of polygon) {
      c.moveTo(ring[0], ring[1])
      for (let i = 2; i < ring.length; i += 2) c.lineTo(ring[i], ring[i + 1])
      c.closePath()
    }
    c.fill('evenodd')
    c.stroke()
  }
}

/** Batch roads by hierarchy and width. Only re-rasterize after moving ~120 m. */
function raster(c: CanvasRenderingContext2D, grid: Grid, x: number, z: number) {
  const { roads, green, water } = grid.around(x, z)
  c.setTransform(SCALE, 0, 0, SCALE, (HALF - x) * SCALE, (HALF - z) * SCALE)
  c.fillStyle = '#242f39'
  c.fillRect(x - HALF, z - HALF, HALF * 2, HALF * 2)
  c.lineCap = c.lineJoin = 'round'
  const paths = classes.map(() => new Map<number, Path2D>())
  for (const road of roads) {
    const n = road.idx === 0 ? 0 : Math.min(5, Math.max(1, road.idx >> 1))
    const [, base, reference] = classes[n]
    const width = Math.round(base + Math.min(3.5, Math.max(-1.8, (road.width - reference) * 0.44)))
    let path = paths[n].get(width)
    if (!path) paths[n].set(width, path = new Path2D())
    const pts = road.points
    if (pts.length < 2) continue
    path.moveTo(pts[0].x, pts[0].z)
    for (let i = 1; i < pts.length; i++) path.lineTo(pts[i].x, pts[i].z)
  }
  const drawLines = (extra: number, colour?: string) => {
    for (let i = 0; i < paths.length; i++) {
      c.strokeStyle = colour ?? classes[i][0]
      for (const [width, path] of paths[i]) {
        c.lineWidth = width + extra
        c.stroke(path)
      }
    }
  }
  // Subtle shading along the street edges gives the blocks depth while
  // preserving the surveyed geometry of the road network and open spaces.
  drawLines(43, '#2e3b45')
  c.lineCap = 'butt'
  c.setLineDash([15, 4, 10, 4, 22, 6, 7, 3])
  drawLines(32, '#37444e')
  c.setLineDash([])
  c.lineCap = 'round'
  drawAreas(c, green, '#456658', '#537869')
  drawAreas(c, paved.within(x, z, HALF), '#5b6a75', '#6d7c87')
  drawAreas(c, water, '#226881', '#5399ab')
  drawLines(3.5, INK)
  drawLines(0)
  if(!inService(x,z,HALF*Math.SQRT2)){
    c.save()
    const zone=zonePath()
    grayOutside(c,zone,x-HALF,z-HALF,2*HALF,2*HALF)
    c.lineWidth=3.5;c.strokeStyle='#ffce50';c.setLineDash([8,5]);c.stroke(zone)
    c.restore()
  }
}

function navMarker(c: CanvasRenderingContext2D, compass: number, heading: number) {
  c.save()
  const beam = c.createLinearGradient(0, 0, 0, -50)
  beam.addColorStop(0, 'rgba(255, 138, 71, .58)')
  beam.addColorStop(1, 'rgba(255, 138, 71, 0)')
  c.fillStyle = beam
  c.beginPath()
  c.moveTo(0, 0); c.lineTo(-23, -50); c.lineTo(23, -50)
  c.fill()
  c.beginPath()
  c.moveTo(0, -11); c.lineTo(8, 8); c.lineTo(0, 4); c.lineTo(-8, 8); c.closePath()
  c.shadowColor = 'rgba(5, 10, 16, .95)'
  c.shadowBlur = 5
  c.lineJoin = 'round'
  c.lineWidth = 3.7
  c.strokeStyle = PAPER
  c.stroke()
  c.shadowBlur = 0
  c.fillStyle = ORANGE
  c.fill()
  c.rotate(-heading)
  c.translate(0, -compass)
  c.fillStyle = 'rgba(12, 20, 30, .94)'
  c.strokeStyle = '#e6eaea'
  c.lineWidth = 1
  c.beginPath()
  c.arc(0, 0, 8.1, 0, Math.PI * 2)
  c.fill(); c.stroke()
  c.fillStyle = PAPER
  c.beginPath()
  c.moveTo(0, -12.4); c.lineTo(3.1, -7.6); c.lineTo(-3.1, -7.6); c.fill()
  c.rotate(heading)
  c.font = '800 9.4px "Manrope Variable", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('N', 0, 0.1)
  c.restore()
}

/** Compass and live navigation on the phone glass. Reuse a world-space
 * street cache as the car turns, with a closer crop at the roundabout. */
export class Minimap {
  private readonly cache=document.createElement('canvas')
  private readonly grid:Grid
  private cacheX=Infinity
  private cacheZ=Infinity
  constructor(map:MapSource){
    this.grid=new Grid(map)
    this.cache.width=this.cache.height=Math.round(HALF*2*SCALE)
  }
  draw(c:CanvasRenderingContext2D,w:number,h:number,car:Point&{heading:number},route?:Point[],target?:Point,close=false){
    const {x,z,heading}=car
    if(Math.max(Math.abs(x-this.cacheX),Math.abs(z-this.cacheZ))>84){
      this.cacheX=Math.round(x);this.cacheZ=Math.round(z)
      raster(this.cache.getContext('2d',{alpha:false})!,this.grid,this.cacheX,this.cacheZ)
    }
    const px=w*.5,py=h*.64
    const zoom=w/(close?158:Math.min(323,445*400/h))
    c.save();c.beginPath();c.rect(0,0,w,h);c.clip()
    c.fillStyle='#26343f';c.fillRect(0,0,w,h)
    c.translate(px,py);c.save()
    c.rotate(-heading);c.scale(zoom,zoom);c.translate(-x,-z)
    c.drawImage(this.cache,this.cacheX-HALF,this.cacheZ-HALF,HALF*2,HALF*2)
    if(route?.length){
      c.beginPath();c.moveTo(x,z)
      for(const p of route)c.lineTo(p.x,p.z)
      c.lineJoin=c.lineCap='round'
      c.lineWidth=22/zoom;c.strokeStyle='#222a37';c.stroke()
      c.lineWidth=14/zoom;c.strokeStyle='#ffc337';c.stroke()
    }
    c.restore()
    const shade=c.createRadialGradient(0,0,h*.14,0,0,w*.75)
    shade.addColorStop(0,'rgba(9,14,23,0)');shade.addColorStop(1,'rgba(8,13,21,.36)')
    c.fillStyle=shade;c.fillRect(-px,-py,w,h)
    if(target){
      const dx=target.x-x,dz=target.z-z
      const xx=zoom*(dx*Math.cos(heading)+dz*Math.sin(heading))
      const yy=zoom*(dz*Math.cos(heading)-dx*Math.sin(heading))
      const factor=Math.max(1,Math.abs(xx)/(px-28),yy/(h-py-32),-yy/(py-48))
      c.save();c.translate(xx/factor,yy/factor)
      c.fillStyle='#141d29';c.strokeStyle='#ffe79a';c.lineWidth=3
      c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-10,-11,-24,-24,-24,-38)
      c.arc(0,-38,24,Math.PI,2*Math.PI);c.bezierCurveTo(24,-24,10,-11,0,1);c.fill();c.stroke()
      c.fillStyle='#ffd33c';c.beginPath();c.arc(0,-37,10,0,2*Math.PI);c.fill();c.restore()
    }
    c.scale(2.58,2.58)
    navMarker(c,Math.min(40,h*.088),heading)
    c.restore()
  }
  dispose(){this.cache.width=0}
}
