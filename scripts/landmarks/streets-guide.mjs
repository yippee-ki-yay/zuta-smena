// node --import tsx scripts/landmarks/streets-guide.mjs
// Produces an offline comparison from two sets of in-engine captures.
// Only the links to the game and Google Maps need an internet connection.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {availableParallelism} from 'node:os'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {streetStarts} from '../../src/places.ts'
import {roads} from '../../tests/roads.ts'
import {districts,catalog} from './streets-catalog.mjs'
import {views} from './streets-views.mjs'

const file=p=>readFileSync(p,'utf8')
const base=new URL(process.env.PLAY_URL||'https://01a29fc0a8df759b9a1ed79cb37fc3fb-production.patchusercontent.com/')
const capRoot=resolve('artifacts/streets'),cache='.cache/streets/webp'
const before=(process.env.BEFORE||'baseA baseB baseC').split(' ')
const after=(process.env.AFTER||'streetA streetB streetC').split(' ')
if(process.argv.includes('--filter')){
  console.log('^('+catalog.map(a=>a[0]).join('|')+')$')
  process.exit(0)
}
mkdirSync(cache,{recursive:true})
function captures(sets){
  const index=new Map()
  for(const tag of sets){
    assert.match(tag,/^[\w-]+$/)
    const dir=capRoot+'/'+tag
    if(!existsSync(dir+'/results.json'))continue
    const summary=JSON.parse(file(dir+'/results.json'))
    assert.deepEqual(summary.errors,[])
    for(const r of summary.results)index.set(r.name+'-'+r.cond,{...r,path:dir+'/'+r.name+'-'+r.cond+'.jpg'})
  }
  return index
}
const old=captures(before),recent=captures(after)
function viewpoint(row){
  const [x,y,z,u,h,v]=row.sight
  // Projected local metres from the same conversion as src/geo.ts.
  const lat=(44.81-z/111130).toFixed(6),lon=(20.46+x/79100).toFixed(6)
  const heading=((Math.atan2(u-x,z-v)*180/Math.PI)+360)%360
  const pitch=Math.atan2(h-y,Math.hypot(u-x,v-z))*180/Math.PI
  const fov=Math.min(100,Math.max(10,2*Math.atan(1.6*Math.tan(row.fov*Math.PI/360))*180/Math.PI))
  const url=new URL('https://www.google.com/maps/@')
  url.search=new URLSearchParams({api:'1',map_action:'pano',viewpoint:lat+','+lon,
    heading:heading.toFixed(1),pitch:pitch.toFixed(1),fov:fov.toFixed(1)})
  return {sv:url.href,x:Math.round(x),z:Math.round(z),heading:Math.round(heading)}
}
async function picture(row,width,quality){
  const input=readFileSync(row.path)
  const id=createHash('sha256').update(input).digest('hex').slice(0,26)
  const name=cache+'/'+id+'-'+width+'-'+quality+'.webp'
  if(!existsSync(name)){
    const info=await sharp(input).metadata()
    assert.ok(Math.abs(info.width/info.height-1.6)<.003)
    const buf=await sharp(input).resize({width,withoutEnlargement:true}).webp({quality,effort:4}).toBuffer()
    writeFileSync(name,buf)
  }
  return 'data:image/webp;base64,'+readFileSync(name,'base64')
}
async function entry([id,slug,group,title,note]){
  const start=streetStarts.get(slug)
  assert.ok(start,slug)
  const url=new URL(base)
  url.searchParams.set('street',slug)
  const details={id,street:start.title,title,group,note,play:url.href}
  for(const mode of ['night','day']){
    const key=id+'-'+mode,a=old.get(key),b=recent.get(key)
    assert.ok(a&&b,'Missing matched pair '+key)
    assert.deepEqual(a.sight,b.sight,key)
    assert.equal(a.fov,b.fov)
    assert.equal(b.error,0)
    assert.equal(a.error,0)
    assert.equal(b.hdr,true)
    assert.equal(a.hdr,true)
    if(mode==='night'){
      Object.assign(details,viewpoint(b))
      details.thumb=await picture(b,168,77)
    }
    details[mode]=[await picture(a,1160,73),await picture(b,1440,86)]
  }
  return details
}
function chart(group,shots){
  // A small static base map is cheaper than shipping road or tile files.
  const subset=shots.filter(p=>group===p.group),w=720,h=320
  const xs=subset.map(p=>p.x),zs=subset.map(p=>p.z)
  const limits=vals=>[Math.min(...vals),Math.max(...vals)]
  const [west,east]=limits(xs),[north,south]=limits(zs)
  const x0=(west+east)/2,z0=(north+south)/2
  const scale=Math.min((w-105)/(east-west),(h-90)/(south-north))
  const map=(x,z)=>[Math.round(w/2+(x-x0)*scale),Math.round(h/2+(z-z0)*scale)]
  for(const p of subset)p.map=map(p.x,p.z)
  const inFrame=([x,y])=>x>=-120&&x<=w+120&&y>=-120&&y<=h+120
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="320"><rect width="100%" height="100%" fill="#20262c"/>'
  for(const [layer,fill] of [[roads.green,'#243932'],[roads.water,'#1a4456']]){
    let path=''
    for(const group of layer){
      const segments=group.map(loop=>{
        const a=[]
        for(let i=0;i<loop.length;i+=2)a.push(map(loop[i],loop[i+1]))
        return a
      })
      if(segments[0]?.some(inFrame))path+=segments.map(p=>'M'+p.join(' ')+'Z').join(' ')
    }
    if(path)svg+='<path fill="'+fill+'" fill-rule="evenodd" d="'+path+'"/>'
  }
  const lines=['','','']
  for(const r of roads.roads){
    if(!r.idx||r.tunnel)continue
    const ps=r.points.map(p=>map(p.x,p.z))
    if(ps.some(inFrame))lines[r.idx>4?2:r.idx>2?1:0]+='M'+ps.join(' ')
  }
  for(const [i,path]of lines.entries())if(path)svg+='<path fill="none" stroke="'+['#41484f','#515960','#68717b'][i]+'" stroke-linecap="round" stroke-width="'+[1.25,2.2,3.4][i]+'" d="'+path+'"/>'
  return sharp(Buffer.from(svg+'</svg>')).png({palette:true,quality:82}).toBuffer().then(b=>'data:image/png;base64,'+b.toString('base64'))
}

