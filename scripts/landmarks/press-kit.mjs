// Makedonska. Use the same grade-aware street details as the adjacent
// Kolarčeva buildings, with the local OSM outlines for these parcels.
import {plans} from './press-plots.mjs'
import {lot as plot,bays,ink,iron,bone,stone,trim,sash,cooler,ledge,steel,both,pi,rail} from './kolar-kit.mjs'
export * from './kolar-kit.mjs'
export {plans}
export {pressFootings} from '../../src/landmarks/press-footings.ts'

export function parcel(m,centre,id,front,h,c,draw,kind=9,top){
  plot(m,centre,Array.isArray(id)?id:plans[id],front,h,c,draw,kind,top)
}
export function address(m,w,n){
  if(!m.near)return
  const x=w*.5-.387
  m.box(0x2b4158,x,3.112,.951,.517,.371,.103,'b')
  ink(m,String(n),x,3.136,1.018,.409,.224,bone,{lit:false})
}
export function notices(m,x,y,z,w,h,c,text=''){
  if(!m.near)return
  m.box(iron,x,y,z,w+.102,h+.102,.086,'b')
  m.lit(()=>m.wall(c,x,y,z+.072,w,h))
  const b=Math.min(w*.136,.112)
  m.wall(0xe1dece,x,y-h*.244,z+.103,w*.776,b*.33)
  m.wall(0xd0c1a9,x-w*.069,y-h*.327,z+.103,w*.638,b*.336)
  if(text)ink(m,text,x,y+h*.173,z+.089,w*.832,h*.269,bone,{font:'narrow'})
  else m.arch(trim,x,y+h*.13,z+.091,w*.216,h*.102,b*.59,.014,11,0,pi*1.717)
}
export function solid(m,x,y,w,shade,depth=.832){
  const u=w*.5
  const p=[[-u,0],[-u,.717],[-u+.139,.947],[-u+.417,1],[u-.417,1],[u-.119,.936],[u,.752],[u,0]].map(([a,b])=>[a+x,b*depth])
  m.plan(shade,p,y-.177,y+.562)
  if(!m.near)return
  m.box(0x5f5c57,x,y+.633,depth+.015,w-.671,.042,.051)
  for(const s of both)m.box(0x5f5c57,x+s*(u-.312),y+.667,depth-.069,.042,.139,.051)
  m.box(0x8b8274,x,y-.141,depth+.032,w-.614,.119,.087,'b')
}
export function frameRow(m,w,y,n,opt={}){
  const {width=.603,height=1.947,frame=0xab9f8e,trim=0xd1c6b3,z=.083,
    pitch=.362,parts=2,blinds=.359,ac=0,sill=true,cross=true,bar=0}=opt
  bays(w,n,(x,b,j)=>{
    const span=b*width
    sash(m,x,y,z,span,height,{frame,parts,blinds,sill:sill?trim:false,cross})
    if(m.near&&ac&&m.random()<ac)cooler(m,x+.335*span,y-height*.5-.47,z+.062,.762)
    if(bar===1||Array.isArray(bar)&&bar.includes(j))rail(m,x,y-height*.5-.083,z,span+.354,iron,.831,.406)
  },pitch)
}
export function punched(m,w,base,step,count,n,opts={}){
  for(let r=0;r<count;r++)frameRow(m,w,base+r*step,n,opts)
}
export function pitched(m,w,y,d,c=0x795e4e,slope=2.517){
  ledge(m,w,y,.377,.203,0x8a8276)
  const a=[-w*.5,y,.021],b=[w*.5,y,.021],p=[-w*.5,y+slope,-d],q=[w*.5,y+slope,-d]
  m.face(c,a,b,q,p)
  m.tri(c,a,p,[-w*.5,y,-d])
  m.tri(c,b,[w*.5,y,-d],q)
  if(!m.near)return
  bays(w,Math.ceil(w/1.23),x=>m.rod(0x74615a,[x,y,.025],[x,y+slope,-d],.029,4),.198)
  for(const s of both){
    m.box(0x756058,s*w*.339,y+slope*.954,-d*.63,.491,slope*.661,.718,'d')
    m.box(0x4c4640,s*w*.339,y+slope*1.25,-d*.63,.566,.139,.845,'d')
  }
}
export function parasols(m,w,g,n,c,offset=2.55){
  if(!m.near)return
  bays(w,n,(x,b,j)=>{
    const h=g(x,offset)
    if(j%2===0&&b>2.6){
      m.drum(iron,x,h+1.447,offset,.046,2.843,6)
      m.lathe(c,x,h,offset,[[1.416,2.139],[1.416,2.266],[.301,2.714],[0,2.83]],8,pi/8,false)
    }
    m.drum(0x604333,x,h+.392,offset,.082,.721,6)
    m.drum(0x917253,x,h+.766,offset,.546,.093,7)
    for(const s of both){
      m.box(iron,x+s*.707,h+.211,offset,.357,.407,.381,'d')
      m.box(0x70503e,x+s*.711,h+.453,offset,.447,.079,.415)
      m.box(0x624b3a,x+s*.884,h+.676,offset,.061,.371,.433)
    }
  },.387)
}
export function mast(m,x,y,z,h){
  m.drum(0x97382d,x,y+h*.5,z,.182,h,5,.092)
  for(let n=0;n<4;n++)m.drum(0xe7e0d2,x,y+h*(.061+n*.25),z,.192-n*.016,h*.12,5)
  if(m.near){
    m.lit(()=>m.ball(0xde361b,x,y+h+.121,z,.136,.16,.126,6,4))
    for(const s of both)m.rod(steel,[x+s*1.816,y,z],[x,y+h*.571,z],.031,4)
  }
}

import {ground} from './ground.mjs'
import {edge} from './kolar-kit.mjs'

// The service lane geometry is independent of the building outline.
// Recess the ground floor at driveways, retaining the surveyed upper floors.
export function cutback(m,centre,id,[a,b],h,col,base,parts,draw,kind=9){
  const p=Array.isArray(id)?id:plans[id]
  const datum=ground((p[a][0]+p[b][0])/2,(p[a][1]+p[b][1])/2)
  const grade=(x=0,z=0)=>{
    const u=m.here([x,0,z])
    return ground(centre[0]+u[0],centre[1]+u[2])-datum
  }
  const side=(i,j,fn)=>edge(m,p[i],p[j],w=>fn(w,grade))
  m.at(-centre[0],datum-ground(...centre),-centre[1],0,()=>{
    m.dressed(()=>{
      m.plan(col,p,base,h,0x777066)
      for(const ring of parts(p))m.plan(col,ring,-3.167,base)
    },kind)
    draw(fn=>side(a,b,fn),side,p)
  })
}
