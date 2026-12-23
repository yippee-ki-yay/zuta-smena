import {sites,plot} from './drapsin-plots.mjs'
import {slabs,entry,display,stripe} from './petar-shop.mjs'
import {shop,boxes,bakes} from './drapsin-details.mjs'
import {ink,range,sides,number,streetPlate,cornice,pane,ledge,balcony,ac,hip,milk,pi} from './dusan-kit.mjs'
const site=sites.premium

function tower(m){
  const a=plot(m,site,'premium',0,30.417,0xbab8ad,0x756a61)
  const navy=0x283b63,red=0xa43237,grey=0x827e75
  for(let i=0;i<=5;i++)a.face(i,(w,at)=>{
    const n=i===0||i===5?6:1
    ledge(m,grey,0,1.571,.007,w,4.499,.046)
    ledge(m,0x756d65,0,3.627,.009,w,.233,.376)
    cornice(m,w,30.417,0xafa99c,.292)
    for(let j=0;j<9;j++){
      const y=5.031+j*2.936
      ledge(m,0xbcb7a8,0,y-1.277,.033,w,.26,.172)
      range(n,1.55-w/2,w/2-1.55,(x,k)=>{
        const width=n===1?w-.322:2.274
        pane(m,x,y,width,1.651,{frame:0x77766c,z:.043,count:n===1?2:3,sill:false,blind:[.166,.023,.714,.271,0][(k+j*2+i)%5],
          blindColor:0xb4a892,glass:0x465257})
        if(n!==1&&(k===1||k===4))balcony(m,x,y-1.209,2.564,{d:.861,panel:0x9a9992,glass:(k+j)%4===1,rail:0x444846})
        if(n!==1&&j%3===2&&k===3)ac(m,x+.985,y-.972)
      })
    }
    if(i===0){
      const x=4.837,b=at(x)
      shop(m,x,b,7.036,'PREMIUM PET',navy,boxes(m,7.036),{frame:milk,bays:5,door:3,letters:.301,sign:.647,font:'bold'})
      if(m.near)ledge(m,red,x,b+2.812,.504,7.092,.056,.045)
      entry(m,-1.517,at(-1.517),2.364,3.084,0x59504c,.105)
      number(m,-.037,2.136,.123,'76')
      shop(m,-5.684,at(-5.684),5.138,'HomeArt',0x695041,(x,b,z,w)=>{
        for(const s of sides){
          const u=x+s*w*.347
          m.wall(0x7f6653,u,b+.554,z+.041,1.316,.827)
          m.wall(0xd1b496,u,b+.628,z+.061,1.051,.449)
          m.wall(0xdab784,u,b+.528,z+.081,1.295,.133)
          m.wall(0xa39575,u,b+1.502,z+.044,.042,1.081)
          m.lit(()=>m.archFill(0xe6bb7c,u,b+1.866,z+.057,.312,.306,10))
        }
      },{bays:3,door:1,font:'serif'})
    }else if(i===5){
      range(6,-7.457,7.457,x=>pane(m,x,1.994,2.083,2.036,{z:.122,top:true,frame:0x5c5b56}))
    }else{
      const b=at(0)
      display(m,0,b,.083,w-.167,2.727,{bays:2,door:i===2?0:-1,frame:milk,transom:.341,art:boxes(m,w-.198)})
      ledge(m,navy,0,b+3.045,.053,w,.633,.431)
      if(m.near){
        ledge(m,red,0,b+2.801,.488,w,.058,.049)
        if(i===2)ink(m,'PREMIUM PET',0,b+3.084,.53,w-.234,.208,0xfff1de,{font:'bold'})
        else{
          m.lit(()=>m.archFill(0xf1ecde,0,b+2.968,.525,.147,.11,8,.048))
          for(let j=-1;j<=1;j++)m.lit(()=>m.archFill(0xf1ecde,j*.129,b+3.141-Math.abs(j)*.051,.531,.055,.071,6,.025))
        }
      }
    }
  })
  a.back(6,2,3,2.936,25.583)
}

function fluo(m){
  const a=plot(m,site,'fluo',0,10.787,0xe4d6b7,0x976248)
  hip(m,a.plan,a.base+10.787,1.761,1)
  for(const i of [0,3])a.face(i,(w,at)=>{
    cornice(m,w,10.787,0xdcceaf)
    ledge(m,0xcfb995,0,3.815,.021,w,.225,.232)
    const n=i===0?3:7
    range(n,-w/2+1.731,w/2-1.731,(x,j)=>{
      for(let k=0;k<2;k++){
        const y=5.509+3.253*k
        pane(m,x,y,1.748,1.973,{top:true,frame:0x6a5640,blind:j%3===1?.256:.061,blindColor:0xae9072})
        ledge(m,0xcfbf9e,x,y+1.172,.069,1.96,.221,.147)
        if(i===0&&j===1&&k===1)balcony(m,x,7.629,2.616,{rail:0x44372c,d:1.041})
      }
      if(i===3&&j!==3&&j>1)pane(m,x,at(x)+1.857,1.863,2.21,{top:true,frame:0x5b5247})
    })
    if(i===3){
      entry(m,-1.615,at(-1.615),2.18,3.135)
      number(m,-.253,2.067,.117,'31')
      display(m,-8.243,at(-8.243),.06,6.426,2.829,{bays:4,door:2,frame:0x64766c,transom:.427,art:bakes(m,6.426)})
      stripe(m,-8.243,3.176,.117,6.459,1.419,0x617363,0xe1d5b7)
      streetPlate(m,-10.881,3.457,.163,'СТРАХИЊИЋА БАНА')
      return
    }
    const green=0x435448,cream=0xf6e5cb
    shop(m,-2.785,at(-2.785),4.653,'San Panino',green,bakes(m,4.653),{bays:3,door:0,frame:green,letters:.286,font:'serif'})
    shop(m,2.545,at(2.545),4.972,'FLUO',0x784f6d,(x,b,z,w)=>{
      range(14,x-w/2+.159,x+w/2-.159,(u,j)=>{
        const y=b+.734
        m.wall(0xb3aaa1,u,y,z+.053,.241,.201)
        m.archFill([0xe6c976,0xffbfaf,0xb7bd6e,0xbc714c][j%4],u,y+.112,z+.034,.133,.146,6)
        m.wall(0xfde6be,u,y-.019,z+.065,.163,.069)
      })
      m.lit(()=>m.wall(0xf5d5a3,x,b+.559,z+.059,w-.091,.077))
    },{bays:4,door:1,frame:cream,letters:.343,space:.137})
    if(m.near){
      ledge(m,green,-1.643,2.541,.023,.056,.106,1.166)
      m.ball(cream,-1.643,2.242,1.064,.041,.297,.296,12,6)
      for(const s of sides)m.at(-1.643+s*.064,2.242,1.064,-s*pi/2,()=>ink(m,'SanPanino',0,0,.016,.471,.068,green,{font:'serif',lit:false}))
    }
    streetPlate(m,4.529,3.717,.282,'КРАЉА ПЕТРА')
  })
  a.back(1,2,6,3.253,5.509)
  a.back(2,3,3,3.253,2.062)
}

export default function pet(m){
  tower(m)
  fluo(m)
  slabs(m,site,150.828,168.174,10.433,10.02,3.197,3.181)
  slabs(m,site,192.815,203.673,10.319,10.703,3.148,3.19)
}
