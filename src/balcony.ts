import {random} from './geo'
import {moulding,shopPoint,type ShopFace} from './frontage-trim'
import {Builder,colorScale,type P} from './mesh'

type Rand=()=>number
const pick=(rng:Rand,colors:number[])=>colors[Math.floor(rng()*colors.length)]
const cloth=[0xf3f0df,0xabc8da,0xb95947,0x428589,0xe5b76b,0x506487,0xede0c5]
const clay=[0xb2603d,0x823f29,0xbaa482,0x47605c,0x594238]
const petals=[0xe44e49,0xe46888,0xf3d592,0xaf344b]

// Give each stack a different order, with no repeats on adjacent floors.
export function balconyUse(seed:number,level:number,column=0){
  const choices=['laundry','flowers','bare','garden','towel'] as const
  const rng=random(seed)
  const first=Math.floor(rng()*choices.length),step=1+Math.floor(rng()*4)
  const across=1+((step+Math.floor(rng()*3))%4)
  const slot=first+column*across
  const use=choices[(slot+level*step)%choices.length]
  if(!level&&(use==='laundry'||use==='towel')){
    return choices[(slot+step)%choices.length]==='flowers'?'bare':'flowers'
  }
  return use
}

function leaves(m:Builder,p:(x:number,y:number,d:number)=>P,x:number,y:number,d:number,
  size:number,rng:Rand,flower:number,tall=false){
  const green=pick(rng,[0x577339,0x3c653d,0x6d863e,0x47692f])
  for(let i=0;i<9;i++){
    const a=i*2.4+rng()*.5,dx=Math.cos(a)*size,dz=Math.sin(a)*size*.62
    const height=size*(.36+rng()*.74)*(tall?2.5:1)
    const base=p(x,y,d),tip=p(x+dx,y+height,d+dz)
    const l=p(x+dx*.55-dz*.45,y+height*.72,d+dz*.55+dx*.19)
    const r=p(x+dx*.55+dz*.45,y+height*.72,d+dz*.55-dx*.19)
    m.quad(base,l,tip,r,colorScale(green,.76+.53*rng()),0,undefined,.55)
  }
  if(flower)for(let i=0;i<3;i++){
    const a=i*2.094+rng(),u=x+Math.sin(a)*size*.53,v=y+size*(.82+rng()*.37),z=d+Math.cos(a)*size*.3
    const width=size*.235
    const center=p(u,v,z+width*.65)
    for(let j=0;j<5;j++){
      const t=j*1.257
      m.tri(center,p(u+Math.sin(t)*width,v+Math.cos(t)*width,z),
        p(u+Math.sin(t+1.257)*width,v+Math.cos(t+1.257)*width,z),colorScale(flower,.8+rng()*.4))
    }
  }
}

export function flowerBox(m:Builder,s:ShopFace,x:number,y:number,d:number,w:number,rng:Rand){
  const color=pick(rng,clay),flower=pick(rng,petals)
  const p=(u:number,v:number,z:number)=>shopPoint(s,u,v,z)
  moulding(m,s,x-w/2,x+w/2,y,y+.16,d-.086,d+.086,color,0)
  moulding(m,s,x-w/2-.012,x+w/2+.012,y+.132,y+.171,d-.095,d+.098,colorScale(color,1.14),0)
  const n=Math.ceil(w/.165)
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5)
    leaves(m,p,u,y+.16,d,.127+.058*rng(),rng,i%3?flower:0)
  }
}

// Small, overlapping sprays arc over the edge of a planter and trail
// down the outside of the concrete. Each strand has a different length.
function ivy(m:Builder,s:ShopFace,x:number,y:number,reach:number,rng:Rand){
  const p=(u:number,v:number,z:number)=>shopPoint(s,u,v,z)
  for(let i=-2;i<=2;i++){
    const n=Math.floor(8+rng()*5-Math.abs(i)*2)
    let a=x+i*.058,b=y+.234,d=reach-.075
    for(let j=0;j<n;j++){
      const z=reach+.037-.094*Math.max(0,1-j/2)+rng()*.014
      const u=a+.052*(rng()-.5),v=b-.061
      const w=(j%2?.08:-.08)*(1-.45*j/n)
      const c=pick(rng,[0x538142,0x79913f,0x485f2d,0x355c33])
      m.quad(p(a,b,d),p(u+w*.79,b+.018,z),p(u+w,v-.037,z+.012),p(u-.014,v,z),c)
      a=u;b=v;d=z
    }
  }
}

function garden(m:Builder,s:ShopFace,x:number,y:number,d:number,rng:Rand){
  const color=pick(rng,clay)
  const p=(u:number,v:number,z:number)=>shopPoint(s,u,v,z)
  m.tube(p(x,y,d),p(x,y+.29,d),.119,color,9,.164)
  m.tube(p(x,y+.25,d),p(x,y+.31,d),.174,colorScale(color,1.17),9)
  leaves(m,p,x,y+.28,d,.27,rng,0,true)
  leaves(m,p,x+.04,y+.25,d,.206,rng,0,true)
}

