// IN Hotel by the motorway loop: a dark slab with slots of windows beside a
// lower silver wing, and a pale long side towards Bulevar Arsenija Čarnojevića.
import {building,walls,pane,cornice,lobby,text,tint,plant,roof} from './nbc-kit.mjs'
const X=-2859,Z=-189,dark=0x54575b,silver=0xcfd4da,white=0xe3e5e5,glass=0x8fb2d2
export default m=>building(m,X,Z,198464377,p=>{
  const top=29,y=3.8,H=(top-y)/8
  m.plan(silver,p,-1.5,top-3,roof)
  const grid=(x0,x1,floors,wd,hh,step)=>{
    const n=Math.round((x1-x0)/(m.near?step:step*2)),k=(x1-x0)/n
    for(let f=0;f<floors;f++)for(let i=0;i<n;i++){
      const x=x0+k*(i+.5),v=y+f*H+H*.56,w=m.near?wd:wd*2
      pane(m,tint(glass,.7+.5*m.random()),x,v,.06,w,hh)
      if(m.near)m.wall(0x3b4148,x,v-hh/2-.04,.07,w+.1,.08)
    }
  }
  walls(m,p,(w,i)=>{
    const front=i===4,side=i===5
    lobby(m,w,3.4,{})
    if(!front&&!side){grid(-w/2+.6,w/2-.6,7,1.3,1.6,3.1);cornice(m,dark,w,top-3.3,.6,.35);return}
    if(front){
      const s=w*.06
      grid(-w/2+.8,s-1.5,7,1.35,1.55,2.75)
      m.box(dark,(s-w/2)/2,top-2.7,.3,s+w/2+1,.5,1.4,'')
      // Slim glass joint, then the dark slab, one storey higher.
      pane(m,0x7ea0bd,s-.8,(y+top-3)/2,.12,1.2,top-3-y)
      m.box(dark,(s+w/2)/2,(top+y-.8)/2,-.9,w/2-s,top-y+.8,3.2,'d')
      for(let f=0;f<8;f++){
        const v=y+f*H+H*.55
        pane(m,tint(glass,.9+.3*m.random()),s+4,v,.74,6.2,1.35)
        if(f!==3)pane(m,tint(glass,.8+.3*m.random()),s+9.4,v,.74,1.5,1.35)
        if(f===3||f===6)m.box(white,w/2-2.4,v-.2,.76,5,1.7,.12,'b')
      }
      text(m,0xffffff,'HOTEL',w/2-5.2,top+1.25,.8,8,1.5);text(m,0xd63a86,'IN',s+4.6,top+1.25,.8,2.6,1.5)
      return
    }
    m.box(dark,-w/2+1.2,(top+y-.8)/2,-.8,4,top-y+.8,3,'d')
    m.box(white,2,(top+y)/2-1,.12,w-4,top-y-1.4,.24,'b')
    const n=m.near?17:8,k=(w-8)/n
    for(let f=0;f<7;f++)for(let j=0;j<n;j++){
      const x=-w/2+5+k*(j+.5)
      if(x>w*.12&&x<w*.36)continue
      pane(m,tint(glass,.7+.5*m.random()),x,y+f*H+H*.56,.27,k*.45,1.5)
    }
    pane(m,0x46637c,w*.24,(top+y)/2-1,.26,w*.23,top-y-4)
    if(m.near)for(let f=1;f<7;f++)m.box(0xb9c0c4,w*.24,y+f*H,.36,w*.23,.22,.24,'b')
    text(m,0xffffff,'HOTEL',-w/2+10,top+.55,.7,8,1.4);text(m,0xd63a86,'IN',-w/2+4,top+.55,.7,2.6,1.4)
  })
  plant(m,-8,top-3,6,12,8,2.4)
})
