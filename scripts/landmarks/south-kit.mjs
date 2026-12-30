import {tilePlots} from './tile-plots.mjs'
import {range} from './kit.mjs'
export const plot=tilePlots([[0,9],[0,10],[1,9],[1,10],[2,10],[2,11]])
export const frame=0x343c40,white=0xeeeae2

// The reflective strips break up into individual panes at street distance.
export function glazing(m,w,y,h,z=0,pitch=1.64){
  m.wall(frame,0,y,z+.034,w,h)
  if(!m.near)return
  const n=Math.max(1,Math.round(w/pitch)),dx=w/n
  range(n,(dx-w)/2,(w-dx)/2,(x,i)=>{
    const pane=m.shade(0x455868,.19)
    m.reflect(()=>m.wall(pane,x,y,z+.059,dx-.064,h-.105))
    if(i%7===3)m.wall(0xb4ada1,x,y+h*.297,z+.076,dx-.069,h*.34)
  })
}
