import {CURB,dist,mix,type Heights,type XZ} from '../geo'
import {colorScale,type Builder,type P} from '../mesh'
import type {Collider} from '../physics'
import {kindOf} from './families'
import type {Look} from './looks'
import {STREET,type Plots,type Side} from './plots'

interface Garden {id:number;ring:XZ[];sides:Side[];look:Look;doors:XZ[];seed:number}
// A villa stands behind a wall on the line of the pavement. The wall is only
// built where the house leaves room for a garden, clear of every house and
// carriageway, with a gate before the door and one for the car.
export function garden(m:Builder,plots:Plots,land:Heights,{id,ring,sides,look,doors,seed}:Garden):Collider[]{
  const kind=look.garden
  if(!kind)return []
  let edge=-1,length=4.5
  for(let i=0;i<ring.length;i++){
    const l=dist(ring[i],ring[(i+1)%ring.length])
    if(sides[i]===STREET&&l>length){length=l;edge=i}
  }
  if(edge<0)return []
  const a=ring[edge],b=ring[(edge+1)%ring.length],gap=plots.kerb(a,b,id)
  if(gap===undefined)return []
  const deep=look.deep,reach=deep?9:4,off=Math.min(deep?16:6,gap-2.5),u=(b.x-a.x)/length,v=(b.z-a.z)/length
  if(off<1.7)return []
  const at=(t:number,d=off):XZ=>({x:a.x+u*t+v*d,z:a.z+v*t-u*d})
  let from=length/2,to=length/2
  if(!plots.open(at(from)))return []
  while(from> -reach&&plots.open(at(from-.8)))from-=.5
  while(to<length+reach&&plots.open(at(to+.8)))to+=.5
  if(to-from<5)return []
  plots.reserve(at(from).x,at(from).z,at(to).x,at(to).z,.3)
  const gates:[number,number,boolean][]=[]
  // Paved from the footway to the house, or beside it as far as its middle.
  const drive=(t:number,w:number)=>{
    const p=at(t,off+2.2),q=at(t,t>0&&t<length?0:-6)
    plots.drives.push([p.x,p.z,q.x,q.z,w])
  }
  for(const d of doors){
    const t=(d.x-a.x)*u+(d.z-a.z)*v
    if(t>from+.9&&t<to-.9&&(d.x-a.x)*v-(d.z-a.z)*u<.6)gates.push([t-.62,t+.62,false])
  }
  if(to-from>10){
    const end=seed%2?from+.35:to-3.55
    if(!gates.some(([l,r])=>r>end-.5&&l<end+3.7)){
      gates.push([end,end+3.2,true])
      if(deep)drive(end+1.6,2.7)
    }
  }
  if(deep)for(const [l,r,car] of gates)if(!car)drive((l+r)/2,1.1)
  gates.sort((p,q)=>p[0]-q[0])
  const walls:Collider[]=[],ground=(p:XZ)=>land.at(p.x,p.z)+CURB
  const stone=kindOf('wall'),leaf=kindOf('hedge'),render=[0xd9d2c2,0xc9c1b1,0xe0dbd0][seed%3],iron=[0x2f3431,0x3a2f28,0x35443d][seed%3]
  const colour=[0x6b4a33,0x7a5a3c,0x4d5a4a,0x8a8f8c,0x5b3327,0x3f5a48][seed%6]
  const face=(l:number,r:number,d:number,y0:number,y1:number,b0:number,b1:number,col:number,k:number,ends=true)=>{
    // A panel of wall of thickness d between two points of the line, on sloping ground.
    const p=(t:number,y:number,o:number):P=>{const q=at(t,off+o);return [q.x,y,q.z]},w=(k===stone?(r-l)/9:(r-l)/9.2),s=(seed%7)/11,V=(h:number)=>k===stone?h/6.02:k===leaf?.502+h/6.1:0
    const h=y1-b0,uv:[number,number,number,number]=k===leaf?[s*.2,V(0),s*.2+Math.min(.42,w),V(Math.min(2.9,h))]:[s,V(0),s+w,V(Math.min(2.98,h))],c=colorScale(col,k?1:.92)
    m.quad(p(l,b0,d/2),p(l,y0,d/2),p(r,y1,d/2),p(r,b1,d/2),col,k,uv);m.quad(p(r,b1,-d/2),p(r,y1,-d/2),p(l,y0,-d/2),p(l,b0,-d/2),c,k,uv)
    m.quad(p(l,y0,d/2),p(l,y0,-d/2),p(r,y1,-d/2),p(r,y1,d/2),k===stone?0x9c5b43:k===leaf?0x4a6630:colorScale(col,1.05))
    if(ends)for(const [t,y,q] of [[l,y0,b0],[r,y1,b1]])m.quad(p(t,q,-d/2),p(t,y,-d/2),p(t,y,d/2),p(t,q,d/2),k===leaf?0x33481f:k?0x857d70:c)
  }
  const run=(l:number,r:number)=>{
    const n=Math.max(1,Math.round((r-l)/2.8))
    for(let i=0;i<n;i++){
      const s=l+(r-l)*i/n,t=l+(r-l)*(i+1)/n,g0=ground(at(s)),g1=ground(at(t)),ends=i===0||i===n-1
      if(kind==='boards')face(s,t,.09,g0+1.55,g1+1.55,g0+.04,g1+.04,colour,0,ends)
      else if(kind==='stone')face(s,t,.38,g0+2,g1+2,g0-.3,g1-.3,0xf0ece4,stone,ends)
      else{
        const low=kind==='hedge'?.42:.85
        face(s,t,.24,g0+low,g1+low,g0-.3,g1-.3,render,0,ends)
        if(kind==='hedge')face(s,t,.7,g0+1.75,g1+1.75,g0+low-.08,g1+low-.08,0xffffff,leaf,ends)
        else{
          const p=(x:number,y:number):P=>{const q=at(x);return [q.x,y,q.z]},high=.95
          for(const y of [.1,high-.06])m.quad(p(s,g0+low+y),p(s,g0+low+y+.05),p(t,g1+low+y+.05),p(t,g1+low+y),iron)
          for(let j=1;j<10;j++){const x=s+(t-s)*j/10,g=g0+(g1-g0)*j/10+low;m.quad(p(x-.013,g),p(x-.013,g+high),p(x+.013,g+high),p(x+.013,g),iron)}
          post(s,g0);if(i===n-1)post(t,g1)
        }
      }
    }
    const p=at(l),q=at(r)
    walls.push({kind:'wall',id:`g${id}_${l.toFixed(1)}`,x1:p.x,z1:p.z,x2:q.x,z2:q.z,y:Math.min(ground(p),ground(q))-.4,height:2.2,thickness:.3})
  }
  const post=(t:number,g:number,h=1.95)=>{const p=at(t);m.box(p.x,g+h/2-.15,p.z,.32,h+.3,.34,render,Math.atan2(v,u),0,false);m.box(p.x,g+h+.03,p.z,.42,.09,.44,colorScale(render,.86),Math.atan2(v,u),0,false)}
  // One fence between two gardens, from the street to behind the house.
  if(deep){
    const t=seed%2?to:from,n=6,q=(k:number)=>at(t,off-(off+7)*k/n)
    for(let k=0;k<n;k++){
      const a=q(k),b=q(k+1)
      if(!plots.open(at(t+(seed%2?.5:-.5),off-(off+7)*(k+.5)/n))||plots.covered((a.x+b.x)/2,(a.z+b.z)/2,-1))break
      const y0=ground(a),y1=ground(b),col=kind==='boards'?colour:0x9aa19c
      m.quad([a.x,y0-.1,a.z],[a.x,y0+1.25,a.z],[b.x,y1+1.25,b.z],[b.x,y1-.1,b.z],col);m.quad([b.x,y1-.1,b.z],[b.x,y1+1.25,b.z],[a.x,y0+1.25,a.z],[a.x,y0-.1,a.z],colorScale(col,.9))
      walls.push({kind:'wall',id:`g${id}_s${k}`,x1:a.x,z1:a.z,x2:b.x,z2:b.z,y:Math.min(y0,y1)-.4,height:1.7,thickness:.12})
    }
  }
  let start=from
  for(const [l,r,car] of gates){
    if(l-start>.5)run(start,l)
    // Sheet steel leaves between two posts.
    const g0=ground(at(l)),g1=ground(at(r)),h=car?1.85:2,p=at(l),q=at(r)
    post(l,g0,h+.2);post(r,g1,h+.2)
    const n=car?2:1
    for(let i=0;i<n;i++){
      const s=l+.16+(r-l-.32)*i/n,t=l+.16+(r-l-.32)*(i+1)/n
      const u0=mix(g0,g1,i/n),u1=mix(g0,g1,(i+1)/n)
      face(s+.01,t-.01,.06,u0+h,u1+h,u0+.07,u1+.07,iron,0)
      for(const y of [.55,1.2]){const c=at((s+t)/2);m.box(c.x,(u0+u1)/2+y,c.z,t-s-.08,.05,.09,colorScale(iron,1.5),Math.atan2(v,u),0,false)}
    }
    walls.push({kind:'wall',id:`h${id}_${l.toFixed(1)}`,x1:p.x,z1:p.z,x2:q.x,z2:q.z,y:Math.min(g0,g1)-.4,height:2.2,thickness:.3})
    start=r
  }
  if(to-start>.5)run(start,to)
  return walls
}
