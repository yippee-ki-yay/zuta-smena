// Belgrade Business Center, Jurija Gagarina 12. Keep the blind corner of
// the real L-shaped footprint and the double-width diagonal lobby intact.
import {site,edges,door,ink,planter,glass,lamp,white,steel,silver,cream,red,dark,blue,pi,sides,pole} from './jgs-kit.mjs'

function bird(m,x,y,z,height){
  m.at(x,y,z,0,()=>{
    // Interleaved wings of the red and blue Air Serbia mark.
    for(const s of sides){
      const line=(ax,ay,bx,by,cx,cy,c)=>{
        const a=[s*ax*height,ay*height,0],b=[s*bx*height,by*height,0],d=[s*cx*height,cy*height,0]
        const cw=s*((bx-ax)*(cy-ay)-(cx-ax)*(by-ay))<0
        m.lit(()=>m.tri(c,a,cw?d:b,cw?b:d))
      }
      for(let i=0;i<3;i++)line(.034,-.41+i*.126,.49-i*.068,.44-i*.178,.28-i*.061,.249-i*.138,s<0?0x588dd6:0xe12945)
      line(.016,-.14,.073,.262,.236,.3,s<0?0xe62b4c:0x5d91d6)
    }
  })
}
function bank(m,x,y,z,h){
  m.at(x,y,z,0,()=>{
    const px=-5.08*h
    m.lit(()=>{
      for(let i=0;i<22;i++){
        const p=j=>[px+.7*h*Math.cos(pi*j/11),.7*h*Math.sin(pi*j/11),0]
        m.tri(red,[px,0,0],p(i),p(i+1))
      }
    })
    ink(m,'1',px,0,.024,h*.66,h*1.08,white,{slant:.32,far:true})
    ink(m,'UniCredit Bank',.66*h,0,.028,h*9.61,h,white,{stretch:true,space:.02,far:h>1})
  })
}
function airline(m,x,y,z,h){
  m.at(x,y,z,0,()=>{
    bird(m,-4.45*h,0,.036,h*1.83)
    ink(m,'AIR SERBIA',.87*h,0,.043,8*h,h,white,{stretch:true,space:.104,far:h>1,slant:.068})
    if(m.near)ink(m,'ЕР СРБИЈА',.87*h,-h*.94,.041,5.71*h,h*.272,0x91bbeb,{space:.255})
  })
}

function teller(m,x){
  m.box(0x323c47,x,1.419,.278,1.072,2.501,.49,'b')
  m.box(red,x,2.487,.579,1.157,.436,.221,'b')
  ink(m,'ATM',x,2.506,.71,.751,.189,white)
  m.wall(0xb7babb,x,1.253,.551,.838,1.805)
  m.wall(dark,x,1.574,.581,.71,.522)
  lamp(m,0x95d9ee,x,1.584,.617,.556,.358)
  m.box(steel,x,1.162,.656,.747,.063,.274)
  m.wall(dark,x,.799,.605,.427,.086)
}
function terrace(m,x){
  const wood=0x8d6c50
  m.at(x,0,4.618,0,()=>{
    m.drum(steel,0,.479,0,.071,.938,5)
    m.drum(wood,0,.921,0,.694,.076,9)
    for(const d of sides){
      m.box(dark,d*.989,.534,0,.474,.073,.549)
      m.box(wood,d*1.202,.759,0,.073,.479,.533)
      for(const b of sides)m.box(steel,d*.973,.267,b*.221,.386,.482,.058,'td')
    }
    m.drum(silver,0,1.044,.087,.123,.226,6)
    m.ball(0x587037,0,1.209,.083,.143,.17,.159,6,3)
  })
}
function grounds(m,s){
  // Circular planting beds with inset stone seats along the arrival loop
  // and open plaza. Each tree uses the shared city leaf atlas.
  for(const [x,z,r] of [[-3788,568.51,3.746],[-3761,616,2.356],[-3798,615,2.661],[-3742,607,2.182]]){
    s.put(x,z,.084,()=>{
      const y=s.atGround(0,0)
      m.drum(0xb2b2a8,0,y+.121,0,r,.548,16)
      m.drum(cream,0,y+.413,0,r+.126,.104,16)
      m.drum(0x344632,0,y+.47,0,r-.336,.087,16)
      m.radial(Math.round(2*r),r-.83,y+.611,()=>{
        m.ball(m.shade(0x445c37,.16),0,0,0,.773,.484,.481,6,3)
        if(m.near)for(const d of sides)m.ball(m.shade(0x746886,.16),d*.462,.116,.342,.194,.239,.232,5,3)
      })
    })
  }
  s.put(-3749.068,611.702,-.32,()=>{
    const y=s.atGround(0,0)
    m.box(0x222b31,0,y+1.835,0,3.266,4.346,.499,'d')
    for(const d of sides)m.at(0,y,.274*d,d===1?0:pi,()=>{
      m.wall(steel,0,3.152,.01,3.158,1.615)
      ink(m,'BBC',0,3.362,.059,2.72,.684,white,{stretch:true})
      ink(m,'BELGRADE BUSINESS CENTER',0,2.678,.063,2.935,.126,cream)
      airline(m,0,1.967,.072,.268)
      bank(m,0,1.131,.074,.233)
      lamp(m,white,0,.615,.082,2.906,.051)
    })
  })
  for(const [x,z,a] of [[-3798,608,.088],[-3761.8,612,.16],[-3738.3,595,1.42],[-3771.62,576.43,.617]]){
    s.put(x,z,a,()=>pole(m,0,0,s.atGround(0,0),5.871,1))
  }
}

