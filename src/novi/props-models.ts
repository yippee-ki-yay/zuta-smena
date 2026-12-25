import {Builder,UP,type P,type UV} from '../mesh'
import {boards,bare,films,grid,label,notices,panels,rugs,sign,steelDoor} from './art'

// The small things of a blok. Each is drawn in its own frame, right / up /
// toward the back in metres, into three builders: painted and bare solids
// share the street mesh, the other two use the painted sheets.
export interface Kit {solid:Builder;art:Builder;film:Builder;ground:(x:number,z:number)=>number}
export const concrete=0x93969a,pale=0xacaeb0,steel=0x8e9492,dark=0x3a3d3f
const bright=[0xc93a2c,0x2f6ca8,0xe0ab2c,0x3b8a52]
export type Frame=ReturnType<typeof frame>
export function frame(kit:Kit,x:number,z:number,a:number,y=kit.ground(x,z)){
  const {solid,art,film}=kit,c=Math.cos(a),s=Math.sin(a)
  const p=(r:number,h:number,d:number):P=>[x+c*r-s*d,y+h,z+s*r+c*d]
  const tube=(from:P,to:P,rad:number,col:number,sides=5,top=rad,k=0)=>solid.tube(p(...from),p(...to),rad,col,sides,top,k)
  const box=(r:number,h:number,d:number,w:number,H:number,D:number,col:number,yaw=0,k=0)=>solid.box(...p(r,h,d),w,H,D,col,a+yaw,k,false)
  /** Upright picture between two points, seen with `left` on the left. */
  const sheet=(b:Builder,left:P,right:P,H:number,uv:UV,col=0xffffff)=>{
    const l=p(...left),q=p(...right)
    b.quad(q,[q[0],q[1]+H,q[2]],[l[0],l[1]+H,l[2]],l,col,0,[uv[2],uv[1],uv[0],uv[3]])
  }
  const picture=(left:P,right:P,H:number,uv:UV,col?:number)=>sheet(art,left,right,H,uv,col)
  const wire=(left:P,right:P,H:number,uv:UV,col:number)=>sheet(film,left,right,H,uv,col)
  /** A film on the ground. It follows the terrain in steps of a few metres. */
  const lay=(r0:number,d0:number,r1:number,d1:number,uv:UV,col=0xffffff,lift=.03)=>{
    const nr=Math.max(1,Math.ceil((r1-r0)/7)),nd=Math.max(1,Math.ceil((d1-d0)/7)),i0=film.size
    for(let i=0;i<=nr;i++)for(let j=0;j<=nd;j++){
      const t=i/nr,k=j/nd,q=p(r0+(r1-r0)*t,0,d0+(d1-d0)*k)
      q[1]=kit.ground(q[0],q[2])+lift
      film.vert(q,UP,uv[0]+(uv[2]-uv[0])*t,uv[3]+(uv[1]-uv[3])*k,col,0)
      if(i&&j){const e=i0+i*(nd+1)+j;film.indices.push(e-nd-2,e-nd-1,e,e-nd-2,e,e-1)}
    }
  }
  return {p,tube,box,picture,wire,lay,kit,a}
}

