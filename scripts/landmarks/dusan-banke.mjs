import {sites} from './dusan-plots.mjs'
import {house,ink,milk,metal,range,sides,ledge,cornice,pane,ac,balcony,
  streetPlate,number,display,projecting,pavement} from './dusan-kit.mjs'
const site=sites.banke
const yellow=0xebbd32, blue=0x245893, wall=0xbeb4a5
const bronze=0x766e62, slate=0x525356

function halkSymbol(m){
  if(!m.near)return
  for(let i=-5;i<=5;i++){
    const x=.074*i,h=.107+Math.abs(i)*.043
    for(const s of sides)m.lit(()=>m.wall(0xf1f5f2,x,s*(h/2+.026),.035,.025,h))
  }
}
function raiffSymbol(m){
  for(const s of sides){
    m.face(0x252526,[-.291*s-.047,-.243,.019],[-.291*s+.047,-.243,.019],[.181*s+.047,.195,.019],[.181*s-.047,.195,.019])
    m.wall(0x28282a,s*.181,.196,.032,.191,.103)
  }
}

function atm(m,x,y,color){
  if(!m.near)return
  m.box(0xd1d1c9,x,y+1.152,.439,1.156,2.212,.362,'bd')
  ledge(m,color,x,y+1.235,.616,.875,.779,.132)
  m.wall(0x19212b,x,y+1.261,.767,.681,.433)
  m.lit(()=>m.wall(0x6099b1,x,y+1.273,.785,.579,.356))
  m.lit(()=>m.wall(0xe8e4ce,x,y+1.313,.801,.33,.069))
  m.wall(0x343735,x,y+.763,.657,.604,.076)
  ledge(m,0x535961,x,y+.997,.709,.583,.054,.227)
}

function bank(m,x,w,raiff=false,door=0){
  const color=raiff?yellow:blue
  const bays=Math.max(2,Math.round(w/1.618))
  display(m,x,.316,.131,w,2.483,{frame:raiff?0x333536:milk,paneColor:raiff?0x706b62:0x778487,
    bays,door,transom:.373,light:0xfff0d9})
  ledge(m,color,x,3.084,.126,w+.119,.611,.268)
  if(raiff){
    m.at(x+w*.38,3.091,.408,0,()=>raiffSymbol(m))
    ink(m,'Raiffeisen BANK',x-.221,3.088,.414,w*.622,.354,0x252628,{lit:false,space:.016})
  }else{
    m.at(x+w*.336,3.098,.423,0,()=>halkSymbol(m))
    ink(m,'HALKBANK',x-.333,3.088,.421,w*.507,.383,0xe6f1ed,{space:.043})
  }
  if(!m.near)return
  for(let i=0;i<bays;i++){
    const u=x+w*((i+.5)/bays-.5),dw=w/bays-.106
    if(i===door){
      ledge(m,0x9f9b92,u,.084,.477,dw+.174,.172,.354)
      ledge(m,0xb5b1aa,u,.258,.44,dw+.115,.177,.153)
      continue
    }
    m.wall(0xb9bab4,u,.94,.539,dw,1.042)
    m.wall(color,u,1.477,.55,dw,.064)
    if(i%3!==1)continue
    m.wall(0xe4dacc,u,1.97,.553,.942,.744)
    m.wall(color,u,2.103,.572,.809,.111)
    m.wall(0xb5b2a9,u,1.814,.573,.719,.193)
  }
}

