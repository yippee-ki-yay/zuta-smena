import {opening as fit} from './ground.mjs'
import {scene,hull,edge,pi,sin,cos,tint,sides,indexed,pane,pilaster,frieze,pediment,doors,hip,flag,plaque} from './nemanjina-common.mjs'

// Neo-Renaissance VII regiment barracks. The diagonal facade faces the
// intersection of Resavska and Nemanjina and projects 4 m past the chamfer.
const Y=105.46,rust=0xa46452,rust2=0x764134,sand=0xd59271
const light=0xeed8aa,ochre=0xc99372,red=0x904c39,bronze=0x714438
const glass=0x49585b,iron=0x463f36,tile=0x9f4b38
function window(m,x,y,z,w,h,arch=false,lit=false,barred=false){
  ;[y,h]=fit(m,x,y,z,w,h,.32)
  if(h<.45)return
  pane(m,x,y,z,w,h,bronze,glass,{arch,lit,sill:false})
  if(!m.near)return
  frieze(m,light,x,y-h*.5-.134,w+.543,.213,z,.377)
  if(arch){
    m.arch(red,x,y+(h-w)*.5,z+.173,w*.506,w*.506,.211,.197,12,h-w*.5)
    m.box(ochre,x,y+h*.5+.062,z+.14,.345,.523,.267,'b')
    frieze(m,ochre,x,y+(h-w)*.5,w+.587,.149,z+.113,.203)
  }
  if(barred)indexed(7,w,u=>m.wall(iron,x+u,y,z+.148,.035,h))
  else{
    m.wall(bronze,x,y,z+.088,.127,h)
    for(const s of sides)m.wall(bronze,x+w*.25*s,y-.213,z+.088,.043,h*.826)
  }
}
function bands(m,w,big=true){
  m.dressed(()=>m.box(rust,0,-.434,-.142,w+.067,9.994,.386,'btd'),6)
  m.dressed(()=>m.box(sand,0,10.744,-.111,w+.062,12.634,.317,'btd'),2)
  m.box(0x9a8c7a,0,-2.377,.048,w+.121,5.483,.299,'btd')
  frieze(m,light,0,4.594,w+.163,.231,.04,.329)
  frieze(m,light,0,13.469,w+.198,.246,.061,.458)
  frieze(m,red,0,16.885,w+.644,.411,.029,.817)
  frieze(m,sand,0,17.182,w+.855,.293,.057,1.013)
  if(!m.near)return
  indexed(10,4.176,y=>m.wall(rust2,0,y+2.448,.087,w+.04,.067))
  indexed(11,4.52,y=>m.wall(0x806f62,0,y-2.068,.205,w+.04,.037))
  if(!big)return
  indexed(Math.floor(w/.469),w,x=>m.box(red,x,16.522,.241,.181,.304,.396,'bt'))
  frieze(m,light,0,16.215,w+.16,.303,.138,.404)
}
function spire(m){
  const apex=[0,24.983,-2.653],r=2.919,col=0x73937b
  m.dressed(()=>{
    for(let i=0;i<4;i++){
      const corner=k=>[[ -r,r,r,-r][k],19.823,-2.653+[r,r,-r,-r][k]]
      m.tri(i%2?tint(col,.91):col,corner(i),corner((i+1)%4),apex)
      m.rod(0x527264,corner(i),apex,.055,5)
    }
  },7)
  m.drum(iron,0,25.112,-2.65,.316,.513,8,.21)
  m.rod(iron,[0,25.155,-2.65],[0,28.113,-2.65],.092,6,.027)
  m.ball(0x77624d,0,26.821,-2.65,.153,.156,.151,8,4)
  m.rod(iron,[-.343,27.336,-2.653],[.343,27.336,-2.653],.037,4)
}
function turret(m,x){
  m.at(x,0,.766,0,()=>{
    m.dressed(()=>m.box(light,0,11.968,-2.711,5.416,15.624,5.482,'bd'),2)
    m.dressed(()=>m.box(rust,0,-.122,-.471,5.439,9.101,1.12,'btd'),6)
    frieze(m,light,0,4.512,5.743,.328,.046,.396)
    if(m.near)indexed(11,4.343,y=>m.wall(rust2,0,y+2.483,.136,5.466,.069))
    window(m,0,2.447,.151,1.366,2.791,false,false,true)
    window(m,0,6.652,.079,1.873,2.747,false,false)
    window(m,0,10.996,.067,1.946,3.64,true,false)
    frieze(m,red,0,13.813,5.73,.367,.052,.669)
    frieze(m,light,0,14.042,5.949,.207,.064,.944)
    for(const s of sides){
      m.wall(iron,s*.98,15.074,.141,.654,.616)
      window(m,s*.827,17.761,.131,1.161,2.049,false,false)
    }
    m.box(red,0,19.43,-2.632,5.863,.512,5.921,'bd')
    m.box(ochre,0,19.792,-2.632,6.122,.246,6.129,'b')
    pediment(m,0,19.942,.393,4.43,1.266,red)
    if(m.near){
      m.wall(0x916044,0,8.493,.157,2.412,.728)
      for(const s of sides)m.box(ochre,s*2.46,9.153,.153,.191,8.868,.231,'b')
    }
    spire(m)
  })
}
function gateway(m,w){
  bands(m,w)
  for(const s of sides){
    turret(m,s*8.865)
    for(const x of [s*13.617,s*16.318]){
      window(m,x,2.402,.131,1.499,2.473,false,false,true)
      window(m,x,6.651,.123,1.524,2.314,false,s<0)
      window(m,x,10.964,.109,1.907,3.973,true,false)
      window(m,x,14.989,.109,1.651,2.165,false,false)
    }
    pilaster(m,s*17.808,4.677,.139,8.66,.64,light)
    flag(m,s*15.557,17.28,-.443,3.941,1.634)
    plaque(m,s*2.379,2.467,.296,s<0?'VII':'ПУК',.693,.791,0x835336)
  }
  m.dressed(()=>m.box(ochre,0,11.325,-.056,12.586,13.382,.442,'bd'),6)
  if(m.near){
    indexed(12,4.298,y=>m.wall(rust,0,6.573+y,.206,12.374,.046))
    frieze(m,light,0,8.532,12.774,.209,.113,.886)
    for(const a of sides){
      m.wall(light,a*4.154,6.576,.211,1.341,1.799)
      m.wall(0xbd805c,a*4.154,6.576,.259,1.031,1.499)
      m.rod(rust,[a*4.154,6.61,.277],[a*4.154,6.61,.311],.471,8,.412,true)
    }
  }
  for(const x of [-3.932,0,3.932]){
    window(m,x,10.991,.219,1.874,3.914,true,x>0)
    window(m,x,14.971,.217,1.569,2.12,false,false)
  }
  for(const k of [-1.5,-.5,.5,1.5])pilaster(m,k*3.93,8.468,.26,4.863,.51,light)
  frieze(m,light,0,13.514,12.69,.435,.223,.547)
  frieze(m,light,0,16.072,12.73,.284,.212,.621)
  if(m.near)indexed(27,12.53,x=>m.box(red,x,16.444,.453,.201,.371,.573,'b'))
  m.box(light,0,17.671,-.141,12.694,1.916,.913,'b')
  m.box(light,0,19.176,-.011,2.859,2.061,.948,'b')
  frieze(m,light,0,18.788,12.753,.235,.239,.629)
  pediment(m,0,20.064,.623,3.362,1.117,light)
  const top=.326
  m.archFill(0x272428,0,5.372,.291,1.635,1.635,16,5.469)
  m.arch(light,0,5.372,.451,1.646,1.646,.184,.339,16,5.378)
  doors(m,0,top,.328,3.174,4.037,0x39302c)
  for(let i=0;i<3;i++)m.box(0xaf9d86,0,top-(3+i)*.086,.611+i*.267,3.632,.172*(3-i),.312,'b')
  if(m.near){
    m.arch(iron,0,5.345,.389,.861,.867,.084,.047,12,.163)
    frieze(m,iron,0,5.341,3.192,.197,.245,.261)
    for(let j=-4;j<=4;j++){
      const a=j*pi/9
      m.rod(iron,[0,5.347,.383],[1.64*sin(a),5.347+1.64*cos(a),.383],.032,4)
    }
    m.box(red,0,7.138,.522,.477,.669,.391,'b')
    for(const s of sides)m.box(red,s*1.922,6.671,.326,.233,.721,.244,'b')
  }
}
function wing(m,w,n,back=false){
  bands(m,w,!back)
  indexed(n,w,(x,i,bay)=>{
    if(m.near&&i<n-1&&!back)pilaster(m,x+bay/2,4.649,.102,8.722,.561,0xd39871)
    if(m.near||!back)window(m,x,-1.271,.201,1.271,1.572,false,false,true)
    window(m,x,2.626,.109,1.432,2.324,false,false,!back)
    window(m,x,6.672,.105,1.682,2.889,false,i%13===3)
    window(m,x,11.01,.109,1.874,3.766,!back,i%13===7)
    window(m,x,15.013,.11,1.674,2.121,false,i%16===13)
    if(!back&&m.near){
      frieze(m,red,x,8.492,2.352,.213,.112,.236)
      m.box(red,x,5.211,.152,1.973,.11,.213,'b')
    }
  })
}
export default function build(m){
  scene(m,161,526,()=>{
    hull(m,24030600,99.08,23.498,sand,0x99553d)
    const run=(a,b,n,back=false)=>edge(m,a,b,w=>m.at(0,Y,0,0,()=>n?wing(m,w,n,back):gateway(m,w)))
    run([79.56,-18.91],[139.66,-18.79],15)
    run([146.2,-19.6],[172.89,-44.64])
    run([173.12,-51.13],[173.2,-111.74],15)
    run([79.55,-38.34],[79.56,-18.91],5,true)
    run([173.2,-111.74],[154.17,-111.72],5,true)
    run([154.17,-111.72],[153.96,-59.94],12,true)
    run([129.46,-37.08],[79.55,-38.34],12,true)
    m.at(109.421,Y,-28.519,.012,()=>hip(m,0,17.071,0,60.57,19.067,3.154,tile))
    m.at(163.773,Y,-80.118,pi/2,()=>hip(m,0,17.076,0,63.208,18.977,3.121,tile))
    m.at(153.717,Y,-38.349,-.753,()=>hip(m,0,17.09,0,45.34,15.662,3.123,tile))
    for(const [id,x,z,w,d,h] of [[442806821,100.289,-50.88,25.61,16.282,14.6],[442806822,112.331,-69.23,11.09,7.342,9.873]]){
      hull(m,id,Y-5,h+5,rust,tile)
      m.at(x,Y+h,z,pi/2,()=>hip(m,0,0,0,w,d,2.153,tile))
    }
  })
}
