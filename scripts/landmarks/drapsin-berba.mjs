import {sites,plot} from './drapsin-plots.mjs'
import {shop,boxes,bakes} from './drapsin-details.mjs'
import {slabs,entry,display,stripe} from './petar-shop.mjs'
import {range,sides,ledge,cornice,pane,balcony,ac,stock,number,streetPlate,ink,milk,metal} from './dusan-kit.mjs'
const site=sites.berba
const black=0x292827,stone=0xe4d9c7

function bakery(m){
  const a=plot(m,site,'pekara',0,16.781,0xcab699,0x885e48)
  for(const i of [0,7,8,9])a.face(i,(w,at)=>{
    cornice(m,w,16.781,0xdbccb1,.371)
    const n=Math.max(2,Math.round(w/3.231))
    for(let j=0;j<4;j++)range(n,1.399-w/2,w/2-1.399,(x,k)=>{
      const y=5.393+3.203*j
      pane(m,x,y,i===9?1.428:1.756,1.962,{top:true,z:.075,frame:0xeee4d7,blind:[.48,.044,.827,0,.147][(k+j)%5]})
      if(k===1&&j===1)ac(m,x+1.023,y-.906)
      if(i===9&&j<3&&k===0)balcony(m,0,y-1.261,w-.319,{d:.879,rail:0x454846,sill:0xb6a791})
      if(m.near&&j===0&&i!==9)ledge(m,0xd6c4a7,x,y+1.123,.051,2.127,.154,.177)
    })
    ledge(m,0xd5bf9f,0,3.687,.014,w,.139,.272)
    ledge(m,0x998367,0,3.523,.014,w,.192,.183)
    if(i===0){
      shop(m,-2.78,at(-2.78),3.412,'TREF',0x546044,boxes(m,3.412),{bays:3,door:0,h:2.833})
      entry(m,.143,at(.143),1.916,3.111,0x5d4a38,.124)
      number(m,1.331,2.297,.114,'72')
      const b=at(2.942)
      shop(m,2.942,b,3.171,'PEKARA',0x983828,bakes(m,3.171),{door:-1,bays:2,h:2.649,frame:0x53433a,font:'bold'})
      streetPlate(m,3.783,4.064,.116,'КРАЉА ПЕТРА')
    }
    if(i===9){
      const b=at(0)
      shop(m,0,b,w-.269,'SKROZ DOBRA',0xb03721,bakes(m,w),{door:1,bays:3,h:2.57,sign:.634,font:'bold',letters:.32,frame:0x594233})
      if(m.near){
        stripe(m,0,b+2.568,.194,w-.437,.847,0xba4129,0x983323,'PEKARA')
        for(const s of sides)m.lit(()=>m.box(0xffdaa1,1.983*s,b+2.512,.363,.242,.055,.208))
      }
    }
    if(i===8){
      entry(m,4.794,at(4.794),1.331,2.966,0x635548)
      number(m,3.931,2.114,.117,'27')
      shop(m,1.141,at(1.141),5.131,'ELEVEN',0x6e2925,stock(m,[0xc2996e,0x453b33,0xc68042],12,2,.34,0x7e503c,'cafe'),{bays:4,door:3,frame:0x532e29,font:'serif'})
      if(m.near)for(const s of sides){
        const x=1.141+s*1.833
        m.rod(black,[x,2.524,.689],[x,2.992,.102],.026,5)
        m.drum(0xbd8f49,x,2.509,.689,.084,.537,7)
        m.lit(()=>m.ball(0xd45332,x,2.519,.689,.149,.223,.148,11,6))
      }
      shop(m,-3.542,at(-3.542),3.847,'PEKARA',0xac3929,bakes(m,3.847),{door:-1,bays:3,frame:0x4d4039,font:'bold'})
      streetPlate(m,-4.698,4.069,.086,'ГОСПОДАР ЈОВАНОВА')
    }
    if(i===7){
      shop(m,-4.674,at(-4.674),3.696,'ISPOD SAČA',0x854934,bakes(m,3.696),{bays:3,frame:0x664938,letters:.227,font:'serif'})
      shop(m,1.932,at(1.932),8.882,'MALI KALENIĆ',0x517946,boxes(m,8.882),{frame:milk,bays:6,door:1})
    }
  })
  a.back(5,4,4,3.203,5.393)
  a.back(6,4,3,3.203,5.393)
}

