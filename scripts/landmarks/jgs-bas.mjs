// Main BAS hall, Blok 42. Mixed glazing and exposed shell, work hoarding,
// service compound and a last tower crane evoke the ongoing second phase.
import {site,edges,door,glass,lamp,ink,sides,pole,silver,white,cream,amber,red,steel,dark,blue,pi} from './jgs-kit.mjs'

const concrete=0xb0a899,lead=0x464e55,yellow=0xe9af29
const axis=Math.atan2(-159.4,101)
function hall(m,p){
  const glazing=new Set([0,1,12,13])
  m.plan(concrete,p,-1.1,1.19,0xbcb6a7)
  m.plan(0x363e46,p,1.19,11.51,0x858786)
  edges(m,p,(i,w)=>{
    m.wall(0x9c9d96,0,11.14,.08,w,.83)
    if(!m.near){
      glass(m,0x49687a,0,5.91,.068,w,9.276)
      for(const y of [4.363,7.462])m.wall(0x93a0a5,0,y,.174,w,.117)
      if(i===13||i===0)for(let j=0;j<w;j+=8)m.wall(concrete,j-w/2,5.971,.185,.489,9.421)
      return
    }
    if(!glazing.has(i)){
      glass(m,0x4f6973,0,5.83,.055,w-.04,8.89)
      for(const y of [3.59,5.94,8.49])m.wall(steel,0,y,.113,w,.13)
      return
    }
    const n=Math.ceil(w/7.96),b=w/n
    for(let j=0;j<n;j++){
      const x=(j+.5-n/2)*b
      const unfinished=(i===13&&j>=4)||(i===0&&j>18)||(i===12&&j<3)
      const doorBay=i===12&&j>=8&&j<=11
      if(unfinished){
        m.wall(0x484949,x,5.81,.126,b,9.13)
        for(const y of [1.18,5.98,10.59]){
          m.box(concrete,x,y,.44,b,.43,.954,'blr')
          if(m.near&&y<9){
            m.wall(0x846b4e,x,y+1,.832,b-.61,1.36)
            for(const h of [.77,1.69])m.box(yellow,x,y+h,1.141,b,.065,.086,'blr')
            m.rod(yellow,[x-b/2,y+.36,1.14],[x,y+1.69,1.14],.045,4)
            m.box(steel,x,y+.95,1.14,.06,1.5,.083)
          }
        }
        m.box(concrete,x-b/2,5.89,.617,.605,9.39,.704,'bdt')
        if(m.near){
          m.wall(0x655e54,x,7.82,.192,b-.65,.124)
          if(j%2)lamp(m,0xffc97a,x,5.44,.21,3.65,.14)
        }
      }else{
        if(m.near){
          for(let q=0;q<4;q++){
            const a=x+b*(q-1.5)/4
            for(let k=0;k<3;k++)glass(m,m.shade(k===2?0x618291:0x425f69,.13),a,2.84+3.09*k,.065,b/4-.081,3.02)
            m.wall(steel,a-b/8,5.91,.107,.073,9.44)
          }
        }else glass(m,0x466875,x,5.92,.067,b-.12,9.28)
        m.box(0x77868e,x-b/2,5.88,.165,.169,9.42,.22,'bdt')
        if(doorBay){
          door(m,x,.28,3.11,5.42)
          if(m.near){
            m.wall(0x454951,x,1.38,.513,5.59,2.34)
            m.wall(0x64666a,x,1.62,.52,5.59,.078)
          }
        }
      }
    }
    for(const y of [4.363,7.462])m.wall(0x93a0a5,0,y,.174,w,.117)
    m.box(silver,0,11.48,.145,w,.353,.482,'b')
  })
  // The set-back floor stays behind the canopy. Plant rooms, flues and
  // temporary edge protection can be seen from the viaduct.
  m.at(0,0,0,axis,()=>{
    m.box(lead,-1,13.67,-4.52,163.5,4.31,28.7,'d')
    m.box(0xbfc3c1,-1,15.91,-4.52,164.14,.34,29.35,'d')
    for(const side of sides){
      m.at(-1,0,-4.52+14.39*side,side<0?pi:0,()=>{
        glass(m,0x537789,0,13.58,.07,162.95,2.86)
        const count=m.near?80:24
        for(let j=0;j<=count;j++)m.wall(steel,163*(j/count-.5),13.65,.142,.12,3.94)
        m.box(silver,0,11.83,.08,163.5,.35,.29)
        if(m.near){
          for(const y of [16.44,17.07])m.box(yellow,0,y,0,163,.065,.075)
          for(let j=-80;j<=80;j+=4)m.box(lead,j,16.55,0,.063,1.17,.063)
        }
      })
    }
    for(let i=-2;i<=2;i++){
      m.box(steel,32*i,17,-7,9.45,1.8,12.19,'d')
      if(!m.near)continue
      for(let j=-1;j<=1;j++)for(const s of sides){
        m.drum(dark,32*i+s*2.2,18,-7+j*3.94,1.48,.38,10)
        m.drum(cream,32*i+s*2.2,18.11,-7+j*3.94,.41,.28,7)
      }
    }
  })
}

