import {sites} from './dusan-plots.mjs'
import {house,ink,ledge,number,streetPlate,range,sides,pavement,display} from './dusan-kit.mjs'
const site=sites.galerija
const graphite=0x565967, orange=0xea862c, oxide=0x393d48, silver=0xa7a8ac
const oak=[0x9b603a,0xb68658,0xa58761,0xbba47c,0x725440,0x715f56,0x85726a,0x9a907f]

function signboard(m,x,width,s){
  const u=x-width*.426
  const h=.676*s
  ink(m,'GALERIJA PODOVA',x+width*.064,3.982,.319,width*.849,h,0xf6f0dc,
    {stretch:true,space:.021})
  if(!m.near)return
  for(const q of sides){
    m.lit(()=>m.wall(0xeff1e9,u+h*.239*q,3.997+h*.238*q,.304,h*.682,h*.442))
    m.wall(0xbac1c4,u-h*.412*q,3.997+h*.238*q,.308,h*.476,h*.442)
  }
}

function flooring(m,x,b,z,w,h){
  // Wooden flooring samples, a cream and charcoal rug and framed chair display.
  const y=b+h*.465
  m.wall(0x927759,x,y,z+.013,w-.02,h*.854)
  for(let i=0;i<9;i++){
    const u=x+w*((i+.5)/9-.5)
    m.wall(oak[(i+Math.floor(x+58))%oak.length],u,y,z+.025,w/9-.023,h*.831)
  }
  if(Math.abs(x)>13){
    for(const s of sides){
      m.wall(0x594330,x+w*s*.281,y,z+.057,.027,h*.711)
      m.wall(0xdfc89c,x+w*s*.281+.033,y,z+.067,.034,h*.711)
    }
    return
  }
  if(Math.abs(x)<7){
    m.wall(0x4b514a,x,y+.161,z+.054,w*.752,.675)
    m.wall(0x777666,x,y-.076,z+.072,w*.823,.244)
    for(const s of sides){
      m.wall(0x493a2b,x+w*s*.323,y-.325,z+.064,.052,.31)
      m.wall(0x897b60,x+w*s*.198,y+.244,z+.072,.447,.292)
    }
    return
  }
  m.wall(0xcec3a2,x,y,z+.042,w*.651,h*.712)
  m.wall(0x71564a,x,y,z+.054,w*.585,h*.613)
  m.wall(0xbba27b,x,y,z+.065,w*.49,h*.497)
  for(const d of sides)m.wall(0x614b3e,x,y+d*h*.192,z+.081,w*.463,.054)
}

function entrance(m,x,h){
  display(m,x,.106,.066,4.052,h,{frame:oxide,bays:4,door:2,paneColor:0x526167,transom:.49})
  if(!m.near)return
  m.wall(orange,x,1.267,.533,3.992,.149)
  m.wall(0xc2b396,x-.914,1.733,.528,.56,.646)
  ink(m,'51',x-.911,1.794,.543,.433,.241,0xe6e6de,{lit:false})
  ledge(m,0x949399,x,.069,.039,4.334,.135,.727)
}

function front(m,w,at,side){
  ledge(m,oxide,0,3.584,.012,w,1.982,.245)
  ledge(m,orange,0,3.22,.008,w,.418,.268)
  ledge(m,graphite,0,4.001,.012,w,1.153,.261)
  if(m.near){
    ledge(m,silver,0,4.627,.016,w,.088,.227)
    for(let i=-w*.5+2.128;i<w*.5;i+=2.128)m.wall(0x40424a,i,4.019,.284,.021,1.095)
    ledge(m,0x343942,0,2.971,.011,w,.056,.292)
    ledge(m,0x414452,0,-.374,.012,w,1.359,.085)
  }
  if(side){
    signboard(m,4.12,11.042,.866)
    streetPlate(m,w/2-.822,2.754,.288,'КНЕГИЊЕ ЉУБИЦЕ')
    for(const x of [4.953,-1.865]){
      const b=Math.max(at(x)+.331,.386)
      display(m,x,b,.079,2.241,2.815-b,{frame:oxide,bays:1,transom:0,art:flooring.bind(null,m)})
    }
    // Recessed goods gate on Kneginje Ljubice.
    const b=at(-6.887)
    ledge(m,0x49494e,-6.887,(b+2.645)/2,.016,4.071,2.651-b,.109)
    if(m.near){
      for(let y=b+.146;y<2.648;y+=.182)m.wall(0x6a6b70,-6.887,y,.141,4.034,.047)
      ledge(m,oxide,-6.887,2.726,.063,4.22,.23,.298)
    }
  }else{
    signboard(m,.482,14.464,1.053)
    number(m,3.172,2.573,.28,'51')
    streetPlate(m,w/2-.884,2.734,.271,'ЦАРА ДУШАНА')
    entrance(m,-.071,2.802)
    for(const s of sides)for(const [j,k] of [5.03,10.45,15.933].entries()){
      const x=k*s
      display(m,x,.434,.064,j===0?3.638:2.763,2.366,{frame:oxide,bays:1,transom:0,art:flooring.bind(null,m)})
      if(!m.near)continue
      const col=j===0?orange:0xc9c1aa
      m.wall(col,x,2.435,.545,j===0?1.808:1.433,.431)
      const copy=['ПАРКЕТ','ТЕПИСИ','ЛАМИНАТ'][j]
      ink(m,copy,x,2.441,.563,j===0?1.546:1.244,.193,0x2d353e,{lit:false,font:'narrow'})
    }
  }
}

export default function galerija(m){
  const a=house(m,site,'pod',3,4.54,0x525866,0x737679,2)
  a.face(3,(w,at)=>front(m,w,at,false))
  a.face(2,(w,at)=>front(m,w,at,true))
  a.face(1,w=>{
    if(!m.near)return
    range(7,-w/2+2.917,w/2-3.226,x=>m.wall(0x33363f,x,2.841,.03,2.716,.793))
    ledge(m,oxide,0,4.423,.013,w,.139,.157)
  })
  a.face(3,w=>{
    // Shallow standing seams on the sheet roof, set back from the parapet.
    if(m.near)range(21,-w*.457,w*.437,x=>m.box(0x62656d,x,4.576,-10.465,.033,.061,19.929,'d'))
    if(m.near)for(const x of [-12.586,13.282]){
      m.box(0x7c8184,x,4.736,-8.4,3.116,.372,1.917,'d')
      m.box(0xbfc2bd,x,4.916,-8.4,2.825,.067,1.66,'d')
    }
  })
  pavement(m,site,-44.81,-8.292,-18.363,-17.472,-11.512,-11.487)
}
