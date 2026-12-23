// TC Piramida, Jurija Gagarina, and the corner of Gandijeva. Bake with
// node scripts/landmarks/bake.mjs blok-piramida. See blok.md for references.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {cos,sin,pi,tau} from './kit.mjs'
import {ground} from './ground.mjs'
import {board,marquee,rowOfShops,upperFloor,white,slate,black,steel} from './blok-kit.mjs'

const cx=-5815,cz=876,base=ground(cx,cz)+.115
const rotation=-pi/12,c=cos(rotation),s=sin(rotation)
const sites=[
  276983040,276985364,276986230,276986232,276986233,276986234,
  276986235,276986236,276996837,277209199,1505641918,509613861
]
const tile=JSON.parse(gunzipSync(readFileSync(new URL('../../public/map/b/-12_1.bg',import.meta.url))))
const roof=0x847f76,cream=0xd1c9b5,bronze=0x95634b,blue=0x285966
const pos=(raw,i)=>{
  const x=raw[2*i]*.1-12*512-cx,z=raw[2*i+1]*.1+512-cz
  return [c*x+s*z,-s*x+c*z]
}
function grade(m,x=0,z=.15){
  const [a,,b]=m.here([x,0,z])
  return ground(cx+a,cz+b)-base+.024
}

function skylight(m,r,h){
  m.box(slate,0,.284,0,2*r+.56,.612,2*r+.56,'d')
  m.at(0,.59,0,0,()=>{
    // The iron hips and glazing grid follow the slope in 3D. The sky
    // reflects in the four facets, and concealed strips light the rim.
    const top=[0,h,0]
    for(let side=0;side<4;side++)m.at(0,0,0,side*pi*.5,()=>{
      const point=(x,y)=>[x*r*(1-y),h*y,r*(1-y)]
      const n=m.near?8:1
      m.reflect(()=>{
        for(let j=0;j<n;j++){
          const a=j/n,b=(j+1)/n
          for(let i=0;i<n;i++){
            const l=2*i/n-1,u=2*(i+1)/n-1
            m.face(m.shade(0x52768a,.092),point(l,a),point(u,a),point(u,b),point(l,b))
          }
        }
      })
      m.rod(white,point(-1,0),top,.151,5)
      if(m.near){
        for(let i=1;i<8;i++){
          m.rod(steel,point(-1,i/8),point(1,i/8),.078,4)
          m.rod(white,point(i/4-1,0),top,i===4 ? .105 : .065,4)
        }
        m.box(white,0,.014,r,2*r+.24,.236,.307)
        m.lit(()=>m.wall(0xd8b679,0,-.184,r+.294,2*r-.176,.082))
      }
    })
    m.drum(steel,0,h-.035,0,.429,.407,4,.084,pi*.25)
  })
}

function riser(m){
  const steps=m.near?32:12,turn=3.713
  m.drum(cream,0,5.149,0,.687,10.39,m.near?18:8)
  const point=(i,r,y)=>{
    const a=tau*i/steps-pi*.5
    return [r*sin(a),i*turn/steps+y,r*cos(a)]
  }
  for(let i=0;i<steps*2;i++){
    const h=turn/steps,a=(r,y=0)=>point(i,r,y),b=(r,y=0)=>point(i+1,r,y-h)
    m.face(0xc5bca3,a(.62,h),a(2.634,h),b(2.634,h),b(.62,h))
    m.face(white,a(2.634,-.263),b(2.634,-.263),b(2.634,h),a(2.634,h))
    m.face(steel,b(.62,-.263),b(2.634,-.263),a(2.634,-.263),a(.62,-.263))
    if(!m.near)continue
    m.face(white,a(.62,-.265),a(2.63,-.265),a(2.63,h),a(.62,h))
    if(i%steps>1&&i%steps<steps-2){
      if(i%2===0)m.rod(white,a(2.563,.065),a(2.563,1.188),.042,4)
      m.rod(white,a(2.563,1.179),b(2.563,1.179+h),.058,4)
      m.rod(steel,a(2.563,.706),b(2.563,.706+h),.029,4)
    }
    if(i%3!==0)m.lit(()=>m.face(0xe5bc86,a(2.662,-.118),b(2.662,h-.118),b(2.662,h-.06),a(2.662,-.06)))
  }
}

