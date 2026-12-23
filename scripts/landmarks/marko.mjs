import {pi,rad,sin,cos,range,tint} from './kit.mjs'
import {cupola} from './ornament.mjs'
import {barrel,cross,litWindow,mosaic} from './church.mjs'
const stone=0xf3e4d2,trim=0xd9c7af,ash=0x908278,red=0x9e564c,roof=0x484344,glass=0x241f22,iron=0x383437
const sides=[-1,1]
const wall=(m,x,y,z,w,h,d)=>m.dressed(()=>m.box(stone,x,y,z,w,h,d),4)
function courses(m,x,y,z,w,d) {
  m.box(ash,x,y,z,w+.21,.241,d+.21)
  m.box(trim,x,y+.216,z,w+.494,.185,d+.494)
  m.box(roof,x,y+.376,z,w+.602,.157,d+.602)
}
function stripeArch(m,x,y,z,r,w) {
  const n=m.near?13:7
  m.arch(trim,x,y,z,r,r,w,.352,n)
  if(!m.near)return
  m.arch(red,x,y,z+.042,r-.107,r-.107,.125,.161,n)
  m.arch(red,x,y,z+.042,r+w-.045,r+w-.045,.126,.161,n)
  for(let i=1;i<n;i++){
    const a=pi*i/n
    m.rod(red,[x+cos(a)*r,y+sin(a)*r,z+.046],[x+cos(a)*(r+w),y+sin(a)*(r+w),z+.046],.049,4)
  }
}
function spandrel(m,x,y,z,r) {
  // Open arches in the entrance arcade with an extrados course.
  m.at(x,y,z,0,()=>{
    const n=m.near?13:5
    for(let j=0;j<n;j++){
      const a=pi*j/n,b=pi*(j+1)/n
      const p=t=>[r*cos(t),r*sin(t),0]
      m.dressed(()=>m.face(stone,p(b),p(a),[r*cos(a),r+1.199,0],[r*cos(b),r+1.199,0]),4)
      m.face(ash,p(a),p(b),[r*cos(b),r*sin(b),-1.028],[r*cos(a),r*sin(a),-1.028])
    }
    stripeArch(m,0,0,.095,r-.173,.715)
  })
}
function tower(m,big){
  const w=big?13.41:7.12, r=w*.524
  const h=big?9.451:5.328
  const n=8,face=r*cos(pi/n)
  m.drum(ash,0,.192,0,r*1.057,.452,n,r*1.057,pi/n,false)
  m.dressed(()=>m.drum(stone,0,h*.498,0,r,h,n,r,pi/n,false),4)
  m.radial(8,face,0,()=>{
    const R=r*.349
    m.archFill(stone,0,h-.371,.029,R+.175,.891*R,9)
    m.arch(roof,0,h-.445,.377,R+.021,R,.439,.817,m.near?11:6)
    m.arch(trim,0,h-.488,.19,R-.096,R-.148,.145,.21,8)
    litWindow(m,0,.738,.079,r*.271,h-.707,red,glass,m.near)
    if(!m.near)return
    stripeArch(m,0,h-.873,.275,r*.154,r*.154)
    for(const k of sides){
      const x=k*r*.303
      m.box(red,x,h*.49,.056,.158,h-.371,.307,'b')
      m.box(trim,x,h*.49,.104,.095,h-.383,.281,'b')
    }
  })
  cupola(m,roof,0,h-.179,0,r*1.023,r*.911,16)
  cross(m,0,h+r*.859,0,big?3.739:2.203,iron)
}
function bellTower(m) {
  wall(m,0,16.9,25.847,9.659,37.942,10.781)
  wall(m,0,36.803,25.837,9.651,6.684,10.782)
  courses(m,0,33.286,25.852,9.682,10.812)
  courses(m,0,39.94,25.827,9.841,10.798)
  m.at(0,0,25.847,0,()=>{
    m.radial(4,0,0,(i)=>{
      if(i===2)return
      const d=i===0?5.444:4.858
      m.at(0,0,d,0,()=>{
        for(const s of sides)wall(m,s*3.925,22.524,.224,1.156,21.387,.647)
        litWindow(m,0,14.048,.129,.844,16.057,red,glass,false)
        for(const s of sides)m.arch(red,s*1.279,29.448,.265,.429,.482,.157,.127,8,.892)
        litWindow(m,0,33.913,.068,4.382,4.352,red,glass,false)
        stripeArch(m,0,36.242,.468,2.296,1.018)
        for(const s of sides){
          m.drum(trim,s*.677,35.63,.428,.135,3.709,8)
          m.arch(trim,s*1.377,36.134,.348,.494,.576,.284,.276,8)
        }
        m.arch(trim,0,36.981,.36,.604,.613,.209,.246,8)
        m.arch(roof,0,36.517,.416,3.476,3.476,.325,.89,16)
      })
    })
    m.box(tint(roof,1.13),0,40.563,0,8.379,.586,8.433)
    cupola(m,roof,0,40.73,0,4.296,3.871,14)
    cross(m,0,44.425,0,2.188,iron)
  })
}
function porch(m) {
  const n=m.near?8:3
  for(let j=0;j<n;j++)m.box(trim,0,1.462*(j+1)/n-2,31.694,40.563-j/n*1.44,4,7.125-5.376*j/n)
  m.box(ash,0,.042,25,40.104,2.617,13.453)
  for(const s of sides){
    m.at(s*12.353,0,31.184,0,()=>{
      for(let j=0;j<4;j++){
        const x=4.826*(j-1.5)
        m.drum(trim,x,5.53,.016,.377,8.235,12,.338)
        m.box(ash,x,1.878,0,1.216,.888,1.214)
        m.box(trim,x,2.35,0,1.111,.234,1.127)
        m.drum(ash,x,9.116,.014,.47,.839,8,.719)
        m.box(trim,x,9.502,0,1.449,.326,1.418)
        if(m.near)range(4,-.497,.497,k=>m.ball(cream,x+k,9.224,.461,.133,.266,.123,6,4))
      }
      for(let j=-1;j<=1;j++){
        const x=4.826*j
        spandrel(m,x,9.427,.539,2.419)
        litWindow(m,x,3.069,-6.454,1.113,5.293,red,glass,true)
        m.arch(red,x,8.108,-6.423,1.654,1.864,.16,.24,10,6.073)
      }
      wall(m,0,13.116,-1.838,15.263,1.003,5.01)
      courses(m,0,13.288,-1.847,15.32,5.02)
      m.face(roof,[-7.83,13.751,.693],[7.83,13.751,.693],[7.83,15.406,-6.733],[-7.83,15.406,-6.733])
    })
  }
  m.at(0,0,31.812,0,()=>{
    wall(m,0,6.931,-.936,9.757,12.74,1.959)
    barrel(m,0,13.096,.218,4.894,2.146,2.564,stone,roof,ash)
    stripeArch(m,0,9.007,.263,3.494,.829)
    m.archFill(red,0,8.891,.091,2.209,2.447,12,7.435)
    m.archFill(iron,0,6.481,.164,1.928,1.783,12,5.037)
    m.wall(0x503334,0,3.533,.196,3.746,4.117)
    if(m.near){
      m.wall(0x2f2524,0,3.53,.246,.079,4.104)
      for(const s of sides){
        m.box(trim,s*2.079,4.03,.211,.366,5.244,.338)
        m.box(0xb59242,s*.131,3.618,.297,.095,.425,.101)
      }
      mosaic(m,0,8.021,.177,1.615,0x637c9a,0x962d37)
      for(const s of sides)m.drum(cream,s*3.529,6.067,.143,.21,6.331,8)
    }
  })
}
const cream=0xf2e0bf
function sideNave(m){
  wall(m,0,9.52,15.094,39.748,23.076,19.093)
  courses(m,0,20.937,15.111,39.842,19.349)
  for(const s of sides){
    range(5,6.281,17.964,x=>litWindow(m,s*x,16.407,24.741,.584,3.091,red,glass,false))
    m.at(s*19.914,0,15.185,-s*pi/2,()=>{
      for(const k of [-6.873,0,6.873]){
        litWindow(m,k,4.524,.11,1.39,7.248,red,glass,true)
        stripeArch(m,k,10.874,.362,1.267,.739)
        litWindow(m,k,15.074,.112,.763,4.612,red,glass,false)
      }
    })
  }
  m.face(roof,[-20.13,21.402,24.975],[20.13,21.402,24.975],[15.768,25.449,13.012],[-15.768,25.449,13.012])
}
function nave(m){
  wall(m,0,10.347,-5.23,39.525,25.37,42.318)
  wall(m,0,24.389,-5.23,31.761,10.823,37.719)
  m.at(0,0,-5.23,0,()=>{
    wall(m,0,30.453,0,21.636,11.027,21.636)
    courses(m,0,35.271,0,21.667,21.671)
    m.box(roof,0,36.199,0,21.877,.876,21.821)
    m.box(ash,0,37.741,0,15.995,2.417,15.938)
    m.radial(4,0,0,i=>{
      const axial=i===0||i===2
      const z=axial?17.99:19.15
      wall(m,0,20.804,z-2.639,15.575,18.027,5.113)
      barrel(m,0,29.799,z,7.824,5.546,11.23,stone,roof,trim)
      stripeArch(m,0,26.207,z+.341,4.933,.969)
      for(const x of [-2.533,0,2.533])litWindow(m,x,15.832,z+.152,1.231,11.294-(x?1.621:0),red,glass,true)
      if(!axial){
        wall(m,0,6.589,19.057,6.588,16.731,8.282)
        barrel(m,0,14.936,23.32,3.305,2.419,4.76,stone,roof,ash)
        litWindow(m,0,1.302,23.287,3.026,5.663,red,glass,false)
        stripeArch(m,0,5.347,23.519,1.785,.937)
      }
    })
    m.at(0,38.663,0,0,()=>tower(m,true))
  })
  for(const s of sides)for(const k of sides){
    const x=s*16.913,z=-5.533+k*16.77
    m.at(x,0,z,0,()=>{
      wall(m,0,11.758,0,9.374,27.496,9.353)
      courses(m,0,24.953,0,9.411,9.424)
      m.radial(4,4.727,0,i=>{
        litWindow(m,0,15.1,.034,1.633,7.303,red,glass,true)
        stripeArch(m,0,21.308,.269,1.778,.847)
        m.arch(trim,0,21.421,.306,3.626,3.781,.354,.372,13)
        if((i===1&&s===1)||(i===3&&s===-1)){
          litWindow(m,0,3.199,.052,1.493,7.183,red,glass,true)
          stripeArch(m,0,9.719,.246,1.641,.707)
        }
      })
      m.box(roof,0,25.831,0,9.033,1.216,9.097)
      m.at(0,26.327,0,0,()=>tower(m,false))
    })
  }
  m.at(0,0,-25.243,pi,()=>{
    m.dressed(()=>m.drum(stone,0,10.519,0,6.745,25.516,8,6.745,pi/8,false),4)
    cupola(m,roof,0,23.213,0,6.876,4.413,8)
    m.radial(8,6.241,0,i=>{
      if(i===0||i===1||i===7)litWindow(m,0,7.086,.045,.979,10.571,red,glass,true)
    })
  })
}
export default function marko(m){
  m.at(0,0,0,41.31*rad,()=>{
    nave(m)
    sideNave(m)
    bellTower(m)
    porch(m)
  })
}
