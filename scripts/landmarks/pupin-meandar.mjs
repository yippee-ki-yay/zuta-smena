// Six offset entrances of the low Meandar. The western portals face the
// Mercator across Bulevar umetnosti. Odd/even pieces touch for just one bay.
import {atSite,record,edges,heightAt,wall,roof,glass,shop,bone,shell,slate,white,red,sides} from './pupin-kit.mjs'
import {cast,weather,apartments,rib,eyebrow,plinth,lobby,services} from './pupin-residential.mjs'
const ids=[200282844,200282854,200282861,200282842,200282856,200282838]

function bridge(m,x,y,width){
  // Raised red handrail on a cantilever. Keep the low stairs and stoop tight
  // to the mapped entrance, inside the earthen bank along this public path.
  m.box(weather,x,y,.863,width,.257,1.852,'b')
  if(!m.near)return
  const z=1.758,l=x-width*.5,r=x+width*.5
  m.box(shell,x,y+.316,z,width,.624,.156,'bd')
  m.box(red,x,y+.993,z,width,.079,.109)
  for(let j=0;j<5;j++)m.box(red,l+j*(r-l)*.25,y+.805,z,.062,.422,.066)
  for(const s of sides)m.box(shell,x+s*(width*.5-.097),y+.311,z*.5,.189,.59,z,'bf')
}
function terrace(m,w,h,offset){
  const section=w*.715
  const center=offset*(w-section)*.425
  m.box(cast,center,h+1.259,-3.493,section,2.537,4.833,'d')
  glass(m,center,h+1.141,-1.029,section-.435,1.77)
  m.box(shell,center,h+2.376,-3.301,section+.262,.46,5.442,'d')
  if(!m.near)return
  const n=Math.floor(section/1.346)
  for(let i=0;i<=n;i++)m.wall(bone,center+(i/n-.5)*(section-.484),h+1.176,-.977,.089,1.784)
  const f=center-.13
  m.box(slate,f,h+.949,-.246,section-.519,.053,.066)
  for(let i=0;i<9;i++)m.wall(slate,f+(.125*i-.5)*(section-.519),h+.466,-.225,.056,.943)
  for(const s of sides){
    m.box(shell,center+s*(section*.5-.314),h+1.04,-1.13,.326,2.122,1.926,'d')
    m.box(weather,center+s*(section*.5-.314),h+2.813,-4.859,.739,.625,1.162,'d')
  }
}

function facade(m,b,i,w,entry,h,j){
  const y=b.level+3.998,step=(h-y)/4
  const front=i===0
  const clinic=b.shops.find(p=>p[0]===i)
  if(clinic){
    const cx=(.5-clinic[1]*.001)*w
    plinth(m,0,w,b.low-.878,y)
    m.at(0,0,.214,0,()=>shop(m,cx,13.796,clinic[3],0x246676,white,'retail',5))
  }else plinth(m,0,w,b.low-.878,y)
  if(front){
    lobby(m,entry,4.371,b.address)
    if(m.near){
      const floor=heightAt(m,entry)
      for(const s of sides){
        const x=entry+2.435*s
        m.box(weather,x,floor+.228,.383,.23,.55,.846,'bd')
        m.box(red,x,floor+.928,.383,.067,.067,.845)
        for(const z of [.126,.685])m.box(red,x,floor+.709,z,.054,.419,.059)
      }
    }
  }
  eyebrow(m,w,y-.178,.595,.862)
  const broad=w>=24
  const n=broad?6:5
  const interval=(w-1.023)/n
  for(let k=0;k<n;k++){
    const pos=(k+.5-n*.5)*interval
    const end=k===0||k===n-1
    const style=end?'rooms':k===(j%2?1:n-2)?'loggia':k===2?'service':'ribbon'
    const width=interval*(end?.683:style==='loggia'?.893:style==='service'?.544:.734)
    apartments(m,pos,width,y,step,4,style)
    const central=k===2
    for(const s of sides){
      const u=pos+s*(width*.5+.095)
      rib(m,u,y,h,.19,style==='loggia'?1.09:central?.633:.291,end?cast:bone)
    }
    if(m.near){
      for(let t=1;t<4;t++)m.wall(weather,pos,y+t*step,.031,interval-.048,.059)
      if(central)m.wall(0xa7a396,pos+interval*.475,(h+y)*.5,.05,.075,h-y)
    }
  }
  for(const s of sides)rib(m,s*(w*.5-.29),y,h,.577,.592,cast)
  eyebrow(m,w,h-.495,1.06,1.103,weather)
  if(front||i===2)terrace(m,w,h,j%2?1:-1)
  if(front||i===3&&!clinic)bridge(m,front?entry:0,y-.044,front?6.265:4.955)
}

export default function build(m){
  atSite(m,-3432.1,-1162.1,()=>{
    ids.forEach((id,j)=>{
      const b=record(m,id),h=b.level+16.177
      roof(m,b,h)
      edges(m,b,(i,w,entry)=>{
        wall(m,w,b.low-.923,h-.067)
        // The adjoining ends of each pair share a 7.4–7.6 m party wall.
        const shared=(j%2===0&&i===3)||(j%2===1&&i===1)
        const clip=shared?7.689:0
        m.at(-clip*.5,0,0,0,()=>facade(m,b,i,w-clip,entry,h,j))
      })
      const [x,z]=b.p[0],[u,v]=b.p[2]
      const yaw=Math.atan2(b.p[3][1]-z,b.p[3][0]-x)
      services(m,(x+u)*.5,h,(z+v)*.5,7.419,yaw,j+2)
    })
  })
}
