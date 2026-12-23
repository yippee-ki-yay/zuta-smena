import {sites,plot} from './drapsin-plots.mjs'
import {slabs,entry,display} from './petar-shop.mjs'
import {shutter} from './drapsin-details.mjs'
import {ink,pane,range,ledge,stock,number,streetPlate,cornice,ac,sides,metal,milk,projecting} from './dusan-kit.mjs'

const site=sites.apoteka
const stucco=0xb2a594,stained=0x928573,trim=0xc0b7a6,green=0x2c6248

function emblem(m,x,y,z){
  if(!m.near)return
  m.lit(()=>{
    m.wall(0xa8dd81,x,y,z,.731,.236)
    m.wall(0xa8dd81,x,y,z+.008,.229,.746)
  })
  m.archFill(0xeae8cd,x,y-.044,z+.021,.119,.082,8)
  m.wall(0x236140,x,y-.05,z+.032,.114,.033)
}
function pharmacy(m,x,b,w,door){
  const art=stock(m,[0x97b5a8,0x78a6b5,0xd8ded3,0x6b9270,0xbc745a],Math.ceil(w*2.798),4,.342,0xd2d4cb)
  display(m,x,b,.137,w,2.871,{frame:0xd3d3be,paneColor:0x48585a,bays:Math.round(w/1.422),door,art,transom:.542,light:0xe0f2d8})
  ledge(m,green,x,b+3.269,.115,w+.072,.756,.392)
}
function corner(m){
  const a=plot(m,site,'apoteka',5,24.119,stucco,0x655f59)
  for(const i of [5,4,3])a.face(i,(w,at)=>{
    const corner=i===4,n=corner?1:i===5?8:7
    ledge(m,0x978874,0,1.476,.013,w,4.657,.142)
    ledge(m,0x71665b,0,4.143,.036,w,.304,.588)
    ledge(m,trim,0,4.339,.117,w,.199,.397)
    ledge(m,stained,0,20.312,.024,w,.161,.239)
    cornice(m,w,24.119,trim,.418)
    for(let j=0;j<6;j++){
      const y=5.968+3.209*j
      range(n,-w/2+1.858,w/2-1.858,(x,k)=>{
        const width=corner?2.627:(k%3===1?2.241:1.689)
        const wall=[0xb4a895,0xb7a590,0xbcae9b,0xa79b8b][(k+j*2)%4]
        if(m.near){
          m.wall(wall,x,y,.018,width+.603,2.672)
          m.wall(stained,x,y-1.091,.026,width+.091,.195)
        }
        pane(m,x,y,width,1.819,{frame:0xc6c1b7,z:.056,top:j===1,count:width>2?3:2,
          blind:[.084,.467,0,.828,.076,0][(j*3+k)%6],blindColor:0x998b77})
        if(!corner&&(j*7+k)%5===1)ac(m,x-1.203,y-.858,.116,0xc7c5c0)
        if(i===5&&k===4||i===3&&k===2)ledge(m,0x9c907d,x+1.624,y,.046,.159,3.207,.126)
      })
    }
    if(corner){
      const b=at(0)
      pharmacy(m,0,b,w-.23,1)
      if(m.near){
        ink(m,'АПОТЕКА',0,b+3.311,.531,3.245,.341,0xf0f6dc,{space:.057})
        projecting(m,-1.817,3.157,.897,.84,green,()=>emblem(m,0,0,.022))
      }
    }else if(i===5){
      const b=at(9.217)
      pharmacy(m,9.217,b,10.181,5)
      if(m.near){
        ink(m,'АПОТЕКА БЕОГРАД',9.452,b+3.354,.531,6.62,.313,0xf4f3d0,{space:.093})
        ink(m,'МЛАДЕН СТОЈАНОВИЋ',9.441,b+3.054,.531,4.377,.141,0xe8efd1,{font:'book'})
        emblem(m,5.132,b+3.243,.532)
      }
      entry(m,-6.171,at(-6.171),2.318,3.167,0x5a4b3c,.19)
      number(m,-7.599,at(-6.171)+2.157,.181,'85')
      shutter(m,-10.981,at(-10.981),5.726,2.999)
      for(const x of [-2.609,1.814]){
        display(m,x,at(x)+.161,.176,3.863,2.868,{bays:3,frame:0x615a53,paneColor:0x4d5451,door:x>0?2:-1})
      }
      streetPlate(m,13.017,3.556,.218,'КРАЉА ПЕТРА')
    }else{
      pharmacy(m,-8.775,at(-8.775),6.864,-1)
      if(m.near)ink(m,'АПОТЕКА',-8.775,at(-8.775)+3.25,.539,3.015,.324,0xf4f2cc)
      entry(m,.136,at(.136),2.238,3.106,0x515454,.169)
      number(m,1.698,at(1.698)+2.296,.166,'30')
      for(const x of [-3.445,3.486,6.984,10.397])pane(m,x,1.756,2.134,1.989,{frame:metal,z:.199,top:true})
      streetPlate(m,-11.06,3.541,.183,'СТРАХИЊИЋА БАНА')
    }
  })
  a.back(2,6,4,3.209,5.968)
  a.back(0,5,5,3.209,9.177)
  a.back(1,4,3,3.209,12.386)
}
export default function mladen(m){
  corner(m)
  const a=plot(m,site,'annex',3,6.773,0xcbbda7,0x88543e)
  a.face(3,(w,at)=>{
    cornice(m,w,6.773,trim)
    entry(m,.157*w,at(.157*w),1.437,2.384)
    number(m,-.013,1.905,.079,'85a')
    for(const s of sides)pane(m,s*1.622,4.868,1.432,1.687,{frame:milk})
  })
  a.back(0,2,3,3.041,1.762)
  slabs(m,site,137.223,166.53,-8.13,-9.374,-3.246,-3.209)
}
