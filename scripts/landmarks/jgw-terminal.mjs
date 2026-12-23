// Opposite sides of the turnaround. The tram island and painted traffic
// lanes remain with the road layer, including the cut-through at 198a.
import {siteBuilder,graphite,word,strip,trim,glazing,plant,ceiling,underside} from './jgw-kit.mjs'
import {euroCourt,euroIslands} from './jgw-forecourt.mjs'
import {pump} from './jgw-omv.mjs'

const teal=0x126052,yellow=0xecbb28,white=0xdfe3db
function station(m,b){
  m.plan(white,b.shape,4.71,5.917,0x919a98)
  underside(m,b.shape,4.71,0xc1c6c2)
  b.each((w,_,i)=>{
    trim(m,teal,0,5.304,.112,w+.132,1.183,.147)
    trim(m,yellow,0,5.816,.128,w+.137,.349,.156)
    strip(m,0xfed368,0,4.79,.137,w,.132)
    if(w>15&&i!==2)word(m,'EURO PETROL',0,5.262,.166,12.122,.748,0xffd545,true,.192)
  })
  for(const [k,[x,z]] of euroIslands.entries()){
    m.at(x,b.grade(x,z)+.148,z,0,()=>pump(m,k+1,teal,yellow))
  }
  if(!m.near)return
  for(let i=0;i<7;i++){
    const x=1.481+i*3.031
    m.box(0x738281,x,4.664,10.85,.056,.053,21.51,'t')
    for(let j=0;j<4;j++){
      const z=2.572+j*5.611
      m.box(0x8c918f,x+.662,4.644,z,.892,.121,.609,'t')
      m.lit(()=>m.box(0xfde8c9,x+.662,4.566,z,.803,.038,.579,'t'))
    }
  }
}
function mart(m,b){
  m.plan(0x91948d,b.shape,-1,7.389,0x798482)
  b.each((w,_,i)=>{
    trim(m,teal,0,3.879,.386,w+.122,.924,.453)
    trim(m,yellow,0,4.317,.418,w+.14,.159,.482)
    trim(m,yellow,0,7.449,.311,w+.169,.181,.397)
    glazing(m,w-.244,5.873,2.19,.071,Math.max(2,Math.floor(w/1.481)),graphite,0x4b656a)
    if(i===0||i===4)return
    glazing(m,w-.229,1.977,2.723,.113,Math.ceil(w/1.396),graphite,0x3f5359)
    trim(m,teal,0,.502,.247,w,.849,.284)
    if(w>6){
      word(m,'EURO SHOP',0,3.871,.417,w*.736,.552,0xf9e199,true,.162)
      if(m.near)ceiling(m,w*.49,3.332,.305)
    }
  })
  plant(m,4.013,7.377,8.915,4.46,2.539,1.158)
}

function kiosk(m,b){
  m.plan(0x663225,b.shape,-1,3.523,graphite)
  b.each((w,units,i)=>{
    trim(m,0x48322e,0,3.468,.245,w+.342,.229,.356)
    if(m.near){
      for(let j=0;j<18;j++)m.wall(j%2?0x783d2a:0x683523,0,.105+.172*j,.042,w,.155)
    }
    if(i===2)return
    trim(m,0x7b251e,0,2.924,.206,w,.841,.246)
    word(m,units.length?'STARI DUFF':'DUFF',0,2.93,.239,w*.859,.509,0xffdfbb,true,.186,.077)
    const pane=w*.774
    glazing(m,pane,1.745,1.51,.195,3,0x44291d,0x534039)
    trim(m,0xb49361,0,1.018,.518,pane+.105,.113,.552)
    trim(m,0x542f26,0,2.457,.709,pane+.29,.136,.745)
    if(!m.near)return
    ceiling(m,pane*.83,2.354,.461)
    for(const x of [-pane*.329,pane*.329]){
      m.wall(0xbca27c,x,1.784,.269,.745,1.042)
      for(let j=0;j<5;j++)m.wall(0x633f33,x,1.445+.139*j,.291,.586,.047)
    }
    for(const x of [-.418,-.133,.146,.41])m.box(x>0?0xb6422c:0xb39241,x,1.238,.327,.127,.313,.122,'d')
  })
}

export default function(m){
  const build=siteBuilder(m,-6937,1297)
  euroCourt(m,-6937,1297)
  build(381195220,b=>station(m,b),3)
  build(761642945,b=>mart(m,b))
  build(517989957,b=>kiosk(m,b))
}
