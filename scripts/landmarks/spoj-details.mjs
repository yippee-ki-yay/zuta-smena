import {ledge,ink,range,pane,metal,sides,milk} from './dusan-kit.mjs'

// Applied as an inset within a branch vitrine. The host shopglass fronts
// stop at approximately .46 m and the fascia/terminal relieve out of them.
export function terminal(m,x,b,c,z=.472){
  ledge(m,c,x,b+1.222,z,1.273,2.47,.086)
  if(!m.near)return
  ledge(m,0x363738,x,b+1.056,z+.089,1.005,1.997,.075)
  ledge(m,0x898983,x,b+1.171,z+.164,.914,1.491,.057)
  m.wall(0x262f38,x,b+1.416,z+.229,.704,.621)
  m.lit(()=>m.wall(0x84b6bf,x,b+1.43,z+.244,.608,.488))
  ledge(m,metal,x,b+.918,z+.216,.873,.156,.228)
  m.wall(0xc3c6c9,x,b+.919,z+.456,.376,.049)
  m.wall(0x353738,x,b+.688,z+.23,.492,.091)
  ledge(m,milk,x,b+2.091,z+.094,1.241,.054,.281)
  ink(m,'ATM',x,b+2.291,z+.096,.672,.168,milk)
}

export function menu(m,x,y,z,w,h,c=0x3d3b37){
  if(!m.near)return
  ledge(m,c,x,y,z,w,h,.065)
  const front=z+.079
  for(let j=0;j<3;j++){
    const b=y+h*(.43-j*.308)
    m.wall(0xc5a777,x-.143*w,b,front,w*.518,.031)
    for(let i=0;i<4;i++){
      const a=b-(i+1)*h*.055
      m.wall(milk,x-w*(.17+(i%3)*.06),a,front,w*(.478-(i%3)*.12),.014)
      m.wall(0xe2d8b2,x+w*.313,a,front,w*.133,.018)
    }
  }
}

// A shallow loggia with two solid returns and a short reveal. Rails and
// roller blinds share the window rhythm without introducing alpha surfaces.
export function recess(m,x,b,w,h,c,{frame=milk,rail=metal,blind=0,z=.036,d=.57,bars=false,slab=0xaaa79f}={}){
  const max=z+d
  ledge(m,0x534f4c,x,b+h/2,z,w,h,.034)
  pane(m,x,b+h*.484,w-.29,h-.294,{z:z+.049,count:3,frame,blind,sill:false})
  for(const s of sides)ledge(m,c,x+s*(w/2-.049),b+h*.5,z,.101,h,d)
  ledge(m,slab,x,b-.056,z,w+.045,.159,d+.052)
  if(!bars)ledge(m,c,x,b+.367,max-.08,w,.733,.1)
  if(!m.near)return
  range(bars?Math.ceil(w/.195):5,x-w/2+.089,x+w/2-.089,u=>m.wall(rail,u,b+.487,max+.039,.031,.934))
  ledge(m,rail,x,b+.947,max-.06,w,.072,.146)
  if(bars)m.wall(rail,x,b+.158,max+.053,w,.053)
}
