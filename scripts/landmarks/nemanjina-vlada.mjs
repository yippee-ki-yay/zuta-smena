import {scene,shape,courts,palette as p,rad,pi,sin,cos,tint,sides,indexed,pane,stairs,frieze,pilaster,flag,coat} from './nemanjina-common.mjs'

// Nikola Krasnov's Finance Ministry, now the Government of Serbia. Separate
// rusticated giant order, piano nobile, double-height upper register,
// curved entrance and lantern with a bronze personification of Yugoslavia.
const Y=95.22,base=0x89796b,stone=0xb1a08e,light=0xcebdab,trim=0xb3a28f
const shade=0x675f58,glass=0x51585f,bronze=0x427062
function figure(m,x,y,z,h,c,torch=false){
  const k=h/3.7,bl=tint(c,.9)
  m.at(x,y,z,0,()=>{
    const pt=(a,b,d)=>[a*k,b*k,d*k]
    const limb=(a,b,r,t=r)=>m.rod(c,pt(...a),pt(...b),k*r,6,t*k)
    const shape=(col,a,b,d,w,H,D)=>m.ball(col,...pt(a,b,d),w*k,H*k,D*k,m.near?7:5,m.near?5:3)
    // Shift the weight onto the rear leg under the drapery.
    m.lathe(c,0,0,0,[[.58*k,0],[.505*k,.342*k],[.36*k,1.411*k],[.384*k,1.872*k],[.31*k,2.281*k],[.411*k,2.734*k],[.284*k,2.927*k]],8)
    shape(c,.037,2.992,.012,.18,.211,.177)
    shape(c,.031,3.241,.033,.237,.317,.241)
    shape(bl,.036,3.371,-.036,.253,.202,.249)
    shape(c,.033,3.213,.253,.06,.09,.044)
    for(const s of sides){
      const a=[s*.384,2.721,0],b=s===-1&&torch?[-.71,3.228,.086]:[s*.536,2.162,.127]
      const d=s===-1&&torch?[-.611,3.922,.142]:[s*.35,1.793,.478]
      shape(c,...a,.211,.218,.214)
      limb(a,b,.16,.123);limb(b,d,.137,.086)
      shape(bl,...d,.121,.142,.118)
      if(m.near&&s>0)limb([.472,2.513,-.11],[.629,.184,-.241],.104,.227)
    }
    if(torch){
      limb([-.623,3.801,.13],[-.631,4.354,.157],.084,.079)
      shape(c,-.63,4.338,.161,.169,.124,.139)
      limb([-.633,4.361,.161],[-.714,4.76,.153],.123,.029)
      shape(bl,.531,1.524,.357,.321,.765,.11)
    }
    if(m.near)for(let j=0;j<6;j++){
      const a=(j-2.5)*.46
      limb([.51*sin(a),.071,.52*cos(a)],[.26*sin(a+.39),1.74,.342*cos(a+.39)],.067,.036)
    }
  })
}
function order(m,x,y,z,h,r){
  const rings=[[1.48,0],[1.48,.416],[1.24,.519],[1,.753],[1,h-.95],[1.22,h-.65],[1.41,h-.391]]
  m.lathe(stone,x,y,z,rings.map(([a,b])=>[a*r,b]),m.near?12:7)
  if(m.near){
    indexed(9,h-1.83,t=>m.drum(trim,x,y+h*.5+t,z,r*1.185,.544,12,r*1.185))
    m.box(light,x,y+.221,z,3*r,.451,3*r,'bd')
    m.drum(0x927f6b,x,y+h-1.11,z,r*1.2,.136,12)
  }
  m.box(trim,x,y+h-.182,z,3.221*r,.416,3.04*r,'bt')
}
function railing(m,x,y,z,w){
  frieze(m,light,x,y,w,.174,z,.211)
  frieze(m,trim,x,y-.93,w,.167,z,.306)
  if(!m.near)return
  indexed(Math.ceil(w/.41),w,(u,i)=>{
    const r=i%3===1?.056:.082
    m.box(light,x+u,y-.44,z+.089,r,.932,r,'bt')
    for(const s of sides)m.rod(light,[x+u,y-.455,z+.113],[x+u+s*.139,y-(s<0?.215:.659),z+.119],.037,4)
  })
}
function bay(m,x,z,cornice=false){
  const c=0xd4c9b8
  pane(m,x,9.493,z,2.22,3.42,c,glass,{arch:true})
  pane(m,x,14.29,z,2.29,2.38,c,glass)
  pane(m,x,19.23,z,1.91,2.401,c,0x626469)
  pane(m,x,23.781,z,2.202,2.546,c,glass)
  if(!m.near)return
  m.arch(trim,x,10.081,z+.293,1.161,1.164,.221,.312,9,2.663)
  for(const s of sides){
    m.wall(0xdaccbb,x+s*.481,14.231,z+.049,.046,2.43)
    m.wall(0xdecab4,x+s*.472,23.777,z+.071,.054,2.559)
    m.box(stone,x+s*1.127,20.163,z+.143,.182,1.373,.216,'b')
    m.box(tint(light,.91),x+s*1.416,20.64,z+.151,.44,.609,.42,'b')
  }
  frieze(m,c,x,20.652,2.999,.219,z+.042,.456)
  m.arch(tint(trim,1.09),x,20.667,z+.578,1.497,.691,.186,.44,9)
  m.box(light,x,21.271,z+.468,.379,.681,.311,'b')
  m.box(trim,x,12.174,z+.215,.397,.546,.366,'b')
  if(cornice){
    frieze(m,light,x,22.141,2.93,.177,z,.512)
    frieze(m,stone,x,22.371,2.984,.092,z,.477)
  }
}
function wing(m,u,v,dir,w,n,slope){
  m.at(u,Y,v,dir,()=>{
    // Recessed light floor above a deeply channelled stone body.
    m.dressed(()=>m.box(stone,0,22.28,-.087,w,8.212,.369,'btd'),9)
    m.dressed(()=>m.box(base,0,.386,-.211,w,11.74,.579,'bt'),2)
    m.dressed(()=>m.box(stone,0,11.829,-.134,w,11.384,.482,'btd'),2)
    for(const [y,h,d,c] of [[.321,.32,.44,base],[5.669,.409,.681,stone],[6.17,.47,.932,trim],[12.21,.231,.32,trim],[16.602,.451,.613,trim],[16.967,.292,.887,light],[17.331,.284,.671,stone],[25.617,.281,.53,trim],[26.093,.364,.957,light],[26.387,.202,1.15,trim]])frieze(m,c,0,y,w+.194,h,.082,d)
    indexed(n,w,(x,i,step)=>{
      bay(m,x,.151,i===0||i===n-1)
      pane(m,x,2.497,.166,1.843,3.134,trim,0x3f4748,{sill:false})
      if(m.near){
        for(let k=0;k<5;k++)m.wall(shade,x+(k-2)*.343,2.552,.266,.062,3.24)
        frieze(m,light,x,4.239,2.171,.288,.076,.473)
        if(slope&&i<5)pane(m,x,-1.048,.132,1.61,.917,base,0x4d4b45)
      }
      if(i===0)order(m,x-step*.44,6.112,.37,10.574,.528)
      order(m,x+step*.48,6.112,.394,10.574,.526)
      if(m.near){
        const x0=x+step*.493
        pilaster(m,x0,-3.29,.176,9.15,1.42,base,true)
        m.box(0xb9a997,x0,21.993,.229,.541,8.101,.272,'btd')
        if(i===0||i===n-1){
          m.box(trim,x,18.08,.634,2.961,.351,1.166,'b')
          railing(m,x,19.024,1.19,2.94)
        }
      }
    })
    m.box(trim,0,27.348,.043,w,1.821,.493,'b')
    frieze(m,light,0,28.299,w+.189,.219,-.219,.811)
    if(m.near){
      indexed(n*7,w,x=>m.box(light,x,25.747,.512,.329,.322,.417,'b'))
      indexed(n*5,w,x=>m.wall(0x857666,x,27.372,.313,.353,.963))
    }
    for(const side of sides){
      const x=side*(w*.5-2.417)
      m.box(stone,x,27.971,.211,4.753,2.913,1.16,'b')
      frieze(m,light,x,29.442,5.063,.193,-.599,1.61)
      if(m.near)coat(m,x,27.925,.956,1.071)
    }
  })
}
function portal(m){
  const x=-25.591,z=-27.42
  m.at(x,Y,z,0,()=>{
    const wall=[[8.964,-4.5],[8.98,5.296],[9.419,5.431],[9.52,6.144],[8.926,6.361],
      [8.92,16.521],[9.864,16.782],[9.884,17.287],[8.91,17.692],[8.89,25.94],[9.64,26.164],
      [9.792,26.498],[9.475,26.612],[9.475,28.891],[9.671,28.958],[9.684,29.223],[0,29.223]]
    m.dressed(()=>m.lathe(0xb8aa98,0,0,0,wall,m.near?36:24),2)
    for(let i=0;i<3;i++){
      const a=rad*(15+i*30)
      m.at(0,0,0,-a,()=>{
        m.box(base,0,2.574,8.776,4.663,6.211,.65,'btd')
        m.wall(0x3d3530,0,2.606,9.138,2.377,4.592)
        if(m.near){
          for(const s of sides)for(let j=0;j<3;j++){
            m.wall(0x765137,s*.56,.982+j*1.426,9.212,1.077,1.39)
            m.reflect(()=>m.wall(0x3e4547,s*.56,.982+j*1.426,9.271,.867,1.145))
          }
          stairs(m,0,.414,9.132,3.617,4,.136,.336)
        }
        bay(m,0,9.023,true)
        m.box(trim,0,6.102,9.331,4.771,.414,1.704,'b')
        railing(m,0,7.102,10.073,4.708)
        for(const s of sides){
          m.box(stone,s*1.614,2.663,9.086,.71,5.522,.613,'btd')
          if(m.near){
            m.box(base,s*1.756,1.201,9.541,.659,2.551,.741,'bd')
            m.rod(p.iron,[s*1.756,2.421,9.662],[s*1.756,3.951,9.662],.067,6)
            for(const k of [-1,0,1])m.lit(()=>m.ball(0xf4e2b3,s*1.756+.233*k,3.958-.184*Math.abs(k),9.674,.145,.177,.145,7,4))
          }
        }
        if(i===1)for(const j of [-1,0,1])m.at(.77*j,6.583,10.044,.191*j,()=>flag(m,0,0,0,4.207,1.2))
      })
    }
    for(let i=0;i<=3;i++){
      const a=rad*(i*30)
      m.at(0,0,0,-a,()=>{
        order(m,0,6.164,9.319,10.711,.681)
        pilaster(m,0,17.329,8.968,8.64,.789,trim)
        if(m.near){
          m.box(0xb09d84,0,21.916,9.313,1.061,.313,.743,'b')
          figure(m,0,21.995,9.304,2.684,light)
        }
      })
    }
    // Drum, balustrade and dark segmented cupola.
    const nr=m.near?30:18
    m.lathe(light,0,0,0,[[7.588,29.103],[7.599,29.594],[6.498,29.678],[6.331,29.86],[6.331,34.073],[6.824,34.275],[6.834,34.61],[6.466,34.749],[6.468,35.118],[0,35.118]],nr)
    m.radial(14,6.293,29.94,()=>{
      pane(m,0,1.704,.083,1.111,1.943,trim,glass)
      if(m.near){
        m.box(trim,-1.32,2.042,-.021,.237,4.031,.301,'bd')
        m.box(0x8a7f70,0,3.453,.102,.48,.31,.312,'b')
        frieze(m,light,0,2.849,1.81,.215,0,.466)
      }
    })
    m.radial(18,7.327,29.266,()=>railing(m,0,1.124,0,2.487))
    m.radial(8,6.294,34.72,()=>{
      m.box(light,0,.323,0,1.31,.741,.811,'d')
      m.ball(light,0,.751,0,.423,.543,.236,6,4)
    })
    m.lathe(0x5b5d59,0,0,0,[[5.944,35.013],[5.726,36.055],[5.13,37.221],[4.126,38.218],[2.676,39.07],[1.498,39.527],[.684,39.65],[0,39.65]],nr)
    m.drum(0x434442,0,39.748,0,.916,.42,12,.76)
    m.at(0,39.897,0,-pi/4,()=>figure(m,0,0,0,3.295,bronze,true))
    for(const [u,v] of [[-11.313,6.836],[7.036,-11.883]])flag(m,u,28.882,v,7.482,3.03)
  })
}
export default function build(m){
  scene(m,17,409,()=>{
    // The mapped outline includes the projecting portico and balcony.
    // Keep the underlying block behind the separate radial columns.
    const plan=shape[-15590236]
    const core=[plan[0],[-26.8,-18.851],[-16.379,-28.72],...plan.slice(29)]
    m.dressed(()=>m.plan(stone,core,89.37,Y+26.14,0x777369,courts[-15590236]),9)
    wing(m,-51.06,-18.504,0,45.492,9,true)
    wing(m,-16.108,-50.849,-pi/2,46.228,9,false)
    portal(m)
    for(const [u,v,a] of [[-74.64,-46.161,pi/2],[-45.662,-74.652,pi]]){
      m.at(u,Y,v,a,()=>{
        for(let j=0;j<5;j++)indexed(14,53.27,x=>pane(m,x,2.94+j*5.1,0,1.782,2.563,light,glass,{sill:false}))
        for(const y of [5.83,16.781,26.074])frieze(m,light,0,y,55,.321,-.56,1.175)
      })
    }
  })
}

