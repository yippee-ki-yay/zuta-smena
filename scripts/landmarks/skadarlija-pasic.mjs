// Kuća Nikole Pašića, Francuska 21. Both public elevations have their
// own bay spacing. The side facing Gospodar Jevremova includes the blind
// French doors, commemorative tablet, oval wreath and square vent.
import {house,local,plinth,cornice,plaque,pier,range,course,label,tint,iron,gold,ivory,sides,apartment,disc,rail,sin,cos,pi,lerp} from './skadarlija-kit.mjs'
const center=[279.34,-933.7]
const peach=0xdeb799,trim=0xefe0ca,edge=0xcfbc9c,dark=0x50382f,zinc=0x474849
function french(m,x,y,z,blank){
  const h=3.76,w=1.534,b=y,t=b+h
  if(blank)m.wall(0xcfa98a,x,y+h*.5,z,w,h)
  else{
    apartment(m,x,b+h*.5,z,w,h,2,dark,1)
    if(m.near){
      for(const d of sides){
        m.wall(0x6f4b39,x,b+h*.741,z+.084,w,.071)
        m.wall(0x59362c,x+d*.247*w,b+h*.866,z+.091,.042,.868)
        m.wall(dark,x+d*.254*w,b+.258,z+.094,w*.386,.343)
      }
    }
  }
  if(!m.near)return
  for(const d of sides){
    const p=x+d*(.5*w+.131)
    m.box(edge,p,b+h*.5,z+.047,.237,h,.134,'bd')
    m.box(trim,p,b+h*.5,z+.122,.087,h,.141,'bt')
    course(m,trim,p,t-.084,z+.07,.294,.131,.194)
    course(m,tint(edge,.84),p,t-.209,z+.064,.209,.131,.171)
    disc(m,edge,p,t-.176,z+.239,.103,9)
  }
  course(m,tint(edge,.811),x,t+.061,z,w+.538,.226,.281)
  course(m,trim,x,t+.164,z,w+.678,.078,.318)
  course(m,trim,x,b-.039,z,w+.493,.148,.242)
  const ironwork=0x493429
  rail(m,x,b,z+.342,w+.215,ironwork,1.09)
  for(const d of sides)m.at(x+d*(w*.5+.096),b,z+.208,d*pi*.5,()=>rail(m,0,0,0,.288,ironwork,1.081))
  range(6,x-.71,x+.71,u=>{
    m.arch(ironwork,u,b+.719,z+.379,.124,.142,.024,0,6,.604)
    m.arch(ironwork,u,b+.902,z+.381,.096,.087,.025,0,6)
    disc(m,gold,u,b+.918,z+.39,.034,6)
  })
}
function oval(m,x){
  const y=4.249
  m.arch(trim,x,y,.192,.781,.994,.093,.138,24,0,0,pi*2)
  if(!m.near)return
  m.arch(edge,x,y,.229,.712,.916,.066,.053,24,0,0,pi*2)
  for(const d of sides)for(let j=0;j<9;j++){
    const a=.43+1.1*j/9
    disc(m,j%2?trim:edge,x+d*.928*cos(a),y+1.148*sin(a),.271,.099-(8-j)*.004,7)
  }
  m.box(0x8e7762,x,y,.116,.576,.759,.182,'b')
  m.wall(0x5f847a,x,y,.229,.45,.567)
  course(m,0xdbc7ae,x,2.57,.023,2.41,1.086,.154)
  m.wall(0xdbcbb9,x,2.57,.189,2.351,1.032)
  for(const d of sides)for(const e of sides)disc(m,iron,x+d*1.09,2.563+e*.427,.232,.031,6)
  label(m,0x574a41,'НИКОЛА ПАШИЋ',x,2.687,.216,.149,.152,1.054)
  label(m,0x665344,'1845   1926',x,2.464,.211,.099)
  for(let j=0;j<3;j++)m.wall(0x867669,x,2.351-j*.061,.227,1.761-.245*j,.026)
}
function baluster(m,x,y,z){
  const bone=tint(trim,.893)
  m.wall(bone,x,y+.262,z,.061,.514)
  m.wall(trim,x,y+.226,z,.105,.221)
  m.wall(trim,x,y+.366,z,.117,.092)
  m.wall(trim,x,y+.073,z,.126,.064)
}
function mansard(p,count){
  const {m,w,top}=p,rise=1.925
  const a=w*.5
  // Adjacent elevations meet at the same hip, even on this irregular lot.
  // Draw the sloping skin separately from its folded eaves below.
  course(m,0x343b3c,0,top+rise,-1.028,w-1.735,.127,.321)
  range(count,-a+1.91,a-1.91,x=>{
    const y=top+.413,z=.124
    m.box(0x363435,x,y+.493,-.537,1.549,1.245,1.229,'bd')
    m.archFill(0x393839,x,y+1.099,z,.786,.537,10)
    m.arch(0x323436,x,y+1.099,z+.077,.741,.533,.104,.126,9)
    apartment(m,x,y+.583,z,1.112,1.028,2,ivory,0,true)
  })
  if(m.near)for(let i=-a+.513;i<a-.078;i+=.565){
    const t=1-1.854/w
    m.rod(0x373939,[i,top+.048,.104],[i*t,top+rise,-.859],.018,3)
  }
  // The parapet sits in front of the mansard, broken by pairs of piers.
  const y=top-.447
  course(m,trim,0,y-.02,.021,w+.106,.187,.422)
  course(m,trim,0,y+.492,.108,w+.117,.113,.311)
  course(m,0x55534f,0,y+.571,.069,w+.226,.082,.418)
  range(count,-w*.5+w/(count*2),w*.5-w/(count*2),u=>{
    const width=w/count
    m.wall(0x796552,u,y+.248,.157,width,.441)
    for(const d of sides)course(m,trim,u+d*width*.386,y+.271,.1,width*.233,.492,.288)
    if(m.near)range(Math.round(width/.299),u-.244*width,u+.244*width,x=>baluster(m,x,y,.39))
  })
}
function frieze(p,piers){
  const {m,w}=p,y=6.502
  course(m,tint(edge,.935),0,y,.043,w,.135,.245)
  course(m,trim,0,y+.124,.026,w,.122,.344)
  course(m,trim,0,y+.789,.047,w,.127,.347)
  if(!m.near)return
  for(let i=0;i<piers.length-1;i++){
    const u=piers[i],v=piers[i+1]
    if(v-u<1.114)continue
    const mid=(u+v)*.5
    for(let j=-5;j<6;j++){
      const x=mid+(v-u-.5)*j/10
      disc(m,j%2?edge:tint(trim,.935),x,y+.284+.153*(j/5)**2,.146,.061+Math.abs(j)*.006,6)
    }
    disc(m,trim,mid,y+.454,.184,.126,10)
    disc(m,edge,mid,y+.454,.201,.064,8)
  }
}
function villa(m,g){
  const a=house(m,g,'F21',[1,2],7.989,peach,0x605953)
  function face(p,side=false,back=false){
    const {m,w}=p
    plinth(p,2.02,0x95826d)
    const pilasters=side?[-7.6,-6.981,-3.999,-.937,2.298,5.988,7.42]:[-5.174,-4.581,-.016,4.553,5.049]
    for(const x of pilasters){
      pier(m,x,2.121,6.489,.063,.33,trim)
      if(m.near)for(const d of sides)disc(m,edge,x+d*.172,6.161,.366,.085,9)
    }
    for(const x of side?[-5.51,.692,4.077]:[-3.509,-1.311,2.182])french(m,x,2.252,.062,side&&x<-.14)
    if(side&&!back)oval(m,-2.506)
    if(side&&back)french(m,-2.486,2.252,.062,false)
    if(m.near){
      for(const x of side?[-5.49,-2.514,.729,4.111]:[-3.49,-1.32,2.122]){
        m.wall(0x362f2f,x,.992,.077,1.167,.752)
        range(6,x-.492,x+.492,u=>m.wall(0x272b2d,u,.996,.089,.042,.774))
      }
      if(!side&&!back)plaque(m,-4.137,3.107,.176,'21')
    }
    course(m,trim,0,2.225,.06,w,.25,.181)
    cornice(p,7.684,tint(trim,.925))
    frieze(p,pilasters)
    mansard(p,side?4:3)
  }
  a.face(p=>face(p))
  a.facet(2,3,p=>face(p,true))
  a.facet(3,0,p=>face(p,false,true))
  a.facet(0,1,p=>face(p,true,true))
  const ridge=a.ring.map(([x,z])=>[lerp(x,3.94,.176),lerp(z,-20.6,.143)])
  const base=a.origin+7.982,high=a.origin+9.944
  for(let j=0;j<a.ring.length;j++){
    const next=(j+1)%a.ring.length
    const point=([x,z],y)=>[x,y,z]
    m.face(zinc,point(a.ring[j],base),point(a.ring[next],base),point(ridge[next],high),point(ridge[j],high))
  }
  m.plan(0x4e5053,ridge,high-.46,high+.014)
  m.at(3.977,a.origin,-21.074,-.132,()=>{
    m.box(zinc,0,9.647,0,9.706,.558,13.961)
    for(const d of sides)for(const p of [-5.32,-1.969,2.366,5.362]){
      const x=d*3.377
      m.box(trim,x,9.999,p,.731,3.405,.874)
      course(m,edge,x,11.365,p-.462,.802,.124,.922)
      course(m,trim,x,11.728,p-.507,.902,.178,.983)
    }
  })
}
export default function pasic(m){
  local(m,center,g=>villa(m,g))
}