/** Welded mesh between steel posts, framed like the ones around the courts. */
export function fence(kit:Kit,ax:number,az:number,bx:number,bz:number,H:number,col:number,mesh:number,low=false){
  const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/2.7)),a=Math.atan2(bz-az,bx-ax)
  const f=frame(kit,ax,az,a),step=l/n
  const at=(i:number)=>{const q=f.p(i*step,0,0);return kit.ground(q[0],q[2])-kit.ground(ax,az)}
  for(let i=0;i<=n;i++){
    const h=at(i)
    f.tube([i*step,h-.05,0],[i*step,h+H,0],low?.024:.036,col,4)
    if(!i)continue
    const g=at(i-1),u=(i-1)*step,v=i*step
    for(const r of low?[.12,H-.03]:[.08,H*.5,H-.04])f.tube([u,g+r,0],[v,h+r,0],low?.018:.022,col,3)
    f.wire([v,h+.08,0],[u,g+.08,0],H-.12,films.mesh,mesh)
  }
}
export function hoop(f:Frame,old:boolean,color:number){
  // The post stands behind the baseline and leans its board over the court.
  const post=old?0x5f6c74:color,s=old?.075:.09
  f.tube([0,-.06,.95],[0,2.6,.95],s,post,7);f.tube([0,2.55,.95],[0,3.18,-.12],s*.86,post,6)
  f.tube([0,2.05,.95],[0,3.0,.1],s*.45,post,4)
  f.box(0,3.42,-.2,1.8,1.06,.05,old?0x8b8578:0xd8dad6)
  f.picture([.9,2.89,-.235],[-.9,2.89,-.235],1.06,boards[old?0:1])
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5,u=t+Math.PI/5,r=.23
    f.tube([Math.sin(t)*r,3.05,-.49-Math.cos(t)*r],[Math.sin(u)*r,3.05,-.49-Math.cos(u)*r],.012,0xd4502a,3)
  }
  for(let i=0;i<4;i++){
    const t=i*Math.PI/2+.4,u=t+Math.PI/2
    f.wire([Math.sin(t)*.21,2.64,-.49-Math.cos(t)*.21],[Math.sin(u)*.21,2.64,-.49-Math.cos(u)*.21],.4,films.net,0xf2f0ea)
  }
}
export function goal(f:Frame,w=3,h=2){
  // Red and white bars, as handball and small football share the frame.
  const seg=(a:P,b:P,n:number)=>{for(let i=0;i<n;i++)f.tube(a.map((v,k)=>v+(b[k]-v)*i/n) as P,a.map((v,k)=>v+(b[k]-v)*(i+1)/n) as P,.042,i%2?0xc23a2d:0xe9e6dc,4)}
  for(const s of [-1,1]){
    seg([s*w/2,0,0],[s*w/2,h,0],7);f.tube([s*w/2,h,0],[s*w/2,0,1],.02,steel,3)
    f.wire([s*w/2,0,0],[s*w/2,0,.92],h*.52,films.net,0xe6e6e0)
  }
  seg([-w/2,h,0],[w/2,h,0],9);f.tube([-w/2,.03,1],[w/2,.03,1],.02,steel,3)
  const {film}=f.kit,n=films.net
  film.quad(f.p(-w/2,0,1),f.p(-w/2,h,0),f.p(w/2,h,0),f.p(w/2,0,1),0xe6e6e0,0,n)
}
export function tennisNet(f:Frame){
  for(const s of [-1,1])f.tube([0,-.05,s*6.2],[0,1.08,s*6.2],.045,0x35523f,5)
  for(const s of [-1,0,1])f.wire([0,.04,s*4.13+2.06],[0,.04,s*4.13-2.06],.92,films.net,0x3a3c3c)
  f.box(0,.98,0,.03,.09,12.4,0xe8e5dc)
}

