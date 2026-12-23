import {sites,plot} from './petar-plots.mjs'
import {slabs,entry,gowns,display} from './petar-shop.mjs'
import {ink,range,ledge,pane,cornice,ac,number,sides,balcony,projecting,metal,milk,stock,streetPlate} from './dusan-kit.mjs'
const site=sites.ovca
const blue=0x097f97,sea=0x2ea4bb,stone=0x9d9182,biscuit=0xbeb19c

function sheep(m,x,y,z){
  m.ball(0x8dcfe2,x,y,z,.194,.216,.021,14,7)
  m.ball(0x252421,x,y+.036,z+.028,.139,.168,.01,12,6)
  for(const s of sides){
    m.ball(0x282725,x+s*.144,y+.172,z+.038,.085,.034,.012,7,4,0,.391*s)
    m.ball(0xf7f5ee,x+s*.034,y+.18,z+.054,.033,.036,.012,7,4)
    m.wall(0x101214,x+s*.034,y+.178,z+.069,.015,.017)
  }
  for(const [j,word] of ['CRNA','OVCA'].entries())ink(m,word,x,y-.314-.148*j,z+.043,.426,.121,0x251e17,{font:'narrow',lit:false})
}

function gelato(m,x,b){
  // Turquoise timber surround, a central door flanked by two granite piers.
  // Each upper light carries its own round black sheep decal.
  ledge(m,0x72665e,x,b+1.986,.108,4.789,3.858,.121)
  if(!m.near){
    m.wall(blue,x,b+1.972,.257,4.536,3.774)
    m.wall(0x46575b,x,b+1.972,.273,3.722,3.252)
    return
  }
  for(const k of [-1,0,1]){
    const u=x+1.634*k,w=k===0?1.628:1.293
    ledge(m,blue,u,b+2.046,.233,w,3.761,.091)
    m.reflect(()=>m.wall(k===0?0x4e4d47:0x6b665b,u,b+2.069,.336,w-.267,3.604))
    ledge(m,sea,u,b+2.539,.281,w,.105,.123)
    ledge(m,blue,u,b+3.89,.279,w,.082,.128)
    for(const s of sides)ledge(m,blue,u+s*(w/2-.059),b+2.074,.298,.101,3.712,.084)
    if(k===0){
      for(let j=-6;j<=6;j++){
        for(const s of sides){
          const l=Math.max(-.685,.178*j-.653),r=Math.min(.685,.178*j+.653)
          m.rod(0x383738,[u+l,b+3.219+s*(l-.178*j),.386],[u+r,b+3.219+s*(r-.178*j),.386],.012,4)
        }
      }
      ledge(m,blue,u+.182,b+.462,.318,1.022,.597,.084)
      ledge(m,sea,u+.193,b+.451,.397,.722,.267,.049)
      ledge(m,blue,u-.368,b+1.291,.308,.144,2.323,.149)
      ledge(m,0xc0c6bf,u-.216,b+1.213,.455,.073,.225,.043)
      ledge(m,0xc6cecb,u-.123,b+1.222,.486,.228,.034,.044)
      continue
    }
    sheep(m,u,b+3.426,.38)
    ledge(m,blue,u,b+.722,.329,w,.113,.069)
    m.wall(0x493e33,u,b+.968,.353,w-.221,.306)
    for(let j=0;j<5;j++){
      const v=u+(j-2)*.186
      m.archFill([0xcaa970,0xd89993,0xb5bf7c,0x9d664f,0xe1c995][j],v,b+1.109,.397,.086,.096,7)
      m.wall(0xbeb9ae,v,b+1.055,.389,.165,.104)
    }
    m.wall(0x373836,u,b+2.265,.357,.026,.383)
    m.archFill(0x4b5a4f,u,b+2.067,.411,.16,.101,8)
    m.lit(()=>m.wall(0xffdfa6,u,b+2.046,.422,.264,.033))
  }
  for(const s of sides)ledge(m,0x978675,x+.941*s,b+2.048,.231,.246,3.779,.18)
  ledge(m,0x8a7864,x,b-.095,.078,4.773,.476,.398)
  ledge(m,0xc3a370,x,b+.128,.307,1.507,.06,.299)
}

function ovca(m){
  const a=plot(m,site,'ovca',0,18.841,0xb9a788,0x746250)
  a.face(0,(w,at)=>{
    cornice(m,w,18.841,0xb5a88b,.427)
    const x=-1.038,b=at(x)
    ledge(m,stone,0,1.673,.01,w,5.01,.073)
    if(m.near){
      for(let i=0;i<11;i++)ledge(m,stone,0,4.029-i*.442,.081,w,.405,.052)
      for(const k of [-1,1])for(let j=0;j<8;j++)ledge(m,biscuit,x+k*2.671,3.836-j*.44,.113,.653,.406,.114)
    }
    ledge(m,0xb0a18a,0,4.227,.032,w,.374,.334)
    gelato(m,x,b)
    entry(m,2.984,at(2.984),2.163,3.476,0x644d3a,.158)
    number(m,4.361,2.196,.176,'58')
    for(const z of [-7.191,-4.921,6.501]){
      const width=z>0?3.173:1.713
      pane(m,z,2.143,width,2.711,{frame:0x706352,count:z>0?3:2,top:true,z:.207,blind:z>0?.363:0})
      if(m.near)range(6,z-width/2+.199,z+width/2-.199,u=>m.wall(metal,u,1.335,.301,.029,1.089))
    }
    for(let j=0;j<4;j++)range(5,-6.91,6.91,(u,k)=>{
      const y=6.074+3.544*j
      pane(m,u,y,1.588,j===3?1.652:1.918,{top:j!==3,frame:0x59483b,blind:[.095,.768,.252,0,.176][(k+j)%5],blindColor:0xa48b68})
      if(j<2)ledge(m,0xc7b698,u,y+1.163,.045,2.088,.178,.206)
      if(j===2&&k===1||j===0&&k===3)ac(m,u+1.159,y-.685)
    })
    ledge(m,0x967e65,0,14.954,.027,w,.267,.224)
    for(const s of sides)ledge(m,0x978166,s*8.387,11.388,.046,.239,13.713,.094)
  })
  a.back(4,4,2,3.544,6.074)
  a.back(3,4,3,3.544,6.074)
  a.back(1,2,3,3.544,13.162)
}

