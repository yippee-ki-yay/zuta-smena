import {tau,pi,sin,cos,lerp,tint,add} from './kit.mjs'

export function cupola(m,col,x,y,z,r,h,ribs=12,style='round',phase=0) {
  const levels=m.near?14:6, steps=m.near?ribs*3:ribs
  const pt=f=>{
    const t=f*pi/2
    if(style==='bell')return [r*cos(t)*(.91+.09*cos(3*t)),h*sin(t)]
    if(style==='squircle')return [r*Math.pow(Math.max(0,cos(t)),.55),h*Math.pow(sin(t),.65)]
    return [r*cos(t),h*sin(t)]
  }
  const profile=Array.from({length:levels+1},(_,i)=>pt(i/levels))
  m.lathe(col,x,y,z,profile,steps,phase)
  if(!m.near)return
  const lip=.011*r
  const ribCol=tint(col,.79)
  for(let i=0;i<ribs;i++){
    const a=tau*i/ribs+phase
    const f=(j,width)=>{
      const [radius,height]=profile[j]
      return [x+sin(a)*(radius+lip)+width*cos(a),y+height+lip,z+cos(a)*(radius+lip)-width*sin(a)]
    }
    for(let j=0;j<levels;j++)m.face(ribCol,f(j,-lip),f(j,lip),f(j+1,lip),f(j+1,-lip))
  }
  for(let i=1;i<levels-1;i++){
    if(i%2===0&&r<5)continue
    const [radius,height]=profile[i]
    m.lathe(tint(col,.88),x,y,z,[[radius+lip*.6,height],[radius+lip*.6,height+lip*.55]],steps,phase)
  }
}

export function finial(m,stone,x,y,z,s=1){
  if(!m.near)return
  const P=[[.19,0],[.19,.15],[.12,.22],[.11,.31],[.23,.42],[.22,.61],[.17,.72],[.21,.76],[.18,.81],[0,1]]
  m.lathe(stone,x,y,z,P.map(([r,h])=>[r*s,h*s]),8)
}

export function pediment(m,stone,x,y,z,w,h,depth,roof){
  m.gable(stone,x,y,z,w,h,depth,roof)
  if(!m.near)return
  for(const dir of [-1,1]){
    const a=[x+dir*w*.5,y,z],b=[x,y+h,z]
    const n=Math.ceil(w/.92)
    m.rod(tint(stone,.76),a,b,.065,5)
    m.rod(tint(stone,1.08),add(a,[0,.06,.11]),add(b,[0,.06,.11]),.126,5)
    m.rod(tint(stone,.89),add(a,[0,-.14,.054]),add(b,[0,-.14,.054]),.055,4)
    if(h>1.4)for(let i=1;i<n;i++){
      const t=i/n
      m.box(stone,lerp(a[0],b[0],t),lerp(a[1],b[1],t)-.26,z+.07,.13,.18,.21,'b')
    }
  }
}

export function windowArc(m,x,b,z,w,h,glass,trim,sash,rich=true) {
  const r=w/2, y=b+h-r,lower=h-r
  m.reflect(()=>m.archFill(glass,x,y,z+.036,r,r,m.near?12:6,lower))
  if(!m.near)return
  m.arch(sash,x,y,z+.09,r*.93,r*.93,r*.09,.07,11,lower)
  m.arch(trim,x,y,z+.17,r*1.02,r*1.02,.12,.17,12,lower)
  m.box(trim,x,b-.10,z+.067,w+.55,.19,.4,'b')
  if(!rich)return
  for(const dir of [-1,1]){
    m.box(sash,x+dir*r*.355,b+h*.481,z+.062,.064,h*.92,.074,'btd')
    m.box(trim,x+dir*(r+.085),y,z+.13,.34,.105,.36,'b')
  }
  for(const f of [.39,.705])m.box(sash,x,b+h*f,z+.096,w,.096,.062,'blrd')
  m.box(trim,x,b+h+.105,z+.12,.255,.33,.29,'b')
}

export function tricolor(m,x,y,z,scale=1,angle=0){
  m.at(x,y,z,angle,()=>{
    const red=0xb72740,blue=0x223c71,white=0xfffdfa
    const n=m.near?18:5
    const P=(u,v)=>[
      u*scale*1.5,-scale*(v+.12*u+.035*sin(u*6.7+v*.8)),
      scale*(.15*sin(u*5.4+.3*v)+.042*sin(u*15+v*.8))*(u+.16)
    ]
    for(let j=0;j<3;j++)for(let i=0;i<n;i++){
      const col=[red,blue,white][j]
      const a=P(i/n,j/3),b=P((i+1)/n,j/3),c=P((i+1)/n,(j+1)/3),d=P(i/n,(j+1)/3)
      m.face(col,d,c,b,a)
      m.face(col,a,b,c,d)
    }
    if(!m.near)return
    // Heraldic crest at flag scale. Red shield, white eagle, gold crown.
    const pt=(u,v,s)=>add(P(.323+u,.49+v),[0,0,s*.018*scale])
    const mark=(color,p,s)=>{
      const l=p.map(([x,y])=>pt(x,y,s))
      for(let j=1;j<l.length-1;j++){
        m.tri(color,l[0],l[j],l[j+1])
        m.tri(color,l[0],l[j+1],l[j])
      }
    }
    for(const s of [-1,1]){
      mark(red,[[-.106,-.128],[.106,-.128],[.097,.13],[0,.25],[-.097,.13]],s)
      mark(0xeac050,[[-.073,-.143],[-.095,-.204],[0,-.267],[.095,-.204],[.073,-.143]],s*1.5)
      for(const k of [-1,1]){
        mark(white,[[0,.187],[k*.082,.128],[k*.086,-.065],[k*.028,-.118],[0,-.04]],s*1.8)
      }
      mark(red,[[-.033,-.023],[.033,-.023],[.033,.07],[0,.114],[-.033,.07]],s*2.5)
    }
  })
}
