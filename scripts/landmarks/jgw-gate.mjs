// Clinic and shop entrances at 36d, beneath stepped flats, and the
// Azzaro glass frontage at 32. Both long elevations kink in plan.
import {siteBuilder,cream,light,graphite,steel,aluminium,soot,word,panel,strip,trim,glazing,ac,plant,ceiling,shops} from './jgw-kit.mjs'

const glass=0x416170,rose=0xa42640
function clinic(m,w,i){
  const n=Math.max(1,Math.round(w/13.3))
  for(let j=0;j<n;j++)m.at((j+.5-n/2)*w/n,0,0,0,()=>{
    const span=w/n
    m.wall(rose,0,7.307,.34,span,.912)
    word(m,'EUROMEDIK',.41,7.306,.38,span*.664,.623,0xece4df,true,.171)
    const x=-span*.349
    strip(m,light,x,7.309,.38,.535,.137)
    strip(m,light,x,7.309,.381,.143,.506)
    if(!m.near)return
    // Suspended clear walk canopy and fine rods run beneath the ribbon.
    trim(m,0x658087,0,4.201,1.518,span-.105,.113,1.483)
    for(let k=-2;k<=2;k++){
      const u=k*span*.194
      m.rod(0xbbbebc,[u,5.557,.334],[u,4.224,1.469],.027,5)
      if(k%2===0)m.at(u,0,0,0,()=>ceiling(m,1.577,4.108,.713))
    }
  })
  if(i===8||i===9){
    const width=i===8?18.197:10.499
    const x=i===8?-w*.236:0
    for(const s of [-1,1])trim(m,graphite,x+s*width*.341,8.767,.071,.127,2.371,.253)
    m.wall(graphite,x,9.29,.145,width*.876,.091)
    word(m,'EUROMEDIK',x,9.327,.272,width,1.948,0xbf3755,true,.226)
  }
}
function gate(m,b){
  m.plan(0x373f43,b.shape,-1.052,8.258,0x858988)
  b.each((w,units,i)=>{
    if(i<5)return
    if(i===8){
      for(const s of [-1,1])m.at(w*.25*s,0,0,0,()=>{
        shops(m,w*.5,[[8,500,6,s===-1?'Kengur':'Euromedik','clinic']],23+s,b.grade)
      })
    }else shops(m,w,units,24+i,b.grade)
    trim(m,soot,0,4.042,.449,w+.061,.624,.484)
    glazing(m,w-.08,5.584,2.877,.189,Math.ceil(w/1.496),graphite,0x385b63)
    m.wall(0x262e35,0,5.472,.263,w,.049)
    trim(m,graphite,0,7.741,.301,w,1.771,.314)
    trim(m,steel,0,8.287,.362,w+.103,.164,.389)
    if(i>=7)clinic(m,w,i)
    else {
      trim(m,0xd4d4cf,0,7.416,.34,w,.877,.413)
      if(i===6){
        word(m,'NLB KOMERCIJALNA BANKA',-w*.189,7.415,.38,19.155,.633,0x2e4361,false)
        word(m,'CATENA',w*.278,7.415,.378,7.259,.653,0x477159,false)
      }
    }
  })
  for(let j=0;j<7;j++)plant(m,4.391+j*16.826,8.263,6.752+j*3.75,3.56,1.679,.946)
}

function slabs(m,x,y,w){
  m.at(x,0,0,0,()=>{
    trim(m,cream,0,y,1.174,w,.245,1.227)
    if(!m.near)return
    for(const h of [.238,.952])m.wall(steel,0,y+h,1.141,w,.065)
    for(let j=0;j<=6;j++)m.wall(steel,w*(j/6-.5),y+.491,1.117,.058,.941)
    m.wall(0x5b7381,0,y+.595,1.065,w-.15,.572)
  })
}

