// Solve one consistent set of heights for every bridge, ramp and the streets
// around them, and write public/map/levels.bg. See scripts/spans/README.md.
//
//   node --import tsx scripts/spans/levels.mjs
//   node --import tsx scripts/spans/levels.mjs --outer
//
// --outer solves only the groups of bridges on the old map that leave a street
// below without room for a car, and adds them to the levels that are there.
// The 16 m height map averages the levels of an interchange, and each deck was
// first graded on its own. Here all decks and nearby streets share unknown
// heights, tied by four rules: carriageways that join or lie side by side meet
// at one height, crossing roads keep a lorry's headroom, grades stay drivable,
// and everything else stays as close to the map as it can.
import {gunzipSync,gzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import {Roads,Heights,inside,onSeg,closestT,d2Seg,mix} from '../../src/geo.ts'
import {cuts} from '../../src/spans/profiles.ts'
import {family} from '../../src/spans/decks.ts'
import {late} from '../../src/spans/levels.ts'
import {ada,buildPath,viaduct} from '../../src/trams/network.ts'
import {along as forth,across} from '../../src/motorway/cut.ts'
import {carve,settled,grounded,plateau} from './relief.mjs'

const bg=name=>gunzipSync(readFileSync('public/map/'+name))
const json=name=>JSON.parse(bg(name+'.bg').toString('utf8'))
const [tramWays]=JSON.parse(gunzipSync(readFileSync('public/trams/network.bg')))
const OUTER=process.argv.includes('--outer'),solved=OUTER?json('levels'):null
// Loaded without levels.bg, so a rebuild never starts from its own result.
// The bridges of the old map come on top of it.
const roads=new Roads(new Heights(new Uint16Array(bg('terrain.bin').buffer),solved??undefined),json('roads'),json('outline'),json('turns'))
const land=roads.land

const SLAB=1.09,HEADROOM=4.36,REACH=95,STATION=8
const layers=new Map(),railLayers=new Map(),rails=[]
for(const line of readFileSync('.cache/ways.ndjson','utf8').split('\n')){
  if(!line)continue
  const [id,points,t]=JSON.parse(line)
  const span=t.bridge&&t.bridge!=='no',bore=t.tunnel&&t.tunnel!=='no'
  if(t.highway)layers.set(id,t.layer?+t.layer:span?1:bore?-1:0)
  if(t.railway)railLayers.set(id,t.layer?+t.layer:span?1:bore?-1:0)
  if(['tram','light_rail','rail'].includes(t.railway)&&!span&&!bore&&!(+t.layer<0))rails.push(points)
}
const layer=r=>layers.get(r.id)??(r.bridge?1:0)
// A street carried on past the mapped end of a bridge counts as its deck.
const tier=s=>s.elevated&&!s.road.bridge?Math.max(1,layer(s.road)):layer(s.road)
const buried=s=>s.road.tunnel||cuts.has(s)

// ---- unknowns -----------------------------------------------------------
const X0=[],vars=[]                       // initial height; {x,z,deck,base}
const nodeVar=new Map()
const unknown=(x,z,y,deck)=>{vars.push({x,z,deck,base:land.at(x,z)});X0.push(y);return vars.length-1}
const deckCells=new Set()
const cell=(x,z)=>Math.floor(x/16)*65536+Math.floor(z/16)
const decks=[]
const cramped=OUTER?outer():null
for(const r of roads.roads)for(const s of r.segments)if(s.elevated&&!buried(s)&&(OUTER?cramped.has(s):inside((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,-220))){
  decks.push(s)
  for(let d=0;d<=s.length;d+=8){const p=onSeg(s,d/s.length);deckCells.add(cell(p.x,p.z))}
}
/** Bridges of the old map over a street with less than a car's height to
 * spare, and decks that overlap at two heights, with every other deck that
 * joins them or stands close by. */
function outer(){
  // A bridge crossing the edge of the detailed map can have solved segments
  // at only one end. Refit the entire way if the other end needs headroom.
  const partial=new Set(roads.roads.filter(r=>{
    const rows=solved.decks[r.id]
    return rows&&r.segments.some(s=>s.elevated&&!buried(s)&&!rows.some(([i])=>i===s.i))
  }))
  const free=s=>s.elevated&&!buried(s)&&(!solved.decks[s.road.id]||partial.has(s.road)),found=new Set(),todo=[]
  const add=s=>{if(free(s)&&!found.has(s)){found.add(s);todo.push(s)}}
  for(const r of roads.roads)for(const s of r.segments){
    if(!free(s))continue
    let joined
    for(const q of roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+8)){
      if(q.road===r||buried(q))continue
      const n=Math.ceil(q.length),over=cross(s,q)&&Math.abs(s.dx*q.dz-s.dz*q.dx)>.1
      for(let i=0;i<=n;i++){
        const p=onSeg(q,i/n),t=closestT(s,p.x,p.z)
        if(t<=0||t>=1||d2Seg(s,p.x,p.z,t)>(r.width/2+(q.elevated?q.road.width/2-.3:0))**2)continue
        const room=mix(s.ya,s.yb,t)-roads.height(q,i/n)
        if(q.elevated&&!over){if(Math.abs(room)>.25&&Math.abs(room)<3.1){add(s);add(q)};continue}
        // The slab takes a metre of the room.
        if(room<(over?-1:.35)||room>(over?4.2:3.1))continue
        // The streets that a bridge lands on lie below its ends as well.
        joined??=around(s,60)
        if(!joined.has(q.a)&&!joined.has(q.b)){add(s);break}
      }
    }
  }
  const seeds=found.size
  while(todo.length){
    const s=todo.pop()
    for(const n of [s.a,s.b])n.links.forEach(add)
    for(const q of roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+REACH))add(q)
  }
  console.log('cramped',seeds,'pieces, solving',found.size,'on',new Set([...found].map(s=>s.road.id)).size,'bridges')
  return found
}
const close=(x,z)=>{
  const n=Math.ceil(REACH/16)
  let best=1e9
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    if(!deckCells.has((Math.floor(x/16)+i)*65536+Math.floor(z/16)+j))continue
    best=Math.min(best,Math.hypot(i,j)*16)
  }
  return best
}
const pieces=[]                           // {s,a,b,t0,t1}: a linear part of a segment
const bySeg=new Map()
const piece=p=>{pieces.push(p);if(!bySeg.has(p.s))bySeg.set(p.s,[]);bySeg.get(p.s).push(p)}
const atNode=(n,y,deck)=>{
  if(!nodeVar.has(n))nodeVar.set(n,unknown(n.x,n.z,y,deck))
  else if(deck)vars[nodeVar.get(n)].deck=true
  return nodeVar.get(n)
}
for(const s of decks)piece({s,a:atNode(s.a,s.ya,true),b:atNode(s.b,s.yb,true),t0:0,t1:1})
for(const r of roads.roads)for(const s of r.segments){
  if(s.elevated||buried(s))continue
  const n=Math.max(1,Math.ceil(s.length/STATION)),near=[]
  for(let i=0;i<=n;i++){const p=onSeg(s,i/n);near.push(close(p.x,p.z)<REACH)}
  if(!near.some(Boolean))continue
  let last
  for(let i=0;i<=n;i++){
    const node=i===0?s.a:i===n?s.b:null
    const keep=near[i]||near[i-1]||near[i+1]
    if(!keep){last=undefined;continue}
    const p=onSeg(s,i/n)
    const v=node?atNode(node,land.at(node.x,node.z),false):unknown(p.x,p.z,land.at(p.x,p.z),false)
    if(last!==undefined)piece({s,a:last,b:v,t0:(i-1)/n,t1:i/n})
    last=v
  }
}
// Streets that meet a deck are anchored to the ground, so take their variables
// as ground: only nodes with nothing but decks are free of it.
for(const [n,v] of nodeVar){
  vars[v].free=n.links.every(q=>q.elevated&&!buried(q))&&n.links.length>1
  // A tunnel ramp has its own profile. Meet it where it is.
  const fixed=n.links.find(buried)
  if(fixed){vars[v].fixed=true;X0[v]=fixed.a===n?fixed.ya:fixed.yb}
}
for(const q of vars)if(settled(q.x,q.z)||!q.free&&grounded(q.x,q.z))q.fixed=true

