import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Heights,Roads} from '../src/geo'

// Exercise the actual shipped map, including the OSM turn restrictions.
const gz=(file:string)=>gunzipSync(readFileSync('public/'+file))
export const raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const terrain=gz('map/terrain.bin')
export const roads=new Roads(new Heights(new Uint16Array(terrain.buffer,terrain.byteOffset,terrain.byteLength/2),raw('map/levels')),
  raw('map/roads'),raw('map/outline'),raw('map/turns'))
