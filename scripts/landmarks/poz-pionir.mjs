// 65b. Follow the curved end of the surveyed footprint, including the
// smaller projecting glazed stair and the open columns under the drum.
import {pi,sin,cos,range} from './kit.mjs'
import {edge,steps,doors,paving} from './istok-kit.mjs'
import {sign} from './lettering.mjs'
import {ribbon} from './banovo-kit.mjs'
import {plot,flats,shops,sill,ivory,steel} from './poz-kit.mjs'
const origin=[-3509,3497],grey=0x8e8880
function oval(m){
  // Roof frame seen along the northbound track.
  m.at(-13.66,14.36,17.09,.61,()=>{
    for(const x of [-2.28,2.28])m.box(steel,x,.98,0,.085,2.08,.096)
    const pt=a=>[4.77*cos(a),2.04+1.39*sin(a),.15]
    for(let i=0;i<36;i++){
      const a=i*pi/18,b=a+pi/18
      m.tri(ivory,[0,2.04,.15],pt(a),pt(b))
      m.rod(steel,pt(a),pt(b),.046,4)
      if(i>1&&i<16||i>19&&i<34){
        const p=t=>[4.43*cos(t),2.04+1.13*sin(t),.21]
        m.rod(0xb62239,p(a),p(b),.073,5)
      }
    }
    m.lit(()=>sign(m,0xb21835,'PIONIR',-.13,1.54,.239,1.07,.158,.18,1.04))
  })
}
export default function pionir(m){
  const bank=plot(origin,404201492)
  m.plan(0xbaa081,bank.plan,bank.low-.95,13.73,0x786b61)
  bank.plan.forEach((_,i)=>edge(m,bank.plan,i,w=>{
    if(w<4||i===13)return
    flats(m,w,4.21,3,{band:true,paint:0xc8b292})
    if(i===4)shops(m,origin,w,[['ERSTE BANK',0x245887],['VUK 2',0x81372d]])
  }))
  const {plan,low}=plot(origin,404569370)
  m.plan(0x494c4d,plan,low-.79,12.94,grey)
  m.plan(grey,plan,12.94,13.17,0x6d7275)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(i===7)return
    const stair=i>=2&&i<6,top=stair?14.34:12.88
    const count=Math.ceil(w/1.84)
    if(stair)m.box(0x484f55,0,13.54,0,w,1.63,.25)
    for(const [y,h] of [[6.76,3.96],[(8.81+top)/2,top-8.81]]){
      ribbon(m,i%3?0x496478:0x5a748b,0,y,.157,w,h,count,0x262e36,y<8?0:.52)
    }
    m.box(0xbfc2bb,0,top+.12,.13,w+.08,.24,.48)
    m.box(grey,0,4.21,.18,w+.16,1.03,.66)
    m.box(0xc4c8c7,0,3.68,.32,w+.19,.121,.53)
    if(i===6){
      shops(m,origin,w,[['BANCA INTESA',0xb36a30],['PIONIR',0xa51f34]])
    }else{
      const floor=sill(m,origin,0,w)
      if(floor<3.18)ribbon(m,0x324350,0,(3.6+floor)/2,.055,w,3.6-floor,count)
      if(i>=14&&i%2===0)m.drum(0xb8b6ae,0,1.62,.55,.226,4.19,10)
    }
  }))
  m.at(-15.2,0,25.68,.58,()=>{
    const y=sill(m,origin,0,4.8)+.77
    paving(m,origin,0,3.86,9.55,7.47,0xbeb4a5)
    steps(m,origin,4.7,y,3.32,1.19)
    doors(m,0,y,.15,3.13,3,steel,2.57)
  })
  oval(m)
}
