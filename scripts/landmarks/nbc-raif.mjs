// Raiffeisen banka, Đorđa Stanojevića 16: pale blue glass with uneven stone
// strips, a corner raised over the entrance and yellow flags.
import {building,walls,pane,lobby,curtain,cornice,text,tint,plant,roof} from './nbc-kit.mjs'
const X=-4514,Z=31,stone=0xc9bfa8,yellow=0xf4d31f
export default m=>building(m,X,Z,468408560,p=>{
  const top=29.2,y=5.2,n=8,H=(top-y)/n
  m.plan(0x405a70,p,-1.5,top,roof)
  walls(m,p,(w,i)=>{
    lobby(m,w,4.8)
    const c=Math.round(w/(m.near?1.45:2.9)),k=w/c,tones=[0x6f9fcb,0x8fb6d8,0xa9cbe4,0x5b88b8]
    for(let j=0;j<c;j++){
      const x=-w/2+k*(j+.5)
      for(let f=0;f<n;f++)pane(m,tones[Math.floor(m.random()*4)],x,y+H*(f+.5),.05,k-.07,H-.09)
      // Stone strips of two to five storeys.
      if(j%2)for(let f=Math.floor(m.random()*3);f<n;){
        const s=2+Math.floor(m.random()*4),e=Math.min(n,f+s)
        m.box(m.shade(stone,.03),x-k*.3,y+H*(f+e)/2,.13,k*.42,H*(e-f)-.06,.2,'b')
        f=e+1+Math.floor(m.random()*2)
      }
    }
    if(m.near)for(let f=0;f<=n;f++)m.wall(0x9db4c4,0,y+f*H,.1,w,.06)
    cornice(m,0xaebcc6,w,top-.1,.5,.2)
    if(i!==3)return
    // Đorđa Stanojevića: open entrance on the left, dark recess, logo.
    m.box(0x23292d,-w*.34,2.6,.3,w*.3,5.2,.6,'b');m.box(0x4a4f51,-w*.34,5.3,1,w*.32,.5,2,'')
    m.drum(0xd6d7d2,-w*.46,2.6,1.6,.42,5.2,12)
    m.at(0,0,.18,0,()=>curtain(m,-w*.12,0,y+H,5,H,{glass:0x3f5a6e,band:0x16222b,sill:.35,bay:1.9,split:1,frame:0x8fa3b0}))
    m.box(yellow,w*.02,top-1.2,.5,2.7,2.7,.4,'b')
    if(m.near)for(const s of [-1,1])m.at(w*.02,top-1.2,.72,0,()=>m.face(0x23211c,[-s*.85-.2,-.9,0],[-s*.85+.2,-.9,0],[s*.85+.2,.9,0],[s*.85-.2,.9,0]))
    text(m,0xf5f5f0,'RAIFFEISEN BANK',w*.28,top+.9,.1,12,1)
    for(const u of [-.12,.18,.4])m.at(w*u,0,7.5,0,()=>{
      m.rod(0xd8dadb,[0,-.5,0],[0,9.4,0],.07,6)
      for(const s of [0,Math.PI])m.at(0,0,0,s,()=>m.finish('canvas',()=>m.face(yellow,s?[-1.4,3.8,0]:[.06,3.8,0],s?[-.06,3.8,0]:[1.4,3.8,0],s?[-.06,9.2,0]:[1.4,8.8,0],s?[-1.4,8.8,0]:[.06,9.2,0])))
    })
  })
  plant(m,2,top,-4,12,34,2.6)
})
