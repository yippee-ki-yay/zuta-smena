// Sveti Dimitrije, Omladinskih brigada 3. The broad twelve-sided drum
// and dark dome belong to the main nave. The bell stands apart to the west.
import {readFileSync} from 'node:fs'
import {pi,sin,cos} from './kit.mjs'
import {atSite,record,edges,wall,roof,heightAt,sides} from './blok30-kit.mjs'
const ash=0xe3dccc,edge=0xc8bfae,granite=0x89847f,lead=0x404143,copper=0x484844,bronze=0x936735,gold=0xdaac5b,dark=0x3c3a37
const axis=.651587

function cross(m,x,y,z,s){
  m.at(x,y,z,0,()=>{
    m.drum(bronze,0,.122*s,0,.145*s,.235*s,8)
    m.box(gold,0,1.03*s,0,.098*s,2.073*s,.087*s)
    for(const [dy,w]of [[1.394,1.268],[1.732,.594]]){
      m.box(gold,0,dy*s,0,w*s,.086*s,.086*s)
      if(m.near)for(const t of sides)m.drum(gold,w*.5*s*t,dy*s,0,.078*s,.11*s,7)
    }
    if(m.near)m.ball(gold,0,2.092*s,0,.073*s,.073*s,.073*s,7,4)
  })
}
function dome(m,y,r,h,n){
  const k=m.near?11:5,profile=[]
  const p=(a,t)=>[r*cos(t)*sin(a),y+h*sin(t),r*cos(t)*cos(a)]
  for(let i=0;i<=k;i++){
    const t=pi*.5*i/k
    profile.push([r*cos(t),h*sin(t)])
  }
  m.lathe(lead,0,y,0,profile,n)
  if(m.near)for(let i=0;i<n;i+=2)for(let j=0;j<k-1;j++){
    const a=2*pi*i/n
    m.rod(copper,p(a,j*pi*.5/k),p(a,(j+1)*pi*.5/k),.037,4)
  }
  m.drum(copper,0,y-.106,0,r+.184,.271,n,r+.118)
  cross(m,0,y+h-.08,0,r>4?1.255:.844)
}
function aperture(m,x,y,z,r,h,lit=false){
  const n=m.near?8:5
  const draw=()=>m.archFill(lit?0xddac69:0x464e55,x,y,z,r,r,n,h)
  if(lit)m.lit(draw)
  else m.reflect(draw)
  if(!m.near)return
  m.arch(edge,x,y,z+.129,r,r,.133,.155,n,h)
  m.box(granite,x,y-h-.029,z+.113,2*r+.467,.13,.342,'b')
  m.wall(dark,x,y-h*.462,z+.037,.054,h+r*.546)
  m.wall(dark,x,y-h*.257,z+.051,r*1.975,.068)
}
function portal(m,y,w){
  const r=w>6?1.665:1.391
  m.archFill(0x654635,0,y+3.513,.151,r,r,10,3.548)
  m.arch(edge,0,y+3.513,.447,r,r,.37,.439,m.near?14:8,3.563)
  if(!m.near)return
  m.arch(ash,0,y+3.513,.562,r+.389,r+.389,.158,.252,14,3.563)
  m.wall(dark,0,y+1.689,.187,.055,3.311)
  for(const s of sides){
    m.box(0x895f3b,s*r*.489,y+1.801,.205,r*.808,2.829,.11,'b')
    m.box(0x68492e,s*r*.489,y+1.774,.267,r*.634,2.346,.09,'b')
    m.box(gold,s*.195,y+1.299,.335,.045,.622,.039)
  }
  // Coloured lunette with gilt border and cross.
  m.archFill(0x5e3a2f,0,y+3.522,.221,r-.097,r-.097,12,0)
  m.arch(gold,0,y+3.519,.278,r-.158,r-.158,.062,.025,12)
  m.lit(()=>m.wall(0xe1ae65,0,y+3.983,.297,.081,.782))
  m.wall(gold,0,y+4.098,.308,.478,.099)
  m.box(granite,0,y+.074,.36,r*2+1.731,.203,.864,'bd')
}
function main(m,b){
  const y=b.level,h=y+10.379
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-1.12,h-.043,ash,0,2)
    wall(m,w,b.low-.934,y+.893,granite,.038,9)
    m.box(edge,0,h-.174,.048,w+.042,.389,.212,'b')
    m.box(lead,0,h-.029,.133,w+.092,.138,.37,'b')
    if(i===2||i===8||i===20)portal(m,y,w)
    else if(i===14){
      for(const t of [-1,0,1])aperture(m,t*1.037,y+7.322,.088,.323,2.51)
    }else if(w>2.79)aperture(m,0,y+7.834,.08,.269,1.679)
    if(m.near&&w>4)for(const s of sides)m.box(ash,s*(w*.5-.302),y+5.34,.117,.382,9.621,.259,'btd')
  })
  m.at(-3885.95,y,-1129.75,axis,()=>{
    m.at(2.221,0,.134,0,()=>{
      // High longitudinal barrel and transverse stepped gables.
      m.dressed(()=>m.box(ash,-1.56,11.76,0,26.299,3.43,11.657,'d'),2)
      m.box(lead,-1.772,13.459,0,26.951,.153,12.135,'t')
      m.at(11.639,13.466,0,-pi*.5,()=>m.gable(ash,0,0,0,12.051,2.876,26.822,lead))
      m.dressed(()=>m.box(ash,0,11.974,0,10.112,3.578,20.771,'d'),2)
      m.box(lead,0,13.716,0,10.656,.186,21.39,'t')
      m.gable(ash,0,13.745,10.649,10.521,2.741,21.282,lead)
      for(const s of sides)m.at(0,0,s*10.399,s===1?0:pi,()=>{
        for(const k of [-1,0,1])aperture(m,k*.969,12.531,.054,.255,1.496,k===0)
        if(m.near){
          m.box(edge,0,13.529,.066,10.311,.288,.269,'b')
          m.box(edge,0,10.626,.082,10.325,.322,.317,'b')
        }
      })
      m.drum(ash,0,15.886,0,6.111,2.145,12,6.111,pi/12,false)
      m.drum(edge,0,16.724,0,6.338,.455,12,6.338,pi/12,false)
      m.drum(ash,0,19.139,0,5.784,4.663,12,5.784,pi/12,false)
      m.radial(12,5.623,0,()=>{
        aperture(m,0,20.104,.067,.526,2.152,true)
        if(m.near){
          m.arch(edge,0,20.009,.176,1.193,1.117,.239,.244,11,2.921)
          for(const s of sides){
            m.drum(ash,s*1.273,18.517,.153,.132,3.197,7)
            m.box(edge,s*1.273,19.912,.17,.371,.294,.379,'b')
          }
        }
      })
      m.drum(edge,0,21.43,0,5.983,.267,12,5.983,pi/12,false)
      dome(m,21.648,5.961,4.319,m.near?36:12)
    })
  })
}
function bell(m,b){
  const y=b.level,h=y+6.865
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.96,h-.052,ash,0,2)
    wall(m,w,b.low-.855,y+.814,granite,.042)
    m.box(lead,0,h-.042,.114,w+.096,.157,.306,'b')
    if(i===2)portal(m,y,w)
    else for(let k=0,n=Math.max(1,Math.floor(w/3.021));k<n;k++)aperture(m,(k+.5-n*.5)*w/n,y+4.863,.086,.389,2.648)
  })
  // Use the surveyed footprint below the belfry to preserve collision.
  m.at(-3922.078,y,-1135.106,axis,()=>{
    m.dressed(()=>m.box(ash,0,13.51,0,5.941,13.537,5.941,'d'),2)
    for(const h of [7.006,18.099,20.143])m.box(edge,0,h,0,6.238,.338,6.238,'d')
    m.radial(4,2.983,0,()=>{
      for(const y of [10.48,14.247,17.184])aperture(m,0,y,.078,.348,1.594)
      const y=18.959
      m.wall(0x795e43,0,y,.085,.099,1.084)
      m.wall(0x795e43,0,y+.153,.091,.611,.087)
    })
    m.drum(ash,0,21.886,0,2.982,3.299,8,2.982,pi/8,false)
    m.radial(8,2.779,0,()=>aperture(m,0,22.613,.05,.623,1.954))
    m.drum(edge,0,23.517,0,3.055,.295,8,3.055,pi/8,false)
    dome(m,23.721,2.926,2.157,m.near?24:12)
  })
}
// The existing church fence follows map/s/-8_-3. Keep planting within
// that enclosure, clear of the central path and the outlying bell tower.
function yard(m){
  m.at(-3500,0,-1180,Math.atan2(.533,.846),()=>{
    const point=(x,z)=>[x,heightAt(m,x,z)+.153,z]
    function lawn(l,r,a,b){
      const n=Math.ceil((r-l)/6),p=Math.ceil((b-a)/6)
      const pos=(i,j)=>point(l+(r-l)*i/n,a+(b-a)*j/p)
      for(let i=0;i<n;i++)for(let j=0;j<p;j++){
        m.face(m.shade(0x576c40,.042),pos(i,j),pos(i,j+1),pos(i+1,j+1),pos(i+1,j))
      }
      if(!m.near)return
      for(let i=0;i<n;i++)for(const t of [0,p])m.rod(edge,pos(i,t),pos(i+1,t),.096,4)
      for(let i=0;i<p;i++)for(const s of [0,n])m.rod(edge,pos(s,i),pos(s,i+1),.096,4)
    }
    lawn(-326,-299,205.611,225.802)
    lawn(-291,-270.21,205.611,224.57)
    lawn(-273.125,-270.161,228.681,263.03)
    if(!m.near)return
    for(let j=0;j<10;j++){
      const x=-271.686,z=213.705+j*5.039,h=3.539+2.241*m.random()
      const y=heightAt(m,x,z)+.109
      m.drum(0x5c4836,x,y+.495,z,.082,.981,6)
      m.lathe(m.shade(0x334835,.124),x,y,z,[[0,.456],[.43,.698],[.564,h*.476],[.332,h*.793],[.023,h]],9)
      for(let p=0;p<23;p++){
        // Overlap small upward tufts to break up the conifer outline.
        const t=(p+.35)/23,a=p*2.39996,d=.337*(1.43-t)
        const sx=x+d*Math.sin(a),sz=z+d*Math.cos(a)
        const r=(.165+.113*m.random())*Math.min(1,(1-t)*4)
        const u=y+.466+h*.871*t
        m.lathe(m.shade(0x3a5438,.22),sx,u,sz,[[0,0],[r,.19],[r*.778,.556],[0,.826]],5)
      }
    }
  })
  fence(m)
}

