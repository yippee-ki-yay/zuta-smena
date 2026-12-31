import {survey,opening} from './ground.mjs'
import {range, tint, mix, between, pi} from './kit.mjs'
import {plots} from './dusan-plots.mjs'
import {edge, level} from './istok-kit.mjs'
import {ink} from './inscriptions.mjs'
export {range, tint, mix, pi, ink}
export const metal=0x343537, milk=0xe1dfd7, brass=0xad9059, tar=0x574e47, sides=[-1,1]

export function stone(m,fn,style=2){if(m.near)m.dressed(fn,style);else fn()}
export function windowGlass(m,fn){if(m.near)m.reflect(fn);else fn()}

// A common level for the whole house. Door thresholds are fitted separately
// where a side street drops away from the avenue. +z looks out to the street.
export function house(m,site,key,front,height,wall,roof=tar,style=2,points=plots[key]){
  survey(m,...site)
  const plan=points.map(([x,z])=>[x-site[0],z-site[1]])
  let base
  edge(m,plan,front,()=>{base=level(m,site)+.038})
  m.at(0,base,0,0,()=>stone(m,()=>m.plan(wall,plan,-3.7,height,roof),style))
  const face=(i,draw)=>m.at(0,base,0,0,()=>edge(m,plan,i,w=>draw(w,(x,z=0)=>level(m,site,x,z)-base+.038)))
  const back=(i,rows,cols,step=3,first=4.7)=>{
    face(i,w=>{
      const pitch=w/cols
      for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
        const x=(k+.5)*pitch-w/2,span=Math.min(pitch*.56,1.65)
        const c=m.shade(0x485154,.125)
        const [y,h]=opening(m,x,first+j*step,.034,span,1.7)
        if(h<.45)continue
        if(m.near){
          windowGlass(m,()=>m.wall(c,x,y,.034,span,h))
          m.wall(milk,x,y,.055,.081,h-.01)
          m.wall(0xaeaaa1,x,y-h/2-.02,.056,span+.08,.076)
        }else m.wall(c,x,y,.051,span,h)
      }
    })
  }
  return {face,back,base,plan}
}

export function ledge(m,c,x,y,z,w,h=.14,d=.14){
  if(m.near)m.box(c,x,y,z+d/2,w,h,d,'b')
  else m.wall(c,x,y,z+d,w,h)
}

export function cornice(m,w,h,c=milk,d=.32){
  ledge(m,tint(c,.91),0,h-.16,0,w,.29,d)
  if(!m.near)return
  ledge(m,0x716e67,0,h+.015,.007,w+.025,.06,d+.045)
  ledge(m,tint(c,.72),0,h-.324,0,w,.078,d*.69)
  ledge(m,c,0,h-.408,0,w,.08,d*.5)
}

export function number(m,x,y,z,text) {
  if(!m.near)return
  const width=Math.max(.29,text.length*.134+.073)
  m.box(0x283f6c,x,y,z+.025,width,.238,.046,'b')
  for(const s of sides)m.wall(0xbbcad9,x,y+s*.099,z+.057,width-.036,.011)
  ink(m,text,x,y,z+.074,width-.074,.126,0xfff9e9,{lit:false})
}

export function streetPlate(m,x,y,z,text){
  if(!m.near)return
  m.box(0x344675,x,y,z+.023,1.055,.36,.049,'b')
  for(const s of sides)m.wall(0xe8e4da,x,y+s*.149,z+.058,.99,.012)
  ink(m,text,x,y,z+.071,.91,.118,0xfff7ea,{font:'narrow',lit:false})
}

export function pane(m,x,y,w=1.61,h=1.76,opts={}){
  const {z=.03,frame=milk,count=2,top=false,blind=0,blindColor=0xb9ad98,glass=0x485458,sill=true}=opts
  const c=m.shade(glass,.096)
  if(!m.near){m.wall(blind>.73?blindColor:c,x,y,z+.031,w,h);return}
  m.wall(0x514c48,x,y,z,w+.126,h+.139)
  m.wall(frame,x,y,z+.014,w,h)
  windowGlass(m,()=>m.wall(c,x,y,z+.029,w-.154,h-.13))
  const horizontal=y+h*.208
  if(top)m.wall(frame,x,horizontal,z+.048,w,.084)
  for(let j=1;j<count;j++)m.wall(frame,x+w*(j/count-.5),y,z+.05,.071,h-.12)
  if(blind>0){
    const high=h*blind,by=y+(h-high)/2
    m.wall(blindColor,x,by,z+.058,w-.05,high)
    for(let j=1;j<=4;j++)m.wall(tint(blindColor,.83),x,y+h/2-high*j/4,z+.068,w-.05,.018)
  }
  if(sill)ledge(m,tint(frame,.82),x,y-h/2-.059,z-.002,w+.175,.079,.113)
}

export function ac(m,x,y,z=.09,white=0xdad5c7){
  if(!m.near)return
  m.box(white,x,y,z+.174,.832,.585,.356,'b')
  m.wall(0x5f6360,x-.101,y,z+.369,.448,.454)
  for(let k=-2;k<=2;k++)m.wall(0xbab9b2,x-.101,y+.077*k,z+.379,.448,.021)
  m.wall(0x545e69,x+.257,y+.103,z+.377,.148,.059)
  m.wall(0x3d3b37,x-.394,y-.399,z-.02,.052,.354)
}

