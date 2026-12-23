// Mije Kovačevića 11. Two separate street entrances, the narrower school
// wing turned towards the junction and a chapel in the inner court.
import { range, pi, sin } from './kit.mjs'
import { sign } from './lettering.mjs'
import { edge, level, skin, glass, plate, steps } from './istok-kit.mjs'

const site=[2522,-665]
const seminary=[[-29,8.9],[-16.1,4.2],[-9.2,26.3],[-5.9,27],[8.5,8.4],[19.1,16.7],
  [-3.1,43.8],[-6.9,40.8],[-10.3,43.3],[-13,39.6],[-18.2,41]]
const faculty=[[-35.9,2.3],[-.1,-41.4],[40,-8.8],[19.1,16.7],[8.5,8.4],[12.6,3.2],
  [11.1,-9.9],[-15.8,-6.9],[-24,3.5],[-22.6,6.6],[-29,8.9]]
const chapel=[[-15.8,-6.9],[11.1,-9.9],[11.9,-2.9],[9.7,-2.6],[10,-.1],[1,1],[.8,-.4],[-14.9,1.4]]
const sandstone=0xd5c7b0,limestone=0xe1d6c3,white=0xdfddd2,dark=0x39322e,copper=0x61756e
const terra=0xa6533c,red=0xca765b,brick=0xe8c4a5,bronze=0xca9946,shadow=0x633828

function cross(m,x,y,z,size) {
  m.box(bronze,x,y,z,size*.083,size,size*.093)
  m.box(bronze,x,y+.121*size,z,size*.63,size*.091,size*.088)
  for(const s of [-1,1]){
    m.ball(bronze,x+s*.32*size,y+.121*size,z,.072*size,.072*size,.072*size,6,3)
    m.ball(bronze,x,y+s*.49*size,z,.071*size,.071*size,.071*size,6,3)
  }
}

function lattice(m,x,y,w,h,z=.061) {
  m.wall(0x5d3228,x,y,z,w,h)
  const cols=Math.max(1,Math.round(w/.37)),rows=Math.max(1,Math.round(h/.335))
  const dw=w/cols,dh=h/rows
  for(let i=0;i<rows;i++){
    const v=y-h/2+dh*(i+.5)
    m.wall(m.shade(terra,.08),x,v+dh*.42,z+.034,w,dh*.48)
    for(let j=0;j<cols;j++){
      const u=x-w/2+dw*(j+(i%2?.31:.7))
      m.wall(m.shade(red,.102),u,v,z+.048,dw*.53,dh*.49)
    }
  }
}

function windows(m,w,front,school) {
  const n=Math.max(1,Math.round((w-1)/3.39))
  const pitch=(w-1)/n
  const archX=front?w*(.5-(school?.541:.512)):0
  const h=school?1.93:2.21, base=school?3.79:3.44
  range(n,-(n-1)*pitch/2,(n-1)*pitch/2,(x,i)=>{
    if(front&&Math.abs(x-archX)<5.24)return
    const grille=front&&(i===1||i===n-2)
    const width=Math.min(2.36,pitch*.71)
    for(let k=0;k<3;k++){
      const y=base+3.802*k
      if(grille&&k!==0){
        if(m.near)lattice(m,x,y,width,h+.72)
        else m.wall(shadow,x,y,.046,width,h+.78)
        continue
      }
      if(!m.near){
        m.wall(0x655951,x,y,.053,width,h)
        continue
      }
      m.wall(0x542d24,x,y,.041,width+.27,h+.26)
      m.wall(white,x,y,.082,width,h)
      const pane=()=>m.wall(m.shade(0x415560,.196),x,y,.119,width-.164,h-.163)
      if(m.random()<.183)m.lit(()=>m.wall(m.shade(0xab8156,.138),x,y,.119,width-.164,h-.163))
      else glass(m,pane)
      m.wall(white,x,y,.148,.079,h-.054)
      m.wall(white,x,y+.526,.155,width-.034,.076)
      if(front||w<40){
        m.box(0xb5a68e,x,y-h*.5-.073,.132,width+.37,.129,.303,'b')
        m.wall(0xac644c,x,y+h*.5+.164,.091,width+.32,.211)
      }
      if(k===0&&!school&&!front&&level(m,site,x)<-.67){
        m.wall(shadow,x,.437,.06,width,.918)
        m.reflect(()=>m.wall(0x313e45,x,.437,.104,width-.12,.828))
        m.wall(0xb3aaa0,x,.437,.135,.062,.828)
      }
    }
  })
}

