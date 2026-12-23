import {rad} from './kit.mjs'
import {edge} from './slavija-nw-common.mjs'
import {raw,ridge,scaffold,hoarding} from './slavija-nw-sitework.mjs'

const origin=[390,649],floors=10,top=ridge(floors)
const a=[-14.54,5.24],b=[14.95,5.23],c=[15,-6.43],d=[5.59,-6.44],e=[5.57,-2.77]
const f=[-2.02,-2.77],g=[-2.02,-6.25],h=[-14.5,-6.24]
function street(m,w) {
  const x=3.158,z=1.226
  raw(m,w,floors,{bays:4,open:[0,2,3],scaff:false})
  // Two narrow scaffold towers flank an open stair bay, with the
  // yellow waste chute and the green hoist mast between them.
  for(const p of [-4.568,4.524])m.at(p,0,0,0,()=>scaffold(m,2.33,top,1.09,-1.24,false))
  if(m.near){
    m.at(-.89,0,0,0,()=>scaffold(m,2,top,1.04,-1.16))
    for(let j=0;j<29;j++){
      const y=1.236+j*1.252
      m.rod(0xdeaf30,[x,y,z],[x,y+1.21,z],.264,9,.337)
      m.rod(j===15?0x285780:0x796443,[x,y-.061,z],[x,y+.018,z],.339,9)
      if(j%3===2)m.rod(0xa99d7e,[x,y,z],[x,y,.285],.091,4)
    }
    m.rod(0x345b77,[x,17.44,z],[x,18.831,z],.335,9,.362)
  }else m.box(0xe5b634,x,18.63,z,.632,37.31,.526)
  hoarding(m,origin,w,1.887)
}
export default function court(m) {
  m.at(0,0,0,40.6*rad,()=>{
    m.plan(0x4a413e,[a,b,c,d,e,f,g,h],-2.03,top,0x929086)
    edge(m,a,b,w=>raw(m,w,floors,{bays:9,open:[0,3,7],hoist:false}))
    edge(m,b,c,w=>raw(m,w,floors,{bays:4,open:[2],bright:true,scaff:false}))
    edge(m,h,a,w=>street(m,w))
    // Above the adjoining #45, the light-well notch is exposed.
    for(const [p,q] of [[c,d],[d,e],[e,f],[f,g],[g,h]])edge(m,p,q,w=>{
      m.wall(0x998471,0,top-6.45,.037,w,12.907)
      const n=Math.round(w/3.34)
      for(let j=0;j<n;j++)for(let r=0;r<4;r++){
        const x=w*((j+.5)/n-.5)
        m.reflect(()=>m.wall(0x3f4c56,x,top-1.84-r*3.207,.074,1.71,2.39))
      }
      for(let r=0;r<5;r++)m.wall(0xb0a398,0,top-.224-r*3.207,.121,w,.324)
    })
    m.box(0x9d9184,4.31,top+.828,.628,5.617,1.76,4.501,'d')
    m.box(0x716d66,4.31,top+1.74,.628,5.784,.23,4.668,'d')
  })
}

