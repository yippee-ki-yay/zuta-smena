// Nikolajevska crkva on Njegoševa, viewed from the lower end of Gardoš.
// The restored yellow façade and openwork Baroque helmet are based on the
// newer southern and western photographs, with the long axis from OSM.
import {pi,rad,cos,sin,range} from './kit.mjs'
import {archWindow,archStones,clay,cream,brass,iron,sides,site,nikola} from './zemun-kit.mjs'
const ochre=0xf5c967,shadow=0xdeb063,sand=0xffe4ae,stone=0xd8c5a8,copper=0x4d4b3b,oak=0x583022
const pitch=-26*rad

function clock(m){
  // Four dark clock faces, brass hour marks and half past ten.
  m.rod(iron,[0,0,-.097],[0,0,.089],.898,m.near?32:12,.898,true)
  if(!m.near)return
  m.arch(brass,0,0,.138,.846,.846,.066,.095,32,0,0,2*pi)
  m.arch(sand,0,0,.088,.918,.918,.162,.217,28,0,0,2*pi)
  for(let i=0;i<12;i++){
    const t=i*pi/6
    const p=r=>[r*sin(t),r*cos(t),.119]
    m.rod(brass,p(.63),p(.78),.03,4)
  }
  m.rod(brass,[0,0,.154],[-.335,.339,.154],.037,5)
  m.rod(brass,[0,0,.154],[0,-.641,.154],.027,5)
  m.ball(brass,0,0,.179,.081,.081,.035,7,4)
}

function spire(m){
  const n=m.near?24:12
  m.lathe(copper,0,0,0,[[3.885,24.147],[3.881,24.343],[2.64,25.066],[1.647,25.532],
    [1.219,25.949],[1.267,26.212],[1.889,26.378],[2.126,26.647],[2.168,27.118],[1.944,27.512],
    [1.457,27.819],[1.196,28.124],[1.154,28.77],[1.442,28.973],[1.458,29.201],[1.236,29.332]],n,pi/4,false)
  m.lathe(copper,0,0,0,[[1.225,29.227],[1.225,31.302],[1.498,31.457],[1.498,31.602],[0,31.602]],8,pi/8,false)
  for(const [y,r] of [[25.973,1.292],[26.614,2.118],[28.161,1.241],[28.887,1.391],[29.173,1.491],[31.318,1.319],[31.584,1.523]])
    m.lathe(brass,0,y,0,[[r,-.052],[r+.041,0],[r,.058]],n)
  m.radial(8,0,0,()=>{
    if(m.near){
      m.arch(brass,0,30.532,1.176,.235,.358,.054,.064,9,.82)
      m.arch(brass,0,29.732,1.176,.235,.257,.051,.071,7,0,pi,2*pi)
      m.rod(brass,[.441,29.221,1.158],[.441,31.413,1.158],.033,4)
      m.ball(brass,0,28.497,1.176,.152,.218,.059,8,4)
      for(const t of [0,1])m.ball(brass,0,31.688+t*.288,1.358,.129,.162,.129,7,4)
      m.rod(brass,[0,31.605,1.357],[0,32.341,1.357],.046,5,.027)
    }
    m.rod(copper,[0,31.53,1.006],[0,34.689,.261],.114,6,.079)
  })
  if(m.near)m.radial(12,0,0,()=>{
    const ps=[[1.245,26.207],[1.91,26.388],[2.157,26.671],[2.209,27.138],[1.989,27.517],[1.485,27.841],[1.217,28.138]]
    for(let i=1;i<ps.length;i++){
      const p=([r,y])=>[0,y,r]
      m.rod(brass,p(ps[i-1]),p(ps[i]),.033,4)
    }
  })
  m.lathe(copper,0,0,0,[[.313,34.462],[.633,34.757],[.449,35.081],[.563,35.327],
    [.444,35.642],[.232,35.828],[.107,36.057]],n)
  m.ball(brass,0,36.352,0,.352,.401,.352,m.near?12:7,6)
  m.rod(brass,[0,35.987,0],[0,38.803,0],.095,7,.082)
  m.rod(brass,[-.797,37.936,0],[.797,37.936,0],.089,7)
  if(m.near){
    for(const s of sides)m.ball(brass,s*.766,37.93,0,.122,.173,.139,8,5)
    m.ball(brass,0,38.791,0,.149,.128,.133,8,5)
  }
}

