// Bulevar kralja Aleksandra 18. Front elevation in metres, yaw from
// OSM 393244051. The rounded corner above the café has a 7.323 m radius.
import {sin,cos,pi,range,tint,lerp,mix} from './kit.mjs'
import {directions,terrace,glazingBar,plate,roofBox} from './bulevar-detail.mjs'
import {sign} from './lettering.mjs'

const graphite=0x4a4b53,stone=0x747271,steel=0x404448
const sash=0x242732,store=0x3d4041
const cx=18.793,cz=-11.123,r=7.323,other=-6.164
const start=7.72,step=3.41,top=start+step*7
const pt=(angle,y,offset=0)=>[cx+(r+offset)*sin(angle),y,cz+(r+offset)*cos(angle)]

// Curtain wall with two rows of glazing to each occupied floor. The broader
// strip sits behind the crosswise intermediate sash at alternating levels.
function curtain(m){
  const straight=18,curve=m.near?17:10
  const side=(c,y,d)=>[c[0]+d*c[2],y,c[1]+d*c[3]]
  let count=0
  function section(a,b){
    const wa=(y,d)=>side(a,y,d),wb=(y,d)=>side(b,y,d)
    const panel=(col,y,h,d,dy=0)=>m.face(col,wa(y,d),wb(y,d),wb(y+h,d+dy),wa(y+h,d+dy))
    const seam=(y,d,o)=>[a[0]+a[2]*d+a[3]*o,y,a[1]+a[3]*d-a[2]*o]
    const i=count++
    // Continuous glazing at a distance keeps a clean outline in the skyline.
    if(!m.near){
      m.reflect(()=>panel(mix(0x40566b,0x87a9c6,.37+.18*sin(i*.5)),start,top-start,0))
      for(let j=0;j<8;j++)panel(steel,start+j*step,.105,.046)
    }else{
      const above=top+.9
      for(let j=0;j<7;j++){
        const y=start+j*step
        const vent=i<42&&(j===5&&i%5===2||j===3&&i%9===1||j===1&&i%10===0)
        const c=m.shade(mix(0x435f7b,0x8fb5d6,.34+j*.071+.102*cos(i*.28+1.36)),.04)
        m.reflect(()=>{
          panel(tint(c,.94),y,1.388,0)
          panel(c,y+1.388,step-1.388,0)
          panel(tint(c,.81),y+1.39,.246,.014)
        })
        for(const [u,h] of [[y,.128],[y+1.356,.071],[y+1.69,.048],[y+step-.38,.032]])panel(sash,u,h,.048)
        if(vent){
          panel(0x17222c,y+1.73,1.27,.058)
          m.reflect(()=>panel(tint(c,1.17),y+1.95,1.09,.423,-.348))
          for(const p of [wa,wb])m.rod(sash,p(y+1.96,.42),p(y+3.05,.078),.043,4)
          m.rod(sash,wa(y+1.975,.423),wb(y+1.975,.423),.052,4)
        }
        if(j<5&&i%5===j){
          const l=wa(y+2.4,.034),h=wb(y+2.69,.034)
          const p=(t,off)=>[lerp(l[0],h[0],t),lerp(l[1],h[1],t)+off,lerp(l[2],h[2],t)]
          m.lit(()=>m.face(0xc9d3da,p(.25,0),p(.67,0),p(.67,.033),p(.25,.033)))
        }
      }
      m.face(sash,seam(start,.056,-.034),seam(start,.056,.034),seam(above,.056,.034),seam(above,.056,-.034))
      m.reflect(()=>panel(0x7894aa,top,.9,0))
      for(const [u,d] of [[top,0],[above,0],[above,.521]])m.rod(steel,wa(u,d),wb(u,d),d?.036:.055,4)
      m.rod(steel,wa(above,0),wa(above,.52),.032,4)
      if(i<straight+curve)for(const j of [1,3,5])m.rod(steel,wa(start+j*step+.078,.08),wb(start+j*step+.078,.08),.061,4)
    }
    m.tri(0x5c5f63,[0,top+.095,cz],wa(top+.095,0),wb(top+.095,0))
    m.tri(0xc6c4b5,[0,start,cz],wb(start,0),wa(start,0))
  }
  for(const s of [1,-1]){
    for(let i=0;i<straight;i++){
      const a=lerp(other,cx,i/straight),b=lerp(other,cx,(i+1)/straight)
      section([s>0?a:b,cz+s*r,0,s],[s>0?b:a,cz+s*r,0,s])
    }
    const vertex=i=>{
      const a=i*pi/curve
      return [(s>0?cx:other)+s*r*sin(a),cz+s*r*cos(a),s*sin(a),s*cos(a)]
    }
    for(let i=0;i<curve;i++)section(vertex(i),vertex(i+1))
  }
  roofBox(m,5.05,top+.076,-11.1,19.4,5.28,1.659,0x65666a)
  if(m.near){
    range(4,-1,10,u=>m.box(0x98999a,u,top+2.026,-11.31,2.55,.473,2.11))
    for(const x of [1,9.5])m.drum(0x6f7171,x,top+2.8,-12,.04,2.7,5)
  }
}

