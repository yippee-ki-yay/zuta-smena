// Writes the mapped footways of every baked tile, which people walk along, to
// native/baked/tiles/<x>_<z>.walks.json. Run it after bake.mts; it leaves all
// of its files as they are.
//   node --import tsx native/tools/bake-walks.mts
import './browser.mts'
import {root} from './browser.mts'
import {readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

// tsx looks for typed arrays on `self` when it reads a large file.
Object.setPrototypeOf((globalThis as any).self,globalThis)
await import('../../src/tile.worker.ts')
const {Roads,TILE}=await import('../../src/geo.ts')
const {landmarks}=await import('../../src/landmarks.ts')
const {wearPaths}=await import('../../src/motorway/edges.ts')
const {verges}=await import('../../src/city-trees/rows.ts')
const {groundPaths}=await import('../../src/city-things/streets.ts')

// What City.dispatch hands to a worker, without the City and its meshes.
const folder=join(root,'native/baked/tiles'),roads=await Roads.load(),worker=new Worker('') as any
worker.postMessage({heights:roads.land.data,levels:roads.land.levels,remove:landmarks.flatMap((l:any)=>l.remove),base:'file:///game/',compact:false})
for(const file of readdirSync(folder)){
  if(!file.endsWith('.walls.json'))continue
  const key=file.slice(0,-'.walls.json'.length),[tx,tz]=key.split('_').map(Number),at=[tx*TILE,tz*TILE] as const
  const tile=await new Promise<any>((done,fail)=>{
    worker.onmessage=({data}:any)=>done(data);worker.onerror=fail
    worker.postMessage({tx,tz,key,wear:wearPaths(roads,tx,tz),foot:wearPaths(roads,tx,tz,true),streets:groundPaths(roads,...at),verges:verges(roads,...at)})
  })
  if(tile.error)throw new Error(tile.error)
  const walks=tile.ground.props.walks.map(({ax,az,bx,bz}:any)=>({ax,az,bx,bz}))
  writeFileSync(join(folder,key+'.walks.json'),JSON.stringify(walks))
  console.log(key,walks.length,'footways')
}