function entrance(m,i,w){
  const n=Math.round(w/2.13),span=(w-.15)/n
  m.wall(0x232e39,0,2,.012,w,4.5)
  glass(m,0x3a5361,0,2.13,.061,w-.09,3.98)
  if(!m.near)return
  m.box(0x888783,0,.03,.07,w,.53,.225,'bd')
  for(let j=0;j<n;j++){
    const x=(j+.5-n/2)*span
    if((j+i)%3===1){
      lamp(m,0xb6b1a0,x,2.66,.078,span*.92,.073)
      m.wall(0x76828b,x,1.12,.079,span*.93,.04)
    }
    m.box(steel,x-span/2,2.26,.127,.08,4.33,.22,'bdt')
    if(!(j%3))m.box(0xc1c7c6,x-span/2,2.07,.122,.277,4.53,.46,'bdt')
  }
  m.box(0x909ba2,0,3.41,.149,w,.13,.23,'bt')
  const header=(center,width,col)=>m.box(col,center,3.57,.343,width,1.04,.41,'b')
  if(i===2||i===6){
    // Deep lobby visor and doors on both faces of the clipped corner.
    const a=i===2?12.2:14.6
    m.box(0x242c31,0,3.91,1.69,a,.28,3.75,'b')
    m.box(0xb5babc,0,3.88,3.578,a,.25,.09,'b')
    for(const s of sides){
      m.drum(0x8a9497,s*(a/2-.67),1.65,3.16,.134,4.29,8)
      door(m,s*2.14,.315,2.95,2.77)
      m.lit(()=>m.box(white,s*2.37,3.752,2.71,3.28,.06,.089,'t'))
    }
    if(i===2)ink(m,'BELGRADE BUSINESS CENTER',0,4.315,3.58,a-.6,.55,white,{space:.067})
    else{
      m.box(blue,0,3.938,3.664,a,1.15,.13,'b')
      airline(m,0,4.028,3.754,.625)
      ink(m,'12',-8.49,2.55,.388,.84,.53)
    }
  }else if(i===7){
    header(3.639,16.771,0x635248)
    ink(m,'M A N I F E S T',3.639,3.56,.58,12.9,.67)
    door(m,3.639,.325)
    door(m,-10.411,.325)
    for(const x of [-18.18,-5.9,14.88])planter(m,x,1.48,4.52)
    for(const x of [-1.69,3.639,8.968]){
      m.face(0x5c4637,[x-2.6,2.83,2.41],[x+2.6,2.83,2.41],[x+2.6,3.04,.14],[x-2.6,3.04,.14])
      m.box(0x826449,x,2.76,2.394,5.23,.194,.134)
      lamp(m,0xfad396,x,2.684,2.48,4.913,.051)
    }
    for(const x of [-2.35,.787,6.55,9.686])terrace(m,x)
  }else if(i===5){
    header(-2.526,17.032,0x353d42)
    bank(m,-2.526,3.569,.594,.834)
    door(m,-2.526,.314)
    teller(m,-8.684)
    for(const x of [-18,7.257,18.787])planter(m,x,1.44,6.66)
  }else if(i===1||i===3){
    for(let j=-1;j<=1;j++)planter(m,j*8.12,1.51,5.234)
  }
}

