// Offline checks against the same tiles, barrier outlines, and roadside
// parking grid used by the renderer. This module never enters the browser.
import {gunzipSync} from 'node:zlib'
import {readFileSync,existsSync} from 'node:fs'
import {Buckets,decode,d2Line,dist,onSeg,rings} from '../../src/geo.ts'
import {customBoxes,customTrees} from '../../src/landmarks/streets.ts'
import {slavijaEastBoxes,slavijaEastParking} from '../../src/landmarks/slavija-east.sites.ts'
import {noviBoxes} from '../../src/landmarks/novi.sites.ts'
import {dorcolParking} from '../../src/landmarks/dorcol.sites.ts'

const loaded=new Set(),obstacles=new Buckets(18)
function insertLine(a,b){
  obstacles.insert({a,b},a.x,a.z,b.x,b.z,8)
}
function load(u,v){
  const key=u+'_'+v
  if(loaded.has(key))return
  loaded.add(key)
  for(const type of ['b','s']){
    const path='public/map/'+type+'/'+key+'.bg'
    if(!existsSync(path))continue
    const tile=JSON.parse(gunzipSync(readFileSync(path)))
    const add=(p,loop)=>{
      const line=decode(p,u*512,v*512)
      for(let i=1;i<line.length;i++)insertLine(line[i-1],line[i])
      if(loop&&line.length>2)insertLine(line.at(-1),line[0])
    }
    if(type==='b'){
      for(const block of tile){
        if((block[4]&12)||block[9]>=16)continue
        for(const p of rings(block[5]))add(p,true)
      }
    }else{
      for(const [id,,p] of tile[3])if(id>=5&&id<=10)add(p,false)
    }
  }
}
for(const [x,z] of customTrees)insertLine({x,z},{x,z})
const furniture=[...customBoxes,...slavijaEastBoxes,...noviBoxes]
const markedParking=[...slavijaEastParking,...dorcolParking]
export function parkedCenters(roads,x,z) {
  const points=[]
  // Include even unoccupied / randomized spaces, so clearance is independent
  // of traffic density, spawn order, or whether the player starts nearby.
  for(const seg of roads.grid.within(x,z,15)){
    const r=seg.road
    if(seg.length<17||r.idx>6||r.bits&14||r.width>10.7)continue
    if(r.idx>3&&!(r.bits&96))continue
    for(const side of [-1,1]){
      if(!(r.bits&(side===1?32:64))&&(r.bits&128))continue
      for(let d=6;d<seg.length-6;d+=6.7){
        const p=onSeg(seg,d/seg.length,side*(r.width/2+1.22))
        if(dist(p,{x,z})<14)points.push(p)
      }
    }
  }
  for(const [u,v] of markedParking)if(Math.hypot(u-x,v-z)<14)points.push({x:u,z:v})
  return points
}
export function staticGap(x,z){
  // Include a border to catch the far side of an adjoining map tile.
  for(let i=Math.floor((x-24)/512);i<=Math.floor((x+24)/512);i++)
    for(let j=Math.floor((z-24)/512);j<=Math.floor((z+24)/512);j++)load(i,j)
  let gap=64
  for(const {a,b} of obstacles.at(x,z))gap=Math.min(gap,d2Line(x,z,a,b))
  for(const [u,v,heading,w,h] of furniture){
    const dx=x-u,dz=z-v
    if(Math.abs(dx)>w+h+9||Math.abs(dz)>w+h+9)continue
    const c=Math.cos(heading),s=Math.sin(heading)
    const rx=Math.max(0,Math.abs(dx*c+dz*s)-w/2),rz=Math.max(0,Math.abs(dz*c-dx*s)-h/2)
    gap=Math.min(gap,rx*rx+rz*rz)
  }
  return Math.sqrt(gap)
}

