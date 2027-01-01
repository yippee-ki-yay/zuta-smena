// Floating rowing docks and aerator on Savsko jezero.
import {range} from './kit.mjs'
import {ground} from './ground.mjs'
const anchor=[-3710,2430],water=71.3-ground(...anchor)-.115
export default function jezero(m){
  m.at(0,water,0,-.12,()=>{
    m.box(0x404344,0,.18,0,12,.81,8)
    m.box(0xab8664,0,.64,0,12.2,.18,8.2)
    m.drum(0x364549,0,.66,0,1.39,.39,12)
    for(const s of [-1,1]){
      m.box(0xe0dfce,0,.46,s*4.08,12,.21,.15)
      range(6,-5.4,5.4,x=>m.lit(()=>m.box(0xceebff,x,.84,s*3.63,.43,.29,.27)))
    }
  })
  for(const [x,z,l] of [[-3721,2338,23],[-3739,2340,22],[-3824,2346,21],[-3842,2348,22]]){
    m.at(x-anchor[0],water,z-anchor[1],-.121,()=>{
      m.box(0x575754,0,.085,l/2,4.46,.57,l)
      m.finish('boards',()=>m.box(0xccbaa1,0,.39,l/2,4.59,.14,l))
      for(const s of [-1,1]){
        m.box(0xf1efe7,s*2.33,.31,l/2,.19,.32,l)
        range(4,2,l-1,u=>m.drum(0x494344,s*2.19,-.45,u,.118,1.57,6))
      }
      m.box(0xaba697,0,1.12,.7,3.96,.15,1.54)
      range(8,0,4.9,u=>m.box(0xcac4b4,0,1.84-u*.296,u-.7,3.92,.27,.726))
    })
  }
  m.at(-69,water,-65.18,-.105,()=>{
    m.box(0x837f72,0,.12,0,155,.57,3.07)
    m.box(0xe8e6dc,0,.41,0,155,.11,3.24)
    range(31,-74,74,x=>m.box(0x486584,x,.46,0,.19,.035,3.26))
  })
}
