// Miodrag A. Dabižić stairs, then Visoka. Leave the road crossings open.
// Treat each short run independently as height is sampled on a 16 m grid.
import {site,iron,sides,streetLight} from './zemun-kit.mjs'
import {lerp} from './kit.mjs'
const flights=[
  [[-3913.9,-4166.1],[-3915.99,-4167.83],[-3918.76,-4164.46],[-3929.19,-4178.24]],
  [[-3920.65,-4199.24],[-3932.48,-4208.27],[-3934.1,-4209.5]],
  [[-3947.11,-4219.01],[-3952.65,-4223.73],[-3958.15,-4228.92],[-3958.14,-4233.61],[-3957.86,-4240.1]],
  [[-3905.49,-4238.41],[-3915.12,-4252.26],[-3920.12,-4259.94],[-3922.1,-4262.3]],
]
export default function stairs(m){
  const place=site(m,[-3940,-4213])
  for(const run of flights)for(let i=1;i<run.length;i++){
    const [x,z]=run[i-1],[u,v]=run[i],d=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)
    const w=run===flights[3]?1.86:2.44
    place.local(x,z,a,g=>{
      const n=Math.ceil(d/(m.near?.55:1.87)),pitch=d/n
      for(let j=0;j<n;j++){
        const t=(j+.5)*pitch,y=g(t)
        m.box(m.shade(0xc2b4a6,.06),t,y-.055,0,pitch+.004,.39,w,'d')
        if(m.near)m.box(0xe6ddca,t-pitch*.47,y+.127,0,.045,.049,w+.03,'d')
        for(const s of sides){
          const r=s*w/2
          m.box(j%3?0xa57354:0x906248,t,g(t,r)+.017,r,pitch+.005,.57,.24,'d')
          if(m.near)m.box(0xc3936e,t,g(t,r)+.316,r,pitch+.008,.073,.33)
        }
      }
      for(const s of sides){
        const count=Math.ceil(d/(m.near?1.84:6)),r=w*.5*s
        for(let j=0;j<=count;j++){
          const t=lerp(.11,d-.11,j/count),prev=lerp(.11,d-.11,(j-1)/count),y=g(t,r)
          m.rod(iron,[t,y+.24,r],[t,y+1.18,r],.047,5)
          if(j)m.rod(iron,[prev,g(prev,r)+1.18,r],[t,y+1.18,r],.055,6)
        }
      }
      if(d>10)streetLight(m,d*.52,g(d*.52,w/2),w/2,-Math.PI/2)
    })
  }
}
