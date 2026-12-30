// Zemunska gimnazija. The Nemanjina wing has a low assembly hall
// between three-storey end pavilions. Dimensions in metres.
import {range,pi,sin,cos} from './kit.mjs'
import {clay,sides,iron,sign} from './zemun-kit.mjs'
import {plot,pane,portal,ivory,roundel,balcony,yard} from './zemun-park-kit.mjs'
const anchor=[-3877.5,-3499.1],plaster=0xf3e6d1,recess=0xe4d5bd,base=0xb0a698
const roof=0xb15a3b,metal=0x483d39
function crown(m,w,y,h,year=false){
  m.box(ivory,0,y-.32,.139,w,.87,.42,'bd')
  m.gable(ivory,0,y,.35,w,h,.52,metal)
  if(!m.near)return
  m.gable(recess,0,y-.14,.377,w-.72,h-.16,.047)
  for(const s of sides)m.rod(ivory,[s*(w/2+.15),y,.418],[0,y+h+.081,.418],.144,5)
  if(year)sign(m,metal,'1914',0,y-.32,.426,.37,.19)
}
function pilaster(m,x,h,w=.55){
  m.box(ivory,x,(h+1.15)/2,.061,w,h-1.15,.18,'bd')
  if(!m.near)return
  for(let y=1.65;y<h-.23;y+=.59)m.wall(0xc7bfaf,x,y,.161,w,.023)
}
function wing(m,w,n,front=false){
  m.box(base,0,.38,.016,w,1.88,.092,'bd')
  m.box(ivory,0,14.25,.065,w+.17,.34,.467,'b')
  m.box(ivory,0,13.78,.043,w,.21,.227,'b')
  const step=(w-1.64)/n
  range(n,(step*n-step)/-2,(step*n-step)/2,(x,i)=>{
    const width=Math.min(step*.72,2.52)
    const mid=i===(n-1)/2
    m.wall(recess,x,7.44,.018,step-.49,12.16)
    for(let j=0;j<3;j++){
      pane(m,x,1.95+j*4.14,width,j===0?3.15:2.65,{arch:j===0?.92:0,blind:(i+j*2)%5===2})
      if(j&&m.near){
        m.wall(0xd4c7b5,x,1.19+j*4.14,.041,width,.8)
        m.wall(plaster,x,1.19+j*4.14,.059,width-.134,.66)
      }
    }
    if(m.near){
      m.wall(0x504a42,x,.61,.081,1.42,.552)
      range(7,x-.62,x+.62,u=>m.wall(base,u,.61,.097,.045,.552))
    }
    if(!front&&mid)balcony(m,x,5.95,3.15)
  })
  for(const s of sides){
    const x=s*(w*.5-.57)
    pilaster(m,x,14.1,.93)
    if(m.near){
      roundel(m,x,12.88,.254,metal)
      for(const j of [-1,0,1])m.wall(metal,x+j*.24,12.02,.175,.051,j?1.41:1.02)
    }
    if(front)pilaster(m,s*step*.5,14.67,.536)
  }
  if(front)crown(m,4.58,14.49,.94,true)
}
function clock(m){
  m.at(0,11.38,-4.17,0,()=>{
    m.box(0x393634,0,1.68,0,1.92,3.36,1.92)
    m.radial(4,.967,2.164,()=>{
      m.rod(ivory,[0,0,-.03],[0,0,.037],.532,24,.532,true)
      if(!m.near)return
      for(let i=0;i<12;i++){
        const a=i*pi/6
        m.rod(iron,[sin(a)*.406,cos(a)*.406,.061],[sin(a)*.49,cos(a)*.49,.061],.018,4)
      }
      m.rod(iron,[0,0,.073],[-.238,.195,.073],.038,5)
      m.rod(iron,[0,0,.08],[.391,.128,.08],.03,5)
    })
    m.lathe(0x443c39,0,0,0,[[1.61,3.31],[1.25,3.53],[1.15,3.98],[.52,4.25],[.19,4.61],[0,4.68]],4,pi/4,false)
    m.drum(iron,0,5,0,.047,1.1,6)
    m.ball(iron,0,4.75,0,.16,.16,.16,7,4)
  })
}
function hall(m){
  m.box(base,0,.32,.034,26.7,1.75,.131,'bd')
  m.box(ivory,0,8.76,.12,26.73,.41,.42,'b')
  m.at(0,8.89,-4.21,0,()=>clay(m,27,9.37,3.57,roof,0,.48))
  for(const s of sides){
    for(const j of [0,1,2])for(const floor of [0,1])pane(m,s*(7.16+j*2.04),1.91+floor*3.45,1.38,2.14,{bays:2,blind:j===floor})
    pilaster(m,s*6,8.87)
    pilaster(m,s*2.04,9.13,.797)
    if(m.near)roundel(m,s*2.04,8.24,.307,metal)
    m.rod(metal,[s*6.55,0,.164],[s*6.55,8.8,.164],.063,6)
  }
  for(const x of [-4.02,0,4.02]){
    m.wall(recess,x,4.51,.024,3.45,6.76)
    pane(m,x,3.91,2.69,3.48,{arch:1.16,blind:x!==0})
    if(x){
      m.wall(ivory,x,2.55,.065,2.9,1.62)
      m.wall(plaster,x,2.55,.074,2.67,1.43)
    }
  }
  portal(m,0,1.92,3.02)
  crown(m,5.12,9.25,1.18,true)
  clock(m)
}
export default function gimnazija(m){
  const school=plot(m,anchor,-9388021)
  school.shell(plaster,8.83)
  school.courtyard(w=>yard(m,w,[3.2,6.98]))
  school.face(6,5,()=>{
    // Keep the inner court open. Front and back bars meet the long wings.
    for(const s of sides){
      const w=s>0?11.97:11.48,x=s>0?18.83:-19.02
      const wing=s>0
        ?[[13.2,.8],[25.29,.81],[25.33,-31.35],[23.67,-31.35],[23.76,-57.16],[13.2,-57.16]]
        :[[-13.29,.66],[-25.06,.66],[-24.73,-57.16],[-13.29,-57.16]]
      m.plan(plaster,wing,8.62,14.37)
      m.at(s>0?13.2:-13.29,0,-28.4,s*pi/2,()=>yard(m,38.2,[11.54]))
      m.box(0xc4ab90,x,14.285,-28.28,w+.67,.191,58.84)
      m.at(x,14.3,-28.28,pi/2,()=>clay(m,58.86,w+.7,3.64,roof,.5,.25))
      m.box(0xd5c2a8,x,14.276,-4.18,w+.91,.134,10.86)
      m.at(x,14.32,-4.18,0,()=>clay(m,w+.93,10.88,3.24,roof,.47,.37))
    }
    m.box(recess,0,10.92,-52.9,28,4.74,8.54,'d')
    m.at(0,13.25,-52.9,0,()=>clay(m,30,9.8,3.44,roof,0,.26))
    m.at(0,0,-48.63,0,()=>yard(m,25.5,[11.41]))
    hall(m)
  })
  for(const [a,b,n,front] of [[8,7,3,true],[4,3,3,true],[3,2,9],[1,0,7],[9,8,15],[0,9,13]]){
    school.face(a,b,w=>wing(m,w,n,front))
  }
}
