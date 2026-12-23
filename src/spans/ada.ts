import {mix,type Roads} from '../geo'
import {type P} from '../mesh'
import {SpanModel,streetlight,tracks} from './model'
import {wall} from './sections'

export function ada(roads:Roads){
  const m=new SpanModel(roads,-2774.2,962,-2635.2,1875,[593948550],'Most na Adi',undefined,[593948551,724298010])
  const p=m.point,b=m.body,f=m.detail,D=714,concrete=0xdddcd4
  // The tip of Ada Ciganlija carries the 200 m mast. The 376 m steel span
  // points north, with the shorter 200 m concrete counterspan to the south.
  m.slab(0,m.length,18.18,3.92,0x999d9f)
  tracks(m,1,m.length-1,[-2.12,2.12],5.61,true)
  for(const d of [7,83,166,263,D-376,D+200]){
    m.pier(d,18.8,5.65,-3.82,0xbebdb5,true)
    m.box(b,d,0,-3.48,31,1.91,5.8,0xadb0ac,3)
  }
  m.pier(D,18.8,11.25,-2.36,0xb7b9b8,true)
  for(const k of [-1,1]){
    // The base splits into two curved cheeks to admit the central tram line.
    // At the cable head their elliptical halves close into a circular mast.
    const ring=(y:number,t:number):P=>{
      const v=Math.max(0,y/62)
      const gap=Math.pow(1-v,1.72)*4.22
      const radial=(2.00+v*1.39)*Math.cos(t)
      return p(D+(5.29-v*1.9)*Math.sin(t),k*(gap+radial),y)
    }
    for(let i=0;i<12;i++){
      const lo=-4+i*5.5,hi=lo+5.5
      for(let j=0;j<16;j++){
        const a=(j/16-.5)*Math.PI,c=((j+1)/16-.5)*Math.PI
        b.quad(ring(lo,a),ring(hi,a),ring(hi,c),ring(lo,c),concrete,3,[j*.35,i,j*.35+.35,i+1],.94)
      }
      b.quad(ring(lo,-Math.PI/2),ring(hi,-Math.PI/2),ring(hi,Math.PI/2),ring(lo,Math.PI/2),0xa7a8a8,3,[0,i,2,i+1],.75)
    }
    for(let d=0;d<m.length;d+=13){
      const e=Math.min(d+13,m.length)
      b.quad(p(d,k*13,-4.53),p(d,k*19.58,-1.31),p(e,k*19.58,-1.31),p(e,k*13,-4.53),0x919da1,0,undefined,.48)
      wall(b,p,k*19.57,-1.31,-.33,d,e,0xc0c2bd)
      f.tube(p(d,k*19.58,-.76),p(e,k*19.58,-.76),.09,0xe4e1d8,5)
    }
    for(let d=12;d<918;d+=35)streetlight(m,d,k*(7.42-d*.0024),[k])
    for(let i=0;i<20;i++){
      const v=i/19,h=62+v*99
      // Silver-grey HDPE sheaths with painted anchor boots at both ends.
      for(const dir of [-1,1]){
        const d=D+dir*(dir===1?37+159*v:68+302*v)
        const base=p(d,k*(5.78-d*.001),.21)
        const top=p(D+dir*(2.34-v*1.71),k*(2.18-v*1.51),h)
        const at=(t:number):P=>[mix(base[0],top[0],t),mix(base[1],top[1],t),mix(base[2],top[2],t)]
        const radius=.105+v*.035
        const len=Math.hypot(d-D,h)
        b.tube(base,top,radius,0xc6c7c5,6)
        f.tube(base,at(3.2/len),.265,0x828686,8,.193)
        f.tube(at(2.95/len),at(3.15/len),.221,0x394446,8)
        f.tube(at(.988),top,.196,0x656d6e,6)
        m.box(f,d,k*(5.78-d*.001),.34,.76,.64,1.18,0x7f8280)
      }
    }
    // Delineate the tram reservation even when seen through the bridge split.
    for(let d=0;d<914;d+=16)m.rail(f,d,d+16,k*4.43,.32,.073,0x555e5f)
  }
  flatUnderside(m)
  b.tube(p(D,0,62),p(D,0,162),3.39,0xe7e5df,32,.99,3,.93)
  b.tube(p(D,0,162),p(D,0,174.5),1.03,0xbebfc0,20,.155)
  b.tube(p(D,0,174.5),p(D,0,176.5),.158,0x646967,8,.08)
  for(const y of [80,122,164,176.47]){
    const r=y<162?3.59-(y-62)*.024:y===164?.96:.19
    m.lamps.tube(p(D,0,y),p(D,0,y+.32),r,0xff3924,16)
  }
  return m
}
function flatUnderside(m:SpanModel){
  const p=m.point
  for(let d=0;d<m.length;d+=12){
    const e=Math.min(d+12,m.length)
    m.body.quad(p(d,-13,-4.54),p(e,-13,-4.54),p(e,13,-4.54),p(d,13,-4.54),0x727c82)
  }
}