// ---- Playgrounds ----
export function swings(f:Frame,col:number,old:boolean){
  const w=2.1,H=2.35
  for(const s of [-1,1]){
    for(const d of [-.95,.95])f.tube([s*(w+.25),0,d],[s*w,H,0],.042,old?bright[(col+1)%4]:0x3d4a52,5)
    f.tube([s*(w+.13),1.15,-.48],[s*(w+.13),1.15,.48],.025,0x55606a,3)
  }
  f.tube([-w,H,0],[w,H,0],.048,bright[col%4],6)
  for(const s of [-1,1]){
    const lean=s*.09
    for(const e of [-.21,.21])f.tube([s*.95+e,H,0],[s*.95+e,.52,lean],.011,steel,3)
    f.box(s*.95,.5,lean,.5,.045,.2,old?0x8a5a35:0x23262a)
  }
}
export function slide(f:Frame,col:number){
  const c=bright[col%4],e=bright[(col+2)%4]
  for(const s of [-.27,.27]){
    f.tube([s,0,1.55],[s,2.35,1.15],.03,c,4);f.tube([s,0,.5],[s,1.65,.65],.03,c,4)
    f.tube([s,2.35,1.15],[s,2.3,.6],.025,c,4)
  }
  for(let i=1;i<6;i++)f.tube([-.27,i*.28,1.55-i*.047],[.27,i*.28,1.55-i*.047],.02,steel,3)
  f.box(0,1.6,.88,.56,.05,.6,dark)
  const {solid}=f.kit,side=[[.6,1.63],[-1.4,.42],[-2,.3]]
  for(let i=1;i<3;i++){
    const [d0,h0]=side[i-1],[d1,h1]=side[i]
    solid.quad(f.p(-.24,h1,d1),f.p(-.24,h0,d0),f.p(.24,h0,d0),f.p(.24,h1,d1),0xbfc4c4,14)
    for(const s of [-.25,.25])f.tube([s,h0+.09,d0],[s,h1+.09,d1],.045,e,4)
  }
  for(const s of [-.24,.24])f.tube([s,0,-1.9],[s,.32,-1.9],.025,c,3)
}
/** The bar dome every yard of the seventies had. */
export function dome(f:Frame,col:number){
  const R=1.75,ring=(i:number,j:number):P=>{const v=j*.46,t=i*Math.PI/4+j*.39;return [Math.sin(t)*Math.cos(v)*R,Math.sin(v)*R*1.02,Math.cos(t)*Math.cos(v)*R]}
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const c=bright[(col+j)%4]
    if(j)f.tube(ring(i,j),ring(i+1,j),.021,c,3)
    if(j<3){f.tube(ring(i,j),ring(i,j+1),.021,c,3);f.tube(ring(i+1,j),ring(i,j+1),.021,c,3)}
  }
}
export function ladder(f:Frame,col:number){
  // Arched monkey bars.
  const n=8,q=(i:number):[number,number]=>{const t=Math.PI*i/n;return [-Math.cos(t)*1.7,Math.sin(t)*1.95]}
  for(let i=0;i<n;i++){
    const [d0,h0]=q(i),[d1,h1]=q(i+1)
    for(const s of [-.42,.42])f.tube([s,h0,d0],[s,h1,d1],.026,bright[col%4],4)
    f.tube([-.42,h1,d1],[.42,h1,d1],.018,bright[(col+2)%4],3)
  }
}
export function seesaw(f:Frame,col:number){
  f.tube([-.3,.0,0],[0,.55,0],.04,dark,4);f.tube([.3,0,0],[0,.55,0],.04,dark,4)
  f.tube([0,.32,-1.6],[0,.78,1.6],.05,bright[col%4],5)
  for(const s of [-1,1]){
    f.box(0,.56+s*.24,s*1.5,.3,.05,.34,bright[(col+1)%4]);f.tube([-.17,.8+s*.24,s*1.2],[.17,.8+s*.24,s*1.2],.017,steel,3)
    f.tube([0,.52+s*.2,s*1.2],[0,.8+s*.24,s*1.2],.017,steel,3)
  }
}
export function spring(f:Frame,col:number){
  f.tube([0,0,0],[0,.42,0],.1,dark,6,.085);f.box(0,.56,0,.16,.26,.78,bright[col%4]);f.box(0,.78,-.3,.13,.32,.26,bright[(col+2)%4])
  f.box(0,.72,.12,.27,.05,.3,dark);f.tube([-.22,.86,-.22],[.22,.86,-.22],.017,steel,3)
}
/** A newer set: two roofed towers, a bridge, a slide and picture panels. */
export function castle(f:Frame,col:number){
  const post=0x4b5a63,a=bright[col%4],b=bright[(col+1)%4]
  for(const [u,top] of [[-1.75,1.2],[1.55,1.5]]){
    for(const x of [-.6,.6])for(const d of [-.6,.6])f.tube([u+x,-.05,d],[u+x,2.75,d],.05,post,5)
    f.box(u,top,0,1.3,.08,1.3,0x9a6b42)
    const {solid}=f.kit,tip=f.p(u,3.65,0),q=(i:number)=>f.p(u+[-.82,.82,.82,-.82][i%4],2.68,[-.82,-.82,.82,.82][i%4])
    for(let i=0;i<4;i++)solid.tri(q(i),tip,q(i+1),i%2?a:b)
    f.picture([u+.56,top+.06,-.62],[u-.56,top+.06,-.62],.82,panels[(col+(u>0?1:0))%4]);f.picture([u-.56,top+.06,.62],[u+.56,top+.06,.62],.82,panels[(col+2)%4])
  }
  f.box(-.1,1.24,0,2.1,.06,.8,0x9a6b42)
  for(const d of [-.42,.42]){f.tube([-1.15,2.02,d],[.95,2.14,d],.025,a,4);for(let i=0;i<6;i++)f.tube([-1+i*.36,1.25,d],[-1+i*.36,2.05,d],.012,a,3)}
  const {solid}=f.kit
  solid.quad(f.p(4.1,.22,.3),f.p(2.18,1.55,.3),f.p(2.18,1.55,-.3),f.p(4.1,.22,-.3),b)
  for(const d of [-.31,.31])f.tube([2.18,1.66,d],[4.15,.3,d],.06,b,4)
  for(let i=0;i<5;i++)f.tube([-2.95+i*.12,.1+i*.24,-.5],[-2.95+i*.12,.1+i*.24,.5],.022,a,3)
  for(const d of [-.5,.5])f.tube([-3,0,d],[-2.35,1.3,d],.028,a,4)
}
/** Green bars on a gravel bed, for pull-ups and dips. */
export function bars(f:Frame){
  const g=0x2c6047
  f.lay(-5,-3.4,5,3.4,films.gravel)
  for(const [u,h] of [[-4,2.35],[-2.6,2.1],[-1.2,1.75]])f.tube([u,-.05,-1.5],[u,h,-1.5],.042,g,5)
  f.tube([-4,2.33,-1.5],[-2.6,2.33,-1.5],.026,g,4);f.tube([-2.6,2.06,-1.5],[-1.2,2.06,-1.5],.026,g,4);f.tube([-1.2,1.73,-1.5],[-1.2,2.06,-1.5],.042,g,5)
  for(const s of [.6,1.15]){f.tube([.4,-.05,s],[.4,1.3,s],.036,g,5);f.tube([2.8,-.05,s],[2.8,1.3,s],.036,g,5);f.tube([.3,1.3,s],[2.9,1.3,s],.03,g,4)}
  for(const s of [-1,1]){
    for(const u of [1.4,3.9])f.tube([u,-.05,-1.6+s*.55],[u,2.45,-1.6+s*.55],.042,g,5)
    f.tube([1.4,2.45,-1.6+s*.55],[3.9,2.45,-1.6+s*.55],.036,g,4)
  }
  for(let i=0;i<7;i++)f.tube([1.5+i*.38,2.45,-2.15],[1.5+i*.38,2.45,-1.05],.02,g,3)
  for(let i=0;i<3;i++){const u=-3.8+i*.9;f.tube([u,0,1],[u,.55,1],.03,g,4);f.tube([u,.55,1],[u,.55,2],.03,g,4);f.tube([u,0,2],[u,.55,2],.03,g,4)}
}

