import {axis,level,viaduct} from './jgs-rail-kit.mjs'

export default function west(m){
  m.at(207,level(-3571,186),150,axis,()=>{
    viaduct(m,-364.3,-158,[-360,-339,-306,-285,-257,-233,-208,-183],[-354,-305,-255,-205])
    // West abutment and the joint at the boundary of the station deck.
    m.box(0x939894,-363.81,-5.08,-14.25,1.18,10.28,57.28,'d')
  })
}
