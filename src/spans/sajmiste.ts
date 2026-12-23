import type {Builder,P} from '../mesh'
import {mix} from '../geo'
import {stick,type SpanModel} from './model'
import {yardAngle,stocks,cranes,offices,stores} from './assembly-pad'

// The left bank is a temporary assembly yard, not the finished road crossing.
// Its footprint, fence and access paths are from the December 2026 map.
// Equipment positions and erection stage are illustrative.
function crawler(m:SpanModel,foot:P,yaw:number,reach:number,height:number,color:number){
  const b=m.body
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const p=(r:number,h:number,d:number):P=>[foot[0]+c*r-s*d,foot[1]+h,foot[2]+s*r+c*d]
  const box=(r:number,h:number,d:number,w:number,t:number,l:number,paint:number)=>
    b.box(...p(r,h,d),w,t,l,paint,yaw,0,true,.63)
  for(const k of [-1,1]){
    box(k*1.83,.54,0,1.05,1.08,8.6,0x343739)
    box(k*1.83,1.04,0,1.08,.19,7.8,0x59636a)
  }
  box(0,1.32,0,4.8,.88,6.4,0x393b3e)
  box(0,2.42,-1.67,4.6,2.16,5.25,color)
  box(0,3.08,-4.47,5.4,3.55,2.3,0x414649)
  box(0,4.88,-4.47,5.47,.22,2.35,color)
  box(1.78,2.67,1.82,1.64,2.54,2.68,color)
  box(1.78,2.98,1.97,1.67,1.35,2.54,0x273d47)
  // Box lattice boom with a rear mast and two back stays.
  const boom=(t:number,k:number,h:number)=>p(k*.85,2.1+height*t+h,1.85+reach*t)
  const tip=boom(1,0,.55)
  for(const side of [-1,1]){
    for(const h of [-1,1])stick(b,boom(0,side,h),boom(1,side,h),.27,.27,color)
    for(let j=0;j<14;j++){
      const a=j%2?1:-1
      stick(m.detail,boom(j/14,side,a),boom((j+1)/14,side,-a),.17,.17,color)
    }
    const top=p(.74*side,11.6,-3)
    stick(b,p(1.16*side,2.52,0),top,.37,.37,0x50575c)
    b.tube(top,boom(.99,side,1),.063,0x313837,4)
    b.tube(top,p(1.72*side,4.61,-5.41),.088,0x303335,4)
  }
  box(0,11.6,-3,1.82,.26,.34,0x303335)
  box(0,tip[1]-foot[1],reach+1.85,2.35,1.75,1.2,color)
  const hook=p(0,height*.51,reach+1.85)
  for(const k of [-1,1])b.tube(boom(1,k*.52,.41),hook,.066,0x303137,4)
  b.box(...hook,.97,1.34,.71,0xda8928,yaw)
  m.lamps.box(tip[0],tip[1]+1.13,tip[2],.38,.54,.38,0xf53918)
}

// Approach girders rest on the cap bearings. The two sides end before the
// 166 m navigation opening, which has no road in the source network.
export function approaches(m:SpanModel){
  const b=m.body,f=m.detail,p=m.point
  for(const [start,end,k] of [[6,119,1],[285,400,-1]]){
    const d=(start+end)*.5,l=end-start
    m.box(b,d,0,-3.42,34.2,.54,l,0xafaca3,3)
    for(const side of [-1,1]){
      for(const r of [4.8,12.2]){
        m.box(b,d,r*side,-4.42,.82,1.58,l,0x867365)
        m.box(b,d,r*side,-5.17,1.9,.18,l,0x585e5d,14)
      }
      m.box(b,d,side*16.31,-3.77,.64,1.16,l,0xcacac0)
      m.rail(f,start,end,side*16.78,-2.02,.12,0xe9ac36)
      for(let a=start;a<=end;a+=5.2)m.box(f,a,side*16.78,-2.61,.14,1.19,.15,0xbb7b23)
      for(let a=start+3;a<end;a+=11){
        stick(f,p(a,side*12.3,-4.95),p(a,side*16.36,-3.72),.35,.35,0xa99b90)
      }
    }
    const front=k===1?end:start
    m.box(b,front,0,-4.12,33.2,1.98,.87,0x6c625a)
    m.box(f,front,0,-2.71,33,.79,.56,0xad492d)
    m.lamps.box(...p(front+.58*k,-15.35,-2.23),.74,1.21,.86,k===1?0xe73315:0x14df9d,m.angle)
    crawler(m,p(front-k*20,8,-3.14),m.angle+(k>0?Math.PI:0),29,31,0xda983d)
  }
}