export default function bbc(m){
  const s=site(m,-3772,570)
  const {p,h}=s.building(94596477)
  m.plan(0x283945,p,-1.36,h,0x808789)
  edges(m,p,(i,w)=>{
    const front=i>=5, tone=front?0x567486:0x455e69,n=Math.max(2,Math.round(w/1.53))
    const step=(h-4.69)/11
    entrance(m,i,w)
    m.box(silver,0,4.473,.068,w,.27,.24,'bt')
    if(!m.near)glass(m,tone,0,23.62,.067,w-.07,37.95)
    for(let row=0;row<11;row++){
      const y=4.64+step*row+step/2
      if(m.near){
        for(let j=0;j<n;j++){
          const x=(j+.5-n/2)*w/n,shade=m.shade(tone,.14)
          glass(m,shade,x,y+.31,.07,w/n-.047,step-.75)
          // Spandrel and a dark sealing line below each hinged sash.
          if(((j+i+row*3)%11)===2)m.wall(0x314451,x,y-.506,.116,w/n-.074,.074)
          if((j+row*3)%19===6){
            const left=x-w/n*.5+.044,right=x+w/n*.5-.044
            m.reflect(()=>m.face(0x748b93,[left,y-.48,.248],[right,y-.48,.248],[right,y+1.58,.082],[left,y+1.58,.082]))
            m.wall(dark,x,y-.5,.25,w/n-.083,.097)
          }
        }
      }
      m.wall(0x324553,0,y-step*.5+.295,.083,w,.559)
      m.wall(0x859499,0,y-step*.5+.59,.108,w,.084)
      if(m.near)m.box(steel,0,y-step*.5+.11,.086,w,.116,.144,'bt')
    }
    const interval=m.near?1:3
    for(let j=0;j<=n;j+=interval){
      const x=(j/n-.5)*w
      if(m.near)m.box(j%3?0x42525d:0x859299,x,23.66,.109,j%3?.059:.115,38.24,.173,'bdt')
      else m.wall(0x798990,x,23.68,.151,.103,38.22)
    }
    m.box(0xabb3b5,0,h-.1,.066,w,.362,.284,'b')
    if(i>=5){
      const x=i===7?-4.44:i===6?0:3.45
      m.box(0x253744,x,h+1.5,.023,i===6?21.992:24.2,3.17,.282,'d')
      if(i===6)airline(m,x,h+1.849,.198,1.86)
      else bank(m,x,h+1.584,.195,1.93)
      if(m.near)for(let j=-3;j<=3;j++){
        m.rod(steel,[x+3.74*j,h+3,-.13],[x+3.74*j,h,-2.12],.074,4)
        m.box(steel,x+3.74*j,h+1.55,-.158,.104,3.223,.166)
      }
    }
  })
  if(m.near)grounds(m,s)
  for(const [x,z,y] of [[-12,25,.057],[19,-7,1.443]]){
    m.at(x,h,z,y,()=>{
      m.box(steel,0,.912,0,15.52,1.916,5.05,'d')
      m.box(0xbab8ad,0,1.91,0,15.96,.17,5.46,'d')
      if(m.near)for(let i=-3;i<=3;i++){
        m.drum(dark,i*2.14,2.04,0,.89,.169,12)
        m.drum(silver,i*2.14,2.158,0,.26,.154,8)
      }
    })
  }
}
