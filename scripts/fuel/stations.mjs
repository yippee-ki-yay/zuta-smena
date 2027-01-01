// Bake the fuel stations of the OpenStreetMap extract into pump bays.
// Each real station gets one bay on a service lane of its forecourt, or
// on the kerb lane of the street where no lane is mapped. The pumps are
// kept out of buildings and other streets, and tucked under the canopy
// where the map has one.
//   node --import tsx scripts/fuel/stations.mjs
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadRoads} from '../roads.mjs'
import {closestT,d2Seg,inRing,inside,laneOffset,onSeg,rings} from '../../src/geo.ts'
import {layout,world} from '../../src/fuel/bay.ts'

const roads=loadRoads()
const unzip=path=>JSON.parse(gunzipSync(readFileSync(path)).toString())
const places=unzip('public/map/places.bg').filter(p=>p[1]==='Fuel')
const tiles=new Map()
const tile=(tx,tz)=>{
  const k=tx+'_'+tz
  if(!tiles.has(k)){
    const f='public/map/b/'+k+'.bg'
    tiles.set(k,existsSync(f)?unzip(f):[])
  }
  return tiles.get(k)
}
// The building over a point. Footprints are stored per 512 m tile, and a
// large one can reach into the next tile.
function building(x,z){
  const cx=Math.floor(x/512),cz=Math.floor(z/512)
  for(let tx=cx-1;tx<=cx+1;tx++)for(let tz=cz-1;tz<=cz+1;tz++)for(const b of tile(tx,tz)){
    if(inRing((x-tx*512)*10,(z-tz*512)*10,rings(b[5])[0]))return b
  }
}
const canopy=b=>!!b&&(b[4]&4)>0
const mix=(a,b,t)=>a+(b-a)*t
const CURB=.14
// Stations a landmark already models, pumps and all: [x, z, radius].
const modelled=[[-5425,746,60]]

function candidate(name,x,z,s,t0,d,side){
  const r=s.road,lane=r.idx===0&&r.lanes===1
  // Keep the whole car on this stretch of the lane.
  const margin=Math.min(.5,5.5/s.length),t=Math.min(1-margin,Math.max(margin,t0))
  let cx=mix(s.a.x,s.b.x,t),cz=mix(s.a.z,s.b.z,t),heading=s.angle
  if(!lane){
    // Stop in the kerb lane with the station on the right.
    const rev=!r.one&&side<0
    if(r.one&&side<0)return
    const p=onSeg(s,t,(rev?-1:1)*laneOffset(r,rev))
    cx=p.x;cz=p.z
    if(rev){heading+=Math.PI;side=1}
  }
  heading=Math.atan2(Math.sin(heading),Math.cos(heading))
  if(!inside(cx,cz,30))return
  const over=building(cx,cz)
  if(over&&!canopy(over))return
  const y=roads.land.at(cx,cz)
  const site={id:'',name,x:+cx.toFixed(2),z:+cz.toFixed(2),heading:+heading.toFixed(4),side,lane,
    half:+(lane?r.width/2:1.25).toFixed(2),cover:0,totem:6.4,kit:!modelled.some(m=>Math.hypot(m[0]-cx,m[1]-cz)<m[2])}
  if(!site.kit)return over?{site,cost:d,clash:0,street:r.name,d}:undefined
  if(canopy(over)){
    const ring=rings(over[5])[0],tx=Math.floor(cx/512),tz=Math.floor(cz/512)
    // The slab is 48 cm thick and stands on the mean of its footprint.
    let lo=Infinity,hi=-Infinity
    for(let i=0;i<ring.length;i+=2){
      // Ring coordinates belong to the tile the building is stored in.
      for(let ox=tx-1;ox<=tx+1;ox++)for(let oz=tz-1;oz<=tz+1;oz++)if(tile(ox,oz).includes(over)){
        const h=roads.land.at(ox*512+ring[i]*.1,oz*512+ring[i+1]*.1)
        lo=Math.min(lo,h);hi=Math.max(hi,h)
      }
    }
    site.cover=+((lo+hi)/2+CURB+over[2]*.1-.48-y).toFixed(2)
    if(site.cover<3.6||site.cover>7.5)return
  }
  // The name sign goes at whichever end of the island is free.
  let cost=d+(lane?0:30)+(s.length<12?6:0)+(site.cover?-6:0),best
  for(const totem of [6.4,-6.4]){
    site.totem=totem
    let extra=0
    for(const b of layout(site)){
      if(b.part==='lamp'||b.part==='sign'||b.part==='fascia'||b.part==='roof')continue
      const steps=b.part==='island'?[-3.6,0,3.6]:[0]
      for(const step of steps){
        const p=world(site,b.along+step,b.across),hit=building(p.x,p.z)
        if(hit&&!canopy(hit))extra+=100
        if(Math.abs(roads.land.at(p.x,p.z)-y)>.9)extra+=40
        for(const g of roads.grid.within(p.x,p.z,16)){
          if(g.road===r&&lane)continue
          const reach=Math.sqrt(d2Seg(g,p.x,p.z))-g.road.width/2-Math.min(b.width,b.length)/2
          if(reach<(g.road.idx<2?0:.45)&&!(g.road===r&&reach>-.01))extra+=g.road.idx<2?7:100
        }
      }
    }
    if(!best||extra<best.extra)best={extra,totem}
  }
  site.totem=best.totem
  return {site,cost:cost+best.extra,clash:best.extra,street:r.name,d}
}

