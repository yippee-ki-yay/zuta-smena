import {quay} from './waterfront-quay.mjs'
import {pi,range} from './kit.mjs'
import {mall} from './waterfront-plan.mjs'
import {atSite,along,ground,strip,bollard,pave,treeBed,lamp,plant,bench,record,lit,glassPane,sides,
  black,steel,cream,stone,silver,white} from './waterfront-kit.mjs'
import {mass,edge,boutique,entrance} from './waterfront-mall.mjs'
import {bank,promenade} from './waterfront-river.mjs'
import {roof} from './waterfront-roof.mjs'

function mainPlaza(m,w){
  entrance(m,w,1,true)
  if(!m.near)return
  for(const k of sides){
    treeBed(m,k*9.33,9.644,6.3,2.44,2.54,true)
    lamp(m,k*8.26,11.636,5.637,.927)
    bench(m,k*10.739,11.62,2.971)
  }
  // Elliptical planted island opposite the high glazed gallery.
  const y=ground(m,0,14.21)
  m.at(0,y,14.21,0,()=>{
    const ring=(a,b)=>Array.from({length:25},(_,j)=>[a*Math.sin(2*pi*j/25),b*Math.cos(2*pi*j/25)])
    m.plan(0xaaa490,ring(11.81,2.774),-.31,.292)
    m.plan(0x675038,ring(11.407,2.465),.291,.371)
    record(m,0,0,18.67,4.903,.43)
    range(9,-9.87,9.87,x=>m.ball(m.shade(0x5a723a,.146),x,.522,0,1.298,.433,1.273,7,3))
    range(7,-8.91,8.91,x=>{
      m.drum(steel,x,4.01,.2,.058,7.782,6)
      const col=x<0?0xc23d37:x>0?0x4582ad:0xd9963e
      m.box(col,x+.534,6.01,.2,.988,3.635,.046)
      m.lit(()=>m.wall(white,x+.54,6.31,.235,.567,.741))
    })
  })
}
function streetside(m){
  edge(m,42,43,w=>boutique(m,w,[['CRAZY PIZZA',51]],1))
  edge(m,43,44,w=>boutique(m,w,[['',41]],2))
  edge(m,44,45,w=>{
    const q=14.496,r=(w-q)/2
    m.at(-(w-r)/2,0,0,0,()=>boutique(m,r,[['FASHION',[21,41]]],2))
    m.at(0,0,-.066,0,()=>entrance(m,q,2))
    m.at((w-r)/2,0,0,0,()=>boutique(m,r,[['',40]],0,{bays:3}))
  })
  edge(m,45,46,w=>boutique(m,w,[['FRANCHI',21]],3))
  edge(m,46,47,w=>boutique(m,w,[['BOSS',[21,40]]],0))
  edge(m,47,48,w=>boutique(m,w,[['UGG',40],['BW',38]],3,{bays:4}))
  edge(m,48,50,w=>boutique(m,w,[['CHANGAN',0],['ШТАБ',42]],2))
  edge(m,51,53,w=>boutique(m,w,[['KAVE HOME',42]],0))
  edge(m,54,55,w=>boutique(m,w,[['BMW',0]],2))
  edge(m,56,57,w=>boutique(m,w,[['',0]],2))
  edge(m,58,60,w=>mainPlaza(m,w))
  edge(m,60,61,w=>boutique(m,w,[['MASERATI',0]],2))
  edge(m,62,63,w=>boutique(m,w,[['XYZ',43,{awning:0x373736}]],0,{bays:4}))
  // A rounded return of veined limestone with very tall club windows.
  for(let i=63;i<68;i++)edge(m,i,i+1,w=>{
    for(const [b,t] of [[-.41,5.671],[6.415,10.909],[12.34,16.518]]){
      glassPane(m,0,b,t,.174,w-.385,1,0x495966)
    }
    strip(m,cream,0,17.87,.328,w+.055,.362,.492)
  })
  edge(m,68,71,w=>boutique(m,w,[['MANGO',21,{awning:0x383638}]],0))
  edge(m,71,72,w=>boutique(m,w,[['XYZ',41,{awning:0x3e3939}],['',21,{awning:0x353334}]],0,{bays:6}))
  // Entrance five faces the river and the promenade.
  edge(m,89,93,w=>entrance(m,w,5))
}
function landscape(m){
  if(!m.near)return
  along(m,mall[42],mall[63],w=>{
    // Recessed shop apron follows the fall of the pavement along the
    // development parcel on the east side. Leave room for both entrances.
    pave(m,0,7.88,w,14.922,0xb4afa4,.034,67,6)
    const trees=[-90,-74,-39,-22,-6,11,28,44,60,97]
    for(const [i,x] of trees.entries()){
      treeBed(m,x,12.421,5.546+(i%3)*1.113,4.765,2.781,true)
      if(i%2)lamp(m,x+3.963,13.518,6.137,1.196)
      if(i%3===0)bench(m,x+4.33,12.495,2.246)
    }
  })
  along(m,mall[68],mall[72],w=>{
    pave(m,0,5.67,w,11.083,0xb7ada1,.024,16,5)
    for(const x of [-18,-11,7,16])treeBed(m,x,7.8,5.73,2.67,2.2,true)
  })
}
export default function galerija(m){
  atSite(m,'galerija',()=>{
    mass(m,true)
    streetside(m)
    roof(m,true)
    bank(m,true)
    promenade(m,true)
    quay(m,1)
    landscape(m)
  })
}

