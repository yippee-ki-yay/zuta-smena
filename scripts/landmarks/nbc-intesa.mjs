// Banca Intesa, Milentija Popovića 7: ten storeys of blue glass with white
// stone piers on the flat fronts and stepped glass bays at the corners.
import {building,place,walls,curtain,lobby,cornice,text,inset,plant,roof} from './nbc-kit.mjs'
const X=-2130,Z=-180,stone=0xe9e7e0,glass=0x3f97ae,deep=0x1c5d72
export default m=>{
  building(m,X,Z,203161877,p=>{
    const top=35.4,y=9.1,H=(top-y)/8
    m.plan(deep,p,-1.5,top,roof)
    walls(m,p,w=>{
      lobby(m,w,4.2,{glass:0x4f8f92});curtain(m,-w/2,w/2,4.5,1,3.6,{glass:0x2c7f86,band:deep,sill:.3})
      cornice(m,stone,w,8.1,.95,w>12?1.5:.5)
      if(w<1)return m.wall(stone,0,(y+top)/2,.05,w,top-y)
      curtain(m,-w/2,w/2,y,8,H,{glass,band:deep,sill:.55,bay:1.7,split:1,frame:0x7fb4bd})
      if(w>20){
        for(const [a,b] of [[0,.15],[.24,.31],[.4,.6],[.69,.76],[.85,1]])m.box(stone,w*((a+b)/2-.5),(y+top)/2,.16,w*(b-a),top-y,.32,'b')
        if(m.near)for(let f=1;f<8;f++)for(const u of [-.42,0,.42])m.wall(0xc9c7c0,w*u,y+f*H,.33,w*(u?.15:.2),.04)
        for(const u of [-.42,-.14,.14,.42])m.box(stone,w*u,4,.6,.7,8.2,1,'btd')
      }else if(w>2.4)m.box(stone,-w/2+.16,(y+top)/2,.08,.32,top-y,.2,'b')
      cornice(m,stone,w,top-.35,.95,.55)
    })
    // The sign stands above the front on Milentija Popovića.
    walls(m,p,(w,i)=>{
      if(i!==7&&w<20||w<20)return
      m.box(0xf2f2ee,0,top+1.7,-.6,11.6,1.9,.3,'d')
      text(m,0x1f6b45,'BANCA INTESA',.6,top+1.7,-.43,9.2,1.05)
      m.wall(0x1f6b45,-4.9,top+1.7,-.43,1.05,1.05);m.wall(0xe07b2c,-4.9,top+1.55,-.4,.7,.3)
    })
    plant(m,-19,top,-18,15,9,2.6)
    // White flags beside the entrance on Bulevar Zorana Đinđića.
    for(let k=0;k<3;k++){const x=-55+k*1.5,z=10-k*2.4;m.rod(0xd9dcdc,[x,0,z],[x,8,z],.06,6);for(const s of [0,Math.PI])m.at(x,0,z,s+.9,()=>m.finish('canvas',()=>m.face(0xf1f1ed,s?[-1.3,3,0]:[.05,3,0],s?[-.05,3,0]:[1.3,3,0],s?[-.05,7.8,0]:[1.3,7.8,0],s?[-1.3,7.8,0]:[.05,7.8,0])))}
  })
  // Flower bed in the wide median of Bulevar Zorana Đinđića.
  const P=place(m,X,Z),bx=-2205.8,bz=-134.7
  m.at(bx-X,P.level(bx,bz),bz-Z,.571,()=>{
    const n=m.near?14:6,half=13,d=t=>1.75*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(t),5)))
    for(let i=0;i<n;i++){
      const a=-1+2*i/n,b=-1+2*(i+1)/n,x=a*half,q=b*half,A=d(a),B=d(b),tone=[0xb5503c,0x9c3f45,0xc58a3c][i%3]
      m.finish('flowers',()=>m.face(tone,[x,.2,A],[q,.2,B],[q,.34,0],[x,.34,0]))
      m.finish('flowers',()=>m.face(tone,[x,.34,0],[q,.34,0],[q,.2,-B],[x,.2,-A]))
      m.face(0x4a3d2e,[x,-.12,A+.12],[q,-.12,B+.12],[q,.2,B],[x,.2,A]);m.face(0x4a3d2e,[q,-.12,-B-.12],[x,-.12,-A-.12],[x,.2,-A],[q,.2,-B])
    }
  })
  building(m,X,Z,166810218,p=>{
    m.plan(0x16393c,p,-1.5,7.1,0x9ca09f)
    walls(m,p,w=>{
      curtain(m,-w/2,w/2,.35,1,6.5,{glass:0x2f7470,band:0x16393c,sill:.2,bay:2.4,split:1,frame:0x24464a})
      if(w<14)return
      // Slim white posts carry the edge of the roof.
      const n=Math.round(w/7)
      for(let i=0;i<=n;i++)m.box(0xe8e9e6,w*(i/n-.5),3.6,1,.24,7.2,.24,'td')
      m.wall(0x0f2b2e,0,1.5,.12,3.4,2.8)
    })
    m.plan(0xebece9,inset(p,-1.5),7.1,7.85,0xc9cbc8)
    if(m.near)walls(m,inset(p,-1.5),w=>{for(let i=0;i<w/1.2;i++)m.box(0x9a9e9e,-w/2+.6+i*1.2,7.45,.03,.5,.36,.06,'b')})
  })
}
