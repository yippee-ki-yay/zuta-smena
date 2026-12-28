import {Builder,add,mul,type P} from '../mesh'
import type {Bulbs} from './lights'

export const warm=0xffb858,gold=0xff9c2e,cool=0xd9e8ff,red=0xff3324
const frameGold=0xb98a3a,frameWhite=0xd8dadb,fir=[0x1b4527,0x20502d,0x17391f]
/** A place on the ground with a direction: across, up and out of its front. */
export class Spot{
  readonly c:number;readonly s:number
  constructor(readonly x:number,readonly y:number,readonly z:number,yaw:number){this.c=Math.cos(yaw);this.s=Math.sin(yaw)}
  at=(u:number,v:number,w=0):P=>[this.x+u*this.c-w*this.s,this.y+v,this.z+u*this.s+w*this.c]
}
type To=(u:number,v:number)=>P
const starRing=(r:number,inner=.42)=>Array.from({length:10},(_,i):[number,number]=>{
  const a=Math.PI/2+i*Math.PI/5,q=i%2?r*inner:r
  return [Math.cos(a)*q,Math.sin(a)*q]
})
export function star(b:Builder|undefined,l:Bulbs,to:To,u:number,v:number,r:number,hex:number,gap:number,tube=.018,size?:number){
  const ring=starRing(r).map(([x,y])=>to(u+x,v+y))
  ring.forEach((p,i)=>{
    const q=ring[(i+1)%10]
    b?.tube(p,q,tube,hex===cool?frameWhite:frameGold,4)
    l.string(p,add(p,mul(add(q,mul(p,-1)),.92)),0,gap,hex,size)
  })
}
export function flake(b:Builder|undefined,l:Bulbs,to:To,u:number,v:number,r:number,gap:number,size?:number){
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+Math.PI/6,d=(q:number,turn=0):P=>to(u+Math.cos(a+turn)*q,v+Math.sin(a+turn)*q)
    b?.tube(d(.04),d(r),.014,frameWhite,4)
    l.string(d(gap),d(r),0,gap,cool,size)
    for(const side of [-.38,.38]){
      b?.tube(d(r*.55),d(r*.86,side),.011,frameWhite,3)
      l.string(d(r*.62,side*.4),d(r*.86,side),0,gap,cool,size)
    }
  }
}

/** The tall tree on Trg republike: a steel cone of fir, with strands of light
 * from its top to a ring of masts around it. */
