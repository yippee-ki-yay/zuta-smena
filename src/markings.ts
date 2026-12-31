import {asphaltAt} from './ground-grid'
import {Builder,UP,type P} from './mesh'
import {mix,onSeg,type Roads,type Segment,type Road} from './geo'
import transit from './busways.json'

// Derived from directional lanes:psv / bus:lanes tags in the same
// Serbia OpenStreetMap extract as the road network. See bus-lanes.py.
export const transitLanes:Record<number,number>=transit
export const yellow=0xffcd43
const white=0xfbf8ea
type Pair=[number,number]
export const alphabet:Record<string,Pair[][]>={
  B:[[[0,0],[0,1],[.69,1],[1,.93],[1,.62],[.72,.51],[0,.51]],[[.72,.51],[1,.412],[1,.08],[.66,0],[0,0]]],
  U:[[[0,1],[0,.084],[.243,0],[.749,0],[1,.081],[1,1]]],
  S:[[[1,.82],[1,.923],[.737,1],[.223,1],[0,.902],[0,.653],[.235,.561],[.81,.442],[1,.337],[1,.078],[.74,0],[.257,0],[0,.082],[0,.22]]],
  T:[[[0,1],[1,1]],[[.5,1],[.5,0]]],
  A:[[[0,0],[.44,1],[.56,1],[1,0]],[[.156,.34],[.855,.34]]],
  X:[[[0,0],[1,1]],[[1,0],[0,1]]],
  I:[[[.5,0],[.5,1]]],
}
const at=(road:Road,dist:number)=>road.segments.find(s=>s.along+s.length>dist)||road.segments[road.segments.length-1]
/** Whether a lane is wide enough for the words, and runs straight below them. */
export function legible(edge:(line:number,along:number)=>number,lane:number,d:number){
  const a=edge(lane,d-3.4),b=edge(lane+1,d-3.4),c=edge(lane,d+3.4),e=edge(lane+1,d+3.4)
  return Math.min(b-a,e-c)>2.6&&Math.max(Math.abs(c-a),Math.abs(e-b))<.4
}
/** Where along a way BUS TAXI is painted. */
export function lettered(r:Road,edge:(line:number,along:number)=>number){
  const mask=transitLanes[r.id],out:number[]=[]
  if(!mask||r.tunnel||r.length<20)return out
  // Six-metre paired stencils follow the direction of the lane at the
  // paint centre, even across a short run of closely spaced curve nodes.
  for(let first=r.length*.5%42;first<=r.length-7;first+=42){
    // Where the lane is still opening, move on to where it has its full width.
    let d=first
    while(d<first+24&&!Array.from({length:r.lanes},(_,i)=>!(mask&(1<<i))||legible(edge,i,d)).every(Boolean))d+=3
    if(d>=first+24||d<7||d>r.length-7||at(r,d).elevated)continue
    if(r.segments.some(a=>Math.abs(a.along-d)<7.1&&(a.a.signal||a.a.links.length>2)))continue
    if(r.turns&&r.length-d<15)continue
    out.push(d)
  }
  return out
}
export function transitLettering(b:Builder,s:Segment,roads:Roads,centre:(lane:number,along:number)=>number,edge:(line:number,along:number)=>number){
  const r=s.road,mask=transitLanes[r.id]
  if(!mask||s.elevated)return
  const gap=r.width/r.lanes
  for(const d of lettered(r,edge)){
    if(s!==at(r,d))continue
    for(let i=0;i<r.lanes;i++){
      if(!(mask&(1<<i)))continue
      const sign=i<r.lanes-r.forward?-1:1
      const middle=onSeg(s,(d-s.along)/s.length,centre(i,d))
      const point=(x:number,y:number):P=>{
        const a=middle.x+sign*(y*s.dx-x*s.dz),c=middle.z+sign*(y*s.dz+x*s.dx)
        return [a,asphaltAt(roads.land,a,c)+.037,c]
      }
      const word=(text:string,y:number,h:number,w:number,thickness:number)=>{
        let x=-(.5*text.length-.112)*w
        for(const letter of text){
          for(const stroke of alphabet[letter]){
            for(let j=1;j<stroke.length;j++){
              const [u,v]=stroke[j-1],[q,n]=stroke[j]
              const dx=(q-u)*w*.773,dy=(n-v)*h,angle=Math.atan2(dy,dx)
              const nx=thickness*.5*Math.sin(angle),ny=thickness*.5*Math.cos(angle)
              const x0=x+u*w*.773-ny*.73,y0=y+v*h-nx*.73
              const x1=x+q*w*.773+ny*.73,y1=y+n*h+nx*.73
              b.quad(point(x0-nx,y0+ny),point(x0+nx,y0-ny),point(x1+nx,y1-ny),point(x1-nx,y1+ny),yellow,5,undefined,1,UP)
            }
          }
          x+=w
        }
      }
      word('BUS',-.44,3.19,Math.min(.757,gap*.236),.128)
      word('TAXI',-2.87,1.42,Math.min(.507,gap*.151),.093)
    }
  }
}

