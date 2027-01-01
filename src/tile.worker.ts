/// <reference lib="webworker" />
import {Heights, TILE, read, type RawSurface, type RawBuilding} from './geo'
import {transferBatch} from './mesh'
import {architecture} from './architecture'
import {surroundings} from './quarters/surroundings'
import {tanks} from './gray/power'
import {passages} from './passages'
import {canopyOutlines} from './novi/stairwells'
import {terrain} from './terrain'
import {partitionCity, packTrim, type CityCell} from './render/city-cells'

let land:Heights,remove:Set<number>,base:string,compact=false
export interface TileResult {
  key:string; tx:number;tz:number
  buildings:ReturnType<typeof architecture>
  cells:{shell:CityCell[];details:CityCell[]}
  ground:ReturnType<typeof terrain>
}
const worker=self as unknown as DedicatedWorkerGlobalScope
worker.onmessage=async({data})=>{
  if(data.heights){
    base=data.base;compact=data.compact
    land=new Heights(data.heights,data.levels)
    remove=new Set<number>(data.remove)
    return
  }
  const {tx,tz,key}=data
  try{
    const ox=TILE*tx,oz=TILE*tz
    const [s,b]=await Promise.all([read<RawSurface>(base+'map/s/'+key+'.bg'),read<RawBuilding[]>(base+'map/b/'+key+'.bg')])
    // Branko’s masonry pier has an OSM building outline but ends below the deck.
    const bodies=passages(key,b.filter(v=>v[0]!==824633146&&!canopyOutlines.has(v[0])&&!tanks.has(v[0])))
    const plots=await surroundings(tx,tz,data.wear,data.foot,bodies,base)
    const buildings=architecture(ox,oz,land,bodies,remove,false,plots,compact)
    const ground=terrain(ox,oz,land,s,bodies,data.wear,data.streets,data.verges,data.foot,plots.drives)
    const cells={
      shell:partitionCity(buildings.shell,ox,oz,TILE),
      details:partitionCity(buildings.details,ox,oz,TILE)
    }
    // Phones already release the entire shared array on the first upload.
    if(!compact)packTrim(buildings.details,cells.details)
    const result:TileResult={key,tx,tz,buildings,ground,cells}
    worker.postMessage(result,[
      ...transferBatch(buildings.shell),...transferBatch(buildings.details),...transferBatch(ground.floor),...transferBatch(ground.edge),...transferBatch(ground.water),
      ground.mask,ground.samples.buffer,ground.tarmac.buffer,buildings.signs
    ])
  }catch(e){
    worker.postMessage({key,tx,tz,error:String(e)+'\n'+(e as Error).stack})
  }
}
