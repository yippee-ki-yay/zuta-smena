// Airport City Belgrade, inner half: two seven storey rows and the four towers
// at the end of the promenade.
import {place} from './nbw-kit.mjs'
import {stepped,tower,promenade} from './nbw-acb.mjs'
import {basin} from './nbw-airport.mjs'

const ox=-5060,oz=-300
export default m=>{
  const s={...place(m,ox,oz),ox,oz}
  const line=(x,z)=>(x+5002)*-.515-(z+270)*-.857
  for(const [id,isNorth] of [[208252020,true],[208252023,false]])
    stepped(m,s,id,6,(x,z)=>Math.abs(line(x,z))<19&&(line(x,z)<0)===isNorth)
  // Ring corner 1 to 2 of every tower is its side along the promenade.
  const sign={
    864918136:{word:'AFI EUROPE',base:0xe9ebea,ink:0x1d4f94},
    520622018:{word:'BOSCH',base:0x2b2f31,ink:0xe04338}
  }
  for(const id of [520622018,431220557,864918136,208252690]){
    const pts=s.outline(id)
    let e=0,most=-9
    pts.forEach(([x,z],i)=>{
      const [a,b]=pts[(i+1)%4],l=Math.hypot(a-x,b-z),n=[-(b-z)/l,(a-x)/l],k=n[0]*.857+n[1]*.515
      if(k>most){most=k;e=i}
    })
    // Side 0 looks down the promenade to the avenue, side 2 to Tošin bunar.
    s.block(id,e,(w,d)=>tower(m,w,d,10,sign[id]?{[id===520622018?2:0]:sign[id]}:{}))
  }
  promenade(m,s,[-4964,-248.2],[-5036,-291],19,[.5])
  basin(m,s,-5000,-272.4,4)
  statue(m,s,-5030,-287.4)
}
/** Two leaning steel blades which meet above the walk. */
function statue(m,s,x,z){
  m.at(x-ox,s.level(x,z)+.13,z-oz,.541+Math.PI/2,()=>{
    for(const e of [-1,1]){
      const p=(u,v,w)=>[e*u,v,w*e]
      const pts=[[2.5,0,.9],[.35,5.6,.8],[-2.9,11.2,0]],in_=[[1.7,0,-.5],[-.45,5.4,-.5]]
      const quad=(a,b,c,d)=>{m.face(0xa39c8d,a,b,c,d);m.face(0x857f72,d,c,b,a)}
      quad(p(...pts[0]),p(...in_[0]),p(...in_[1]),p(...pts[1]))
      m.tri(0xb7b1a3,p(...pts[1]),p(...in_[1]),p(...pts[2]));m.tri(0x8a8478,p(...pts[2]),p(...in_[1]),p(...pts[1]))
      const b=[[2.1,0,-1.1],[-.1,5.4,-1]]
      quad(p(...in_[0]),p(...b[0]),p(...b[1]),p(...in_[1]))
      m.tri(0x9b9588,p(...in_[1]),p(...b[1]),p(...pts[2]));m.tri(0x7d776c,p(...pts[2]),p(...b[1]),p(...in_[1]))
      quad(p(...b[0]),p(...pts[0]),p(...pts[1]),p(...b[1]))
    }
  })
}
