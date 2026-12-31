import {UP,type Builder,type P,type UV} from '../mesh'
import type {Signs} from '../signs'

// The street kit of today's Belgrade, measured on photographs of 2023 to
// 2026. Every piece goes into the two meshes a tile already has: bare solids
// and the printed enamel. Frames are right / up / back in metres, so that the
// front of a thing at -d faces the road.
export interface Kit {solid:Builder;labels:Builder;signs:Signs}
export type Frame=ReturnType<typeof frame>
export function frame(kit:Kit,x:number,y:number,z:number,a:number){
  const c=Math.cos(a),s=Math.sin(a)
  const p=(r:number,h:number,d:number):P=>[x+c*r-s*d,y+h,z+s*r+c*d]
  const box=(r:number,h:number,d:number,w:number,H:number,D:number,col:number,k=0,bottom=false)=>kit.solid.box(...p(r,h,d),w,H,D,col,a,k,bottom)
  const tube=(from:P,to:P,rad:number,col:number,sides=5,top=rad,k=0)=>kit.solid.tube(p(...from),p(...to),rad,col,sides,top,k)
  /** Print between two points, seen with `left` on the left. */
  const print=(left:P,right:P,H:number,uv:UV)=>{
    const l=p(...left),q=p(...right)
    kit.labels.quad(q,[q[0],q[1]+H,q[2]],[l[0],l[1]+H,l[2]],l,0xffffff,0,[uv[2],uv[1],uv[0],uv[3]])
  }
  return {p,box,tube,print,...kit}
}
export const galvanized=0x9d9f99,pole=0x8e9492,poleFoot=0x6c7073,slate=0x3b3d3f
const black=0x25272a,ink=0x15171a,navy=0x161836

/** Black newspaper kiosk with its fridges. `w` along the kerb, `d` across. */
export function kiosk(f:Frame,w:number,d:number,seed:number){
  const {box,print,signs}=f,front=-d/2
  box(0,.06,0,w+.06,.24,d+.06,0x4a4c4e);box(0,1.3,0,w,2.3,d,black)
  // The roof stands proud of the walls and hides behind a deep fascia.
  box(0,2.56,-.06,w+.14,.62,d+.26,0x33373b);box(0,2.9,-.06,w+.02,.07,d+.14,0x535b64)
  box(0,2.21,front-.42,w-.1,.06,.74,ink)
  // Lit hatch, a wall of papers and a counter.
  const open=w*.56,u=w/2-.16-open
  print([w/2-.16,.92,front-.012],[u,.92,front-.012],1.24,signs.press())
  box(w/2-.16-open/2,.9,front-.14,open+.08,.07,.3,0x8b9092)
  print([u-.12,.3,front-.012],[-w/2+.12,.3,front-.012],1.86,signs.fridge())
  box(-w/2+.62,2.62,front-.2,1.04,.44,.04,0xa31c22);print([-w/2+1.12,2.41,front-.225],[-w/2+.12,2.41,front-.225],.42,signs.board('Kiosk','notice'))
  for(const s of [-1,1])for(const t of [-1,1]){
    const v=s*(w/2+.012),a:P=[v,.42,s*(t*.52-.45)],b:P=[v,.42,s*(t*.52+.45)]
    if(d>2)print(s>0?b:a,s>0?a:b,1.72,signs.poster((seed+t+s+2)%4))
    else if(t>0)print(s>0?[v,.42,.6]:[v,.42,-.6],s>0?[v,.42,-.6]:[v,.42,.6],1.72,signs.poster((seed+s+1)%4))
  }
  print([-w*.12,.35,d/2+.012],[-w*.12+1.9,.35,d/2+.012],1.1,signs.tag(seed%8))
  for(let i=0;i<(w>3.6?2:1);i++){
    const r=-w/2+.36+i*.72,z=front-.42
    box(r,1,z,.66,1.98,.64,0xb21d24);print([r+.29,.24,z-.335],[r-.29,.24,z-.335],1.36,signs.fridge());box(r,1.8,z-.33,.6,.26,.02,0xe9e6df)
  }
}

