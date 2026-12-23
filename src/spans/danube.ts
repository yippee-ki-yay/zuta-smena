import type {Roads} from '../geo'
import {SpanModel,stick,streetlight,tracks} from './model'
import {wall} from './sections'

export function pancevo(roads:Roads){
  const m=new SpanModel(roads,2610,-2687,2469,-1609,[23428571],'Pančevački most',undefined,[23428586])
  const b=m.body,f=m.detail,p=m.point
  const steel=0x476457,aged=0x63584a,green=0x547568
  const first=274,gap=162,last=first+5*gap,h=15.22
  m.slab(0,m.length,14.93,2.06,green)
  tracks(m,0,m.length,[-2.24,2.24],5.70)
  for(let d=18;d<first-5;d+=32)m.pier(d,15.2,3.34,-2.01,0xb6b3a6)
  for(let i=0;i<6;i++){
    const d=first+gap*i
    m.pier(d,23.18,7.21,-2.01,0xafa698,true)
    m.box(b,d,0,-2.15,28,1.06,7.4,0x777260,3)
    if(i===5)break
    // Five simply-supported river trusses. The train runs *inside* the
    // bracing; cars run on the separate external cantilevered carriageways.
    const count=16
    for(const k of [-1,1]){
      const r=.41+k*5.28
      m.box(b,d+gap/2,r,h,1.02,.84,gap-.57,steel)
      m.box(b,d+gap/2,r,.26,1.04,1.18,gap-.4,green)
      m.box(f,d+gap/2,r,h+.424,1.13,.107,gap-.54,aged)
      for(let j=0;j<=count;j++){
        const x=d+.56+(gap-1.12)*j/count,y=d+.56+(gap-1.12)*(j+1)/count
        const color=(i*13+j*7)%8===1?aged:steel
        m.box(b,x,r,h/2,.64,h,.69,color)
        m.box(f,x,r+k*.31,h/2,.095,h,.85,green)
        if(j===count)continue
        const a=p(x,r,j%2?h-.3:.6),c=p(y,r,j%2?.6:h-.3)
        stick(b,a,c,.72,.75,color)
        const A=p(x,r+k*.34,j%2?h-.3:.6),B=p(y,r+k*.34,j%2?.6:h-.3)
        stick(f,A,B,.11,.88,green)
        m.box(f,x,r,1.15,.82,1.78,1.42,aged)
        m.box(f,x,r,h-1.04,.79,1.5,1.38,green)
        if(k===1){
          m.box(b,x,.41,h-.15,10.56,.58,.64,green)
          stick(b,p(x,-4.87,h-.33),p(y,5.69,h-.33),.283,.35,steel)
          stick(b,p(x,5.69,h-.33),p(y,-4.87,h-.33),.283,.35,steel)
        }
      }
    }
  }
  for(let d=17;d<last;d+=41)for(const k of [-1,1]){
    if(d<first)streetlight(m,d,k*5.6,[k])
    else{
      const r=k*5.53+.41
      f.tube(p(d,r,9.1),p(d,r+k*2.18,9.86),.061,0x6c716c)
      m.box(f,d,r+k*2.12,9.93,.86,.16,.38,0x727372)
      m.box(m.lamps,d,r+k*2.12,9.835,.77,.042,.34,0xffddb1)
    }
  }
  return m
}
export function pupin(roads:Roads){
  const m=new SpanModel(roads,-6450.5,-5718,-5668.8,-6988,[147150003],'Pupinov most',undefined,[311139077])
  m.slab(0,m.length,13.81,2.27,0xbdb8ae)
  const p=m.point
  const piers=[9,79,174,297,469,641,754,830,906,982,1058,1134,1210,1286,1362,1438]
  for(const d of piers){
    const deep=d===297||d===469||d===641
    for(const k of [-1,1]){
      const x=k*6.47
      m.pier(d,7.14,deep?5.87:3.91,deep?-6.47:-3.25,0xbcbab0,true,x)
      const end=deep?81:38
      for(let j=-end;j<end;j+=9){
        const depth=(q:number)=>2.11+(deep?4.7:1.19)*(1-Math.min(1,Math.abs(q)/end))**2
        const a=d+j,b=d+j+9
        m.body.quad(p(a,x+k*4.17,-depth(j)),p(a,x+k*5.1,-2),p(b,x+k*5.1,-2),p(b,x+k*4.17,-depth(j+9)),0xada89c)
        m.body.quad(p(a,x-4.2,-depth(j)),p(a,x+4.2,-depth(j)),p(b,x+4.2,-depth(j+9)),p(b,x-4.2,-depth(j+9)),0x888372)
      }
    }
  }
  for(let d=12;d<m.length;d+=42)streetlight(m,d,0,[-1,1],'double')
  return m
}
export function ostruznica(roads:Roads){
  const m=new SpanModel(roads,-10316,8215,-11847,6984,[162252947],'Most kod Ostružnice',undefined,[705814578])
  m.slab(0,m.length,15.33,1.9,0x999f9d)
  for(const d of [768,874,1067,1260,1366]){
    m.pier(d,24,5,-4.1,0xaca89b,true)
  }
  for(let d=56;d<730;d+=60)m.pier(d,19.55,3.02,-2)
  for(let d=1426;d<1950;d+=60)m.pier(d,19.55,3.02,-2)
  for(const k of [-1,1]){
    for(let d=765;d<1366;d+=24)wall(m.body,m.point,k*13.47,-4.17,-1.47,d,d+24,0x60859a,0,0,.57)
  }
  for(let d=4;d<m.length;d+=44)streetlight(m,d,0,[-1,1],'double')
  return m
}