// ---- equations ----------------------------------------------------------
// Each row is weight, constant, kind (0 equality, 1 hinge: only when positive)
// and pairs of variable and factor: residual = sum(factor*h)+constant.
const rows=[]
const eq=(w,c,...t)=>rows.push({w:Math.sqrt(w),c,h:0,t})
const hinge=(w,c,tag,...t)=>rows.push({w:Math.sqrt(w),c,h:1,t,tag})
const along=(p,t)=>{const u=(t-p.t0)/(p.t1-p.t0);return [[p.a,1-u],[p.b,u]]}
const pieceAt=(s,t)=>{const list=bySeg.get(s);return list&&list.find(p=>t>=p.t0-1e-6&&t<=p.t1+1e-6)}
const minus=t=>t.map(([v,k])=>[v,-k])

const length=p=>p.s.length*(p.t1-p.t0)
const named=s=>family(s)!=='local'&&Math.min(s.ya,s.yb)-land.at((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2)>6
for(const p of pieces){
  const l=length(p),deck=p.s.elevated
  for(const v of [p.a,p.b]){
    const q=vars[v]
    if(q.fixed)eq(400,-X0[v],[v,1])
    else if(deck&&q.free)eq((named(p.s)?.6:.0022)*l/8,-X0[v],[v,1])
    else if(!deck){
      const edge=close(q.x,q.z)>REACH-20
      eq((edge?60:plateau(q.x,q.z)?6:.09)*l/8,-X0[v],[v,1])
    }
  }
  if(l<.5){eq(20,0,[p.a,1],[p.b,-1]);continue}
  const steep=Math.abs(X0[p.b]-X0[p.a])/l
  const max=deck?(p.s.road.idx>=10?.05:p.s.road.width<5.5?.078:.066):Math.max(p.s.road.idx<4?.11:.08,steep)
  for(const k of [1,-1])hinge(40*Math.min(1,l/5),-max*10,'grade',[p.b,10*k/l],[p.a,-10*k/l])
}
// The two oval junctions over the motorway in Novi Beograd are level rings.
for(const p of pieces){
  const r=p.s.road,u=forth(p.s.a.x,p.s.a.z)
  if(p.s.elevated&&r.idx===4&&r.width>9&&Math.abs(across(p.s.a.x,p.s.a.z))<62&&(u>895&&u<995||u>1295&&u<1390))eq(3,0,[p.a,1],[p.b,-1])
}
// Vertical curves. Decks bend gently; streets keep the bends of the map.
const ends=new Map()
for(const p of pieces)for(const v of [p.a,p.b]){if(!ends.has(v))ends.set(v,[]);ends.get(v).push(p)}
const dirAt=(p,v)=>p.a===v?1:-1
for(const [v,list] of ends)for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const p=list[i],q=list[j],kp=dirAt(p,v),kq=dirAt(q,v)
  const dot=(p.s.dx*q.s.dx+p.s.dz*q.s.dz)*kp*kq
  if(dot>-.8)continue
  const lp=Math.max(1,length(p)),lq=Math.max(1,length(q)),u=p.a===v?p.b:p.a,w=q.a===v?q.b:q.a
  const c=p.s.elevated||q.s.elevated?0:(X0[u]-X0[v])/lp+(X0[w]-X0[v])/lq
  const m=(lp+lq)/2
  eq((p.s.elevated&&q.s.elevated?1.1:.5)*Math.min(3,13/m),-c*10,[u,10/lp],[v,-10/lp-10/lq],[w,10/lq])
}