function portico(m){
  // Long glazed side towards Antifašističke borbe. Roof spans the square
  // on steel V frames. Expose the open purlins on its southern end.
  m.at(-14,0,0,0,()=>{
    m.box(steel,0,11.53,27,145.2,.44,38.9,'d')
    m.box(0xbbbdbb,5,11.851,27,135.72,.207,39.91,'d')
    m.box(silver,0,11.455,46.768,145.66,.993,.654,'b')
    m.box(lead,0,10.881,46.6,145.7,.211,.412,'b')
    m.box(steel,0,9.23,42,145.15,.433,.536)
    // Extending the front awning over the descending steps.
    m.box(concrete,0,.282,34.75,144,1.821,14.33,'d')
    for(let i=0;i<7;i++){
      const h=1.175-i*.157
      m.box(i%2?0xc0bdb1:0xc8c4b7,0,h*.5-.294,42.189+i*.489,144,h+.575,.519,'bdlr')
    }
    for(let i=-4;i<=4;i++){
      const x=i*15.97
      m.box(steel,x,10.19,36.583,.341,2.15,20.62,'td')
      m.drum(0x939493,x,2.24,40.98,.486,2.25,8,.316)
      for(const k of sides){
        m.rod(cream,[x,3.27,40.98],[x+3.847*k,9.438,42],.247,6,.187)
        if(m.near)m.rod(steel,[x+k*.512,3.91,41],[x,9.95,33],.109,5)
      }
      if(!m.near)continue
      for(let f=-2;f<=2;f++){
        m.box(steel,x+f*3.15,10.947,36.83,.149,.464,19.42,'td')
        m.rod(cream,[x+f*3.15-1.57,9.427,42],[x+f*3.15,11.03,42],.087,4)
        m.rod(cream,[x+f*3.15,11.03,42],[x+f*3.15+1.57,9.427,42],.087,4)
      }
      if(i!==-4)for(const z of [31.56,38.67,44.6])m.lit(()=>{
        m.box(i===4?0xdca877:0xefa969,x,10.47,z,8.22,.085,.159,'t')
      })
    }
    m.box(0xc1c4c1,-72.05,11.55,27,.452,.697,39.84)
    if(m.near){
      for(let j=0;j<11;j++)m.box(steel,-67,11.897,9.21+j*3.69,10.047,.193,.227)
      for(const x of [-63.94,-47.96,-31.94,-15.96,15.96,31.94,47.96,63.94]){
        m.rod(steel,[x,2.13,41.22],[x,1.09,45.14],.048,5)
        for(const i of [0,1])m.drum(steel,x,1.6-i,41.22+i*3.92,.046,1.1,5)
      }
    }
  })
  // Flat cargo ramp at the bus side. Leave clear separation from coaches.
  m.box(cream,-8.09,5.362,-32.92,150.08,.446,7.114,'bt')
  if(m.near)for(let x=-81;x<68;x+=6.2)m.box(steel,x,2.207,-35.02,.193,6.054,.214,'dt')
  m.box(dark,-8.09,5.619,-36.442,150.12,.541,.16)
}

