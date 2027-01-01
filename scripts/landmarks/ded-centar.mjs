// Neznanog junaka 2 to the post office. The little access street and the
// through passage behind Maxi remain open all the way to the post office.
import {range} from './kit.mjs'
import {ribbon,entrance,lightbox,plant} from './banovo-kit.mjs'
import {paving} from './istok-kit.mjs'
import {building,windows,white,slate,sill} from './ded-kit.mjs'
const at=[-119,3719],blue=0x243f65,red=0xbc3230

function shop(m,w,name,color,ink=white){
  const n=Math.max(1,Math.ceil(w/7.5)),dx=w/n
  range(n,(dx-w)/2,(w-dx)/2,(x,i)=>{
    const y=sill(m,at,dx,x)
    ribbon(m,0x394950,x,y+1.42,.079,dx-.25,2.7,4)
    m.box(slate,x,y+2.92,.31,dx,.14,.78)
    if(i===Math.floor(n/2)){
      entrance(m,x,y,.21,Math.min(2.66,dx-.35))
      lightbox(m,x,y+3.37,.18,Math.min(w-.35,9.17),.93,color,name,ink)
    }
  })
}
function supermarket(m){
  building(m,at,269440961,6.26,0x535451,(i,w,y,t)=>{
    m.box(slate,0,t,.21,w+.33,.28,.62)
    if(i===2){windows(m,w,y+2.49,1.41);return}
    const n=Math.ceil(w/4.5),dx=w/n
    range(n,(dx-w)/2,(w-dx)/2,(x,j)=>{
      const s=sill(m,at,dx,x)
      ribbon(m,0x384649,x,s+1.65,.079,dx-.13,2.95,3)
      if(m.near){
        for(let k=0;k<3;k++)m.wall([red,0xc5853d,0x718354][(k+j)%3],x+(k-1)*.83,s+1.55,.17,.75,1.15)
        m.box(slate,x+dx/2,s+1.62,.19,.23,3.5,.41)
      }
    })
    const front=i===0
    if(front||i===3){
      const x=front?0:-7.24,b=sill(m,at,5.2,x)
      entrance(m,x,b,.31,4.81,2.89)
      m.box(0xb7b6af,x,b+3.22,.85,7.37,.22,1.97)
      lightbox(m,x,t-1.41,.31,7.49,2.29,red,'MAXI',white,.67)
      if(front&&m.near){
        paving(m,at,0,3.97,w,7.82,0xb8b2a7)
        for(const u of [-5.2,5.2])plant(m,u,sill(m,at,2.2,u,2.3),2.3,2.17)
      }
    }
    if(m.near)range(6,0,1.83,a=>m.wall(0x777977,0,t-.38-a,.013,w,.033))
  })
  building(m,at,1366028975,5.82,slate,(i,w)=>{if(i===2)windows(m,w,sill(m,at,w)+2.17,1.26)})
}
export default function centre(m){
  supermarket(m)
  building(m,at,269440963,9.13,0xd4cbb8,(i,w,y,t)=>{
    m.box(blue,0,t,.19,w+.5,.33,.56)
    m.box(0xf0b535,0,y+4.42,.11,w,.24,.29)
    windows(m,w,y+6.63,2.33,3.07,blue)
    if(i===2||i===0){
      shop(m,w,'POŠTA',blue,0xffcb39)
      if(m.near){
        const x=-w*.32,h=sill(m,at,1.48,x)
        m.box(0xedad29,x,h+.78,.56,1.16,1.55,.76)
        m.wall(blue,x,h+1.21,.956,.68,.16)
      }
    }else windows(m,w,y+2.38,2.42,3.6,blue)
  })
  for(const [id,floors,front,label,color,base] of [
    [269440968,0,1,'ADMIRAL',0x19486e,0x636367],
    [269440965,3,0,'COFFEEDREAM',0x503228,0xc5ad94],
    [269440967,1,2,'AMIGO',0x843e34,0xb89571],
    [269440966,1,6,'APOTEKA',0x378464,0xe4d6bc],
    [1366028978,1,1,'HLEB I KIFLE',0x6f3528,0xbf9a7a],
  ])building(m,at,id,4.21+floors*3.32,base,(i,w,y,t)=>{
    if(w<2)return
    m.box(white,0,t,.11,w+.2,.31,.48)
    if(id===269440966&&i===7)shop(m,w,'ALOHA',0x88433a)
    else if(id===269440965&&i===3)shop(m,w,'COFFEEDREAM',0x503228)
    else if(i===front)shop(m,w,label,color)
    else if(id===1366028978&&i===3)shop(m,w,'LINIJA UKUSA',red)
    else if(w>4)windows(m,w,y+2.18,1.66,3.34,slate)
    for(let j=0;j<floors;j++){
      const h=y+5.81+j*3.32
      if(id===269440965&&i!==0){
        ribbon(m,0x455861,0,h,.051,w-.94,2.24,Math.round(w/1.66))
        m.box(white,0,h-1.36,.23,w,.36,.51)
      }else windows(m,w,h)
    }
  })
}
