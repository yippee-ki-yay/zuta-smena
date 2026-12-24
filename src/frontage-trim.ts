import {colorScale,type Builder,type P} from './mesh'

export interface ShopFace {x:number;z:number;u:number;v:number;len:number;angle:number}
export const shopPoint=(s:ShopFace,d:number,y:number,out=0):P=>[s.x+s.u*d+s.v*out,y,s.z+s.v*d-s.u*out]

// Local coordinates run along the wall, up, and out towards the pavement.
// Omit the hidden back and the ends where two lengths of trim meet.
export function moulding(m:Builder,s:ShopFace,l:number,r:number,b:number,t:number,back:number,out:number,
  color:number,kind=65,axis:'post'|'rail'|'block'='block'){
  if(r<=l||t<=b||out<=back)return
  const a=shopPoint(s,l,b,out),d=shopPoint(s,r,b,out),c=shopPoint(s,r,t,out),e=shopPoint(s,l,t,out)
  const A=shopPoint(s,l,b,back),D=shopPoint(s,r,b,back),C=shopPoint(s,r,t,back),E=shopPoint(s,l,t,back)
  m.quad(a,e,c,d,color,kind,undefined,.86)
  if(axis!=='rail'){
    m.quad(A,E,e,a,color,kind,undefined,.65)
    m.quad(d,c,C,D,color,kind,undefined,.65)
  }
  if(axis!=='post'){
    m.quad(e,E,C,c,color,kind)
    m.quad(A,a,d,D,colorScale(color,.68),kind)
  }
}

interface Span {left:number;right:number;lintel:number}
// Use the same fractional tile repeats as the facade shader. Restrict the
// extra geometry to the lower floors of retail streets in the near batch.
export function streetWindows(m:Builder,s:ShopFace,style:number,repeats:number,
  floor:number,story:number,floors:number,openings:Span[],stone:number){
  if(style===8){
    const frame=0x46545d,tile=s.len/repeats
    const top=floor+story*Math.min(floors,4)
    const gaps:{left:number;right:number}[]=[]
    let at=.04
    for(const o of openings){
      if(o.left>at+.12)gaps.push({left:at,right:o.left-.025})
      at=Math.max(at,o.right+.025)
    }
    if(at<s.len-.16)gaps.push({left:at,right:s.len-.04})
    // Glass curtain-wall mullions follow the photographed panel seams.
    for(let i=0;i<repeats;i++)for(const offset of [0,.18,.39,.60,.816]){
      const x=(i+offset)*tile
      if(x<.04||x>s.len-.04)continue
      const clear=gaps.some(g=>x>g.left+.04&&x<g.right-.04)
      const y=clear?floor:floor+story+.035
      moulding(m,s,x-.039,x+.039,y,top,0,.123,frame,65,'post')
    }
    for(const g of gaps){
      moulding(m,s,g.left,g.right,floor-.07,floor+.16,0,.163,0x35414a,65,'rail')
    }
    // Carry transoms across the space above a lower lobby door.
    const transom=floor+story*.74
    at=.04
    for(const o of openings){
      if(o.lintel+.56<transom)continue
      moulding(m,s,at,o.left,transom-.04,transom+.04,0,.094,frame,65,'rail')
      at=o.right
    }
    moulding(m,s,at,s.len-.04,transom-.04,transom+.04,0,.094,frame,65,'rail')
    for(let i=1;i<Math.min(4,floors);i++){
      const h=floor+story*(i+.74)
      moulding(m,s,.01,s.len-.01,h-.04,h+.04,0,.094,frame,65,'rail')
    }
    return
  }
  // Two floors per texture. A sill projects further than its side trim.
  const count=style===9?7:style===10?1:style===11?2:3
  const pitch=s.len/(repeats*count)
  if(pitch<.85||pitch>10)return
  for(let level=1;level<Math.min(floors,3);level++){
    const y=floor+story*level
    for(let j=0;j+.95<=repeats*count;j++){
      const mid=(j+.5)*pitch
      if(mid+pitch*.45>s.len)continue
      const wide=style===10||style===9
      const half=pitch*(wide?.45:style===11?.224:style<4?.265:.34)
      const low=y+story*(style===10?.055:style===9?.31:style===11?.19:style<4?.126:.18)
      const high=y+story*(style===10?.81:style===11?.78:style<4?.76:.81)
      const width=wide?.042:.077,finish=wide?65:0
      const color=wide?0x60696f:stone
      moulding(m,s,mid-half-width,mid+half+width,low-.095,low,0,.224,color,finish)
      for(const x of [mid-half,mid+half])
        moulding(m,s,x-width*.5,x+width*.5,low,high,0,.09,color,finish,'post')
      if(style<5)moulding(m,s,mid-half-width,mid+half+width,high,high+.094,0,.142,stone,0)
    }
  }
}

