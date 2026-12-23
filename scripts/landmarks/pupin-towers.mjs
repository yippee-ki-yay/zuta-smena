// Five staggered soliteri. No. 1 turns across the end of Bulevar umetnosti.
// The remaining four have their long façades perpendicular to Mihajla Pupina.
import {atSite,record,edges,wall,roof,glass,shop,white,shell,bone,grey,slate,red,sides} from './pupin-kit.mjs'
import {cast,weather,rib,eyebrow,apartments,plinth,lobby,services} from './pupin-residential.mjs'

const ids=[200282818,200282825,200282816,200282830,200282829]
const retail={
  'Mocart':['MOZZART',0x103e78,0xf0cd67,'retail',7.54],
  'Oaza Zdravlja':['Oaza zdravlja',0x296d47,white,'retail',8.7],
  'Soliter 30':['Soliter 30',0x804b3d,white,'cafe',8.77],
  'Estetik Studio by Ceca':['Estetik Studio',0x523e43,0xf0dcd0,'retail',7.8],
  'Teofilović':['Teofilović',0x33505c,white,'retail',6.6],
  'D-Market':['D-MARKET',red,white,'retail',8.21],
  'Blade':['BLADE',0x2c3034,white,'retail',5.4],
  'Moć bilja':['Moć bilja',0x376449,white,'retail',4.66],
  'In market':['IN market',0x993c38,white,'retail',7.915],
  'Tiangfeng':['TIANGFENG',0x933333,0xf6cd75,'retail',6.566],
  'Supplement Store':['SUPPLEMENT STORE',0x253038,0xebd87c,'retail',7.198],
  '30':['PEKARA 30',0x825333,white,'cafe',5.84]
}

function arcade(m,b,i,w,entry,y){
  const loc=b.shops.find(p=>p[0]===i)
  const portal=b.doors.some(t=>t[0]===i)
  if(loc&&retail[loc[3]]){
    const [name,colour,type,kind,width]=retail[loc[3]]
    const maxWidth=portal?w-3.951:w-.281
    const size=Math.min(width,maxWidth),gap=(w-size)*.5
    // The apothecary beside the entrance at 145 and its doorway have
    // practically coincident shop + entrance tags. Keep both openings.
    const x=portal?(entry<0?gap-.121:-gap+.121):Math.max(-gap,Math.min(gap,(.5-loc[1]*.001)*w))
    const front=x-size*.5,back=x+size*.5
    if(front+w*.5>1.2)plinth(m,(front-w*.5)*.5,front+w*.5,b.low-.92,y)
    if(w*.5-back>1.2)plinth(m,(back+w*.5)*.5,w*.5-back,b.low-.92,y)
    shop(m,x,size,name,colour,type,kind,b.id%41+i)
    if(portal)entry=(entry<0?front-1.97:back+1.97)
  }else plinth(m,0,w,b.low-.92,y)
  if(portal)lobby(m,entry,3.46,b.address)
  eyebrow(m,w,y-.18,.409,.992)
  if(m.near&&w>5){
    for(const s of sides)m.box(weather,s*(w*.5-.241),(y+b.low-.92)*.5,.225,.443,y-b.low+.92,.551,'btd')
  }
}

function elevation(m,b,i,w,entry){
  const y=b.level+4.035,h=b.h,deck=h-3.65,floors=16,step=(deck-y)/floors
  wall(m,w,b.low-.92,h-.079,cast)
  if(w<4.25){
    rib(m,0,y,deck,w-.08,.349,shell)
    if(m.near)for(let j=0;j<floors;j++)m.wall(grey,0,y+j*step,.383,w-.095,.061)
    return
  }
  arcade(m,b,i,w,entry,y)
  const n=w>18?4:2
  const interval=(w-.768)/n
  // Full-height ribs; the 3 m circulation bays interrupt the broad façade.
  for(let k=0;k<n;k++){
    const offset=k+.5-n*.5,u=offset*interval
    const balcony=n===4?k===1||k===n-1:w>9&&k===0
    const winWidth=interval*(balcony?.736:n===4?.65:w<9?.528:.647)
    const style=balcony?'loggia':n===2&&w<9?'service':'rooms'
    apartments(m,u,winWidth,y,step,floors,style)
    const d=balcony?1.048:.359
    for(const s of sides){
      const t=u+s*(winWidth*.5+.133)
      rib(m,t,y,deck,.266,d,balcony?shell:bone)
      if(m.near&&balcony)m.wall(0xb2aa99,t,(y+deck)*.5,d+.035,.081,deck-y)
    }
    glass(m,u,h-2.35,.078,interval*.746,1.779)
    if(m.near){
      for(const s of [-1,0,1])m.wall(shell,u+s*interval*.163,h-2.35,.126,.073,1.796)
      const pier=u+(interval-winWidth)*.5+winWidth*.5
      m.wall(weather,pier,(y+deck)*.5,.044,.077,deck-y)
      if(!balcony)for(let j=0;j<floors;j++)m.wall(weather,u,y+j*step,.029,interval-.113,.047)
    }
  }
  for(const s of sides)rib(m,s*(w*.5-.312),y,deck,.595,.53)
  eyebrow(m,w,deck+.061,.59,1.134)
  eyebrow(m,w,h-.57,1.155,.757,shell)
}

export default function build(m){
  atSite(m,-3297.3,-1239.1,()=>{
    ids.forEach((id,j)=>{
      const b=record(m,id)
      roof(m,b)
      edges(m,b,(i,w,entry)=>elevation(m,b,i,w,entry))
      const [x,z]=b.p.reduce(([x,z],[u,v])=>[x+u/b.p.length,z+v/b.p.length],[0,0])
      const i=j===0?3:0,p=b.p[i],q=b.p[i+1]
      const yaw=Math.atan2(q[1]-p[1],q[0]-p[0])
      services(m,x,b.h,z,10.956,yaw,j+1)
      m.at(x,b.h,z,yaw,()=>{
        for(const s of sides)m.box(grey,10.388*s,.564,2.81*s,2.229,1.157,2.179,'d')
      })
    })
  })
}