/** Flat dark roof on thin posts. `n` modules of 4.2 m stand end to end. */
export function shelter(f:Frame,name:string,n:number,seed:number){
  const {box,tube,print,signs}=f,w=4.2,L=n*w
  box(0,2.47,-.1,L+.24,.1,1.62,slate,0,true);box(0,2.4,-.1,L,.05,1.4,0x5b6062,0,true)
  for(let i=0;i<=n;i++){
    const r=i*w-L/2
    tube([r,-.05,.56],[r,2.42,.56],.042,0x4c5052,5);tube([r,2.36,.56],[r,2.4,-.74],.03,0x4c5052,4)
    if(i===n)continue
    // The frame of the glass back, with the bench on it.
    for(const h of [.24,1.16,2.1])box(r+w/2,h,.56,w-.1,.045,.04,0x5b6062)
    box(r+w/2-.25,.5,.3,2.6,.05,.36,0x7b7f80,0,true);for(const e of [-1.1,.6])box(r+w/2+e,.24,.34,.06,.5,.28,slate)
    print([r+w/2+1.62,1.34,.535],[r+w/2+1.12,1.34,.535],.78,signs.timetable())
  }
  // Poster case across the end that meets the traffic.
  box(-L/2+.02,1.23,-.06,.14,1.98,1.2,slate);box(-L/2+.02,.1,-.06,.1,.34,1.04,0x2c2e30)
  print([-L/2-.055,.36,-.58],[-L/2-.055,.36,.46],1.74,signs.poster(seed%4));print([-L/2+.095,.36,.46],[-L/2+.095,.36,-.58],1.74,signs.poster((seed+1)%4))
  print([1.1,2.33,-.92],[-1.1,2.33,-.92],.27,signs.stopName(name))
}
/** The blue plate on its post, and the framed timetable on two. */
export function stopSign(f:Frame){
  f.tube([0,-.06,0],[0,3.16,0],.034,galvanized,6);f.box(0,2.68,-.03,.62,.92,.02,0x9b9f9e)
  f.print([.3,2.23,-.045],[-.3,2.23,-.045],.9,f.signs.bus());f.print([-.3,2.23,-.018],[.3,2.23,-.018],.9,f.signs.bus())
}
export function timetable(f:Frame,name:string){
  for(const s of [-.62,.62])f.tube([s,-.05,0],[s,2.7,0],.036,galvanized,5)
  f.box(0,1.95,0,1.16,.9,.04,0xd4d6d2)
  for(const s of [-1,1]){
    f.print([s*-.54,2.08,s*.024],[s*.54,2.08,s*.024],.28,f.signs.stopName(name))
    for(const u of [-.27,.27])f.print([u-s*.24,1.54,s*.024],[u+s*.24,1.54,s*.024],.5,f.signs.timetable())
  }
}

/** Wheeled street container of 1100 litres. `lid` is 0 shut or 1 up. */
export function container(f:Frame,col:number,lid:number,tag:number){
  const {solid,p,box,tube,print,signs}=f
  const q=(s:number,h:number,d:number):P=>p(s*(h>.5?.69:.6),h,d*(h>.5?.53:.42))
  for(const [[s,d],[t,e]] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])
    solid.quad(q(s,.22,d),q(s,1.2,d),q(t,1.2,e),q(t,.22,e),col,0,undefined,.62)
  // Galvanised rim, then a sloping lid with its two hinges.
  box(0,1.22,0,1.46,.07,1.14,0x8c9090)
  if(lid){box(0,1.262,0,1.3,.012,.98,0x17191a);box(0,1.7,.56,1.36,.88,.05,col)}
  else{
    solid.quad(p(-.68,1.27,-.55),p(-.68,1.43,.5),p(.68,1.43,.5),p(.68,1.27,-.55),col)
    for(const s of [-1,1])solid.tri(p(s*.68,1.25,s*.5),p(s*.68,1.43,.5),p(s*.68,1.25,s*-.55),col)
    solid.quad(p(.68,1.2,.5),p(.68,1.43,.5),p(-.68,1.43,.5),p(-.68,1.2,.5),col)
  }
  for(const s of [-1,1]){
    for(const d of [-.34,.34])box(s*.52,.1,d,.07,.2,.2,0x2b2d2e)
    tube([s*.78,1.08,-.22],[s*.78,1.08,.22],.024,galvanized,4)
    print([s*.52+.05,.62,-.552],[s*.52-.05,.62,-.552],.42,signs.stripes())
  }
  if(tag>=0)print([.42,.5,-.545],[-.36,.5,-.545],.46,signs.tag(tag))
}

