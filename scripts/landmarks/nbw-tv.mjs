// Televizorke, Blok 28. One slab of thirteen stairs, 275 m long. Pebbledash
// panels carry deep concrete window hoods with cut corners, like old TV sets.
import {place,shopfront,pane,glow,cooler,board,tint} from './nbw-kit.mjs'

const ids=[558889430,558889432,558889434,558889435,558889436,558889438,558889440,558889441,558889442,558889444,558889446,558889447,558889448]
const H=2.86,base=3.3,floors=9,deep=1.05,slots=10
const pebble=[0x8c8375,0x857b6c,0x938a7c,0x89806f],hood=0x8c897f,inner=0xc6c4ba,joint=0x5d564a
const white=0xe6e6e0,shutters=[0xe4e4de,0xd9d9d2,0xeeeeea,0xcfcfc6,0xb9a98d]

const octagon=(w,h,c,z)=>[[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c],[-w+c,-h]].map(([x,y])=>[x,y,z])
function set(m,x,y,c){
  // Hood, sloping reveal and the small window at the back of it.
  const a=octagon(.86,.82,.26,0),b=octagon(.84,.8,.25,.46),d=octagon(.5,.55,.1,.05)
  const old=m.random()<.62,face=tint(old?inner:0xe9e8e2,.84+.26*m.random()),shell=tint(hood,.86+.25*m.random())
  m.at(x,y,0,0,()=>{
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      m.face(shell,a[i],a[j],b[j],b[i])
      m.face(face,b[i],b[j],d[j],d[i])
    }
    if(c<.47)m.wall(shutters[Math.floor(m.random()*5)],0,0,.07,1,1.1)
    else{
      pane(m,0x3f4c52,0,0,.07,.98,1.08)
      m.wall(white,0,0,.085,.055,1.08)
      if(c<.7)m.wall(0xe9e9e3,0,.33,.09,.96,.42)
    }
    if(m.random()<.2)cooler(m,.18,-.62,.36)
  })
}
const laundry=[0x9a4a45,0x4a5a72,0xdedacd,0xcfcabd,0x7d8f8a,0xb7a58c,0x2f3338]
function loggia(m,x,y,w,c){
  const h=H-.28
  if(c<.42){
    // Closed in with white frames, sometimes pushed out over the edge.
    const z=c<.14?.62:.02
    m.box(c<.28?0x8d8f8c:0xd6d7d2,x,y-h/2+.48,z/2+.02,w,.96,z+.06,'b')
    pane(m,tint(0x6f878f,.8+.4*m.random()),x,y+.44,z+.02,w-.1,h-1.02)
    for(let i=0;i<=4;i++)m.wall(white,x+(w-.09)*(i/4-.5),y+.44,z+.05,i%4?.075:.12,h-1)
    m.wall(white,x,y+h/2-.05,z+.05,w,.12)
    if(z>.1)m.box(white,x,y+h/2+.06,z/2,w+.1,.1,z+.1,'b')
    if(m.random()<.6)m.wall(shutters[Math.floor(m.random()*4)],x+w*(m.random()<.5?-.25:.25),y+.72,z+.045,w*.46,.5+.7*m.random())
    return
  }
  // Open: room glass at the back, a mesh rail and somebody's washing.
  pane(m,0x36444a,x-w*.2,y+.05,-deep+.06,w*.5,h-.5)
  m.wall(white,x-w*.2,y+.05,-deep+.08,.07,h-.5)
  m.wall(c<.7?0x6e7271:0x8b8a83,x,y-h/2+.5,.04,w-.06,.72)
  m.box(0x50463e,x,y-h/2+1.02,.05,w,.07,.07,'b')
  if(m.random()<.2)for(let i=Math.floor(m.random()*3);i<5;i++)
    m.wall(laundry[Math.floor(m.random()*7)],x+w*(i/5-.38),y+.28,-.1,w*.15,.62+.4*m.random())
  if(m.random()<.4)cooler(m,x+w*.34,y+.72,-deep)
}
function facade(m,w,back,index){
  const p=w/slots,top=base+floors*H
  const col=f=>pebble[(index+f+(back?1:0))%4]
  if(!m.near){
    m.wall(pebble[index%4],0,(top+1.4+base)/2,.02,w,top+1.4-base)
    m.wall(0x3b3d3c,0,base/2,.02,w,base)
    for(let f=0;f<floors;f++){
      const g=Math.floor(f/3),l=(g+(back?1:0)+index)%2?[3,8]:[1,6]
      for(const s of l)pane(m,0x657178,(s+.5-slots/2+.5)*p-p*.0,base+H*(f+.5),.05,p*1.8,1.9)
      if(f%2===0)for(const s of [0,5])m.wall(0xb0aea4,(s-slots/2+(l[0]===1?.3:1.5))*p,base+H*(f+.5),.05,p*1.3,1.1)
    }
    return
  }
  for(let g=0;g<3;g++){
    const l=(g+(back?1:0)+index)%2?[3,8]:[1,6],y0=base+g*3*H,y1=y0+3*H
    // Solid runs of the wall between the loggias of these three floors.
    let from=0
    for(const s of [...l,slots]){
      if(s>from)m.wall(col(g),(from+s)/2*p-w/2,(y0+y1)/2,0,(s-from)*p,y1-y0)
      from=s+2
    }
    m.wall(joint,0,y0,.012,w,.05)
    for(const s of l){
      const x=(s+1)*p-w/2,lw=2*p
      for(const e of [-1,1]){
        const u=x+e*lw/2
        const q=[[u,y0,0],[u,y0,-deep],[u,y1,-deep],[u,y1,0]]
        m.face(0x7d735f,...(e<0?q:q.reverse()))
      }
      for(let f=0;f<3;f++){
        const y=y0+H*f
        m.box(0x8a877e,x,y+.09,-deep/2+.04,lw,.2,deep+.08,'blr')
        loggia(m,x,y+H/2+.12,lw-.06,m.random())
      }
      m.wall(0x6b6457,x,y1+.02,-.02,lw,.1)
    }
    for(let f=0;f<3;f++)for(let i=0;i<slots;i++){
      if(l.some(s=>i===s||i===s+1)||(i*5+f*3+g*7+index)%11===0)continue
      set(m,(i+.5)*p-w/2,y0+H*(f+.5)+.14,m.random())
    }
  }
  for(const e of [-1,0,1])m.wall(joint,e*w*.4995,(base+top)/2,.014,.05,top-base)
  // Plain attic with a heavy worn cornice.
  m.wall(0x6f6656,0,top+.55,0,w,1.1)
  m.box(0x7d7a71,0,top+1.25,.12,w,.36,.5,'b')
  street(m,w,back,index)
}
function street(m,w,back,index){
  m.wall(0x57534b,0,base/2,-.35,w,base)
  m.box(0x8f8c83,0,base-.12,-.1,w,.24,.5,'b')
  for(let i=0;i<6;i++)m.box(0x8a867c,w*(i/5-.5)*.985,base/2,-.1,.42,base,.42,'td')
  const shop=!back&&[null,'MARKET VENERA','MAXI GO'][index===8?1:index===7?2:0]
  if(shop||(!back&&index%3===2)){
    m.at(-w*.3,0,-.2,0,()=>shopfront(m,w*.36,2.6,0,{door:1}))
    if(shop)board(m,shop,-w*.3,2.82,-.1,w*.36,.6,index===7?0x1d4c9a:0x8e2f2b,0xffffff)
  }else for(const i of [-1.6,-.9])pane(m,0x414c50,i*w*.2-.6,1.7,-.32,2.6,1.3)
  // Entrance under a thin slab.
  m.box(0xa9a69c,w*.2,2.75,.75,4.6,.18,1.9,'b')
  pane(m,0x37464d,w*.2,1.3,-.28,2.9,2.5)
  for(const x of [-1.45,-.5,.5,1.45])m.wall(0xc9c9c2,w*.2+x,1.3,-.25,.09,2.5)
  glow(m,0xf2dba4,w*.2,2.56,-.24,2.6,.1)
  m.box(0xa19e94,w*.2,.12,.8,4.4,.24,1.8,'bd')
  pane(m,0x414c50,w*.43,1.7,-.32,1.9,1.3)
}
export function slabOf(m,ox,oz,list){
  const s=place(m,ox,oz)
  for(const index of list){
    const id=ids[index],pts=s.outline(id)
    // The long side towards Milutina Milankovića has its outward normal south-west.
    let e=0,best=-9
    pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%4],l=Math.hypot(a-x,b-z),k=(-(b-z)*-.54+(a-x)*.84)/l;if(k>best){best=k;e=i}})
    s.block(id,e,(w,d)=>{
      const top=base+floors*H
      m.box(0x5b564c,0,top/2+.2,0,w,top+1.4,d-2*deep,'d'+(index===0?'':'l')+(index===12?'':'r'))
      m.box(0x6f716f,0,top+1.02,0,w,.1,d-.4,'d')
      m.at(0,0,d/2,0,()=>facade(m,w,false,index))
      m.at(0,0,-d/2,Math.PI,()=>facade(m,w,true,index))
      const end=index===0?1:index===12?-1:0
      // Blind ends in the same pebbledash, with panel joints.
      if(end)for(const e of [-1,1]){
        const x=e*w/2,q=[[x,-1,d/2],[x,-1,-d/2],[x,top+1.4,-d/2],[x,top+1.4,d/2]]
        const mine=(index===0?-1:1)===e
        if(!mine)continue
        m.face(pebble[2],...(e>0?q:q.reverse()))
        if(m.near)m.at(x,0,0,e>0?-Math.PI/2:Math.PI/2,()=>{
          for(let g=0;g<4;g++)m.wall(joint,0,base+g*3*H,.015,d,.06)
          for(const u of [-.25,.25])m.wall(joint,u*d,top/2,.015,.06,top)
        })
      }
      if(!m.near)return
      m.box(0x8a877e,0,top+2.4,0,6.4,2.7,4.8,'d')
      m.box(0x76736a,0,top+3.8,0,6.9,.16,5.3,'')
      for(let i=0;i<3;i++){
        const x=w*(-.36+i*.33),h=2.6+2*m.random()
        m.rod(0x6c6f6e,[x,top+1,1.8],[x,top+1+h,1.8],.035,3)
        for(let j=0;j<3;j++)m.box(0x6c6f6e,x,top+h-j*.32+.8,1.8,1.2-.2*j,.03,.03,'')
      }
    })
  }
}