// The back and four returns are part of the permanent shell, so even
// when the close-up fittings are culled the lobby still closes the wall.
export function lobby(shell:Builder,m:Builder,s:ShopFace,l:number,r:number,b:number,t:number,
  depth:number,variant:number,stone:number,ceiling:number){
  const p=(x:number,y:number,d:number)=>shopPoint(s,x,y,d)
  const mid=(l+r)*.5,old=variant<2,finish=old?0x785939:0x42525e
  const side=old?0xb29c7b:0x827971
  shell.quad(p(l,b,-depth),p(l,t,-depth),p(r,t,-depth),p(r,b,-depth),0xffffff,56+variant,[.991,.008,.009,.993],.74)
  for(const x of [l,r]){
    shell.quad(p(x,b,-depth),p(x,t,-depth),p(x,t,0),p(x,b,0),side,64,undefined,.61)
  }
  for(const y of [b,t])shell.quad(p(l,y,0),p(l,y,-depth),p(r,y,-depth),p(r,y,0),stone,64)
  for(const x of [l-.124,r]){
    moulding(m,s,x,x+.124,b-.086,t+.095,0,.175,stone,0,'post')
    moulding(m,s,x+.023,x+.101,b+.072,t,.174,.2,finish,65,'post')
  }
  for(const x of [l,r-.055])moulding(m,s,x,x+.055,b,t,-depth,-depth+.084,finish,65,'post')
  moulding(m,s,l-.125,r+.125,t,t+.109,0,.22,stone,0)
  moulding(m,s,l-.13,r+.13,b-.095,b+.026,0,.319,0x807b72,0)
  moulding(m,s,l,r,b,b+.026,-depth,.003,0xb0ada4,0)
  moulding(m,s,l+.082,r-.082,b+.027,b+.041,-depth+.045,.114,0x403932,0)
  // Slim cantilevered rain hood with a recessed strip of warm light.
  const reach=old?.42:.77
  moulding(m,s,l-.19,r+.19,t+.035,t+.125,.002,reach,finish,65)
  moulding(m,s,l-.19,r+.19,t+.11,t+.133,.003,reach+.032,0xb8b2a5)
  moulding(m,s,l+.143,r-.143,t+.014,t+.036,reach-.174,reach-.089,0xffdda1,66)
  if(ceiling-t>.52&&!old){
    for(const x of [l+.022,r-.022])
      m.tube(p(x,t+.49,.014),p(x,t+.13,reach-.05),.015,0x929490,5,.015,65)
  }
  if(variant>=4){
    const x=variant===4?l+.31*(r-l):r-.17*(r-l),d=-depth+.12
    m.tube(p(x,b+.78,d),p(x,b+1.48,d),.022,0xdbc29a,6,.022,65)
    for(const y of [b+.84,b+1.42])m.tube(p(x,y,d),p(x,y,-depth),.018,finish,5,.018,65)
  }
  moulding(m,s,mid-.185,mid+.185,t-.059,t,-depth+.06,-depth+.25,0xffd99a,66)
}