function sixty(m){
  const a=plot(m,site,'sixty',0,10.132,0xccc4b0,0x875843)
  a.face(0,(w,at)=>{
    cornice(m,w,10.132,0xddd0b6)
    for(let j=0;j<2;j++)for(const x of [-3.829,-1.32,1.32,3.829]){
      pane(m,x,5.162+3.044*j,1.539,1.899,{frame:0x6f5942,top:true,blind:x<0?.517:.134})
    }
    ac(m,2.585,4.413)
    ledge(m,0xc7b396,0,3.478,.075,w,.277,.24)
    entry(m,-1.149,at(-1.149),1.889,3.045,0x473b31)
    number(m,-2.365,2.116,.067,'60')
    for(const [x,w] of [[-3.908,2.423],[2.693,4.343]]){
      display(m,x,at(x)+.083,.078,w,2.932,{frame:0x585851,paneColor:0x485252,bays:x<0?2:3,door:x>0?1:-1})
      if(m.near)m.wall(0xb5ae9a,x,2.661,.434,w-.083,.614)
    }
  })
  a.back(6,2,2,3.044,5.162)
}

function cross(m,x,y,z){
  m.lit(()=>{
    m.wall(0x64bd59,x,y,z,.699,.233)
    m.wall(0x64bd59,x,y,z+.003,.232,.7)
    m.wall(0xe5f9c9,x,y,z+.016,.431,.071)
    m.wall(0xe5f9c9,x,y,z+.021,.073,.432)
  })
}

function costes(m){
  const a=plot(m,site,'costes',0,24.865,0xc6b79e,0x72685d)
  for(const i of [0,1])a.face(i,(w,at)=>{
    cornice(m,w,24.865,0xd5c8b5)
    for(let j=0;j<7;j++){
      const y=5.339+2.934*j
      range(6,-w/2+1.701,w/2-1.701,(x,k)=>{
        const loggia=i===0?k===1||k===4:k===0||k===5
        pane(m,x,y,2.121,loggia?2.316:1.644,{count:3,frame:0xe0dfd7,blind:[.421,0,.083,.597,.122][(j*3+k)%5]})
        if(loggia)balcony(m,x,y-1.249,2.754,{rail:0x63584e,sill:0xc8b9a4,panel:0xa99982,d:1.021,glass:j===2||j===4&&k===1})
        if(j%2&&k===2)ac(m,x+1.111,y-.764)
      })
      if(j%3===0)ledge(m,0xb39b83,0,y+1.344,.021,w,.127,.109)
    }
    ledge(m,0x8a806d,0,1.602,.023,w,4.442,.056)
    if(i===0){
      const b=at(2.542)
      display(m,2.542,b,.117,8.74,2.779,{frame:milk,bays:6,door:3,transom:.449,paneColor:0x566e6a,light:0xfffce1,
        art:stock(m,[0x99b3ab,0xece6cf,0x94b9cd,0x699775,0xcb7762],24,4,.342,0xe2e4db)})
      ledge(m,0x337547,2.542,b+3.153,.126,8.872,.729,.411)
      if(m.near){
        ink(m,'Dr.Max',2.49,b+3.193,.561,3.197,.431,0xfdfbed)
        ink(m,'APOTEKA',5.338,b+3.138,.561,1.742,.18,0xf1fadc,{font:'book'})
        cross(m,.157,b+3.127,.589)
        projecting(m,-1.617,b+3.167,.824,.832,0x266544,()=>cross(m,0,0,.015))
      }
      entry(m,7.992,at(7.992),1.697,3.153,0x504842,.103)
      number(m,9.023,2.478,.128,'62')
      const x=-6.052,d=at(x)
      display(m,x,d,.128,6.297,3.06,{frame:0x382d29,paneColor:0x614e44,bays:5,door:2,transom:.288,
        art:gowns(m,[0x665a53,0x8a7568,0xdabab3,0x804f44,0xd8b99d])})
      ledge(m,0x262421,x,d+3.439,.084,6.476,.688,.418)
      if(m.near)ink(m,'COSTES',x,d+3.442,.529,3.928,.354,0xfff6eb,{font:'book',space:.178})
      number(m,-2.565,2.057,.119,'64')
      streetPlate(m,-8.521,3.784,.137,'КРАЉА ПЕТРА')
    }else{
      entry(m,-.339,at(-.339),2.334,3.299,0x57554b,.133)
      number(m,1.096,2.111,.167,'14')
      for(const x of [-6.971,-3.592,3.071,6.556]){
        display(m,x,at(x)+.167,.136,3.103,2.885,{frame:metal,bays:2,transom:.679,paneColor:0x495256})
      }
      streetPlate(m,7.224,3.624,.151,'ГОСПОДАР ЈЕВРЕМОВА')
    }
  })
  a.back(2,6,3,2.934,8.273)
  a.back(5,4,3,2.934,14.141)
}

export default function ice(m){
  ovca(m)
  sixty(m)
  costes(m)
  slabs(m,site,-53.402,-35.808,7.753,7.602,3.236,3.226)
  slabs(m,site,-35.808,-5.442,7.602,8.284,3.226,3.217)
}
