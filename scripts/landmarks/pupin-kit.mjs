// Measured building runs along Bulevar umetnosti. Distances are metres.
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {pi,cos,tint} from './kit.mjs'
import {ground} from './ground.mjs'
import {ink} from './inscriptions.mjs'
import {goods,interior} from './pupin-vitrine.mjs'
export {interior}

const records=new Map()
for(const ix of [-7,-8])for(const iz of [-3,-2]){
  const data=JSON.parse(gunzipSync(readFileSync(new URL(`../../public/map/b/${ix}_${iz}.bg`,import.meta.url))))
  for(const [id,floors,height,,,r,address,shops,,,doors]of data){
    if(!Number.isFinite(r[0]))continue
    const p=Array.from({length:r.length*.5},(_,i)=>[512*ix+.1*r[i*2],512*iz+.1*r[i*2+1]])
    records.set(id,{id,p,floors,height:.1*height,address,shops:shops||[],doors:doors||[]})
  }
}
export const bone=0xdddace,shell=0xbdb9ac,grey=0x95988f,frame=0x525c61,slate=0x343e47
export const white=0xf2ead7,cobalt=0x254c84,red=0xa43034,black=0x22252a
export const sides=[-1,1]

export function atSite(m,cx,cz,fn){
  m.ref=[cx,ground(cx,cz)+.115,cz]
  m.at(-cx,0,-cz,0,fn)
}
export function heightAt(m,x=0,z=.16){
  const [cx,cy,cz]=m.ref,[u,y,v]=m.here([x,0,z])
  return ground(cx+u,cz+v)-cy-y+.048
}
export function record(m,id){
  const b=records.get(id)
  if(!b)throw Error('Missing mapped footprint '+id)
  const grades=b.p.map(([x,z])=>heightAt(m,x,z))
  const low=Math.min(...grades),high=Math.max(...grades),level=(low+high)*.5
  return {...b,level,low,high,h:level+b.height}
}
export function edges(m,b,fn){
  for(let i=0;i<b.p.length;i++){
    const [x,z]=b.p[i],[u,v]=b.p[(i+1)%b.p.length]
    const w=Math.hypot(u-x,v-z),yaw=Math.atan2(v-z,u-x)+pi
    m.at((x+u)*.5,0,(z+v)*.5,yaw,()=>fn(i,w,((b.doors.find(s=>s[0]===i)?.[1]??500)*-.001+.5)*w))
  }
}
export function roof(m,b,h=b.h){
  m.plan(0x787e7e,b.p,h-.075,h)
}
export function wall(m,w,y0,y1,col=bone,d=0,kind=9){
  const draw=()=>m.wall(col,0,(y1+y0)*.5,d,w,y1-y0)
  if(kind)m.dressed(draw,kind)
  else draw()
}
export function glass(m,x,y,z,w,h,col=0x4a6269){
  m.reflect(()=>m.wall(col,x,y,z,w,h))
}
export function label(m,text,x,y,z,w,h,col=slate,letter=white,far=false){
  if(col)m.box(col,x,y,z,w,h,.105,'b')
  if((!far&&!m.near)||!text)return
  ink(m,text,x,y,z+.081,w*.915,h*.607,letter,{lit:letter>=0xb0aaa8,far})
}

export function doors(m,x,y,z,w,h){
  m.at(x,y,z,0,()=>{
    m.box(frame,0,h*.5,-.061,w,h,.159,'b')
    glass(m,0,h*.5,.041,w-.135,h-.126,0x3a5155)
    if(!m.near)return
    for(const u of [-.25,0,.25])m.wall(grey,u*w,h*.49,.069,.068,h*.947)
    m.wall(bone,0,h*.817,.073,w-.043,.054)
    m.wall(grey,0,h*.383,.067,w-.071,.044)
    m.lit(()=>m.wall(0xffdda6,0,h*.925,.084,w*.84,.062))
    for(const s of sides)m.wall(white,s*.126,1.155,.095,.042,.583)
  })
}

