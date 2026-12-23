// Six equal-height slabs turned diagonally to the two boulevards. Two
// broad gallery elevations wrap the corner opposite the narrower loggias.
import {atSite,footprint,edges,wall,roof,heightAt,glass,doors,shop,label,interior,
  diner,ink,panes,blower,drying,pi,white,sides,poured,iron,soot} from './kaplari-kit.mjs'

const pale=0xd8d7cc,brick=0xd4e4e1
const tenants={
  'Korzo':['KORZO',0x70342e,white,'retail',8.193],
  'Poštanska štedionica':['Поштанска штедионица',0x244a77,0xf2c36b,'bank',7.805],
  'Mr. Sač':['Mr. Sač',0x372a2c,0xefd5ae,'retail',8.683],
  'Dunav':['DUNAV',0x242227,0xf6d249,'bank',5.943],
  'Anđelko':['PEKARA ANĐELKO',0x58503a,0xe5cd9f,'retail',7.694],
  'Maxi Go':['MAXI GO',0xb52530,0xf1eeee,'retail',8.359],
  'Pupin':['Pupin Cafe Bar',0x322926,0xead0a5,'cafe',12.713]
}

function podium(m,b,i,w,x,top){
  const y=b.level,g=heightAt(m,x)
  wall(m,w,b.low-1.115,top,0x69594c)
  const door=b.doors.some(t=>t[0]===i)
  const tag=b.shops.find(t=>t[0]===i)
  const slot=tag&&tenants[tag[3]]
  const width=slot?.[4]??0
  const target=tag?Math.max((width-w)*.5+.332,Math.min(w*(.5-.001*tag[1]),(w-width)*.5-.332)):0
  const n=5,d=w/n
  for(let k=0;k<n;k++){
    const u=(k+.5-.5*n)*d
    panes(m,u,y+1.677,.057,d-.279,3.212,0x34444b,2,iron)
    if(!m.near)continue
    if((!door||Math.abs(x-u)>4.178)&&(!slot||Math.abs(target-u)>width*.5+1.96)){
      interior(m,u,heightAt(m,u),.113,d-.37,Number(b.address)+i+k,'lobby')
      m.lit(()=>m.wall(0xf0ca94,u,top-.693,.286,d*.482,.044))
    }
    m.wall(iron,u,top-.995,.104,d,.097)
  }
  if(tag){
    const [text,paint,letter,kind]=slot
    m.at(target,0,.195,0,()=>{
      if(tag[3]==='Pupin'){
        // A sheltered wood counter behind square dark pillars.
        diner(m,-.451,width-.926,2.988,2)
        label(m,text,0,heightAt(m)+3.154,.261,6.984,.579,paint,letter)
      }else shop(m,0,width,text,paint,letter,kind,i+2)
      if(tag[3]==='Dunav'){
        const a=heightAt(m)
        label(m,'MENJAČNICA',0,a+2.676,.445,width-.112,.432,0x252025,0xeed18a)
        label(m,'ATM',-2.186,a+2.185,.416,1.282,.72,0x356b3d,white)
      }
    })
  }
  if(door){
    m.at(x,g,0,0,()=>{
      doors(m,0,.105,.274,3.211,2.719)
      label(m,b.address,1.914,2.169,.29,.495,.444,0x21447e,white)
      if(m.near){
        m.wall(poured,0,3.137,.244,4.166,.394)
        m.lit(()=>m.wall(0xe4c89a,0,2.935,.268,1.954,.06))
        for(let j=0;j<3;j++)m.box(poured,0,-.023+.054*j,.39-.055*j,3.553,.093,.952-.204*j,'bd')
      }
    })
  }
  for(let j=0;j<=n;j++){
    const u=(j/n-.5)*(w-.571)
    if(door&&Math.abs(u-x)<2.333||slot&&Math.abs(target-u)<width*.5-.133)continue
    const col=b.address==='9'?0x555450:b.address==='3'?0x947768:0x85827b
    m.box(col,u,y+1.389,.275,.49,4.365,.614,'btd')
    if(m.near)m.box(0x635f59,u,heightAt(m,u)+.218,.32,.531,.488,.641,'bd')
  }
  m.box(pale,0,top-.129,.515,w+.157,.427,1.22,'b')
}

