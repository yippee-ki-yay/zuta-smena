// Sava Promenada. Landings of the crescent footbridge break the leaning
// rails. Heights are evaluated along the water polygon used by terrain.ts.
import {along,ground,pave,record,steel,silver,warm} from './waterfront-kit.mjs'
import {bikes} from './waterfront-plan.mjs'

const bank=[
  [-1034.4,396.6],[-1038.5,404.8],[-1042.31,411.27],[-1053.1,429.6],
  [-1054.78,432.395],[-1100.9,509.1],[-1110.5,524.4],[-1111.31,525.59],
  [-1126.45,547.92],[-1147.4,578.8],[-1149.1,587.3],[-1205.9,674.2],
  [-1208.5,672.4],[-1231.8,704.5],[-1228.7,706.7],[-1278.8,775.8],
  [-1280,771.9],[-1290.7,785],[-1289.2,787.8],[-1346.4,852.6],
]
export function quay(m,section){
  if(!m.near)return
  const limits=[0,9,14,19]
  for(let i=limits[section];i<limits[section+1];i++)along(m,bank[i],bank[i+1],w=>{
    const steps=Math.ceil(w/3.05)
    pave(m,0,-1.853,w+.039,3.704,0xb1a696,.019,steps,2)
    if(i===2||i===3||i===7)return
    const y=x=>ground(m,x,-.25)
    const l=-w*.5,r=w*.5,a=y(l),b=y(r),C=0x474340
    m.rod(0xccc2ae,[l,a+.027,-.196],[r,b+.027,-.196],.157,4)
    m.rod(C,[l,a+1.132,.014],[r,b+1.132,.014],.063,5)
    m.rod(steel,[l,a+.587,-.343],[r,b+.587,-.343],.022,3)
    m.lit(()=>m.rod(warm,[l,a+.998,-.07],[r,b+.998,-.07],.019,3))
    const n=Math.max(1,Math.round(w/1.533))
    for(let j=0;j<n;j++){
      const x=w*(j/n-.5),v=y(x)
      m.rod(C,[x,v+.094,-.232],[x,v+.535,-.369],.057,4)
      m.rod(C,[x,v+.535,-.369],[x,v+1.145,.014],.049,4)
    }
    record(m,0,-.197,w,.44,1.159)
  })
  // The paired asphalt cycle track follows its own surveyed alignment.
  const groups=[[7,9],[2,7],[0,2]]
  for(let i=groups[section][0];i<groups[section][1];i++)along(m,bikes[i],bikes[i+1],w=>{
    const n=Math.ceil(w/3.231)
    pave(m,0,0,w+.044,2.862,0x7a6a60,.031,n)
    for(let j=0;j<n;j++)pave(m,w*((j+.5)/n-.5),0,w/n*.473,.082,0xe1d4b6,.047)
  })
}
