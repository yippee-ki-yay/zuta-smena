import {pi,tau,rad,lerp,tint} from './kit.mjs'
import {ground,sides,bench,post,billboard} from './slavija-ne-common.mjs'
import {sign} from './lettering.mjs'

const origin=[558,684],datum=ground(...origin)
const y=(x,z)=>ground(x,z)-datum+.047
const red=0xb33832,green=0x48805a,rust=0x973f33,blue=0x295b79
const path=0xb79d8e,border=0xcaafa0,iron=0x3f4845,offwhite=0xe4e0d2
const ringPoint=(x,z,r,a,h)=>[x+r*Math.cos(a),y(x+r*Math.cos(a),z+r*Math.sin(a))+h,z+r*Math.sin(a)]
function paving(m,a,b,w,h=.022,tone=path){
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),n=Math.ceil(d/(m.near?1.54:3.4))
  function p(i,k,g=0){
    const x=lerp(a[0],b[0],i/n)-k*dz/d,z=lerp(a[1],b[1],i/n)+k*dx/d
    return [x,y(x,z)+h+g,z]
  }
  const u=w/2
  for(let i=0;i<n;i++){
    m.face(m.shade(tone,.027),p(i,-u),p(i,u),p(i+1,u),p(i+1,-u))
    if(m.near)for(const s of sides){
      const k=u*s+.107,r=k-.181
      m.face(border,p(i,r,.016),p(i,k,.016),p(i+1,k,.016),p(i+1,r,.016))
      if(s===1)m.face(0x958374,p(i+.005,-u,.013),p(i+.005,u,.013),p(i+.029,u,.013),p(i+.029,-u,.013))
    }
  }
}
function ring(m,x,z,r,R,col,h=.024,n=m.near?48:24){
  const p=(k,i)=>ringPoint(x,z,k,tau*i/n,h)
  const t=R-r>3.77&&m.near?3:1
  for(let j=0;j<t;j++){
    const a=lerp(r,R,j/t),b=lerp(r,R,(j+1)/t)
    for(let i=0;i<n;i++)m.face(m.shade(col,.028),p(a,i),p(a,i+1),p(b,i+1),p(b,i))
  }
}
function memorial(m){
  const u=542.18,v=716.67
  m.at(u,y(u,v),v,1.153,()=>{
    m.box(0xbfb9ae,0,.028,0,1.151,.212,1.091)
    m.box(0x77736d,0,.58,0,.632,1.007,.47)
    const p=(x,v)=>[x,1.164+.445*v,-v]
    m.face(0x333134,p(-.53,-.51),p(.53,-.51),p(.53,.51),p(-.53,.51))
    m.wall(0x181b21,0,.926,.506,1.067,.04)
    if(!m.near)return
    m.box(0x454348,0,1.028,.144,.781,.198,.232)
    sign(m,offwhite,'ПАРК',0,.809,.251,.059,.138)
    sign(m,offwhite,'ДУШАНА ЈОВАНОВИЋА',0,.698,.252,.031,.119)
    for(const side of sides)m.drum(0x9e9679,side*.431,.145,.188,.039,.112,6)
    // The small plaque on the slope is represented by its border and inscription lines.
    for(let j=0;j<6;j++){
      const a=.394-.092*j,b=j<2?.34:.269
      m.rod(0xc7c7ca,p(-b,a),p(b,a),j===0?.012:.007,4)
    }
  })
}
function slide(m,x,z,ang){
  m.at(x,y(x,z)+.092,z,ang,()=>{
    for(const s of sides){
      const d=s*.378
      m.rod(red,[-1.608,0,d],[-.73,1.851,d],.042,6)
      m.rod(steel,[-.684,0,d],[-.684,1.72,d],.038,6)
      m.rod(red,[-.708,1.406,d],[-.821,2.093,d],.054,6)
      m.ball(red,-.817,2.095,d,.128,.143,.114,7,4)
    }
    m.box(red,-.512,1.381,0,.607,.161,.838)
    const pts=[[-.263,1.43],[.092,1.359],[.362,1.218],[1.284,.427],[1.59,.268],[2.141,.203]]
    for(let i=1;i<pts.length;i++){
      const [x,h]=pts[i-1],[X,H]=pts[i]
      m.face(0xceb19a,[x,h,-.416],[x,h,.416],[X,H,.416],[X,H,-.416])
      for(const s of sides)m.rod(red,[x,h+.064,.397*s],[X,H+.064,.397*s],.091,6)
    }
    for(let j=0;j<6;j++)m.box(rust,-1.48+j*.087,.148+j*.214,0,.176,.067,.748)
  })
}
const steel=0x747d7d
function swing(m,x,z,ang){
  m.at(x,y(x,z)+.113,z,ang,()=>{
    for(const s of sides)for(const k of sides)
      m.rod(steel,[2.22*s,-.153,1.147*k],[2.12*s,2.743,0],.063,6)
    m.rod(steel,[-2.274,2.714,0],[2.274,2.714,0],.066,7)
    for(const s of sides){
      const u=.986*s
      m.box(s>0?red:blue,u,.541,0,.669,.098,.376)
      for(const k of sides){
        m.rod(iron,[u+.283*k,.544,-.126],[u+.373*k,2.721,0],.018,4)
        m.rod(iron,[u+.283*k,.544,.126],[u+.373*k,2.721,0],.018,4)
      }
    }
  })
}
function play(m) {
  // The two circular paths and terraces follow OSM ways 97693556, 97693560
  // and the surveyed playground crescent against Kralja Milutina.
  paving(m,[516.79,761.51],[526.721,730.736],4.176)
  paving(m,[492.88,709.82],[521.81,718.116],4.76)
  paving(m,[539.65,714.558],[573.12,691.04],4.704)
  paving(m,[573.14,689.49],[589.72,656.244],5.333)
  paving(m,[574.038,690.438],[581.17,698.086],3.618)
  paving(m,[591.73,642.467],[585.447,616.04],4.802)
  paving(m,[601.221,647.42],[620.824,644.867],4.138)
  ring(m,573.06,689.27,0,4.67,path,.072)
  ring(m,531.08,721.13,6.154,10.672,path,.066)
  ring(m,531.08,721.13,6.03,6.36,border,.083)
  ring(m,594.304,649.53,0,8.639,path,.061)
  ring(m,594.304,649.53,0,6.236,0x995e55,.108)
  ring(m,594.304,649.53,4.375,4.599,0xb8b19a,.151)
  const p=(r,j)=>ringPoint(531.08,721.13,r,pi*(1.163+j*.663/24),.065)
  for(let i=0;i<24;i++){
    const tone=i<10||i>18?0x95584e:0x61816e
    m.face(m.shade(tone,.022),p(10.692,i),p(10.692,i+1),p(20.876,i+1),p(20.876,i))
  }
  if(!m.near)return
  swing(m,519.193,708.302,-.966)
  swing(m,595.627,647.456,.791)
  slide(m,538.342,706.758,.713)
  slide(m,591.74,652.32,-1.412)
  for(const [x,z,c] of [[524.29,705.31,blue],[533.34,706.747,red],[596.57,652.27,green]]){
    m.at(x,y(x,z)+.098,z,1.546,()=>{
      m.drum(steel,0,.253,0,.149,.481,7)
      m.rod(c,[-1.216,.267,0],[1.267,.847,0],.104,5)
      for(const k of sides){
        m.box(c,k*1.121,.616+k*.255,0,.375,.116,.425)
        m.rod(iron,[k*.793,.534+k*.196,0],[k*.793,.872+k*.196,0],.033,4)
        m.rod(iron,[k*.793,.872+k*.196,-.224],[k*.793,.872+k*.196,.224],.031,5)
      }
    })
  }
  for(const [x,z] of [[602.32,644.24],[597.61,640.55],[589.81,641.29],[586.31,653.78],[592.85,659.32],[601,656.17],[603.71,648.99]]){
    bench(m,x,y(x,z)+.065,z,Math.atan2(x-594.32,649.53-z))
  }
  for(const [x,z,a] of [[590.96,665.66,2.07],[587.92,672.89,2.07],[582.48,684.22,2.07],[515.32,722.159,-1.44],[514.551,713.71,2.48],[537.71,735.018,2.71],[545.196,718.259,1.81],[547.454,704.291,-.891],[564.497,690.846,-.572],[542.261,728.893,1.798],[507.041,716.049,2.89]]){
    bench(m,x,y(x,z)+.031,z,a)
  }
  for(const [x,z] of [[518.073,724.362],[531.08,721.13],[539.127,728.912],[548.869,711.142],[573.833,686.79],[606.507,650.591],[586.117,658.249],[561.437,695.268],[531.731,732.747]])post(m,x,y(x,z)+.043,z,3.937)
  // Short stairs where the upper promenade meets the sloping garden.
  for(let i=0;i<5;i++){
    const x=549.16+i*.358,z=707.633-i*.249,h=y(x,z)+.031*i
    m.at(x,h,z,-.608,()=>m.box(0xb5aaa0,0,.03,0,.561,.214,4.253,'d'))
  }
  for(const k of sides)m.rod(iron,[547.96+k*1.186,y(547.96,708.534)+.833,708.534+k*1.695],[552.023+k*1.186,y(552.023,705.712)+1.156,705.712+k*1.695],.037,6)
}