function wine(m){
  const a=plot(m,site,'berba',2,24.24,0xc4bdaf,0x706458)
  for(const i of [0,1,2])a.face(i,(w,at)=>{
    const n=Math.max(1,Math.round(w/3.24))
    cornice(m,w,24.24,0xdcd6c3,.361)
    ledge(m,stone,0,1.494,.021,w,4.568,.052)
    for(let j=0;j<7;j++){
      const y=5.179+j*2.929
      range(n,-w/2+1.626,w/2-1.626,(x,k)=>{
        pane(m,x,y,2.028,1.722,{frame:0x656256,z:.093,count:3,blind:[.037,.396,.08,.783,0][(k+j*2)%5]})
        if((i===2&&(k===1||k===3)||i===0&&k===1&&j!==0)&&j!==6)
          balcony(m,x,y-1.244,2.796,{rail:0x5c5a4f,d:.966,panel:0xb9b4a8,glass:j===1||j===4&&k===3})
        if(j%3===0&&k===2&&(j!==0||i!==0))ac(m,x+.759,y-1.297)
      })
      if(j%3===0)ledge(m,0x9b988f,0,y+1.321,.032,w,.176,.111)
    }
    ledge(m,0xab9e8a,0,i===0?4.047:3.888,.012,w,.198,.222)
    if(i===0){
      const books=stock(m,[0x584d71,0x407984,0x956344,0xb13833,0x31704d,0xcc8654,0xceb465],34,4,.429,0x8a6347,'book')
      shop(m,0,at(0),w-.743,'НОЛИТ',0x90372c,books,{frame:0x6c3929,h:2.566,sign:.559,font:'serif',bays:7,letters:.387,space:.11})
      return
    }
    if(i===1){
      display(m,0,at(0)+.179,.108,w-.52,2.861,{bays:2,frame:0x5d382c})
      return
    }
    const x=5.371,b=at(x)
    const wine=stock(m,[0x414331,0x665535,0x46322b,0x434a36,0x594336],18,3,.47,0x71513a,'bar')
    display(m,x,b,.113,6.913,2.991,{frame:black,bays:6,door:2,transom:.447,paneColor:0x393733,art:wine})
    ledge(m,black,x,b+3.297,.098,7.094,.592,.469)
    stripe(m,x,b+3.608,.251,7.199,1.063,black,0,'ARTISAN WINES     CHAMPAGNE     ACCESSOIRE')
    if(m.near){
      const u=1.126
      ledge(m,stone,u,b+1.588,.111,1.074,4.19,.191)
      m.at(u,b+2.421,.348,0,()=>{
        for(const s of sides){
          m.rod(black,[0,.224,0],[s*.213,0,0],.023,4)
          m.rod(black,[0,-.224,0],[s*.213,0,0],.023,4)
          m.rod(black,[s*.097,.108,0],[s*.097,-.095,0],.014,4)
        }
        m.rod(black,[-.174,.043,0],[.137,-.078,0],.02,4)
      })
      ink(m,'BERBA',u,b+1.87,.338,.857,.135,black,{lit:false})
      m.box(0xb08c58,x-.158,b+1.219,.551,.029,1.469,.052)
      ink(m,'BERBA',x-.562,b+2.751,.524,.948,.162,0xebdab0,{font:'book'})
    }
    entry(m,-1.961,at(-1.961),2.686,3.19,0x56493c,.098)
    number(m,-.384,at(-.384)+2.173,.102,'74')
    const u=-6.389
    shop(m,u,at(u),5.577,'TAKINAKSAVA',0x292727,undefined,{frame:black,sign:.606,bays:4,paneColor:0x484445,letters:.289})
    if(m.near)ink(m,'PIERCING STUDIO',u,at(u)+2.003,.313,2.483,.121,0xf3d9ac,{space:.088})
  })
  a.back(4,7,7,2.929,5.179)
}
export default function jovanova(m){
  bakery(m)
  wine(m)
  slabs(m,site,111.482,120.863,7.069,7.475,3.215,3.216)
  slabs(m,site,120.863,131.769,7.475,7.193,3.216,3.212)
  slabs(m,site,132.029,150.828,10.617,10.433,3.212,3.197)
}