// Steel rail, steel infill or an enclosed loggia, all on a projecting slab.
export function balcony(m,x,b,w,opt={}){
  const {d=.97,z=.05,sill=0xb5b0a7,rail=metal,panel=0,glass=false,roof=0}=opt
  m.box(sill,x,b-.105,z+d*.5,w,.204,d,'b')
  const f=z+d,inside=glass?f-.109:f-.055
  if(glass){
    pane(m,x,b+1.762,w-.1,1.758,{count:4,top:true,z:inside,frame:rail,sill:false,glass:0x52605b})
    if(m.near)for(const s of sides)m.at(x+w/2*s,0,z+d*.5,-pi/2*s,()=>pane(m,0,b+1.762,d-.028,1.76,{z:0,frame:rail,count:1,top:true,sill:false}))
  }
  if(panel)m.box(panel,x,b+.489,f-.041,w-.066,.955,.084,'bd')
  else if(m.near){
    const n=Math.max(5,Math.round(w/.219))
    range(n,x-w/2+.075,x+w/2-.075,u=>m.wall(rail,u,b+.452,f,.028,.902))
    m.wall(rail,x,b+.131,f+.013,w-.068,.043)
  }else m.wall(tint(rail,1.24),x,b+.446,f,w-.066,.892)
  if(m.near){
    m.box(rail,x,b+.947,f-.011,w,.072,.075)
    for(const side of sides){
      m.box(rail,x+side*(w/2-.046),b+.947,z+d/2,.063,.074,d,'fb')
      if(panel)m.box(panel,x+side*(w/2-.046),b+.464,z+d/2,.058,.913,d,'fbd')
      else for(let k=1;k<5;k++)m.box(rail,x+side*(w/2-.046),b+.463,z+d*k/5,.036,.931,.036,'td')
    }
  }
  if(roof)m.box(roof,x,b+2.71,z+d/2,w+.097,.107,d+.13,'b')
}

// The art behind a window sits inside the reveals with a dark top,
// bright shelf edges and two depths of stock. No per-shop lights.
export function display(m,x,b,z,w,h,opts={}){
  const {frame=metal,paneColor=0x495255,bays=3,transom=.73,door=-1,art,light=0xffdfa9}=opts
  const center=b+h/2
  if(!m.near){m.wall(paneColor,x,center,z+.149,w,h);return}
  m.box(frame,x,center,z+.084,w,h,.15,'b')
  m.wall(0x252d34,x,center,z+.176,w-.12,h-.119)
  windowGlass(m,()=>m.wall(paneColor,x,center,z+.189,w-.173,h-.162))
  const lo=b+.092,hi=b+h-transom
  if(art){
    m.wall(0x443e36,x,hi-.197,z+.199,w-.164,.324)
    art(x,lo,z+.211,w-.227,hi-lo)
  }
  if(light)m.lit(()=>m.wall(light,x,hi-.085,z+.287,w*.82,.032))
  if(transom)m.box(frame,x,hi,z+.276,w-.039,.086,.271,'b')
  for(let i=0;i<=bays;i++)m.box(frame,x+w*(i/bays-.5),center,z+.27,.081,h,.224,'btd')
  if(door!==-1){
    const dx=x+w*((door+.5)/bays-.5),dw=w/bays,dh=hi-lo
    m.box(frame,dx,lo+dh*.5,z+.228,dw-.018,dh,.23,'b')
    windowGlass(m,()=>m.wall(tint(paneColor,.84),dx,lo+dh*.5,z+.351,dw-.19,dh-.201))
    m.wall(0xb8c4bd,dx+dw*.365,lo+1.08,z+.374,.035,.47)
    m.wall(0xe5dfcb,dx-dw*.29,lo+1.53,z+.373,.22,.279)
    m.wall(0x4b5a60,dx-dw*.29,lo+1.57,z+.382,.174,.062)
    ledge(m,0x878782,dx,lo-.057,z+.041,dw+.131,.111,.474)
  }
  ledge(m,tint(frame,1.15),x,b+.052,z+.07,w+.111,.106,.358)
}