// ---- Furniture ----
export function bench(f:Frame,wood:number,back=true){
  // Cast concrete legs with a rail to the back, planks painted by hand.
  for(const s of [-.68,.68]){
    f.box(s,.2,0,.12,.42,.42,concrete,0,3)
    if(back)f.box(s,.62,.23,.1,.5,.09,concrete,0,3)
  }
  for(const d of [-.15,0,.15])f.box(0,.44,d,1.9,.05,.125,wood)
  if(back)for(const h of [.62,.8])f.box(0,h,.165,1.9,.12,.04,wood)
}
export function pingpong(f:Frame,col:number){
  f.lay(-2.3,-1.7,2.3,1.7,films.gravel,0xd6d2c8,.022)
  for(const s of [-.85,.85])f.box(s,.34,0,.2,.7,.95,concrete,0,3)
  f.box(0,.73,0,2.74,.09,1.52,col,0,3)
  f.box(0,.85,0,.045,.17,1.6,0x54585a)
  for(const d of [-.75,0,.75])f.box(0,.778,d,2.72,.004,.024,0xe6e3da)
}
export function chess(f:Frame){
  f.tube([0,-.03,0],[0,.68,0],.14,concrete,7,.11,3);f.box(0,.72,0,.86,.09,.86,pale,0,3)
  const n=grid,{art}=f.kit
  art.quad(f.p(-.33,.77,-.33),f.p(-.33,.77,.33),f.p(.33,.77,.33),f.p(.33,.77,-.33),0xffffff,0,n)
  for(const [u,d] of [[0,-.85],[0,.85],[.85,0],[-.85,0]])f.tube([u,-.03,d],[u,.44,d],.17,concrete,7,.19,3),f.box(u,.45,d,.34,.05,.34,0x4d6a4c)
}
/** Four wheeled street containers, 1100 litres. */
export function container(f:Frame,r:number,col:number,open:boolean){
  const {solid}=f.kit,w=.66,t=.72
  const q=(s:number,d:number,h:number):P=>f.p(r+s*(h>.5?t:w),h,d*(h>.5?.54:.44))
  for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])
    solid.quad(q(a[0],a[1],.2),q(a[0],a[1],1.18),q(b[0],b[1],1.18),q(b[0],b[1],.2),col,0,undefined,.7)
  f.box(r,1.19,0,1.52,.06,1.16,col)
  for(const u of [-.42,0,.42])f.box(r+u,.7,-.53,.05,.8,.07,col)
  if(open){f.box(r,1.24,0,1.36,.02,.98,0x1c1f1f);f.box(r,1.68,.56,1.42,.92,.05,col)}
  else{f.box(r,1.27,0,1.44,.1,1.06,col);f.box(r,1.35,.06,1.3,.08,.8,col)}
  for(const s of [-1,1]){f.tube([r+s*.79,1.06,-.2],[r+s*.79,1.06,.2],.028,steel,4);for(const d of [-.3,.3])f.tube([r+s*.55-.03,.09,d],[r+s*.55+.03,.09,d],.09,dark,6)}
  f.picture([r+.1,.72,-.572],[r-.1,.72,-.572],.16,label)
  // Red and white reflective strips on the front corners.
  for(const s of [-1,1])for(let i=0;i<4;i++)f.box(r+s*.6,.62+i*.1,-.522,.09,.1,.05,i%2?0xedede8:0xb8323a)
}
/** The frame a carpet is hung on to be beaten. */
export function klofer(f:Frame,rug:number){
  for(const s of [-1.15,1.15]){f.tube([s,-.05,-.35],[s,1.75,-.35],.036,0x5d7468,5);f.tube([s,-.05,.35],[s,1.35,.35],.036,0x5d7468,5);f.tube([s,1.75,-.35],[s,1.35,.35],.03,0x5d7468,4)}
  f.tube([-1.15,1.75,-.35],[1.15,1.75,-.35],.034,0x5d7468,5);f.tube([-1.15,1.35,.35],[1.15,1.35,.35],.034,0x5d7468,5)
  if(rug<0)return
  const uv=rugs[rug%3],m=(uv[1]+uv[3])/2
  f.picture([.62,.45,-.41],[-.62,.45,-.41],1.35,[uv[0],uv[1],uv[2],m]);f.picture([-.62,.6,-.29],[.62,.6,-.29],1.2,[uv[0],m,uv[2],uv[3]])
}
/** Low cast planter with whatever still grows in it. */
export function planter(f:Frame,rng:()=>number,w=2.1){
  f.box(0,.27,0,w,.58,.95,pale,0,3);f.box(0,.565,0,w-.2,.02,.75,0x4b3b2b)
  for(let i=0;i<5;i++){
    const u=(i-2)*w*.19+(rng()-.5)*.1,h=.25+rng()*.42,d=(rng()-.5)*.3
    f.tube([u,.56,d],[u+(rng()-.5)*.2,.56+h,d],.24+rng()*.1,[0x4f6b30,0x5f7a38,0x47602f,0x72803d][i%4],6,.07)
  }
}
/** Straight length of wall with a coping. Paint goes on the face at -d. */
export function wall(f:Frame,w:number,h:number,front?:UV,back?:UV,t=.24){
  f.box(0,h/2-.1,0,w,h+.2,t,concrete,0,3);f.box(0,h+.03,0,w+.08,.08,t+.1,pale,0,3)
  if(front)f.picture([w/2,0,-t/2-.012],[-w/2,0,-t/2-.012],h-.01,front)
  if(back)f.picture([-w/2,0,t/2+.012],[w/2,0,t/2+.012],h-.01,back)
}
export function blokSign(f:Frame,id:string){
  for(const s of [-.42,.42])f.tube([s,-.05,0],[s,2.75,0],.03,steel,5)
  f.box(0,2.45,0,1.24,.64,.03,0x14245a);f.picture([.6,2.15,-.02],[-.6,2.15,-.02],.6,sign(id));f.picture([-.6,2.15,.02],[.6,2.15,.02],.6,sign(id))
}
export function noticeBoard(f:Frame){
  for(const s of [-.62,.62])f.tube([s,-.05,0],[s,2.05,0],.035,0x4d5b52,5)
  f.box(0,1.45,0,1.3,1.1,.06,0x4d5b52);f.picture([.6,.95,-.035],[-.6,.95,-.035],1,notices);f.box(0,2.06,-.05,1.45,.05,.3,0x7c3a30)
}
/** Block-built substation with its steel doors. */
export function substation(f:Frame,front:UV,side:UV){
  f.box(0,1.35,0,4.4,2.8,3.1,0xb0aca1,0,3);f.box(0,2.83,0,4.8,.17,3.5,0x77746d,0,3)
  f.picture([.4,.05,-1.56],[-1.7,.05,-1.56],2.1,steelDoor);f.picture([-2.2,.05,1.56],[2.2,.05,1.56],1.9,front);f.picture([2.21,.05,1.5],[2.21,.05,-1.5],1.9,side);f.picture([-2.21,.05,-1.5],[-2.21,.05,1.5],1.9,bare)
}
/** Short post with a frosted lantern beside the walks and yards. */
export function lantern(f:Frame,H=4.3){
  f.tube([0,-.06,0],[0,H,0],.062,0x6f7d78,6,.042);f.tube([0,0,0],[0,.6,0],.085,0xd9d8d0,6,.08)
  f.tube([0,H-.02,0],[0,H+.36,0],.1,0xfff2d2,8,.17,12);f.tube([0,H+.36,0],[0,H+.46,0],.25,0x4b5653,8,.05)
}
export function cat(f:Frame,h:number,col:number){
  f.tube([0,h,.1],[0,h+.24,0],.1,col,6,.065);f.box(0,h+.3,-.05,.12,.11,.13,col)
  for(const s of [-.04,.04])f.tube([s,h+.34,-.05],[s,h+.41,-.05],.022,col,3,.002)
  f.tube([.05,h+.02,.14],[.2,h+.03,.3],.02,col,3)
}
export function pigeons(f:Frame,rng:()=>number){
  for(let i=0;i<7;i++){
    const u=(rng()-.5)*2.6,d=(rng()-.5)*2.2,t=rng()*7,c=Math.cos(t)*.1,s=Math.sin(t)*.1,g=[0x6c737b,0x7f868c,0x565c66,0x9a9a98][i%4]
    f.tube([u-c*1.5,.12,d-s*1.5],[u+c*.5,.16,d+s*.5],.03,g,5,.062);f.tube([u+c*.5,.16,d+s*.5],[u+c,rng()<.4?.07:.27,d+s],.05,0x46515a,5,.025)
  }
}
