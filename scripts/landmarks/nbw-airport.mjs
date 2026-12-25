// Airport City Belgrade, first four blocks, the promenade and its white sail.
import {place,cos,sin} from './nbw-kit.mjs'
import {stepped,promenade} from './nbw-acb.mjs'

const ox=-4865,oz=-190
export default m=>{
  const s={...place(m,ox,oz),ox,oz}
  // The promenade runs between the rows, from the avenue towards the old airfield.
  const line=(x,z)=>(x+4824)*-.515-(z+164.6)*-.857
  const north=(x,z)=>line(x,z)<0
  const street=[.857,.515]
  for(const [id,isNorth,signs] of [
    [208252021,true,[{word:'CETIN',base:0xe9ebea,ink:0x1f3f7c,dir:street}]],
    [208233383,false,[{word:'YETTEL.',base:0x14224f,ink:0xb7f24a,dir:street}]],
    [208252022,true],[208252024,false]
  ])stepped(m,s,id,5,(x,z)=>Math.abs(line(x,z))<19&&north(x,z)===isNorth,(signs||[]).map(q=>({...q,word:q.word.replace('.','')})))
  promenade(m,s,[-4795,-147],[-4942,-235],19,[.31,.72])
  sail(m,s,-4832,-169.5)
  basin(m,s,-4906,-213.6,4.6)
}
/** White membrane on four masts over the walk between the front blocks. */
function sail(m,s,x,z){
  const y=s.level(x,z),a=.541
  m.at(x-ox,y,z-oz,a,()=>{
    // Bilinear saddle: two corners high beside the blocks, two low on the walk.
    const n=m.near?10:3,w=12.6,d=8.4
    const p=(i,j)=>{
      // The edges curve in between the corners like stretched cloth.
      const u=i/n*2-1,v=j/n*2-1
      return [u*d*(.52+.48*v*v),6.6+3.6*u*v,v*w*(.52+.48*u*u)]
    }
    const N=(i,j)=>{
      const e=.35,q=p(Math.min(n,i+e),j),r=p(Math.max(0,i-e),j),t=p(i,Math.min(n,j+e)),k=p(i,Math.max(0,j-e))
      const A=[q[0]-r[0],q[1]-r[1],q[2]-r[2]],B=[t[0]-k[0],t[1]-k[1],t[2]-k[2]]
      const c=[B[1]*A[2]-B[2]*A[1],B[2]*A[0]-B[0]*A[2],B[0]*A[1]-B[1]*A[0]],l=Math.hypot(...c)
      return c.map(v=>v/l)
    }
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const q=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(v=>p(...v)),k=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(v=>N(...v))
      m.face(0xf1f0ea,...q,...k)
      const down=q.map(([x,y,z])=>[x,y-.05,z]),g=k.map(v=>v.map(c=>-c))
      m.face(0xdedcd4,down[0],down[3],down[2],down[1],g[0],g[3],g[2],g[1])
    }
    for(const u of [-1,1])for(const v of [-1,1]){
      const top=u*v>0,h=top?10.4:3.2
      m.rod(0xd7dad9,[u*(d+(top?1.4:.6)),0,v*(w+(top?.8:.4))],[u*d,h,v*w],top?.15:.11,m.near?6:4)
    }
  })
}
/** Square pool turned on its corner, with a low stone rim. */
export function basin(m,s,x,z,r){
  m.at(x-s.ox,s.level(x,z)+.13,z-s.oz,.541+Math.PI/4,()=>{
    for(let k=0;k<4;k++)m.at(0,0,0,k*Math.PI/2,()=>m.box(0x8b867b,0,.32,r-.25,2*r,.64,.5,''))
    m.reflect(()=>m.face(0x4d8f8c,[-r+.5,.5,r-.5],[r-.5,.5,r-.5],[r-.5,.5,-r+.5],[-r+.5,.5,-r+.5]))
    if(!m.near)return
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,p=t=>[cos(a)*1.9*t,.5+2.4*t*(1.5-t)*1.35,sin(a)*1.9*t]
      m.lit(()=>{for(let j=0;j<4;j++)m.rod(0xb9cdd2,p(j/4),p((j+1)/4),.022,3)})
    }
  })
}