function fence(m){
  // Map/s/-8_-3, type 10. The measured ring is split at the two paths
  // for both physics and visible ironwork.
  const segments=JSON.parse(readFileSync(new URL('../../src/landmarks/blok30.fence.json',import.meta.url)))
  const wrought=0x383c3a
  segments.forEach(([x,z,u,v])=>{
    const distance=Math.hypot(u-x,v-z),n=Math.round(distance/3.4),w=distance/n
    m.at(x,0,z,Math.atan2(v-z,u-x),()=>{
      if(m.near){
        const g=heightAt(m,distance,0)
        m.box(ash,distance,g+.84,0,.233,1.954,.241,'d')
        m.box(granite,distance,g+1.848,0,.322,.105,.323,'d')
      }
      for(let j=0;j<n;j++){
        const c=(j+.5)*w,g=heightAt(m,c,0),p=heightAt(m,j*w,0)
        m.box(edge,c,g+.197,0,w+.023,.631,.208,'lrd')
        m.box(wrought,c,g+1.646,0,w,.064,.068,'lr')
        if(!m.near)continue
        m.box(ash,j*w,p+.84,0,.233,1.954,.241,'d')
        m.box(granite,j*w,p+1.848,0,.322,.105,.323,'d')
        m.box(wrought,c,g+.608,0,w,.061,.063,'lr')
        m.box(wrought,c,g+1.441,0,w,.042,.068,'lr')
        const bottom=g+.481,top=g+1.768
        for(let k=1;k<16;k++){
          const u=(j+k/16)*w,d=.017
          const a=[u-d,bottom,0],b=[u+d,bottom,0],e=[u+d,top,0],f=[u-d,top,0]
          m.face(wrought,a,b,e,f)
          m.face(wrought,b,a,f,e)
        }
      }
    })
  })
}
export default function build(m){
  atSite(m,-3895,-1130,()=>{
    main(m,record(m,203986609))
    bell(m,record(m,769134719))
    yard(m)
  })
}
