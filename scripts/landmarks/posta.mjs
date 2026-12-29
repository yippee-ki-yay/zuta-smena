import {postWest,postEast} from '../../src/landmarks/drives.ts'
import {survey,opening} from './ground.mjs'
import {passage} from './passage.mjs'
import {tau,pi,rad,range,sin,cos} from './kit.mjs'
import {tricolor} from './ornament.mjs'
import {sign} from './lettering.mjs'

// Plan projected from OSM relation 8889429 with both light courts.
const plan=[[62.26,26.03],[62.21,14.94],[61.16,14.94],[61.18,.94],[61.31,-16.1],[62.37,-16.11],[62.42,-27.12],[-62.41,-27.13],[-62.42,4.54],[-52,8.17],[-51.64,7.13],[-1.59,23.93],[-1.76,24.88],[2.14,25.62],[4.84,26.04],[7.36,26.46],[9.21,26.85],[10.99,27.12],[13.79,27.03],[17.86,26.81],[21.33,26.64],[24.52,26.67],[27.08,26.2],[27.12,25.15],[51.02,25.04],[51.1,26.02]]
const courts=[[[49.98,15.53],[25.92,15.4],[25.97,-18.43],[50.04,-18.3]],[[3.31,12.41],[-44.69,-2.64],[-44.49,-18.87],[3.71,-18.09]]]
const marble=0xcac9c7, muted=0xb9b6b2,pale=0xe9e6de, oak=0x493b35, lead=0x403c39, cream=0xe2ded6, glass=0x6b8dac
const floors=[2.43,6.15,10.01,13.96,17.91,21.86]
function pane(m,x,y,z,w,h,detail=true){
  const paint=m.shade(glass,.262)
  ;[y,h]=opening(m,x,y,z,w,h)
  if(h<.4)return
  m.reflect(()=>m.wall(paint,x,y,z+.044,w,h))
  if(!m.near||!detail)return
  m.wall(oak,x,y,z+.07,.074,h)
  for(const s of [-1,1])m.wall(oak,x+s*w*.495,y,z+.076,.071,h)
  m.box(cream,x,y-h*.5,z+.118,w+.105,.094,.244,'b')
  m.wall(lead,x,y+h*.5-.025,z+.068,w,.083)
  m.box(muted,x,y+h*.5+.06,z+.117,w+.152,.136,.239,'b')
  if(y<3)range(5,-w*.362,w*.362,k=>m.wall(lead,x+k,y,z+.079,.029,h))
}
function col(m,x,y,z,h,r) {
  if(m.near){
    const p=[[r*1.075,0],[r*1.07,.15],[r,.244],[r*.926,h-.614],[r*.981,h-.538],[r*1.081,h-.38],[r*1.198,h-.292]]
    m.lathe(cream,x,y,z,p,16,pi/16,false)
    for(let j=0;j<6;j++){
      const a=(j-2.5)*pi/8
      const R=r*.941
      const pt=(a,k)=>[x+(R-.002*k)*sin(a),y+k,z+(R-.002*k)*cos(a)]
      m.face(muted,pt(a-.045,.234),pt(a+.045,.234),pt(a+.045,h-.67),pt(a-.045,h-.67))
    }
    m.box(cream,x,y+h-.154,z,2.47*r,.318,2.47*r)
    m.box(muted,x,y+.09,z,2.381*r,.184,2.381*r)
  } else m.lathe(cream,x,y,z,[[r,0],[r*.921,h]],7)
}
function side(m,p,q,n,kind='side'){
  const dx=q[0]-p[0],dz=q[1]-p[1]
  const width=Math.hypot(dx,dz)
  const angle=Math.atan2(dz,dx)
  const deep=kind==='side'||kind==='court'
  const frontal=kind==='court'
  const detailed=kind!=='back'
  const h=25.966
  m.at((p[0]+q[0])*.5,0,(p[1]+q[1])*.5,angle,()=>{
    m.dressed(()=>m.wall(marble,0,10.73,.027,width,30.43,n*2,4))
    if(detailed){
      m.box(muted,0,8.114,.137,width,.197,.359,'b')
      m.box(pale,0,8.238,.141,width,.112,.446,'b')
      m.box(muted,0,h-.255,.094,width,.145,.292,'b')
      m.box(cream,0,h-.051,.117,width,.125,.336,'b')
      m.box(lead,0,h+.021,.121,width,.074,.341,'b')
      m.box(0x9d978e,0,-1.7,.116,width,4.89,.282,'b')
    }
    const bay=width/n
    for(let j=0;j<n;j++){
      const x=(j+.5)*bay-width*.5
      floors.forEach((y,index)=>{
        if(index===0&&frontal&&Math.abs(x)<6.3)return
        pane(m,x,y,.03,Math.min(1.42,bay*.473),index<2?1.96:2.484,detailed)
      })
      if(deep&&m.near){
        m.dressed(()=>m.box(marble,x-bay/2,15.872,.173,bay*.338,15.213,.381,'b'))
        m.box(muted,x-bay/2,23.541,.269,bay*.398,.285,.589,'b')
        if(frontal){
          col(m,x-bay/2,8.175,.721,15.658,.486)
          m.box(marble,x-bay/2,24.971,.451,bay*.464,2.276,1.115,'b')
        }
      }
    }
    if(frontal){
      m.wall(lead,0,2.84,.134,13.711,4.265)
      if(m.near)range(4,-5.83,5.83,x=>col(m,x,.22,.906,4.939,.572))
      m.box(cream,0,5.102,.709,14.062,.445,1.665)
      for(const s of [-1,1]){
        m.rod(lead,[s*3.485,8.904,.632],[s*3.485,12.826,5.709],.039,6)
        tricolor(m,s*3.485,12.153,5.092,1.616,.419)
      }
    }
  })
}
function dial(m,x,y,z) {
  m.wall(lead,x,y,z,2.686,2.676)
  m.wall(0xebe9e4,x,y,z+.04,2.493,2.482)
  if(m.near)for(let i=0;i<12;i++){
    const a=tau*i/12
    m.rod(lead,[x+.966*sin(a),y+.963*cos(a),z+.068],[x+1.146*sin(a),y+1.148*cos(a),z+.07],.062,4)
  }
  m.rod(lead,[x,y,z+.094],[x-.62,y+.465,z+.098],.093,6)
  m.rod(lead,[x,y,z+.096],[x+.745,y+.756,z+.107],.065,6)
}
function clockTower(m){
  m.dressed(()=>{
    m.box(marble,0,27.116,-9,18.65,6.12,12.29)
    m.box(marble,0,31.812,-9.138,12,5.321,10.63)
    m.box(marble,0,35.26,-9.146,8.681,7.64,8.694)
  })
  m.box(cream,0,30.328,-8.556,19.311,.866,15.11)
  m.box(lead,0,30.797,-8.556,19.52,.116,15.181)
  range(6,-8.559,8.559,x=>col(m,x,26.658,-1.948,3.262,.759))
  range(5,-6.913,6.913,x=>pane(m,x,28.478,-2.835,2.269,2.535))
  for(const [h,w] of [[32.033,12.55],[33.919,10.36],[35.217,10.274],[38.949,10.541],[39.951,10.795]]){
    m.box(cream,0,h,-9.134,w,.331,w)
    m.box(lead,0,h+.167,-9.134,w+.12,.054,w+.12)
  }
  m.at(0,0,-9.141,0,()=>m.radial(4,4.348,0,()=>{
    dial(m,0,36.973,.054)
    for(const s of [-1,1])for(const k of [1.955,3.878])col(m,s*k,35.341,.221,3.437,.573)
    m.dressed(()=>m.box(marble,0,39.424,.067,10.42,.917,.593,'b'))
  }))
  m.drum(lead,0,41.544,-8.91,.066,4.357,6)
  m.ball(muted,0,42.569,-8.755,.193,.201,.141)
}
function entrance(m){
  m.box(oak,0,2.91,.012,13.895,4.775,.658)
  m.box(muted,0,5.051,1.077,15.832,.536,2.619)
  m.box(lead,0,5.423,1.137,16.141,.189,2.745)
  m.box(0x90652b,0,5.088,2.421,15.148,.347,.076)
  if(m.near){
    range(4,-5.606,5.606,x=>col(m,x,.601,1.183,4.283,.762))
    for(let i=0;i<9;i++)m.box(cream,0,-1.576+.151*i,1.199,15.5,2.17,8.908-.722*i)
    for(const x of [-3.8,0,3.8]){
      m.reflect(()=>m.wall(0x3a464b,x,2.73,.398,3.01,4.379))
      for(const s of [-1,1])m.box(0xb39045,x+s*.101,2.188,.462,.039,.697,.13)
      range(4,-1.491,1.491,k=>m.wall(lead,x+k,2.735,.467,.062,4.317))
      m.wall(lead,x,3.729,.481,3.049,.095)
    }
    for(const x of [-7.82,7.82]){
      m.box(lead,x,3.109,.829,.104,.123,1.693)
      m.box(lead,x,3.686,1.488,.713,1.514,.534)
      m.wall(0xf0e7c4,x,3.676,1.765,.552,1.113)
      m.ball(lead,x,4.473,1.469,.418,.253,.263)
    }
    m.box(0xf7bb28,1.426,1.704,.837,.894,2.106,.867)
    m.wall(0x344d6b,1.426,1.908,1.301,.715,.447)
  }
}
function center(m){
  // The entrance follows the slight kink between Takovska and the square.
  m.at(12.738,0,27.331,3.131*rad,()=>{
    m.dressed(()=>m.box(marble,0,11.237,-1.624,28.948,31.431,3.285))
    m.dressed(()=>m.box(marble,0,25.684,-.564,28.944,5.116,3.381))
    m.dressed(()=>m.box(marble,0,4.07,-.681,28.922,8.236,3.643))
    for(const s of [-1,1]) m.dressed(()=>m.box(marble,s*13.412,15.736,.309,2.165,15.487,1.564))
    for(let j=0;j<9;j++){
      const x=(j-4)*2.94
      for(let i=0;i<6;i++){
        if(i===0&&Math.abs(x)<7.2)continue
        const z=i<2?1.163:.083
        pane(m,x,floors[i],z,1.578,i<2?1.995:2.577)
      }
      pane(m,x,25.117,1.139,1.408,2.269)
      if(m.near)m.box(cream,x,25.099,1.253,.237,2.27,.321,'b')
      if(j>0){
        const u=x-1.47
        col(m,u,8.73,.963,14.583,.564)
        m.dressed(()=>m.box(cream,u,8.514,.859,1.218,.945,1.248))
      }
    }
    m.box(cream,0,8.138,.744,29.032,.265,1.838,'b')
    m.box(pale,0,8.902,1.197,26.817,.133,.32,'b')
    m.box(lead,0,28.388,.467,29.06,.112,1.867,'b')
    m.box(cream,0,28.246,.43,29.123,.203,1.903,'b')
    if(m.near){
      range(69,-13.06,13.06,x=>m.box(edgeColor,x,8.557,1.157,.114,.685,.204,'btd'))
      for(const s of [-1,1]){
        m.rod(muted,[s*11.703,28.366,-.173],[s*11.703,32.438,-.173],.044,6)
        tricolor(m,s*11.703,32.084,-.173,1.389,-.418)
      }
    }
    sign(m,0x403d3b,'ПОШТА',.034,26.691,1.232,1.084,.234,.343,1.144)
    sign(m,0xfffdf9,'ПОШТА',0,26.764,1.346,1.084,.199,.343,1.144)
    m.at(0,0,1.201,0,()=>entrance(m))
    m.at(0,1.168,2.353,0,()=>clockTower(m))
  })
}
const edgeColor=0xe2d8c5
export default function posta(m){
  survey(m,583.16,-71.66)
  m.at(0,0,0,131.03*rad,()=>{
    m.dressed(()=>m.plan(marble,plan,-6,25.95,0x888784,courts))
    side(m,plan[8],plan[9],3,'corner')
    side(m,plan[10],plan[11],16)
    side(m,plan[23],plan[24],8)
    side(m,plan[25],plan[0],3,'corner')
    side(m,plan[0],plan[1],3,'corner')
    side(m,plan[2],plan[4],10,'court')
    side(m,plan[5],plan[6],3,'corner')
    side(m,plan[6],plan[7],37,'back')
    side(m,plan[7],plan[8],9,'back')
    center(m)
    if(m.near)for(const loop of courts){
      for(let i=0;i<loop.length;i++) {
        const p=loop[i],q=loop[(i+1)%loop.length]
        const w=Math.hypot(q[0]-p[0],q[1]-p[1])
        m.at((p[0]+q[0])/2,0,(p[1]+q[1])/2,Math.atan2(q[1]-p[1],q[0]-p[0]),()=>{
          m.box(cream,0,25.994,0,w,.403,.278)
        })
      }
    }
    for(const drive of [postWest,postEast])passage(m,...drive,5.08,-3,marble)
  })
}