/** Kerb post. The common one is a grey tube with a slanted top. */
export function bollard(b:Builder,x:number,y:number,z:number,a:number,kind:'steel'|'pale'|'banded'){
  const h=kind==='steel'?.95:.9,r=.048,n=5,col=kind==='steel'?0x6d6e69:kind==='pale'?0xada9a9:0x1c1c1c
  const ring=(H:number,i:number):P=>{const t=i*2*Math.PI/n+a;return [x+Math.cos(t)*r,y+H+(H>.8&&kind==='steel'?.03*Math.cos(t-a):0),z+Math.sin(t)*r]}
  const bands=kind==='banded'?[-.05,.28,.44,.6,.76,h]:[-.05,h]
  for(let k=1;k<bands.length;k++){
    const i0=b.size,c=kind==='banded'&&k%2===0?0xd8c21c:col
    for(let i=0;i<=n;i++){
      const t=i*2*Math.PI/n+a,out:P=[Math.cos(t),0,Math.sin(t)]
      b.vert(ring(bands[k-1],i),out,0,0,c,0,k===1?.7:1);b.vert(ring(bands[k],i),out,0,1,c,0)
      if(i)b.indices.push(i0+i*2-2,i0+i*2-1,i0+i*2+1,i0+i*2-2,i0+i*2+1,i0+i*2)
    }
  }
  const i0=b.size
  for(let i=0;i<n;i++)b.vert(ring(h,i),UP,0,0,col,0)
  for(let i=2;i<n;i++)b.indices.push(i0,i0+i,i0+i-1)
}

/** Name plate fixed to its post by one end, Cyrillic over Latin. */
export function blade(f:Frame,h:number,l:number,uv:UV){
  f.box(l/2+.03,h,0,l,.25,.022,navy)
  f.print([l+.02,h-.12,-.013],[.04,h-.12,-.013],.24,uv);f.print([.04,h-.12,.013],[l+.02,h-.12,.013],.24,uv)
}
/** Black cast lantern of the cobbled quarter. */
export function lantern(f:Frame){
  const iron=0x1d1f21,{box,tube}=f
  box(0,.1,0,.46,.3,.46,iron);box(0,.36,0,.32,.26,.32,iron)
  tube([0,.4,0],[0,3.3,0],.062,iron,7,.038);tube([0,1.1,0],[0,1.18,0],.082,iron,7);tube([0,3.24,0],[0,3.36,0],.09,iron,6,.15)
  tube([0,3.36,0],[0,3.8,0],.15,0xfff0cc,4,.24,12);tube([0,3.8,0],[0,3.98,0],.29,iron,4,.1);tube([0,3.98,0],[0,4.12,0],.05,iron,5,.01)
  for(let i=0;i<4;i++){
    // Bars on the four edges of the glass.
    const t=i*Math.PI/2+Math.PI/4*0,c=Math.cos(t),s=Math.sin(t)
    tube([c*.155,3.35,s*.155],[c*.245,3.81,s*.245],.014,iron,3)
  }
}

// Lighter path lights for the avenues and woodland walks. Return the
// centre of the luminous part for the shared ground light atlas.
export function parkLamp(f:Frame,kind:'iron'|'slim'|'globe'){
  if(kind==='iron'){lantern(f);return 3.55}
  const globe=kind==='globe',h=globe?3.65:4.6
  f.tube([0,-.12,0],[0,h-.15,0],.086,pole,6,.05)
  f.tube([0,.01,0],[0,.45,0],.126,slate,6,.1)
  if(globe){
    f.tube([0,h-.25,0],[0,h-.11,0],.065,slate,6,.155)
    f.tube([0,h-.11,0],[0,h+.06,0],.155,0xfff6de,7,.217,12)
    f.tube([0,h+.06,0],[0,h+.2,0],.217,0xfff6de,7,.08,12)
  }else{
    f.tube([0,h-.22,0],[0,h,0],.055,0xfff6de,6,.31,12)
    f.tube([0,h,0],[0,h+.09,0],.34,slate,6,.145)
  }
  return h
}

/** Sheet of zinc round a building site, with whatever was sprayed on it. */
export function hoarding(f:Frame,seed:number){
  const w=2.46,H=2.1
  f.box(0,.12,.12,.5,.24,.5,0x8c8a84,3);f.box(0,H/2+.08,0,w,H,.035,0x9aa09f)
  for(const s of [-.6,.6])f.box(s,H/2+.08,.05,.07,H,.07,0x6f7473)
  for(const s of [-1,1]){const u=s*.95;f.print([-u,.5,s*.022],[u,.5,s*.022],.95,f.signs.tag((seed*3+s+1)%8))}
}
/** Galvanised crowd barrier. */
export function barrier(f:Frame){
  for(const h of [.2,1.08])f.tube([-1.06,h,0],[1.06,h,0],.019,galvanized,4)
  for(const s of [-1.06,1.06])f.tube([s,.06,0],[s,1.08,0],.019,galvanized,4)
  for(let i=1;i<16;i++)f.tube([i*.1325-1.06,.2,0],[i*.1325-1.06,1.08,0],.007,galvanized,3)
  for(const s of [-.8,.8])f.box(s,.03,0,.04,.03,.5,galvanized)
}

