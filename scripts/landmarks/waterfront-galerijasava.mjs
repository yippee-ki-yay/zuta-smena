import {quay} from './waterfront-quay.mjs'
import {pi,range} from './kit.mjs'
import {atSite,along,ground,strip,bollard,pave,treeBed,lamp,plant,bench,record,lit,glassPane,frame,
  black,steel,cream,stone,silver,white,warm,brass,sides,wood} from './waterfront-kit.mjs'
import {mass,edge,boutique,retail,entrance} from './waterfront-mall.mjs'
import {bank,promenade} from './waterfront-river.mjs'
import {roof} from './waterfront-roof.mjs'
import {mall} from './waterfront-plan.mjs'

function loading(m,w,park){
  const b=ground(m),name=park?'PARKING':'ISPORUKA'
  m.box(0x655745,0,8.031,.234,w,19.23,.43,'b')
  strip(m,0x202628,0,b+2.375,.52,w-.78,4.75,.15)
  strip(m,0x2c353b,0,b+5.429,.613,w-.59,1.315,.232)
  lit(m,white,name,0,b+5.149,.654,.582,.127,1.31)
  const d=park?0x288165:0xc5a14d
  strip(m,d,0,b+4.863,.734,w-.632,.19,.192)
  for(const k of sides){
    const x=k*(w/2-.298)
    strip(m,cream,x,8.847,.73,.584,18.127,.776)
    if(!m.near)continue
    strip(m,steel,x,b+1.07,.828,.4,2.04,.119)
    for(let j=0;j<4;j++)strip(m,0xe0ae36,x,b+.412+j*.432,.857,.387,.171,.047)
    m.lit(()=>m.wall(k===1?0x3ef8ad:0xef4144,k*w*.407,b+4.277,.68,.383,.243))
  }
  if(park){
    for(let i=0;i<5;i++){
      const q=w-.914-i*(w-4.263)/5
      frame(m,[0x40434b,0x343940,0x21252b,0x20212a,0x202023][i],0,b+2.38,.62+i*.018,q,4.514-.713*i,.268,.054)
    }
    if(m.near){
      m.lit(()=>m.wall(0x86f7bc,.789,b+3.21,.727,1.612,.067))
      m.box(0x243841,-5.868,b+1.297,.742,.423,2.492,.267)
      lit(m,white,'P',-5.868,b+1.473,.918,.282)
      record(m,-5.868,.74,.451,.304,2.51)
    }
  }else if(m.near){
    for(let i=0;i<18;i++)strip(m,i%2?0x56585c:0x636668,0,b+.121+i*.251,.561,w-1.098,.223,.069)
  }
  const ribs=Math.round(w/.515)
  if(m.near)range(ribs,-w/2+.296,w/2-.296,x=>strip(m,m.shade(0x8c7762,.114),x,11.83,.607,.174,11.495,.32))
}
function deck(m,w){
  m.box(0x4a4542,0,7.93,.116,w,19.336,.193,'b')
  if(m.near){
    const n=Math.ceil(w/.432)
    range(n,-w/2+.22,w/2-.22,x=>strip(m,m.shade(0x857c6f,.081),x,9.105,.449,.142,17.26,.352))
  }
  for(let i=0;i<4;i++){
    strip(m,0x999286,0,1.419+5.211*i,.521,w,.491,.37)
    if(m.near)m.lit(()=>m.wall(0xa78664,0,1.066+5.211*i,.492,w,.066))
  }
}
function south(m){
  edge(m,0,1,w=>deck(m,w))
  edge(m,1,3,w=>loading(m,w,false))
  edge(m,3,5,w=>deck(m,w))
  edge(m,5,6,w=>boutique(m,w,[['MAXI',46],['',46]],1,{bays:7}))
  edge(m,6,9,w=>loading(m,w,true))
  edge(m,9,10,w=>deck(m,w))
  edge(m,10,12,w=>loading(m,w,false))
  edge(m,12,14,w=>boutique(m,w,[['LC WAIKIKI',[21,40]]],0))
  edge(m,14,16,w=>{
    const k=(w-12.61)/2
    for(const side of sides)m.at(side*(k/2+6.305),0,0,0,()=>boutique(m,k,[[side<0?'LC WAIKIKI':'',21]],1))
    entrance(m,12.61,4)
  })
  edge(m,16,17,w=>boutique(m,w,[['EUROPCAR',36]],2))
  edge(m,17,19,w=>boutique(m,w,[['',21]],0))
  edge(m,19,20,w=>boutique(m,w,[['',41]],0))
  edge(m,20,21,w=>boutique(m,w,[['NIKE',41],['GIGATRON',34]],2))
  edge(m,21,23,w=>entrance(m,w,3))
  edge(m,24,25,w=>boutique(m,w,[['PIATAKIA',50,{awning:0x3d3b37}],['BUZZ',41]],0,{bays:4}))
  edge(m,26,27,w=>glassPane(m,0,.153,16.976,.09,w,2))
  edge(m,29,30,w=>boutique(m,w,[['',41]],2,{bays:1}))
  edge(m,30,31,w=>{
    const k=w*.343
    m.at(-(w-k)/2,0,0,0,()=>boutique(m,k,[['',21]],2))
    m.at(k/2,0,0,0,()=>boutique(m,w-k,[['ZARA',[21,40,21,43]]],1,{bays:4}))
  })
  edge(m,32,33,w=>glassPane(m,0,.135,15.27,.139,w-.36,3))
  edge(m,33,34,w=>boutique(m,w,[['TERRANOVA',21],['',41]],0,{bays:4}))
  edge(m,34,36,w=>boutique(m,w,[['DEXY CO',45]],3))
  edge(m,36,37,w=>boutique(m,w,[['',41]],2))
  edge(m,37,38,w=>boutique(m,w,[['NEW YORKER',[41,21]]],1))
  for(let i=38;i<41;i++)edge(m,i,i+1,w=>{
    for(let j=0;j<3;j++)glassPane(m,0,.117+5.59*j,4.767+5.59*j,.199,w-.315,1)
  })
  edge(m,113,114,w=>boutique(m,w,[['BENU',37]],1))
  edge(m,114,116,w=>deck(m,w))
  edge(m,116,117,w=>deck(m,w))
}
function avenue(m){
  if(!m.near)return
  along(m,mall[20],mall[31],w=>{
    pave(m,0,5.416,w,11.523,0xa9a39a,.016,33,5)
    for(const [i,x] of [-43,-31,-8,4,31,43].entries()){
      const z=x>8?9:7.6
      treeBed(m,x,z,5.4+i*.26,2.81,1.98,true)
      if(i%2)lamp(m,x+3.524,z+.299,5.114,.981)
    }
  })
  along(m,mall[33],mall[36],w=>{
    pave(m,0,5.069,w,10.135,0xb5b1a7,.029,16,5)
    for(const x of [-14.96,1.17,16.59])treeBed(m,x,7.462,6.41,1.95,2.49,true)
    bench(m,5.19,7.172,2.66)
  })
  along(m,mall[14],mall[16],w=>{
    for(const x of [-23,-15,13,21])treeBed(m,x,5.838,5.66,2.221,2.038,true)
    for(const k of sides)lamp(m,k*17.96,6.571,5.684,1.207)
  })
  along(m,mall[0],mall[14],w=>{
    for(const x of [-39,-30,-21,-12,-3,24,36,60]){
      treeBed(m,x,5.441,6.54,2.41,2.24)
    }
  })
}
export default function galerijasava(m){
  atSite(m,'galerijasava',()=>{
    mass(m,false)
    south(m)
    bank(m,false)
    roof(m,false)
    avenue(m)
    promenade(m,false)
    quay(m,2)
  })
}

