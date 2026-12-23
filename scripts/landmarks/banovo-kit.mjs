// Storefront details for Požeška. Source coordinates remain in the local
// projected OSM frame. The registry centres each asset on the terrain.
import {sign} from './lettering.mjs'
import {relative} from './ground.mjs'
import {tint} from './kit.mjs'

export function parcel(m,cx,cz,p,q,draw){
  const a=Math.atan2(q[1]-p[1],q[0]-p[0]),c=Math.cos(a),s=Math.sin(a)
  const map=([x,z])=>[(x-p[0])*c+(z-p[1])*s,(z-p[1])*c-(x-p[0])*s]
  const grade=(x,z)=>relative(p[0]+c*x-s*z,p[1]+s*x+c*z,...p)
  m.at(p[0]-cx,relative(...p,cx,cz),p[1]-cz,a,()=>draw(map,grade))
}

export function edge(m,[x,z],[u,v],draw){
  const len=Math.hypot(x-u,z-v)
  m.at(x,0,z,Math.atan2(v-z,u-x),()=>draw(len))
}

export function ribbon(m,col,x,y,z,w,h,panes,frame=0x31363b,rail=.7){
  // Keep enough vertex density on long strips for the skylight bake.
  m.reflect(()=>m.wall(col,x,y,z,w,h,m.near?panes:1))
  if(!m.near)return
  const left=x-w/2
  for(let i=0;i<=panes;i++){
    const t=left+w*i/panes
    if(i===0||i===panes||i%4===0)m.box(frame,t,y,z+.027,.068,h,.087,'bt')
    else m.wall(frame,t,y,z+.045,.06,h)
    if(i===panes)continue
    const tone=tint(0x68747d,m.random()*.42+.7)
    m.wall(tone,t+w/(2*panes),y+h*.468,z+.017,w/panes,.052)
  }
  if(rail)m.wall(frame,x,y+h*(rail-.5),z+.052,w,.068)
  for(const s of [-1,1])m.box(frame,x,y+s*h/2,z+.032,w+.065,.072,.116,'b')
}

export function entrance(m,x,y,z,w=2.56,h=2.48,frame=0xa7aaa5){
  m.reflect(()=>m.wall(0x24333e,x,y+h/2,z,w,h))
  if(!m.near)return
  for(const u of [-1,0,1])m.box(frame,x+u*(w/2-.04),y+h/2,z+.042,.08,h,.124,'bt')
  m.box(frame,x,y+h,z+.06,w,.145,.157,'b')
  m.box(0x5a5a5c,x,y+.07,z+.04,w,.14,.09,'bd')
  m.wall(0xb9b6a7,x,y+1.06,z+.076,w,.034)
  for(const s of [-1,1]){
    m.box(0xe3d8bd,x+s*.159,y+1.08,z+.152,.038,.77,.064)
    m.wall(0xd5d0be,x+s*w*.284,y+1.543,z+.075,.188,.275)
    m.wall(0x616571,x+s*w*.284,y+1.584,z+.084,.141,.044)
  }
  m.box(0xaba5a0,x,y+.036,z+.22,w+.23,.072,.52,'bd')
}

// Polylines on the face of a sign, with the same stroke joins as lettering.mjs.
export function line(m,col,pts,x,y,z,scale,weight){
  let [u,v]=pts[0]
  for(const [s,t] of pts.slice(1)){
    const dx=s-u,dy=t-v,k=weight*.5/Math.hypot(dx,dy)
    const corner=(a,b,p,q)=>[x+scale*(a+k*(q*dy+p*.58*dx)),y+scale*(b+k*(-q*dx+p*.58*dy)),z]
    m.face(col,corner(u,v,-1,1),corner(s,t,1,1),corner(s,t,1,-1),corner(u,v,-1,-1))
    u=s;v=t
  }
}

export function word(m,col,name,x,y,z,h,weight=.143,pitch=1.08){
  const extra={
    D:[[.02,0],[.02,1],[.39,1],[.578,.95],[.685,.799],[.722,.581],[.701,.324],[.612,.126],[.454,.029],[.02,0]],
    Y:[[.009,.99],[.369,.487],[.751,.99]],
    'Ć':[[.286,1.2],[.492,1.367]],
    'Š':[[.177,1.332],[.383,1.179],[.587,1.332]],
  }
  const plain=name.replaceAll('D',' ').replaceAll('Y',' ').replaceAll('Ć','C').replaceAll('Š','S')
  // A narrow capital I needs less tracking on either side.
  const trim=[...name].reduce((len,c)=>len+(c==='I'?.424:0),0)
  const position=i=>x+h*(pitch*(i-(name.length-1)/2)+trim*.5-
    (name.slice(0,i).split('I').length-1)*.424-(name[i]==='I'?.212:0))
  for(let i=0;i<plain.length;i++)if(plain[i]!==' ')sign(m,col,plain[i],position(i),y,z,h,weight)
  for(let i=0;i<name.length;i++){
    const ch=name[i],points=extra[ch]
    if(!points)continue
    const u=position(i)-.39*h
    line(m,col,points,u,y,z,h,weight)
    if(ch==='Y')line(m,col,[[.369,.487],[.369,0]],u,y,z,h,weight)
  }
}

export function lightbox(m,x,y,z,w,h,panel,label,ink=0xece7d7,scale=.56){
  m.box(panel,x,y,z,w,h,.167,'b')
  if(!m.near)return
  const em=Math.min(h*scale,w*.89/(label.length*1.08))
  m.lit(()=>word(m,ink,label,x,y-em/2,z+.109,em))
}

export function plant(m,x,y,z,w,a=0){
  m.at(x,y,z,a,()=>{
    m.box(0x7d7a74,0,.228,0,w,.456,.76,'d')
    m.box(0x4a4c38,0,.46,0,w-.114,.08,.64)
    const n=Math.max(1,Math.floor(w*1.31))
    for(let i=0;i<n;i++){
      const h=.245+m.random()*.31
      m.lathe(m.shade(0x54693b,.27),w*((i+.5)/n-.5),.478,.03,[[.29,0],[.37,h*.57],[.23,h],[0,h+.046]],m.near?6:4)
    }
  })
}