// Three separate post-war apartment lots sharing the corner datum,
// overlapping iron railings and an accumulated mix of glazed balconies.
function facade(m,w,lot,top){
  const n=lot===1?4:6
  const pitch=w/n
  cornice(m,w,top,0xa49b8b,.289)
  ledge(m,0x918476,0,1.443,.008,w,4.254,.124)
  ledge(m,0x7e756b,0,3.607,.006,w,.184,.353)
  for(let j=0;j<7;j++){
    const y=5.096+j*2.927
    for(let k=0;k<n;k++){
      const x=pitch*(k-n/2+.5)
      const porch=lot===0?k%3===0:lot===1?k<2:k===1||k===4
      const join=porch&&lot===1
      const p=porch?pitch-.068:pitch*.691
      const closed=(j+3*k+2*lot)%4===2
      pane(m,x,y-(porch?.287:0),porch?p-.497:p,porch?2.487:1.741,{count:porch?4:3,
        top:lot===1,blind:(j+2*k)%6===0?.579:0,blindColor:0xaa9682,frame:closed?bronze:milk})
      if(porch)balcony(m,x,y-1.262,join?pitch-.034:p,{rail:slate,panel:(j+k)%3===1?0x8d8174:0,
        sill:0x989385,glass:closed,d:lot===2?.811:.953})
      else if((j+k*2)%5===0)ac(m,x+.633,y-1.233,.065)
    }
    if(m.near)ledge(m,0x918879,0,y+1.397,.013,w,.057,.076)
  }
  if(m.near)for(const s of sides)m.box(0x676662,s*(w/2-.107),12.111,.169,.133,24.216,.119,'b')
}

function first(m){
  const top=24.806
  const a=house(m,site,'raiff',1,top,wall)
  a.face(1,w=>{
    facade(m,w,0,top)
    bank(m,w/2-5.934,11.452,true,5)
    bank(m,-w/2+5.916,11.431,true,2)
    streetPlate(m,w/2-.819,3.972,.132,'ЦАРА ДУШАНА')
    projecting(m,-9.196,3.822,.813,.813,yellow,()=>raiffSymbol(m))
    atm(m,4.827,.063,yellow)
  })
  a.face(0,(w,at)=>{
    cornice(m,w,top,0xb4a99e)
    bank(m,4.387,7.349,true,2)
    const x=w*(.5-.443)
    display(m,x-1.242,at(x-1.242),.124,2.296,3.115,{door:1,bays:2,frame:0x625e54})
    number(m,x-2.663,2.66,.074,'50')
    streetPlate(m,w/2-.814,3.922,.105,'ДОБРАЧИНА')
    for(let i=0;i<7;i++){
      const y=5.096+2.927*i
      range(4,-6.384,6.384,(x,k)=>{
        pane(m,x,y,2.494,1.696,{count:3,blind:(i+3*k)%6===0?.46:0})
        if(k===0||k===3)balcony(m,x,y-.94,3.278,{rail:slate,panel:i%3===2?0xa69985:0,glass:(i+k)%4===1})
      })
    }
    for(const u of [-6.469,-3.44])pane(m,u,2.322,1.933,1.938,{blind:.64})
  })
  a.back(3,7,4,2.927,5.096)
  a.back(5,7,3,2.927,5.096)
}

function second(m){
  const top=24.73
  const b=house(m,site,'halk',1,top,0xb4ab9c)
  b.face(1,w=>{
    facade(m,w,1,top)
    bank(m,4.16,7.096,false,2)
    bank(m,-4.694,5.998,false,0)
    display(m,-.474,.218,.112,1.961,3.05,{bays:2,door:0,frame:slate})
    number(m,.701,2.782,.267,'78')
    atm(m,5.926,.032,blue)
    projecting(m,6.029,3.089,.985,.94,blue,()=>halkSymbol(m))
  })
  b.back(3,7,4,2.927,5.096)
  const c=house(m,site,'bank',1,24.799,0xc4b7a5)
  c.face(1,(w,at)=>{
    facade(m,w,2,24.799)
    bank(m,8.415,3.916,false,1)
    bank(m,0,7.977,false,2)
    for(const [i,f] of [.253,.741].entries()){
      const x=(.5-f)*w
      display(m,x,at(x),.128,1.867,3.046,{door:1,bays:2,frame:slate})
      number(m,x+1.073,2.783,.533,i===0?'80':'82')
    }
    pane(m,-8.453,1.851,3.764,2.682,{count:3,frame:bronze,top:true,z:.183,blind:.368})
  })
  c.back(3,7,6,2.927,5.096)
}

export default function banke(m){
  first(m)
  second(m)
  pavement(m,site,87.122,147.474,17.823,19.474,10.211,10.927,true)
}