// Only open the long street edges. Short connecting walls and OSM notches
// keep the full foundation, including the neighbouring corner kiosks.
const displayBays=new Map([
  [276985364,[2,6,10,11]],
  [276986233,[0,3]],[276986234,[0,2,4]],[276986235,[0,2,4]],[276986236,[0,2,4]],
  [276996837,[0,6,15]],[509613861,[0,2,4,5,6]]
])
function reveal(m,id,i){
  return m.near&&displayBays.get(id)?.includes(i) ? .827 : 0
}
const portalWidth=13.7,depth=6.76
function inset(p){
  // Reveal the stair without opening a shortcut through the collision ring.
  const [x,z]=p[4],[u,v]=p[5],d=Math.hypot(x-u,z-v)
  const edge=(side,t)=>[(x+u)*.5+side*portalWidth*(u-x)/d*.5-(v-z)/d*t,
    (z+v)*.5+side*portalWidth*(v-z)/d*.5+(u-x)/d*t]
  return [...p.slice(0,5),edge(-1,0),edge(-1,depth),edge(1,depth),edge(1,0),...p.slice(5)]
}
function entrance(m,h){
  const w=portalWidth,y=grade(m),x=w/2
  m.box(steel,0,y-.115,-depth*.5+.057,w,.359,depth+.304)
  m.reflect(()=>m.wall(0x293d45,0,5.41,.107-depth,w-.34,10.808))
  m.box(white,0,h-.713,-depth*.5+.213,w+.24,1.487,depth+.534)
  for(const side of [-1,1])m.box(cream,side*(x-.209),5.067,.047,.525,10.731,.966)
  m.at(-.603,y+.123,-3.206,0,()=>riser(m))
  for(let k=1;k<=2;k++){
    const floor=y+k*3.713
    m.box(cream,0,floor,-depth+.428,w-.15,.352,.856)
    m.box(cream,-3.003,floor,-3.206,.732,.301,1.692)
    m.lit(()=>m.wall(0xffedbf,0,floor-.222,-depth+.867,w-.546,.079))
    if(!m.near)continue
    for(const side of [-1,1]){
      m.box(white,4.937*side,floor,-3.397,3.573,.355,6.598)
      m.box(white,4.937*side,floor+1.03,-.107,3.547,.078,.082)
      for(let i=0;i<9;i++)m.box(steel,4.937*side+(i-4)*.424,floor+.491,-.114,.035,1.074,.04)
    }
  }
  if(m.near){
    for(let i=-3;i<=3;i++){
      m.box(white,i*1.892,5.062,-depth+.248,.146,10.008,.271,'btd')
      for(let k=0;k<3;k++){
        const y0=y+k*3.713+2.357
        m.lit(()=>m.wall([0xd6cab0,0xc6d3d1,0xcead89][(i+k+3)%3],i*1.892+.889,y0,-depth+.277,1.583,.125))
      }
    }
    board(m,'LOKALI',3.172,6.724,-depth+.397,5.287,.916,0x6d3437,0xf6ddb9)
    board(m,'BUTICI',-3.91,6.724,-depth+.397,4.716,.916,blue,0xf6ddb9)
  }
  // The glazed entry remains closed at pavement level.
  m.box(slate,0,y+.202,.074,w-.468,.234,.224)
  m.box(white,0,y+2.829,.074,w-.468,.165,.209)
  for(let i=-3;i<=3;i++){
    m.box(steel,i*1.716,y+1.504,.046,.085,2.63,.126)
    if(m.near)m.wall(0xc18d50,i*1.716+.31,y+1.338,.154,.046,.533)
  }
  if(m.near){
    for(let i=-3;i<3;i++){
      m.wall(0xe1c08f,(i+.5)*1.716,y+1.571,.128,1.505,.053)
      m.lit(()=>m.wall(0xf0e8c9,(i+.5)*1.716,y+2.697,.136,1.334,.058))
    }
    board(m,'ULAZ',0,3.021,.133,3.796,.557,blue,white)
  }
  marquee(m,0,h-.333,.507,16.847)
}

function gallery(m,w,y){
  m.box(cream,0,y,.352,w,.23,1.49)
  if(!m.near)return
  for(const h of [.585,1.14])m.box(h>1?white:steel,0,y+h,1.037,w,.069,.063)
  const n=Math.ceil(w/1.65)
  for(let i=0;i<=n;i++){
    const x=(w-.142)*(i/n-.5)
    m.box(white,x,y+.586,1.035,.05,1.117,.061,'btd')
    if(i%3===0&&i<n){
      m.rod(steel,[x,y-.689,.082],[x,y-.083,1.01],.046,4)
      m.lit(()=>m.wall(0xf4d59c,x+.716,y-.125,1.099,1.176,.073))
    }
  }
}

