import {sites,plot} from './petar-plots.mjs'
import {range,sides,pi,number,streetPlate,ledge,pane,ac,cornice,stock,balcony,ink} from './dusan-kit.mjs'
import {slabs,entry,scents,display} from './petar-shop.mjs'

const site=sites.sava
const ivory=0xd8c8a9,trim=0xeddebe,lime=0xe7d8b7,grey=0xb3b3ac,shadow=0x9a8d74,iron=0x282d31,blind=0x77513d
const cherry=0x792f28,black=0x262627,glass=[0xae7936,0x837451,0xba954d,0xd4cfa6,0x8c6957,0xb69a73]

// Cast floral tympana over the sliding shutters.
function shell(m,x,y,z,w){
  const r=w/2
  m.archFill(0xc1b294,x,y,z,r,r*.81,m.near?12:6)
  if(!m.near)return
  m.arch(trim,x,y,z+.096,r,r*.81,.092,.096,14)
  m.arch(0xd7c5a3,x,y,z+.114,r-.142,r*.81-.117,.059,0,12)
  ledge(m,lime,x,y-.066,z,w+.194,.127,.142)
  m.archFill(trim,x,y+.03,z+.057,.162,.158,7)
  for(let j=1;j<8;j++){
    const s=Math.sin(j*pi/8),c=Math.cos(j*pi/8),a=r*.624
    const u=x+a*c,v=y+.773*a*s
    m.tri(lime,[x,y+.04,z+.073],[u+.086*s,v-.07*c,z+.079],[u-.086*s,v+.07*c,z+.073])
    m.archFill(lime,u,v,z+.081,.072,.063,5,.039)
  }
}

function tower(m){
  const n=m.near?36:13
  m.drum(0xb2b2ad,0,1.435,0,3.151,3.427,n)
  m.drum(ivory,0,7.702,0,3.204,9.221,n)
  for(const [r,y,h,c] of [[3.277,3.23,.248,trim],[3.266,11.217,.173,trim],[3.376,12.342,.294,shadow],
    [2.995,13.856,2.867,ivory],[3.224,15.319,.215,trim],[3.33,15.467,.141,0x54534e]]){
    m.drum(c,0,y,0,r,h,n)
  }
  m.drum(0x5c5951,0,15.792,0,3.238,.578,n,.238)
  // Three visible facets, set tangent to the mapped curved corner.
  for(let i=-1;i<=1;i++){
    const a=.745+i*.577
    m.at(0,0,0,a,()=>{
      m.wall(0x413f39,0,1.862,3.196,.955,.784)
      pane(m,0,5.331,1.282,2.318,{frame:trim,z:3.19,top:true,blind:.32,blindColor:blind})
      pane(m,0,8.894,1.242,2.727,{frame:trim,z:3.19,top:true,blind:[.14,.41,.745][i+1],blindColor:blind})
      shell(m,0,10.392,3.22,1.469)
      pane(m,0,13.576,1.278,1.552,{frame:trim,z:3.006,top:true,blind:.14,blindColor:blind})
      shell(m,0,14.411,3.042,1.376)
      if(!m.near)return
      for(const s of sides){
        ledge(m,lime,s*.782,7.019,3.096,.171,7.252,.263)
        ledge(m,trim,s*.782,3.687,3.081,.337,.413,.337)
        ledge(m,trim,s*.782,10.524,3.101,.331,.233,.307)
      }
    })
  }
  for(const [r,y,c] of [[4.04,7.092,iron],[3.948,12.448,trim]]){
    // Fan balconies only around the outer quadrant.
    const k=m.near?17:8
    const p=(u,h,d)=>[-Math.sin(u)*d,h,Math.cos(u)*d]
    for(let j=0;j<k;j++){
      const l=-.17+j*1.83/k,t=l+1.83/k
      m.face(c,p(l,y,r),p(t,y,r),p(t,y-.187,r),p(l,y-.187,r))
      m.face(0x867961,p(l,y,2.897),p(t,y,2.897),p(t,y,r),p(l,y,r))
      m.face(shadow,p(t,y-.187,2.897),p(l,y-.187,2.897),p(l,y-.187,r),p(t,y-.187,r))
      if(m.near){
        for(const h of [.184,.763,.892])m.rod(c,p(l,y+h,r-.019),p(t,y+h,r-.019),h>.8?.041:.022,4)
        for(const d of [l,(l+t)/2])m.rod(c,p(d,y,r-.021),p(d,y+.895,r-.021),.024,4)
        if(j%4===0)m.rod(c,p(l,y,r-.029),p(l,y+.907,r-.029),.076,5)
      }
    }
  }
}

