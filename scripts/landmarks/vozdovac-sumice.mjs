// Šumice, Ustanička 125a. The rear of the hall is a storey uphill.
import {range,pi,cos,sin} from './kit.mjs'
import {edge,level,doors,paving} from './istok-kit.mjs'
import {plot} from './east-plots.mjs'
import {sign} from './lettering.mjs'
import {flag} from './zemun-centre-kit.mjs'
import {ribbon,steel} from './ustanicka-kit.mjs'
const site=[2419.7,2847.05],stone=0xd8c9a1,pale=0xebe4d3,aluminium=0xabacad

function canopy(m){
  const point=(t,z)=>[3.675*cos(t),2.79+1.139*sin(t),z]
  m.archFill(pale,0,2.79,4.94,3.675,1.139,24)
  m.arch(steel,0,2.79,4.96,3.675,1.139,.048,.086,24)
  for(let i=0;i<18;i++){
    const a=pi*i/18,b=pi*(i+1)/18
    const q=[point(a,4.94),point(a,.04),point(b,.04),point(b,4.94)]
    m.finish('canvas',()=>{m.face(0xe7e2d6,...q);m.face(0xb8b4aa,...q.reverse())})
  }
  for(const k of [-1,1]){
    m.box(aluminium,k*3.484,1.2,4.74,.181,3.26,.209)
    m.box(pale,k*3.48,2.702,2.48,.442,.288,4.91)
    if(!m.near)continue
    m.box(0x739334,k*3.48,1.37,4.877,.191,1.947,.055)
    for(const z of [1.6,3.39,4.792])m.arch(steel,0,2.756,z,3.523,1.049,.059,.092,16)
    m.rod(steel,[k*2.47,.94,1],[k*2.47,.671,4.91],.041)
    for(const z of [1,4.91])m.rod(steel,[k*2.47,-.44,z],[k*2.47,1.01-z*.069,z],.041)
    // Three trees in the club crest.
    for(let i=-1;i<=1;i++){
      const x=k*2.091+i*.18
      m.arch(0x454951,x,3.325,4.988,.111,.197,.024,.021,8,.151)
      m.wall(steel,x,3.131,5.002,.028,.191)
    }
  }
  if(m.near){
    sign(m,0x21314a,'ШУМИЦЕ',0,2.962,4.99,.46,.203,0,.985)
    for(const z of [1.33,3.77])m.lit(()=>m.box(0xffebca,0,3.671,z,2.77,.11,.15))
  }
}
function main(m,w){
  const bay=w/7
  m.box(0xc1b38f,0,6.85,.316,w+.28,1.69,1.031,'bd')
  m.box(steel,0,7.728,.25,w+.43,.108,1.27)
  for(let i=-3;i<=3;i++){
    const x=i*bay
    m.box(m.shade(stone,.048),x,6.845,.669,bay-.046,1.683,.426,'bd')
    m.box(0x989792,x,3.219,.185,bay,1.047,.42,'b')
    m.at(x,0,.418,0,()=>ribbon(m,0,4.799,bay-1.06,1.944,3,pale))
    if(i)ribbon(m,x,1.656,bay-1.06,1.824,3,aluminium)
    else{
      doors(m,0,.111,0,5.82,6,steel,2.708)
      canopy(m)
      for(const s of [-1,1])m.at(s*1.635,5.85,.859,0,()=>flag(m,0,1.07,0))
    }
  }
  range(8,-w/2+.14,w/2-.14,x=>{
    m.drum(stone,x,2.846,.498,.443,6.624,12)
    m.box(stone,x,6.85,.59,1.046,1.698,1.134,'b')
    m.drum(0x887d6a,x,.263,.498,.459,1.136,12)
  })
  if(!m.near)return
  paving(m,site,0,8.1,9.3,16.39,0xb5afa2,.064)
  for(const x of [-7,-4.87,4.87,7]){
    const z=8.72,y=level(m,site,x,z)+.04
    m.drum(0x958f84,x,y+.236,z,.439,.562,8,.541)
    m.drum(0xc6bdab,x,y+.561,z,.559,.118,8)
    m.finish('foliage',()=>m.ball(0x4e682a,x,y+.732,z,.528,.259,.523,7,4))
  }
}

export default function sumice(m){
  const {plan,low}=plot(site,134579246)
  m.plan(stone,plan,low-1,7.67,0x827e73)
  edge(m,plan,21,w=>{
    main(m,w)
    m.box(0xcac0ad,0,9.93,-30.87,36.94,5.76,43.72)
    m.finish('sheet',()=>m.box(0x96968b,0,12.931,-30.87,37.58,.419,44.36))
    for(const k of [-1,1])m.at(0,0,-30.87,k*pi/2,()=>{
      m.at(0,0,18.492,0,()=>ribbon(m,0,10.21,41.61,2.12,22,steel))
    })
    if(m.near)range(12,-16.4,16.4,x=>m.box(0xb5b4a9,x,13.182,-30.87,.089,.111,44.34))
  })
  for(let i=0;i<plan.length;i++)if(i!==21)edge(m,plan,i,w=>{
    m.box(stone,0,7.193,.155,w,.899,.407,'b')
    if(w<4)return
    const n=Math.ceil(w/6.1),pitch=w/n
    range(n,(pitch-w)/2,(w-pitch)/2,x=>{
      const y=Math.max(level(m,site,x-pitch/2),level(m,site,x+pitch/2))
      if(y<4.95)ribbon(m,x,5.778,pitch-.697,1.329,3)
      if(y<2.19)ribbon(m,x,3.411,pitch-.697,1.431,3)
      if(m.near&&y<5.5)m.box(stone,x-pitch*.46,(6.97+y)/2-.79,.149,.516,8.55-y,.51,'b')
    })
  })
}
