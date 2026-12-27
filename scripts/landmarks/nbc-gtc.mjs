// GTC 19 Avenue, Bulevar Mihajla Pupina and Španskih boraca: two white
// towers with ribbon windows, thin sun rails and a flat roof on brackets.
import {building,walls,bands,curtain,lobby,inset,soffit,text,plant,cornice} from './nbc-kit.mjs'
const X=-2828,Z=-930,white=0xe3e6e8,glass=0x7098b8
export default m=>{
  for(const [id,h,street] of [[196914650,28.4,8],[196914651,28.6,8]])building(m,X,Z,id,p=>{
    const y=4.4,H=(h-y)/7
    m.plan(0xd3d7d9,p,-1.5,h,0x8b9092)
    walls(m,p,(w,i)=>{
      if(w<3.4){m.wall(white,0,(y+h)/2,.05,w,h-y);return}
      lobby(m,w,3.9,{})
      m.box(white,0,4,.2,w+.3,.7,.4,'b')
      if(w<26&&w>14){curtain(m,-w/2,w/2,y,7,H,{glass:0x79abc0,band:0x2c4654,sill:.4,bay:2,split:1});return}
      bands(m,-w/2,w/2,y,7,H,{band:white,glass,sill:1.75,out:.16,bay:1.7})
      if(m.near){
        for(let f=0;f<7;f++)m.wall(0xb7bec2,0,y+f*H+.9,.18,w,.05)
        // Rails which shade the windows.
        for(let k=0;k<w/11;k++)for(let f=1;f<7;f+=2){
          const u=-w/2+5+k*11
          if(u+3>w/2)continue
          m.box(0xaab2b6,u,y+f*H+H-.1,.95,6,.06,.06,'')
          for(const s of [-2.9,0,2.9])m.box(0xaab2b6,u+s,y+f*H+H-.1,.5,.05,.05,.9,'bf')
        }
      }
      if(i===street||w>28&&w<30.5)text(m,0x2b2f33,'UNICREDIT BANK',0,4,.44,9,.5)
    })
    const q=inset(p,-1.9)
    if(m.near)walls(m,p,w=>{if(w>14)for(let u=-w/2+2;u<w/2;u+=6.2)m.rod(0xc9ced1,[u,h-.4,.1],[u,h+2.1,1.6],.12,5)})
    m.plan(0x9ea6aa,inset(p,2.5),h,h+2,0x9ea6aa)
    m.plan(white,q,h+2,h+2.5,0xa9afb1);soffit(m,0xc7ccce,q,h+2)
    if(m.near&&id===196914651)for(let k=0;k<4;k++){const x=-14+k*3.4,z=-47+k*2.1;m.rod(0xe2e4e4,[x-8,0,z-6],[x-8,12,z-6],.09,6,.05)}
  })
}