// Walk the street network a short way: decks that fork or merge are joined.
function around(s,max=170){
  const d=new Map([[s.a,0],[s.b,0]]),q=[s.a,s.b]
  while(q.length){
    let k=0
    for(let i=1;i<q.length;i++)if(d.get(q[i])<d.get(q[k]))k=i
    const n=q.splice(k,1)[0]
    for(const e of n.links){
      const m=e.a===n?e.b:e.a,v=d.get(n)+e.length
      if(v<max&&v<(d.get(m)??1e9)){d.set(m,v);if(!q.includes(m))q.push(m)}
    }
  }
  return d
}
function touches(s,q){return s.a===q.a||s.a===q.b||s.b===q.a||s.b===q.b}
function cross(s,q){
  const D=s.dx*q.dz-s.dz*q.dx
  if(Math.abs(D)<.02||touches(s,q))return false
  const ex=q.a.x-s.a.x,ez=q.a.z-s.a.z,t=(ex*q.dz-ez*q.dx)/D,u=(ex*s.dz-ez*s.dx)/D
  return t>-.01&&t<s.length+.01&&u>-.01&&u<q.length+.01
}
const crossing=new Set()                  // road pairs that really cross
for(const s of decks)for(const q of roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+2))
  if(q.road!==s.road&&!q.road.tunnel&&cross(s,q))crossing.add(s.road.id+' '+q.road.id).add(q.road.id+' '+s.road.id)