// These islands are paint on the carriageway, not raised kerbs. Use
// separate paths for the flared mouths, where the OSM way alone doesn't
// describe the diverging lines or tram lane. Coordinates are local metres.
export function slavijaPaint(b:Builder,roads:Roads){
  const p=(x:number,z:number):P=>[x,asphaltAt(roads.land,x,z)+.041,z]
  function stripe(path:Pair[],w:number,color=white,dash=0,ratio=.52){
    let along=0
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[a,c]=path[i]
      const len=Math.hypot(a-x,c-z)
      if(len<.001)continue
      const dx=(a-x)/len,dz=(c-z)/len,r=w/2
      const at=(t:number,side:number)=>p(x+dx*t-dz*side,z+dz*t+dx*side)
      for(let d=0;d<len-1e-5;){
        const phase=dash?(d+along+.00001)%dash:0
        const draw=!dash||phase<dash*ratio
        const step=dash?dash*(draw?ratio:1)-phase:len
        const end=Math.min(len,d+2.4,d+Math.max(.00001,step))
        const a0=Math.max(0,d-.05),a1=Math.min(len+.033,end+.034)
        if(draw)b.quad(at(a0,-r),at(a1,-r),at(a1,r),at(a0,r),color,5,undefined,1,UP)
        d=end
      }
      along+=len
    }
  }
  const cx=498.74,cz=835.63
  function arc(r:number,a:number,c:number):Pair[]{
    const n=Math.ceil(Math.abs(c-a)/2)
    return Array.from({length:n+1},(_,i)=>{
      const angle=mix(a,c,i/n)*Math.PI/180
      return [cx+r*Math.sin(angle),cz-r*Math.cos(angle)]
    })
  }
  // Five lane ring and short broken lines parallel to the tram rails.
  for(let i=1;i<=4;i++){
    const r=22.43+3.213*i
    stripe(arc(r,0,360),i===4?.145:.121,i===4?yellow:white,2*Math.PI*r/(i===4?46:41),i===4?.46:.452)
  }
  for(const [a,c] of [[0,11],[21,43],[61,82],[99,114],[134,165],[196,228],[261,277],[303,339]]){
    stripe(arc(38.12,a,c),.136,yellow,4.39,.44)
  }
  // Curved tips of the splitter islands, paired with short taper edges
  // at Nemanjina, Deligradska, Bulevar oslobođenja and Makenzijeva.
  const islands:Pair[][]=[
    [[465.77,812.95],[468.13,811.28],[471.09,808.29],[474.35,805.32],[478.45,802.45],[477.42,804.82],[474.51,806.79],[470.44,809.97],[468.44,812.37],[465.77,812.95]],
    [[459.35,832.25],[460.96,838.84],[461.42,843.1],[455.09,841.6],[451.23,840.29],[449.92,839.06],[456.22,840.31],[459.32,840.8],[459.35,832.25]],
    [[469.18,858.63],[471.97,861.94],[476.3,865.63],[481.11,868.27],[486.93,871.11],[482.81,870.13],[477.41,867.9],[472.69,865.12],[469.18,858.63]],
    [[499.68,876.73],[501.09,874.25],[504.47,873.83],[501.53,879.87],[498.3,888.34],[499.47,880.62],[499.68,876.73]],
    [[513.58,870.34],[518.72,867.76],[522.98,864.91],[526.17,861.75],[527.05,864.12],[522.1,867.09],[517.84,869.11],[513.58,870.34]],
    [[536.52,829.74],[542.44,832.3],[546.36,834.27],[542.09,835.48],[536.97,836.17],[537.3,833.42],[536.52,829.74]],
    [[534.53,818.19],[532.23,814.09],[528.68,809.99],[525.27,806.95],[528.74,808.29],[532.68,811.49],[534.53,818.19]],
    [[508.7,797.16],[510.72,798.21],[512.88,799.39],[511.97,791.88],[510.23,794.31],[508.7,797.16]],
  ]
  for(const pts of islands)stripe(pts,.435)
  stripe([[519.21,795.4],[519.36,801.02],[520.23,803.83],[521.19,806.27]],.34)
  stripe([[515.78,791.47],[516.38,795.5],[517.27,800.23]],.279)
  stripe([[489.01,798.31],[494.2,793.8],[497.95,787.12],[499.1,780.73]],.193,yellow,4,.55)
  stripe([[510.6,875.3],[507.1,884.9],[504.5,892.74],[503.09,901.4]],.148,yellow,4,.53)
  stripe([[447.62,832],[452.19,833],[458.91,833],[463.7,832.52]],.15,yellow,4,.52)
}
