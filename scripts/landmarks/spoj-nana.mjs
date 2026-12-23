import {sites,plot} from './spoj-plots.mjs'
import {ledge,range,sides,ink,milk,pane,number,stock,pavement,ac,balcony,cornice,hip} from './dusan-kit.mjs'
import {display,entry,stripe} from './petar-shop.mjs'
import {shutter,bakes,boxes,shop} from './drapsin-details.mjs'
import {menu,recess} from './spoj-details.mjs'

const site=sites.nana,maroon=0xad3038,wood=0x69412c,cream=0xd6ccba,iron=0x313337
function kofilin(m,x,b){
  ledge(m,0xdfdfd7,x,b+1.285,.047,6.657,5.16,.064)
  display(m,x+.356,b,.097,1.431,2.867,{frame:milk,bays:1,door:0,transom:.396})
  for(const s of sides){
    const u=x+2.037*s
    display(m,u,b+.385,.102,2.007,2.485,{frame:milk,bays:1,transom:.291,
      paneColor:0x614932,art:s===1?stock(m,[0xc08245,milk,0xb6bf9b],7,2,.34,wood,'cafe'):null})
    if(s===-1&&m.near)for(const [k,text] of ["IT'S ALL",'ABOUT','COFFEE'].entries())
      ink(m,text,u,b+1.94-.281*k,.531,1.32,.247,0xf7f2eb)
  }
  stripe(m,x,b+3.718,.111,6.707,1.394,0x44524e,0x474f4d)
  if(m.near){
    ink(m,'KOFILIN',x+.12,b+3.168,1.527,2.268,.149,milk)
    const u=x-.737
    ledge(m,0xa78253,u,b+.611,.877,.739,1.211,.092)
    menu(m,u,b+.61,.983,.648,1.072)
    for(const s of sides)m.rod(wood,[u+s*.307,b+.031,.514],[u+s*.312,b+1.174,.872],.036,4)
    m.rod(iron,[x+1.097,b+3.271,.111],[x+1.097,b+3.18,.596],.036,5)
    m.drum(iron,x+1.097,b+3.129,.612,.137,.124,8,.055)
    m.lit(()=>m.ball(0xf4b948,x+1.097,b+3.046,.613,.068,.088,.068,6,4))
  }
}

function burek(m,x,b){
  const y=b+.128,walnut=0x5c3125,shadow=0x40302a
  ledge(m,maroon,x,b+1.237,.043,8.488,5.889,.069)
  display(m,x,y,.069,4.078,2.944,{frame:walnut,door:3,bays:4,paneColor:0x473c33,transom:.48,art:bakes(m,4)})
  display(m,x-3.278,b+.811,.061,1.642,2.274,{frame:walnut,bays:1})
  ledge(m,0xd0bfa5,x,b-.061,.121,4.479,.338,1.308)
  ledge(m,walnut,x,3.967,.098,3.467,.531,.389)
  ledge(m,shadow,x,3.226,.172,5.119,.841,.901)
  if(!m.near)return
  for(let k=0;k<5;k++){
    const a=.313*k,c=.313*(k+1)
    const p=(u,g)=>[u,2.809+.987*Math.cos(g),.21+1.377*Math.sin(g)]
    m.face(k===4?0x714939:0x5d453b,p(x-2.643,a),p(x-2.643,c),p(x+2.643,c),p(x+2.643,a))
  }
  ink(m,'Бурегџиница НАНА',x,3.078,1.606,4.96,.342,0xfff2e3,{font:'serif',slant:.194})
  ink(m,'Бурегџиница НАНА',x,3.956,.509,3.222,.218,0xffefda,{font:'serif',slant:.213})
  menu(m,x+2.697,b+1.361,.142,.776,1.806)
  ac(m,x-3.297,b+3.543,.124)
  number(m,x+2.641,b+2.646,.187,'33')
  for(const s of sides){
    const u=x-.595+s*.704
    m.drum(wood,u,y+.807,.92,.366,.072,13)
    m.drum(wood,u,y+.371,.92,.065,.827,7,.049)
    m.drum(wood,u,y+.04,.92,.236,.075,8,.081)
  }
  for(const i of [-1,0,1]){
    const u=x-.583+i*1.312
    m.box(0xa67146,u,y+.445,1.039,.442,.046,.409)
    for(const s of sides){
      m.box(wood,u+s*.19,y+.413,1.227,.046,.849,.042,'d')
      m.box(wood,u+s*.19,y+.214,.867,.048,.45,.045,'td')
    }
    for(const k of [0,1])m.box(wood,u,y+.797-.117*k,1.229,.406,.06,.041)
  }
}

