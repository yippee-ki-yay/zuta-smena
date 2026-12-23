// Continuous southern slab of Blok 30. Eleven addresses share a single
// cornice and party walls. Do not treat each roof-height estimate in the
// city tiles as another penthouse. P+10+Pk per the architecture survey.
import {atSite,record,edges,wall,roof,glass,shop,bone,shell,grey,frame,red,white,sides} from './pupin-kit.mjs'
import {cast,weather,apartments,rib,eyebrow,plinth,lobby,services} from './pupin-residential.mjs'

const row=[723581071,200282833,723581072,723581073,723581074,723581075,723581076,723581077,723581078,723581079,723581080]
const counters={
  '100':['MAXI GO',0xba3030,white,'retail',11.21],
  '92':['Dr Papić',0x246678,white,'retail',7.812],
  '80':['ПОШТА   11179',0xf2bd3d,0x203c68,'bank',9.207]
}
function arcade(m,b,i,w,entry,y){
  const counter=b.shops.find(p=>p[0]===i)
  if(counter){
    const [name,paint,letter,kind,size]=counters[b.address]
    const gap=(w-size)*.5
    const u=Math.max(-gap,Math.min(gap,(.5-counter[1]*.001)*w))
    for(const s of sides){
      const p=u+s*size*.5
      const d=w*.5-s*p
      if(d>.754)plinth(m,p+s*d*.5,d,b.low-.98,y)
    }
    shop(m,u,size,name,paint,letter,kind,+b.address)
  }else plinth(m,0,w,b.low-.98,y)
  if(b.doors.some(t=>t[0]===i)){
    lobby(m,entry,3.984,b.address)
    for(const s of sides)rib(m,entry+s*2.28,b.low-.966,y,.375,.637,shell)
  }
  eyebrow(m,w,y-.256,.613,.916)
}

function facade(m,b,i,w,entry,y,h){
  const end=i===0||i===2
  wall(m,w,b.low-.985,h-.071,cast)
  arcade(m,b,i,w,entry,y)
  const deck=h-2.937,step=(deck-y)/10
  const n=end?3:w>25?6:5
  const pitch=(w-.992)/n
  const lateral=i===1?-1:1
  for(let k=0;k<n;k++){
    const u=(k+.5-n*.5)*pitch
    const pier=k===0||k===n-1
    const central=k===Math.floor(n*.5)
    const style=end?'service':k===1||n===6&&k===4?'loggia':central&&i===1?'rooms':'ribbon'
    const width=pitch*(end?.443:style==='loggia'?.924:pier?.733:.824)
    apartments(m,u,width,y,step,10,style)
    if(style==='loggia'){
      for(const s of sides)rib(m,u+s*(width*.5+.073),y,deck,.146,1.045,weather)
    }else{
      const shade=central?cast:shell
      const side=(pitch-width)*.5
      for(const s of sides)rib(m,u+s*(pitch+width)*.25,y,deck,side-.05,central?.278:.209,shade)
    }
    if(!m.near)continue
    for(let j=1;j<10;j++)m.wall(0x9d9789,u,y+step*j,.239,pitch-.102,.038)
  }
  for(const s of sides){
    rib(m,s*(w*.5-.234),y,deck,.443,.595,weather)
    if(!end&&m.near){
      // Fluted edges of the lifts on the party walls.
      const a=s*(w*.5-.13)
      m.wall(0x827c71,a,(y+deck)*.5,.625,.092,deck-y)
      for(let j=0;j<10;j++)m.wall(grey,a-s*.22,y+step*j,.659,.389,.081)
    }
  }
  eyebrow(m,w,deck-.066,.647,1.287,0xafa998)
  glass(m,0,deck+1.303,.055,w-.933,1.869,0x4b575b)
  if(m.near){
    for(let i=1;i<2*n;i++)m.wall(bone,w*(i/(2*n)-.5),deck+1.266,.131,.127,1.845)
    m.wall(grey,0,deck+.863,.156,w-.922,.064)
    for(const s of sides)rib(m,s*(w*.5-.606),deck,h,1.172,.383)
    const x=w*.245*lateral
    m.box(shell,x,deck+1.66,.312,w*.197,3.347,.834,'bd')
    m.box(weather,x,h+.464,.292,w*.205,.181,.897,'b')
  }
  eyebrow(m,w,h-.336,.685,.788,shell)
}

export default function build(m){
  atSite(m,-3389.1,-1001.4,()=>{
    const pieces=row.map(id=>record(m,id))
    const datum=pieces.reduce((s,b)=>s+b.level/pieces.length,0)
    const h=datum+36.44
    const y=datum+4.198
    pieces.forEach((b,j)=>{
      roof(m,b,h)
      edges(m,b,(i,w,entry)=>{
        // Exactly coincident party walls are internal to the run.
        if((i===0&&j!==0)||(i===2&&j!==pieces.length-1))return
        facade(m,b,i,w,entry,y,h)
      })
      const [x,z]=b.p[0],[u,v]=b.p[2]
      const yaw=Math.atan2(b.p[3][1]-z,b.p[3][0]-x)
      m.at((x+u)*.5,0,(z+v)*.5,yaw,()=>{
        const span=Math.hypot(u-x,v-z)
        services(m,0,h,0,span*.377,0,j+1)
        for(const s of sides){
          const u=s*span*.267
          m.box(weather,u,h+.812,0,.396,1.672,13.872,'d')
          if(m.near){
            m.box(grey,u,h+1.67,0,.474,.114,14.094,'d')
            m.box(shell,u,h+.716,s*6.602,.94,1.457,1.372,'d')
          }
        }
      })
    })
  })
}
