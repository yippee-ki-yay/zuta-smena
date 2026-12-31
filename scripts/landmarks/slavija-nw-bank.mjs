import {survey,opening} from './ground.mjs'
import {rad,pi,lerp,mix} from './kit.mjs'
import {ground,sides,edge} from './slavija-nw-common.mjs'
import {sign} from './lettering.mjs'

const origin=[375,718],a=39.33*rad,C=Math.cos(a),S=Math.sin(a)
const datum=ground(...origin)
const floor=(u,v)=>ground(375+u*C-v*S,718+u*S+v*C)-datum+.02
const outline=[[-51.7,3.9],[-46.5,3.9],[-46.5,8.8],[-41.6,8.8],[-41.6,13.4],[-37,13.4],[-37,18.4],[-32,18.4],[-32,24.2],[30,24.2],[30,30],[46.1,30],[46.3,-22],[-54.55,-22],[-54.55,-8.6],[-51.6,-8.6]]
const stone=0xbda898,brass=0xbbae85,steel=0x737c81,silver=0xbebfba,shadow=0x222c35
const high=0x8d9ea8,dark=0x273341,sash=0x343b43
function glass(m,w,b,t,pitch=1.44,rises=3.5,color=high,grid=sash){
  const n=Math.max(1,Math.round(w/pitch)),dx=w/n
  const levels=Math.max(1,Math.round((t-b)/rises)),h=(t-b)/levels
  const mixColor=(y,k)=>mix(dark,color,Math.min(.98,Math.max(.05,.31+.018*y))*(k?.928:1))
  // A stepped stone plinth under the curtain wall follows the slope.
  function panel(col,x,lo,hi,width){
    const [y,h]=opening(m,x,(lo+hi)/2,0,width,hi-lo,.16)
    const sill=h>.22?hi-h:hi
    if(sill>lo+.01)m.dressed(()=>m.wall(stone,x,(lo+sill)/2,0,width,sill-lo),0)
    if(h>.22)m.wall(col,x,y,0,width,h)
  }
  m.reflect(()=>{
    for(let i=0;i<levels;i++){
      const y0=b+i*h,y1=y0+h*.59,y2=y0+h
      if(!m.near){
        panel(mixColor(y1,false),0,y0,y1,w)
        panel(mixColor(y2,true),0,y1,y2,w)
        continue
      }
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*dx,open=y0>7.6&&m.random()<.012
        const blinds=y0>4.38&&m.random()<.069
        const col=open?0x21282f:blinds?m.shade(0x9da8ad,.173):m.shade(mixColor(y1,false),.034)
        panel(col,x,y0,y1,dx)
        panel(m.shade(mixColor(y1,true),.043),x,y1,y2,dx)
        if(open){
          const l=x-dx*.482,r=x+dx*.482
          m.face(0xa1aeb3,[l,y0+.12,.33],[r,y0+.12,.33],[r,y1-.041,.024],[l,y1-.041,.024])
          m.box(0x4c585e,x,y0+.132,.312,dx,.086,.085,'b')
        }
      }
    }
  })
  const line=m.near?.055:.10
  for(let j=0;j<=n;j+=m.near?1:4){
    const x=(j-n*.5)*dx
    m.wall(grid,x,(b+t)/2,.018,line,t-b)
  }
  for(let i=0;i<=levels;i++){
    const y=b+i*h
    m.wall(grid,0,y,.027,w,line)
    if(i<levels&&m.near)m.wall(grid,0,y+h*.59,.027,w,.048)
  }
}
function volume(m,x,z,w,d,b,t,pitch=1.42,step=3.62,col=high,skip='',grid=sash) {
  m.box(0x50606b,x,(t+b)/2,z,w-.14,t-b,d-.14,'fbrl')
  for(const side of sides){
    if(!skip.includes(side===1?'r':'l'))m.at(x+w*.5*side,0,z,-side*pi*.5,()=>glass(m,d,b,t,pitch,step,col,grid))
    if(!skip.includes(side===1?'f':'b'))m.at(x,0,z+d*.5*side,side===1?0:pi,()=>glass(m,w,b,t,pitch,step,col,grid))
  }
  m.box(steel,x,t+.09,z,w+.096,.18,d+.096,'d')
}
function vault(m,z,l,x,y,depth,h) {
  const k=m.near?9:4
  const point=(a,t,d=0)=>[x+(depth+d)*Math.cos(a),y+(h+d)*Math.sin(a),z+t]
  m.reflect(()=>{
    for(let j=0;j<k;j++){
      const a=pi*j/k,b=pi*(j+1)/k
      m.face(0x839499,point(a,l*.5),point(a,-l*.5),point(b,-l*.5),point(b,l*.5))
    }
  })
  if(!m.near)return
  const n=Math.round(l/1.273)
  for(let i=0;i<=n;i++){
    const t=l*(i/n-.5)
    for(let j=0;j<k;j++){
      const a=pi*j/k,b=pi*(j+1)/k
      m.face(steel,point(a,t+.035,.052),point(a,t-.035,.052),point(b,t-.035,.052),point(b,t+.035,.052))
    }
  }
  for(let i=0;i<k;i+=2)m.rod(silver,point(pi*i/k,-l*.5,.04),point(pi*i/k,l*.5,.04),.045,4)
}
function slabWing(m) {
  // The main Kralja Milutina mirror folds down in two steps at Nemanjina.
  volume(m,37.5,4.02,17.33,51.91,4.81,32.84,1.28,3.5,0x9aaeba,'')
  volume(m,37.5,1.87,17.33,47.61,32.84,36.29,1.28,3.5,0x98abb8,'')
  volume(m,37.5,.19,17.33,44.25,36.29,39.81,1.28,3.5,0xa1b2bc,'')
  volume(m,31.37,-.39,8.37,42.97,16.46,41.54,1.35,3.61,0x80959b,'r')
  vault(m,-.15,43.7,43.16,39.93,2.59,3.5)
  m.box(0x839195,37.52,40.88,-.2,8.34,1.65,43.1)
  m.box(0x9a9f9f,37.52,41.77,-.2,8.42,.13,43.19)
  // Lower-level bank entrance at the south-east corner.
  m.dressed(()=>m.box(stone,36.87,2.419,3.95,17.88,5.257,51.26))
  m.at(38.52,0,29.796,0,()=>{
    glass(m,14.91,1.61,4.79,1.31,4.1,0x425f69,silver)
    m.box(steel,0,4.741,.094,15.33,.142,.381,'b')
    if(m.near){
      m.box(steel,0,4.418,.796,5.19,.151,1.71,'b')
      m.lit(()=>m.wall(0xf3e6c8,0,4.405,1.679,4.927,.062))
      for(const k of sides){
        m.wall(0x526168,k*4.71,3.509,.051,2.662,1.342)
        m.wall(0xbdb098,k*4.71,3.897,.092,2.235,.038)
        sign(m,0xe4d6b8,'НАРОДНА',k*4.71,3.524,.129,.188,.13)
        sign(m,0xe4d6b8,'БАНКА СРБИЈЕ',k*4.71,3.248,.129,.16,.125)
        m.wall(0xbdb098,k*4.71,3.119,.092,2.235,.038)
      }
      m.reflect(()=>m.drum(0x415864,0,3.52,.03,1.45,2.12,17))
      m.drum(brass,0,4.51,.03,1.48,.132,17)
      m.at(0,0,.03,0,()=>m.radial(13,1.456,3.479,()=>m.box(silver,0,0,0,.035,2.041,.045)))
      for(let j=0;j<4;j++){
        m.box(stone,0,2.264-j*.098,.96+j*.35,6.887,.136,2.36,'bd')
      }
      for(const k of sides)m.rod(silver,[k*2.74,2.01,1.426],[k*2.74,4.409,1.426],.098)
    }
  })
  m.at(45.938,0,3.95,-pi/2,()=>{
    glass(m,44.81,1.57,4.835,1.77,3.19,0x646e74,stone)
    m.box(0xac9b8b,0,1.182,0,45.18,.374,.327)
    m.box(silver,0,4.934,.237,45.28,.227,.81,'d')
    if(m.near){
      for(let i=-7;i<=7;i++)m.box(stone,i*3.22,2.69,.095,.139,4.409,.235,'b')
      for(let i=-2;i<=2;i++)m.wall(0xb6af9e,i*2.01,2.957,.069,1.55,1.56)
      for(let i=-6;i<=6;i++)m.lit(()=>m.wall(0xe5d6b4,i*3.226,4.748,.368,1.986,.047))
      m.box(0x2e3742,0,4.552,.283,10.24,.831,.154)
      sign(m,0xe9ddc3,'НАРОДНА БАНКА СРБИЈЕ',0,4.362,.383,.366,.117,0,1.13)
    }
  })
}
function folded(m,w,dy=0) {
  const u=w*.5
  const profile=[[0,8.37],[0,10.372],[1.82,12.58],[-.76,18.72],[-1.84,19.34],[-6.11,19.38]]
  const pt=(i,x,db=0)=>[x,profile[i][1]+dy,profile[i][0]+db]
  for(let j=1;j<profile.length;j++){
    m.dressed(()=>{
      m.face(stone,pt(j-1,-u),pt(j-1,u),pt(j,u),pt(j,-u))
      for(const side of sides){
        const x=side*u
        const v0=pt(j-1,x,-.002),v1=pt(j,x,-.002),v2=[x,v1[1],-6.43],v3=[x,v0[1],-6.43]
        if(side===1)m.face(stone,v0,v1,v2,v3)
        else m.face(stone,v3,v2,v1,v0)
      }
    })
    if(j>3)continue
    const d=Math.min(2.71,w*.54)
    m.reflect(()=>m.face(dark,pt(j-1,-d*.5,.05),pt(j-1,d*.5,.05),pt(j,d*.5,.05),pt(j,-d*.5,.05)))
    if(m.near){
      for(let i=-1;i<=1;i++)m.rod(silver,pt(j-1,i*d*.5,.09),pt(j,i*d*.5,.09),.051,4)
      if(j===3)for(let i=1;i<4;i++){
        const u0=pt(2,-d*.5,.09),u1=pt(3,-d*.5,.09)
        const y=lerp(u0[1],u1[1],i/4),z=lerp(u0[2],u1[2],i/4)
        m.box(steel,0,y,z,d,.066,.085)
      }
    }
  }
}
function lower(m) {
  // Recessed glass hall, granite piers and five saw-tooth exhibition bays.
  m.plan(0x484748,outline,-3.38,.57,0x998f84)
  const pts=outline.slice(0,11)
  for(let i=0;i<pts.length-1;i+=2){
    const l=dist(pts[i],pts[i+1])
    edge(m,pts[i],pts[i+1],()=>{
      glass(m,l,.57,8.39,1.35,4.17,0x4b606b,steel)
      m.drum(stone,-l*.5,4.36,0,.392,8.17,12)
    })
  }
  const steps=[[-51.7,3.9,5.2],[-46.5,8.8,4.9],[-41.6,13.4,4.6],[-37,18.4,5],[-32,24.2,12.9]]
  for(const [x,z,w] of steps)m.at(x+w*.5,0,z,0,()=>folded(m,w))
  // Western returns beneath the folded lecture hall.
  for(let i=1;i<pts.length-2;i+=2){
    const l=dist(pts[i],pts[i+1])
    edge(m,pts[i],pts[i+1],()=>glass(m,l,.564,8.412,1.35,4.12,0x596266,steel))
  }
  m.at(-54.41,0,-15.33,pi/2,()=>glass(m,13.29,-1.89,11.47,1.441,3.459))
  m.at(-51.42,0,-2.34,pi/2,()=>glass(m,12.38,-1.164,8.49,1.45,4,0x465361,steel))
  m.plan(dark,[[-54.23,-20.4],[-54.23,-8.71],[-51.25,-8.71],[-51.25,3.64],[-46.37,3.64],[-46.34,8.67],[-41.42,8.67],[-41.42,13.24],[-36.82,13.24],[-36.82,18.18],[-31.81,18.18],[-31.81,23.9],[30.2,23.9],[30.2,27.91],[45.23,27.91],[45.23,-20.4]],-3,7.97)
  m.dressed(()=>m.plan(stone,[[-54.23,-8.65],[-54.23,-4.51],[-51.38,-4.51],[-51.38,3.38],[-46.24,3.38],[-46.24,8.39],[-41.21,8.39],[-41.21,13.04],[-36.62,13.04],[-36.62,18],[-31.52,18],[-31.52,23.75],[-19.27,23.75],[-19.27,-8.65]],8.33,18.32))
  m.box(0x525767,-3.23,15.619,6.39,66.52,8.813,11.47)
  m.at(-34,0,5.34,0,()=>glass(m,36.56,7.62,20.11,1.31,3.38))
  volume(m,6.22,20.16,50.61,7.91,.54,13.54,1.284,4.221,0x61707b,'b',steel)
  m.dressed(()=>m.box(stone,5.59,16.89,18.86,50.18,6.42,10.68))
  m.box(0x928f8a,5.59,20.24,18.6,50.19,.281,10.781)
  for(let j=0;j<9;j++){
    const x=-30.61+j*7.375,z=24.96,b=floor(x,z)-.376
    m.drum(stone,x,(9.22+b)*.5,z,.442,9.22-b,14)
    m.drum(0x9c9081,x,b+.39,z,.57,.439,12)
  }
  m.box(stone,9.886,5.45,24.613,42.37,.285,1.67)
  if(m.near)for(let j=0;j<6;j++){
    const x=-8.637+7.27*j
    m.lit(()=>m.wall(0xf3e8c8,x,5.41,25.466,4.96,.061))
    const y=floor(x,24.34)
    for(const k of sides){
      m.wall(0x2c3337,x+k*.764,3.063+y*.45,24.221,1.501,3.635-y*.73)
      m.reflect(()=>m.wall(0x617882,x+k*.764,3.05+y*.45,24.25,1.364,3.48-y*.73))
      m.box(brass,x+k*.218,2.6+y*.53,24.327,.064,.628,.078)
    }
  }
  if(m.near){
    for(let i=0;i<6;i++){
      const y=.681-i*.144,x=-38.23,z=13.94+i*.41
      m.box(0x9a8e81,x,y,z,7.64,.21,6.75)
    }
    for(let j=0;j<2;j++){
      const x=-39.54+j*3.28,z=13.416+j*3.58
      m.reflect(()=>m.drum(0x314149,x,2.276,z,1.665,3.018,18))
      m.drum(0x83898a,x,3.934,z,1.73,.284,18)
      m.at(x,0,z,0,()=>m.radial(10,1.673,2.295,()=>m.box(steel,0,0,0,.072,3.11,.06)))
    }
    for(let j=0;j<5;j++){
      const x=-27.23+j*3.13
      m.box(0x56595c,x,2.773,24.4,2.716,1.74,.282)
      m.wall(0xe3dfcf,x,2.8,24.566,2.424,1.471)
      m.wall(0x726757,x,3.161,24.582,1.77,.062)
      m.wall(0xa48372,x,2.887,24.598,1.118,.214)
    }
  }
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function middle(m) {
  // Slabs stepping above the inclined atrium glazing.
  // Carry the upper slab over the recessed west lobby and pavement.
  volume(m,-11.383,-8.614,89.216,26.751,5.15,29.712,1.34,3.636,0x85979f,'f')
  volume(m,-9.883,-9.981,86.2,23.862,29.712,33.281,1.34,3.636)
  volume(m,-8.5,-10.281,83.33,23.38,33.281,36.46,1.34,3.636)
  volume(m,-8.285,-11.57,76.94,20.58,36.46,40.64,1.34,3.636)
  for(const x of [-26.41,-4.8,16.81]){
    volume(m,x,1.71,11.03,11.51,16.8,41.11,1.166,3.5,0x71848e,'b',steel)
    if(m.near){
      for(const side of sides)m.box(silver,x+side*5.54,29.28,7.41,.101,24.71,.168)
      m.box(silver,x,41.192,7.42,11.71,.15,.52)
    }
  }
  for(const [x,w,z,h] of [[-42.74,19.67,5.18,17.88],[-14.73,10.47,18.116,20.17],[9.343,16.72,18.116,20.19]]){
    m.at(x,0,z,0,()=>{
      const l=-w*.5,r=w*.5,y=h+7.118
      m.reflect(()=>m.face(0x637983,[l,h,0],[r,h,0],[r,y,-10.237],[l,y,-10.237]))
      if(m.near){
        const n=Math.round(w/1.3)
        for(let i=0;i<=n;i++){
          const u=lerp(l,r,i/n)
          m.rod(silver,[u,h+.054,0],[u,y+.054,-10.237],.059,5)
        }
        for(let j=0;j<=5;j++){
          const b=lerp(h,y,j/5)+.073,d=lerp(0,-10.237,j/5)
          m.box(steel,0,b,d,w,.097,.12)
        }
      }
    })
  }
  // Deep upper core behind the skylights.
  m.at(-10.75,0,4.88,0,()=>glass(m,89.71,16.22,29.73,1.42,3.29))
  m.box(0x92979c,-9.21,41.271,-9.78,48.92,1.246,9.57)
  if(m.near)for(let i=0;i<10;i++){
    m.box(0x727476,-31+i*4.43,42.541,-10.51,2.67,1.77,4.46)
    m.box(0x525656,-31+i*4.43,43.463,-10.51,2.517,.117,4.05)
  }
}
export default function bank(m) {
  survey(m,...origin)
  m.at(0,0,0,a,()=>{lower(m);middle(m);slabWing(m)})
}
