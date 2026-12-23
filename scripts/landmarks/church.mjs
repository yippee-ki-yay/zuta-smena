import {cos,sin,pi,tau,tint} from './kit.mjs'

export function cross(m,x,y,z,h,metal=0xf3c15c) {
  const r=h*.037
  m.box(metal,x,y+h*.476,z,r*2,h*.954,r*2)
  m.box(metal,x,y+h*.651,z,h*.509,r*2,r*2)
  if(!m.near)return
  const bright=tint(metal,1.38)
  for(const s of [-1,1]){
    m.box(bright,x+s*r*.957,y+h*.51,z,r*.28,h*.876,r*2.069)
    m.box(bright,x,y+h*.651+s*r*.938,z,h*.524,r*.241,r*2.069)
    m.ball(metal,x+s*h*.272,y+h*.651,z,1.104*r,1.104*r,1.104*r,6,4)
  }
  m.ball(metal,x,y+h*.956,z,1.16*r,1.16*r,1.16*r,7,4)
  m.ball(metal,x,y+h*.041,z,2.16*r,1.961*r,2.16*r,8,4)
}
export function rose(m,x,y,z,r,stone,glass,petals=12) {
  m.at(x,y,z,0,()=>{
    m.reflect(()=>m.archFill(glass,0,0,.031,r,r,16))
    m.reflect(()=>m.archFill(glass,0,.016,.031,-r,-r,16))
    if(!m.near)return
    m.arch(stone,0,0,.177,r,r,.113*r,.191,24,0,0,tau)
    m.arch(tint(stone,.79),0,0,.114,r*.872,r*.872,.083*r,.087,24,0,0,tau)
    m.arch(stone,0,0,.126,r*.46,r*.46,.082*r,.082,24,0,0,tau)
    for(let i=0;i<petals;i++){
      const a=tau*i/petals
      m.rod(stone,[r*.492*sin(a),r*.492*cos(a),.109],[r*.891*sin(a),r*.891*cos(a),.109],r*.025,4)
    }
    m.box(stone,0,0,.109,.918*r,.061*r,.052)
    m.box(stone,0,0,.109,.061*r,.918*r,.052)
  })
}
export function barrel(m,x,y,z,r,h,d,col,roof,moulding){
  m.at(x,y,z,0,()=>{
    const n=m.near?24:12
    m.archFill(col,0,0,0,r,h,n)
    const p=(i,z)=>[r*cos(pi*i/n),h*sin(pi*i/n),z]
    for(let i=0;i<n;i++){
      m.face(roof,p(i,0),p(i+1,0),p(i+1,-d),p(i,-d))
    }
    m.arch(moulding,0,0,.217,r-.208,h-.208,.432,.458,n)
    if(m.near){
      m.arch(tint(moulding,.73),0,0,.116,r-.368,h-.368,.141,.176,n)
      m.arch(tint(moulding,1.4),0,0,.289,r-.065,h-.065,.074,.148,n)
      for(let i=1;i<6;i++)m.arch(tint(roof,.89),0,0,-i*d/6,r,h,.066,.069,n)
    }
  })
}
export function litWindow(m,x,b,z,w,h,trim,glass,ornate=true) {
  const R=w/2,y=b+h-R
  m.reflect(()=>m.archFill(glass,x,y,z+.062,R,R,m.near?9:4,h-R))
  if(!m.near)return
  m.arch(trim,x,y,z+.196,R,R,.137,.181,9,h-R)
  m.box(trim,x,b-.079,z+.142,w+.463,.169,.369,'b')
  if(!ornate)return
  m.arch(tint(trim,.82),x,y,z+.102,R*.866,R*.866,R*.103,.068,9,h-R)
  m.wall(0x74695a,x,b+h*.427,z+.09,w*.058,h*.824)
  for(let j=0;j<4;j++)m.wall(0x756851,x,b+h*(.154+j*.218),z+.09,w*.889,.052)
}
export function mosaic(m,x,b,z,r,background=0x927139,robe=0x77352d) {
  // Simple coloured tessera-like shapes on a gilded lunette.
  m.archFill(background,x,b+r,z,r,r,12,r)
  if(!m.near)return
  m.at(x,b,z+.071,0,()=>{
    m.ball(0xeec364,0,r*1.247,.014,r*.54,r*.548,.034,12,6)
    m.ball(0x544134,0,r*1.208,.023,r*.321,r*.454,.069,9,5)
    m.ball(0xc69b6e,0,r*1.212,.044,r*.221,r*.269,.068,8,5)
    m.archFill(robe,0,.26*r,.064,r*.763,r*.639,12,.26*r)
    m.archFill(0x384650,-.171*r,.16*r,.099,r*.44,r*.584,10,.21*r)
    m.box(0xab7a40,r*.227,.358*r,.123,r*.473,r*.492,.066)
    m.wall(0xe2c181,r*.224,.364*r,.161,r*.298,r*.042)
    m.wall(0xe2c181,r*.224,.344*r,.163,r*.042,r*.324)
  })
}
