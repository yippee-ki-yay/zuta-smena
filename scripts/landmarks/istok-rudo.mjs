// The three stepped slabs of the Eastern Gate. The low, full-length
// plinth crosses the road at first-floor height. Successive terraces
// stop short of the previous floor plate on the outside of the circle.
import {gardenBeds,towers,piers,halfDepth as depth} from '../../src/landmarks/rudo.ts'
import {ground} from './ground.mjs'
import {range,pi,cos,sin,tint} from './kit.mjs'
import {doors,plate,level} from './istok-kit.mjs'
import {concreteBay,ribbon,concrete,steel} from './ustanicka-kit.mjs'
const anchor=[4150,2842],pitch=2.838,deck=4.87
const levels=[4,8,12,16,20,24,28]
function sides(m,no,start,end,w){
  const lo=deck+start*pitch,hi=deck+end*pitch
  for(const k of [-1,1]){
    m.at(w/2,0,k*depth,k===1?0:pi,()=>{
      const n=Math.round(w/5.46),step=w/n
      if(!m.near){
        range(end-start,lo+1.55,hi-1.29,y=>m.wall(0x656567,0,y,.066,w-.69,1.38))
        return
      }
      for(let f=start;f<end;f++){
        const y=deck+pitch*f
        range(n,(step-w)/2,(w-step)/2,(x,j)=>{
          // The last bay under each terrace is a full-height service wall.
          if(start>0&&j===(k>0?n-1:0)){
            m.wall(m.shade(0xaba599,.062),x,y+1.42,.031,step-.074,2.807)
            m.wall(0x928c81,x,y+1.42,.058,.057,2.814)
            if(f===end-1)m.wall(steel,x,y+2.15,.074,.44,.38)
          }else concreteBay(m,x,y,step,Math.floor(m.random()*491))
        })
        m.wall(0x6e685e,0,y,.067,w,.062)
      }
      range(n+1,-w/2,w/2,x=>m.box(0xa29d93,x,(lo+hi)/2,.105,.108,hi-lo,.24,'b'))
    })
  }
  // The courtyard end has a single vertical strip of dark loggias.
  for(const k of [-1,1])m.at(k<0?0:w,0,0,-k*pi/2,()=>{
    const inner=k<0
    m.box(0x777469,0,(lo+hi)/2,.08,inner?4.36:2.32,hi-lo,.173,'bd')
    for(let f=start;f<end;f++){
      const y=deck+pitch*f
      if(inner){
        m.wall(0x383b3c,0,y+1.441,.181,4.13,2.64)
        m.box(m.shade(0x92877a,.16),0,y+.536,.27,4.22,.94,.28,'b')
        if(m.near){
          if((no+f)%3===0)m.at(0,0,.16,0,()=>ribbon(m,0,y+1.806,3.96,1.54,4))
          m.wall(steel,0,y+1.098,.433,4.22,.077)
        }
      }
      for(const s of [-1,1]){
        if(m.near)concreteBay(m,s*5.76,y,6.53,(no+f*7+s*3)%22)
        else m.wall(steel,s*5.76,y+1.56,.11,5.97,1.47)
      }
    }
    if(m.near)for(const x of [-9.32,-2.32,2.32,9.32])m.box(0x938e87,x,(hi+lo)/2,.061,.21,hi-lo,.349,'b')
  })
}
export default function rudo(m){
  for(const [x,z] of gardenBeds){
    m.at(x-anchor[0],0,z-anchor[1],-.03,()=>{
      // Step the edging with the slope around the circular street.
      for(let i=-3;i<=3;i++){
        const u=i*2,y=level(m,anchor,u)
        m.box(0xafaa9a,u,y-.051,0,2,.767,4.69,'d')
        m.finish('foliage',()=>m.box(m.shade(0x5a7139,.116),u,y+.39,0,2,.141,4.21))
        if(m.near)for(const s of [-1,1]){
          m.box(0xc2bba9,u,y+.343,s*2.22,2,.111,.316)
          m.finish('foliage',()=>m.ball(m.shade(0x415d29,.161),u,y+.59,s*1.48,1.181,.418,.576,7,4))
        }
      }
    })
  }
  for(const [i,t] of towers.entries()){
    const {x,z,a,length,road}=t
    const local=(u,v)=>ground(x+u*cos(a)-v*sin(a),z+v*cos(a)+u*sin(a))
    const base=local(0,0)
    m.at(x-anchor[0],base-ground(...anchor)+.02,z-anchor[1],a,()=>{
      for(const [u,v] of piers(t)){
        m.box(0x88847d,(u+v)/2,(deck-4)/2,0,v-u,deck+4,2*depth,'d')
        if(!m.near)continue
        for(const k of [-1,1])m.at((u+v)/2,0,k*depth,k>0?0:pi,()=>{
          const n=Math.floor((v-u)/3.57),step=(v-u)/n
          range(n,(step-v+u)/2,(v-u-step)/2,(px,j)=>{
            const y=local((u+v)/2+px*k,k*depth)-base
            m.box(0xb6b0a6,px-step/2+.14,(deck+y)/2-.16,.089,.38,deck-y+.45,.297,'bd')
            if(j===1)doors(m,px,y+.147,0,step-.69,3)
            else ribbon(m,px,y+1.971,step-.79,2.104,3)
          })
        })
      }
      m.at(.839,0,0,pi/2,()=>{
        doors(m,0,.212,0,4.39,4)
        if(m.near)plate(m,String(i+1),2.63,2.01,.12)
        m.box(steel,0,3.39,.563,5.39,.29,1.49)
      })
      m.box(0x77736e,road,deck-.211,0,7.61,.439,depth*2)
      if(m.near)for(const v of [-6,0,6])m.lit(()=>m.box(0xffe3ba,road,deck-.459,v,1.27,.062,.22))
      let start=0
      for(const end of levels){
        const w=end===4?length:11.54+(28-end)*1.391,lo=deck+start*pitch,hi=deck+end*pitch
        m.dressed(()=>m.box(m.shade(concrete,.046),w/2,(lo+hi)/2,0,w,hi-lo,depth*2,'d'),6)
        sides(m,i,start,end,w)
        const next=end===28?0:11.54+(24-end)*1.391
        m.box(tint(concrete,.626),(next+w)/2,hi+.035,0,w-next,.13,depth*2+.11)
        m.box(0xa5a198,w-.055,hi+.298,0,.251,.653,depth*2+.25)
        for(const s of [-1,1])m.box(0xada89d,(next+w)/2,hi+.281,s*depth,w-next,.652,.192)
        start=end
      }
      const y=deck+28*pitch
      m.box(0x989287,5.78,y+.677,0,7.86,1.421,6.61)
      for(const k of [-1,1]){
        const h=i===0&&k===1?12:4.6
        m.rod(steel,[5,y,k*4],[5,y+h,k*4],.136,6,.048)
        if(m.near){
          for(let j=2;j<h*.91;j+=1.47)m.box(0x87857d,5,y+j,k*4,1.69,.06,.077)
          m.lit(()=>m.ball(0xff4431,5,y+h,k*4,.127,.14,.127,6,3))
        }
      }
    })
  }
}
