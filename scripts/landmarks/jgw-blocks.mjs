// Blok 70 towers south of Jurija Gagarina. The north and south faces
// have characteristic blind brick end panels. The balcony infill on
// the long faces is different on every floor.
import {tint} from './kit.mjs'
import {siteBuilder,cream,light,graphite,steel,word,panel,strip,trim,glazing,ac,plant,ceiling,shops} from './jgw-kit.mjs'

const shades=[0x777873,0x917e69,0x87939c,0xded7bb,0x626665,0xaca296]
const window=0x48565e,pavement=0x8c8c84

export function entrance(m,b,w,side,number,units){
  const door=b.doors.find(([k])=>k===side)
  const x=door?w*(.5-door[1]*.001):0
  if(units.length){
    if(door){
      // Reserve the entrance next to the named shop instead of hiding it
      // inside a full-width anonymous retail strip.
      const shopSide=units[0][1]>door[1]?-1:1
      const span=Math.min(w*.455,w/2-x*shopSide-2.318)
      if(span>=3)m.at(shopSide*(w-span)/2,0,0,0,()=>shops(m,span,units,39+side,b.grade))
    }else shops(m,w,units,39+side,b.grade)
  }else if(m.near){
    const n=Math.round(w/2.75)
    for(let j=0;j<n;j++){
      const u=(j+.5-n*.5)*w/n
      if(door&&Math.abs(x-u)<2.911)continue
      m.wall(pavement,u,1.779,.049,w/n-.129,3.839)
      panel(m,0x425358,u,2.164,.102,1.824,1.358)
      m.wall(cream,u,2.13,.116,.096,1.381)
      m.wall(steel,u,1.436,.138,1.992,.093)
    }
  }
  if(!door)return
  m.at(x,b.grade(x),0,0,()=>{
    trim(m,0x394043,0,1.644,.136,4.04,3.45,.168)
    glazing(m,3.333,1.557,3.056,.174,4,steel,0x2e373c)
    trim(m,0xc5bfaa,0,3.285,.939,4.34,.237,1.018)
    if(!m.near)return
    ceiling(m,2.06,3.13,.566)
    m.wall(0x244569,.012,2.875,.249,1.06,.448)
    word(m,number,.012,2.874,.271,.915,.304)
    for(const side of [-1,1])m.wall(steel,side*.134,1.32,.265,.038,.523)
    m.box(0x686967,1.302,1.43,.274,.256,.391,.102,'b')
  })
}

function ribbon(m,w,y,side,floor,base,alternate){
  const brickFace=side%2===0
  const x=0,pitch=w/(brickFace?7:9)
  if(!m.near){
    const n=brickFace?2:3
    for(let j=0;j<n;j++)panel(m,j===floor%3?0x5c696f:window,(j+.5-n*.5)*w/n,y+1.774,.179,w/n-.152,1.65)
    m.wall(base,x,y+.621,.203,w,.883)
    return
  }
  m.wall(graphite,x,y+1.701,.126,w,1.882)
  // The outer two loggias may be open, glazed in, screened, or fitted
  // with an awning. Recess the panes behind the projecting parapets.
  const n=brickFace?7:9
  for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*pitch
    const loggia=j===0||j===n-1||(!brickFace&&(j===1||j===n-2))
    const blind=m.random(),colour=shades[(floor+11*j+side)%shades.length]
    const dark=blind<.18?0x343d44:window
    panel(m,tint(dark,.811+.295*m.random()),u,y+1.776,.158,pitch-.127,1.517)
    if(loggia&&blind<.391)m.wall(colour,u,y+2.198,.253,pitch-.104,.586)
    else if(!loggia&&blind<.173)m.wall(colour,u,y+1.879,.208,pitch-.104,1.349)
    if(floor<6||blind>.695)m.wall(0xb8b9af,u+pitch*.136,y+1.762,.21,.057,1.558)
    if((j===1||j===n-2)&&m.random()<.155)ac(m,u,y+.668,.818)
  }
  m.box(base,x,y+.607,.354,w,.929,.78,'btd')
  m.wall(alternate,x,y+.089,.784,w,.171)
  m.wall(0x828984,x,y+1.182,.762,w,.091)
  if(!brickFace){
    for(const s of [-1,1]){
      const u=s*(w/2-pitch)
      m.wall(alternate,u,y+.635,.764,2*pitch-.108,.633)
      m.wall(light,u,y+1.799,.777,.128,1.561)
    }
  }else{
    for(let j=0;j<3;j++)m.wall(0x919990,(j-1)*w*.281,y+.614,.761,.043,.86)
  }
}

function tower(m,b,floors){
  const elevation=3.064,base=3.923,top=base+elevation*(floors-1)
  const stone=tint(0xc9c5bb,.882+m.random()*.138)
  const concrete=tint(0x96968e,.945+m.random()*.18)
  m.plan(concrete,b.shape,-1,top+.317,0x8b8b81)
  b.each((w,units,side)=>{
    entrance(m,b,w,side,String(b.num),units)
    trim(m,stone,0,base-.081,.804,w,.335,.878)
    const red=side%2===0,span=red?w*.624:w-.914
    for(let i=0;i<floors-1;i++)ribbon(m,span,base+elevation*i,side,i,stone,concrete)
    if(!m.near)for(let j=1;j<7;j++)m.wall(0x989996,span*(j/7-.5),(top+base)/2,.193,.149,top-base)
    if(red){
      for(const s of [-1,1]){
        const u=s*(span+w)*.25
        // Fired-clay infill is textured in world metres by the runtime.
        m.dressed(()=>m.box(0xf1dad0,u,(top+base)/2,.216,(w-span)*.5,top-base,.521,'btd'),6)
        trim(m,stone,s*(span*.5+.084),(top+base)/2,.802,.173,top-base,.826)
        if(m.near)for(let j=1;j<floors-1;j++)m.wall(concrete,u,base+j*elevation,.519,(w-span)/2,.098)
      }
    }else for(const s of [-1,1])trim(m,stone,s*(w/2-.237),(top+base)/2,.75,.471,top-base,.853)
    trim(m,stone,0,top,.92,w+.147,.564,.978)
    trim(m,graphite,0,top+.303,.957,w+.211,.097,.994)
  })
  const x=b.shape[1][0]/2,z=b.shape[2][1]/2
  m.box(0xa7a69e,x,top+1.425,z,8.464,2.395,9.534,'d')
  m.box(cream,x,top+2.698,z,8.873,.177,10.115,'d')
  if(!m.near)return
  plant(m,x+1.319,top+.318,2.836,4.584,2.498,1.386)
  plant(m,x-3.743,top+.312,z+7.22,3.913,2.205,.818)
  m.rod(0x686a66,[x+1,top+2.705,z],[x+1,top+6.91,z],.053,4)
  for(let i=0;i<4;i++)m.box(0x696d6b,x+1,top+5.763+.267*i,z,1.217-.142*i,.026,.049,'td')
}

export function towers(m,x,z,rows){
  const build=siteBuilder(m,x,z)
  for(const [id,levels] of rows)build(id,b=>tower(m,b,levels))
}
