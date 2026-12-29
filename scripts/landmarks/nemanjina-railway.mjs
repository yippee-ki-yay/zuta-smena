import {opening as fit} from './ground.mjs'
import {scene,hull,edge,palette as p,level,pi,sin,cos,sides,indexed,pane,pilaster,frieze,classical,pediment,doors,stairs,hip,coat,flag,plaque} from './nemanjina-common.mjs'

// Ministry of Transport, now the railway offices and museum. The three
// mapped clock faces establish the tower's position on the western side.
const Y=87.47,limestone=0xccc0ae,light=0xddd2c0,rust=0xab9c8b
const ash=0x827467,glass=0x48565b,mull=0x504b43,tile=0x914833
function opening(m,x,y,w,h,arch=false,lit=false,fine=false,z=.124){
  ;[y,h]=fit(m,x,y,z,w,h,.32)
  if(h<.45)return
  pane(m,x,y,z,w,h,mull,glass,{arch,lit,sill:false})
  if(!m.near)return
  for(const s of sides){
    m.wall(mull,x+s*w*.254,y,z+.092,.046,h)
    if(fine)m.box(light,x+s*(w*.5+.261),y,z+.069,.244,h+.558,.271,'bt')
  }
  frieze(m,light,x,y-h*.5-.166,w+.56,.241,z,.322)
  if(fine)frieze(m,light,x,y+h*.5+.211,w+.913,.321,z,.521)
}
function face(m,w,n,order=false,portal=false,back=false,base=0){
  const rise=order?27.211:25.951
  m.dressed(()=>{
    m.box(rust,0,2.628,-.22,w+.014,12.671,.551,'btd')
    m.box(0x958575,0,-.596,-.077,w+.046,4.339,.335,'btd')
    m.box(limestone,0,(rise+8.652)/2,-.138,w+.046,rise-8.651,.369,'btd')
  },2)
  for(const [y,h,d] of [[1.653,.198,.323],[8.856,.573,.829],[22.661,.567,.71],[rise-.06,.52,.976]])
    frieze(m,light,0,y,w+.176,h,.019,d)
  if(m.near){
    indexed(9,7.137,(y,i)=>{
      m.wall(ash,0,5.184+y,.082,w+.033,.051)
      if(!back)indexed(2*n,w,(x,j)=>m.wall(ash,x+(i%2?.599:-.38),y+5.579,.086,.034,.769))
    })
    frieze(m,rust,0,8.286,w+.082,.325,.024,.416)
    frieze(m,rust,0,22.261,w+.03,.223,.066,.504)
    if(!back)indexed(Math.round(w/.703),w,x=>m.box(light,x,rise-.49,.332,.332,.613,.491,'bt'))
  }
  const centered=portal&&n%2!==0
  indexed(n,w,(x,i,bay)=>{
    const lit=j=>(i*11+n*9+j*13)%32===2
    if(centered&&i===(n-1)/2){
      const foot=base+.656
      m.archFill(0x383430,0,6.271,.221,1.699,1.699,13,6.271-foot)
      m.arch(light,0,6.271,.361,1.702,1.702,.257,.211,13,6.271-foot)
      doors(m,0,foot,.256,3.231,3.775)
      if(m.near){
        for(let j=-4;j<=4;j++)m.wall(mull,j*.351,5.655,.283,.056,1.716)
        frieze(m,light,0,6.169,3.173,.223,.242,.166)
        for(const s of sides){
          plaque(m,2.467*s,base+2.897,.381,s<0?'ЖЕЛЕЗНИЦЕ':'СРБИЈЕ',.892,.594,0x8e7447)
          m.box(ash,s*2.082,base+.591,1.132,.533,1.368,1.847,'b')
          m.box(light,s*2.082,base+1.247,1.132,.583,.12,1.928,'b')
        }
      }
      stairs(m,0,foot,.26,3.792,7)
      flag(m,-.267,8.471,.614,4.273,2.886)
    }else{
      if(m.near)opening(m,x,.479,1.373,1.361,false,false,false,.178)
      opening(m,x,3.301,1.714,2.273,false,false)
      opening(m,x,6.844,1.761,2.259,false,lit(0))
    }
    for(let j=0;j<3;j++){
      const y=11.329+j*4.077
      if(back&&m.near)m.wall(glass,x,y,.186,1.705,2.284)
      else opening(m,x,y,1.728,2.347,false,lit(1+j),order)
    }
    opening(m,x,order?24.981:24.546,1.688,order?2.294:1.671,false,lit(5))
    if(!back&&order&&i<n-1&&!portal)pilaster(m,x+bay/2,9.079,.178,13.161,.706,light)
    if(!back&&m.near&&!portal&&i%4===1){
      m.box(0xe2dcd1,x+.574,17.03,.369,.871,.524,.516,'b')
      for(let j=-1;j<=1;j++)m.wall(ash,x+.676,17.028+j*.108,.631,.423,.052)
    }
  })
  if(portal){
    m.box(limestone,0,26.716,.069,w+.189,1.718,1.146,'b')
    for(const k of [-1.5,-.5,.5,1.5])
      classical(m,k*w*.285,9.113,1.105,17.473,.876,light,'corinthian')
    frieze(m,limestone,0,27.268,w+.415,.927,.091,2.451)
    pediment(m,0,27.661,2.371,w+1.29,3.64,light)
    if(m.near){
      coat(m,0,28.849,2.471,1.761)
      for(const s of sides)for(let i=0;i<10;i++){
        const t=i/10
        m.rod(light,[s*w*(.028+.421*t),28.11,2.448],[s*w*(.051+.421*t),28.584,2.473],.101,5,.038)
      }
    }
  }
}
function clock(m){
  const c=0x47453e,r=1.398
  m.rod(c,[0,0,-.315],[0,0,.132],r+.247,m.near?30:13,r+.241,true)
  m.rod(0xf3e5c4,[0,0,.151],[0,0,.197],r,m.near?30:13,r,true)
  if(!m.near)return
  for(let j=0;j<60;j++){
    const a=pi*j/30
    const mark=j%5===0
    const outer=radial=>[radial*sin(a),radial*cos(a),.218]
    m.rod(c,outer(r-.03),outer(r-(mark?.324:.126)),mark?.043:.015,4)
  }
  for(const [h,a] of [[.81,.962],[1.178,-1.926]])m.rod(c,[0,0,.238],[h*sin(a),h*cos(a),.238],.072,5,.046)
  m.rod(c,[0,0,.251],[0,0,.303],.148,8,.138,true)
}
function tower(m){
  m.at(-142.828,Y+25.548,75.72,.021,()=>{
    m.dressed(()=>{
      m.box(limestone,0,4.29,0,10.26,9.044,10.26,'d')
      m.box(light,0,11.73,0,6.571,5.96,6.571,'d')
    },2)
    for(const [h,w,t] of [[1.314,10.84,.213],[1.698,10.96,.434],[8.601,11.638,.75],[9.291,11.132,.523],[9.738,7.767,.344],[14.53,7.372,.596]])
      m.box(light,0,h,0,w,t,w)
    for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
      if(i!==3)m.at(0,12.11,3.301,0,()=>clock(m))
      else pane(m,0,12.161,3.306,1.512,2.035,mull,glass,{arch:true})
      pane(m,0,4.829,5.134,3.199,4.399,mull,0x3a4145,{sill:false})
      for(const a of sides){
        if(m.near)classical(m,2.611*a,1.877,5.476,6.443,.412,light)
        pilaster(m,4.38*a,1.798,5.16,6.567,.801,light)
        pilaster(m,2.633*a,9.974,3.321,4.456,.636,light)
      }
      if(m.near)indexed(12,10.563,x=>m.box(light,x,7.95,5.498,.363,.484,.724,'b'))
      m.arch(light,0,12.024,3.658,1.732,1.732,.204,.351,10,.213)
    })
    m.dressed(()=>m.lathe(0x4b837d,0,14.516,0,[[3.84,0],[3.891,.331],[3.401,.683],[3.146,1.468],[2.623,2.442],[1.834,3.277],[.81,3.713],[.425,3.962]],m.near?20:10),7)
    m.drum(p.copper,0,18.942,0,.434,1.089,9,.26)
    m.ball(0x8a7849,0,19.62,0,.316,.391,.316,8,4)
    m.rod(0x736147,[0,19.7,0],[0,20.841,0],.046,5)
  })
}
export default function build(m){
  scene(m,-118,454,()=>{
    hull(m,-8148725,Y-4.11,30.037,limestone,0x7b7064)
    const run=(a,b,n,type=0)=>edge(m,a,b,w=>m.at(0,Y,0,0,()=>face(m,w,n,type===1||type===2,type===2,type===3,level((a[0]+b[0])/2,(a[1]+b[1])/2)-Y)))
    run([-90.02,21.32],[-109.921,21.227],5,1)
    run([-109.9,17.979],[-127.075,17.86],3,2)
    run([-127.092,21.107],[-146.462,21.057],5,1)
    run([-146.49,21.129],[-146.768,51.071],8)
    run([-148.891,51.122],[-149.072,65.714],4,1)
    run([-151.168,65.663],[-151.355,86.307],3,2)
    run([-149.267,86.204],[-149.341,102.436],4,1)
    run([-147.253,102.429],[-147.566,133.153],8)
    run([-147.463,133.17],[-126.329,133.274],6,3)
    run([-126.363,135.782],[-109.471,135.809],5,3)
    run([-109.546,133.393],[-91.066,133.442],5,3)
    run([-91.032,133.433],[-90.751,103.051],8)
    run([-88.963,103.115],[-88.764,88.045],4,1)
    run([-87.277,88.036],[-87.068,68.754],3,2)
    run([-88.504,68.84],[-88.469,52.441],4,1)
    run([-90.217,52.424],[-89.949,21.333],8)
    m.at(-118.874,Y,76.935,.009,()=>{
      for(const h of [-50.048,-27.074,-.187,28.25,51.356])hip(m,0,25.964,h,46.872,8.154,2.441,tile)
      for(const a of sides)m.at(23.634*a,25.952,0,pi/2,()=>hip(m,0,0,0,111.136,8.376,2.318,tile))
    })
    tower(m)
  })
}
