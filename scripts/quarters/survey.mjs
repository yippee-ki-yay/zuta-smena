// node --import tsx scripts/quarters/survey.mjs
// Compiles src/quarters/known.json from .cache/areas.ndjson: the few hundred
// houses east of the Sava whose year or roof is mapped. These facts beat the
// draw by neighbourhood in src/quarters/looks.ts.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {quarterAt} from '../../src/quarters/rings.ts'
const shipped=new Set()
for(const f of readdirSync('public/map/b')){
  const raw=readFileSync('public/map/b/'+f)
  for(const b of JSON.parse(raw[0]===31?gunzipSync(raw):raw))shipped.add(b[0])
}
const roofs={flat:1,gabled:2,saltbox:2,double_saltbox:2,'half-hipped':3,hipped:3,pyramidal:3,mansard:4,gambrel:4}
const out={}
for(const line of readFileSync('.cache/areas.ndjson','utf8').split('\n')){
  if(!line.includes('"building"'))continue
  const row=JSON.parse(line),id=row[0],tags=row.at(-1),[x,z]=row[1][0]
  if(!shipped.has(id)||!quarterAt(x,z))continue
  const year=+(tags.start_date?.match(/\d{4}/)?.[0]??0),roof=roofs[tags['roof:shape']]??0
  if(year>1600||roof)out[id]=[year,roof]
}
const list=Object.entries(out).sort((a,b)=>a[0]-b[0])
writeFileSync('src/quarters/known.json','{\n'+list.map(([id,v])=>`"${id}":${JSON.stringify(v)}`).join(',\n')+'\n}\n')
console.log(list.length,'houses with a mapped year or roof')
