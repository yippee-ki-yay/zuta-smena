// West end of the deck at Prokop: the garage, four office houses and the low
// rust-red screen along the street.
import {lerp} from './kit.mjs'
import {site,rounded,strip,patch,roof,bars,ledge,plant} from './shl-kit.mjs'
import {platform,offices,fins,track,deck,datum} from './shl-prokop-kit.mjs'

const X=-690,Z=1755,place=site(X,Z),{p,zero}=place,D=datum-zero-.6
const garage=[[-746.5,1778.3],[-727.4,1701.5],[-696.5,1709.2],[-715.7,1786]].map(p)
const blocks=[[[-676.5,1741],[-670.2,1715.7],[-647,1721.5],[-653.2,1746.7]],[[-689.3,1792.5],[-681.9,1762.6],[-658.1,1768.5],[-665.7,1798.4]],[[-652,1801.8],[-644.6,1771.9],[-622.3,1777.4],[-629.8,1807.3]],[[-640.4,1749.9],[-634.1,1724.7],[-610.6,1730.5],[-616.9,1755.7]]].map(b=>b.map(p))

export default function prokopWest(m){
  platform(m,place,'west','asphalt')
  blocks.forEach((b,i)=>offices(m,b,D,{screen:s=>i>0&&i<3&&s.na[1]>.8}))
  // Parking floors behind orange cladding on the long side to the offices.
  const H=20,segs=rounded(garage)
  strip(m,0x55585a,segs,D-1.5,D+H)
  for(const s of segs){
    const orange=s.na[0]>.8,end=s.na[1]>.8
    for(let j=0;j<6;j++){
      const a=D+.8+j*3.25,b=a+(orange?2.95:1.7)
      patch(m,orange?m.shade(0xd4602a,.05):end?0xa14f2c:0x8f9190,s,0,1,a,b,.15)
      if(m.near)ledge(m,0x35383a,[s],a,0,.15,false)
    }
    if(m.near)bars(m,orange?0xb24d20:0x6d7072,[s],D+.8,D+H-.6,.19,orange?3.2:4.6,.12)
  }
  roof(m,0x5d5f5f,garage,D+H,0x8f9190,.8);plant(m,...[-721,1744].map((v,i)=>v-(i?Z:X)).flatMap((v,i)=>i?[D+H,v]:[v]),14,50,m.near?7:3)
  const at=track([[-641,1821.3],[-615,1828.2]].map(p)),foot=deck([-628,1824])-zero
  fins(m,at,at.total,()=>foot+1,t=>foot+lerp(9.5,6.5,t),{pitch:.56})
  const [a,b]=[at(0),at(1)];strip(m,0x2f3638,rounded([[a[0],a[1]],[b[0],b[1]],[b[0]-b[2]*.5,b[1]-b[3]*.5],[a[0]-a[2]*.5,a[1]-a[3]*.5]]),foot-.6,foot+1)
}
