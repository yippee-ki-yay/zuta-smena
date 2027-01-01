// Put the old, wider map back around the city that focus.py compiles.
//
//   node scripts/old-map.mjs .cache/focus/wide [staged-map]
//
// The city's own files always win. The old map only fills in what lies beyond
// them, so running this twice changes nothing. Run it after scripts/focus.py
// and before the scripts that solve levels or place stops.
import {readFileSync,writeFileSync,readdirSync,existsSync,copyFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'

const wide=process.argv[2],out=process.argv[3]??'public/map'
assert.ok(wide&&existsSync(join(wide,'roads.bg')),'Pass the folder of the wide map')
assert.notEqual(resolve(wide),resolve(out),'Keep the source atlas separate from the staged map')
const area=JSON.parse(readFileSync('src/area.json','utf8')),{whole}=area
const load=(dir,file)=>JSON.parse(gunzipSync(readFileSync(join(dir,file))).toString())
const save=(file,data)=>{
  const text=JSON.stringify(data)
  if(existsSync(join(out,file))&&gunzipSync(readFileSync(join(out,file))).toString()===text)return
  writeFileSync(join(out,file),gzipSync(text,{level:9}))
}
const inZone=(x,z)=>{
  let c=false
  for(let i=0,j=area.ring.length-1;i<area.ring.length;j=i++){
    const [ax,az]=area.ring[i],[bx,bz]=area.ring[j]
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c
  }
  return c
}

// Streets. Some ways of the city have been moved since. A street of the old
// map that ends on one of them has to follow, or the two come apart.
const key=(x,z)=>x+','+z
function streets(){
  const [names,ways,signals]=load(out,'roads.bg'),[oldNames,oldWays,oldSignals]=load(wide,'roads.bg')
  const known=new Map(ways.map(w=>[w[0],w])),index=new Map(names.map((n,i)=>[n,i])),moved=new Map(),kept=new Set()
  for(const old of oldWays){
    const now=known.get(old[0])
    if(!now)continue
    if(now[8].length<old[8].length)now[8]=old[8],now[9]=old[9]
    for(let i=0;i<now[8].length;i+=2){
      const a=key(old[8][i],old[8][i+1]),b=[now[8][i],now[8][i+1]]
      if(a===key(...b))kept.add(a)
      else moved.set(a,b)
    }
  }
  const place=(x,z)=>kept.has(key(x,z))?[x,z]:moved.get(key(x,z))??[x,z]
  let joints=0
  // Ada Mall's parking ramps. focus.py leaves them out as well.
  const added=oldWays.filter(w=>!known.has(w[0])&&w[0]!==692594457&&w[0]!==692594459)
  for(const w of added){
    const name=oldNames[w[7]]
    if(!index.has(name)){index.set(name,names.length);names.push(name)}
    w[7]=index.get(name)
    for(let i=0;i<w[8].length;i+=2){
      const [x,z]=place(w[8][i],w[8][i+1])
      if(x!==w[8][i]||z!==w[8][i+1])joints++
      w[8][i]=x;w[8][i+1]=z
    }
    ways.push(w)
  }
  const lit=new Set(signals.map(s=>key(s[0],s[1])))
  const gone=new Set([692594457,692594459])
  for(const s of oldSignals){
    [s[0],s[1]]=place(s[0],s[1])
    if(!lit.has(key(s[0],s[1])))signals.push(s)
  }
  const nodes=new Set(ways.flatMap(w=>w[8].flatMap((v,i)=>i%2?[]:[key(v,w[8][i+1])])))
  const controls=signals.filter(s=>nodes.has(key(s[0],s[1])))
  save('roads.bg',[names,ways,controls])
  const rules=load(out,'turns.bg'),seen=new Set(rules.map(r=>r.join()))
  for(const r of load(wide,'turns.bg')){
    [r[1],r[2]]=place(r[1],r[2])
    if(!seen.has(r.join())&&!gone.has(r[0])&&!gone.has(r[3])&&nodes.has(key(r[1],r[2])))rules.push(r)
  }
  save('turns.bg',rules)
  console.log(added.length,'streets added,',joints,'points moved to meet the city')
  return {ways:ways.length,intersections:controls.length,turnRules:rules.length}
}

// Tiles. At the rim of the city a tile holds only the houses near the zone.
function tiles(){
  let added=0,pairs=0
  const count={}
  for(const file of readdirSync(join(wide,'b')).filter(f=>f.endsWith('.bg'))){
    pairs++
    if(!existsSync(join(out,'s',file)))copyFileSync(join(wide,'s',file),join(out,'s',file))
    const old=load(wide,'b/'+file),now=existsSync(join(out,'b',file))?load(out,'b/'+file):[]
    const have=new Set(now.map(b=>JSON.stringify(b))),rest=old.filter(b=>!have.has(JSON.stringify(b)))
    added+=rest.length
    count[file]=now.length+rest.length
    if(rest.length)save('b/'+file,[...now,...rest])
    else if(!existsSync(join(out,'b',file)))copyFileSync(join(wide,'b',file),join(out,'b',file))
  }
  console.log(added,'buildings added')
  return {tilePairs:pairs,allBuildings:Object.values(count).reduce((a,b)=>a+b,0)}
}

function labels(){
  // Everything the city's own index leaves out, down to its very rim.
  const city=new Set(load(out,'places.bg').map(p=>JSON.stringify(p)))
  const old=load(wide,'places.bg').filter(p=>!city.has(JSON.stringify(p)))
  save('places-old.bg',old)
  const near=load(out,'districts.bg').filter(([,x,z])=>inZone(x,z)),used=new Set(['Beograd','Beograd (Stari grad)','Čukarica',...near.map(d=>d[0])])
  save('districts.bg',[...near,...load(wide,'districts.bg').filter(([n,x,z])=>!used.has(n)&&!inZone(x,z))])
  const towers=load(out,'horizon.bg'),have=new Set(towers.map(t=>JSON.stringify(t)))
  save('horizon.bg',[...towers,...load(wide,'horizon.bg').filter(t=>!have.has(JSON.stringify(t)))])
  return {oldPlaces:old.length}
}

const stats=JSON.parse(readFileSync(join(out,'coverage.json'),'utf8'))
Object.assign(stats,streets(),tiles(),labels())
stats.grid={...whole,columns:1+(whole.east-whole.west)/16,rows:1+(whole.south-whole.north)/16}
stats.cityGrid=area.grid
const terrain=readFileSync(join(wide,'terrain.bin'))
assert.equal(gunzipSync(terrain).length,2*stats.grid.columns*stats.grid.rows)
writeFileSync(join(out,'terrain.bin'),terrain)
copyFileSync(join(wide,'outline.bg'),join(out,'outline.bg'))
// The city keeps its sharper distant ground in terrain-far.webp.
copyFileSync(join(wide,'terrain-far.webp'),join(out,'terrain-old.webp'))
writeFileSync(join(out,'coverage.json'),JSON.stringify(stats))
const totals=JSON.parse(readFileSync(join(out,'buildings.json'),'utf8')),all=JSON.parse(readFileSync(join(wide,'buildings.json'),'utf8'))
for(const k of Object.keys(totals))if(k in all)totals[k]=all[k]
writeFileSync(join(out,'buildings.json'),JSON.stringify(totals))
console.log(stats.tilePairs,'tiles,',stats.allBuildings,'buildings')
