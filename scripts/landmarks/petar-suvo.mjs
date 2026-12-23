import {sites,plots,plot} from './petar-plots.mjs'
import {slabs,entry,display} from './petar-shop.mjs'
import {house,ink,range,sides,ledge,number,cornice,stock,ac,pane,balcony,streetPlate,metal,milk,pi} from './dusan-kit.mjs'
import {edge} from './istok-kit.mjs'
const site=sites.suvo

function tables(m,at){
  const c=0x79453b
  for(const x of [1.617,4.018]){
    const z=1.369,y=at(x,z)
    m.box(0xaa7852,x,y+.748,z,.953,.095,.811)
    m.box(metal,x,y+.328,z,.117,.763,.113)
    if(!m.near)continue
    m.box(0xe5e1d3,x+.192,y+.804,z,.293,.022,.204)
    m.drum(0x515047,x-.236,y+.833,z,.045,.121,6)
    for(const s of sides){
      const u=x+s*.776
      m.box(c,u,y+.478,z,.447,.052,.468)
      for(const j of sides)for(const k of sides)m.box(metal,u+j*.19,y+.207,z+k*.193,.032,.581,.033,'td')
      for(const j of sides){
        const q=u+s*.203
        m.box(c,q,y+.662,z+.185*j,.042,.489,.041,'td')
        m.rod(c,[q,y+.507,z+.181*j],[q,y+.871,z-.181*j],.022,4)
      }
      m.box(c,u+s*.203,y+.888,z,.053,.087,.532)
    }
  }
  for(const x of [1.083,3.315,4.547]){
    const y=at(x,2.063)
    m.box(0x403934,x,y+.208,2.063,.931,.481,.284)
    if(m.near)range(6,x-.396,x+.396,(u,i)=>{
      m.ball(m.shade(0x67704b,.181),u,y+.498,2.063,.133,.087+m.random()*.139,.116,5,3)
      if(i%2)m.ball(0xcc7979,u,y+.596,2.182,.046,.052,.048,5,3)
    })
  }
}

function afifa(m){
  const a=plot(m,site,'afifa',0,24.663,0xc9b7a1,0x6e6359)
  for(const i of [0,3])a.face(i,(w,at)=>{
    const n=i===0?4:7
    cornice(m,w,24.663,0xd6cdbe)
    for(let j=0;j<7;j++){
      const b=3.925+2.938*j
      ledge(m,0xae9882,0,b,.038,w,.179,.152)
      range(n,-w/2+1.692,w/2-1.692,(x,k)=>{
        const balconyBay=k===0||k===n-1
        pane(m,x,b+1.567,1.842,balconyBay?2.221:1.811,{count:2,frame:0xddd6c8,blind:[.05,.341,0,.69,.08][(j*2+k)%5]})
        if(balconyBay)balcony(m,x,b+.236,2.728,{panel:0xc4b39d,rail:0x58534e,glass:j===2&&k===0,d:.983})
        if(j%3===0&&k===2)ac(m,x+.817,b+.379)
      })
    }
    if(i===0){
      const colors=[0xe0be94,0xcd6a47,0xccac73,0x939e65],x=2.651,b=at(x)
      display(m,x,b,.043,5.932,2.798,{frame:milk,bays:4,transom:.465,door:0,paneColor:0x665647,
        art:stock(m,colors,14,2,.411,0x9e7950,'bread')})
      for(const [u,w] of [[-2.016,2.621],[-4.652,2.191]])display(m,u,at(u),.058,w,2.827,{frame:metal,door:u>-3?0:-1,bays:2,transom:.586})
      ledge(m,0x49362d,x,b+3.239,.051,6.008,.637,.415)
      if(m.near){
        ink(m,'AFIFA',x-.636,b+3.317,.489,2.011,.417,0xffe1ac,{font:'serif'})
        ink(m,'HALAL FOOD',x+1.668,b+3.301,.489,2.06,.224,0xedc894,{font:'narrow'})
        for(const u of [1.437,4.316]){
          m.box(0x4a4037,u,b+2.746,1.293,2.879,.082,2.122)
          m.lit(()=>m.box(0xffd9a4,u,b+2.697,1.664,.371,.037,.179))
        }
      }
      tables(m,at)
      streetPlate(m,4.873,4.248,.079,'ГОСПОДАР ЈЕВРЕМОВА')
    }else{
      const x=-.085*w
      entry(m,x,at(x),2.476,3.148,0x515554)
      number(m,x+1.438,2.216,.067,'15')
      for(const u of [-9.363,-5.429,1.627,5.518,9.272])display(m,u,at(u)+.116,.044,3.176,2.943,{frame:0x665a50,bays:2})
    }
  })
  a.back(2,7,4,2.938,5.492)
}

function travel(m,x,b,z,w){
  display(m,x,b,z,w,2.744,{frame:milk,bays:4,door:2,paneColor:0x6a8898,transom:.461,art:(x,b,z,w)=>{
    for(const i of [-1,1])for(let j=0;j<2;j++){
      const u=x+i*w*.25+(j-.5)*w*.219
      for(let k=0;k<2;k++){
        const y=b+.541+k*.812
        m.wall(0xe3dbc2,u,y,z+.019,1.027,.72)
        m.wall(k===0?0x6aacc5:0x9dc3cf,u,y+.068,z+.038,.969,.515)
        m.wall(0x52919a,u,y-.101,z+.052,.969,.186)
        m.wall(0x485b72,u,y-.261,z+.069,.665,.049)
        m.archFill(0xf4da9d,u+.198,y+.157,z+.058,.081,.099,8)
      }
    }
  }})
  ledge(m,0x185880,x,b+3.038,.079,w+.065,.601,.386)
  if(m.near){
    ink(m,'TEOS',x-.88,b+3.041,.495,1.817,.366,0xffefcb,{slant:.114})
    ink(m,'travel',x+.984,b+2.971,.495,1.666,.251,0xf8dfab,{font:'book'})
  }
}

