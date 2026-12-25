// Dom kulture Studentski grad and the library beside it: tall glass halls
// between raw beige frames, under one deep concrete roof band.
import {place,inset,soffit,pane,glow,board,cooler,tint} from './nbw-kit.mjs'

const ox=-4722,oz=-1626,beige=0xbfb397,dark=0x9f947c,frame=0x9aa5a6
export default m=>{
  const s=place(m,ox,oz)
  for(const [id,name] of [[170674316,'ДОМ КУЛТУРЕ СТУДЕНТСКИ ГРАД'],[170674317,'БИБЛИОТЕКА']]){
    const pts=s.outline(id),y=s.floor(pts),wall=inset(pts,1.5),L=p=>s.local(p)
    m.at(0,y,0,0,()=>{
      m.plan(0x4a5151,L(wall),-1,8.2)
      m.plan(beige,L(pts),7.6,9.6,0x8c897f);soffit(m,dark,L(pts),7.6)
      m.plan(beige,L(inset(pts,.9)),3.5,4.3,dark);soffit(m,dark,L(inset(pts,.9)),3.5)
      m.plan(0xada38c,L(inset(pts,-.4)),-1,.18)
    })
    let named=false
    s.walls(wall,y,(w,i)=>{
      const n=Math.max(1,Math.round(w/2.5)),p=w/n
      for(let k=0;k<n;k++){
        const x=p*(k+.5)-w/2
        if((k*2+i)%7===5){m.wall(beige,x,3.8,.03,p,7.6);if(m.near)cooler(m,x,4.9,.05);continue}
        pane(m,0x5a6d70,x,1.85,.04,p-.12,3.2);pane(m,0x627679,x,5.95,.04,p-.12,3.2)
        if(!m.near)continue
        for(const [q,h] of [[1.85,3.2],[5.95,3.2]]){m.wall(frame,x,q+h*.2,.07,p,.08);m.wall(frame,x-p/2,q,.07,.1,h)}
      }
      glow(m,0xf4dfae,0,7.5,.3,w*.8,.12)
    })
    s.walls(pts,y,(w,i)=>{
      const n=Math.max(1,Math.round(w/6))
      for(let k=0;k<n;k++)m.box(tint(beige,.95),w*(k/n-.5)+.35,3.8,-.4,.55,7.7,.7,'td')
      if(m.near)for(const h of [8.2,8.9])m.wall(tint(beige,.88),0,h,.012,w,.03)
      if(!named&&w>15){named=true;board(m,name,0,8.6,.02,Math.min(w-2,name.length*.62),.9,0x2d2f30,0xe9e4d6)}
      else if(m.near&&w>9&&i%3===0)board(m,'КЊИЖАРА',0,3.9,-.85,4.4,.62,0x2d2f30,0xffffff)
    })
  }
}