export function awning(m,x,y,z,w,colour,d=1.025){
  m.at(x,y,z,0,()=>{
    const n=Math.max(4,2*Math.floor(w/.772))
    for(let i=0;i<n;i++){
      const l=w*(i/n-.5),r=l+w/n
      const col=i%2===0?colour:bone
      m.face(col,[l,-.521,d],[r,-.521,d],[r,0,0],[l,0,0])
      m.wall(tint(col,.885),(l+r)*.5,-.619,d,r-l,.201)
    }
    for(const s of sides)m.rod(frame,[s*w*.477,-.828,0],[s*w*.477,-.499,d],.025,4)
  })
}
export function shop(m,x,w,name,paint,ink=white,kind='retail',seed=3){
  m.at(x,heightAt(m,x),0,0,()=>{
    glass(m,0,1.514,.099,w-.206,2.79,0x33434e)
    if(!m.near){
      m.wall(paint,0,3.199,.169,w-.093,.613)
      return
    }
    const bay=Math.max(2,Math.round(w/2.331)),pitch=(w-.26)/bay,door=seed%bay
    const front=.346
    for(let i=0;i<bay;i++){
      const p=(i+.5-bay*.5)*pitch
      m.box(slate,p-pitch*.5,1.532,front-.095,.092,2.909,.215,'btd')
      if(i===door){doors(m,p,.087,front,pitch-.089,2.723);continue}
      m.lit(()=>m.wall(0xf7cd91,p,2.553,.166,pitch-.326,.059))
      if(kind==='cafe'){
        goods(m,p,pitch,name,kind,seed+i,i)
        m.wall(slate,p,2.38,.245,.025,.669)
        m.drum(0x9b552f,p,2.107,.223,.226,.24,8,.12)
        m.lit(()=>m.drum(0xffc17d,p,1.997,.232,.157,.063,7))
      }else if(kind==='bank'){
        m.wall(0x75858a,p,.684,.136,pitch-.071,.961)
        if(i===0||i===door+1){
          m.box(slate,p,1.08,.204,.862,1.862,.206,'b')
          m.wall(grey,p,1.276,.336,.671,1.037)
          m.lit(()=>m.wall(0x75c2cf,p,1.436,.353,.453,.34))
          m.wall(black,p,.88,.356,.416,.047)
        }
        else interior(m,p,0,.149,pitch-.17,i+seed,'lobby')
      }else goods(m,p,pitch,name,kind,seed+i,i)
    }
    m.wall(grey,0,.11,.384,w,.19)
    m.wall(grey,0,2.329,.39,w-.21,.046)
    m.box(slate,0,2.833,.227,w,.15,.73,'b')
    label(m,name,0,3.224,.25,w-.176,.707,paint,ink)
    if(kind==='cafe'||seed%5===0)awning(m,0,2.834,.308,w-.208,paint,.915)
  })
}
export function ac(m,x,y,z){
  m.box(0xbab8ae,x,y,z,.833,.564,.431,'b')
  m.wall(0x5b6766,x-.105,y,z+.233,.391,.4)
  for(let i=0;i<4;i++)m.wall(0xbebdb4,x-.108,y-.145+i*.097,z+.258,.387,.031)
  m.wall(0x36527a,x+.254,y+.108,z+.246,.121,.062)
}
export function plant(m,x,y,z,a,width){
  m.at(x,y,z,a,()=>{
    m.box(0x777c7c,0,.693,0,width,1.488,width*.443,'d')
    m.box(0x949892,0,1.404,0,width+.255,.186,width*.443+.247,'d')
    if(!m.near)return
    const n=Math.max(2,Math.floor(width/2.35))
    for(let i=0;i<n;i++){
      const p=((i+.5)/n-.5)*width
      m.drum(slate,p,1.58,0,.816,.211,9)
      m.drum(grey,p,1.675,0,.203,.107,7)
      for(let j=0;j<3;j++)m.at(p,1.706,0,j*pi/3,()=>m.box(grey,0,0,0,1.567,.034,.052,'d'))
    }
    for(const u of [0,pi])m.at(0,.671,width*.255*cos(u),u,()=>{
      m.wall(frame,0,0,-width*.024,width-.57,1.014)
      for(let j=-2;j<3;j++)m.wall(grey,0,j*.188,-width*.022,width-.673,.042)
    })
  })
}
export function slab(m,w,x0,y0,z0,h,d,color=bone){
  m.box(color,x0,y0,z0,w,h,d,'b')
}
export function grilles(m,x,y,z,w,h,col,n){
  for(let i=0;i<n;i++)m.wall(col,x,y+(i/(n-1)-.5)*h,z,w,.053)
}

