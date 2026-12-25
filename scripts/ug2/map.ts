// The shipped map of Belgrade, read in Node.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Heights,Roads,type RawBuilding,type RawSurface} from '../../src/geo'
const root=new URL('../../public/',import.meta.url)
const gz=(file:string)=>gunzipSync(readFileSync(new URL(file,root)))
const json=<T>(file:string)=>JSON.parse(gz('map/'+file+'.bg').toString()) as T
export function loadMap(){
  const t=gz('map/terrain.bin')
  const land=new Heights(new Uint16Array(t.buffer,t.byteOffset,t.byteLength/2),json('levels'))
  return {
    roads:new Roads(land,json('roads'),json('outline'),json('turns')),
    surface:(key:string)=>json<RawSurface>('s/'+key),
    buildings:(key:string)=>json<RawBuilding[]>('b/'+key),
    skyline:()=>new Uint8Array(gz('landmarks/distant.bg'))
  }
}
export type CityMap=ReturnType<typeof loadMap>
