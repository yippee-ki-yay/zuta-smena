// Solid bastions, stone-lined fosses and isolated ruined sections. OSM
// often traces the same retaining face both as a way and an area boundary.
import {ShapeUtils,Vector2} from 'three'
import {sin,cos,pi,rad,lerp,tint} from './kit.mjs'
import {ring,lines,wallRings} from './fort-data.mjs'
import {ground,C,world,sides,span,centred,clamp,at,len,edge} from './fort-common.mjs'

export const sectors={
  a:[-1060,-1880],b:[-789,-1880],c:[-600,-1880],
  d:[-1046,-1560],e:[-789,-1560],f:[-600,-1560],
  g:[-998,-1300],h:[-789,-1300],i:[-600,-1300],
}
const zones={
  a:[49969750],b:[709316511,709316512,968406478,1158276771],c:[967856613,967856614,1153847289],
  d:[51070077],e:[51070078,51070079,589643043,589643045,967666685],f:[967545134,967611514],
  g:[],h:[967666683,1289329956],i:[967400260],
}
const tier=new Map([
  [967545134,5.47],[967611514,7.1],[967666683,7.1],[967400260,4.96],
  [968406478,5.13],[967856613,4.61],[967856614,5.12],[49969750,3.26],[1289329956,5.07],
  [51070077,1.5],[51070078,1.5],[51070079,1.5],[589643043,.51],[589643045,.54],
  [709316511,1.34],[709316512,1.25],[1158276771,1.25],[1153847289,1.32],
  [967666685,6.09],
])
const zone=(x,z)=>'abcdefghi'[(x< -926?0:x< -670?1:2)+(z< -1719?0:z< -1400?3:6)]
const material=(x,z)=>z< -1800?C.ashlar:z< -1560?0xbfae97:x< -859?0xbda58c:0xc3aa92
const top=(id,[x,z])=>{
  const g=ground(x,z)
  if(id===967666683||id===967611514)return 123.14+Math.min(0,(g-115.91)*.52)
  if(id===967666685)return 115.91
  if(id===589643043||id===589643045)return 116.37
  return g+tier.get(id)
}
function bastion(m,id){
  const small=tier.get(id)<2
  const xy=ring[id].map(([x,z])=>new Vector2(x,z))
  if(ShapeUtils.isClockWise(xy))xy.reverse()
  const p=xy.map(({x,y})=>[x,y])
  const upper=p.map(q=>top(id,q)),above=i=>[p[i][0],upper[i],p[i][1]]
  const color=material(...p[0]),turf=small?0xc4b497:id===49969750?0x78844d:0x869452
  for(const [i,j,k] of ShapeUtils.triangulateShape(xy,[]))m.tri(turf,above(i),above(k),above(j))
  span(p,(a,b,i)=>{
    const j=(i+1)%p.length,L=len(a,b)
    if(L<.014)return
    const ge=ground(...a)-1.58,gf=ground(...b)-1.58
    const ta=upper[i],tb=upper[j]
    const band=(c,h,g,h2,g2,style=2)=>m.dressed(()=>{
      m.face(c,[b[0],g,b[1]],[a[0],h,a[1]],[a[0],h2,a[1]],[b[0],g2,b[1]])
    },style)
    if(!m.near||small){band(color,ge,gf,ta,tb);return}
    const brick=tier.get(id)>3.45?1.05:.42
    band(color,ge,gf,ta-brick,tb-brick)
    band(0xbe785b,ta-brick,tb-brick,ta-.17,tb-.17,9)
    band(0xd9c7b0,ta-.17,tb-.17,ta,tb)
    if(L<2)return
    edge(m,b,a,w=>{
      const n=Math.max(1,Math.round(w/7.7))
      centred(n,w,(x)=>{
        const h=lerp(tb,ta,x/w+.5)
        // Vent openings under the coping and small aged patches of reused brick.
        m.wall(C.shade,x,h-brick-.69,.017,.184,.32)
        if(tier.get(id)>3.7){
          m.wall(C.dark,x,h-brick-.899,.022,.392,.137)
          m.wall(C.ashlar,x,h-brick-.451,.029,.405,.151)
          m.wall(0xa79883,x+.354,h-brick-1.83,.021,.669,.282)
        }
      })
    })
  },true)
}
const dis=(x,z,a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1]
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
  return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2
}
const occupied=[]
for(const id of wallRings)span(ring[id],(a,b)=>occupied.push([a,b]),true)
const clearances=[
 [-737.05,-1460.39,12.4],[-715.2,-1416,9.6],[-623.4,-1379.1,4.6],[-709.9,-1314,4.5],
 [-867.7,-1563.5,3.9],[-642.4,-1671.3,5.5],[-680.1,-1683.4,10.8],[-719.9,-1665.4,5.5],
 [-853.9,-1786.6,7.3],[-659,-1881,3.7],[-944.63,-1282.36,2.5],[-1018,-1349,6.1],[-958.3,-1926.9,7.3],
]
const streets=[
 [[-460.6,-1649.9],[-535.3,-1644.7],[-568.5,-1643.1],[-588.7,-1640],[-601.2,-1637.5],[-609.2,-1634.7],[-622.2,-1633.7],[-628,-1642.9],[-632.2,-1662.3],[-634.5,-1668.1],[-636.5,-1669.6]],
 [[-1000.2,-1855],[-1008,-1862.8],[-1017.7,-1873.7],[-1024,-1882.5]],
 [[-586.6,-1379.2],[-553.6,-1356.9],[-539.8,-1339.7],[-507.8,-1298.4]],
]
const lane=[]
for(const path of streets)span(path,(a,b)=>lane.push([a,b]))
const redundant=new Set([51196509,709316271,709316272,709316256,709316465,147219290,147219050,709316116,89650384,
  935117510,50989820,94728916,1289263033,1289187464,1289329957,1289329958,538169823])
