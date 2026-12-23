// The two courtyard houses at 123. The eight L-shaped ways meet at their
// end walls. Preserve the central gardens and the break between the houses.
import {atSite,record,edges,roof,wall,glass,pane,shop,canopy,hedge,bone,grey,frame,slate,shell,white,sides} from './blok30-kit.mjs'
import {apartments,plinth,lobby,eyebrow,services} from './pupin-residential.mjs'

const ids=[418136850,418136851,418136848,418136849,486618172,486618173,486618174,486618175]
const plaster=0xd0c9b8,render=0xbeb9a8,terra=0x915840,balustrade=0x8f8b80

function section(m,b,i,w,entry,y,j){
  const outer=w>25
  const base=y+3.782,h=y+21.617,pitch=(h-base)/6
  const entrance=b.doors.some(t=>t[0]===i)
  wall(m,w,b.low-.835,h-.068,outer?plaster:render)
  plinth(m,0,w,b.low-.826,base,0x877f73)
  if(b.address==='123'&&i===0){
    m.at(0,0,.229,0,()=>shop(m,4.274,8.116,'Floris',0x325952,white,'retail',5))
  }
  if(entrance){
    lobby(m,entry,3.719,b.address)
    canopy(m,entry,base-.644,.169,4.291,1.243)
    for(const s of sides)hedge(m,entry+3.59*s,.441,2.153)
  }
  const n=outer?6:3,span=(w-.786)/n
  for(let k=0;k<n;k++){
    const x=(k+.5-.5*n)*span
    const loggia=outer&&(k===1||k===4)
    const landing=!outer&&k===1
    apartments(m,x,span*(loggia?.912:landing?.438:.702),base,pitch,6,loggia?'loggia':landing?'service':'rooms')
    if(landing){
      for(const s of sides)m.box(terra,x+s*span*.349,(base+h)*.5,.141,.666,h-base,.36,'btd')
    }
    if(loggia){
      for(const s of sides)m.box(sides[j%2]===s?bone:render,x+s*span*.47,(base+h)*.5,.466,.172,h-base,1.122,'btd')
    }
    if(!m.near)continue
    m.wall(balustrade,x-span*.5,(base+h)*.5,.071,.044,h-base)
    if(!loggia)for(let j=1;j<6;j++)m.wall(0xb0a697,x,base+j*pitch,.207,span-.229,.055)
  }
  eyebrow(m,w,h-.056,.498,.613,render)
  eyebrow(m,w,base-.085,.335,.627,balustrade)
  if(m.near&&outer){
    for(const s of sides){
      const u=s*(w*.5-.194)
      m.box(render,u,(h+base)*.5,.215,.404,h-base,.582,'btd')
      m.wall(0x988978,u,(h+base)*.5,.548,.076,h-base)
    }
  }
}
export default function build(m){
  atSite(m,-3833.6,-968,()=>{
    const pieces=ids.map(id=>record(m,id))
    const same=new Set()
    const key=(a,b)=>a.join(',')+'/'+b.join(',')
    for(const b of pieces)b.p.forEach((a,i)=>same.add(key(a,b.p[(i+1)%b.p.length])))
    const y=pieces.reduce((s,b)=>s+b.level/pieces.length,0)
    pieces.forEach((b,j)=>{
      roof(m,b,y+21.617)
      let top=false
      edges(m,b,(i,w,x)=>{
        if(same.has(key(b.p[(i+1)%b.p.length],b.p[i])))return
        section(m,b,i,w,x,y,j)
        if(w>24&&!top){
          services(m,0,y+21.614,-6.732,6.136,0,j)
          top=true
        }
      })
    })
  })
}
