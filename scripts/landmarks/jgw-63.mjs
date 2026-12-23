// Three lines of the Novi Beograd "stepenice", Jurija Gagarina 40–74.
// The second section of each slab is offset from both its neighbours.
// Follow the cadastral party walls, leaving windows on the exposed steps.
import {tint} from './kit.mjs'
import {siteBuilder,cream,graphite,steel,panel,trim,glazing,ac,plant} from './jgw-kit.mjs'
import {entrance} from './jgw-blocks.mjs'

const slabs=[
  [[394200298,16],[518064145,21],[517751845,17],[517751846,15],[517751847,11],[517751848,7]],
  [[516674071,16],[518064144,21],[517752110,16],[517752113,13],[517752117,11],[517752120,9]],
  [[516674073,16],[516674074,20],[517752459,17],[517752462,13],[517752465,10],[517752468,7]]
]
const level=2.962,lobby=3.665
const render=0xd3cec0,concrete=0x928b7d,glass=0x444f55,panelGray=0x716e65

function loggia(m,x,w,y,material){
  panel(m,0x34404a,x,y+1.597,.159,w-.19,2.28)
  if(!m.near){
    m.wall(material,x,y+.479,.78,w,.824)
    return
  }
  const enclosed=m.random()
  if(enclosed<.692){
    const rail=enclosed<.19?0xaa9c86:material
    m.box(rail,x,y+.464,.593,w,.886,1.302,'b')
    m.wall(0x797f7e,x,y+.979,1.21,w,.09)
    if(enclosed<.228){
      m.wall(0x806959,x-.421,y+1.181,1.189,1.477,.309)
      m.wall(0x576642,x-.474,y+1.457,1.164,1.234,.355)
    }
  }else {
    m.box(0x9f9582,x,y+.314,.617,w,.616,1.231,'b')
    panel(m,0x68727a,x,y+1.715,1.178,w-.089,2.043)
    for(let j=-1;j<=1;j++)m.wall(cream,x+j*w*.25,y+1.696,1.206,.066,2.107)
  }
  m.wall(cream,x,y+.061,1.268,w,.192)
}
function windowBay(m,x,y,w,depth,seed){
  const open=m.random()
  panel(m,open<.152?0x373e43:tint(glass,.97+open*.21),x,y,depth,w,1.511)
  if(!m.near)return
  m.wall(cream,x+w*.125,y,depth+.024,.075,1.526)
  if(open<.29)m.wall(seed%2?0xbeb8aa:0x9d998c,x,y+.446,depth+.047,w,.571)
  else if(open>.837)m.wall(steel,x,y+.331,depth+.029,w,.067)
  m.wall(0x6f6f68,x,y-.818,depth+.038,w+.217,.094)
}

function sideWall(m,w,levels,concrete,skin,reverse){
  const occupied=(levels-1)*level,y=lobby+occupied/2
  const u=k=>k*w*(reverse?-1:1)
  // Projecting white shafts, the unpainted stair spine and the central
  // band of common landing windows.
  trim(m,skin,u(-.35),y,.429,w*.297,occupied,.529)
  trim(m,concrete,u(-.119),y,.194,w*.172,occupied,.218)
  trim(m,0x414749,u(.036),y,.087,w*.13,occupied,.158)
  trim(m,skin,u(.175),y,.42,w*.166,occupied,.501)
  trim(m,concrete,u(.272),y,.839,w*.058,occupied,.841)
  trim(m,skin,u(.485),y,1.296,w*.031,occupied,1.334)
  for(let j=1;j<levels;j++){
    const z=lobby+(j-1)*level,h=z+1.666
    if(!m.near){
      panel(m,glass,u(-.348),h,.464,4.856,1.576)
      panel(m,glass,u(.175),h,.453,1.963,1.474)
    }else{
      windowBay(m,u(-.397),h,1.877,.469,j)
      windowBay(m,u(-.295),h,1.883,.469,j+1)
      windowBay(m,u(.175),h,1.927,.46,j+2)
      panel(m,0x495861,u(.036),h-.506,.139,w*.117,2.154)
      m.wall(0x848984,u(.036),z+.048,.168,w*.13,.096)
      m.wall(0xa9a297,u(-.35),z+.127,.469,w*.297,.068)
      m.wall(0x706f67,u(-.119),z+.123,.221,w*.172,.059)
      if(m.random()<.114)ac(m,u(-.207),z+1.281,.43)
    }
    loggia(m,u(.385),w*.174,z,j%5===0?skin:0xc0b6a3)
  }
}