function roofUnit(m,x,y,z,w){
  m.at(x,y,z,0,()=>{
    m.box(0x837f74,0,.75,0,w,1.5,3.01,'d')
    m.box(steel,0,1.447,0,w+.264,.174,3.253,'d')
    if(!m.near)return
    for(const side of [0,pi])m.at(0,0,0,side,()=>{
      m.wall(slate,0,.811,1.534,w-.533,.851)
      for(let i=0;i<6;i++)m.wall(steel,0,.445+i*.143,1.551,w-.651,.038)
    })
    for(const u of [-.237,.237]){
      m.drum(black,w*u,1.638,0,.784,.23,10)
      m.drum(steel,w*u,1.79,0,.286,.118,9)
      for(let i=0;i<4;i++)m.at(w*u,1.769,0,i*pi*.25,()=>m.box(steel,0,0,0,1.602,.037,.033,'d'))
    }
    m.box(steel,w*.703,.436,.077,w*.408,.655,1.134,'d')
    m.box(steel,w*.887,.231,.077,.457,.466,1.132,'d')
  })
}

function streetRoof(m,x,z,w,d,h){
  m.at(x,h,z,0,()=>{
    m.gable(slate,0,0,d*.5,w,.864,d,0x676d69)
    if(m.near){
      for(let i=0;i<Math.floor(w);i++){
        const u=i+.166-w*.5,y=(1-2*Math.abs(u)/w)*.864
        m.box(steel,u,y+.014,0,.045,.065,d,'d')
      }
      for(const side of [-1,1]){
        m.box(steel,side*w*.502,.063,0,.119,.216,d)
        m.box(white,side*w*.251,.438,d*.5+.049,w*.035,.703,.07,'b')
      }
    }
  })
}

function title(m,x,y,z,w){
  for(const side of [-1,1])m.box(steel,x+w*.373*side,y+.831,z-.178,.154,1.759,.237)
  marquee(m,x,y+w*.078+.381,z,w)
}