function shoes(m){
  const hues=[0x7b4837,0x7e6957,0x262925,0x924b45,0xc19876]
  return (x,b,z,w)=>{
    for(let j=0;j<3;j++){
      const step=1.018+j*.397
      ledge(m,0xa6815c,x,b+step,z,w-.114,.056,.071)
      m.lit(()=>m.wall(0xcfa168,x,b+step-.037,z+.057,w-.184,.017))
      for(let i=0;i<12;i++){
        const u=x+w*(i-5.5)/12,y=b+step+.059
        const c=hues[(3*j+i)%hues.length],p=(q,r)=>[u+q,y+r,z+.031]
        m.face(c,p(-.141,.012),p(-.038,.022),p(.138,.105),p(.124,.183))
        m.wall(0x564737,u+.111,y+.053,z+.052,.036,.095)
        m.archFill(c,u-.069,y+.038,z+.032,.084,.036,6,.033)
        m.wall(0x9a7356,u-.084,y+.004,z+.056,.127,.014)
      }
    }
  }
}

function suvobor(m){
  // At #70 the long upper floors overhang the narrow access to the coffee
  // shop. The ground wall uses the same inward shift as ground-plans.ts.
  const [p,q,r,s]=plots.d59
  const move=(p,q)=>{
    const t=1.5/Math.hypot(p[0]-q[0],p[1]-q[1])
    return [p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]
  }
  const lower=[p,move(q,p),move(r,s),s]
  const a=house(m,site,'d59',0,3.972,0x9b8a77,0x978874,2,lower)
  const upper=plots.d59.map(([x,z])=>[x-site[0],z-site[1]])
  m.at(0,a.base,0,0,()=>{
    const draw=()=>m.plan(0xc2b198,upper,3.972,22.163,0x776a5b)
    if(m.near)m.dressed(draw,2)
    else draw()
    for(const i of [0,1,2])edge(m,upper,i,w=>{
      const n=i===1?7:6
      cornice(m,w,22.163,0xcec2af,.379)
      ledge(m,0xb4a18b,0,4.048,.027,w,.276,.307)
      for(let j=0;j<5;j++)range(n,-w/2+1.659,w/2-1.659,(x,k)=>{
        const y=6.087+j*3.481
        const loggia=i===0&&(k===1||k===4)||i===1&&k===3
        pane(m,x,y,1.881,loggia?2.467:1.969,{top:true,frame:0xe4ddd4,blind:[.113,.319,0,.782,.233][(j+k)%5]})
        if(loggia)balcony(m,x,y-1.304,2.613,{rail:0x494943,d:i===1?.704:1.021,sill:0xb8ac9a})
        if(k===2&&j%2===1)ac(m,x+1.224,y-.858)
      })
    })
    // Soffit facing down, following the discrepancy between the street wall
    // and the upper plan on the 24 metre return.
    const p=(q)=>[q[0],3.971,q[1]]
    m.face(0x968979,p(upper[1]),p(upper[2]),p(a.plan[2]),p(a.plan[1]))
  })
  a.face(0,(w,at)=>{
    const x=-4.064,b=at(x)
    entry(m,-.043,at(0),1.725,3.103)
    number(m,-1.208,2.318,.624,'70')
    display(m,x,b,.044,5.166,2.797,{bays:4,door:1,frame:0x48423b,paneColor:0x56463b,transom:.346,art:shoes(m)})
    ledge(m,0x4a382d,x,b+3.135,.06,5.245,.591,.422)
    if(m.near)ink(m,'Lady Di',x,b+3.156,.502,3.103,.339,0xffd7a7,{font:'serif',slant:.126})
    travel(m,4.749,at(4.749),.063,6.927)
    ledge(m,0xb4a082,0,3.868,0,w,.144,.12)
  })
  a.face(1,(w,at)=>{
    for(const [x,l,pub] of [[-.321,10.918,false],[8.579,6.488,true]]){
      const b=at(x),c=pub?0x58372c:0x292b2a
      display(m,x,b,.039,l,3.212,{bays:pub?4:7,door:pub?2:3,transom:.494,frame:c,paneColor:pub?0x6c5140:0x4c4642,
        art:stock(m,pub?[0x753a27,0x63552c,0x655e3a]:[0x888b82,0xe4d1af,0x6a5243],pub?17:24,3,.382,0x816450,pub?'bar':'cafe')})
      ledge(m,c,x,b+3.562,.055,l+.04,.655,.367)
      if(m.near){
        ink(m,pub?'КАФАНА СУВОБОР':'D59B',x,b+3.584,.448,pub?4.941:2.676,.386,0xffedc8,{font:pub?'serif':'bold'})
        range(pub?3:5,x-l*.39,x+l*.39,u=>m.lit(()=>m.box(0xfde0b4,u,3.966,.921,.314,.037,.288,'t')))
      }
    }
    for(const x of [-7.453,-10.439])pane(m,x,at(x)+1.986,2.143,2.211,{top:true})
  })
}

export default function lane(m){
  suvobor(m)
  afifa(m)
  slabs(m,site,21.982,33.928,9.276,9.335,3.209,3.261)
  slabs(m,site,34.01,51.273,7.718,7.788,3.264,3.391)
}
