import {pi,tau,cos,sin,range,tint,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {mall,link} from './waterfront-plan.mjs'
import {along,sides,ground,lit,record,glassPane,overlay,strip,panels,treeBed,frame,pave,bollard,lamp,plant,bench,
  chalk,cream,black,glass,steel,white,silver,warm,brass,sand,wood,stone} from './waterfront-kit.mjs'

const wall=0xcdc2ae,milk=0xede9df,umber=0x775a47,azure=0x426488,amber=0xf8c984
export function mass(m,north){
  const plan=north?mall.slice(41,95):[...mall.slice(94,117),...mall.slice(0,42)]
  m.dressed(()=>m.plan(wall,plan,-4.6,17.78,0x88837a),9)
  // A setback equipment rim leaves the rooflights visible from above.
  for(let i=0;i<plan.length-1;i++){
    along(m,plan[i],plan[i+1],w=>{
      if(m.near)m.box(0x86827c,0,17.93,-.102,w+.061,.53,.35)
      else m.wall(0x86827c,0,17.93,.071,w+.061,.53)
      if(m.near)m.box(silver,0,18.207,-.119,w+.081,.056,.53)
    })
  }
}
// Map survey points often subdivide a single long wall. Bring the facing
// just beyond all intermediate vertices without smoothing away the corners.
export function edge(m,i,j,fn){
  const a=mall[i],b=mall[j],dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz)
  let hi=0,lo=0
  for(let k=i+1;k<j;k++){
    const t=((mall[k][1]-a[1])*dx-(mall[k][0]-a[0])*dz)/w
    hi=Math.max(hi,t);lo=Math.min(lo,t)
  }
  along(m,a,b,()=>m.at(0,0,hi+.068,0,()=>{
    m.box(wall,0,7.41,(lo-hi-.16)/2,w,20.58,hi-lo+.16,'bd')
    fn(w)
  }))
}
function mallMark(m,x,y,z,size,day){
  // Folded red, gold and blue ribbons of the Galerija entrance mark.
  const base=day?black:0xe7e2d8
  const label=()=>{
    sign(m,base,'GALERIJA',x+.84*size,y,z,size,.13,0,1.012)
    if(m.near)sign(m,base,'BELGRADE',x-1.416*size,y-.509*size,z,.374*size,.184,0,1.15)
    const strokes=[
      [0xd8383d,[[-6.08,.78],[-5.52,1.43],[-4.27,1.43],[-4.62,.78]]],
      [0xf15e28,[[-6.08,.78],[-5.52,.78],[-5.99,.23],[-6.38,.39]]],
      [0xf5941b,[[-6.38,.39],[-5.99,.23],[-5.49,-.19],[-5.69,-.59]]],
      [0x3478bd,[[-5.69,-.59],[-5.49,-.19],[-4.81,-.24],[-4.42,-.76]]],
      [0x208be0,[[-4.42,-.76],[-4.81,-.24],[-4.84,.39],[-4.39,.44]]]
    ]
    for(const [c,v] of strokes){
      const q=v.map(([u,j])=>[x+size*(u+.75),y+size*j,z+.02])
      m.face(c,...q);m.face(c,...q.reverse())
    }
  }
  if(day)label();else m.lit(label)
}
function lattice(m,w,b,t,mark=15.572){
  m.wall(0xc6cacd,0,(b+t)*.5,.286,w,t-b)
  if(!m.near)return
  const count=Math.max(8,Math.round(w/.41)),a=w/count,d=a*.824
  // The perforated screen's dots gather around alternating rosettes.
  for(let y=b+.19,j=0;y<t-.16;y+=d,j++){
    for(let i=0;i<count-(j%2);i++){
      const x=(i+.5+.5*(j%2))*a-w/2
      const v=cos(x*1.96+y*1.72)*sin(y*1.47-x*.71)
      const brand=Math.abs(x)<4.56&&Math.abs(y-mark-.2)<1.184
      const r=a*(.176+.092*v+.084*m.random())*(brand?.45:1)
      const pts=Array.from({length:6},(_,k)=>[x+r*cos(k*pi/3),y+r*sin(k*pi/3),.309])
      const c=m.shade(brand?0x9ea5af:v>0?0x6c7a87:0x9098a1,.094)
      m.face(c,pts[0],pts[1],pts[2],pts[3]);m.face(c,pts[3],pts[4],pts[5],pts[0])
    }
  }
  range(Math.max(3,Math.round(w/2.25)+1),-w/2,w/2,x=>strip(m,silver,x,(t+b)/2,.32,.043,t-b,.086))
  for(let y=b+.12;y<t;y+=2.05)strip(m,0xd1d3d2,0,y,.329,w,.032,.06)
}
function opening(m,x,b,z){
  m.at(x,b,z,0,()=>{
    m.drum(black,0,.093,0,2.061,.156,16)
    m.reflect(()=>m.drum(0x34505b,0,1.83,0,1.92,3.51,20))
    m.radial(16,1.939,1.75,()=>m.box(silver,0,0,0,.069,3.51,.067))
    m.drum(0xc9c6bb,0,3.604,0,2.052,.46,20)
    m.lit(()=>m.drum(warm,0,3.362,0,2.012,.066,20))
    record(m,0,.789,3.55,2.31,3.66)
    m.wall(0x1d272d,0,1.595,1.965,1.62,3.151)
    overlay(m,0,.134,3.162,1.983,1.525,38,.287,.734)
    for(const k of sides)m.box(silver,k*.81,1.58,1.97,.068,3.147,.085)
    for(const k of sides)m.lit(()=>m.box(warm,k*.549,2.9,1.987,.452,.046,.021))
  })
}
function number(m,n,y,z){
  if(n===5){
    m.lit(()=>{
      for(const [x,Y,w,h] of [[0,1.41,1.063,.157],[-.446,1.063,.164,.7],[0,.753,1.042,.158],[.446,.426,.164,.74],[0,.09,1.041,.162]])m.wall(white,x,y+Y,z,w,h)
    })
  }else lit(m,white,String(n),0,y,z,1.58,.119)
}
export function entrance(m,w,n,marquee=false){
  const b=ground(m),t=18.916
  m.box(0x6c6457,0,8.72,.101,w+.19,20.48,.267,'b')
  const cap=marquee?6.6:5.77
  glassPane(m,0,b+.04,cap+4,.28,w-.35,Math.round(w/1.68),0x3c4b54,steel,4.03+b)
  if(marquee){
    const q=Math.min(2.84,w*.195)
    lattice(m,w-2*q,cap+2.63,t-.32,16.942)
    for(const k of sides){
      const x=(w-q)*k/2
      m.box(black,x,11.516,.435,q,14.406,.723)
      m.lit(()=>m.wall(0xe2dbc5,x,11.952,.832,q-.236,11.32))
      m.wall(k===1?0x42566b:0x6b5040,x,12.282,.864,q-.362,9.43)
      for(let i=0;i<5;i++)m.wall(m.shade(0xbca483,.18),x+.374*sin(i*1.25),9.547+i*1.044,.888,q*.529,.92)
      lit(m,black,k===1?'XYZ':'BOSS',x,6.861,.867,.328)
    }
    mallMark(m,0,16.942,.45,.823,false)
  }else{
    lattice(m,w,9.758,t-.46)
    mallMark(m,0,15.572,.497,Math.min(.81,w/12.37),true)
  }
  m.box(steel,0,t-.219,.361,w+.1,.438,.772)
  const roofW=Math.min(w+.43,18.3),depth=marquee?8.33:5.79
  m.box(steel,0,cap-.149,depth/2,roofW,.351,depth)
  m.box(0xd5d1c9,0,cap+.027,depth,roofW+.11,.397,.291)
  m.lit(()=>m.box(warm,0,cap-.237,depth+.062,roofW-.15,.088,.138))
  if(m.near)lit(m,white,'GALERIJA',0,cap+.532,depth+.147,.635,.12,1.071)
  if(m.near)lit(m,white,'BELGRADE',0,cap+.26,depth+.151,.223,.132,1.159)
  if(!m.near)return
  if(marquee){
    m.reflect(()=>m.box(0x789099,0,cap+.061,depth*.502,roofW-.13,.107,depth-.09))
    range(8,-roofW/2+.086,roofW/2-.086,x=>m.box(silver,x,cap+.121,depth/2,.084,.136,depth))
  }
  m.box(0x393b3d,0,b+4.62,.576,Math.min(11.6,w-.41),1.723,.72)
  number(m,n,b+3.882,.99)
  lit(m,chalk,'УЛАЗ',-2.92,b+4.416,.978,.55,.112)
  lit(m,chalk,'ENTRANCE',3.196,b+4.419,.978,.497,.114,.997)
  // Side doors look through the arcade to the two revolving vestibules.
  for(const k of sides){
    const a=Math.min(3.53,(w-5.58)*.437),u=k*(a/2+2.173)
    overlay(m,u,b+.116,b+3.58,.399,a,38)
    frame(m,silver,u,b+1.868,.463,a,3.548,.09,.123)
    strip(m,black,u,b+1.849,.492,.085,3.577,.13)
    for(const s of sides)strip(m,brass,u+s*.121,b+1.37,.565,.043,1.235,.107)
    m.lit(()=>m.wall(warm,u,b+3.462,.469,a-.12,.087))
    frame(m,steel,u,b+5.961,.448,a,.721,.057,.046)
  }
  opening(m,0,b,.51)
  for(const k of sides){
    const x=k*(roofW/2-.589)
    m.dressed(()=>m.box(marquee?0xa69c8d:sand,x,(b+cap)*.5,depth-.582,.503,cap-b,.478),9)
    record(m,x,depth-.582,.5,.478,cap-b)
    plant(m,k*(roofW/2-1.417),1.47,1.33)
    for(let j=0;j<4;j++)m.lit(()=>m.drum(warm,k*(1.273+j*1.18),cap-.351,depth*.654,.123,.046,8))
    for(let j=0;j<3;j++)bollard(m,k*(2.38+j*1.23),depth+.96)
  }
}
function badge(m,name,w,y,z){
  if(!name||!m.near)return
  const h=Math.min(name==='ZARA'?1.137:.699,(w-1.4)/(name.length*1.12))
  if(name==='BMW'){
    m.at(-1.859,y+.331,z+.037,0,()=>{
      for(let i=0;i<20;i++){
        const a=tau*i/20,b=tau*(i+1)/20
        const pt=(u,r)=>[r*cos(u),r*sin(u),.032]
        m.tri(i%10<5?0x4ca5df:white,[0,0,.032],pt(a,.392),pt(b,.392))
        m.face(0xc9cbd0,pt(a,.45),pt(a,.51),pt(b,.51),pt(b,.45))
      }
    })
  }
  if(name==='ZARA'){
    // Overlapping Bodoni-style capitals on the black fascia.
    const P=(x,v)=>[(x-1.41)*h,y-.215+h*v,z]
    const stroke=(x,v,u,b,t=.04)=>{
      const f=t*.5/Math.hypot(x-u,v-b),a=f*(b-v),q=f*(x-u)
      m.face(white,P(x+a,v+q),P(u+a,b+q),P(u-a,b-q),P(x-a,v-q))
    }
    m.lit(()=>{
      stroke(.021,.987,.781,.987)
      stroke(.068,.014,.719,.986,.147)
      stroke(.003,.014,.768,.014)
      stroke(.043,.952,.013,.731)
      stroke(.753,.017,.778,.296)
      for(const x of [.622,1.988]){
        stroke(x,.015,x+.387,.997)
        stroke(x+.411,.976,x+.761,.025,.143)
        stroke(x+.141,.344,x+.531,.344)
        stroke(x-.087,.017,x+.136,.017)
        stroke(x+.596,.017,x+.937,.017)
      }
      stroke(1.363,.987,1.808,.987)
      stroke(1.462,.018,1.462,.987,.142)
      stroke(1.292,.017,1.676,.017)
      stroke(1.461,.515,1.808,.515)
      let a=1.808,b=.987
      for(let j=1;j<=10;j++){
        const u=1.808+.226*sin(pi*j/10),v=.751+.236*cos(pi*j/10)
        stroke(a,b,u,v,.044+.095*sin(pi*j/10))
        a=u;b=v
      }
      stroke(1.766,.485,1.917,.391,.091)
      stroke(1.91,.409,2.006,.063,.141)
      stroke(2.007,.068,2.121,.018,.057)
    })
    return
  }
  if(name==='BENU')m.lit(()=>{m.wall(0x31c381,-2.27,y+.38,z,.265,.79);m.wall(0x31c381,-2.27,y+.38,z,.789,.261)})
  lit(m,name==='MAXI'?0xff6a54:white,name,0,y,z,h,name==='BOSS'?.172:.102,name==='BMW'?1.02:1.144,name==='MASERATI'?.24:0)
}
export function retail(m,x,w,name,code=43,z=.29,options={}){
  const b=ground(m,x,z),top=options.top??4.1,d=options.dark??black
  const split=Math.max(1,Math.round(w/6.812))
  const n=split>1?3:Math.ceil(w/2.3)
  const y=top+.653
  for(let i=0;i<split;i++){
    const u=x+w*((i+.5)/split-.5),a=w/split
    glassPane(m,u,b+.074,top,z,a-.125,n,m.shade(0x38515d,.074),d,top-.913)
    if(code)overlay(m,u,b+.095,top-.097,z+.036,a-.219,Array.isArray(code)?code[i%code.length]:code)
    if(m.near){
      frame(m,d,u,(b+top)/2,z+.114,a-.151,top-b,.109,.165)
      strip(m,stone,u,b+.121,z+.166,a,.183,.209)
    }
  }
  strip(m,d,x,y,z+.22,w,1.337,.29)
  if(!m.near)return
  badge(m,name,w,y-.31,z+.252)
  strip(m,tint(d,1.182),x,top+.051,z+.228,w,.039,.068)
  if(options.awning){
    const a=options.awning,t=top-.014
    for(let i=0;i<split;i++){
      const u=x+w*((i+.5)/split-.5),width=w/split-.55
      m.rod(steel,[u-width/2,t,z+.18],[u-width/2,t-.717,z+1.5],.042,4)
      m.rod(steel,[u+width/2,t,z+.18],[u+width/2,t-.717,z+1.5],.042,4)
      const A=[u-width/2,t-.721,z+1.5],D=[u-width/2,t,z+.19]
      m.face(a,A,[u+width/2,A[1],A[2]],[u+width/2,t,D[2]],D)
      strip(m,a,u,A[1]-.115,z+1.526,width,.235,.078)
    }
  }
}
export function boutique(m,w,brands,style=0,opt={}){
  const c=opt.c??[milk,0xbdab94,0x8b7763,0xd4cfc8][style]
  const margin=style===2?.836:.735
  const n=opt.bays??Math.max(1,Math.round(w/6.77))
  const width=(w-2*margin)/n
  const h=style===1?18.034:17.81
  panels(m,0,5.42,h,.094,w,c,8,n*3)
  const sep=style===3?.41:.169
  for(const [b,t] of style===2?[[5.97,16.577]]:[[5.92,10.7],[12.23,16.219]]){
    const col=style===2?1:n
    for(let j=0;j<col;j++){
      const x=col===1?0:width*(j-(n-1)*.5),u=(col===1?w-2*margin:width)-sep
      if(m.near)strip(m,0x484749,x,(b+t)/2,.188,u,t-b,.119)
      glassPane(m,x,b+.12,t-.12,.225,u-.27,style===2?Math.max(5,Math.floor(w/1.9)):3,m.shade(0x4f6779,.146),black,(b+t)*.5)
      if(m.near){
        frame(m,0x383b40,x,(b+t)/2,.317,u-.12,t-b-.041,.096,.22)
        if(style!==2)strip(m,silver,x,b-.058,.466,u+.048,.127,.289)
        if(style===2)strip(m,0x9a9b98,x,11.08,.283,u,.838,.109)
      }
    }
  }
  strip(m,0x867d74,0,h+.057,.481,w+.035,.136,.68)
  const entries=brands.length||1
  for(let j=0;j<entries;j++){
    const title=brands[j]??'',area=(w-.77)/entries,x=area*(j-(entries-1)/2)
    const [name,code,options]=typeof title==='string'?[title,43,{}]:title
    retail(m,x,area-.185,name,code,.271,options)
  }
  for(const k of sides){
    strip(m,c,k*(w/2-margin/2),8.697,.618,margin,18.344,.742)
    if(m.near)strip(m,0x857662,k*(w/2-.117),8.704,.691,.071,18.337,.169)
  }
  if(m.near){
    if(style!==2)for(let i=1;i<n;i++)strip(m,c,width*(i-n/2),11.14,.578,.522,11.30,.486)
    if(style===3)for(let i=0;i<7;i++)strip(m,wood,0,11.05+.143*i,.683,w-1.294,.083,.16)
    strip(m,0x726458,0,5.44,.438,w,.138,.31)
    for(let i=0;i<entries;i++)if(w/entries>10)for(const x of [-1,1]){
      const a=(i-(entries-1)/2)*w/entries+x*(w/entries*.42)
      strip(m,black,a,2.912,.422,.168,5.006,.24)
      m.lit(()=>m.wall(amber,a,3.026,.453,.064,3.533))
    }
  }
}

