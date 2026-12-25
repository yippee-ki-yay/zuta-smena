import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { Roads, Heights, d2Seg } from '../src/geo.ts'
const bytes=path=>gunzipSync(readFileSync('public/map/'+path))
export const loadRoads=()=>{
 const terrain=bytes('terrain.bin')
 const json=path=>JSON.parse(bytes(path+'.bg').toString())
 return new Roads(new Heights(new Uint16Array(terrain.buffer,terrain.byteOffset,terrain.length/2),json('levels')),json('roads'),json('outline'),json('turns'))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const r=loadRoads(),[x,z,rad=35]=process.argv.slice(2).map(Number)
 for(const s of r.grid.within(x,z,rad))if(d2Seg(s,x,z)<rad*rad){
  const v=n=>n.toFixed(1),fmt=p=>v(p.x)+','+v(p.z)+(p.signal?'*'+p.signal:'')
  console.log(s.road.id,s.road.name,fmt(s.a),'→',fmt(s.b),'a',s.angle.toFixed(2),s.road.idx,s.road.lanes+'×'+v(s.road.width/s.road.lanes)+'m',s.road.one?'→':'↔',s.elevated?'elevated':'')
 }
}