function endWall(m,w,floors,neighbour,previous,skin,concrete){
  const count=floors-neighbour
  if(count<=0)return
  const occupied=count*level,offset=lobby+(neighbour-1)*level,y=offset+occupied/2
  const u=k=>k*w*(previous?-1:1)
  trim(m,skin,u(.222),y,.251,w*.55,occupied,.289)
  trim(m,concrete,u(-.106),y,.816,w*.115,occupied,.857)
  trim(m,skin,u(-.475),y,1.305,w*.051,occupied,1.315)
  for(let j=0;j<count;j++){
    const z=offset+j*level
    windowBay(m,u(.205),z+1.701,2.049,.287,j)
    loggia(m,u(-.308),w*.288,z,skin)
    if(m.near&&m.random()>.828)ac(m,u(.36),z+1.659,.275)
  }
}

function section(m,b,line,index){
  const floors=line[index][1],top=lobby+(floors-1)*level
  const gray=tint(concrete,.93+.105*m.random())
  const skin=tint(render,.912+.086*m.random())
  m.plan(gray,b.shape,-1,top+.255,0x89847b)
  b.each((w,units,side)=>{
    if(side===1||side===3){
      entrance(m,b,w,side,String(b.num),units)
      sideWall(m,w,floors,gray,skin,side===1)
    }else{
      const previous=side===0
      const neighbour=line[index+(previous?-1:1)]?.[1]||1
      endWall(m,w,floors,neighbour,previous,skin,gray)
      if(neighbour===1){
        glazing(m,w-.493,1.859,2.823,.112,Math.ceil(w/1.416))
        if(m.near)for(let j=-2;j<=2;j++)trim(m,skin,w*j*.198,1.66,.256,.295,3.57,.315)
      }else if(index<=2){
        // Windows on the free portions of the offset core only.
        const sign=(index===1)===previous?1:-1
        for(let j=1;j<Math.min(floors,neighbour);j++){
          const y=lobby+level*(j-.435)
          panel(m,glass,sign*w*.355,y,.12,1.91,1.577)
          if(m.near)m.wall(cream,sign*w*.355,y,.139,.081,1.617)
        }
      }
    }
    trim(m,skin,0,lobby-.084,.896,w,.322,.955)
    trim(m,skin,0,top+.066,1.308,w+.321,.317,1.355)
    if(m.near)trim(m,panelGray,0,top+.268,1.341,w+.331,.071,1.381)
  })
  const x=b.shape[1][0]/2,z=b.shape[2][1]/2
  const tall=index===1,h=tall?3.11:2.314
  m.box(gray,x,top+.25+h/2,z,8.236,h,8.856,'d')
  m.box(cream,x,top+.287+h,z,8.641,.162,9.165,'d')
  if(m.near){
    plant(m,x+1.547,top+.214,z+7.315,2.45,1.974,1.226)
    plant(m,x-2.111,top+.26,z-7.225,3.206,1.669,.883)
    if(tall)m.rod(graphite,[x,top+3.445,z],[x,top+7.62,z],.054,5)
  }
}

export default function(m){
  const build=siteBuilder(m,-6225,678)
  for(const line of slabs)line.forEach(([id],i)=>build(id,b=>section(m,b,line,i)))
}