const out=[],skipped=[]
for(const [name,,x,z] of places){
  if(!inside(x,z,40)){skipped.push([name,x,z,'outside the taxi zone']);continue}
  if(out.some(s=>Math.hypot(s.px-x,s.pz-z)<70)){skipped.push([name,x,z,'second pump of a station']);continue}
  const y=roads.land.at(x,z)
  let best
  for(const s of roads.grid.within(x,z,38)){
    const r=s.road
    if(r.tunnel||r.bridge||s.elevated||s.length<7||Math.abs(roads.land.at((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2)-y)>2.5)continue
    const lane=r.idx===0&&r.lanes===1
    if(!lane&&(r.idx<2||r.idx>6))continue
    for(const shift of [0,-6,6,-12,12]){
      const t=Math.min(1,Math.max(0,closestT(s,x,z)+shift/s.length)),d=Math.sqrt(d2Seg(s,x,z,t))
      if(d>(lane?26:16))continue
      // The side of the lane the mapped pumps stand on comes first.
      const px=mix(s.a.x,s.b.x,t),pz=mix(s.a.z,s.b.z,t)
      const mapped=((x-px)*Math.cos(s.angle)+(z-pz)*Math.sin(s.angle))<0?-1:1
      for(const side of [mapped,-mapped]){
        const c=candidate(name,x,z,s,t,d,side)
        if(!c)continue
        if(side!==mapped)c.cost+=2
        c.cost+=Math.abs(shift)*.3
        if(!best||c.cost<best.cost)best=c
      }
    }
  }
  if(!best){skipped.push([name,x,z,'no room for a pump']);continue}
  if(best.clash>=40){skipped.push([name,x,z,'pumps would stand in a street or a building']);continue}
  out.push({...best,px:x,pz:z})
}
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const seen=new Map()
const lines=out.map(({site:s})=>{
  // The extract uses both "NIS Petrol" and "NIS petrol".
  const key=slug(s.name),n=(seen.get(key)??0)+1
  seen.set(key,n)
  s.id=key+'-'+n
  return `  {id:'${s.id}',name:${JSON.stringify(s.name)},x:${s.x},z:${s.z},heading:${s.heading},side:${s.side},lane:${s.lane},half:${s.half},cover:${s.cover},totem:${s.totem},kit:${s.kit}},`
})
writeFileSync('src/fuel/sites.ts',`// Generated by scripts/fuel/stations.mjs from the fuel stations in
// public/map/places.bg (© OpenStreetMap contributors). Do not edit by hand.
export interface FuelSite {
  id:string
  /** The operator's name as mapped. */
  name:string
  /** Where the taxi stops at the pump, on the lane's centre line. */
  x:number
  z:number
  heading:number
  /** The side of the lane the pumps stand on: 1 right, -1 left. */
  side:1|-1
  /** A lane through the forecourt. Otherwise the kerb lane of a street. */
  lane:boolean
  /** From the bay's centre line to the kerb the pumps stand behind. */
  half:number
  /** Height of the mapped canopy's underside over the bay, or 0 without one. */
  cover:number
  /** Where the name sign stands along the island. */
  totem:number
  /** False where a landmark already models the pumps. */
  kit:boolean
}
export const fuelSites:FuelSite[]=[
${lines.join('\n')}
]
`)
console.log(out.length,'stations,',out.filter(s=>s.site.lane).length,'on forecourt lanes,',out.filter(s=>s.site.cover).length,'under a mapped canopy')
for(const s of out)console.log(' ',s.site.id.padEnd(16),s.site.lane?'lane':'kerb',(s.street||'-').padEnd(22),s.d.toFixed(1).padStart(5)+' m',s.site.cover?'canopy '+s.site.cover:'',s.clash?'clash '+s.clash:'')
for(const s of skipped)console.log('  skipped',...s)
