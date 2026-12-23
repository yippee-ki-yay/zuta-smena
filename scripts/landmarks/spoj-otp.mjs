import {sites,plot} from './spoj-plots.mjs'
import {ledge,pane,milk,number,streetPlate,ac,pavement,cornice,ink,projecting,range,sides,hip,balcony} from './dusan-kit.mjs'
import {entry,display} from './petar-shop.mjs'
import {shutter} from './drapsin-details.mjs'
import {terminal} from './spoj-details.mjs'

const site=sites.otp
const cream=0xddd1b7,brown=0x89725d,orange=0xbc6940,brass=0xa58b5f,otp=0x347c39
function orangeBay(m,x){
  pane(m,x,2.792,1.293,2.29,{frame:milk,top:true,z:.127})
  ledge(m,cream,x,4.459,.094,2.217,.324,.243)
  ledge(m,0xb89b80,x,4.698,.073,2.343,.115,.349)
  for(const s of sides){
    const X=x+s*.839
    ledge(m,cream,X,2.999,.069,.246,2.733,.161)
    if(m.near)for(const u of [-.065,.052])m.wall(brown,X+u,3.101,.245,.026,2.354)
  }
}

function orangeHouse(m){
  // A low ochre house on the Knićaninova corner. The tall stone cellar,
  // white jambs and blind attic wall read above a standard one-level shell.
  const a=plot(m,site,'kongen',5,5.843,orange,0x765c50)
  for(const i of [0,3,4,5])a.face(i,(w,at)=>{
    ledge(m,brown,0,-.384,.017,w,3.763,.062)
    ledge(m,0xc1a588,0,1.518,.036,w,.124,.162)
    cornice(m,w,5.86,cream,.277)
    for(const s of sides)ledge(m,cream,s*(w*.5-.211),3.461,.043,.325,3.736,.13)
    if(i===0){
      for(const x of [-4.582,-1.088,2.664,6.465])orangeBay(m,x)
      entry(m,-6.823,at(-6.823),1.512,3.054)
      number(m,-7.956,2.456,.124,'2')
      ac(m,7.929,3.193,.165)
      streetPlate(m,7.664,1.987,.205,'КНИЋАНИНОВА')
    }else if(i===3){
      entry(m,-.075,at(-.075),1.811,3.006)
      number(m,1.245,2.634,.266,'37')
    }else if(i===5){
      for(const s of sides)orangeBay(m,s*1.822)
      ac(m,-.389,3.379,.157)
      streetPlate(m,-2.823,2.076,.315,'ЦАРА ДУШАНА')
    }
    if(i===0||i===5)range(i===0?4:2,-w*.363,w*.363,x=>{
      m.wall(0x4e433d,x,.75,.104,.457,.316)
      if(m.near)for(const j of [-1,0,1])m.wall(brass,x+j*.133,.749,.121,.027,.291)
    })
  })
  hip(m,[a.plan[0],a.plan[1],[a.plan[1][0]+6.13,a.plan[1][1]+4.367],a.plan[5]],a.base+5.812,1.419,0,0x78594a)
}

export default function otpBanka(m){
  orangeHouse(m)
  const b=plot(m,site,'otp',3,10.212,0xbcbec0)
  b.face(3,(w,at)=>{
    ledge(m,0x777978,0,1.18,.012,w,4.872,.058)
    ledge(m,0xe2e2d9,0,3.798,.016,w,.18,.321)
    ledge(m,milk,0,10.17,.026,w,.2,.314)
    display(m,-1.976,at(-1.976),.076,4.623,2.894,{bays:4,frame:milk,door:2})
    display(m,2.364,at(2.364),.076,3.596,2.896,{bays:3,frame:milk})
    ledge(m,otp,0,3.216,.047,8.87,.664,.512)
    terminal(m,-3.33,at(-3.33),otp,.485)
    if(m.near){
      for(let i=0;i<4;i++)m.wall(0x9bb48a,2.321,.718+i*.175,.527,3.362,.081)
      ink(m,'otp banka',-.081,3.225,.579,3.868,.446,0xf7fbec)
      m.arch(0xcbde72,-2.223,3.223,.581,.224,.224,.059,.008,18,0,0,2*Math.PI)
      projecting(m,-4.153,3.251,.634,1.178,otp,()=>{
        m.arch(milk,0,.18,.006,.186,.186,.047,.013,14,0,0,2*Math.PI)
        ink(m,'24',0,-.241,.056,.397,.227,0xf2fbd3)
      })
      number(m,-.881,2.385,.501,'37A')
    }
    range(4,-3.529,3.529,(x,i)=>{
      for(let j=0;j<2;j++)pane(m,x,5.43+3.01*j,1.815,1.797,{frame:0x7d8283,blind:(i+j)%3?.181:.532})
    })
  })
  b.back(1,2,4,3,5.38)
  b.back(0,1,6,3,8.449)
  const c=plot(m,site,'historic',3,11.526,0xb6afa0)
  c.face(3,(w,at)=>{
    cornice(m,w,11.508)
    ledge(m,0x958878,0,3.744,.019,w,.261,.216)
    for(const x of [-3.463,0,3.463]){
      for(const y of [5.589,9.061]){
        pane(m,x,y,1.601,2.369,{top:true,frame:0xe7e3da})
        ledge(m,cream,x,y+1.361,.043,2.023,.17,.207)
      }
    }
    entry(m,-.934,at(-.934),1.542,3.073)
    number(m,.169,2.25,.148,'39')
    shutter(m,-3.447,at(-3.447),2.628,3.152)
    display(m,2.619,at(2.619),.083,4.399,3.125,{door:1,bays:3,frame:brown})
    ac(m,1.538,5.578)
  })
  hip(m,c.plan,c.base+11.524,1.839,3)
  c.back(1,2,3,3.434,5.62)
  const d=plot(m,site,'annex',5,11.439,0xc4b6a0)
  d.face(5,(w,at)=>{
    cornice(m,w,11.429,0xd5c9b4)
    ledge(m,brown,0,3.631,.017,w,.3,.291)
    for(const y of [5.645,9.046]){
      for(const s of sides)pane(m,3.135*s,y,1.743,2.171,{top:true,frame:brown})
      pane(m,0,y,1.926,2.471,{frame:brown,count:3})
      balcony(m,0,y-1.236,2.638,{rail:0x524941,d:.847,sill:cream})
    }
    entry(m,-1.478,at(-1.478),2.435,3.174)
    number(m,.125,2.677,.109,'39A')
    display(m,2.738,at(2.738),.052,4.212,3.037,{door:2})
    shutter(m,-3.931,at(-3.931),1.856)
  })
  d.back(1,2,3,3.428,5.637)
  pavement(m,site,-211.236,-204.179,-15.62,-15.832,-14.753,-11.929)
  pavement(m,site,-204.176,-198.376,-15.799,-15.708,-11.929,-11.079)
  pavement(m,site,-198.374,-167.989,-15.708,-15.308,-11.076,-10.677)
}