export function greatTree(b:Builder,l:Bulbs,s:Spot,h:number,reach:number,masts:number,free:(x:number,z:number)=>boolean){
  const foot=1.3,R=h*.19,tiers=11,sides=18
  b.tube(s.at(0,-.2),s.at(0,foot+.6),.34,0x4b3524,10)
  b.box(s.x,s.y+.32,s.z,3.4,.8,3.4,0x8f2321,Math.atan2(s.s,s.c))
  for(let i=0;i<tiers;i++){
    // Each tier overhangs the one below it, with a ragged edge.
    const t=i/tiers,y=foot+(h-foot)*t,r=R*(1-t*.94),up=(h-foot)/tiers*1.75
    for(let j=0;j<sides;j++){
      const at=(k:number,q:number,v:number)=>{const a=(k+i*.5)*2*Math.PI/sides,w=q*(k%2?1:.86);return s.at(Math.cos(a)*w,v+(k%2?-.12:.05),Math.sin(a)*w)}
      const p=at(j,r,y),q=at(j+1,r,y),top=s.at(0,Math.min(h,y+up)),a=(j+.5+i*.5)*2*Math.PI/sides
      b.tri(p,top,q,fir[(i+j)%3],0,s.at(Math.cos(a)*.8,.6,Math.sin(a)*.8).map((n,k)=>n-[s.x,s.y,s.z][k]) as P)
    }
  }
  const lamps=950
  for(let i=0;i<lamps;i++){
    const t=1-Math.sqrt(1-i/lamps*.985),a=i*2.39996,r=R*(1-t*.94)*.99+.03
    l.put(...s.at(Math.cos(a)*r,foot+.1+(h-foot)*t*.98,Math.sin(a)*r),i%9===0?red:i%5===0?gold:warm,i%9===0?.13:.085)
  }
  const tip=s.at(0,h)
  for(const turn of [0,Math.PI/2])star(b,l,(u,v)=>s.at(u*Math.cos(turn),h+.9+v,u*Math.sin(turn)),0,0,.95,warm,.17,.03,.12)
  const feet:[number,number][]=[]
  for(let i=0;i<masts;i++){
    const a=(i+.5)*2*Math.PI/masts,[x,,z]=s.at(Math.cos(a)*reach,0,Math.sin(a)*reach)
    if(!free(x,z))continue
    const top=s.at(Math.cos(a)*reach,4.2,Math.sin(a)*reach)
    b.tube([x,s.y-.3,z],top,.07,0x3a3d40,8,.05)
    l.string(top,tip,1.1,.3,warm,.075)
    feet.push([x,z])
  }
  return {radius:R*.98,feet}
}
/** The golden star one walks through, with shooting-star lines falling to both sides. */
export function starArch(b:Builder,l:Bulbs,s:Spot){
  const r=3.1,mid=3.05
  for(const w of [-.28,.28]){
    const to:To=(u,v)=>s.at(u,v,w)
    // The two lower points stand on the ground and the way through is between them.
    star(b,l,to,0,mid,r,gold,.13,.045,.1)
    star(b,l,to,0,mid,r*.86,warm,.17,.02,.07)
  }
  for(const side of [-1,1])for(let k=0;k<5;k++){
    const from=[side*(.5+k*.24),mid+r*.74-k*.5],reach=6.9-k*.52,arc=(t:number)=>s.at(side*(from[0]*side+(reach-from[0]*side)*t),from[1]*(1-t*t)+.12+1.1*Math.sin(t*Math.PI)*(1-k*.13),0)
    for(let i=0;i<14;i++){
      b.tube(arc(i/14),arc((i+1)/14),.022,frameGold,4)
      l.string(arc(i/14),arc((i+.86)/14),0,.15,k%2?gold:warm,.075)
      if((i+k*3)%6===4){const [x,y,z]=arc(i/14);star(undefined,l,(u,v)=>[x+u*s.c,y+v,z+u*s.s],0,0,.2,cool,.12,.01,.06)}
    }
  }
  return [[-1.85,0],[1.85,0],[-6.9,0],[6.9,0]].map(([u])=>{const p=s.at(u,0);return [p[0],p[2]] as [number,number]})
}
/** The year in gold mesh. One walks through its zero. */
export function numerals(b:Builder,l:Bulbs,s:Spot,year:number){
  const strokes:Record<string,[number,number][][]>={
    0:[Array.from({length:21},(_,i):[number,number]=>{const a=-Math.PI/2+.42+i/20*(Math.PI*2-.84);return [.5+.5*Math.cos(a),.5+.5*Math.sin(a)]})],
    1:[[[.2,.78],[.55,1],[.55,0]]],
    2:[[[0,.74],[.1,.92],[.36,1],[.7,1],[.94,.88],[1,.7],[.9,.5],[.5,.25],[0,0],[1,0]]],
    3:[[[0,.86],[.3,1],[.75,1],[1,.8],[.8,.56],[.4,.54],[.8,.52],[1,.26],[.75,0],[.3,0],[0,.14]]],
    4:[[[.72,0],[.72,1],[0,.32],[1,.32]]],
    5:[[[.95,1],[.1,1],[.05,.56],[.5,.64],[.9,.5],[1,.28],[.75,.02],[.3,0],[0,.13]]],
    6:[[[.9,.95],[.4,.9],[.08,.5],[.1,.14],[.45,0],[.9,.1],[1,.32],[.75,.54],[.3,.52],[.08,.32]]],
    7:[[[0,1],[1,1],[.36,0]]],
    8:[[[.5,.54],[.1,.74],[.3,.98],[.7,.98],[.9,.74],[.5,.54],[.05,.28],[.25,.01],[.75,.01],[.95,.28],[.5,.54]]],
    9:[[[.92,.68],[.6,.46],[.15,.52],[0,.76],[.3,1],[.75,.97],[.94,.7],[.85,.3],[.4,0]]]
  }
  const digits=String(year),feet:[number,number][]=[]
  let u=-(digits.length*2.1-.5+(digits.includes('0')?.9:0))/2
  for(const d of digits){
    const wide=d==='0',w=wide?2.5:1.6,h=wide?4.1:2.7
    for(const line of strokes[d])for(let i=1;i<line.length;i++){
      const [a,c]=[line[i-1],line[i]]
      for(const z of [-.17,.17]){
        const p=s.at(u+a[0]*w,.12+Math.max(0,a[1])*h,z),q=s.at(u+c[0]*w,.12+Math.max(0,c[1])*h,z)
        b.tube(p,q,.05,frameGold,5)
        for(const off of [-.09,0,.09])l.string(add(p,[0,off,0]),add(q,[0,off,0]),0,.12,gold,.075)
      }
    }
    for(const x of wide?[.3,w-.3]:[w/2]){const p=s.at(u+x,0);feet.push([p[0],p[2]])}
    u+=w+.5
  }
  return feet
}
/** A trumpet-blowing angel of lit mesh, on a small white base. */
export function angel(b:Builder,l:Bulbs,s:Spot){
  b.tube(s.at(0,-.1),s.at(0,.22),.62,0xd9d9d5,14)
  b.tri(s.at(-.62,.22,-.6),s.at(0,.22,.75),s.at(.62,.22,-.6),0xd9d9d5,0,[0,1,0])
  const rows:[number,number][]=[[.24,.62],[.7,.46],[1.15,.27],[1.45,.17],[1.72,.25],[1.95,.1]]
  const ring=(v:number,r:number,i:number)=>s.at(Math.cos(i*Math.PI/7)*r,v,Math.sin(i*Math.PI/7)*r)
  for(let j=0;j<rows.length;j++)for(let i=0;i<14;i++){
    const [v,r]=rows[j]
    b.tube(ring(v,r,i),ring(v,r,i+1),.012,frameWhite,3)
    if(!j)continue
    const [w,q]=rows[j-1]
    if(i%2===0)b.tube(ring(w,q,i),ring(v,r,i),.01,frameWhite,3)
    l.string(ring(w,q,i),ring(v,r,i),0,.15,warm,.055)
  }
  for(let i=0;i<34;i++){const a=i*2.4,v=i/33*2-1,r=Math.sqrt(1-v*v)*.155;l.put(...s.at(Math.cos(a)*r,2.13+v*.17,Math.sin(a)*r),warm,.055)}
  for(let i=0;i<12;i++){const a=i*Math.PI/6;l.put(...s.at(Math.cos(a)*.17,2.42,Math.sin(a)*.17),gold,.06)}
  for(const side of [-1,1]){
    // Wings, five long feathers each.
    for(let k=0;k<5;k++){
      const root=s.at(side*.1,1.62-k*.07,-.14),end=s.at(side*(1.25-k*.12),2.42-k*.42,-.5)
      b.tube(root,end,.013,frameWhite,3);l.string(root,end,-.1,.11,cool,.055)
    }
    const hand=s.at(side*.07,1.84,.42),arm=s.at(side*.24,1.68,.02)
    b.tube(arm,hand,.02,frameWhite,4);l.string(arm,hand,.05,.1,warm,.05)
  }
  const mouth=s.at(0,2.08,.16),bell=s.at(0,2.38,1.02)
  b.tube(mouth,bell,.018,frameGold,6,.04);b.tube(bell,s.at(0,2.44,1.18),.04,frameGold,8,.14)
  l.string(mouth,bell,0,.08,gold,.05)
}
/** Lights across a pedestrian street: a straight cable, a thick warm curtain with
 * longer drapes at the houses, two golden swags, and stars and snowflakes. */
