import {setback} from '../../src/landmarks/setbacks.ts'
// Western end of Jurija Gagarina. Read the same decimetre rings and shop
// stations that drive collisions in the city. Everything in this file runs
// offline, in metres. +Z is the outward normal of a shopfront.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import earcut from 'earcut'
import {ground} from './ground.mjs'
import {cos,sin,atan2,pi,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {rowOfShops} from './blok-kit.mjs'

const plan=new Map()
for(let i=-14;i<=-10;i++)for(let j=0;j<=2;j++){
  const source=new URL('../../public/map/b/'+i+'_'+j+'.bg',import.meta.url)
  for(const [id,n,h,,,poly,num,shops,,,doors] of JSON.parse(gunzipSync(readFileSync(source)))){
    const raw=Array.isArray(poly[0])?poly[0]:poly
    const pts=[]
    for(let k=0;k<raw.length;k+=2)pts.push(setback(id,raw[k]*.1+i*512,raw[k+1]*.1+j*512))
    plan.set(id,{id,n,h:h*.1,pts,shops:shops||[],doors:doors||[],num})
  }
}

// Align the local x axis with the chosen building edge. Keep the actual
// concave plan, not only the oriented envelope.
export function siteBuilder(m,ox,oz){
  const ref=ground(ox,oz)
  return (id,draw,edge=0)=>{
    const source=plan.get(id)
    if(!source)throw Error('Missing Jurija Gagarina outline '+id)
    const {pts}=source
    const [x,z]=pts[edge],[a,b]=pts[(edge+1)%pts.length]
    const angle=atan2(b-z,a-x),c=cos(angle),s=sin(angle)
    const shape=pts.map(([u,v])=>[(u-x)*c+(v-z)*s,(v-z)*c-(u-x)*s])
    const heights=pts.map(([u,v])=>ground(u,v)-ref)
    const floor=(Math.min(...heights)+Math.max(...heights))*.5
    const grade=(u=0,v=0)=>{
      const [tx,ty,tz]=m.here([u,0,v])
      return ground(ox+tx,oz+tz)-ref-ty
    }
    const facade=(i,callback)=>{
      const [u,v]=shape[i],[a,b]=shape[(i+1)%shape.length]
      m.at((u+a)/2,0,(v+b)/2,atan2(v-b,u-a),()=>callback(Math.hypot(u-a,v-b),source.shops.filter(k=>k[0]===i),i))
    }
    const each=callback=>shape.forEach((pt,i)=>facade(i,callback))
    m.at(x-ox,floor,z-oz,angle,()=>draw({...source,shape,each,facade,grade,angle,id}))
  }
}

export const cream=0xd4d4c8,light=0xe6e6df,mortar=0xa39f93,soot=0x282d31,
  aluminium=0x808687,graphite=0x42494a,steel=0x909ba1,amber=0xe6b560
export function panel(m,col,x,y,z,w,h){m.reflect(()=>m.wall(col,x,y,z,w,h))}
export function strip(m,col,x,y,z,w,h){m.lit(()=>m.wall(col,x,y,z,w,h))}
export function word(m,name,x,y,z,w,h,ink=light,lit=true,weight=.145,lean=0){
  const scale=Math.min(h,w/((name.length-1)*.975+.937))
  const draw=()=>{
    sign(m,ink,name.replaceAll('5',' '),x,y-scale/2,z,scale,weight,lean,.975)
    // House plates need a 5, which is absent from the retail alphabet.
    for(let i=0;i<name.length;i++)if(name[i]==='5'){
      const p=[[.731,1],[.063,1],[.053,.548],[.546,.548],[.717,.408],[.717,.152],[.553,.001],[.161,.001],[.015,.129]]
      const point=([u,v])=>[x+scale*(u-.39+.975*(i-(name.length-1)/2)),y+scale*(v-.5)]
      for(let k=1;k<p.length;k++)line(m,ink,point(p[k-1]),point(p[k]),z,weight*scale)
    }
  }
  if(lit)m.lit(draw)
  else draw()
}
export function trim(m,col,x,y,z,w,h=.16,d=.18){
  if(m.near)m.box(col,x,y,z-d*.5,w,h,d,'b')
  else m.wall(col,x,y,z,w,h)
}
export function line(m,col,a,b,z,w){
  const dx=b[0]-a[0],dy=b[1]-a[1],scale=.5*w/Math.hypot(dx,dy)
  const point=([x,y],side)=>[x+dy*side*scale,y-dx*side*scale,z]
  m.face(col,point(a,1),point(b,1),point(b,-1),point(a,-1))
}
export function glazing(m,w,y,h,z,n,frame=graphite,col=0x536771){
  if(!m.near){
    panel(m,col,0,y,z,w,h)
    return
  }
  m.wall(frame,0,y,z-.022,w,h)
  const pitch=w/n
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*pitch
    panel(m,tint(col,.88+.19*m.random()),x,y,z,pitch-.076,h-.082)
  }
  m.wall(frame,0,y+.229*h,z+.026,w,.069)
}
export function ceiling(m,w,y,z,col=0xffebc4){
  m.lit(()=>m.box(col,0,y,z,w,.038,.137,'btrl'))
}
export function underside(m,shape,y,col){
  const indices=earcut(shape.flat())
  const p=i=>[shape[i][0],y,shape[i][1]]
  for(let j=0;j<indices.length;j+=3)m.tri(col,p(indices[j]),p(indices[j+1]),p(indices[j+2]))
}
export function shops(m,w,units,seed,grade){
  if(w<2.94)return
  // The shell is continuous behind each display. Keep the panes ahead
  // of it while retaining the recessed shopfront under the lintel.
  m.at(0,0,.089,0,()=>rowOfShops(m,w-.075,grade,units,seed,.101))
  if(!m.near)return
  const n=Math.round(w/1.931)
  for(let j=1;j<n;j++){
    const x=w*(j/n-.5)
    m.wall(0x555f61,x,grade(x)+1.484,.138,.063,2.569)
  }
}
export function ac(m,x,y,z){
  m.box(0xc0c2b5,x,y,z+.175,.825,.54,.36,'b')
  m.wall(0x575c5e,x-.121,y,z+.367,.405,.376)
  for(let i=0;i<4;i++)m.wall(0xbabbb2,x-.121,y-.133+i*.089,z+.385,.4,.018)
  m.wall(0x657c87,x+.212,y+.114,z+.392,.171,.056)
  line(m,0x9a907e,[x+.192,y-.26],[x+.233,y-.584],z+.106,.044)
}
export function roofTrim(m,site,y,c=0x808381){
  site.each(w=>{trim(m,c,0,y,.098,w+.085,.158,.16)})
}
// Repeated rooftop vents and rain caps. Keep service hardware off tiny
// distant faces, but preserve the shape of the elevator enclosures.
export function plant(m,x,y,z,w,d,h=1.42){
  m.box(0x888b89,x,y+h*.5,z,w,h,d,'d')
  m.box(0x616665,x,y+h,z,w+.1,.115,d+.1,'d')
  if(!m.near)return
  for(const side of [0,pi])m.at(x,y,z,side,()=>{
    m.wall(0x41494c,0,h*.52,d*.5+.016,w*.8,h*.64)
    for(let k=0;k<4;k++)m.wall(0xb8bcb8,0,h*(.28+k*.153),d*.5+.037,w*.8,.044)
  })
}
