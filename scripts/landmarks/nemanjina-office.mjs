import {ministry} from '../../src/landmarks/drives.ts'
import {passage} from './passage.mjs'
import {scene,hull,edge,level,pi,sides,indexed,pane,frieze,doors,flag,coat,plaque,sign,ribbon} from './nemanjina-common.mjs'

// Ministries opposite Manjež. Upper ribbon, dark service floor, thin
// concrete side screens and the deep steel canopy are independent volumes.
const metal=0x757676,cream=0xbbb3a4,plate=0x8e8880,concrete=0xa09b93
const upper=0xaaa397,glass=0x647888,dark=0x343635
function screen(m,w,height,z=0){
  m.dressed(()=>m.box(0x847763,0,height*.5,z-.244,w,height,.596,'b'),9)
  const n=Math.max(3,Math.round(w/.776)),rows=Math.round(height/.643)
  if(!m.near){
    indexed(n,w,x=>m.wall(0x4f4d48,x,height*.5,z+.122,.257,height))
    return
  }
  for(let i=0;i<rows;i++)indexed(n,w,x=>m.wall(0x4a4341,x,(i+.5)*height/rows,z+.101,.261,.238))
  indexed(n+1,w+w/n,x=>m.box(plate,x,height/2,z+.123,.157,height,.331,'btd'))
}
function block(m,w,rows,n,back=false,service=false){
  const h=3.131
  for(let j=0;j<rows;j++){
    const y=j*h+h*.5
    if(service&&j===8){
      m.wall(0x302e2c,0,y,.311,w,h)
      indexed(n,w,(x,i,b)=>m.reflect(()=>m.wall(i%5===2?0x4e585d:0x373e43,x,y-.287,.352,b-.074,h*.612)))
      m.box(plate,0,y+h*.394,.261,w,h*.212,.784,'b')
      continue
    }
    m.at(0,0,j>8?.474:0,0,()=>{
      ribbon(m,w,h,n,y,.119,j,upper,glass,back?13:7)
      if(!m.near)return
      if(j<8)indexed(n,w,(x,i)=>{if(i%2===0)m.wall(0xb1aaa0,x,y-.825,.139,.042,1.233)})
    })
  }
  indexed(n/4,w,(x,i,b)=>{
    const a=x-b/2
    m.box(metal,a,h*rows*.5,.129,.122,h*rows,.308,'b')
    if(service)m.box(0x847e77,a,h*10.5,.51,.136,h*3,.338,'bt')
  })
  m.box(0xb5ada0,0,h*rows+.056,.116,w,.324,.412,'b')
}
function lower(m,w,n,office=false){
  m.dressed(()=>m.box(0x746861,0,-3.199,-.142,w,6.409,.388,'tdb'),9)
  indexed(n,w,(x,i,d)=>{
    pane(m,x,-2.064,.124,d-.46,3.621,plate,0x434f59,{sill:false,lit:i%9===1})
    if(m.near){
      pane(m,x,-4.945,.106,d-.43,1.251,plate,0x343b3d,{sill:false})
      m.box(concrete,x-d/2,-3.262,.253,.324,6.58,.614,'b')
      frieze(m,metal,x,-4.073,d,.139,.11,.42)
    }
  })
  m.box(plate,0,-.083,.237,w+.18,.284,.965,'b')
  if(office)m.at(0,-4.346,.319,0,()=>{
    m.box(dark,0,1.382,.038,6.873,3.327,.28,'b')
    for(const s of sides)doors(m,1.333*s,0,.238,2.097,2.806,plate)
    m.box(0x9c9182,0,3.266,.59,7.325,.246,1.37,'b')
  })
}
function entry(m){
  // Warm granite, split-level landings with central and side steel rails.
  const width=12.795
  m.at(248.61,112.13,28.696,pi+.0008,()=>{
    m.box(dark,0,1.812,.455,width+.077,3.829,.382,'b')
    m.box(0x747976,0,4.272,5.877,width,.698,11.773,'b')
    m.box(0x454844,0,3.829,5.839,width-.135,.212,11.683,'bt')
    if(m.near)indexed(20,11.636,z=>m.box(0x7e8282,0,3.721,5.824+z,width-.221,.038,.241,'t'))
    for(const s of sides){
      m.drum(0x564b42,5.746*s,0.786,10.821,.235,6.235,10)
      m.drum(0x53453b,3.53*s,1.839,1.61,.258,3.917,10)
      m.box(metal,5.765*s,3.712,5.869,.151,.316,11.718,'b')
      m.lit(()=>m.box(0xfaf5cf,s*2.24,3.646,3.92,1.114,.111,1.66))
      doors(m,s*1.827,.066,.759,2.846,2.887,0xb9bab3)
      pane(m,s*4.889,1.68,.726,2.833,2.861,metal,0x455154,{sill:false})
      if(m.near){
        for(let i=0;i<3;i++){
          m.box(0x4a3e37,s*2.943,1.151,.883,.039,.711,.09,'b')
          m.wall(0x9c9b91,s*2.817,.625+i*.344,.926,.093,.064)
        }
      }
    }
    m.box(0xb7af9d,0,1.761,.851,.859,3.522,.124,'b')
    plaque(m,0,3.165,.929,'22',.759,.433,0x625749)
    if(m.near){
      for(let i=0;i<6;i++){
        m.wall(0xd6d0c0,0,.457+i*.421,.921,.743,.379)
        coat(m,0,.511+i*.421,.932,.119)
        for(const h of [-.101,-.146])m.wall(0x584c3d,0,.457+i*.421+h,.939,.541,.019)
      }
    }
    // The mapped service road runs under the middle of the canopy.
    // Leave the full lane clear between the outer posts and these treads.
    m.box(0x804b3c,0,-1.191,.658,width,2.438,1.338,'d')
    for(let i=0;i<9;i++){
      const top=-.132-i*.176
      m.box(i%2?0x814b3c:0x935740,0,(top-2.531)/2,1.451+i*.226,width,top+2.531,.247,'b')
    }
    for(const x of [-5.932,0,5.932]){
      m.rod(plate,[x,.951,1.251],[x,-.622,3.371],.049,6)
      if(m.near)for(const [z,y] of [[1.251,.942],[2.346,.14],[3.341,-.619]])m.rod(plate,[x,y-.985,z],[x,y,z],.048,5)
    }
    m.wall(0xe6b744,8.833,2.697,.623,3.388,.91)
    if(m.near)sign(m,0x29466b,'ПОШТА',8.833,2.455,.667,.482,.218)
    flag(m,-9.735,-1.458,9.671,8.148,2.811)
  })
}
export default function build(m){
  scene(m,201,675,()=>{
    for(const id of [393218397,393218399])hull(m,id,107.316,46.905,plate,0x716f6a,9)
    for(const id of [393218400,393218401])hull(m,id,111.11,26.307,cream,0x7f7a73,9)
    const plane=(a,b,rows,n,low,back=false,exposed=false)=>edge(m,a,b,w=>m.at(0,low,0,0,()=>{
      lower(m,w,Math.round(n/3),exposed)
      block(m,w,rows,n,back,rows===12)
    }))
    plane([296.35,28.73],[203.93,28.65],12,80,116.694)
    plane([203.63,42.9],[296.29,43.116],12,80,116.694,true)
    for(const [x,z,a,y] of [[203.465,35.73,pi/2,108.303],[296.409,35.871,-pi/2,113.408]]){
      m.at(x,y,z,a,()=>{
        screen(m,4.629,154.013-y)
        for(const s of sides){
          m.at(s*4.784,0,.028,0,()=>screen(m,4.665,153.844-y))
          m.box(0xc3bcac,s*2.366,(154.05-y)/2,.204,.241,154.05-y,.59,'b')
        }
      })
    }
    plane([316.4,18.89],[289.16,18.87],6,24,118.619,false,true)
    plane([316.34,32.05],[316.4,18.89],6,12,118.619,true)
    plane([289.16,18.87],[289.12,28.73],6,8,118.619,true)
    plane([308.33,63.72],[308.43,37.04],6,20,118.619,true)
    plane([294.38,63.71],[308.33,63.72],6,12,118.619,true)
    plane([294.46,43.11],[294.38,63.71],6,16,118.619,true)
    m.box(0x928d82,250.919,155.485,37.13,55.917,2.563,6.714,'d')
    m.box(metal,285.492,156.66,36.311,9.152,4.831,9.384,'d')
    entry(m)
    passage(m,...ministry,116.67,107.3,concrete)
  })
}