// Recessed dark panels, high continuous stripe on the fourth level and
// staggered stone blade piers along the two wings.
function wing(m,w,h,rows,n,startRow=0){
  const pitch=w/n, height=3.41
  const end=h+rows*height
  m.box(graphite,0,(h+end)/2,-.119,w,rows*height,.24,'b')
  for(let j=0;j<rows;j++){
    const y=h+height*j+height*.44
    const ribbon=startRow+j===3
    if(ribbon)m.reflect(()=>m.wall(0x4d6177,0,y,.036,w-.246,2.433))
    for(let i=0;i<n;i++){
      const x=(i+.5)*pitch-w*.5
      const glass=m.shade(j+startRow>=3?0x496986:0x425761,.19)
      if(!ribbon)m.reflect(()=>m.wall(glass,x,y,.033,pitch-.405,2.32))
      if(!m.near)continue
      const side=-pitch*.5
      if(!ribbon){
        m.box(m.shade(stone,.08),x+side+.17,y+.164,.117,pitch*.26,height,.282,'btd')
        m.box(sash,x-pitch*.261,y+.14,.095,pitch*.061,height-.19,.231,'b')
      }
      for(const s of directions)m.box(steel,x+pitch*.34*s,y,.075,.067,2.342,.156,'btd')
      m.box(steel,x+pitch*.118,y,.09,.044,2.337,.157,'btd')
      m.wall(sash,x,y-.71,.083,pitch-.29,.066)
      if(ribbon)m.wall(0x5b6a78,x,y-.898,.044,pitch-.194,.298)
      if(i%3===1&&j%2===1)m.lit(()=>m.wall(0x96876a,x+.44,y+.847,.102,.51,.036))
      m.wall(0x202329,x,y-1.227,.018,pitch,.064)
    }
  }
  m.box(stone,w*.5-.208,(h+end)/2,.098,.413,rows*height,.23,'btd')
  m.box(steel,0,h+.023,.119,w,.164,.17,'b')
  m.box(stone,0,end-.322,.14,w,.644,.299,'b')
  if(!m.near)return
  m.box(0x959896,0,end+.047,.07,w+.076,.072,.462,'b')
  m.box(0x909699,0,end+.246,.601,w,.061,.041,'b')
  range(n*2+1,-w/2,w/2,u=>m.rod(0x969990,[u,end+.036,.05],[u,end+.242,.615],.029,4))
  for(let i=0;i<n;i++)m.box(sash,(i+.5)*pitch-w/2,end-.607,.379,.155,.127,.2)
}

function poster(m,x,y,z,w,h,color){
  m.wall(0x181919,x,y,z,w,h)
  m.lit(()=>m.wall(color,x,y,z+.015,w-.083,h-.087))
  m.lit(()=>m.rod(0xf3ecce,[x,y+.069,z+.02],[x,y+.069,z+.046],w*.211,12,w*.217,true))
  for(let i=0;i<3;i++)m.wall(0xc6b890,x,y-h*.309+i*.052,z+.042,w*(i===0?.32:.58),.023)
}

