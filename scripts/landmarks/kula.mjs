import {cos,sin,pi,tau,rad,range,lerp,tint,between} from './kit.mjs'
import {sign} from './lettering.mjs'

// Belgrade Tower. The long axis swaps between the hotel and apartments
// across the seven transition storeys. Each level is its own rounded plan.
const pale=0xc8d0d1, shadow=0x384653, silver=0xb2b4b5
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const oval=(a,x,z,n)=>{
  const p=(Math.abs(sin(a))**n+Math.abs(cos(a))**n)**(-1/n)
  return [x*p*sin(a),z*p*cos(a)]
}
function pt(a,y,margin=0) {
  const t=smooth((y-47)/29)
  const crown=smooth((y-157.08)/10.78)
  const x=15.91+6.27*t-1.3*crown+margin
  const z=21.014-6.361*t-1.331*crown+margin
  const [X,Z]=oval(a,x,z,3.82-.472*t-.468*crown-.609*sin(t*pi))
  return [X+Z*.159*sin(t*pi),y,Z-X*.031*sin(t*pi)]
}
function slice(m,maker,col,b,t,n,margin=0,shade=0,glaze=false){
  const draw=()=>{
    for(let i=0;i<n;i++){
      const a=tau*i/n,d=tau*(i+1)/n
      const A=maker(a,b,margin),B=maker(d,b,margin)
      const C=maker(d,t,margin),D=maker(a,t,margin)
      const paint=shade?m.shade(col,shade):col
      m.face(paint,A,B,C,D)
    }
  }
  if(glaze)m.reflect(draw)
  else draw()
}
function rim(m,maker,col,y,n,ri,ro,down=false){
  for(let i=0;i<n;i++){
    const a=tau*i/n,d=tau*(i+1)/n
    const A=maker(a,y,ro),B=maker(d,y,ro),C=maker(d,y,ri),D=maker(a,y,ri)
    if(down)m.face(col,A,D,C,B);else m.face(col,A,B,C,D)
  }
}
function sill(m,maker,col,y,h,n,ri,ro){
  slice(m,maker,col,y,y+h,n,ro)
  if(!m.near)return
  rim(m,maker,tint(col,.566),y,n,ri,ro,true)
  rim(m,maker,tint(col,.911),y+h,n,ri,ro)
}
function podium(m) {
  const n=m.near?68:28
  const maker=(a,y,margin)=> {
    const [x,z]=oval(a,17.544+margin,20.516+margin,4.608)
    return [x,y,z]
  }
  slice(m,maker,0x595d62,-4,.825,n,.182)
  slice(m,maker,0x557586,.811,10.12,n,0,.17,true)
  for(let i=0;i<n;i++) {
    const a=tau*i/n
    const d=i%4===0?.224:.072
    m.rod(0xb2aa97,maker(a,.141,.151),maker(a,10.21,.151),d,m.near?6:4)
  }
  for(const y of [3.827,7.412])slice(m,maker,0x777676,y,y+.144,n,.061)
  rim(m,maker,0x978773,9.826,n,-.41,2.51,true)
  // Sculpted stainless podium fascia overhanging the tall glazing.
  for(const [b,t,u,v] of [[9.823,10.133,2.5,2.72],[10.133,10.71,2.72,2.845],[10.71,12.968,2.845,2.104]]) {
    slice(m,(a,y)=>maker(a,y,lerp(u,v,(y-b)/(t-b))),0xc9bfb1,b,t,n,0,.044)
  }
  slice(m,maker,0xf6e7c8,12.963,13.224,n,2.173)
  for(let i=0;i<n;i++){
    m.tri(0x7c7e7e,[0,13.206,0],maker(tau*i/n,13.206,2.159),maker(tau*(i+1)/n,13.206,2.159))
  }
  if(m.near)for(const k of [-1,1]){
    m.at(0,0,0,k*pi/2,()=>{
      m.box(0x292a29,0,3.418,17.679,7.924,5.611,.273)
      m.box(0xb6ad94,0,6.483,18.513,8.731,.432,2.137)
      range(4,-3.409,3.409,x=>m.box(0xc7ad75,x,3.325,17.876,.099,5.88,.126))
    })
  }
  m.at(0,0,0,pi,()=>{
    sign(m,0x555252,'ST REGIS',0,13.993,19.772,1.569,.099,0,1.051)
    sign(m,0xeae7e6,'ST REGIS',0,14.079,19.895,1.569,.073,0,1.051)
    if(m.near)range(7,-5.1,5.1,x=>m.rod(0x585a5a,[x,13.029,19.712],[x,14.084,19.711],.038,4))
  })
}
function tower(m){
  const n=m.near?80:28
  const storeys=[-4,.4,6.865,11.873]
  for(let i=1;i<=10;i++)storeys.push(11.873+3.572*i)
  for(let i=1;i<=7;i++)storeys.push(47.593+i*4.007)
  for(let i=1;i<=21;i++)storeys.push(75.642+i*3.576)
  storeys.push(155.862,160.918,164.527,166.431,167.924)
  for(let j=1;j<storeys.length;j++){
    const b=storeys[j-1],t=storeys[j]
    const crown=b>150.6
    const residence=b>74.912&&!crown
    const tintGlass=b<0?0x454849:crown?0x698698:residence?0x53748b:0x6d8793
    slice(m,pt,tintGlass,b,t,n,0,m.near?.096:.034,true)
    if(m.near){
      for(let i=0;i<n;i++){
        const a=tau*i/n,d=tau*(i+1)/n
        const w=(i%3===0?.061:.033)
        const A=pt(a,b,.036),B=pt(a,t,.036),C=pt(d,t,.036),D=pt(d,b,.036)
        m.face(0x9caeb4,A,between(A,D,w),between(B,C,w),B)
      }
    }
    if(!crown){
      const margin=residence?.617:.228
      sill(m,pt,pale,b,residence?.401:.455,n,-.015,margin)
      if(m.near)slice(m,pt,shadow,b+.461,b+.619,n,.025)
    }else if(m.near)slice(m,pt,0x94a2a9,b,b+.086,n,.031)
  }
  for(let i=0;i<n;i++)m.tri(0x757d83,[0,167.896,0],pt(tau*i/n,167.926),pt(tau*(i+1)/n,167.926))
  if(!m.near)return
  m.box(0x7f878b,0,167.848,0,13.532,.546,8.245)
  // Glazed lobby, foundation collar and bronze porte-cochère on the street.
  m.at(0,0,0,-pi/2,()=>{
    m.box(0x3d4a50,0,3.41,15.803,14.101,6.017,1.391)
    m.box(0xad9d7e,0,6.543,17.309,14.991,.293,5.04)
    for(const s of [-1,1])m.drum(silver,s*6.557,3.269,18.714,.203,6.557,10)
    range(7,-5.967,5.967,x=>m.box(0xbeaa84,x,3.307,16.567,.08,6.311,.112))
    sign(m,0xd5c5a6,'ST REGIS',0,5.019,16.703,.773,.071,0,1.126)
  })
}
export default function kula(m){
  m.at(0,0,0,31.88*rad,()=>{
    m.at(0,0,22.198,0,()=>tower(m))
    m.at(.229,0,-20.875,0,()=>podium(m))
    m.reflect(()=>m.box(0x627886,0,4.21,.092,24.39,13.942,11.373))
    m.box(silver,0,11.238,0,25.88,.572,11.68)
  })
}
