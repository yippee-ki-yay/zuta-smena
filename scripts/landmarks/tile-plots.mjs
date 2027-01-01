// Decode exterior and courtyard rings in the same order as the collision tiles.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {ground} from './ground.mjs'

export function tilePlots(tiles){
  const plots=new Map()
  for(const [i,j] of tiles){
    const tile=new URL(`../../public/map/b/${i}_${j}.bg`,import.meta.url)
    for(const [id,,,,,r] of JSON.parse(gunzipSync(readFileSync(tile)))){
      plots.set(id,(Array.isArray(r[0])?r:[r]).map(loop=>Array.from({length:loop.length/2},(_,k)=>
        [512*i+loop[2*k]/10,512*j+loop[2*k+1]/10])))
    }
  }
  return (anchor,id)=>{
    const rings=plots.get(id)
    if(!rings)throw Error('Missing plot '+id)
    const base=ground(...anchor)
    const heights=rings[0].map(p=>ground(...p)-base+.02)
    const [plan,...holes]=rings.map(r=>r.map(([x,z])=>[x-anchor[0],z-anchor[1]]))
    return {plan,holes,low:Math.min(...heights),high:Math.max(...heights)}
  }
}
