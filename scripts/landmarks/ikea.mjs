// IKEA at Bubanj Potok: a blue shed, a yellow entrance on the car park side
// and letters on the walls and over the roof. The site rises to the south.
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {walls,ribbon,ribs,stair,pose,facing,inset,level} from './gray-kit.mjs'
export const site=[8130,11095]
const BLUE=0x2f6fc4,RIB=0x3d7dd0,YELLOW=0xf6cf2f,INK=0xffd52a,plot=tilePlots([[15,21],[16,21],[15,22],[16,22]])
const TOP=13.4
export default function ikea(m){
  const {plan,low}=plot(site,514435708)
  m.plan(BLUE,plan,low-.6,TOP,0xb8bcbd)
  // The parapet and the plant behind it.
  m.plan(0x9ea3a5,inset(plan,1.2),TOP,TOP+.12,0xaeb2b3)
  const letters=(x,y,z,k,w=.34)=>{sign(m,INK,'IKEA',x,y,z,k,w);if(m.near)m.at(0,0,-.12,0,()=>sign(m,0xc79a12,'IKEA',x+.08,y-.08,z,k,w))}
  walls(m,plan,(w,i,nx,nz)=>{
    const [X,,Z]=m.here([0,0,0]),g=level(m,site),yellow=X>-79&&X<-48&&Z>-38&&Z<4
    if(yellow){
      m.box(YELLOW,0,(TOP+g-.6)/2-.2,.1,w+.2,TOP-g+.6,.24,'b');ribs(m,0xe5bd25,w,g,TOP-g-.5,.23)
      if(w>30){
        // The way in, under a glass front as wide as the block.
        ribbon(m,0x4d6675,0,g+2.4,.26,w-6,4.2,16,0xe9ecee);m.box(0xf0c81f,0,g+4.9,1.8,w-2,.35,3.8)
        ribbon(m,0x53707f,0,g+8.6,.26,w-9,2.6,18,0xe9ecee)
        if(m.near)for(let x=-w/2+3;x<=w/2-2;x+=(w-5)/5)m.rod(0xc7ccce,[x,g,3.4],[x,g+4.8,3.4],.14,8)
      }else{ribbon(m,0x53707f,0,g+8.4,.26,Math.min(w-3,14),2.9,8,0xe9ecee);if(w>15)stair(m,-2,g+5.2,1.3,8,g,1)}
      return
    }
    ribs(m,RIB,w,g,TOP-g-.4)
    m.box(0xdfe3e4,0,TOP-.06,.02,w+.1,.2,.2,'b');m.box(0x6f777c,0,g+.2,.06,w,.7,.14,'b')
    if(nx<-.3&&nz<-.3&&w>60){
      // The long front with a gallery of glass.
      letters(-w*.18,TOP-5.1,.24,4,.33)
      ribbon(m,0x5b7a8a,w*.2,g+8.8,.1,w*.5,1.7,24,0xdfe6ea);ribbon(m,0x4d6675,0,g+2.1,.1,w-8,3.4,30,0xdfe6ea)
      m.box(YELLOW,0,g+4.5,2,w-3,.45,4);if(m.near)for(let x=-w/2+4;x<w/2;x+=9)m.rod(YELLOW,[x,g,3.7],[x,g+4.4,3.7],.16,8)
    }else if(nx<-.3&&nz<-.3&&w>30){
      letters(0,TOP-5.1,.24,3.6,.34);sign(m,0xf6f8f8,'Vizija doma',.6,TOP-7,.24,1.15,.17,0,.82)
      if(m.near){ribbon(m,0x7d8f97,-2,g+1.2,1.6,12,2.2,7,0xb9bec0,0);m.box(0xc7ccce,-2,g+2.4,1.1,12.4,.1,1.5)}
    }else if(nx<-.3&&nz>.3&&w>60){
      // Stairs from the restaurant floor and the big corner window.
      ribbon(m,0x5b7a8a,w/2-6.5,TOP-4.4,.1,9,3.2,7,0xdfe6ea);m.box(0xaab0b2,w/2-6.5,TOP-2.5,1,10,.16,2)
      m.box(0xd9b27a,w/2-5.4,g+2,.1,8,3.2,.12,'b')
      for(const x of [-26,-4]){const f=level(m,site,x+4,1.3);stair(m,x,f+4,1.3,7,f,1);m.box(0x5a6065,x-1.2,f+5.1,.05,1.1,2.1,.1,'b')}
      if(m.near)m.box(0xcf2b26,5,g+1.5,.3,.9,2,.6)
    }else if(nx>.3&&nz>.3&&w>90){
      // Loading docks with white canopies along the back.
      for(let k=0;k<9;k++){
        const x=-w/2+12+k*(w-24)/8,f=level(m,site,x,2)
        m.box(0xe9ecec,x,f+4.8,1.9,8,.5,3.8);m.box(0x8b9195,x,f+2.1,.06,4,4,.12,'b')
        if(m.near){for(const s of [-1,1])m.box(0x22262a,x+s*2.2,f+2.1,.3,.45,4.1,.6);if(k%3===1){m.box(0xf1f2f2,x,f+2.6,5.4,2.5,2.9,9.5);for(const z of [2.2,3.4,8])m.box(0x202326,x,f+.6,z,2.4,1,.9)}}
      }
      letters(-w/2+16,TOP-4.6,.24,3.2)
    }else if(nx>.3&&w>60){ribbon(m,0x5b7a8a,-w*.25,TOP-3.6,.1,w*.3,1.6,16,0xdfe6ea);letters(w*.22,TOP-4.9,.24,3.6)}
  })
  // Letters on a frame over the roof, seen from the slope behind.
  pose(m,site,8085,11140,facing(-.7,.7),()=>{
    letters(0,TOP+.8,.2,3.8,.34)
    for(let x=-7;x<=7;x+=3.5){m.rod(0x8e9497,[x,TOP,0],[x,TOP+5,0],.09,4);m.rod(0x8e9497,[x,TOP+4.4,0],[x,TOP,-3.2],.07,4)}
    m.box(0x8e9497,0,TOP+.7,0,16,.14,.14);m.box(0x8e9497,0,TOP+4.7,0,16,.14,.14)
  })
  for(const [x,z,w,d] of [[8110,11080,9,5],[8150,11060,12,6],[8170,11095,9,6],[8120,11120,7,5],[8190,11060,7,4],[8140,11130,10,5]])
    pose(m,site,x,z,facing(.7,.7),()=>{m.box(0xaeb4b6,0,TOP+1.2,0,w,2.4,d,'d');if(m.near)for(let k=-1;k<2;k++)m.drum(0x6d7376,k*w/3.4,TOP+2.5,0,.9,.25,12)})
}
