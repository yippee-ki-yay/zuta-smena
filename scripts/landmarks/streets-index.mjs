// Generate a reviewable inventory of the new streets from the runtime registry.
// node --import tsx scripts/landmarks/streets-index.mjs
import assert from 'node:assert/strict'
import {writeFileSync,statSync} from 'node:fs'
import {landmarks} from '../../src/landmarks.ts'
import {streetStarts} from '../../src/places.ts'
import {catalog,districts} from './streets-catalog.mjs'

const base=process.env.PLAY_URL||'https://01a29fc0a8df759b9a1ed79cb37fc3fb-production.patchusercontent.com/'
const routes=[
  ['vasina','studenti','prolaz','uzun','kolarceva','makedonska','nusiceva','francuska'],
  ['petar','dusan'],
  ['kaplari','pupin','merkator','umetnosti','zorana']
]
const streets=[
  ['vasina','kolar','press','nusic','francuska'],
  ['vasina','petar','drapsin','spoj','dorstreet','dusan'],
  ['kaplari','yubc','pupin','blok30']
]
const groups=streets.map((ids,i)=>ids.flatMap(prefix=>landmarks.filter(p=>{
  if(!p.id.startsWith(prefix+'-'))return false
  if(prefix==='vasina')return Number(/^vasina-(?:transped|tekstil|andiamo|centrala|zmaja)$/.test(p.id))===i
  return true
})))
const sites=groups.flat(),outlines=sites.flatMap(p=>p.remove)
assert.equal(new Set(sites.map(s=>s.id)).size,sites.length)
assert.equal(new Set(outlines).size,outlines.length)
const size=sites.reduce((s,p)=>s+statSync('public/landmarks/'+p.id+'.lm').size,0)
const doc=[
  '# Žuta Smena · Building and shop index',
  '',
  '[Compare the game views](Belgrade-streets.html) · [Watch the drive](Zuta-Smena-streets.mp4)',
  '',
  'This update covers **'+outlines.length+' mapped building and building-part outlines** in '+sites.length+' groups. The groups include linked wings, adjoining shops and a public garden. Their compressed model files total '+(size/1048576).toFixed(2)+' MiB.',
  '',
  'The first links launch the taxi on a nearby road. Select a site name for the photographic references, dates and modelling assumptions. The numbers open the corresponding OpenStreetMap ways or relations. Multiple tenants can share a single mapped shape. The street tour links to Google Street View separately.',
  '',
  'Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).'
]
for(const [i,sites]of groups.entries()){
  const drive=routes[i].map(id=>'['+streetStarts.get(id).title+']('+base+'?street='+id+')').join(' · ')
  const count=catalog.filter(a=>a[2]===i).length
  doc.push('','## '+districts[i],'',sites.length+' groups · '+sites.flatMap(p=>p.remove).length+' mapped outlines · '+count+' day and night comparisons','',drive,'',
    '| Site and references | Mapped shapes |','|---|---|')
  for(const p of sites){
    const page=p.id.split('-')[0]
    statSync('scripts/landmarks/'+page+'.md')
    const name=p.name.replaceAll('|',' / ')
    const plots=p.remove.map(id=>'['+Math.abs(id)+'](https://www.openstreetmap.org/'+(id<0?'relation/':'way/')+Math.abs(id)+')')
    if(p.id==='francuska-vasa')plots.push('[Memorial and plantings](https://www.openstreetmap.org/node/635725490)')
    assert.ok(plots.length,p.id)
    doc.push('| ['+name+'](../scripts/landmarks/'+page+'.md) | '+plots.join(', ')+' |')
  }
}
writeFileSync('artifacts/Belgrade-buildings.md',doc.join('\n')+'\n')
console.log(sites.length+' groups, '+outlines.length+' mapped outlines and '+catalog.length+' comparison views')