function azzaro(m,b){
  m.plan(0x43515b,b.shape,-1,19.279,0x858c8e)
  b.each((w,units,i)=>{
    const front=i===2||i===3
    if(front)shops(m,w,units,21+i,b.grade)
    else glazing(m,w-.309,1.909,3.584,.243,Math.ceil(w/1.811),graphite,glass)
    trim(m,graphite,0,4.097,.378,w,.696,.411)
    for(let j=0;j<4;j++){
      const y=4.412+j*3.547
      glazing(m,w-.18,y+1.714,3.498,.128,Math.ceil(w/1.567),0x29343a,0x506d82)
      trim(m,0xb3bac0,0,y+.018,.602,w+.061,.174,.659)
      if(!front)continue
      const x=i===2?w*.204:-w*.308
      slabs(m,x,y,i===2?5.612:8.378)
      if(j===3)slabs(m,0,y,w)
      if(!m.near)continue
      m.wall(0x304555,0,y+2.525,.17,w,.054)
      const columns=Math.ceil(w/5.9)
      for(let k=0;k<columns;k++){
        const u=w*(k/columns-.5)
        m.rod(aluminium,[u,y+.648,.294],[u,y+.06,.622],.031,4)
        if(j===3)trim(m,cream,u,y+1.864,.769,.23,3.61,.79)
      }
    }
    trim(m,light,0,19.261,1.421,w+.144,.32,1.475)
    trim(m,graphite,0,19.456,1.441,w+.17,.074,1.47)
    if(!front)return
    const slab=i===2?w*.283:-w*.111
    trim(m,0xced1d4,slab,12.405,1.477,.479,16.926,1.528)
    for(const x of i===2?[-w*.317,w*.27]:[w*.127]){
      for(const s of [-1,1])trim(m,0xd4d4d1,x+3.066*s,2.465,.675,.515,5.132,.734)
      trim(m,0xd5d5ce,x,5.086,.678,6.664,.69,.701)
      if(m.near)m.at(x,0,0,0,()=>ceiling(m,4.728,4.713,.536))
    }
    if(i===2)word(m,'AZZARO',-.33*w,5.078,.71,5.743,.417,0x343535,false,.181)
  })
  plant(m,41,19.35,8.954,11.56,4.488,1.593)
}

function residential(m,b,levels){
  const base=3.871,h=base+3.007*(levels-1)
  m.plan(0xb8b4a9,b.shape,-.831,h,0x838484)
  b.each((w,units,side)=>{
    if(side===1||side===3){
      // The adjoining blocks share a wall. Only the outside return gets
      // the staircase and projecting landing window.
      if((b.num!=='36đ'||side!==3)&&(b.num!=='34'||side!==1))return
      trim(m,cream,0,h*.5,.138,w,h,.176)
      for(let j=1;j<levels;j++){
        const y=base+3.007*(j-.5)
        glazing(m,4.561,y,2.165,.215,4)
        trim(m,steel,0,y-1.124,.532,4.833,.167,.557)
      }
      trim(m,cream,0,h,.847,w,.242,.855)
      return
    }
    const rear=side===0,retail=rear&&units.length
    if(retail)shops(m,w,units,8+levels,b.grade)
    else glazing(m,w-.226,1.959,3.63,.137,Math.ceil(w/1.871),graphite,glass)
    const n=Math.max(3,Math.round(w/3.74)),pitch=w/n
    if(b.num==='36v'&&side===2){
      trim(m,0xf0c123,0,9.757,.287,w,1.423,.316)
      word(m,'DHL',0,9.745,.323,7.048,1.067,0xbd2529,false,.207,.22)
    }
    for(let j=0;j<n;j++)m.at(pitch*(j+.5-n*.5),0,0,0,()=>{
      const corner=j%4===0||j===n-1
      const col=corner?0xb2b3ab:0xd8d1be
      trim(m,col,0,(h+base)/2,.129,pitch-.044,h-base,.163)
      for(let f=1;f<levels;f++){
        const y=base+(f-1)*3.007
        if(levels===3&&f===2&&!rear)continue
        if(corner){
          glazing(m,pitch-.295,y+1.551,2.542,.193,3,aluminium,0x576971)
          trim(m,0xb6b8b4,0,y+.097,.674,pitch,.268,.698)
          m.wall(steel,0,y+.967,.627,pitch,.066)
          m.wall(0x818f94,0,y+.544,.606,pitch,.553)
        }else{
          panel(m,glass,0,y+1.464,.189,pitch*.592,1.749)
          if(!m.near)continue
          m.wall(light,.145,y+1.472,.226,.077,1.792)
          m.wall(0xb7b4ab,0,y+.546,.24,pitch*.654,.121)
          if(m.random()>.754)ac(m,pitch*.298,y+.316,.236)
        }
      }
    })
    trim(m,light,0,h,.878,w+.068,.257,.937)
  })
}

export default function(m){
  const build=siteBuilder(m,-5904,737)
  build(276980652,b=>gate(m,b))
  build(276980653,b=>azzaro(m,b))
  for(const [id,levels] of [[729394748,7],[729175384,7],[729175382,3],[485245263,7],[729175383,7],[729175385,6],[485245267,6]]){
    build(id,b=>residential(m,b,levels))
  }
}
