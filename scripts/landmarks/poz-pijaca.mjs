// A sawtooth of apartment slabs and low retail links above the market.
import {level} from './istok-kit.mjs'
import {block,row,stone,ivory,red,green,steel} from './poz-kit.mjs'
const origin=[-3339,3188]
export default function pijaca(m){
  row(m,origin,1108402440,0,[['PONCHO',red,ivory,red]],3.93)
  row(m,origin,1272685319,0,[['SWEET',steel],['COLLINA',0x912239,ivory,0x402e29]],3.89)
  row(m,origin,1108402441,0,[['GRILL',red]],3.83)
  block(m,origin,1272461765,6,0xbda78a,0,[['BENU',green],['INTESA',0xe68b3b]])
  row(m,origin,1272461764,0,[['MAX 54',red],['KAFE',steel],['PEKARA',0xa5412a,ivory,red]],6.44)
  block(m,origin,1272461763,7,0xb9a696,0,[['COPY SHOP',red]], [0,3])
  row(m,origin,1272461762,0,[['KIOSK',0xc6382a],['PAPIR',steel],['KNJIGE',green]],6.37)
  block(m,origin,404314490,7,stone,0,[['',steel]], [0,5])
  row(m,origin,404278887,4,[['KIKLOP',steel,ivory,0x722734]],6.72,ivory)
  // Low bollards on the east footway south of the Josif Pančić crossing.
  // Leave gaps at the drives and at the stop.
  for(let i=0;i<12;i++){
    const x=-3389.1-i*1.49,z=3254.8+i*2.79
    m.at(x-origin[0],0,z-origin[1],0,()=>{
      const y=level(m,origin)
      m.drum(steel,0,y+.37,0,.093,.95,7)
      m.drum(ivory,0,y+.748,0,.096,.068,7)
    })
  }
  row(m,origin,404278888,2,[['MAXI GO',red]],6.94,ivory)
}
