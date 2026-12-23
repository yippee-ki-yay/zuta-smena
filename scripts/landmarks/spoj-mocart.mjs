import {plot,sites} from './spoj-plots.mjs'
import {pavement,pane,range,sides,number,streetPlate,ac,milk,ledge,ink,balcony,stock} from './dusan-kit.mjs'
import {entry,display,stripe} from './petar-shop.mjs'
import {shutter,shop} from './drapsin-details.mjs'
import {recess} from './spoj-details.mjs'

const site=sites.mocart,aluminium=0x92928e,frame=0x4f4c47,blue=0x26345a,amber=0xf0bf41
function corner(m,w,at,short){
  const n=short?4:8,dx=w/n
  ledge(m,0x646976,0,1.276,.017,w,5.855,.047)
  ledge(m,0x96968f,0,4.308,.05,w,.234,.353)
  ledge(m,0x737778,0,29.087,.013,w,.347,.378)
  const left=short?-w/2+3.734:-w/2+.169,right=short?w/2-.111:.363
  const width=right-left,x=(left+right)/2,b=at(x)
  display(m,x,b,.064,width,3.261-b,{bays:8,door:short?6:3,frame:aluminium,paneColor:0x424a4f,transom:.674})
  ledge(m,blue,x,3.652,.059,width+.257,.925,.492)
  ledge(m,blue,x,b+.221,.167,width,.692,.316)
  if(m.near){
    const u=x-.166
    ink(m,'MOZZART',u,3.667,.572,5.33,.526,amber,{slant:.054})
    for(const s of sides){
      m.arch(amber,x+3.14*s,3.657,.567,.288,.277,.066,.018,13,0,0,2*Math.PI)
      m.wall(amber,x+width*.379*s,3.668,.563,width*.141,.08)
    }
    for(const q of [-.363,-.184,.184,.363]){
      const k=x+q*width
      m.wall(0x253a57,k,b+1.673,.548,.972,1.577)
      m.arch(amber,k,b+1.724,.559,.266,.269,.049,0,12,0,0,2*Math.PI)
      m.wall(milk,k,b+1.262,.56,.699,.089)
    }
  }
  if(short){
    entry(m,-w/2+1.858,at(-w/2+1.858),2.191,3.211)
    number(m,-w/2+3.227,2.41,.207,'23A')
    streetPlate(m,w/2-.928,4.644,.461,'КАПЕТАН МИШИНА')
  }else{
    entry(m,1.901,at(1.901),2.362,3.298)
    number(m,3.368,2.437,.205,'54')
    display(m,8.661,at(8.661),.064,9.739,3.382,{frame:aluminium,bays:7,door:2})
    ledge(m,blue,8.661,3.652,.062,9.872,.947,.407)
    streetPlate(m,-w/2+.876,4.622,.409,'ЦАРА ДУШАНА')
  }
  for(let j=0;j<7;j++){
    const floor=4.61+j*3.443
    ledge(m,0x90897f,0,floor+.068,.024,w,.199,.136)
    for(let i=0;i<n;i++){
      const u=(i+.5)*dx-w/2
      if(i===1||i===n-2){
        recess(m,u,floor+.198,dx-.051,3.268,0x726f69,{d:.517,frame:aluminium,bars:j===2,blind:(j+i)%3?.083:.689})
      }else{
        const y=floor+1.726
        pane(m,u,y,dx*.843,1.789,{count:3,frame:(i+j)%4?milk:frame,blind:[.077,.154,.529,.803,.264][(i*3+j)%5]})
        if((i+2*j)%6===1)ac(m,u+.718,y-1.215)
      }
    }
  }
}

export default function mocart(m){
  const a=plot(m,site,'fifty',1,25.67,0xc0baaa)
  a.face(1,(w,at)=>{
    for(let j=0;j<6;j++){
      const b=4.379+3.447*j
      pane(m,2.35,b+1.519,3.117,1.634,{count:4,blind:j%3===0?.765:.155})
      recess(m,-1.929,b,4.746,3.43,0x8d8e87,{blind:j===1?.6:0,d:.527})
      if(j%2===0)ac(m,.993,b+.477,.152)
    }
    ledge(m,0x8d857b,0,25.467,.018,w,.375,.291)
    ledge(m,0x6f6861,0,4.108,.018,w,.336,.364)
    const x=-1.841,b=at(x)
    shop(m,x,b,5.133,'KARUSEL',0x35473d,stock(m,[0x684124,0x68816d,0x523f2f],16,3,.43,0x744937,'bar'),
      {text:0xffd18d,sign:.77,font:'serif',letters:.39})
    stripe(m,x,b+2.81,.26,5.156,1.134,0x305042,0x345a4c)
    entry(m,2.981,at(2.981),2.124,3.172)
    number(m,1.478,2.571,.129,'50')
  })
  a.back(3,6,3,3.447,5.889)
  const b=plot(m,site,'fiftytwo',1,18.634,0x928c80)
  b.face(1,(w,at)=>{
    for(let j=0;j<5;j++){
      const y=5.312+2.933*j
      for(const s of sides)pane(m,3.516*s,y,2.613,1.643,{count:3,frame:milk,blind:(j+2+s)%3?.225:.66})
      pane(m,0,y,2.576,2.397,{count:3})
      balcony(m,0,y-1.269,3.877,{sill:aluminium,rail:0x66605a,d:1.038,panel:j%2===1?0x8f7366:0,glass:j===1||j===3})
      if(j===0||j===2)ac(m,2.229,y-1.041)
    }
    ledge(m,frame,0,18.531,.029,w,.301,.352)
    ledge(m,0x686861,0,3.779,.051,w,.213,.364)
    entry(m,.848,at(.848),2.169,3.343)
    number(m,2.223,2.514,.104,'52')
    shutter(m,3.852,at(3.852),2.354,3.047)
    display(m,-2.791,at(-2.791),.081,4.468,3.273,{bays:3,door:0,frame})
  })
  b.back(3,5,3,2.933,5.302)
  const c=plot(m,site,'mocart',1,29.198,0x898a87,0x757473,9)
  c.face(1,(w,at)=>corner(m,w,at,false))
  c.face(2,(w,at)=>corner(m,w,at,true))
  c.back(0,3,3,3.443,20.112)
  c.back(3,7,6,3.443,6.314)
  c.back(5,7,4,3.443,6.314)
  pavement(m,site,-199.175,-151.218,13.786,13.624,6.819,6.991)
}