export function curtain(b:Builder,l:Bulbs,a:P,c:P,plain:boolean){
  const width=Math.hypot(c[0]-a[0],c[2]-a[2]),to=(u:number,v:number):P=>{const t=u/width;return [a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t+v,a[2]+(c[2]-a[2])*t]}
  b.tube(a,c,.014,0x2a2c2e,3)
  const step=plain?.42:.24
  let n=0
  for(let u=.15;u<width-.1;u+=step){
    const side=Math.min(u,width-u),drop=.55+.22*Math.abs(Math.sin(u*2.1))+1.5*Math.max(0,1-side/1.5)
    for(let v=0;v<drop;v+=plain?.34:.2)l.put(...to(u,-v-(n%2)*.08),warm,.06)
    n++
  }
  for(const half of [0,1])l.string(to(half*width/2,-.1),to((half+1)*width/2,-.1),1.05,.1,gold,.085)
  for(const side of [0,1]){
    const u=side?width-1.05:1.05
    star(b,l,to,u,-2.75,.42,gold,.12)
    flake(b,l,to,side?width-2.3:2.3,-1.9,.4,.12)
  }
  flake(b,l,to,width/2,-1.75,.75,.13)
}
/** Wooden stall with a green garland. Its counter looks along +w. */
export function kiosk(b:Builder,l:Bulbs,s:Spot,yaw:number){
  const wood=0x7c5330,dark=0x5b3b22,[W,D,H]=[2.5,1.9,2.25]
  const part=(u:number,v:number,w:number,a:number,h:number,d:number,col:number)=>{const p=s.at(u,v,w);b.box(p[0],p[1],p[2],a,h,d,col,yaw)}
  part(0,.5,0,W,1.2,D,wood);part(0,H-.12,0,W,.3,D,wood);part(0,1.6,-D/2+.05,W,1.1,.1,wood)
  for(const u of [-W/2+.06,W/2-.06])part(u,1.6,0,.12,1.1,D,wood)
  part(0,1.12,D/2+.12,W,.07,.34,dark)
  // The gaps between the boards, all round below the counter and on three sides above it.
  for(const v of [.2,.42,.64,.86])part(0,v,0,W+.016,.022,D+.016,dark)
  for(const v of [1.3,1.52,1.74,1.96]){
    part(0,v,-D/2,W+.016,.022,.02,dark)
    for(const u of [-W/2,W/2])part(u,v,0,.016,.022,D,dark)
  }
  // Lit inside, over the counter.
  l.string(s.at(-W/2+.2,H-.34,D/2-.25),s.at(W/2-.2,H-.34,D/2-.25),0,.3,warm,.13)
  const e=W/2+.24,f=D/2+.32
  for(const w of [-1,1])b.quad(s.at(-e,H,w*f),s.at(-e,H+.75,0),s.at(e,H+.75,0),s.at(e,H,w*f),dark)
  for(const u of [-W/2,W/2])b.tri(s.at(u,H,-D/2),s.at(u,H+.62,0),s.at(u,H,D/2),wood)
  for(let i=0;i<14;i++)b.tube(s.at(-e+i*2*e/14,H+.02,f),s.at(-e+(i+1)*2*e/14,H+.02-(i%2?.05:0),f),.07,fir[i%3],5)
  l.string(s.at(-e,H,f+.08),s.at(e,H,f+.08),0,.12,warm,.07)
  for(const u of [-e,e])l.string(s.at(u,H,f+.03),s.at(u,H+.75,0),0,.12,warm,.07)
}
/** Tinsel ball with a bow. */
export function bauble(b:Builder,l:Bulbs,p:P,r:number,hex:number,hung:number){
  // The few on the ground are seen from the car window; those in the trees are not.
  const n=hung?7:10,rows=hung?4:6
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const d=(u:number,v:number):P=>{const a=u*2*Math.PI/n,q=v*Math.PI/rows-Math.PI/2;return [Math.cos(a)*Math.cos(q),Math.sin(q),Math.sin(a)*Math.cos(q)]}
    const k=b.size
    for(const [u,v] of [[i,j],[i,j+1],[i+1,j+1],[i+1,j]]){const q=d(u,v);b.vert(add(p,mul(q,r)),q,0,0,hex,0,(i+j)%2?1:.8)}
    b.indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  if(hung)b.tube(add(p,[0,r,0]),add(p,[0,r+hung,0]),.008,0x2c2c2c,3)
  for(const s of [-1,1])b.tube(add(p,[0,r,0]),add(p,[s*r*.6,r*1.28,s*r*.25]),.015,0xc9a24a,hung?3:5,r*.2)
  for(let i=0;i<10;i++){const a=i*2.4,v=1-i/5;l.put(p[0]+Math.cos(a)*r*Math.sqrt(1-v*v*.98),p[1]+v*r,p[2]+Math.sin(a)*r*Math.sqrt(1-v*v*.98),hex===0xb3161d?0xff6a48:warm,.06)}
}
