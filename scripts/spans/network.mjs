import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Roads,Heights} from '../../src/geo.ts'
const bg=name=>gunzipSync(readFileSync('public/map/'+name))
const json=name=>JSON.parse(bg(name+'.bg').toString('utf8'))
export const roads = new Roads(new Heights(new Uint16Array(bg('terrain.bin').buffer),json('levels')),json('roads'),json('outline'),json('turns'))