const lowWalls=new Set([40456486,46705264,49261709,50056697,709316115,838740191,838740203,674546880,
  967103970,709316513,1288769146,709316466,824583152,838740225,538169820,709316477])
function wall(m,a,b,id){
  const [x,z]=at(a,b,.5),L=len(a,b)
  if(L<.074)return
  const ruin=lowWalls.has(id),cliff=id===89650936&&z< -1550
  const tall=!ruin&&z< -1405&&z> -1750
  const high=ruin?(id===824583152?2.29:1.09):tall?5.37:z< -1800?4.37:3.64
  const w=ruin?.91:tall?2.49:1.94
  const ga=ground(...a),gb=ground(...b)
  const topAt=(g,z)=>cliff?115.84:g+high
  const ta=topAt(ga,a[1]),tb=topAt(gb,b[1]),ca=material(x,z)
  const color=ruin?0xbcab98:ca
  const brick=ruin?.104:high*.186
  edge(m,a,b,d=>{
    const lo=-d*.5-.064,hi=d*.5+.064,v=w/2,t=v+(ruin?.12:.6)
    if(!m.near){
      const A=[lo,ta,v],B=[hi,tb,v],C=[lo,ta,-v],D=[hi,tb,-v]
      m.dressed(()=>{
        m.face(color,[lo,ga-1,t],[hi,gb-1,t],B,A);m.face(color,[hi,gb-1,-t],[lo,ga-1,-t],C,D)
        m.face(ruin?color:0xb38e75,A,B,D,C)
      })
      return
    }
    for(const sign of sides){
      const face=(c,y,Y,u,T,U,style=2)=>{
        const q=[[lo,y,u*sign],[hi,Y,u*sign],[hi,U,T*sign],[lo,y+(U-Y),T*sign]]
        if(sign<0)q.reverse()
        m.dressed(()=>m.face(c,...q),style)
      }
      const q=[[lo,ga-1,t*sign],[hi,gb-1,t*sign],[hi,tb-brick,v*sign],[lo,ta-brick,v*sign]]
      if(sign<0)q.reverse()
      m.dressed(()=>m.face(color,...q))
      face(ruin?C.ashlar:C.brick,ta-brick,tb-brick,v,v,tb,ruin?2:9)
    }
    m.face(ruin?C.ashlar:0xc1af8e,[lo,ta,v],[hi,tb,v],[hi,tb,-v],[lo,ta,-v])
    for(const [u,y,Y,s] of [[lo,ga-1,ta,-1],[hi,gb-1,tb,1]]){
      m.dressed(()=>m.face(color,[u,y,s*t],[u,y,-s*t],[u,Y,-s*v],[u,Y,s*v]))
    }
    if(!ruin&&L>3){
      centred(Math.round(d/6.8),d,(u)=>{
        const h=lerp(ta,tb,u/d+.5)
        for(const sign of sides){
          m.box(0x685448,u,h-.59,v*sign,.171,.414,.081,'d')
          m.box(C.ashlar,u,h-.89,v*sign,.35,.119,.19,'d')
        }
      })
    }
  })
}
export default function build(m,key){
  const [X,Z]=sectors[key]
  world(m,X,Z,()=>{
    for(const id of zones[key])bastion(m,id)
    for(const [id0,p] of Object.entries(lines)){
      const id=Number(id0)
      if(redundant.has(id))continue
      span(p,(a,b,index)=>{
        if(id===89650936&&index>=17&&index<=38)return
        const parts=Math.ceil(len(a,b)/12)
        for(let j=0;j<parts;j++){
          const l=at(a,b,j/parts),r=at(a,b,(j+1)/parts)
          const [x,z]=at(l,r,.5)
          if(zone(x,z)!==key)continue
          if(clearances.some(([u,v,w])=>(x-u)**2+(z-v)**2<w*w))continue
          if(occupied.some(([u,v])=>dis(x,z,u,v)<1.74))continue
          if(lane.some(([u,v])=>dis(x,z,u,v)<17.64))continue
          wall(m,l,r,id)
        }
      })
    }
  })
}