function boxGarden(m,x,y,z,k){
  m.box(k%2?0x8d5944:0x6c5f52,x,y,z,1.285,.217,.259,'bd')
  for(let j=-2;j<=2;j++){
    const u=x+j*.226
    const a=y+.233+.056*((j+k+2)%3)
    m.tri(j%2?0x607243:0x738852,[u-.195,y+.086,z+.107],[u+.129,y+.083,z+.109],[u+.036*j,a,z+.034])
    if((k+j)%2===0)m.wall(k%2?0xb55140:0xd0987b,u,a-.063,z+.121,.103,.108)
  }
}
function slim(m,b,i,w,y,h){
  // Face brick appears as open spandrels, with service strips and a
  // central balcony flanked by groups of three casements.
  const core=4.625,dy=(h-y)/16,outer=(w-core)*.5
  wall(m,w,y,h,m.near?brick:0xa55c46,.018,m.near?6:0)
  m.wall(0x4f453f,0,(h+y)*.5,.04,core,h-y)
  for(let k=0;k<16;k++){
    const a=y+dy*k
    const closed=m.random()<.341
    m.wall(pale,0,a+.099,.091,w,.181)
    for(const s of sides){
      const q=m.random(),u=s*(core*.5+2.062),z=.095
      panes(m,u,a+1.861,z,3.511,1.651,q<.487?0x455463:0x63747a,3,q<.193?0x7c776d:pale)
      if(!m.near)continue
      const type=(i*5+k*7+Number(b.address)+(s+1)*2)%13
      m.wall(q<.193?0x7c776d:pale,u,a+2.667,.151,3.617,.074)
      for(const side of sides)m.wall(q<.193?0x7c776d:pale,u+1.754*side,a+1.892,.157,.078,1.688)
      if(type<4){
        m.wall(type===2?0x4c564b:0x746559,u,a+2.238,.164,3.498,.056)
        if(type===2)boxGarden(m,u,a+1.083,.21,k)
      }else if(type===7&&q<.68){
        const a0=u-.544,z=.348
        m.wall(iron,a0,a+2.551,z,.986,.067)
        m.reflect(()=>m.face(0x52626c,[a0-.49,a+1.108,.125],[a0+.49,a+1.108,.125],
          [a0+.49,a+2.525,z],[a0-.49,a+2.525,z]))
      }
      if(q<.103)blower(m,u+s*1.022,a+.543,.283)
      if(q>.686){
        const drop=q>.774?.853:1.304
        m.wall(0xb7b3a9,u+s*.524,a+2.653-drop*.5,.126,1.921,drop)
        m.wall(0x777a7a,u+s*.536,a+2.626-drop,.149,1.921,.064)
      }
      m.wall(poured,s*(outer*.5+core*.5),a+2.745,.132,outer,.085)
    }
    if(!m.near){
      m.wall(soot,0,a+.672,.31,core,.859)
      glass(m,0,a+1.855,.129,core-.224,1.584)
      continue
    }
    m.box(0xaaa79c,0,a+.073,.419,core+.29,.219,.976,'b')
    m.box(soot,0,a+.951,.868,core,.091,.081,'bd')
    if(closed){
      panes(m,0,a+1.874,.854,core-.119,1.738,m.random()>.5?0x4b5e64:0x657579,4)
      m.wall(k%2?0x877b6b:0x7b7163,0,a+.559,.806,core-.134,.734)
    }else{
      panes(m,0,a+1.539,.142,core-.611,2.483,0x394c56,3)
      m.wall(0x2e3838,0,a+.525,.84,core-.045,.526)
      for(let j=-3;j<=3;j++)m.wall(0x848079,j*.579,a+.612,.887,.046,.659)
      if(m.random()>.744)drying(m,(k%3-1)*.827,a+.998,.923,k+i)
      else if((k+2*i+Number(b.address))%4===1)boxGarden(m,.914,a+.998,.925,k)
      else if(k%3===0){
        m.box(0x89634b,-.954,a+1.122,.442,1.449,.082,.702,'bd')
        for(const s of sides)m.wall(iron,-.954+.51*s,a+.685,.669,.053,.889)
      }
    }
    for(const s of sides)m.box(k%2?0x7d7162:0x73675e,s*core*.5,a+dy*.5,.419,.112,dy,.941,'btd')
  }
}
function wide(m,b,i,w,y,h,hand){
  const blank=4.827,span=w-blank,dy=(h-y)/16
  const edge=-hand*span*.5
  wall(m,w,y,h,0xa45440,0,9)
  m.wall(0x9e503b,edge,(h+y)*.5,.031,blank,h-y)
  m.at(hand*blank*.5,0,0,0,()=>{
    m.wall(0x494947,0,(h+y)*.5,.042,span,h-y)
    for(let k=0;k<16;k++){
      const a=y+k*dy
      if(!m.near){
        glass(m,0,a+1.889,.109,span-.1,1.812)
        m.wall(0xb7b6ae,0,a+.565,.306,span,.887)
        continue
      }
      m.box(0xb9b5ac,0,a+.091,.452,span+.065,.259,1.032,'b')
      const n=4,d=span/n
      for(let j=0;j<n;j++){
        const u=(j+.5-n*.5)*d,q=m.random(),open=q>.762
        const join=q<.312?0xcfcac0:q<.476?0x7a6e63:0xa8aaab
        panes(m,u,a+1.831,open?.131:.916,d-.093,1.861,q<.377?0x556670:0x475663,3,join)
        const tint=q>.703?0xb9b7ab:q<.194?0x827f80:0xc9c5ba
        m.wall(tint,u,a+.553,.964,d-.039,.737)
        if(q<.224){
          m.wall(0x9e9d97,u,a+2.206,.953,d-.132,1.059)
          m.wall(0xb9b9ae,u,a+1.656,.986,d-.127,.058)
        }
        if(open&&q>.894)drying(m,u,a+1.082,1.019,k+j)
        if(q>.378&&q<.481)blower(m,u+d*.317,a+.625,1.083)
        if(!open){
          m.wall(join,u,a+2.724,.987,d-.092,.068)
          m.wall(join,u-d*.5+.055,a+1.821,.989,.093,1.864)
          if(q<.184)for(let l=0;l<5;l++)m.wall(0x817d74,u,a+1.853+l*.171,.973,d-.144,.032)
          if(q>.532&&q<.627)boxGarden(m,u-.877,a+1.068,1.093,k+j+i)
        }
        if(j===2)m.box(iron,u-.5*d,a+1.611,.513,.089,2.849,.936,'btd')
      }
      m.wall(iron,0,a+.966,1.013,span,.081)
    }
    for(const s of sides)m.box(0x7d756d,s*span*.5,(y+h)*.5,.455,.126,h-y,.996,'btd')
  })
}

