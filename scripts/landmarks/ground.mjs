// Offline landmark baking uses the exact same bilinear height samples as the taxi.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const root=new URL('../../public/map/',import.meta.url)
const bounds=new URL('coverage.json',root)
const data=gunzipSync(readFileSync(new URL('terrain.bin',root)))
const {west,north,columns,rows}=existsSync(bounds)
  ?JSON.parse(readFileSync(bounds,'utf8')).grid
  :{west:-12288,north:-8192,columns:1409,rows:1281}
if(data.length!==2*columns*rows)throw new Error('Mismatched map grid')
const lerp=(a,b,t)=>a+(b-a)*t
const value=i=>data.readUInt16LE(i*2)
export function ground(x,z){
  const u=Math.max(0,Math.min(columns-1.0001,(x-west)/16))
  const v=Math.max(0,Math.min(rows-1.0001,(z-north)/16))
  const i=Math.floor(u),j=Math.floor(v),k=i+j*columns,t=u-i
  return 60+.01*lerp(lerp(value(k),value(k+1),t),lerp(value(k+columns),value(k+columns+1),t),v-j)
}
export const relative=(x,z,cx,cz)=>ground(x,z)-ground(cx,cz)