for(const [a,list] of late)for(const b of list)crossing.add(a+' '+b).add(b+' '+a)
// A junction right below a bridge has arms that end there without crossing it.
if(OUTER)for(const s of decks){
  let joined
  for(const q of roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+8)){
    if(q.elevated||buried(q)||tier(q)>=tier(s)||Math.abs(s.dx*q.dz-s.dz*q.dx)<.3)continue
    const under=[q.a,q.b].some(n=>{const t=closestT(s,n.x,n.z);return t>0&&t<1&&d2Seg(s,n.x,n.z,t)<((s.road.width+q.road.width)/2)**2})
    joined??=around(s,60)
    if(under&&!joined.has(q.a)&&!joined.has(q.b))crossing.add(s.road.id+' '+q.road.id).add(q.road.id+' '+s.road.id)
  }
}

const counts={merge:0,apart:0,beside:0,rail:0}
const ordered=new Map()
export function relation(s,h,q,k,g){
  const la=tier(s),lb=tier(q),x=crossing.has(s.road.id+' '+q.road.id)
  // A yard or parking lane that the map draws into the side of a bridge on
  // another layer has its own level.
  if(!x&&la!==lb&&Math.min(s.road.idx,q.road.idx)<4&&Math.abs(h-k)>1)return null
  if(!x&&(g<165||la===lb&&Math.abs(h-k)<3||Math.abs(h-k)<.7))return 0
  if(x&&g<30&&la===lb&&Math.abs(h-k)<3)return 0
  // The other direction of the same road, or the street a ramp comes down to.
  if(!x&&Math.abs(s.dx*q.dx+s.dz*q.dz)>.97&&Math.abs(h-k)<2.6)return 0
  if(la!==lb)return la>lb?1:-1
  return h>k?1:-1
}
const done=new Set()
for(const s of decks){
  let g
  const n=Math.max(1,Math.ceil(s.length/3)),hw=s.road.width/2
  for(let i=0;i<=n;i++){
    const t=i/n
    for(const o of [-hw-2.2,-hw+.15,-hw/2,0,hw/2,hw-.15,hw+2.2]){
      const p=onSeg(s,t,o),out=Math.abs(o)>hw
      for(const q of roads.grid.at(p.x,p.z)){
        if(q.road===s.road||buried(q))continue
        const u=closestT(q,p.x,p.z)
        if(d2Seg(q,p.x,p.z,u)>(q.road.width/2)**2)continue
        const P=pieceAt(s,t),Q=pieceAt(q,u)
        if(!P||!Q)continue
        const h=roads.height(s,t),k=q.elevated?roads.height(q,u):land.at(p.x,p.z)
        g??=around(s)
        const gd=Math.min(g.get(q.a)??999,g.get(q.b)??999)
        const rel=relation(s,h,q,k,gd)
        const a=along(P,t),b=along(Q,u)
        if(rel===null)continue
        if(rel===0){
          if(out){
            // Side by side with a narrow reserve: level if they are partners.
            if(!q.elevated||Math.abs(s.dx*q.dx+s.dz*q.dz)<.97)continue
            counts.beside++;eq(1.2,0,...a,...minus(b))
          }else{counts.merge++;eq(30,0,...a,...minus(b))}
        }else if(!out){
          // Lanes that run alongside at another level only brush against each
          // other because widths are estimated. The deck edge is trimmed there.
          if(!crossing.has(s.road.id+' '+q.road.id)&&Math.abs(s.dx*q.dx+s.dz*q.dz)>.9){
            const mid=onSeg(s,t),v=closestT(q,mid.x,mid.z)
            if(Math.sqrt(d2Seg(q,mid.x,mid.z,v))>(s.road.width+q.road.width)/2-1.6)continue
          }
          counts.apart++
          // Marije Bursać crosses a steep ramp just as it joins the ground.
          // Reserve space for the bank between the road axis and deck edge.
          const need=SLAB+HEADROOM+(s.road.id===511025354?.85:0)
          if(rel>0)hinge(60,need,'apart',...b,...minus(a))
          else hinge(60,need,'apart',...a,...minus(b))
          const key=[s.road.id,q.road.id].join(' ')
          const old=ordered.get(key);if(old!==undefined&&old!==rel)console.log('mixed order',key,old,rel)
          ordered.set(key,rel)
        }
      }
    }
  }
}
// Trams run on the ground below the decks.
for(const line of rails)for(let i=1;i<line.length;i++){
  const [ax,az]=line[i-1],[bx,bz]=line[i],l=Math.hypot(bx-ax,bz-az)
  for(let d=0;d<l;d+=2){
    const x=mix(ax,bx,d/l),z=mix(az,bz,d/l)
    if(!deckCells.has(cell(x,z)))continue
    for(const s of roads.grid.at(x,z)){
      if(!s.elevated||buried(s))continue
      const t=closestT(s,x,z)
      if(d2Seg(s,x,z,t)>(s.road.width/2+1)**2)continue
      const P=pieceAt(s,t),dot=Math.abs((bx-ax)/l*s.dx+(bz-az)/l*s.dz)
      // Rails that share the street with a short ramp are not under a bridge.
      if(!P||roads.height(s,t)-land.at(x,z)<1.2&&dot>.5)continue
      counts.rail++
      // At Beranska the ground rises across the curve of the tracks.
      // Allow for the higher rail after the approach is graded.
      const bank=s.road.id===89511486||s.road.id===287506326?.85:0
      hinge(4,land.at(x,z)+SLAB+4.5+bank,'rail',...minus(along(P,t)))
    }
  }
}
// Tram viaducts and the track that leads up to them, point by point as the
// game lays them.
const trams=[],track=new Map()
if(!OUTER){
  const ways=tramWays.filter(([id])=>!ada.has(id)).map(([id,,raw])=>({id,points:buildPath(roads,id,raw),up:viaduct.has(id)}))
  const key=p=>Math.round(p.x*20)+','+Math.round(p.z*20),run=new Map()
  for(const w of ways)if(w.up)for(const p of w.points)run.set(key(p),0)
  // Distance along the rails from the nearest viaduct.
  for(let more=true;more;){
    more=false
    for(const w of ways)for(const dir of [1,-1]){
      let d=Infinity,last
      for(let i=dir>0?0:w.points.length-1;w.points[i];i+=dir){
        const p=w.points[i],k=key(p)
        if(last)d+=Math.abs(p.d-last.d)
        const old=run.get(k)??Infinity
        if(d<old-.01){run.set(k,d);more=true}else d=Math.min(d,old)
        last=p
      }
    }
  }
  const LEAD=130
  const ends=new Set(tramWays.filter(([id])=>ada.has(id)).flatMap(([,,r])=>[[r[0],r[1]],[r.at(-2),r.at(-1)]]).map(([x,z])=>Math.round(x*.2)+','+Math.round(z*.2)))
  for(const w of ways){
    if(!w.points.some(p=>run.get(key(p))<LEAD))continue
    trams.push(w);w.v=w.points.map(p=>{
      const k=key(p)
      if(!track.has(k)){
        const v=unknown(p.x,p.z,p.y,false);track.set(k,v)
        vars[v].tram=true;vars[v].lead=run.get(k)??Infinity
        vars[v].fixed=!(vars[v].lead<LEAD)||ends.has(k)
      }
      return track.get(k)
    })
    const lay=railLayers.get(w.id)??(w.up?1:0)
    for(let i=0;i<w.v.length;i++){
      const v=w.v[i],q=vars[v],p=w.points[i],l=i?p.d-w.points[i-1].d:0
      if(q.fixed)eq(400,-X0[v],[v,1])
      else{
        eq(w.up?.004:.02,-X0[v],[v,1])
        hinge(30,q.base+.03,'track',[v,-1])
      }
      if(i&&l>.3)for(const k of [1,-1])hinge(40*Math.min(1,l/5),-.6,'tram grade',[v,10*k/l],[w.v[i-1],-10*k/l])
      const n=w.v[i+1]
      if(i&&n!==undefined&&l>.3&&w.points[i+1].d-p.d>.3){
        const lq=w.points[i+1].d-p.d
        eq(2.5,0,[w.v[i-1],10/l],[v,-10/l-10/lq],[n,10/lq])
      }
      for(const s of roads.grid.at(p.x,p.z)){
        if(buried(s))continue
        const t=closestT(s,p.x,p.z)
        if(d2Seg(s,p.x,p.z,t)>(s.road.width/2+1.5)**2)continue
        const Q=pieceAt(s,t),b=Q?along(Q,t):null,y=s.elevated?roads.height(s,t):land.at(p.x,p.z)
        const c=b?0:y,road=b??[]
        const la=tier(s),gap=X0[v]-y
        const o=w.points[i+1]??w.points[i-1],dl=Math.hypot(o.x-p.x,o.z-p.z)||1
        const beside=Math.abs(((o.x-p.x)*s.dx+(o.z-p.z)*s.dz)/dl)>.9
        if(!s.elevated&&(lay<=la||beside&&gap<1.2)){
          // Rails in the street, or a level crossing.
          if(!q.fixed&&q.lead>0)eq(8,-c-.03,[v,1],...minus(road))
          continue
        }
        counts.tram=(counts.tram??0)+1
        if(lay===la?gap>0:lay>la)hinge(60,.82+HEADROOM+c,'tram over',...road,[v,-1])
        else hinge(60,SLAB+4.6-c,'tram under',[v,1],...minus(road))
      }
    }
  }
}
// Streets that run into one another share the ground.
for(const p of pieces){
  if(p.s.elevated)continue
  for(const t of [p.t0,(p.t0+p.t1)/2])for(const o of [-1,1]){
    const at=onSeg(p.s,t,o*(p.s.road.width/2+.4))
    for(const q of roads.grid.at(at.x,at.z)){
      if(q===p.s||q.elevated||buried(q)||!bySeg.has(q))continue
      const u=closestT(q,at.x,at.z),Q=pieceAt(q,u)
      if(!Q||d2Seg(q,at.x,at.z,u)>(q.road.width/2)**2)continue
      const a=along(p,t),b=along(Q,u),c=a.reduce((n,[v,k])=>n+k*X0[v],0)-b.reduce((n,[v,k])=>n+k*X0[v],0)
      eq(1.5,-c*.5,...a,...minus(b))
    }
  }
}
const N=vars.length
console.log('decks',decks.length,'pieces',pieces.length,'unknowns',N,'rows',rows.length,counts)

