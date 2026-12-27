// Navigator Business Center on Milutina Milankovića: the banded first
// building, the glass second one with its leaning block, and the letters.
import {building,walls,along,bands,lobby,cornice,curtain,text,plant,soffit,pane,tint,roof} from './nbc-kit.mjs'
const X=-2978,Z=412,white=0xdfe0dd,blue=0x7db1dd,night=0x1c3a52
export default m=>{
  building(m,X,Z,516203574,p=>{
    const top=31.6,y=5,H=(top-y)/7
    m.plan(0x3f4b54,p,-1.5,top,roof)
    walls(m,p,(w,i)=>{
      lobby(m,w,4.7,{glass:0x66777f})
      m.box(0x3b3f42,0,4.6,.2,w+.4,.8,.4,'b')
      if(i===1){
        // Street front: strips, a tall glazed joint, and strips again.
        bands(m,-w/2,-w*.1,y,7,H,{band:white,glass:blue,sill:1.45})
        curtain(m,-w*.1,w*.04,y,7,H,{glass:blue,band:night,sill:.3,bay:1.8,split:1})
        bands(m,w*.04,w/2,y,7,H,{band:white,glass:blue,sill:1.45})
        // A white frame draws the upper four storeys into one window.
        const l=-w/2+1,r=-w*.1,b=y+3*H,k=(l+r)/2
        curtain(m,l,r,b+.6,4,H-.35,{z:.3,glass:blue,band:night,sill:.25,bay:1.8,split:1})
        for(const yy of [b+.35,top-.3])m.box(white,k,yy,.45,r-l+1,.8,.9,'b')
        for(const u of [l-.1,r])m.box(white,u,(b+top)/2,.45,.8,top-b,.9,'b')
        text(m,0xf2f2ef,'BOUTIQUE',-w*.32,4.6,.45,6,.7)
        text(m,0xd6262e,'A1',w*.05,top+2.2,-.3,4,2.6)
      }else bands(m,-w/2,w/2,y,7,H,{band:white,glass:blue,sill:1.45})
      cornice(m,white,w,top-.4,.9,.3)
      if(m.near)for(let k=0;k<=w/3;k++)m.rod(0xc9cccd,[-w/2+k*3,top+.4,.1],[-w/2+k*3,top+1.5,.9],.05,4)
      m.box(0xc9cccd,0,top+1.5,.9,w+1.8,.09,.09,'')
    })
    plant(m,-26,top,-24,20,13,2.8)
  })
  building(m,X,Z,914690748,p=>{
    const top=32,H=3.75
    m.plan(night,p,-1.5,top,roof)
    walls(m,p,(w,i)=>{
      if(w<4)return
      // The front wing stands on a recessed glazed base.
      const low=i===1||i===0
      if(low){lobby(m,w,7.6,{glass:0x7d959f});m.box(0x2d3438,0,8.2,.75,w+1.5,.8,1.5,'b')}
      else lobby(m,w,4.4)
      const y=low?8.6:4.5,n=low?6:7,h=(top-y)/n
      curtain(m,-w/2,w/2,y,n,h,{z:low?.9:.03,glass:blue,band:night,sill:.42,bay:2.1,split:1,frame:0x6d8ca3})
      cornice(m,0x59666f,w,top-.3,.7,low?1.1:.2)
      if(m.near&&low)for(let k=0;k<w*n/13;k++){
        const u=(m.random()-.5)*(w-4),f=Math.floor(m.random()*n)
        for(const e of [-.85,.85])m.wall(0x14202b,u+e,y+h*(f+.55),1.02,.12,h*.72)
      }
    })
    // Leaning block: its outer edge moves out by six metres towards the roof.
    along(m,p[3],p[4],w=>{
      const a=-w*.14,b=w/2-1,y0=8.4,lean=5.4,z0=.4,z1=4.6
      const at=(u,t,d=0)=>[u===0?a-1.6*t:b+lean*t,y0+(top+1-y0)*t,z0+(z1-z0)*t+d]
      const q=(u,t,d=0)=>{const l=at(0,t,d),r=at(1,t,d);return [l[0]+(r[0]-l[0])*u,l[1],l[2]]}
      const n=m.near?8:3,f=6
      m.face(0x20343a,q(0,0),q(1,0),q(1,1),q(0,1))
      m.reflect(()=>{for(let i=0;i<n;i++)for(let j=0;j<f;j++){
        const e=.02/f,g=.08/n
        m.face(tint(0x769a92,.8+.45*m.random()),q(i/n+g,j/f+e,.04),q((i+1)/n-g,j/f+e,.04),q((i+1)/n-g,(j+1)/f-e,.04),q(i/n+g,(j+1)/f-e,.04))
      }})
      const back=-9,B=(u,t)=>{const c=at(u,t);return [c[0],c[1],back]}
      m.face(0xd9dbd8,at(1,0),B(1,0),B(1,1),at(1,1));m.face(0xd9dbd8,B(0,0),at(0,0),at(0,1),B(0,1))
      m.face(0x4c5355,B(0,0),B(1,0),at(1,0),at(0,0));m.face(roof,at(0,1),at(1,1),B(1,1),B(0,1))
      m.box(0xd9dbd8,(at(0,1)[0]+at(1,1)[0])/2,top+1.1,z1-.2,at(1,1)[0]-at(0,1)[0]+.4,.5,.7,'')
      text(m,0x24292c,'SPACES',a+4,top+2.2,z1-.4,7,1.3)
    })
    plant(m,24,top,28,15,14,3.2)
  })
  // Free-standing letters by the pavement.
  const letters='NAVIGATOR'
  m.at(23,0,-13,.565,()=>{
    m.at(0,0,0,Math.PI,()=>{
      m.box(0x6b7073,0,.14,0,17,.36,1.1,'d')
      letters.split('').forEach((c,i)=>{
        const x=-7.6+i*1.9,col=c==='O'?0xd2452a:0xf0f0ed
        for(const z of [.36,.2,.04,-.12,-.28])if(z>.3||m.near)text(m,z>.3?col:0x9b9fa0,c,x,1.75,z,1.75,2.7,false,.24)
      })
    })
  })
}
