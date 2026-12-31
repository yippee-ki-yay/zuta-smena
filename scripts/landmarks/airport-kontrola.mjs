// The area control centre beside the tower: a glass hall under one white
// wedge of a roof that climbs north and hangs far over the end wall.
import {atan2,pi} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {walls,ribbon,quad,pose,facing,inset} from './gray-kit.mjs'
import {WHITE} from './airport-kit.mjs'
export const site=[-13630,-1045]
const plot=tilePlots([[-27,-3],[-27,-2]]),GLASS=0x6f8b98
export default function kontrola(m){
  const {plan,low,high}=plot(site,257264841),g=high
  // Height of the wall under the slope, along the hall from south to north.
  const a=[-13614.5,-1031.5],d=[-41.2/63.2,-48/63.2],along=(x,z)=>(x+site[0]-a[0])*d[0]+(z+site[1]-a[1])*d[1]
  const top=(x,z)=>g+10.6+Math.max(0,along(x,z))*.108
  const hall=[[-13665.5,-1071.1],[-13645.8,-1088],[-13604.6,-1040],[-13624.3,-1023.1]].map(([x,z])=>[x-site[0],z-site[1]])
  m.plan(0x596d78,hall,low-.6,g+10.5,0x8d9396)
  const face=(p,q,n)=>{
    const w=Math.hypot(q[0]-p[0],q[1]-p[1]),t=k=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]
    m.at((p[0]+q[0])/2,0,(p[1]+q[1])/2,atan2(p[1]-q[1],p[0]-q[0]),()=>{
      const rows=[1.9,5.1,8.3];rows.forEach((y,i)=>{ribbon(m,i===1?0x7d97a3:GLASS,0,g+y,.08,w-.6,2.7,Math.round(w/1.6),0xdfe4e6,0);m.box(0xe8ebeb,0,g+y+1.6,.12,w,.42,.2,'b')})
    })
    // Glass above follows the slope.
    const k=m.near?Math.round(w/3.2):1
    for(let i=0;i<k;i++){
      const u=t(i/k),v=t((i+1)/k),s=(z,y)=>[z[0]+n[0]*.06,y,z[1]+n[1]*.06]
      const f=()=>quad(m,GLASS,s(u,g+10),s(v,g+10),s(v,top(...v)),s(u,top(...u)),[n[0],0,n[1]]);m.near?m.reflect(f):f()
      if(m.near)m.rod(0xdfe4e6,[u[0]+n[0]*.1,g+10,u[1]+n[1]*.1],[u[0]+n[0]*.1,top(...u),u[1]+n[1]*.1],.06,4)
    }
  }
  const c=[(hall[0][0]+hall[2][0])/2,(hall[0][1]+hall[2][1])/2]
  hall.forEach((p,i)=>{const q=hall[(i+1)%4],w=Math.hypot(q[0]-p[0],q[1]-p[1]);let n=[(q[1]-p[1])/w,-(q[0]-p[0])/w];const o=[(p[0]+q[0])/2-c[0],(p[1]+q[1])/2-c[1]],s=n[0]*o[0]+n[1]*o[1]<0;if(s)n=[-n[0],-n[1]];
    // The pair runs so that the front of each wall looks out.
    const right=[(p[1]-q[1])/w,(q[0]-p[0])/w];face(...(right[0]*n[0]+right[1]*n[1]>0?[q,p]:[p,q]),n)})
  // The roof plate: 9 m of overhang at the high end, white below.
  const side=[-d[1],d[0]],at=(l,s,h)=>{const x=a[0]-site[0]+d[0]*l+side[0]*s,z=a[1]-site[1]+d[1]*l+side[1]*s;return [x,g+10.6+Math.max(-1.5,l)*.108+h,z]}
  const L0=-2.4,L1=72,S=14.6,M=64
  const slab=(l,k,h0,h1,H0,H1)=>{
    quad(m,0xf4f5f4,at(l,-S,H0),at(l,S,H0),at(k,S,H1),at(k,-S,H1),[0,1,0])
    quad(m,0xdfe2e1,at(l,-S,h0),at(l,S,h0),at(k,S,h1),at(k,-S,h1),[0,-1,0])
    for(const s of [-1,1])quad(m,WHITE,at(l,s*S,h0),at(k,s*S,h1),at(k,s*S,H1),at(l,s*S,H0),[side[0]*s,0,side[1]*s])
  }
  const N=m.near?8:1;for(let i=0;i<N;i++)slab(L0+(M-L0)*i/N,L0+(M-L0)*(i+1)/N,0,0,1.5,1.5)
  slab(M,L1,0,.95,1.5,1.2)
  quad(m,WHITE,at(L1,-S,.95),at(L1,S,.95),at(L1,S,1.2),at(L1,-S,1.2),[d[0],0,d[1]]);quad(m,WHITE,at(L0,-S,0),at(L0,S,0),at(L0,S,1.5),at(L0,-S,1.5),[-d[0],0,-d[1]])
  // The lower wing on the west side.
  const wing=[[-13626.8,-1025.9],[-13629.8,-1023.3],[-13615.8,-1007],[-13623.6,-1000.3],[-13652.1,-1033.6],[-13644.4,-1040.2],[-13639.5,-1034.6],[-13636.6,-1037.4]].map(([x,z])=>[x-site[0],z-site[1]])
  m.plan(0xd5d9d9,wing,low-.6,g+7.4,0x8d9396);m.plan(WHITE,inset(wing,-.35),g+7.2,g+7.9,0x9a9fa1)
  const turn=wing.reduce((s,[x,z],i)=>{const [u,v]=wing[(i+1)%8];return s+x*v-u*z},0)>0
  walls(m,turn?wing:[...wing].reverse(),w=>{if(w>5)for(const y of [1.9,5.4])ribbon(m,GLASS,0,g+y,.08,w-1.2,2.4,Math.round(w/1.6),0xdfe4e6,0)})
  // Its plant room.
  pose(m,site,-13633,-1019,facing(-.7,.7),()=>{m.box(0xa9afb1,0,g+8.9,0,7,2,4,'d')})
}