// Paired shelves in a dispensary, grocer, café or bookshop.
export function stock(m,colors,n=12,rows=3,unit=.34,base=0x987e57,kind='box'){
  return (x,b,z,w,h)=>{
    const width=Math.min(w-.12,n*.438),pitch=width/n,step=Math.min(h/(rows+1),unit)
    const bottom=b+Math.max(.196,(h-rows*step)*.436)
    for(let k=0;k<rows;k++){
      const y=bottom+k*step,d=z+.018*k
      ledge(m,base,x,y,d,width,.048,.066)
      m.wall(tint(base,.62),x,y-.038,d+.069,width,.028)
      if(k>0)m.lit(()=>m.wall(0xd0ab72,x,y-.053,d+.063,width-.104,.013))
      for(let j=0;j<n;j++){
        const size=step*(.51+.368*m.random()),u=x+(j+.5-n/2)*pitch
        const color=colors[Math.floor(m.random()*colors.length)]
        if(kind==='bread'){
          const wide=pitch*(j%3===0?.41:.464)
          const high=size*.534
          m.archFill(color,u,y+.053,d+.029,wide,high,6,.033)
          m.wall(tint(color,.762),u,y+.043,d+.045,wide*1.821,.036)
          for(const s of sides)m.face(0xd3ae74,[u+s*.062-.047,y+.074,d+.052],
            [u+s*.062-.022,y+.074,d+.052],[u+s*.062+.033,y+high,d+.052],[u+s*.062+.009,y+high,d+.052])
        }else if(kind==='bar'){
          const bw=pitch*.567
          m.wall(color,u,y+size*.312+.017,d+.024,bw,size*.651)
          m.wall(color,u,y+size*.807,d+.025,bw*.438,size*.397)
          m.wall(0xefd8a3,u,y+size*.33,d+.044,bw*.85,.076)
          m.wall(0xae9062,u,y+size,d+.045,bw*.563,.028)
        }else if(kind==='cafe'){
          const center=y+.053+size*.236
          m.wall(color,u,center,d+.023,pitch*.64,size*.52)
          m.wall(tint(color,1.22),u,center+size*.25,d+.036,pitch*.692,.024)
          m.wall(0xc8b48d,u+pitch*.327,center,d+.047,.053,.072)
          m.wall(0x42372b,u,y+.043,d+.044,pitch*.797,.029)
        }else{
          const book=kind==='book'
          const cover=pitch*(.567+m.random()*.345)
          m.wall(color,u,y+size/2+.025,d+.032,cover,size)
          m.wall(tint(color,.66),u-cover*.458,y+size/2+.022,d+.046,.018,size)
          if(book){
            m.wall(0xe2d7bb,u,y+size-.044,d+.049,cover*.666,.027)
            if(j%2===0)m.wall(0xb69062,u,y+.069,d+.049,cover*.833,.014)
          }else{
            m.wall(0xdfddcc,u,y+size*.676,d+.045,cover*.928,size*.295)
            m.wall(tint(color,.51),u,y+size*.684,d+.057,cover*.611,.021)
          }
        }
      }
    }
  }
}

export function projecting(m,x,y,width,h,color,art){
  if(!m.near)return
  m.box(metal,x,y,.267,.073,.092,.55,'b')
  m.box(color,x,y,.471+width/2,.143,h,width)
  for(const s of sides)m.at(x+s*.078,y,.471+width/2,-pi/2*s,art)
}

// Measured against the already raised map curb in s/0_-3, in street coordinates.
// Keep the original curb caps, traffic lights, stop shelters and utility objects.
export function pavement(m,site,u0,u1,front0,front1,curb0,curb1,strip=false){
  if(!m.near)return
  const count=Math.ceil((u1-u0)/1.06)
  const step=(u1-u0)/count
  const lerp=(a,b,t)=>a+(b-a)*t
  m.at(291.5-site[0],0,-1269.2-site[1],.645,()=>{
    const p=(u,v,extra=0)=>[u,level(m,site,u,v)+.047+extra,v]
    const side=Math.sign(front0)
    const v=(u,k)=>{
      const f=(u-u0)/(u1-u0)
      return lerp(lerp(curb0,curb1,f)+.174*side,lerp(front0,front1,f),k)
    }
    const depth=Math.ceil(Math.abs(front0-curb0)/.91)
    for(let i=0;i<count;i++)for(let j=0;j<depth;j++){
      const a=u0+i*step+.009,b=a+step-.018,s=j/depth,e=(j+1)/depth
      const material=j===0&&strip?0xb7ae99:j===1?0x9f9c94:0xbdbab0
      const q=[p(a,v(a,s)+side*.009),p(a,v(a,e)-side*.009),p(b,v(b,e)-side*.009),p(b,v(b,s)+side*.009)]
      m.face(m.shade(material,.047),...(side>0?q:q.reverse()))
      if(strip&&j===0&&i%3!==0)for(const k of [.22,.32,.42]){
        m.face(0xd1cabb,p(a,v(a,s)+k,.014),p(a,v(a,s)+k+.026,.014),
          p(b,v(b,s)+k+.026,.014),p(b,v(b,s)+k,.014))
      }
    }
  })
}

// Hipped clay profile following a quadrangular plan, without a square
// overhang poking out of the party wall.
export function hip(m,plan,base,h,first=0,rust=0x995a43){
  const p=plan.map(([x,z])=>[x,base,z])
  const [a,b,c,d]=[0,1,2,3].map(i=>p[(first+i)%4])
  const x=between(a,d,.5),y=between(b,c,.5)
  const l=between(x,y,.164),r=between(x,y,.836)
  l[1]+=h;r[1]+=h
  stone(m,()=>{
    m.face(rust,b,a,l,r)
    m.face(tint(rust,.84),d,c,r,l)
    m.tri(tint(rust,.94),c,b,r)
    m.tri(tint(rust,.78),a,d,l)
  },6)
  if(m.near)m.rod(0x945944,l,r,.098,5)
}