// Small stylized coffee medallion. Lettering is modelled as independent strokes.
function medallion(m,x,y,z,r){
  m.lit(()=>{
    m.rod(0xf1ede3,[x,y,z],[x,y,z+.051],r,23,r,true)
    m.rod(0x006744,[x,y,z+.054],[x,y,z+.074],r*.93,23,r*.93,true)
    m.rod(0xf9fbeb,[x,y+r*.149,z+.08],[x,y+r*.149,z+.095],r*.225,12,r*.225,true)
    for(const s of directions){
      for(let j=0;j<3;j++){
        const base=[x+s*(.32+j*.155)*r,y-.57*r+j*.083*r,z+.095]
        m.rod(0xf9f9eb,base,[base[0]+s*.106*r,base[1]+.499*r,z+.095],.045*r,4)
        m.rod(0xf9f9eb,[base[0]+s*.106*r,base[1]+.499*r,z+.095],[base[0]-.033*s*r,base[1]+.88*r,z+.095],.045*r,4)
      }
      m.tri(0xfcfcf1,[x-.101*r,y+.464*r,z+.1],[x+.116*r,y+.464*r,z+.1],[x+s*.43*r,y+.715*r,z+.1])
    }
  })
}
function cafe(m,w,letters,door,terraceSeats=0){
  m.reflect(()=>m.wall(0x47585c,0,1.765,-.517,w,3.985))
  m.box(store,0,3.921,-.087,w,.821,.917,'b')
  m.box(graphite,0,-.647,-.048,w,1.324,.916,'b')
  if(!m.near)return
  const n=Math.max(2,Math.round(w/1.48))
  m.box(0x45372c,0,1.065,-.254,w,.425,.341,'b')
  range(n+1,-w*.5,w*.5,(u,i)=>{
    m.box(0x1f2325,u,1.762,.029,.07,3.51,.097,'b')
    if(i<n){
      const x=u+w/n*.5
      m.lit(()=>m.box(0xc59859,x,2.935,-.392,w/n-.174,.044,.05,'b'))
      if(i%3===1)poster(m,x,1.877,-.273,.769,1.026,i===1?0x385b47:0xb27344)
      if(i%2===0){
        m.wall(0x705342,x,1.177,-.109,.825,.063)
        range(4,x-.33,x+.33,(a,j)=>m.box([0x7d502e,0xb18c5a,0x414a38,0xc19f60][j],1*a,1.331,-.133,.164,.258,.131))
      }
    }
  })
  for(const v of [.148,2.63,3.333])m.box(0x181d21,0,v,.045,w,.087,.081,'b')
  if(door)glazingBar(m,-w*.5+.771,1.286,.119,1.349,2.598)
  const h=Math.min(.353,(w-.65)/11)
  m.box(0x171e21,0,3.019,.026,w,.562,.107,'b')
  m.lit(()=>sign(m,0xfefdf6,letters,0,3.021-h*.5,.112,h,.173))
  if(w>5.12)medallion(m,-h*letters.length*.569-.352,3.034,.117,.206)
  for(const s of directions)m.box(graphite,w*.5*s,1.67,.054,.237,4.219,.517,'b')
  if(terraceSeats>0) {
    if(w>9)range(terraceSeats,-6.25,6.25,x=>terrace(m,x,-.031*(x+3.833),1.071,2,1))
    else terrace(m,0,-.019,1.071,w-.476,terraceSeats)
  }
}
function bank(m,w,kind){
  const exchange=kind==='VIP',tan=exchange?0xffd32d:0xf0f4e5,logo=exchange?0x252c36:0x12715d
  m.box(graphite,0,.76,-.413,w,3.019,1.02)
  m.reflect(()=>m.wall(0x22353d,0,1.68,.127,w,3.65))
  m.box(tan,0,3.382,.091,w,.657,.324,'b')
  if(!m.near)return
  m.lit(()=>m.wall(tan,0,3.382,.268,w-.342,.622))
  m.lit(()=>sign(m,logo,exchange?'VIP MENJACNICE':'AIK BANK',0,3.216,.281,.288,.151))
  for(const u of [-.48,.48])m.box(graphite,w*u,1.419,.159,.308,4.234,.273,'b')
  if(exchange){
    m.box(0x2e3032,0,1.623,.164,1.77,1.955,.19,'b')
    for(let j=0;j<6;j++){
      const y=2.31-j*.28
      m.wall(0x586062,0,y-.109,.269,1.652,.012)
      for(const s of directions)m.lit(()=>sign(m,s>0?0xff884a:0x7eda85,j%2?'117 18':'112 26',s*.396,y-.067,.277,.091,.136))
    }
  }else{
    m.box(0x434c56,0,1.069,.197,1.117,2.187,.419)
    m.lit(()=>m.wall(0x36829a,0,1.397,.411,.771,.495))
    m.wall(0x354348,0,1.43,.423,.579,.046)
    m.box(0x808990,0,1.038,.421,.587,.058,.202)
    m.wall(0x202729,0,.854,.424,.524,.082)
  }
}


function arcFoot(m){
  const low=4.22
  // Ground-level café turns through a chamfer before the bank on Kneza Miloša.
  const outline=[[13.56,-.697],[17.91,-.95],[21.647,-4.047],[23.94,-9.67],[23.181,-13.2],[20.621,-17.703]]
  m.plan(store,[[13.56,-1.46],[17.598,-1.67],[20.989,-4.44],[23.21,-9.746],[22.56,-13.394],[20.152,-17.703],[20.58,-22.877],[12.07,-21.734],[11,-1.46]],-1.727,low)
  for(let i=0;i<outline.length-1;i++){
    const [x,z]=outline[i],[X,Z]=outline[i+1]
    const w=Math.hypot(X-x,Z-z)
    m.at((x+X)/2,-.445,(z+Z)/2,Math.atan2(Z-z,X-x),()=>{
      if(i<3)cafe(m,w,i===1?'СТАРБАКС':'STARBUCKS',i===1,i===1?0:2)
      else if(i===3)glazingBar(m,0,1.852,.129,w-.302,3.95)
      else {
        glazingBar(m,0,1.624,.129,w-.296,3.465)
        if(m.near)m.lit(()=>sign(m,0xdbddd9,'TLD',0,3.506,.107,.44,.134))
      }
    })
  }
  const upper=5.33
  m.drum(0x414248,cx,5.97,cz,upper,3.583,16)
  for(let i=0;i<=8;i++){
    const a=(i+.5)*pi/9
    const p=pt(a,0,upper-r)
    m.at(p[0],0,p[2],-a,()=>{
      m.reflect(()=>m.wall(0x384856,0,5.921,.062,1.53,2.569))
      if(m.near){
        m.box(stone,-.873,5.874,.152,.312,3.507,.399,'btd')
        m.wall(sash,0,5.46,.096,1.67,.042)
      }
    })
  }
}

