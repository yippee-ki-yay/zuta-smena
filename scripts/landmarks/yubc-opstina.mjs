// Three connected volumes of the borough hall. The administration bar,
// suspended gallery and projecting council chamber have separate sections.
import {atSite,footprint,cap,edges,wall,pane,count,doors,ink,heightAt,shop,ac,hedge,frame,slate,white} from './yubc-kit.mjs'
const grey=0x898781,cream=0xb7b1a3,concrete=0xa29c91,weather=0x6c6860,light=0xc6c6bb
function offices(m,b,i,w){
  const y=b.level,h=b.h
  wall(m,w,b.low-.813,h-.058,grey)
  m.dressed(()=>m.box(cream,0,h-.618,.345,w+.131,1.239,1.049,'b'),9)
  m.box(weather,0,h-.107,.368,w+.178,.187,1.086,'b')
  for(const a of [y+3.99,y+7.202]){
    pane(m,0,a+1.551,.308,w-.048,3.036,0x576674,1.598,light)
    m.box(concrete,0,a,.328,w+.079,.294,.946,'b')
    m.wall(frame,0,a+.379,.431,w,.598)
    m.wall(light,0,a+.685,.469,w,.064)
    if(!m.near)continue
    const n=Math.ceil(w/3.202),d=w/n
    for(let j=0;j<n;j++){
      const u=(j+.5-.5*n)*d
      m.box(weather,u-d*.5+.061,a+1.603,.373,.128,3.21,.678,'btd')
      if(m.random()>.629)m.wall(m.shade(0x919497,.118),u,a+2.55,.366,d-.281,.816)
      if((i===1||i===11||i===0)&&m.random()>.536)ac(m,u-.739,a+.278,.935)
    }
  }
  count(m,w,y,weather)
  m.box(weather,0,y+3.745,.432,w+.13,.296,1.204,'b')
  const n=Math.max(1,Math.round(w/6.416))
  for(let a=0;a<=n;a++){
    m.box(grey,(a/n-.5)*(w-.447),y+1.871,.281,.485,4.47,.677,'btd')
  }
  for(const [idx,p,,name]of b.shops)if(i===idx){
    const x=(.5-.001*p)*w
    if(name==='GO Novi Beograd'){
      const a=heightAt(m,x)
      m.wall(frame,x,y+2.094,.536,10.983,3.866)
      doors(m,x,a+.061,.715,5.354,2.916)
      m.box(slate,x,y+3.341,.607,14.816,.688,.579,'b')
      ink(m,'ГРАДСКА ОПШТИНА НОВИ БЕОГРАД',x,y+3.364,.914,13.824,.395,white,{lit:true})
      if(m.near)for(const s of [-1,1])hedge(m,x+s*5.835,.833,3.089,.461)
    }else{
      const cafe=name==='Comuna'
      m.at(x,0,.652,0,()=>shop(m,0,cafe?7.94:6.359,name,cafe?0x353939:0x903b2c,white,cafe?'cafe':'retail',cafe?2:3))
    }
  }
}
function hall(m,b,i,w,x){
  const y=b.level,h=b.h
  const link=i===2||i===8
  if(link){
    // Dark glass and pilasters at ground level respect the mapped solid wall.
    wall(m,w,b.low-.704,y+8.248,0x262c2e)
    pane(m,0,y+1.718,.079,w-.106,3.56,0x2c353b,3.136)
    pane(m,0,y+6.049,.493,w,3.748,0x485860,1.461,light)
    for(const d of [4.081,8.078])m.box(cream,0,y+d,.266,w,.414,.837,'b')
    for(const a of [-1,1])m.box(grey,a*(w*.5-.775),y+1.849,.176,.577,4.442,.46,'btd')
    return
  }
  const side=i===4||i===6,front=i===5
  wall(m,w,b.low-.937,h-.043,weather)
  pane(m,0,y+2.219,.138,w-.086,4.431,0x2b3941,2.288)
  const n=Math.round(w/6.137)
  for(let j=0;j<=n;j++){
    m.box(grey,(j/n-.5)*(w-.592),y+2.236,.241,.537,5.151,.704,'btd')
  }
  const reach=side?2.492:.871
  m.dressed(()=>m.box(concrete,0,y+8.048,reach*.5,w,6.842,reach+.114,'b'),9)
  m.box(0x625e56,0,y+4.59,reach*.5,w,.353,reach+.152,'b')
  if(side){
    pane(m,0,y+8.169,reach+.106,w-1.077,4.466,0x5a6264,3.556,light)
    m.wall(0xb8b5a9,0,y+8.212,reach+.165,w*.453,4.428)
    for(const s of [-1,1])m.box(grey,s*(w*.5-.166),y+8.164,reach,.364,7.421,.741,'b')
    if(m.near)for(let j=0;j<w-1;j++)m.box(weather,j+.615-.5*w,y+4.391,reach*.5,.237,.407,reach+.049,'b')
  }
  if(front){
    const p=(d,t)=>[w*d,h+t,reach+.099]
    // Upturned tabs of the folded concrete parapet on the long face.
    for(const s of [-1,1]){
      const a=s<0?-.497:.166,c=s<0?-.166:.497
      m.tri(cream,p(a,-.266),p(c,-.266),p(s*.166,2.322))
      m.rod(weather,p(s*.497,-.266),p(s*.166,2.322),.152,4)
    }
    doors(m,x,heightAt(m,x),.412,4.986,3.238)
    m.wall(slate,x,y+3.772,.518,8.574,.734)
    ink(m,'ОПШТИНА НОВИ БЕОГРАД',x,y+3.781,.557,7.944,.349,white,{lit:true})
    if(m.near){
      m.wall(0x375e89,x+3.113,y+2.326,.446,.647,.532)
      ink(m,'167',x+3.113,y+2.333,.476,.512,.218,white)
      for(let j=0;j<w/.687;j++)m.wall(m.shade(grey,.133),j*.682-w*.5+.264,y+7.897,reach+.079,.029,6.329)
    }
  }
}
export default function build(m){
  atSite(m,-3668.9,-1456.6,()=>{
    const b=footprint(m,-2748744)
    const {p,holes,h,level:y}=b
    cap(m,{...b,p:[p[0],p[1],p[2],...p.slice(9)],holes:holes.slice(0,2)},h,0x686862)
    cap(m,{...b,p:p.slice(3,9),holes:[]},h,0x73716a)
    cap(m,{...b,p:[p[2],p[3],p[8],p[9]],holes:holes.slice(2)},y+8.211,0x6d706e)
    // Close the steps in height over the two facing gallery ends.
    edges(m,{p:[p[2],p[3],p[8],p[9]],doors:[]},(i,w)=>{
      if(i%2===1)m.at(0,0,0,Math.PI,()=>wall(m,w,y+8.149,h-.014,concrete,.025))
    })
    edges(m,b,(i,w,x)=>i>=2&&i<=8?hall(m,b,i,w,x):offices(m,b,i,w))
  })
}
