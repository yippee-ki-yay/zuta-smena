// NCR campus by the railway station: a very long house of brown-grey panels
// with thin dark grooves, continuous windows and a set-back glazed foot.
import {building,walls,bands,pane,lobby,cornice,plant,roof} from './nbc-kit.mjs'
const X=-3480,Z=154,panel=0xa0938a,dark=0x3a3a3c
export default m=>building(m,X,Z,825433794,p=>{
  const top=31.4,y=7,H=(top-y)/7
  m.plan(dark,p,-1.5,top,roof)
  walls(m,p,w=>{
    lobby(m,w,6,{glass:0x7a8d86})
    // Solid stretches at both ends of the lower storeys.
    if(w>60)for(const s of [-1,1])m.box(panel,s*(w/2-w*.12),3,.2,w*.24,8.6,.4,'b')
    m.box(panel,0,6.4,.3,w+.4,1.3,.6,'b')
    bands(m,-w/2,w/2,y,7,H,{band:panel,glass:0x7fa4cc,sill:1.95,out:.42,bay:3.2,reveal:dark})
    if(m.near)for(let f=0;f<7;f++)for(const v of [.55,1.15])m.wall(dark,0,y+f*H+v,.44,w,.13)
    cornice(m,panel,w,top-.1,1,.42)
  })
  plant(m,-30,top,-19,34,9,3);plant(m,34,top,22,26,9,3)
})
