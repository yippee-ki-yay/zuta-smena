// The OSM exterior rings run clockwise on the street plan. Walk each edge
// backwards to put the visible side of the joinery on the pavement.
import {range,tint} from './kit.mjs'
import {clay,sides,iron,sign} from './zemun-kit.mjs'
import {plot,ivory,portal,pane,balcony,yard} from './zemun-park-kit.mjs'
export const sandstone=0xe8d4ad,ink=0x343438,brick=0xb36345
export function cornice(m,w,h,c=ivory){
  m.box(c,0,h-.13,.108,w,.25,.41,'b')
  if(!m.near)return
  m.box(tint(c,.84),0,h-.343,.088,w,.157,.29,'bd')
  m.box(c,0,h-.51,.047,w,.096,.18,'b')
  range(Math.ceil(w/.52),.26-w/2,w/2-.26,x=>m.box(c,x,h-.41,.153,.143,.164,.156,'bd'))
}
export function courses(m,w,h,c,y=0){
  if(!m.near)return
  for(let t=y+.433;t<h;t+=.433)m.wall(c,0,t,.015,w,.023)
}
export function roof(m,w,d,top,h=3,c=brick,hip=.85){
  m.box(tint(c,.7),0,top-.068,-d/2,w+.31,.211,d+.42,'d')
  m.at(0,top,-d/2,0,()=>clay(m,w+.36,d+.47,h,c,hip,.38))
  if(m.near&&w>10)for(const s of sides){
    m.box(0xc1a791,s*w*.28,top+h*.7,-d*.55,.69,h*.84,.74)
    m.box(0x8a5841,s*w*.28,top+h*1.115,-d*.55,.83,.159,.88)
  }
}
export function flag(m,x,y,z){
  m.rod(iron,[x,y,z],[x+.26,y+2,z+2.23],.037,6)
  for(let i=0;i<3;i++){
    const c=[0xb32b32,0x294679,ivory][i],p=(u,v)=>[x+.26+.19*Math.sin(u*5)+u*.6,y+2-u*2.41,z+2.23-v*.57-u*.55]
    for(let j=0;j<6;j++){
      const a=j/6,b=(j+1)/6
      const q=[p(a,i),p(a,i+1),p(b,i+1),p(b,i)]
      m.face(c,...q);m.face(c,...q.reverse())
    }
  }
}
export function shop(m,x,w,name,band,h=3.45,grade=()=>0){
  const frame=tint(band,.53),d=h-.78
  m.box(band,x,h-.325,.115,w,.65,.224,'b')
  m.wall(ink,x,d/2,.045,w-.27,d+.16)
  if(!m.near)return
  // The retail bays have a glazed door and display windows. Only stocked
  // sections get the shelving finish, leaving clear glass at the entrance.
  const bays=Math.max(2,Math.round(w/1.7)),pitch=(w-.46)/bays
  const retail=/TOY|MAXI|LILLY|VULKAN|DELFI|IDEA|BENU|BIO|APOTEKA|DM/.test(name)
  const door=Math.floor((bays-1)*.5)
  for(let j=0;j<bays;j++){
    const u=x+(j-(bays-1)*.5)*pitch
    const sill=Math.max(0,grade(u-pitch/2),grade(u+pitch/2))
    if(sill>.045)m.wall(frame,u,sill/2+.083,.108,pitch,sill+.182)
    if(retail&&j!==door&&j%4!==3){
      m.finish('shelves',()=>m.wall(0xc4bba9,u,(d+sill)/2+.086,.061,pitch,d-sill-.24))
      if(j%2)m.wall(band,u,.431,.082,pitch,.514)
    }else{
      m.reflect(()=>m.wall(m.shade(0x3b5156,.19),u,(d+sill)/2+.091,.067,pitch,d-sill-.25))
      if(j===door){
        m.wall(frame,u,d/2,.109,.082,d)
        for(const s of sides)m.box(0xccc2a9,u+s*.144,1.17+sill,.153,.029,.55,.039)
      }else if(name&&j%3===0){
        m.wall(0xe1d2bf,u,1.33,.088,.634,.884)
        m.wall(band,u,1.457,.103,.528,.491)
      }
    }
  }
  range(bays+1,x-w/2+.23,x+w/2-.23,u=>{
    m.box(frame,u,d*.48,.087,.108,d+.16,.164,'b')
  })
  m.box(frame,x,.11,.089,w,.236,.193,'b')
  m.wall(frame,x,d-.441,.167,w,.083)
  if(name&&w>5){
    const a=x-w/2+.23
    m.box(frame,a,3.037,.487,.062,.071,.886)
    m.box(band,a,2.737,.746,.147,.534,.612)
    for(const s of sides)m.at(a,2.697,.746,s*1.571,()=>sign(m,ivory,name[0],0,-.106,.087,.246,.164))
  }
  if(name)m.lit(()=>sign(m,ivory,name,x,h-.499,.241,Math.min(.339,w*.716/name.length),.148))
}
// Widths follow the parcel. Each row records the outer edge, the depth of
// the front roof, eaves, render, upper bay count and shop fronts.
export function streetRow(m,anchor,records){
  for(const [id,i,depth,h,render,bays,brands,side,accent] of records){
    const p=plot(m,anchor,id),n=p.ring.length
    p.shell(render,h)
    const floors=Math.max(0,Math.round((h-4.05)/3.94)),trim=id%3?ivory:sandstone
    const front=(w,count,main,grade)=>{
      if(main)roof(m,w,depth,h,Math.min(3.74,depth*.267),[0x965744,0xbc6847,0xa34c38,0xc86c4c][id%4],.7)
      cornice(m,w,h,trim)
      const step=w/count
      const ground=floors?4.08:h-.37
      m.box(trim,0,ground-.16,.066,w,.222,.277,'b')
      if(main&&brands){
        const units=brands.split('|')
        units.forEach((label,k)=>{
          const width=w/units.length
          const color=accent??[0x723630,0x365352,0x413a39,0x384865,0x8a623f][(id+k)%5]
          shop(m,width*(k+.5)-w/2,width-.14,label,color,ground-.44,grade)
        })
      }else range(count,(step-w)/2,(w-step)/2,(x,k)=>{
        if(k===0)portal(m,x,Math.min(1.6,step*.65),2.83)
        else pane(m,x,.879,Math.min(step*.6,1.67),2.07,{bays:2,arch:id%3?.37:0})
      })
      for(let j=0;j<floors;j++){
        const rise=(h-ground)/floors,y=ground+j*rise
        range(count,(step-w)/2,(w-step)/2,(x,k)=>{
          const mid=main&&k===(count-1)/2&&j===0&&id%2
          const width=Math.min(1.67,step*.523)
          pane(m,x,y+(mid?.09:.717),width,rise-(mid?1.23:1.836),{arch:id%4===0?.485:0,trim,bays:2,blind:(k+id+j)%7===2})
          if(mid)balcony(m,x,y-.012,Math.min(step,3.52),id%3===1)
          else if(m.near&&id%3===0)m.gable(trim,x,y+rise-1.006,.245,width+.483,.345,.267)
        })
      }
      for(const s of sides){
        m.box(trim,s*(w/2-.218),h/2,.066,.414,h,.165,'bd')
        if(m.near)m.rod(0x766754,[s*(w/2-.098),0,.183],[s*(w/2-.098),h,.183],.058,5)
      }
    }
    p.face(i,(i+n-1)%n,(w,grade)=>front(w,bays,true,grade))
    if(side!=null)p.face(side,(side+n-1)%n,w=>front(w,Math.max(2,Math.floor(w/3.3)),false))
    if(n===4)p.face((i+2)%4,(i+1)%4,w=>yard(m,w,floors?[2.2,6.08]:[2.2]))
  }
}