function towerCrane(m){
  const hi=0xecb32e,low=0xbb8424
  const span=1.74,h=31.55
  m.box(concrete,0,.47,0,6.41,2.38,6.42)
  for(const x of sides)for(const z of sides)m.box(yellow,x*span*.5,h/2,z*span*.5,.17,h,.17)
  m.box(lead,0,h+.351,0,3.35,.659,3.29)
  if(m.near)for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
    for(let j=0;j<14;j++){
      m.box(low,0,1.69+2.116*j,span*.5,span,.093,.093,'lr')
      const s=j%2?1:-1
      m.rod(hi,[-s*span*.5,1.69+j*2.116,span*.5],[s*span*.5,3.804+j*2.116,span*.5],.092,4)
    }
  })
  m.at(0,h+.69,0,.49,()=>{
    m.drum(yellow,0,.327,0,1.42,.73,12)
    m.box(yellow,0,2.63,0,3.57,.37,3.43)
    m.box(cream,1.68,1.65,1.363,1.78,2.42,1.448)
    m.box(0x36545d,1.752,1.66,1.405,1.91,1.887,1.64)
    m.box(0xd2b03c,-6.78,2.346,0,13.55,.42,2.115)
    m.box(0x867f79,-12.92,2.08,0,2.612,2.28,3.428)
    m.box(0x5a6061,-8.43,3.17,0,3.7,1.619,1.913)
    for(const side of sides){
      m.box(hi,22,2.49,side*.664,44.63,.231,.216)
      m.rod(hi,[side*1.19,2.7,0],[0,8.94,0],.184,5)
      for(const x of [-12.08,21,41.88])m.rod(dark,[0,8.32,side*.251],[x,3.13,side*.58],.064,4)
      if(m.near)for(let i=0;i<40;i++){
        m.rod(hi,[i*1.11,2.49,side*.664],[(i+.5)*1.11,3.799,0],.07,4)
        m.rod(hi,[(i+.5)*1.11,3.799,0],[(i+1)*1.11,2.49,side*.664],.07,4)
      }
    }
    m.box(yellow,22.21,3.799,0,44.55,.214,.182)
    m.box(dark,16,2.362,0,1.635,.45,1.73)
    m.rod(dark,[16,2,0],[16,-6.66,0],.059,4)
    m.box(yellow,16,-6.866,0,.496,.581,.495)
    m.lit(()=>m.ball(0xf03122,0,9,0,.164,.183,.164,6,4))
  })
}

function hoarding(m,s){
  // Follow the mapped worksite boundary but stop short of access roads.
  const line=[[-3571,585],[-3518.65,619.68],[-3483,639.81],[-3445,636.7]]
  for(const [a,b] of [[line[0],line[1]],[line[1],line[2]]]){
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(span/3.04)
    const yaw=Math.atan2(b[1]-a[1],b[0]-a[0])
    s.put((a[0]+b[0])/2,(a[1]+b[1])/2,yaw,()=>{
      const y=s.atGround(0,0)
      m.box(steel,0,y+.71,0,span,2.51,.16)
      if(!m.near)return
      for(let i=0;i<n;i++){
        const x=span*((i+.5)/n-.5)
        m.wall(i%4===0?0x166087:0xbcc3c1,x,y+.937,.119,span/n-.093,1.945)
        if(i%4===0)ink(m,'BAS',x,y+1.19,.142,2.04,.52,white,{lit:false})
        else if(i%4===2)m.wall(blue,x,y+1.18,.139,span/n-.16,.38)
        m.box(steel,x-span/n*.5,y+.997,.121,.083,2.12,.113,'bd')
      }
    })
  }
  for(const [x,z] of [[-3453,619],[-3503,607],[-3448,579]])s.put(x,z,.11,()=>pole(m,0,0,s.atGround(0,0),7.1))
  // Muted corrugated portable site offices and safety lights.
  for(let j=0;j<3;j++)s.put(-3460+j*7.1,627.4,.07,()=>{
    const y=s.atGround(0,0)
    m.box(0xb7bcbc,0,y+1.19,0,6.427,3.216,2.827)
    m.box(blue,0,y+2.779,0,6.53,.216,2.962)
    if(m.near){
      glass(m,0x335464,1,y+1.679,1.463,2.72,1.12)
      m.wall(0x486271,-2,y+1.166,1.505,1.058,2.32)
      lamp(m,amber,1,y+2.613,1.514,2.224,.087)
      for(let i=0;i<=28;i++)m.wall(steel,-3.1+i*.219,y+1.393,1.437,.042,2.713)
    }
  })
  s.put(-3494,632,.028,()=>{
    // Pedestrians approach the bus ticket hall at the far end of the site.
    m.box(blue,0,3.74,0,8.45,2.164,.293)
    for(const x of sides)m.drum(lead,x*3.48,1,0,.122,3.94,6)
    ink(m,'БАС',-2.52,3.83,.215,2.28,1.128,white)
    ink(m,'СТАНИЦА',1.218,4.173,.224,4.483,.448,white)
    ink(m,'AUTOBUSKA STANICA',1.146,3.384,.215,4.788,.248,cream)
    lamp(m,amber,1.183,3.012,.204,4.748,.082)
  })
}

export default function bas(m){
  const s=site(m,-3493,517)
  hall(m,s.building(914393264).p)
  m.at(0,0,0,axis,()=>{
    portico(m)
    m.at(-62,0,54,0,()=>towerCrane(m))
  })
  hoarding(m,s)
}
