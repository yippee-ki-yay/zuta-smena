import {savamalaPylon} from './branko-east'
import {westApproach} from './branko-approach'
import type {Roads} from '../geo'
import {SpanModel,streetlight,stick} from './model'
import {approaches,assembly} from './sajmiste'

export function branko(roads:Roads){
  const m=new SpanModel(roads,-1346,-513,-690,-559,[23650408,1360181825,1360181826,705363890],'Brankov most',undefined,[676108741,822320893])
  const p=m.point,b=m.body,f=m.detail
  const blue=0x698b94
  m.slab(0,m.length,12.33,1.63,blue)
  // The haunched steel girders sit on the retained masonry supports of
  // King Alexander Bridge. The river opening is 261 metres.
  for(const d of [43,96,157,204,274,535]){
    const heavy=d===274||d===535
    m.pier(d,heavy?23.9:17.3,heavy?8.75:3.4,heavy?-8.4:-1.61,0xa99d8b,heavy)
    if(heavy){
      for(const k of [-1,1]){
        m.box(b,d,k*6.45,-8.69,10,1.17,7.95,0x665f59)
        for(let i=0;i<9;i++)m.box(f,d,k*11.56,-9.3-i,1,.067,5.08,0x907e6e)
      }
    }
  }
  const depth=(d:number)=>2.24+6.38*Math.max(0,1-Math.min(Math.abs(d-274),Math.abs(d-535))/(d>274&&d<535?132:75))**2
  for(const k of [-1,1]){
    const r=k*11.83
    for(let d=143;d<632;d+=4){
      const e=d+4,a=depth(d),c=depth(e)
      b.quad(p(d,r,-a),p(d,r,-1.31),p(e,r,-1.31),p(e,r,-c),blue,0,undefined,.58)
      b.quad(p(d,r-k*.87,-a),p(d,r+k*.3,-a),p(e,r+k*.3,-c),p(e,r-k*.87,-c),0x36535f)
      b.quad(p(d,r,-a),p(d,0,-a),p(e,0,-c),p(e,r,-c),0x3c5256)
      m.box(f,d,r,-(a+1.31)/2,.22,a-1.31,.142,0x537481)
      m.rail(f,d,e,r+k*.4,-1.12,.107,0x526d75)
      if(d%16===15)m.box(m.lamps,d,r+k*.39,-1.27,.11,.13,1,0xeece9c)
    }
  }
  // The lift on the Savamala side serves cyclists approaching the north walk.
  const d=566,r=-14.78,H=p(d,r,0)[1]-roads.land.at(p(d,r,0)[0],p(d,r,0)[2])+1.4
  if(m.clear(d,r,3.7,4.4)){
    m.box(b,d,r,1.67-H/2,3.65,H+3.34,4.3,0x4f6671)
    for(const k of [-1,1])for(const t of [-1,1])m.box(f,d+t*2.17,r+k*1.82,1.7-H/2,.19,H+3.4,.19,0xa6acab)
    for(let y=3.4;y>-H;y-=1.26)m.box(f,d,r,y,3.82,.086,4.45,0xadb3af)
    m.box(b,d,r,3.64,4.2,.42,4.73,0x7f8d8d)
  }
  // Spacing and first post from the street views of September 2025.
  for(let d=28;d<m.length;d+=36.2)streetlight(m,d,-.41,[-1,1],'y')
  savamalaPylon(m)
  westApproach(m)
  return m
}

export function gazela(roads:Roads){
  const m=new SpanModel(roads,-1824.7,582.2,-1307.9,958.7,[23789021],'Most Gazela',undefined,[23789072,704657434])
  const p=m.point,b=m.body,f=m.detail
  const red=0xc05432,rust=0x853621,center=402
  m.slab(0,m.length,13.92,1.74,red)
  for(const u of [21,78,137,194,center+177,center+207])m.pier(u,15.32,3.46,-1.7,0xb5b2aa)
  for(const t of [-1,1]){
    const foot=center+166*t,knee=center+125*t
    // The two pairs of slender tilted legs give Gazela its characteristic
    // low silhouette. Longitudinal webs deepen above their bearings.
    m.pier(foot,22,7.1,-16.9,0xaaa59a,true)
    for(const k of [-1,1]){
      const r=9.1*k
      m.box(b,foot,r,-16.56,5.9,1.7,5.6,0x766a5c)
      const a=p(foot,r,-16.29),c=p(knee,r,-4.75)
      stick(b,a,c,4.29,3.77,red)
      for(const side of [-1,1]){
        stick(f,p(foot,r+2.12*side,-17.9),p(knee,r+2.12*side,-6.36),.31,.36,rust)
        stick(f,p(foot,r+2.12*side,-14.68),p(knee,r+2.12*side,-3.14),.31,.36,rust)
      }
    }
    m.box(b,knee,0,-4.01,24.53,3.27,4.85,red)
  }
  const depth=(d:number)=>2.43+3.57*Math.max(0,1-Math.abs(Math.abs(d-center)-125)/109)**1.83
  for(let d=170;d<623;d+=4){
    const e=d+4,a=depth(d),c=depth(e)
    for(const k of [-1,1]){
      const r=11.24*k
      b.quad(p(d,r,-a),p(d,r,-1.52),p(e,r,-1.52),p(e,r,-c),red,0,undefined,.59)
      b.quad(p(d,r,-a),p(d,r-4.24*k,-a),p(e,r-4.24*k,-c),p(e,r,-c),rust)
      m.box(f,d,r,-(a+1.52)/2,.27,a-1.52,.13,red)
      m.rail(f,d,e,k*12.98,-1.63,.19,0xda683d)
    }
    if(d%12===2)m.box(f,d,0,-2.38,21.22,1.12,.34,rust)
  }
  for(let d=11;d<m.length;d+=37.9)streetlight(m,d,.01,[-1,1],'double')
  return m
}
/** OSM records both carriageways as under construction. Leave a water gap. */
export function savski(roads:Roads){
  const m=new SpanModel(roads,-1154.6,-130.8,-752.4,-81.1,[],'Novi savski most · gradilište',()=>87.4)
  const b=m.body,f=m.detail
  for(const d of [10,65,115,292,345,396]){
    m.pier(d,23.5,6.18,-4.13,0xb8b3a9,true)
    m.box(b,d,0,-5.95,29,1.58,6.8,0xb6b1aa,3)
    for(const t of [-1,1])for(const off of [4.8,12.2])m.box(f,d,off*t,-5.21,2.83,.51,2.61,0x4d4944)
  }
  approaches(m)
  assembly(m)
  return m
}