// Pale recently cleaned render above the shop units. The shallow rustication
// stops at the first sash. Lead parapet, embossed fan and projecting oriel.
function elevation(m,w,xs,main){
  ledge(m,grey,0,.977,.012,w,4.318,.037)
  ledge(m,0xb5aa92,0,3.143,.017,w,.164,.227)
  ledge(m,lime,0,3.291,.034,w,.155,.283)
  ledge(m,trim,0,11.193,.027,w,.119,.142)
  ledge(m,trim,0,12.218,.038,w,.212,.289)
  if(m.near){
    for(let k=0;k<5;k++)ledge(m,k<3?ivory:lime,0,3.465+k*.231,.046,w,.191,.104)
    for(let k=0;k<5;k++)m.wall(0x968f82,0,.539+k*.511,.063,w,.022)
    range(Math.ceil(w/.89),-(w/2-.44),w/2-.44,x=>m.wall(0xc4b599,x,11.672,.058,.714,.561))
  }
  for(const [i,x] of xs.entries()){
    const shutter=[.77,.257,.078,.956,.456,.179,.313,.58]
    pane(m,x,5.53,1.497,2.22,{frame:0xf0e1c5,z:.181,top:true,blind:shutter[i],blindColor:blind})
    if(!main||Math.abs(x)>4.39)shell(m,x,6.794,.201,1.655)
    if(main&&Math.abs(x)<1)continue
    pane(m,x,9.074,1.572,2.49,{frame:trim,z:.091,top:true,blind:shutter[7-i],blindColor:blind})
    shell(m,x,10.482,.132,1.699)
    if(!m.near)continue
    for(const s of sides){
      for(const [offset,depth] of [[1.138,.133],[1.337,.087]])ledge(m,lime,x+offset*s,7.471,.007,.098,6.107,depth)
    }
  }
}

function pediment(m){
  ledge(m,ivory,0,12.457,0,8.578,.806,.229)
  for(const [x,r,h] of [[-2.647,1.664,.813],[2.647,1.664,.813],[0,1.517,1.294]]){
    m.archFill(ivory,x,12.767,.237,r,h,13,.212)
    m.arch(0x746b5c,x,12.767,.326,r,h,.12,.311,13)
    if(m.near)m.arch(lime,x,12.767,.369,r-.233,h-.197,.101,.151,13)
  }
  m.drum(lime,0,10.111,.099,1.191,5.965,m.near?20:10)
  m.drum(trim,0,13.125,.099,1.366,.205,m.near?20:10)
  m.drum(shadow,0,6.934,.099,.348,.528,m.near?18:8,1.162)
  pane(m,0,9.109,1.346,2.753,{z:1.276,top:true,blind:.862,blindColor:blind})
  shell(m,0,10.642,1.314,1.439)
  for(const s of sides)balcony(m,s*3.061,7.366,3.663,{rail:iron,sill:0xc6b99d,d:1.162})
  if(!m.near)return
  for(const s of sides){
    for(const x of [1.791,4.303])ledge(m,trim,s*x,6.952,.139,.233,.632,.667)
    for(let k=0;k<5;k++)m.wall(shadow,s*(1.793+.413*k),12.21,.249,.122,1.208)
  }
}

function perfumes(m,at){
  // Door fractions .518 and .733, in street-front coordinates.
  const x=-.586,b=at(x)
  display(m,x,b+.035,.081,2.164,2.201,{bays:2,door:1,transom:.043,frame:0x522722,paneColor:0x4d4033,light:0,
    art:(u,y,z,w,h)=>scents(m,glass,6,3,0x593527)(u-.517,y+.112,z,w*.514,1.377)})
  ledge(m,0x5b2824,x,b+2.541,.076,2.261,.594,.397)
  if(m.near){
    m.wall(cherry,x,b+2.553,.49,2.179,.527)
    ink(m,'Сава',x,b+2.618,.523,1.281,.292,0xffcd77,{font:'serif',slant:.174})
    ink(m,'РАДЊА ЗА ПРОИЗВОДЊУ КОЗМЕТИЧКИХ И МИРИСНИХ СРЕДСТАВА',x,b+2.345,.522,2.072,.063,0xe7ae63,{font:'narrow',lit:false})
    const z=.492,u=x-.539
    m.wall(0x883325,u,b+1.181,z,.366,.177)
    ink(m,'OTVORENO',u,b+1.214,z+.012,.298,.034,0xffe5c2,{font:'narrow'})
    ink(m,'OPEN',u,b+1.142,z+.012,.23,.041,0xfff6da)
    for(let i=0;i<3;i++){
      const k=u+(i-1)*.251
      m.wall(0xe1d9bd,k,b+1.438,.383,.2,.242)
      m.wall(0x5c5448,k,b+1.455,.394,.153,.176)
    }
    for(const s of sides){
      // Open leaf of the hinged security grille. The left one is shorter
      // to clear the raised cabinet at the bottom of the display.
      const u=x+s*1.653,rows=s===1?5:4,t=b+2.224,h=.418*rows
      for(const k of sides)ledge(m,0x573332,u+k*.495,t-h/2,.072,.036,h+.043,.049)
      m.wall(0x542723,x+s*.538,b+.338,.474,.981,.473)
      m.wall(0x633731,x+s*.538,b+.338,.489,.808,.316)
      for(let i=0;i<=rows;i++){
        const y=t-i*.418
        m.wall(0x4d2b29,u,y,.116,.993,.028)
        if(i===rows)break
        for(let j=-1;j<=1;j++){
          const a=u+j*.331
          m.wall(0x502f2a,a,y-.209,.114,.016,.419)
          for(const k of sides){
            m.arch(0x573830,a+.078*k,y-.121,.127,.059,.091,.013,0,6,0,0,pi*1.57)
            m.arch(0x573830,a+.078*k,y-.299,.127,.059,.091,.013,0,6,0,pi,pi*2.57)
          }
        }
      }
    }
  }
  const p=-7.686,g=at(p)
  display(m,p,g+.023,.081,5.226,2.211,{frame:0x222121,paneColor:0x4c4640,bays:4,door:2,transom:.183,art:scents(m,[0x3c372d,0xce9b50,0x6c5745,0xaf8e5c],18,3,0x4d4439)})
  ledge(m,black,p,g+2.472,.076,5.264,.435,.333)
  if(m.near)ink(m,'PIERRE GUILLAUME',p,g+2.472,.441,4.253,.227,0xfff3df,{font:'book',space:.097})
  entry(m,4.411,at(4.411),2.035,2.905,0x44362b,.079)
  number(m,5.821,at(4.411)+2.254,.089,'75')
  for(const [x,w] of [[-13.158,2.617],[-3.576,1.321],[2.552,1.045],[8.208,2.717],[12.836,3.551]]){
    const low=at(x)
    display(m,x,low+.063,.073,w,Math.min(2.493,2.731-low),{frame:0x3c3a35,bays:w<1.6?1:2,door:x===12.836?0:-1,transom:.218,paneColor:0x4c5356,art:scents(m,glass,Math.round(w*3),2)})
  }
}

