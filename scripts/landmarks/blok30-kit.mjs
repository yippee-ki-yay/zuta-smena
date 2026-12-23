// Mixed-use boulevard south from the Mercator. Reads the same map rings as
// pupin-kit and, for the two passage buildings, their interior light wells.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {edges,heightAt,glass,bone,grey,frame,slate,white,black,shell,sides} from './pupin-kit.mjs'
export * from './pupin-kit.mjs'

const source=new URL('../../public/map/b/-8_-2.bg',import.meta.url)
export function complex(m,id){
  const [,floors,height,,,rings,address,shops,,,doors]=JSON.parse(gunzipSync(readFileSync(source))).find(b=>b[0]===id)
  const [p,...holes]=rings.map(r=>Array.from({length:r.length*.5},(_,i)=>[-4096+r[2*i]*.1,-1024+r[2*i+1]*.1]))
  const grades=p.map(([x,z])=>heightAt(m,x,z))
  const low=Math.min(...grades),high=Math.max(...grades),level=(low+high)*.5
  return {id,floors,p,low,high,level,holes,h:level+.1*height,address,doors:doors||[],shops:shops||[]}
}
export function courtyard(m,b,h){
  m.plan(0x777c7c,b.p,h-.066,h,0x757d7c,b.holes)
  for(const p of b.holes){
    edges(m,{p,doors:[]},(i,w)=>{
      m.wall(shell,0,(h+b.low-1)*.5,0,w,h-b.low+1)
      if(m.near)for(let j=0;j<b.floors;j++){
        const y=b.level+(j+.576)*(h-b.level)/b.floors
        glass(m,0,y,.08,w-.518,1.663)
        for(let x=1.659;x<w-.4;x+=1.916)m.wall(frame,x-w*.5,y,.122,.071,1.67)
      }
    })
  }
}
export function canopy(m,x,y,z,w,depth,tint=grey){
  m.box(tint,x,y,z+depth*.5,w,.196,depth,'b')
  if(!m.near)return
  m.box(frame,x,y+.086,z+depth,w+.043,.153,.061,'b')
  const n=Math.max(1,Math.round(w/2.679))
  for(let i=0;i<n;i++){
    const a=x+(i+.5-.5*n)*w/n
    m.lit(()=>m.wall(0xffdc9e,a,y-.171,z+depth-.248,w/n*.587,.063))
  }
}
export function pane(m,x,y,z,w,h,col=0x456172,div=1.634,frameColor=frame){
  glass(m,x,y,z,w,h,col)
  if(!m.near)return
  const n=Math.max(1,Math.round(w/div))
  for(let j=0;j<=n;j++)m.wall(frameColor,x+(j/n-.5)*(w-.099),y,z+.034,.066,h)
  m.wall(frameColor,x,y-h*.465,z+.037,w,.099)
}
export function register(m,b,i,w,defaultX=0){
  const row=b.doors.find(p=>p[0]===i)
  return row?( .5-row[1]*.001)*w:defaultX
}
export function boxPlan(m,b,callback){
  const [x,z]=b.p[0],[u,v]=b.p[1],[q,t]=b.p[2],[f,g]=b.p[3]
  const yaw=Math.atan2(g-z,f-x)
  const w=(Math.hypot(q-u,t-v)+Math.hypot(f-x,g-z))*.5,d=(Math.hypot(x-u,z-v)+Math.hypot(f-q,g-t))*.5
  m.at((x+u+q+f)*.25,0,(z+v+t+g)*.25,yaw,()=>callback(w,d))
}
export function hedge(m,x,z,w,h=.515,startY){
  if(!m.near)return
  const y=startY??heightAt(m,x,z)
  m.box(0x7d8379,x,y+.207,z,w,.433,.587,'d')
  m.box(0x445d3f,x,y+.421+h*.5,z,w-.119,h,.552,'d')
  const n=Math.max(2,Math.floor(w/.472))
  for(let j=0;j<n;j++){
    const a=x+((j+.5)/n-.5)*(w-.12),k=m.random()
    m.drum(m.shade(0x627548,.155),a,y+.414+h+k*.109,z,.253,.112+k*.19,5,.198)
  }
}
export function flag(m,x,y,z,red,mark){
  if(!m.near)return
  m.rod(grey,[x,y,z],[x,y+7.623,z+.496],.051,6)
  const c=(i,h)=>[x+i*.238,y+7.334+h-i*.039,z+.483+Math.sin(i*.735)*.139]
  for(let i=0;i<6;i++){
    m.face(red,c(i,-3.616),c(i+1,-3.616),c(i+1,0),c(i,0))
    m.face(red,c(i+1,-3.616),c(i,-3.616),c(i,0),c(i+1,0))
  }
  m.wall(mark,x+.644,y+6.233,z+.687,.843,.331)
  m.wall(mark,x+.644,y+5.894,z+.655,.779,.106)
}
