import {mix,type Roads} from '../geo'
import type {Builder,P} from '../mesh'
import type {AddCollider} from '../spans/sections'
import {YAW,place} from './cut'

// Two arched footbridges between the ovals and the crossings at the Arena
// (OSM 198464393 and 677073196): a thin concrete deck on two slim piers, with
// stairs at both ends. Heights are estimates from street views.
interface Footbridge {u:number;span:number;piers:[number,number];foot:[number,number];crest:number;edge:number;deck:number}
const bridges:Footbridge[]=[
  {u:736,span:23,piers:[-17.6,17.6],foot:[-33,32],crest:6.35,edge:0x7f3029,deck:0xb4aea2},
  {u:1556,span:23,piers:[-21,18.4],foot:[-33,32],crest:6.2,edge:0x9b9c99,deck:0xa9a8a2}
]
const HALF=1.6
const at=(u:number,v:number,y:number):P=>{const p=place(u,v);return [p.x,y,p.z]}
export function footbridges(ox:number,oz:number,roads:Roads,b:Builder,fine:Builder,add:AddCollider){
  for(const f of bridges){
    const o=place(f.u,0)
    if(o.x<ox||o.z<oz||o.x>=ox+512||o.z>=oz+512)continue
    const ground=roads.land.at(o.x,o.z),y=(v:number)=>ground+f.crest-1.35*(v/f.span)**2
    const block=(u:number,v:number,h:number,w:number,t:number,d:number,col:number,kind=0)=>{const p=place(u,v);b.box(p.x,h,p.z,w,t,d,col,YAW,kind,true,.8)}
    const n=14
    for(let i=0;i<n;i++){
      const v=mix(-f.span,f.span,i/n),w=mix(-f.span,f.span,(i+1)/n),a=y(v),c=y(w),q=(u:number,z:number,h:number)=>at(f.u+u,z,h)
      b.quad(q(-HALF,v,a),q(-HALF,w,c),q(HALF,w,c),q(HALF,v,a),0xb9b5aa,2,[0,v,3.2,w],1,[0,1,0])
      b.quad(q(HALF-.5,v,a-.55),q(HALF-.5,w,c-.55),q(.5-HALF,w,c-.55),q(.5-HALF,v,a-.55),f.deck,3,undefined,.7,[0,-1,0])
      for(const k of [-1,1]){
        const r=k*HALF,s=k*(HALF-.5),faces:[P,P,P,P,number][]=[[q(r,v,a-.24),q(r,v,a+.06),q(r,w,c+.06),q(r,w,c-.24),f.edge],[q(s,v,a-.55),q(r,v,a-.24),q(r,w,c-.24),q(s,w,c-.55),f.deck]]
        for(const [e,g,h,m,col] of faces)if(k>0)b.quad(m,h,g,e,col);else b.quad(e,g,h,m,col)
        fine.tube(q(r*.95,v,a+1.1),q(r*.95,w,c+1.1),.035,f.edge,5)
        for(const h of [.25,.52,.8])fine.tube(q(r*.95,v,a+h),q(r*.95,w,c+h),.016,0x8b8f90,4)
        const p=at(f.u+r*.95,v,0);fine.box(p[0],a+.55,p[2],.05,1.1,.05,f.edge,YAW)
      }
    }
    for(const k of [-1,1]){
      // The piers stand on the grass just behind the rails.
      const v=f.piers[k>0?1:0],p=place(f.u,v),g=roads.land.at(p.x,p.z)
      block(f.u,v,(g-.5+y(v)-.5)/2,1.7,y(v)-g,.55,f.deck,3)
      add({kind:'box',id:'footbridge'+f.u+k,x:p.x,y:g-.3,z:p.z,width:1.7,length:.55,height:y(v)-g,heading:YAW})
      // One flight straight down, solid below.
      const end=f.foot[k>0?1:0],q=place(f.u,end),low=roads.land.at(q.x,q.z)+.1,top=y(f.span),steps=Math.round((top-low)/.17)
      for(let i=0;i<steps;i++){
        const v=mix(k*f.span,end,(i+.5)/steps),h=mix(top,low,(i+.5)/steps),e=place(f.u,v),g=Math.min(roads.land.at(e.x,e.z),h)-.2,t=Math.min(h-g,1.1)
        block(f.u,v,h-t/2,HALF*2-.1,t,Math.abs(end-k*f.span)/steps+.02,0xb3aea3)
      }
      for(const s of [-1,1]){
        fine.tube(at(f.u+s*HALF*.95,k*f.span,top+1.05),at(f.u+s*HALF*.95,end,low+1),.035,f.edge,5)
        for(let i=0;i<=5;i++){const t=i/5,e=at(f.u+s*HALF*.95,mix(k*f.span,end,t),0);fine.box(e[0],mix(top,low,t)+.5,e[2],.05,1,.05,f.edge,YAW)}
      }
      const m=place(f.u,(k*f.span+end)/2)
      add({kind:'box',id:'footsteps'+f.u+k,x:m.x,y:low-.4,z:m.z,width:HALF*2,length:Math.abs(end-k*f.span),height:top-low,heading:YAW})
    }
  }
}