function shrub(m,x,z,r,c,h=.391){
  const b=y(x,z)
  if(!m.near){m.drum(c,x,b+h*.36,z,r,h,6,r*.713);return}
  const angle=r*17.91
  const pt=(i,v,dy=0)=>[x+Math.sin(angle+i*tau/6)*r*v,b+dy,z+Math.cos(angle+i*tau/6)*r*v]
  const q=[x,b+h,z]
  const crown=Array.from({length:6},(_,i)=>pt(i,.719+m.random()*.197,h*(.57+.217*m.random())))
  for(let i=0;i<6;i++){
    const s=pt(i,1,-.071),t=pt(i+1,1,-.071)
    const a=crown[i],d=crown[(i+1)%6]
    m.face(m.shade(c,.107),s,t,d,a)
    m.tri(m.shade(tint(c,1.063),.099),a,d,q)
    // Individual sprays break the silhouette near the path.
    if(i%2===1){
      const dx=Math.cos(angle+i*tau/6)*.136,dz=-Math.sin(angle+i*tau/6)*.136
      const p=pt(i,.968,h*(1.064+m.random()*.126))
      const A=[a[0]-dx,a[1]-.144,a[2]-dz],B=[a[0]+dx,a[1]-.144,a[2]+dz]
      const leaf=m.shade(tint(c,1.099),.147)
      m.tri(leaf,A,B,p);m.tri(leaf,B,A,p)
    }
  }
}
function garden(m) {
  const wine=0x703e35,leaf=0x506237
  for(let j=0;j<30;j++){
    const a=j*tau/30,x=531.08+Math.cos(a)*3.857,z=721.13+Math.sin(a)*3.859
    shrub(m,x,z,.879,m.shade(wine,.186),.57+m.random()*.164)
  }
  for(const [x,z,w,d,c] of [[557,651,9,4,leaf],[562,645,8,3,green],[559,657,4.5,3,wine],[554,662,6,7,leaf],[559,686,4,8,wine],[576,674,4,5,leaf],[573,703,5,3,leaf],[598,675,4,4,wine],[607,665,4,3,leaf],[511,731,4,7,leaf],[530.85,738.79,3.14,4.24,leaf],[544,723,3,4,wine],[521,690,6,4,leaf],[532,681,4,3,leaf],[513,698,4,4,leaf]]){
    const n=m.near?16:2
    for(let j=0;j<n;j++){
      const a=j*2.399,r=Math.sqrt(j/n)*.47
      shrub(m,x+w*r*Math.sin(a),z+d*r*Math.cos(a),m.near?.583+m.random()*.731:1.667,m.shade(c,.148),.293+m.random()*.378)
    }
  }
}
function kiosk(m){
  m.box(0x2c3642,0,1.124,0,3.726,2.748,1.897,'d')
  m.box(0xc53238,0,2.594,0,3.957,.437,2.131)
  m.box(0x732d30,0,2.844,0,4.092,.092,2.2)
  m.wall(0x533636,0,.518,1.009,3.756,1.092)
  m.reflect(()=>m.wall(0x596879,0,1.699,.978,3.526,1.166))
  m.box(0xb3a492,0,1.079,1.15,3.734,.11,.52)
  if(!m.near)return
  m.lit(()=>sign(m,offwhite,'MOJ KIOSK',0,2.468,1.119,.253,.166))
  for(let j=-3;j<=3;j++)m.box(iron,j*.542,1.68,.99,.064,1.379,.089)
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.276
    for(let k=0;k<3;k++){
      if(k>0&&j>3&&j<8)continue
      m.wall([0xc8a87e,0xd45043,0xf1eee6,0x316b92][(j+3*k)%4],x,.558+k*.853,1.044,.247,.296)
      m.wall(0x574444,x,.608+k*.853,1.06,.219,.038)
    }
  }
  for(const s of sides){
    m.at(s*1.888,0,0,-s*pi*.5,()=>{
      m.wall(0xb72a31,0,1.148,.03,1.904,2.295)
      m.wall(0x862933,0,1.281,.068,1.412,1.858)
      m.lit(()=>sign(m,0xf7ce75,'KIOSK',0,1.153,.11,.218,.16))
    })
  }
  m.at(0,0,-.996,pi,()=>{
    m.wall(red,0,1.281,.024,3.732,2.456)
    m.wall(0x253341,-.944,1.313,.059,1.116,2.317)
    m.wall(0x50717e,-.937,1.77,.082,.848,.989)
    m.wall(0xf4e0be,-1.27,1.211,.096,.202,.032)
    m.wall(0x943435,.558,1.529,.048,2.19,.894)
    for(let i=0;i<3;i++)m.wall(0xe2bd85,.559,.684+i*.091,.073,1.338,.047)
    sign(m,0xfff8ea,'MOJ KIOSK',.558,1.513,.077,.218,.129)
  })
}
function shelter(m,w) {
  m.box(iron,0,2.496,0,w,.147,1.742)
  m.box(0x87898b,0,2.605,0,w+.187,.091,1.828)
  m.reflect(()=>m.wall(0x567179,0,1.318,-.571,w-.271,2.192))
  for(const i of [-.467,-.18,.18,.467])m.box(iron,w*i,1.121,-.493,.084,2.756,.083,'d')
  for(const s of sides){
    m.box(iron,s*w*.467,1.095,.513,.086,2.776,.084,'d')
    m.at(s*w*.467,0,-.017,-s*pi*.5,()=>{
      m.box(iron,0,1.264,0,1.149,2.325,.118)
      m.lit(()=>{
        m.wall(0xa83932,0,1.242,.071,1.03,2.137)
        m.archFill(0xe79e5a,0,1.119,.091,.424,.513,11)
        sign(m,offwhite,'BEOGRAD',0,.567,.104,.108,.149)
      })
    })
  }
  if(!m.near)return
  bench(m,0,.008,-.143,0,2.447)
  m.box(0x384b66,0,2.477,.858,3.757,.378,.078)
  m.lit(()=>sign(m,0xf2eee7,'ТРГ СЛАВИЈА',0,2.398,.923,.172,.143))
  m.wall(0xe4e1d2,-w*.297,1.447,-.524,.611,.861)
  for(let j=0;j<7;j++)m.wall(0x36557a,-w*.297,1.752-j*.099,-.508,.548,.032)
}
function transport(m){
  const yaw=68.46*rad
  const place=(x,z,a,fn)=>m.at(x,y(x,z),z,a,fn)
  place(497.78,718.16,yaw,()=>kiosk(m))
  for(const [x,z] of [[495.16,724.543],[499.417,735.184]])place(x,z,yaw,()=>shelter(m,5.314))
  if(m.near)place(490.36,713.094,yaw,()=>{
    for(let j=-2;j<=2;j++){
      const x=.783*j
      for(const s of sides)m.rod(steel,[x,-.146,s*.381],[x,.717,s*.381],.039,5)
      m.rod(steel,[x,.717,-.381],[x,.717,.381],.039,5)
    }
  })
  place(511.876,747.84,yaw,()=>{
    m.box(iron,0,.639,0,.102,1.494,.102,'d')
    m.box(0xe6ae22,0,1.22,0,.681,.718,.434)
    m.wall(0x36332a,0,1.362,.237,.469,.079)
    if(m.near)sign(m,iron,'POSTA',0,1.128,.243,.076,.169)
  })
  place(514.741,750.572,-.155,()=>{
    m.box(0x85817b,0,.051,0,2.31,.346,1.189)
    m.box(0x34393b,0,2.475,0,.487,5.25,.57)
    m.box(0x2d3033,0,4.959,0,8.941,4.576,.385)
    billboard(m,8.692,4.38,0,4.96,.275,1)
    for(const j of [-1,1])m.box(steel,j*2.547,4.932,-.252,.094,4.394,.139)
  })
}
export default function park(m) {
  m.at(-origin[0],0,-origin[1],0,()=>{
    garden(m)
    play(m)
    memorial(m)
    transport(m)
  })
}