function bellTower(m){
  m.box(ochre,0,11.578,0,5.276,25.403,5.276,'d')
  for(const [y,w,h,c] of [[10.569,5.689,.239,stone],[16.186,5.874,.224,sand],[16.455,5.969,.186,copper],
    [16.662,5.685,.232,cream],[22.579,5.682,.137,sand],[24.082,5.776,.244,cream],[24.216,5.922,.12,copper]])
    m.box(c,0,y,0,w,h,w)
  m.radial(4,2.643,0,()=>{
    archWindow(m,0,11.497,.068,1.085,3.177,.619,iron,0x292724)
    archWindow(m,0,18.199,.068,1.251,3.677,.863,iron,0x302921)
    m.arch(sand,0,21.021,.176,.659,.879,.129,.176,m.near?14:6,2.893)
    m.box(cream,0,18.097,.094,1.845,.179,.416,'b')
    for(const f of sides){
      m.box(sand,f*2.213,20.312,.084,.61,7.487,.214,'b')
      m.box(cream,f*2.481,13.341,.037,.297,5.46,.131,'b')
      if(!m.near)continue
      for(const y of [17,21.499,21.76,22.017,23.81])
        m.box(cream,f*2.21,y,.116,.76,.123,.303,'b')
      m.rod(cream,[0,17.352,.105],[f*.669,17.93,.105],.078,5)
      m.box(sand,f*.722,22.741,.094,.181,1.755,.215,'b')
      m.box(cream,f*.574,14.109,.064,.137,1.789,.131,'b')
    }
    m.archFill(ochre,0,23.909,.136,1.485,1.183,12,.156)
    m.arch(cream,0,23.84,.294,1.417,1.117,.204,1.153,m.near?14:7,0,.187,pi-.187)
    m.arch(copper,0,23.84,.325,1.628,1.325,.092,1.167,m.near?14:7,0,.192,pi-.192)
    m.at(0,23.073,.289,0,()=>clock(m))
    if(m.near){
      m.arch(sand,0,14.082,.173,.56,.713,.121,.163,11,2.572)
      range(13,18.401,21.02,y=>m.wall(0x493c32,0,y,.194,1.201,.09))
      m.box(cream,0,11.49,.099,1.496,.107,.289,'b')
      m.lathe(copper,2.357,0,-.25,[[.221,24.273],[.347,24.528],[.175,24.791],[.108,25.097]],9)
      m.ball(brass,2.357,25.133,-.25,.143,.211,.143,7,4)
    }
  })
  spire(m)
}

function facade(m,w){
  m.box(0xbba68a,0,-.238,.017,w,2.281,.15,'bd')
  m.box(cream,0,.901,.052,w,.15,.178,'b')
  for(const [y,d,h] of [[7.224,.231,.162],[7.63,.348,.259],[7.985,.542,.292]])
    m.box(sand,0,y,.054,w+.091,h,d,'b')
  for(let i=0;i<5;i++){
    const x=w*((i+.5)/5-.5)
    archWindow(m,x,2.624,.067,1.286,3.311,.659,iron,0x34434a)
    if(!m.near)continue
    m.arch(cream,x,5.277,.171,.674,.707,.114,.17,11,2.655)
    m.box(sand,x,2.573,.059,1.814,.113,.313,'b')
    archStones(m,sand,x,5.279,.24,.764,.781,.184,.163,7)
    range(5,x-.513,x+.513,u=>m.wall(iron,u,4.044,.166,.022,2.738))
    range(4,2.865,5.198,y=>m.wall(iron,x,y,.169,1.295,.03))
  }
  range(6,-w/2+.231,w/2-.231,x=>{
    m.box(sand,x,3.987,.044,.408,6.219,.225,'b')
    if(m.near)for(const y of [1.184,6.822,7.012])m.box(cream,x,y,.084,.574,.179,.206,'b')
  })
  if(m.near)range(20,-w/2+.515,w/2-.515,x=>m.arch(shadow,x,6.827,.106,.329,.299,.077,.092,6,.222))
}