// ---- solver: active set outside, conjugate gradients inside --------------
const h=Float64Array.from(X0)
const value=(r,x)=>{let s=r.c;for(const [v,k] of r.t)s+=k*x[v];return s}
// The equations as flat arrays, so that a full solve takes seconds.
const start=new Int32Array(rows.length+1),index=[],factor=[]
rows.forEach((r,i)=>{for(const [v,k] of r.t){index.push(v);factor.push(k*r.w)};start[i+1]=index.length})
const J=Int32Array.from(index),K=Float64Array.from(factor)
let previous=''
for(let round=0;round<40;round++){
  const active=[]
  rows.forEach((r,i)=>{if(!r.h||value(r,h)>0)active.push(i)})
  const signature=active.length+':'+active.reduce((n,i)=>(n*31+i)>>>0,0)
  if(signature===previous)break
  previous=signature
  const diag=new Float64Array(N).fill(1e-9),res=new Float64Array(N)
  for(const i of active){
    const e=value(rows[i],h)*rows[i].w
    for(let j=start[i];j<start[i+1];j++){diag[J[j]]+=K[j]*K[j];res[J[j]]-=K[j]*e}
  }
  const dx=new Float64Array(N),z=res.map((v,i)=>v/diag[i]),p=Float64Array.from(z),Ap=new Float64Array(N)
  let rz=0;for(let i=0;i<N;i++)rz+=res[i]*z[i]
  const stop=Math.max(1e-10,rz*(round<8?1e-7:1e-10)),list=Int32Array.from(active)
  for(let it=0;it<3000&&rz>stop;it++){
    Ap.fill(0)
    for(let a=0;a<list.length;a++){
      const i=list[a],f=start[i],e=start[i+1]
      let s=0
      for(let j=f;j<e;j++)s+=K[j]*p[J[j]]
      for(let j=f;j<e;j++)Ap[J[j]]+=K[j]*s
    }
    let pAp=0;for(let i=0;i<N;i++)pAp+=p[i]*Ap[i]
    const alpha=rz/pAp;let next=0
    for(let i=0;i<N;i++){dx[i]+=alpha*p[i];res[i]-=alpha*Ap[i];z[i]=res[i]/diag[i];next+=res[i]*z[i]}
    const beta=next/rz;rz=next
    for(let i=0;i<N;i++)p[i]=z[i]+beta*p[i]
  }
  // Damp the later rounds so that a hinge cannot flip for ever.
  const step=round<12?1:.6
  for(let i=0;i<N;i++)h[i]+=step*dx[i]
}
const worst={}
for(const r of rows)if(r.h){const e=value(r,h);if(e>.02){const w=worst[r.tag]??={n:0,max:0,at:null};w.n++;if(e>w.max){w.max=e;w.at=vars[r.t[0][0]]}}}
if(process.argv.includes('--dump'))writeFileSync(process.argv.at(-1),JSON.stringify(pieces.map(p=>{const a=onSeg(p.s,p.t0),b=onSeg(p.s,p.t1);return {id:p.s.road.id,L:layer(p.s.road),d:p.s.elevated,w:p.s.road.width,one:p.s.road.one,a:[a.x,a.z,X0[p.a],h[p.a]],b:[b.x,b.z,X0[p.b],h[p.b]]}})))
if(process.argv.includes('--report')){
  // Two streets on the ground cannot share a spot at two heights.
  const seen=new Map()
  for(const p of pieces){if(p.s.elevated)continue
    const n=Math.max(1,Math.ceil(length(p)/2))
    for(let i=0;i<=n;i++)for(const o of [-1,-.5,0,.5,1]){
      const t=mix(p.t0,p.t1,i/n),at=onSeg(p.s,t,o*(p.s.road.width/2-.1)),y=mix(h[p.a],h[p.b],i/n)
      for(const q of roads.grid.at(at.x,at.z)){
        if(q===p.s||q.elevated||buried(q))continue
        const u=closestT(q,at.x,at.z),Q=pieceAt(q,u)
        if(!Q||d2Seg(q,at.x,at.z,u)>(q.road.width/2)**2)continue
        const [[a,ka],[b,kb]]=along(Q,u),e=y-h[a]*ka-h[b]*kb
        if(e<.8)continue
        const key=p.s.road.id+' over '+q.road.id,old=seen.get(key)
        if(!old||old.e<e)seen.set(key,{e,x:at.x,z:at.z,n:(old?.n??0)+1,l:p.s.length,touch:touches(p.s,q)});else old.n++
      }
    }
  }
  for(const [k,v] of seen)console.log('stacked',k,v.e.toFixed(2),'x'+v.n,v.x.toFixed(),v.z.toFixed(),'segment',v.l.toFixed(),v.touch)
}
console.log('left over',JSON.stringify(worst))
if(process.argv.includes('--report')){
  const label=v=>{const n=ends.get(v)??[];return [...new Set(n.map(p=>p.s.road.id+(p.s.elevated?'d':'g')))].join('/')}
  const spots=[]
  for(const r of rows)if(r.h){
    const e=value(r,h)/(r.tag==='grade'?10:1)
    if(e<(r.tag==='grade'?.012:.25))continue
    const q=vars[r.t[0][0]],old=spots.find(o=>o.tag===r.tag&&Math.hypot(o.q.x-q.x,o.q.z-q.z)<45)
    if(!old)spots.push({tag:r.tag,e,q,r,n:1});else{old.n++;if(e>old.e){old.e=e;old.q=q;old.r=r}}
  }
  for(const o of spots.sort((a,b)=>a.tag<b.tag?-1:a.tag>b.tag?1:b.e-a.e))
    console.log(o.tag,o.e.toFixed(3),'x'+o.n,o.q.x.toFixed(),o.q.z.toFixed(),[...new Set(o.r.t.map(([v])=>label(v)))].join('  ~  '))
  const moved=vars.map((q,i)=>({q,i,d:h[i]-X0[i]})).filter(o=>!o.q.free&&Math.abs(o.d)>1.2).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)),shown=[]
  for(const o of moved)if(!shown.some(s=>Math.hypot(s.x-o.q.x,s.z-o.q.z)<50)){shown.push(o.q);console.log('ground',o.d.toFixed(2),o.q.x.toFixed(),o.q.z.toFixed(),label(o.i))}
}

