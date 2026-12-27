// GRAWE offices in Blok 19: a pointed block with a glazed south front and
// white gables, all below a thin roof which sails out past the walls.
import {building,walls,curtain,bands,lobby,inset,soffit,text} from './nbc-kit.mjs'
const X=-2624,Z=-800,white=0xe9ebeb
const parts=[498103263,498103261,1447735267,1447735266,1447735265,1447735264,169670170]
const key=(a,b)=>[a,b].map(p=>p.map(v=>Math.round(v)).join()).sort().join('|')
export default m=>{
  // Walls which two parts share are inside the building.
  const seen=new Map()
  for(const id of parts)building(m,X,Z,id,p=>p.forEach((a,i)=>{const k=key(a,p[(i+1)%p.length]);seen.set(k,(seen.get(k)||0)+1)}))
  for(const id of parts)building(m,X,Z,id,p=>{
    const top=id===1447735267?18.4:28.6,y=4.4,n=id===1447735267?4:7,H=(top-y)/n
    m.plan(0xd6dadb,p,-1.5,top,0x8a8f91)
    walls(m,p,(w,i)=>{
      if(w<2||seen.get(key(p[i],p[(i+1)%p.length]))>1)return
      const south=Math.abs(Math.atan2(Math.sin(m.yaw),Math.cos(m.yaw)))<1.15
      lobby(m,w,4)
      if(south&&w>15)text(m,0x14756a,'GRAWE',0,top+2.9,.4,12,2.2,false,.24)
      if(south&&id!==169670170){curtain(m,-w/2,w/2,y,n,H,{glass:0x73a7b3,band:0x31525d,sill:.55,bay:1.9,split:1,frame:0xc4d2d4});return}
      bands(m,-w/2,w/2,y,n,H,{band:white,glass:0x86a7b8,sill:1.55,out:.14,bay:1.8})
    })
    if(top<20)return
    const q=inset(p,-1.6)
    m.plan(white,q,top+1.3,top+1.75,0xaab0b2);soffit(m,0xc3c9cb,q,top+1.3)
    m.plan(0xb9c0c2,inset(p,1.6),top,top+1.3,0xb9c0c2)
  })
}
