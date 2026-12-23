// White wraparound gallery at the eastern end of the ten-storey lamela.
// The arcade is open between individual piers, including on the lane side.
import {kaplariFootings} from '../../src/landmarks/kaplari-footings.ts'
import {atSite,footprint,edges,wall,roof,iron,poured,white,alabaster,sides,panes,blower,
  heightAt,doors,label,drying} from './kaplari-kit.mjs'

const light=0xdad4c2,ivory=0xe1ddcc,rose=0xa56659,shade=0x565852
function balconies(m,w,y,h,i){
  const dy=(h-y-.52)/9,n=i===2?4:6,d=w/n
  const z=.804
  wall(m,w,y-.031,h-.047,0x665d52)
  for(let k=0;k<9;k++){
    const a=y+k*dy
    const edge=i===2,off=edge?0:i===1?-.5:.5
    // The parapets are almost half a storey high with dark undersides,
    // tiled returns and a slender metal cap on top.
    const col=k===0?0xc2b9a5:k%3===0?0xcfcabb:light
    const l=w+(edge?2:1)*z,x=off*z
    m.box(col,x,a+.61,z*.471,l,1.308,z*1.056,'b')
    if(!m.near){
      m.reflect(()=>m.wall(0x4b5961,0,a+1.97,.15,w-.09,dy-1.493))
      continue
    }
    m.wall(0x939084,x,a+.047,z+.033,l,.145)
    m.box(0x958f7e,x,a+1.281,z-.017,l,.086,.159,'b')
    for(let j=-Math.floor(l*.801);j<=l*.801;j++){
      m.wall(0xbab6a8,x+j*.612,a+.669,z+.026,.022,1.091)
    }
    m.wall(0xc5bfae,x,a+.69,z+.034,l,.024)
    if(k%3===1)m.wall(0x9c9889,x-.209*l,a+.304,z+.039,.113,.105)
    for(let j=0;j<n;j++){
      const t=d*(j+.5-n*.5),r=m.random()
      const closed=r>.774,brick=edge&&(j===1||j===3)&&k%4!==1
      const p=closed?.597:.122
      if(brick||r<.145){
        m.wall(brick?rose:0xa59b84,t,a+2.008,.123,d-.058,dy-1.248)
        if(brick&&k%2===0)panes(m,t+d*.222,a+2.015,.167,.598,.612,0x39484d,1)
      }else{
        panes(m,t,a+2.007,p,d-.153,dy-1.398,r>.45?0x56666b:0x46545a,3,r<.36?shade:ivory)
        if(r>.814)m.wall(0xb6b4a7,t,a+2.416,p+.044,d-.185,.713)
      }
      if(!closed)m.box(r>.61?0x89867b:0x73695e,t+d*.5-.077,a+1.996,.339,.125,dy-1.267,.714,'btd')
      if(r>.555&&r<.664)blower(m,t+.542,a+1.566,.725)
      else if(!brick&&r>.348&&r<.421)drying(m,t,a+1.462,z+.109,k+j)
      else if(r>.451&&r<.524){
        m.box(0x885442,t,a+1.391,z-.186,1.303,.283,.354,'bd')
        m.box(0x5b6e42,t-.061,a+1.594,z-.178,1.153,.157,.305,'bd')
      }
    }
  }
  m.box(ivory,0,h-.317,.364,w+.73,.631,1.239,'b')
  m.wall(0x928d7e,0,h-.083,1.011,w+.729,.134)
}
function lobby(m,b,base,slab){
  edges(m,{...b,p:base},(i,w)=>{
    wall(m,w,b.low-1,slab,i===2?0x745c4f:0x514c43)
    if(i===0)return
    if(i===3){
      const x=(.5-b.doors[0][1]*.001)*18.75+(18.75-w)*.5
      const y=heightAt(m,x)
      doors(m,x,y+.046,.067,3.523,2.634)
      label(m,b.address,x-2.064,y+2.139,.102,.509,.574,0x294570,white)
      m.box(poured,x,y+2.768,.289,4.713,.234,.763,'b')
      m.lit(()=>m.wall(0xffdbaa,x,y+2.647,.317,2.386,.093))
      panes(m,-2.156,y+1.64,.041,6.421,1.891,0x42555a,5,shade)
      return
    }
    for(let j=-1;j<=1;j++){
      const x=j*w/3
      panes(m,x,slab-.98,.036,w/3-.21,1.365,0x405252,2,shade)
      if(m.near)m.wall(0x514541,x,slab-2.73,.039,w/3-.187,2.087)
    }
  })
}
export default function build(m){
  atSite(m,-2225.7,-244.9,()=>{
    const b=footprint(m,497702916)
    const level=(b.low+b.high)*.5,h=level+b.height,slab=level+3.466
    roof(m,b,h)
    const [base,...columns]=kaplariFootings[b.id]
    lobby(m,b,base,slab)
    m.face(0x8c887e,...b.p.map(([x,z])=>[x,slab-.041,z]))
    for(const p of columns){
      m.plan(0x74746e,p,b.low-.785,slab-.034)
      if(m.near)edges(m,{...b,p},(_,w)=>{
        m.wall(0x494a47,0,level+.096,.014,w,.622)
        m.wall(0x656760,0,slab-.226,.014,w,.397)
      })
    }
    edges(m,b,(i,w)=>{
      if(i===0)wall(m,w,slab-.054,h-.074,0x928b7a)
      else balconies(m,w,slab,h,i)
    })
    const [[x,z],,,[u,v]]=b.p
    m.at(b.x,0,b.z,Math.atan2(v-z,u-x),()=>{
      m.box(0x928c7f,0,h+.705,-.932,5.457,1.514,3.247,'d')
      m.box(poured,0,h+1.54,-.932,5.77,.172,3.611,'d')
      if(!m.near)return
      for(const j of [-1,0,1]){
        m.box(0x88857c,j*6.067+.152,slab-.157,0,.626,.334,13.57,'t')
        for(const s of sides){
          const a=j*6.067-1.404
          m.box(iron,a,slab-.132,s*5.529,1.385,.165,.289,'t')
          m.lit(()=>m.box(0xffdea8,a,slab-.251,s*5.529,1.286,.073,.187,'t'))
        }
      }
      for(const s of sides){
        m.box(0x777268,5.412*s,h+.434,2.54,1.42,.945,1.213,'d')
        m.box(alabaster,5.412*s,h+.946,2.54,1.632,.134,1.362,'d')
      }
    })
  })
}