function entrance(m,x,school) {
  const y=school?2.09:1.19
  m.at(x,0,0,0,()=>{
    skin(m,()=>m.box(m.near?0xe8bc9b:terra,0,6.443,.292,8.35,18.11,.922,'b'))
    m.box(copper,0,15.57,.353,8.74,.31,1.13,'b')
    m.archFill(dark,0,y+2.65,.821,1.84,1.57,12,3.08)
    m.arch(sandstone,0,y+2.65,1.05,1.86,1.63,.336,.253,12,2.65)
    if(!m.near)return
    steps(m,site,7.68,y,4.41,2.37)
    m.archFill(0x6c4030,0,y+2.476,.862,1.587,1.316,17,2.477)
    m.archFill(0x49362a,0,y+2.59,.91,1.49,1.11,16)
    m.lit(()=>m.archFill(0xb78041,0,y+2.63,.956,1.399,1.007,16))
    for(let j=1;j<8;j++){
      const a=pi*j/8
      m.rod(0x593c29,[0,y+2.61,.98],[1.432*Math.cos(a),y+2.61+1.055*sin(a),.98],.039,4)
    }
    m.box(0x452d22,0,y+2.524,.912,3.211,.159,.176,'b')
    for(const s of [-1,1]){
      m.box(0x623b2a,s*.792,y+1.241,.921,1.542,2.495,.142,'b')
      for(const u of [.42,1.134]){
        for(const [v,h] of [[.471,.604],[1.61,1.318]]){
          m.wall(0x39231c,s*u,y+v,1.008,.586,h)
          m.wall(0x85503a,s*u,y+v,1.031,.499,h-.109)
        }
      }
      m.rod(bronze,[s*.196,y+.891,1.109],[s*.196,y+1.487,1.109],.038,6)
      for(const v of [.891,1.487])m.rod(bronze,[s*.196,y+v,.986],[s*.196,y+v,1.116],.049,6)
      // Polished stone columns and cushion capitals in front of the doors.
      m.lathe(limestone,s*2.27,y,1.33,[[.425,0],[.425,.28],[.338,.34],[.287,.421],
        [.265,2.733],[.336,2.803],[.394,2.914],[.394,3.072],[.308,3.197]],10)
      m.box(sandstone,s*2.27,y+3.221,1.33,.913,.204,.907,'b')
      m.box(0xc8b8a0,s*3.395,y+.017,2.29,.751,1.246,3.671,'b')
      m.box(limestone,s*3.395,y+.673,2.29,.812,.139,3.712,'b')
      m.box(0x544532,s*2.946,y+2.09,.913,.309,.718,.34,'b')
      m.lit(()=>m.wall(0xf6d99b,s*2.946,y+2.09,1.105,.204,.552))
    }
    m.arch(sandstone,0,y+3.236,1.84,2.268,1.49,.32,.991,19)
    m.arch(limestone,0,y+3.236,1.917,2.562,1.759,.107,.12,19)
    plate(m,'11',-3.55,y+2.36,.833)
    m.box(0xb39362,3.601,y+1.826,.796,.769,1.06,.12,'b')
    range(7,y+1.584,y+2.033,v=>m.wall(0x61472d,3.601,v,.882,.514,.036))
    const legend=school?'БОГОСЛОВИЈА СВЕТОГ САВЕ':'ПРАВОСЛАВНИ БОГОСЛОВСКИ ФАКУЛТЕТ'
    const size=school?.341:.267
    const y0=y+5.671
    m.box(0x6d362b,0,y0,.852,9.925,.873,.306,'b')
    m.box(sandstone,0,y0+.471,.867,10.01,.107,.453,'b')
    // The kit has no Cyrillic Ф. Add the vertical through its oval.
    m.lit(()=>{
      sign(m,0xbfa58a,legend.replace('Ф','О'),0,y0-size/2,1.051,size,.154,0,1.064)
      if(!school)m.wall(0xbfa58a,(legend.indexOf('Ф')-(legend.length-1)/2)*1.064*size,y0,1.072,.041,.383)
    })
    for(let k=0;k<3;k++){
      const u=1.29*(k-1)
      const h=school?8.73:7.91
      m.lit(()=>m.archFill(k===1?0x846043:0x604a35,u,12.54,.828,.464,.674,9,12.54-h))
      m.arch(sandstone,u,12.54,.922,.464,.674,.121,.11,10,12.54-h)
      m.wall(0x5d4430,u,(12.94+h)/2,.958,.061,12.94-h)
      for(const v of [9.91,11.43,12.54])m.wall(0x5d4430,u,v,.952,.941,.063)
    }
    for(const s of [-1,1]){
      lattice(m,3.186*s,11.12,1.147,4.04,.808)
      m.box(sandstone,s*3.894,10.953,.804,.098,6.27,.176,'b')
    }
    m.box(sandstone,0,13.831,.817,7.934,.128,.206,'b')
    cross(m,0,14.663,.981,1.16)
    garden(m)
  })
}