function fonts(){
  let css='',licenses=''
  for(const [pkg,style]of [['@fontsource-variable/manrope','wght-normal'],['@fontsource/barlow-condensed','800-italic']]){
    const name=pkg.split('/')[1],dir='node_modules/'+pkg
    licenses+='\n'+name+'\n'+file(dir+'/LICENSE')
    for(const chars of ['latin','latin-ext']){
      const buf=readFileSync(dir+'/files/'+name+'-'+chars+'-'+style+'.woff2')
      css+='@font-face{font-family:'+name+';font-weight:'+(name==='manrope'?'200 800':'800;font-style:italic')+
        ';src:url(data:font/woff2;base64,'+buf.toString('base64')+') format("woff2");'+
        (chars==='latin-ext'?'unicode-range:U+0100-024F,U+1E00-1EFF;':'')+'}\n'
    }
  }
  return css+'/* '+licenses.replaceAll('*/','')+' */'
}
assert.equal(new Set(views.map(p=>p[0])).size,views.length,'View names must be unique')
assert.equal(new Set(catalog.map(p=>p[0])).size,catalog.length)
const shots=[],queue=catalog.map((_,i)=>i)
await Promise.all(Array.from({length:Math.min(5,availableParallelism())},async()=>{
  while(queue.length){
    const i=queue.shift()
    shots[i]=await entry(catalog[i])
  }
}))
const maps=await Promise.all(districts.map((_,i)=>chart(i,shots)))
const template=file('scripts/landmarks/streets-guide.html')
const data=JSON.stringify({shots,districts,maps}).replaceAll('<','\\u003c')
const output=template.replace('/*FONTS*/',()=>fonts()).replace('/*EMBED*/',()=>data)
writeFileSync('artifacts/Belgrade-streets.html',output)
console.log(shots.length,'matched locations,',shots.length*4,'renders,',(Buffer.byteLength(output)/1048576).toFixed(2),'MiB')