function plantDeck(m,b,h){
  const a=b.address
  const yaw=Math.atan2(b.p[2][1]-b.p[1][1],b.p[2][0]-b.p[1][0])+pi
  m.at(b.x,h,b.z,yaw,()=>{
    m.box(0x73716b,0,.574,0,9.631,1.195,8.742,'d')
    m.box(0xaba18e,0,1.197,0,9.853,.261,9.151,'d')
    const sign=a==='5'?'grand':a==='7'?'DONCAFE':a==='11'?'MAXI':''
    if(!sign){
      if(m.near){
        for(let j=-2;j<=2;j++){
          const x=3.175*j,d=2.814+1.047*((j+2)%3)
          m.rod(iron,[x,0,2.19],[x,d,2.19],.052,4)
          for(let k=0;k<3;k++)m.rod(soot,[x-.77,d-.354*k,2.19],[x+.77,d-.354*k,2.19],.026,3)
          if(j<2)m.rod(poured,[x,1.618,2.19],[x+3.175,2.491,2.19],.034,3)
        }
      }
      return
    }
    const length=sign==='grand'?12.933:sign==='MAXI'?9.787:16.246
    const center=sign==='DONCAFE'?3.414:4.415,alt=sign==='MAXI'?3.484:4.447
    if(sign!=='DONCAFE')m.box(sign==='grand'?0xaa2234:0xb7222d,0,center,5.399,length,alt,.263,'b')
    ink(m,sign,0,center,5.577,length-.577,sign==='DONCAFE'?2.333:2.684,0xf6ebd9,
      {far:true,lit:true,font:sign==='grand'?'serif':'bold',slant:sign==='grand'?0:.066,space:.054,depth:m.near?.091:0})
    for(const s of sides){
      m.box(iron,0,center+s*alt*.507,5.231,length+.149,.112,.191)
      m.box(soot,s*length*.386,center*.5,5.051,.16,center,.212,'bd')
    }
    if(!m.near)return
    // Galvanized display rack and rear stays. No solid billboard backing
    // behind the freestanding Doncafé letters.
    for(let j=-2;j<=2;j++){
      const x=j*.209*length
      m.rod(soot,[x,0,5.115],[x,center+alt*.5,5.115],.054,4)
      m.rod(iron,[x,.09,-1.158],[x,center+alt*.43,5.001],.074,4)
      if(j!==2)m.rod(poured,[x,center-alt*.443,5.089],[x+length*.209,center+alt*.474,5.08],.041,4)
    }
    if(sign!=='DONCAFE')m.at(0,center,5.211,pi,()=>{
      m.wall(sign==='grand'?0x922231:0x982a31,0,0,.065,length,alt)
      ink(m,sign,0,0,.088,length-.927,alt*.589,white,{font:sign==='grand'?'serif':'bold',lit:true})
    })
  })
}
function tower(m,b,k){
  const y=b.level+3.968,h=b.h-3.24
  roof(m,b,h+3.237)
  edges(m,b,(i,w,x)=>{
    podium(m,b,i,w,x,y)
    if((i===1||i===2)===(k%2===0))slim(m,b,i,w,y,h)
    else wide(m,b,i,w,y,h,i<2?1:-1)
    wall(m,w,h,b.h-.035,0x615e58)
    panes(m,0,h+1.364,.094,w-.148,2.143,0x464e53,m.near?Math.round(w/.729):2,0xa5a6a6)
    m.box(poured,0,h+.14,.324,w+.19,.338,.743,'b')
    m.box(0xa6a196,0,b.h-.446,.357,w+.624,.719,.951,'b')
    if(m.near)for(const s of sides)m.wall(0x706b64,s*w*.476,h+1.218,.208,.167,2.351)
  })
  plantDeck(m,b,b.h)
}

export function towers(m,x,z,ids,col){
  atSite(m,x,z,()=>{
    ids.forEach((id,row)=>tower(m,footprint(m,id),col+row))
  })
}