function garden(m) {
  // The approach descends from the raised portal to the pavement. Follow
  // the same changing terrain used at runtime instead of a flat plinth.
  const p=(x,z,y=.054)=>[x,level(m,site,x,z)+y,z]
  for(let j=0;j<8;j++){
    const z=3.96+j*.816
    m.face(m.shade(0xb5b0a5,.058),p(-1.92,z+.816),p(1.92,z+.816),p(1.92,z),p(-1.92,z))
    m.face(0x8c8984,p(-1.92,z,.067),p(1.92,z,.067),p(1.92,z-.031,.067),p(-1.92,z-.031,.067))
  }
  for(const s of [-1,1]){
    range(11,4.51,9.86,(z,i)=>{
      const x=s*2.511,h=level(m,site,x,z)
      m.box(0x928d84,x,h-.083,z,1.074,.57,.571,'d')
      m.ball(m.shade(0x496131,.117),x,h+.361,z,.459,.422+(i%2)*.089,.531,6,3)
      if(i%2===0)m.ball(m.shade(0x5c7535,.131),x,h+.532,z,.364,.397,.383,5,3)
    })
    const x=s*4.404,z=4.522,h=level(m,site,x,z)
    m.drum(0xbdab94,x,h+.25,z,.361,.746,9,.529)
    m.drum(0xc7b299,x,h+.632,z,.57,.111,9)
    m.ball(0x445934,x,h+.79,z,.531,.29,.52,8,4)
    for(let k=0;k<6;k++){
      const a=k*pi/3
      m.ball(k%2?0xbf4439:0xf59463,x+.33*sin(a),h+.986,z+.33*Math.cos(a),.112,.088,.112,5,3)
    }
  }
}

function block(m,school) {
  const plan=school?seminary:faculty
  const h=school?14.7:14.8, street=school?5:2
  skin(m,()=>m.plan(m.near?brick:terra,plan,-3.425,h,copper))
  plan.forEach((_,i)=>{
    if((school&&[0,4].includes(i))||(!school&&[3,9].includes(i)))return
    edge(m,plan,i,w=>{
      const z=school?1.66:1.129
      if(m.near){
        m.box(0x978d81,0,z/2-1.692,.024,w,z+3.4,.131,'btd')
        m.box(0xbaafa1,0,z,.085,w,.146,.219,'b')
        m.box(0x98472f,0,h-.71,.091,w,.759,.252,'b')
        m.box(copper,0,h-.146,.145,w+.233,.299,.357,'b')
        for(const y of [5.63,9.43])m.wall(0xc57251,0,y,.068,w,.14)
      }
      if(!school&&i===6)return
      if(school&&i>=6&&i<=9){
        if(m.near) for(const y of [3.84,7.64,11.44])lattice(m,0,y,w*.721,2.23)
        return
      }
      if(i===street)entrance(m,w*(.5-(school?.541:.512)),school)
      if(w>4)windows(m,w,i===street,school)
    })
  })
}

export default function bogoslovija(m) {
  block(m,true)
  block(m,false)
  skin(m,()=>m.plan(m.near?brick:terra,chapel,-2.71,11.47,copper))
  m.at(-2.14,0,-4.664,-.112,()=>{
    m.box(copper,0,11.638,0,24.79,.381,7.231)
    if(!m.near)return
    range(7,-9.54,9.54,x=>{
      m.archFill(0x5e4134,x,8.32,4.274,.654,1.01,8,3.217)
      m.arch(sandstone,x,8.32,4.384,.661,1.04,.149,.165,8,3.217)
    })
    cross(m,6.2,13.13,1.5,2.73)
  })
}