// ---- output -------------------------------------------------------------
const heights={}
for(const s of decks){
  const list=heights[s.road.id]??=[]
  list.push([s.i,Math.round(h[nodeVar.get(s.a)]*1000),Math.round(h[nodeVar.get(s.b)]*1000)])
  s.ya=Math.round(h[nodeVar.get(s.a)]*1000)/1000;s.yb=Math.round(h[nodeVar.get(s.b)]*1000)/1000
}
const streets=pieces.filter(p=>!p.s.elevated).map(p=>{
  const a=onSeg(p.s,p.t0),b=onSeg(p.s,p.t1)
  return {ax:a.x,az:a.z,bx:b.x,bz:b.z,ya:h[p.a],yb:h[p.b],da:h[p.a]-vars[p.a].base,db:h[p.b]-vars[p.b].base,hw:p.s.road.width/2}
})
const relief=carve(roads,decks,streets,rails)
const rides={}
for(const w of trams)rides[w.id]=w.v.map((v,i)=>vars[v].fixed&&!w.up?0:Math.round(h[v]*100))
let result={decks:heights,trams:rides,...relief}
if(OUTER){
  // The new ground is a change to what is there, point by point.
  const sum=row=>{let v=0;return row.map(d=>v+=d)},at=new Map(solved.cells.map(([i,j],k)=>[i+','+j,k]))
  const cells=[...solved.cells],data=[...solved.data]
  relief.cells.forEach(([i,j],n)=>{
    const k=at.get(i+','+j)
    if(k===undefined){cells.push([i,j]);data.push(relief.data[n]);return}
    const a=sum(solved.data[k]),b=sum(relief.data[n])
    let last=0
    data[k]=a.map((v,m)=>{const y=v+b[m],d=y-last;last=y;return d})
  })
  result={...solved,decks:{...solved.decks,...heights},cells,data}
}
const out=gzipSync(JSON.stringify(result),{level:9})
out.fill(0,4,8)
if(!process.argv.includes('--dry'))writeFileSync('public/map/levels.bg',out)
console.log('levels.bg',(out.length/1024).toFixed(0),'KB,',relief.cells.length,'cells')