function duric(m){
  const a=plot(m,site,'sava',3,12.288,ivory,0x75564a)
  a.face(3,(w,at)=>{
    elevation(m,w,[-12.851,-8.697,-4.263,0,4.263,8.697,12.851],true)
    pediment(m)
    m.at(-16.287,0,-2.865,0,()=>tower(m))
    perfumes(m,at)
    streetPlate(m,-14.51,3.811,.209,'КРАЉА ПЕТРА')
  })
  a.face(6,(w,at)=>{
    elevation(m,w,[-4.113,-.349,3.288],false)
    entry(m,w*.091,at(w*.091),1.741,2.238,0x423d32,.119)
    number(m,2.257,2.581,.158,'13')
    for(const x of [-3.206,4.387])m.wall(0x484946,x,2.013,.078,1.723,.833)
    streetPlate(m,4.627,3.874,.218,'ГОСПОДАР ЈЕВРЕМОВА')
  })
  a.back(0,2,4,3.616,5.534)
  a.back(1,2,7,3.616,5.534)
  a.back(2,1,4,3.616,9.073)
}

function hardware(m){
  const a=plot(m,site,'paint',2,7.928,0xc9b79f,0x904d3d)
  a.face(2,(w,at)=>{
    cornice(m,w,7.928,0xd7cebd)
    for(const [i,x] of [-4.806,-1.429,1.264,4.686].entries()){
      pane(m,x,5.769,1.68,1.992,{top:true,blind:[.465,.841,.075,0][i]})
    }
    ac(m,2.779,4.944)
    ledge(m,0xae967a,0,3.822,.051,w,.297,.142)
    entry(m,.696,at(.696),1.632,3.217,0x46494b)
    number(m,-.212,2.181,.113,'77')
    for(const [i,x] of [-3.251,3.927].entries()){
      const b=at(x),w=i===0?5.577:4.113
      display(m,x,b,.057,w,2.799,{bays:4,door:i===0?1:3,transom:.448,frame:0xc9c7b7,art:stock(m,[0xac5338,0xc69939,0x397788,0x7a9152,0xc8c8be],12,3,.486,0x767a69)})
      ledge(m,i===0?0x29577b:0xae3f2c,x,b+3.137,.025,w+.165,.655,.453)
      if(m.near){
        ink(m,i===0?'FARBARA':'VODOMATERIJAL',x,b+3.236,.514,w-.27,.292,0xfff8d6,{font:'narrow'})
        ink(m,i===0?'ELEKTRODIZALICA':'BOJE I LAKOVI',x,b+2.966,.514,w-.523,.128,0xf3e6bc,{font:'book'})
      }
    }
  })
  a.back(0,2,4,3.639,1.838)
}

export default function sava(m){
  duric(m)
  hardware(m)
  slabs(m,site,17.611,50.395,-8.501,-7.73,-3.247,-3.235)
  slabs(m,site,50.395,63.209,-7.73,-7.514,-3.235,-3.239)
}
