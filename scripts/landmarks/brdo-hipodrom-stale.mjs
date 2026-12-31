// The long bent stables of the racecourse, and the east turn.
import {tilePlots} from './tile-plots.mjs'
import {level,walls,quad} from './brdo-kit.mjs'
import staza,{PARTS} from './brdo-staza.mjs'
export const site=PARTS[1]
const plot=tilePlots([[-5,5]])
export default function stale(m){
  staza(m,site)
  for(const id of [674384757,674384758]){
    const {plan,low}=plot(site,id),h=3.4
    m.plan(0xe6dcc6,plan,low-.5,low+h,0x9a4c36)
    walls(m,plan,(w,i)=>{
      // Boxes with green doors in two halves, under a tiled canopy.
      m.box(0x8b8375,0,low+.1,.03,w,.7,.08,'b')
      m.finish('tiles',()=>{quad(m,0xa8533a,[-w/2,low+h-.35,1.3],[w/2,low+h-.35,1.3],[w/2,low+h+.35,-.3],[-w/2,low+h+.35,-.3],[0,2,1])})
      quad(m,0x6f553c,[-w/2,low+h-.42,1.3],[w/2,low+h-.42,1.3],[w/2,low+h+.1,-.1],[-w/2,low+h+.1,-.1],[0,-1,0])
      const n=Math.floor(w/3.4);for(let k=0;k<n;k++){const x=-w/2+(k+.5)*w/n;m.box(0x2f5a3f,x,low+.75,.05,1.25,1.4,.1,'b');m.box(0x2b221b,x,low+1.95,.03,1.15,.9,.06,'b');if(m.near){m.box(0x2f5a3f,x+1.05,low+1.95,.08,.8,.95,.06);m.box(0xf0ead9,x,low+2.5,.07,1.4,.12,.08);m.rod(0x6f553c,[x+w/n/2,level(m,site,x+w/n/2,1.2),1.2],[x+w/n/2,low+h-.4,1.2],.07,5)}}
    })
  }
}