export function assembly(m:SpanModel){
  const b=m.body,f=m.detail,land=m.roads.land
  const ground=(x:number,z:number):P=>[x,land.at(x,z)+.135,z]
  const angle=yardAngle,s=Math.sin(angle),c=Math.cos(angle)
  // 240 m section assembled parallel to the bank. The two springing points
  // are 166 m apart. It will be floated into position on barges.
  const p=(d:number,r:number,h:number):P=>[-1079-s*d+c*r,73.95+h,-423+c*d+s*r]
  const box=(mesh:Builder,d:number,r:number,h:number,w:number,t:number,l:number,color:number,kind=0)=>
    mesh.box(...p(d,r,h),w,t,l,color,angle,kind,true,.57)
  const steel=0xd5d9d7
  for(let d=4;d<240;d+=16.5){
    box(b,d,0,1.14,39,.68,2.7,0x96563a)
    for(const r of [-14,0,14]){
      const [x,,z]=p(d,r,0),y=land.at(x,z)
      b.box(x,(y+74.91)/2,z,4.52,75.41-y,3.94,0x66665b,angle,3)
    }
  }
  for(const side of [-1,1]){
    for(const r of [4.5,13.45]){
      box(b,120,side*r,2.78,1.22,2.67,240,steel)
      box(b,120,side*r,1.55,2.41,.25,240,0x868f93)
      box(b,120,side*r,4.02,2.66,.32,240,steel)
    }
    box(b,120,side*18.14,3.73,.77,1.23,240,steel)
    for(let d=2;d<240;d+=8.95){
      box(f,d,side*9.1,3.12,17.75,1.67,.36,0xb4bdc2)
      stick(f,p(d,side*13.63,1.54),p(d,side*18.13,3.7),.48,.33,steel)
    }
    for(const k of [-1,1]){
      const foot=k===1?37:203
      const a=p(foot,side*12.9,3.9),q=p(foot+11*k,side*11.4,12.43)
      stick(b,a,q,2.51,2.83,steel)
      box(f,foot+11*k,side*11.4,12.4,2.64,.32,2.81,0xaa6037)
      box(f,foot+11*k,side*11.4,7.35,1.31,7.04,1.31,0x9b4a32)
      for(const r of [-1,1])stick(f,p(foot+16*k,side*11.4+r*2,3.9),q,.3,.31,0x8d4029)
    }
  }
  // Temporary deck panels leave the stiffeners and openings visible.
  for(const d of [9,27,62,80,98,116,152,170,188,222]){
    for(const side of [-1,1])box(f,d,side*10.4,4.22,10.7,.22,17.76,0x959994,14)
  }
  for(const [x,z,yaw,reach,h,color] of cranes)crawler(m,ground(x,z),yaw,reach,h,color)

  function container(x:number,z:number,color:number,level=0,office=false){
    const y=land.at(x,z)+level*2.65
    f.box(x,y+1.26,z,2.74,2.85,11.98,color,.05,0,true,.62)
    f.box(x,y+2.68,z,2.95,.18,12.18,office?0xdddcd3:color,.05)
    if(office){
      f.box(x+.3,y+1.62,z-6.01,1.74,.92,.13,0x334653,.05)
      for(let i=-4;i<6;i+=3.3)f.box(x+1.38-.05*i,y+1.62,z+i, .14,1.05,1.88,0x354657,.05)
      f.box(x+.3,y+.97,z-6.05,2.71,.12,.31,0x708192,.05)
    }else{
      for(let i=-5;i<5.9;i+=1.5)f.box(x+1.42-.05*i,y+1.26,z+i,.15,2.75,.16,color,.05)
    }
  }
  for(const [i,[x,z]] of offices.entries()){
    container(x,z,0xc8c9c3,0,true)
    if(i<4)container(x,z,0x9aafbe,1,true)
  }
  for(const [i,[x,z]] of stores.entries())container(x,z,[0x8f3d2b,0x275a77,0x57665e,0xada59a][i%4])
  // Prefabricated sections and stock left on low timber sleepers.
  for(const [x,z,n] of stocks){
    for(let i=0;i<n;i++){
      const a=x+i*6.02,y=land.at(a,z)
      for(const k of [-1,1])f.box(a-1.36*k,y+.24,z+8.4*k,5.2,.52,1.34,0x72513d,angle)
      const color=i%3===0?0x8e664c:steel
      f.box(a,y+1.54,z,3.73,2.08,22.5,color,angle,0,true,.51)
      f.box(a,y+2.64,z,4.63,.25,22.5,color,angle)
    }
  }

  function fence(x:number,z:number,u:number,v:number){
    const n=Math.ceil(Math.hypot(u-x,v-z)/4.2)
    for(let i=0;i<n;i++){
      const a=ground(mix(x,u,i/n),mix(z,v,i/n)),d=ground(mix(x,u,(i+1)/n),mix(z,v,(i+1)/n))
      const h=(p:P,t:number):P=>[p[0],p[1]+t,p[2]]
      f.quad(h(a,-.25),h(a,2.23),h(d,2.23),h(d,-.25),i%9?0x577990:0xb9c2bc,0,undefined,.43)
      f.box(a[0],a[1]+1.13,a[2],.1,2.48,.11,0x414c50)
    }
  }
  fence(-1188,-460,-1137,-459)
  fence(-1122.42,-453.14,-1059.09,-453.47)
  fence(-1188,-460,-1198,-294)
  fence(-1198,-294,-1221,-162)

  // Temporary floodlight masts feed the same local light atlas as the roads.
  for(const [x,z] of [[-1118,-451],[-1142,-456],[-1063,-432],[-1117,-364],[-1109,-263],[-1165,-308],[-1113,-164]]){
    const [,y]=ground(x,z)
    f.box(x,y+.54,z,1.7,1.23,1.46,0x76604c)
    b.box(x,y+4.96,z,.17,9.93,.17,0x4d5c68)
    b.box(x,y+9.98,z,1.68,.59,.76,0x373c41)
    m.lamps.box(x,y+9.71,z,1.44,.11,.65,0xffefce)
    m.bulbs.push([x,y+9.6,z])
  }

  // Barge moored alongside the temporary landing on the left bank.
  const deck=(x:number,z:number,h:number,w:number,t:number,l:number,color:number)=>
    f.box(x,h,z,w,t,l,color,.092,0,true,.49)
  deck(-1044,-345,73.5,11.5,1.1,64,0x705242)
  for(let j=0;j<6;j++){
    const z=-373+j*11,x=-1044-.092*(z+345)
    for(const k of [-1,1])deck(x+k*4.51,z,71.72,1.84,4.21,2.14,0x554941)
    if(j!==1&&j!==4)continue
    const start=ground(x-13.72,z),end:P=[x-5.2,74.04,z]
    stick(f,start,end,4.78,.37,0x71665a)
  }
  deck(-1028,-344,71.86,15,2.07,65,0x393a39)
  deck(-1028,-344,72.88,15.13,.34,65.17,0x8d4329)
  deck(-1028,-344,73.53,13.14,1.36,59.6,0x697471)
  deck(-1028,-344,74.2,11.51,.12,53.5,0x4d4d45)
  deck(-1026,-367,75.41,8.05,3.14,8.52,0xd3d1c8)
  deck(-1026,-367,76.33,8.12,1,8.65,0x35494f)
  deck(-1026,-367,77.09,8.45,.35,8.77,0xb8beb7)
  for(const k of [-1,1]){
    for(let i=-3;i<=3;i+=2)deck(-1026+k*4.06-.092*i,-367+i,76.34,.18,1.14,.16,0xebded1)
    const z=-344+k*28.74,x=-1028-.092*(z+344)
    deck(x-6.87,z,73.55,.53,1.32,.54,0x282e2c)
    deck(x-11,z-k*7,74.43,.55,.92,.41,0x292b2b)
    f.tube([x-6.87,74.01,z],[x-11,74.77,z-k*7],.092,0x554431,5)
    for(const r of [-5,-2,1,4])deck(x+r,z,74.29,1.46,.25,1.83,0x353c3b)
  }
  for(let i=-2;i<=2;i++){
    deck(-1028+2.42*i,-340,74.78,1.63,1.05,32.82,0x868887)
    deck(-1028+2.42*i,-340,75.29,2.04,.16,32.86,0xadb4af)
  }
  deck(-1028,-367,78.63,.16,3.11,.19,0x454744)
  f.box(-1028,80.25,-367,.26,.41,.27,0xffcf58,0,12)
}