// A cloth strip follows the cable or rail, then falls in shallow folds.
// Each row can narrow or split to form a hem, a sleeve or a trouser leg.
export function fabric(m:Builder,s:ShopFace,x:number,y:(x:number)=>number,d:number,w:number,h:number,
  color:number,kind:'towel'|'shirt'|'jeans',rng:Rand){
  const phase=rng()*6.28,sway=(rng()-.5)*.076
  const pt=(u:number,v:number)=>{
    const wave=Math.sin(u*13+phase)*.022+Math.cos(u*20)*.009
    const a=x+w*u+v*sway
    return shopPoint(s,a,y(x+w*u)-h*v+.42*wave*v,d+wave*(.23+v*.88)+v*.021)
  }
  function panel(l:number,r:number,top:number,bottom:number,c:number,n:number){
    for(let i=0;i<n;i++){
      const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n
      m.quad(pt(a,bottom),pt(a,top),pt(b,top),pt(b,bottom),c,67,[a+.5,1-bottom,b+.5,1-top],.85)
    }
  }
  if(kind==='shirt'){
    panel(-.35,.35,0,1,color,7)
    for(const side of [-1,1]){
      const a=side*.35,b=side*.55
      m.quad(pt(a,.36),pt(a,.01),pt(b,.14),pt(b-side*.054,.404),color,67)
    }
    m.tri(pt(-.127,0),pt(.127,0),pt(0,.102),colorScale(color,.53))
  }else if(kind==='jeans'){
    panel(-.5,.5,0,.31,color,6)
    panel(-.5,-.036,.31,1,color,3)
    panel(.036,.5,.31,.992,color,3)
  }else{
    const edge=color===cloth[0]||color===cloth[6]?0x68869a:0xf4ead4
    const rows=[0,.077,.108,.824,.873,.903,.922,1]
    for(let j=1;j<rows.length;j++)panel(-.5,.5,rows[j-1],rows[j],j%2?color:edge,7)
  }
}

export function clothesline(m:Builder,s:ShopFace,l:number,r:number,rail:number,reach:number,rng:Rand){
  const span=r-l,mid=(l+r)/2,d=reach-.136
  const p=(x:number,y:number,z:number)=>shopPoint(s,x,y,z)
  const height=(x:number)=>rail+.84+.116*((x-mid)*2/span)**2
  for(const x of [l,r]){
    m.tube(p(x,rail+.956,.015),p(x,rail+.956,d+.025),.018,0x605d55,5)
    m.tube(p(x,rail+.69,.015),p(x,rail+.956,d-.04),.012,0x74716a,4)
  }
  for(let j=0;j<8;j++){
    const a=l+j*span/8,b=l+(j+1)*span/8
    m.tube(p(a,height(a),d),p(b,height(b),d),.007,0xc4bba2,3)
  }
  const loads=[
    ['shirt','jeans','towel','shirt','shirt'],['towel','towel','shirt','towel','towel'],
    ['shirt','towel','jeans','shirt','towel'],['jeans','shirt','towel','towel','shirt'],
    ['shirt','towel','shirt','shirt','towel'],['towel','shirt','jeans','towel','shirt']
  ] as const
  const load=loads[Math.floor(rng()*loads.length)]
  const n=Math.min(5,Math.max(2,Math.floor(span/(.54+.19*rng())))),step=span/n
  for(let j=0;j<n;j++){
    const x=l+step*(j+.5),kind=load[j]
    const w=Math.min(.59,step*.79)*(kind==='jeans'?.76:1)
    const h=kind==='shirt'?.54+rng()*.14:kind==='towel'?.65+rng()*.24:.84
    fabric(m,s,x,height,d,w,h,kind==='jeans'?0x3c526a:pick(rng,cloth),kind,rng)
    for(const side of [-1,1]){
      const u=x+side*w*(kind==='shirt'?.285:.412)
      moulding(m,s,u-.011,u+.011,height(u)-.042,height(u)+.045,d-.015,d+.024,0xd9b989,0)
    }
  }
}

export function dressBalcony(m:Builder,s:ShopFace,l:number,r:number,ledge:number,rail:number,
  reach:number,seed:number,level:number,column=0){
  const use=balconyUse(seed,level,column)
  if(use==='bare'||r-l<1.15)return
  const rng=random(seed+level*1073+column*104729+47),span=r-l
  if(use==='laundry'){
    clothesline(m,s,l+.09,r-.09,rail,reach,rng)
  }else if(use==='towel'){
    const x=l+span*(.34+.32*rng()),w=Math.min(.94,span*.51)
    const tint=pick(rng,cloth)
    moulding(m,s,x-w*.5,x+w*.5,rail+.032,rail+.051,reach-.097,reach+.022,tint,0)
    fabric(m,s,x,()=>rail+.05,reach+.019,w,.62+rng()*.27,tint,'towel',rng)
  }else if(use==='garden'&&reach>.44){
    const side=rng()<.5?-1:1
    garden(m,s,(l+r)*.5+side*span*.27,ledge,reach-.22,rng)
    const x=(l+r)*.5-side*span*.19
    flowerBox(m,s,x,ledge,reach-.11,Math.min(1.03,span*.38),rng)
    ivy(m,s,x+.05,ledge,reach,rng)
  }else{
    const count=span>2.24&&rng()<.48?2:1
    const w=Math.min(1.29,span*(count===1?.54:.33))
    for(let i=0;i<count;i++){
      const x=l+span*(count===1?.36+.28*rng():.24+i*.52)
      flowerBox(m,s,x,ledge,Math.max(.111,reach-.107),w,rng)
      if(!i&&level&&rng()<.62)ivy(m,s,x,ledge,reach,rng)
    }
  }
}