/** Delijska česma on Kneza Mihaila, a marble octagon under a low cone. */
export function delijska(f:Frame){
  const {solid,p,tube,box}=f,marble=0xd9d6d2,granite=0x74777c
  const ring=(r:number,h:number,i:number):P=>{const t=(i+.5)*Math.PI/4;return p(Math.sin(t)*r,h,-Math.cos(t)*r)}
  const wall=(r0:number,h0:number,r1:number,h1:number,col:number,k=3)=>{for(let i=0;i<8;i++)solid.quad(ring(r0,h0,i),ring(r1,h1,i),ring(r1,h1,i+1),ring(r0,h0,i+1),col,k,undefined,h0<.1?.7:1)}
  wall(1.45,-.1,1.4,2.05,marble);wall(1.4,2.05,1.62,2.18,marble);wall(1.62,2.18,1.62,2.42,marble);wall(1.62,2.42,.36,3.1,0xc9ccc6)
  tube([0,3.05,0],[0,3.3,0],.3,0x6e6146,8,.36);tube([0,3.3,0],[0,3.75,0],.3,0x6e6146,8,.05)
  for(let i=0;i<4;i++){
    const t=i*Math.PI/2,c=Math.cos(t),s=Math.sin(t)
    tube([c*1.78,-.05,s*1.78],[c*1.78,.52,s*1.78],.34,0xcfccc6,8,.42,3);box(c*1.42,1.1,s*1.42,.12,.1,.12,0x6b5a35)
  }
  // Granite seat round three quarters of it.
  for(let i=0;i<18;i++){
    const at=(r:number,h:number,j:number):P=>{const t=j*.2618+.9;return p(Math.sin(t)*r,h,-Math.cos(t)*r)}
    solid.quad(at(3.62,-.1,i),at(3.62,.44,i),at(3.62,.44,i+1),at(3.62,-.1,i+1),granite,3,undefined,.7)
    solid.quad(at(3.2,-.1,i+1),at(3.2,.44,i+1),at(3.2,.44,i),at(3.2,-.1,i),granite,3,undefined,.7)
    solid.quad(at(3.2,.44,i),at(3.2,.44,i+1),at(3.62,.44,i+1),at(3.62,.44,i),0x8b8e92,3)
  }
}

/** Tapered galvanised lamp post with a thin curved arm over the road at -r.
 * Returns the middle of the light. */
export function lampPost(f:Frame,h:number,side:number,panels:number){
  const {tube,box,solid,p}=f,arm=h>8?1.9:1.5,q=(r:number)=>-side*r
  tube([0,-.1,0],[0,h-.75,0],.088,pole,7,.05);tube([0,-.05,0],[0,1.05,0],.11,poleFoot,7,.1)
  tube([0,h-.8,0],[q(.42),h-.17,0],.036,pole,5);tube([q(.42),h-.17,0],[q(arm),h,0],.036,pole,5,.03)
  // Flat oval head: a rim of eight sides, its lid and the glass below.
  const rim=(i:number,H:number,k:number):P=>{const t=(i+.5)*Math.PI/4;return p(q(arm+.24)+Math.cos(t)*.4*k,h+H,Math.sin(t)*.17*k)}
  for(let i=0;i<8;i++)solid.quad(rim(i,-.04,1),rim(i,.06,.82),rim(i+1,.06,.82),rim(i+1,-.04,1),0xa4a9a8)
  for(let i=1;i<7;i++)solid.tri(rim(0,.06,.82),rim(i+1,.06,.82),rim(i,.06,.82),0xa4a9a8,0,UP)
  for(let i=1;i<7;i++)solid.tri(rim(0,-.04,1),rim(i,-.04,1),rim(i+1,-.04,1),0xfff5d9,12)
  if(panels>=0)for(const s of [-1,1]){
    box(0,s>0?4.9:3.84,0,1.5,.025,.025,poleFoot)
    f.print([s*.42+.35,3.86,-.012],[s*.42-.35,3.86,-.012],1.02,f.signs.poster(panels));f.print([s*.42-.35,3.86,.012],[s*.42+.35,3.86,.012],1.02,f.signs.poster(panels))
  }
  return p(q(arm+.24),h-.12,0)
}
/** The blue P and the tall zone plate below it. The post is not drawn. */
export function parkingPlates(f:Frame,uv:UV){
  f.box(0,3.33,-.05,.58,.58,.012,0x9b9f9e);f.box(0,2.57,-.05,.58,.88,.012,0x9b9f9e)
  f.print([.3,3.03,-.06],[-.3,3.03,-.06],.6,f.signs.icon('park'));f.print([.3,2.12,-.06],[-.3,2.12,-.06],.9,uv)
}