function front(m,b,p,i){
  const [id,floors,height,,,,,shops=[]]=b
  const h=Math.max(3.91,height*.1)
  const a=p[i],q=p[(i+1)%p.length]
  const dx=q[0]-a[0],dz=q[1]-a[1],w=Math.hypot(dx,dz)
  const tenants=shops.filter(v=>v[0]===i),seed=id%1000+17*i
  if(id===276986233&&i===0&&m.near)tenants.push([0,500,5,'','restaurant'])
  const south=id===276983040,middle=id===276985364,corner=id===509613861
  const isPortal=south&&i===4
  const col=corner?bronze:floors>1?white:slate
  // OSM rings face inward along +Z. Reverse the local edge and tenant order.
  m.at((a[0]+q[0])*.5,0,(a[1]+q[1])*.5,Math.atan2(dz,dx)+pi,()=>{
    if(m.near)m.box(col,0,h+.033,.011,w+.061,.243,.406,'b')
    else if(w>6)m.wall(col,0,h+.033,.126,w+.061,.243)
    if(w<2.77)return
    const units=(width,rows,start)=>{
      if(rows.length||width>4.1){
        const recess=reveal(m,id,i)
        rowOfShops(m,width,x=>grade(m,x),rows,start,recess)
        if(recess){
          // A dark continuous backing catches the gaps between stepped sills.
          m.wall(slate,0,.411,-recess-.023,width,5.071)
          for(const side of [-1,1])m.box(cream,side*(width*.5-.07),1.253,-.422,.139,3.706,.874,'btd')
        }
      }
      if(floors>1){
        upperFloor(m,width,5.609,start)
        if(floors>2)upperFloor(m,width,9.156,start+5)
      }
    }
    if(isPortal){
      const span=(w-portalWidth)*.5
      for(const side of [-1,1])m.at((span+portalWidth)*.5*side,0,0,0,()=>{
        // The clustered south-block shops sit to the west of the stair.
        units(span,side>0?tenants.map(t=>[t[0],Math.min(990,t[1]*2.58),...t.slice(2)]):[],seed+side)
        gallery(m,span,7.234)
      })
      entrance(m,h)
      return
    }
    units(w,tenants,seed)
    if(floors>1&&w>5.7){
      if((south&&i<10)||(middle&&[6,10,11,33].includes(i)))gallery(m,w,south?7.244:3.965)
      if(m.near){
        m.box(col,0,3.932,.207,w,.212,.631,'b')
        m.box(steel,0,h-.228,.103,w,.047,.35,'b')
        if(corner){
          const count=Math.ceil(w/6.7)
          for(let i=0;i<=count;i++){
            m.box(cream,(i/count-.5)*(w-.606),5.79,.257,.444,3.992,.804,'b')
          }
          m.box(bronze,0,7.526,.347,w+.094,.218,.895,'b')
        }
      }
    }
    if(floors===1&&m.near){
      m.box(steel,0,h-.167,.278,w,.135,.682,'b')
      if(w>6.7){
        m.rod(slate,[-w/2+.067,h-.23,.207],[-w/2+.084,grade(m),.092],.07,5)
        m.lit(()=>m.wall(0xb9976f,0,h-.235,.619,w-.916,.058))
      }
    }
    if(middle&&i===8)title(m,0,h,.187,17.78)
    if(south&&i===9)title(m,0,h,-.208,15.82)
    if(south&&i===28)board(m,'PASSPORT GARNI',0,h-.652,.559,14.478,1.213,slate,0xead7a8)
    if(id===276986233&&i===0){
      board(m,'WALTER',0,3.517,.47,w-.205,1.052,black,0xe7cea2)
      m.lit(()=>m.wall(0xbb3c30,0,3.042,.578,w-.467,.078))
      if(m.near)board(m,'CEVAPI',0,2.535,.65,4.091,.511,0x8e3528,white)
    }
    if(corner&&i===5){
      board(m,'GANDIJEVA 148A',w*.398,7.824,.984,11.127,.958,blue,white)
      if(m.near){
        // A row of triangular metal visors over the units facing the taxi stop.
        const n=9
        for(let j=0;j<n;j++){
          const x=(w/n)*(j+.5)-w*.5
          m.gable(slate,x,3.872,1.29,w/n-.06,.619,1.294,0x8d5b4a)
          m.box(white,x,3.864,1.279,w/n-.034,.096,.147,'b')
          m.lit(()=>m.wall(0xe0c798,x,3.768,1.208,3.351,.065))
        }
      }
    }
    if(id===276996837&&i===0)title(m,1.422,h,-.344,14.6)
  })
}

export default function build(m){
  m.at(0,0,0,rotation,()=>{
    for(const id of sites){
      const b=tile.find(t=>t[0]===id)
      if(!b||!Number.isFinite(b[5][0]))throw Error('Missing flat Piramida ring '+id)
      const p=Array.from({length:b[5].length*.5},(_,i)=>pos(b[5],i))
      const brick=id===276985364||id===509613861||id===276986233
      const h=Math.max(3.91,b[2]*.1)
      const ring=id===276983040?inset(p):p
      // Separate asphalt roofs from both fired brick and pale stone walls.
      m.plan(roof,ring,h-.033,h)
      m.dressed(()=>ring.forEach(([x,z],i)=>{
        const [u,v]=ring[(i+1)%ring.length]
        const bottom=reveal(m,id,i)?2.837:-2.177
        m.face(brick?0xd29b7b:cream,[u,bottom,v],[x,bottom,z],[x,h-.033,z],[u,h-.033,v])
      }),brick?6:9)
      for(let k=0;k<p.length;k++)front(m,b,p,k)
    }
    m.at(-6,11.5,44,0,()=>skylight(m,12.53,10.12))
    streetRoof(m,-43.454,-48.403,11.921,14.584,4)
    streetRoof(m,-10.751,-49.112,23.942,9.126,4)
    streetRoof(m,42.312,-49.214,25.346,9.318,4)
    streetRoof(m,96.652,-48.985,24.21,8.228,3.91)
    for(const args of [
      [-62,11.5,32,7.9],[-60,11.5,62,5.7],[43,11.5,41,8.3],
      [-68,8,-22,7.4],[-24,8,-23,6.7],[44,8,-23,8.5],[52,8,-1.7,5.2],
      [100,8.2,-20,6.939],[105,8.1,75,7.2],[112,8.1,98,6.86]
    ])roofUnit(m,...args)
  })
}