// Glazing is opaque in the landmark renderer. Put the counter, lamps and
// interior fittings between the reflective backing and its outer framing.
export function diner(m,x,w,h=2.718,seed=1){
  if(!m.near)return
  m.at(x,heightAt(m,x),.221,0,()=>{
    const n=Math.max(1,Math.round(w/2.524)),pitch=w/n
    m.wall(0x55443c,0,.625,.027,w,1.142)
    for(let i=0;i<n;i++){
      const p=(i+.5-n*.5)*pitch
      const y=h-.826+.043*((i*7+seed)%4)
      const timber=[0x94674d,0x886749,0x8b5a36][(i+seed)%3]
      m.wall(0x734534,p,.45,.057,pitch-.028,.714)
      m.wall(timber,p,1.061,.094,pitch-.086,.092)
      if(seed%2===0||Math.abs(p)<w*.209){
        m.drum(timber,p,.778,.294,.289,.071,8)
        m.box(black,p,.477,.284,.064,.567,.061,'btd')
        m.box(frame,p,.222,.311,.325,.063,.159,'bd')
        for(const s of sides){
          const u=p+s*Math.min(pitch*.246,.598)
          m.at(u,0,.318,s*.228,()=>{
            for(const q of sides)m.box(black,q*.175,.391,0,.041,.446,.047,'btd')
            m.box(timber,0,.585,0,.45,.099,.266,'bd')
            m.box(black,s*.165,.815,0,.034,.413,.052,'btd')
            m.box(timber,s*.165,.931,0,.066,.225,.234,'b')
          })
          m.drum(white,p+.148*s,.864,.358,.058,.128,5,.064)
        }
      }
      m.wall(0x392d29,p,y+(h-y)*.5,.136,.044,h-y)
      m.drum(0x884631,p,y,.129,.221,.236,7,.099)
      m.lit(()=>m.wall(0xffba74,p,y-.127,.298,.337,.081))
      for(let k=0;k<4;k++){
        const u=p+(k-1.5)*pitch*.103,height=.159+.035*((k+i*3)%4)
        m.wall([0x535b49,0xc79547,0x7a3926,0xb5af92][(i+seed+k)%4],u,1.101+height*.5,.107,.086,height)
      }
      m.box(black,p-pitch*.5,h*.5,.151,.095,h,.197,'btd')
    }
    m.box(slate,0,h-.096,.168,w,.222,.288,'b')
    m.box(frame,0,h-.439,.137,w,.08,.126,'b')
    m.box(slate,0,.116,.145,w,.225,.275,'bd')
    // Brushed steel guard rail with occasional narrow window planters.
    for(const t of [.398,.948])m.box(frame,0,t,.468,w,.054,.049)
    for(let j=0;j<=n;j++)m.box(slate,w*(.5-j/n),.48,.471,.058,.997,.055)
    if(seed%2!==0){
      for(const s of sides){
        const u=w*.327*s
        m.box(0x535047,u,.34,.372,w*.204,.69,.401,'bd')
        m.box(0x37493a,u,.867,.405,w*.198,.549,.379,'bd')
        for(let k=0;k<5;k++)m.drum(k%2?0x58643e:0x516145,u+w*.037*(k-2),1.094+.047*(k%3),.395,.182,.343,5,.144)
      }
    }
  })
}

export function display(m,x,w,z,seed){
  if(!m.near)return
  m.at(x,heightAt(m,x),z,0,()=>{
    const h=2.378,base=.335,slot=w/2,creamTint=0xede1c9
    for(const s of sides){
      const u=s*slot*.533
      const colour=[0xa36c43,0x44394c,0x5d7d77,0x8a4d40,0x3d5a79][(seed+(s+1))%5]
      m.box(0x282d33,u,base+.5*h,0,slot-.16,h,.154,'b')
      m.wall(colour,u,base+.5*h,.099,slot-.286,h-.112)
      const t=(seed+(s===1?1:0))%4,wide=slot*.706
      // Printed shop-window art, composed from silhouettes and real lettering.
      if(t===0){
        const r=Math.min(.327,wide*.326)
        m.wall(0xece2c8,u,base+1.052,.159,r*1.67,.417)
        m.wall(0x47352f,u,base+1.266,.171,r*1.667,.049)
        m.wall(creamTint,u,base+.793,.159,r*2.191,.048)
        m.arch(0xe4d1b8,u+r*.762,base+1.062,.151,r*.494,.093,.037,.038,8,0,-Math.PI*.5,Math.PI*.5)
      }else if(t===1){
        const w=Math.min(.37,wide*.327)
        m.face(0xe29269,[u-w,base+.855,.141],[u+w,base+.855,.141],
          [u+w*.293,base+1.379,.141],[u-w*.293,base+1.379,.141])
        m.wall(0xdac28c,u,base+1.422,.146,w*.689,.237)
        m.wall(white,u,base+.778,.168,wide*.882,.073)
      }else if(t===2){
        m.wall(0x4a5657,u,base+1.12,.151,wide*.514,.868)
        m.wall(0xa9c8c8,u,base+1.146,.165,wide*.457,.721)
        m.wall(white,u,base+.745,.176,.077,.031)
      }else{
        const hw=wide*.41
        m.face(0xdec583,[u-hw,base+.721,.151],[u+hw,base+.721,.151],[u+hw*.829,base+1.354,.151],[u-hw*.829,base+1.354,.151])
        m.arch(white,u,base+1.331,.165,hw*.519,.163,.041,.031,9)
        m.wall(0x916548,u,base+1.111,.176,hw*.916,.07)
      }
      ink(m,['KAFA','MODA','TEHNO','IZLOG'][t],u,base+1.843,.155,slot*.611,.181,white,{lit:false})
      m.wall(creamTint,u,base+.462,.164,slot*.368,.037)
      m.lit(()=>m.wall(0xf4e0bc,u,base+h-.136,.146,slot*.693,.052))
    }
  })
}