export default function nana(m){
  const a=plot(m,site,'kofi',3,7.789,0xbeb5aa)
  a.face(3,(w,at)=>{
    ledge(m,0x7d766b,0,3.923,.054,w,.247,.21)
    cornice(m,w,7.786,0xddd4c7,.371)
    range(6,-7.517,7.498,(x,j)=>{
      pane(m,x,5.621,1.459,2.011,{top:true,frame:j===2?0x745c45:milk})
      ledge(m,cream,x,6.812,.023,1.941,.207,.146)
    })
    kofilin(m,-2.534,at(-2.534))
    number(m,.709,2.368,.514,'29')
    entry(m,1.683,at(1.683),1.69,3.311)
    shutter(m,-7.394,at(-7.394),2.482,3.297)
    display(m,5.8,at(5.8),.064,5.732,3.089,{bays:4,door:3,art:boxes(m,5.732)})
    ac(m,3.039,5.261)
  })
  a.back(1,1,5,3,5.621)
  hip(m,a.plan,a.base+7.783,2.276,3)

  const b=plot(m,site,'small',3,21.491,0x99594b)
  b.face(3,(w,at)=>{
    ledge(m,0x69645e,0,3.724,.014,w,.28,.399)
    ledge(m,0xb1ac9c,0,21.358,.014,w,.26,.446)
    for(let j=0;j<6;j++){
      const y=5.207+j*2.876
      for(const s of sides){
        pane(m,1.752*s,y,2.29,1.697,{count:3,blind:(j+s)%2?.5:.033})
        if(s===1){
          pane(m,5.263,y,2.498,2.476,{count:3})
          balcony(m,5.257,y-1.329,3.499,{d:.927,panel:0x988476,rail:0x636561,glass:j===1||j===5})
        }else recess(m,-5.263,y-1.321,3.653,2.89,0xa55a46,{d:.831,bars:j%3===1})
      }
      if(j===1||j===3)ac(m,.075,y-.828)
    }
    entry(m,-.218,at(-.218),2.229,3.196)
    number(m,1.129,2.356,.211,'31')
    shutter(m,-4.421,at(-4.421),5.153,3.224)
    shop(m,4.241,at(4.241),5.783,'SEMPER OPTIK',0x343f47,null,{frame:iron,door:1,bays:5,sign:.619,letters:.321})
    if(m.near)for(let j=0;j<3;j++)for(let k=0;k<4;k++){
      const x=4.052+k*.743,y=at(4.241)+.821+j*.384
      for(const s of sides)m.arch(j%2?0xd1b484:0xcad1cc,x+.116*s,y,.524,.089,.062,.022,0,9,0,0,2*Math.PI)
      m.wall(milk,x,y+.015,.528,.059,.019)
    }
  })
  b.back(1,6,4,2.876,5.207)
  b.back(0,4,3,2.876,11.043)
  b.back(2,4,3,2.876,11.043)

  const c=plot(m,site,'nana',5,7.981,0xb3a599)
  c.face(5,(w,at)=>{
    cornice(m,w,7.975,0xc4b5a6)
    ledge(m,0x8a4137,-2.08,5.413,.026,11.16,4.072,.022)
    range(5,-6.123,6.161,(x,k)=>{
      pane(m,x,5.846,1.513,1.933,{top:true,blind:k===3?.718:.021})
      ledge(m,0xd7c2ab,x,4.764,.031,1.891,.09,.209)
    })
    burek(m,-.057,at(-.057))
    display(m,-6.014,at(-6.014),.043,3.079,3.16,{frame:wood,bays:3,door:1})
    entry(m,3.936,at(3.936),1.207,2.879,0xd3d0cd,.13)
    shutter(m,6.132,at(6.132),2.676,3.44,0x595758)
    ac(m,5.168,3.187,.309)
  })
  c.back(1,1,3,3,5.846)
  hip(m,[c.plan[0],[c.plan[0][0]+5.275,c.plan[0][1]-7.321],c.plan[4],c.plan[5]],c.base+7.975,1.8,3)
  pavement(m,site,-334.625,-285.758,-14.85,-15.323,-11.73,-11.471)
}