export default function tld(m){
  m.at(0,0,0,-2.3911091,()=>{
    const low=4.32,mid=14.55,high=24.78
    // Exact shared party walls and the two setbacks seen from the Assembly.
    const back=[[-13.673,-.687],[13.656,-.687],[13.65,-3.55],[18.47,-3.8],[20.98,-18.063],[20.875,-23.055],[6.46,-22.589],[6.598,-18.042],[-.446,-17.913],[-.883,-36.812],[-25.169,-35.892],[-25.014,-26.971],[-24.925,-22.037],[-13.868,-21.983],[-13.832,-19.76],[-13.725,-10.056]]
    m.plan(graphite,back,-2.38,7.688,0x222628)
    m.plan(0x555354,back.slice(7),7.685,14.179,0x6e6d65)
    m.box(graphite,-.519,(low+mid)/2,-2.005,26.329,mid-low,4.007,'d')
    wing(m,27.312,low,3,8)
    m.at(-1.971,0,-1.881,0,()=>wing(m,23.377,mid,3,7,3))
    m.box(0x36373b,-1.966,(high+mid)/2,-3.688,23.374,high-mid,3.543,'fd')
    m.at(9.74,0,-3.464,-pi*.5,()=>wing(m,3.171,mid,3,1,3))
    m.at(13.625,0,-1.881,-pi*.5,()=>wing(m,3.746,low,3,1))
    m.at(20.929,0,-19.997,-pi*.5,()=>wing(m,6.117,low,3,2))
    m.at(10.635,0,-22.901,pi,()=>wing(m,20.465,low,3,6))
    m.at(10.635,0,-20.341,pi,()=>wing(m,18.783,mid,2,6))
    m.box(graphite,9.365,11.568,-20.14,21.756,5.967,4.661,'d')
    m.box(graphite,9.511,17.472,-19.363,18.976,7.723,2.113,'d')
    m.box(0x62605e,-6.492,11.595,-20.045,14.515,7.96,3.852)
    m.at(3.833,-.017,0,0,()=>cafe(m,16.901,'STARBUCKS',true,4))
    m.at(-7.484,.001,0,0,()=>bank(m,5.721,'VIP'))
    m.at(-12.06,.417,0,0,()=>glazingBar(m,0,1.777,.131,2.536,3.621))
    m.at(20.915,-.171,-20.553,-pi*.5,()=>bank(m,4.631,'AIK'))
    m.box(steel,0,4.079,-.041,27.335,.702,.933)
    if(m.near){
      for(const x of [-13.474,-10.581,-4.589,1.142,8.119,12.631]){
        m.box(graphite,x,1.52,.036,.546,4.51,.754,'bd')
      }
      plate(m,-10.552,2.269,.452,'18')
      medallion(m,12.822,3.984,.384,.302)
      m.at(13.59,0,-1.739,-pi*.5,()=>medallion(m,0,4.038,.419,.347))
      for(const u of [-7.39,-1.38,4.4])m.rod(0x989185,[u,high,-1.763],[u,high+1.584,-1.812],.04,5)
      for(const y of [high+.263,high+1.532])m.rod(steel,[-8.847,y,-1.535],[6.201,y,-1.535],.043,4)
      m.lit(()=>sign(m,0xdfded7,'GRID DYNAMICS',.641,high+.504,-1.426,.737,.113,0,1.077))
      m.lit(()=>sign(m,0xcbced4,'WE SHARE',-6.675,high+.568,-1.425,.411,.105,0,1.038))
      for(let i=0;i<3;i++){
        const point=(j,d)=>[-5.312+(.637+d)*sin(j*2*pi/3+.111),high+.874+(.637+d)*cos(j*2*pi/3+.111),-1.427]
        m.rod([0x1c5898,0x328990,0xc27a41][i],point(i,0),point(i+1,0),.111,6)
      }
    }
    arcFoot(m)
    curtain(m)
  })
}