function churchyard(m,g){
  for(const [left,right] of [[-24.7,-19.1],[-15.1,-1.7],[1.7,15.62]]){
    const n=Math.ceil((right-left)/3.09),v=15.819
    for(let i=0;i<=n;i++){
      const u=left+(right-left)*i/n,h=g(u,v)
      const gate=i===0||i===n
      const y=h+(gate?2.612:1.951)
      const w=gate?.667:.433
      m.box(stone,u,(y+h)*.5-.24,v,w,y-h+.48,w,'dt')
      m.box(cream,u,y,v,w+.139,.108,w+.139)
      if(gate)m.ball(stone,u,y+.205,v,.173,.223,.173,m.near?8:5,4)
      if(i===n)continue
      const span=(right-left)/n,t=u+span*.5,b=g(t,v)
      m.box(0xb1a593,t,b+.115,v,span,.938,.383,'d')
      m.box(cream,t,b+.594,v,span,.077,.412)
      for(const y of [b+.739,b+1.526])m.box(iron,t,y,v,span,.061,.069,'b')
      if(m.near)range(13,u+.29,u+span-.291,x=>m.box(iron,x,b+1.138,v,.036,1.087,.049,'dt'))
    }
  }
}

export default function nikolajevska(m){
  site(m,nikola).local(...nikola,pitch,g=>{
    churchyard(m,g)
    m.box(ochre,0,3.046,0,24.81,10.029,12.81,'d')
    m.at(0,8.093,0,0,()=>clay(m,25.43,13.451,5.204,0xd2b291,0))
    for(const f of sides){
      m.at(1.482,0,f*6.412,f<0?pi:0,()=>facade(m,21.893))
      m.at(f*12.411,8.074,0,-f*pi/2,()=>m.tri(ochre,[-6.373,0,0],[6.373,0,0],[0,5.204,0]))
      m.box(shadow,-10.008,2.211,f*7.18,1.604,7.827,2.767,'bd')
      m.box(stone,-10.005,6.188,f*7.19,1.86,.227,2.997)
    }
    // Eastern apse under the lower pitched end of the roof.
    m.drum(ochre,12.362,2.868,0,3.646,9.992,m.near?24:12)
    m.lathe(cream,12.362,0,0,[[3.642,7.102],[3.776,7.237],[3.799,7.72],[3.871,7.847]],20)
    m.lathe(0xb2613b,12.362,0,0,[[3.883,7.825],[0,10.812]],20,0,false)
    m.at(12.362,0,0,0,()=>{
      for(const a of [-.931,0,.931])m.at(3.642*cos(a),0,3.642*sin(a),a-pi/2,()=>{
        archWindow(m,0,2.372,.04,1.211,3.241,.657,iron,0x3f4345)
        if(m.near)m.arch(sand,0,4.945,.128,.615,.661,.104,.163,11,2.573)
      })
    })
    m.at(-10.789,0,0,0,()=>{
      bellTower(m)
      m.at(-2.663,0,0,pi/2,()=>{
        m.box(sand,0,3.378,.111,3.955,6.488,.282,'b')
        archWindow(m,0,1.318,.327,2.128,3.887,.826,oak,0x814e34)
        m.arch(cream,0,4.373,.464,1.071,.857,.217,.263,12,3.11)
        if(m.near){
          archStones(m,stone,0,4.374,.575,1.29,1.087,.321,.251)
          for(let i=0;i<3;i++)m.box(stone,0,1.257-i*.111,.542+i*.358,3.066+i*.121,.172,.42)
          m.box(cream,0,6.532,.202,4.289,.252,.689)
          m.gable(sand,0,6.667,.485,4.146,1.259,.638,copper)
        }
      })
    })
  })
}

