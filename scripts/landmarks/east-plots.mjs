// Local outlines from the same decimetre tiles used for collision.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {ground} from './ground.mjs'
const plots=new Map()
for(const [i,j] of [[4,5],[6,3],[7,3],[9,7],[10,7],[11,7],[14,9],[14,10],[15,9]]){
  const tile=new URL(`../../public/map/b/${i}_${j}.bg`,import.meta.url)
  for(const [id,,,,,r] of JSON.parse(gunzipSync(readFileSync(tile)))){
    if(!Array.isArray(r[0]))plots.set(id,Array.from({length:r.length/2},(_,k)=>[512*i+r[2*k]/10,512*j+r[2*k+1]/10]))
  }
}
export function plot(anchor,id){
  const points=plots.get(id)
  if(!points)throw new Error('Missing east plot '+id)
  const heights=points.map(p=>ground(...p)-ground(...anchor)+.02)
  return {plan:points.map(([x,z])=>[x-anchor[0],z-anchor[1]]),low:Math.min(...heights),high:Math.max(...heights)}
}
