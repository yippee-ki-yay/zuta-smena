// Delta House, Milentija Popovića: white bands of windows inside a tall
// timber-clad portal which folds over the top two storeys.
import {building,walls,along,bands,lobby,cornice,louvres,curtain,plant,roof} from './nbc-kit.mjs'
const X=-1915,Z=-35,white=0xe6e8ea,wood=0x9a5b41,glass=0x7fa9d2
export default m=>building(m,X,Z,837654406,p=>{
  const top=38.9,y=4.9,H=(top-y)/10
  m.plan(0x3e4a54,p,-1.5,top,roof)
  walls(m,p,(w,i)=>{
    lobby(m,w,4.6,{frame:0x9aa0a4})
    bands(m,-w/2,w/2,y,10,H,{band:white,glass,sill:1.25,bay:1.9})
    if(w>13)for(const s of [-1,1])if(i!==(s>0?0:4))m.box(white,s*(w/2-.45),(y+top)/2,.14,.9,top-y,.34,'b')
    cornice(m,white,w,top-.25,.9,.3)
  })
  // The portal: a clad outer wall, open to the front, and its folded head.
  along(m,p[11],p[0],w=>{
    m.box(white,0,(top+1)/2,1.45,w+1,top+1,.5,'')
    for(const u of [-1,1])m.box(white,u*(w/2+.25),(top+1)/2,.85,.5,top+1,1.3,'')
    louvres(m,wood,0,(top+1)/2+.3,1.72,w-.4,top-1,60)
  })
  along(m,p[0],p[5],w=>{
    const a=-w/2-1.2,b=w*.13,c=(a+b)/2,l=b-a
    m.box(white,c,top-3.2,1.55,l,8.2,3.1,'b')
    louvres(m,0x7a4433,c+.2,top-3.1,3.12,l-2,5.4,18)
    // Timber box over the entrance storey at the far end.
    m.box(white,w*.29,6.5,1.4,w*.46,3.4,2.8,'b')
    louvres(m,wood,w*.29,6.6,2.82,w*.46-.6,2.3,9)
    curtain(m,-w/2+3,w*.05,.4,1,4,{z:.3,glass:0x6e8ca0,band:0x26323a,sill:.2,bay:2,split:1})
  })
  plant(m,-5,top,-3,18,12,2.4)
})
