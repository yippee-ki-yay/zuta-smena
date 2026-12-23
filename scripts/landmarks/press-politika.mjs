import {
  parcel,bays,ledge,shops,ink,ribbon,edge,plans,trim,iron,steel,glass,bone,pi,both,cooler,mast,roofRoom
} from './press-kit.mjs'
import {relative} from './ground.mjs'

const centre=[372,-636],aluminium=0xa2a4a7,panel=0xa8a8a5,brass=0x80796e
function folded(m,w,y,z,n,h=1.879){
  // Pressed relief on the spandrels. The diagonal facets catch the
  // afternoon light independently rather than repeating a painted stripe.
  m.box(panel,0,y,z*.496,w,h,z,'blr')
  if(!m.near)return
  bays(w,n,(x,b)=>{
    const p=(u,v,d)=>[x+b*u,y+h*v,z+d]
    const a=p(-.484,.479,.017),b0=p(.484,.479,.017),c=p(.484,-.475,.017),d=p(-.484,-.475,.017)
    const e=p(-.228,.072,.154),f=p(.171,.072,.154),g=p(-.218,-.075,.157),k=p(.203,-.075,.157)
    m.face(0xbcbec0,e,f,b0,a)
    m.face(0x8b8986,d,c,k,g)
    m.face(0xa6a5a5,d,g,e,a)
    m.face(0xb5b6b8,k,c,b0,f)
    m.face(0xc0bebc,g,k,f,e)
    m.wall(0x696762,x-b*.5,y,z+.023,.038,h)
  },0)
}
function tower(m){
  const top=62.972
  const p=plans[1370995810]
  m.plan(0x656668,p,9.916,top,0x696664)
  for(const [i,j]of [[0,1],[2,3]])edge(m,p[i],p[j],w=>{
    const n=16
    m.at(0,0,i===0?.331:.012,0,()=>{
      const start=13.426,step=3.52
      for(let r=0;r<14;r++){
        const y=start+r*step
        folded(m,w,y+.869,.916,n,1.879)
        m.reflect(()=>m.wall(m.shade(0x597188,.101),0,y+2.654,.384,w,1.688,m.near?8:1))
        if(m.near){
          for(const k of [1.94,3.416])m.wall(0x343f49,0,y+k,.432,w,.096)
          for(let k=0;k<2;k++){
            const x=((r*7+3*k+1)%16-7.5)*w/16
            m.wall(r%2?0x88837d:0x9a9188,x,y+3.119,.419,w*.059,.548)
          }
        }
      }
      bays(w,n,(x,b,k)=>{
        m.box(steel,x-b*.5,38.039,.665,.097,49.367,.607,'btd')
        if(k%2===0)m.box(0xc8c8c4,x-b*.5,38.066,.977,.071,49.592,.158,'btd')
      },0)
      for(const s of both)m.box(0xdad9d4,s*w*.499,38.122,.578,.282,49.677,1.207,'btd')
      ledge(m,w,62.821,1.219,.309,0xb3b2ac)
      if(i===0){
        for(const s of [-.42,-.173,.319])m.drum(trim,w*s,11.68,.479,.339,4.327,9)
        roofRoom(m,w,top,.534,6.881,0x85817d)
        mast(m,1.307,top+2.392,-3.33,6.97)
        mast(m,7.171,top,-6.882,5.93)
        if(m.near)m.rod(0xe7dfcd,[-2.515,34.963,1.011],[-2.515,35.114,1.39],.68,12,.703,true)
      }
    })
  })
  for(const [i,j]of [[1,2],[3,0]])edge(m,p[i],p[j],w=>{
    m.reflect(()=>m.wall(0x607581,0,36.581,.175,w,52.411))
    for(let r=0;r<=14;r++)ledge(m,w,13.425+r*3.517,.471,.233,steel)
    bays(w,6,(x,b,k)=>{
      m.box(k===0||k===5?0xb9b6af:0x757978,x,36.724,.257,k===0||k===5?1.519:.201,52.366,.549,'btd')
    },.042)
    if(i===3&&m.near){
      const u=-w*.335
      for(const s of both)m.box(0x5d6263,u+s*.367,39.118,.918,.044,47.817,.083,'btd')
      for(let j=0;j<74;j++)m.box(0x535557,u,15.685+j*.632,.897,.732,.043,.037,'b')
      for(let j=0;j<8;j++)m.box(steel,u,18.47+j*5.811,.607,1.019,.071,.958,'b')
    }
  })
}
function wings(m){
  const wing=(id,edges)=>{
    const p=plans[id]
    m.plan(0x847766,p,9.125,22.476,0x6d6e6d)
    for(const [i,j]of edges)edge(m,p[i],p[j],w=>{
      for(let r=0;r<4;r++){
        const y=10.232+r*3.31
        ribbon(m,0x62707c,0,y,.095,w,1.908,Math.max(3,Math.round(w/1.612)),0x6f6a64,0)
        m.dressed(()=>m.box(0xc1af97,0,y+1.554,.259,w,1.185,.59,'b'),2)
        if(r===1)cooler(m,w*.227,y-.246,.224)
      }
      ledge(m,w,22.447,.644,.203,trim)
    })
  }
  wing(1370995813,[[0,1],[2,3],[3,0]])
  wing(1370995809,[[0,1],[1,2],[2,3]])
}
function podium(m){
  parcel(m,centre,287379874,[0,1],9.943,0x716454,(front,side)=>{
    tower(m)
    wings(m)
    front((w,g)=>{
      shops(m,w,g,[
        [6,'',iron],[8,'NLB',0x30365c,bone,'bank'],[5,'',iron],[6,'',0x4b4744],
        [8,'',iron],[7,'Mun Suši',0x442f27,bone,'glass'],[5,'',iron]
      ],0,4.449)
      m.box(0x504d4a,0,7.007,.811,w,5.301,1.767,'b')
      folded(m,w,5.052,2.073,22,1.39)
      folded(m,w,9.751,2.057,22,1.481)
      ribbon(m,0x617480,0,7.387,1.716,w-.065,3.468,22,0xa5a498,0)
      bays(w,11,(x,b)=>{
        m.box(steel,x-b*.5,7.339,1.865,.135,3.569,.273,'btd')
        m.box(0x726959,x-b*.497,1.892,1.187,.319,5.325,.391,'btd')
      },.132)
      m.box(0x4e4c48,.17,4.386,2.194,9.334,.539,3.872,'b')
      m.box(0x877e70,.162,4.664,2.174,9.367,.065,3.912,'b')
      ink(m,'ПОЛИТИКА',-.298,11.596,2.236,12.402,2.023,0xf1ecd7,{font:'narrow',space:.089,far:true})
      if(m.near)bays(12.346,7,x=>m.box(steel,x,10.942,2.152,.061,1.775,.083,'b'))
    })
    for(const [i,j]of [[1,2],[7,8],[8,9],[9,0]])side(i,j,w=>{
      ribbon(m,0x5b6972,0,7.337,.128,w,3.156,Math.ceil(w/1.513),steel,.61)
      folded(m,w,5.096,.426,Math.ceil(w/1.913),1.427)
      folded(m,w,9.641,.432,Math.ceil(w/1.913),1.338)
    })
    side(4,7,w=>ribbon(m,0x536578,0,6.918,.105,w,3.119,22))
  })
}
function memorial(m){
  // Low granite figure group on the plaza, facing Makedonska.
  const x=386.35,z=-611.47
  m.at(x-centre[0],relative(x,z,...centre),z-centre[1],.12,()=>{
    m.dressed(()=>{
      m.box(0x9d998d,0,.118,0,3.464,.571,1.739,'d')
      for(let i=0;i<7;i++){
        const c=m.shade(0xa5a197,.069),t=(i-3)*.428,u=i%2?.396:-.181
        const h=i===3?2.946:i%2===0?2.293:2.51
        m.lathe(c,t,.225,u,[[.568,0],[.552,.466],[.366,h-.914],[.402,h-.677],[.223,h-.644],[.243,h-.258],[.174,h-.202],[0,h-.167]],m.near?7:5,.51*i,false)
        if(m.near){
          m.ball(c,t,h-.276,u+.118,.234,.261,.208,5,3)
          m.box(c,t,h-.367,u+.283,.063,.109,.116)
        }
      }
    },9)
    if(m.near){
      m.box(0x62533f,0,.372,.875,.851,.313,.037,'b')
      ink(m,'МОША ПИЈАДЕ',0,.381,.924,.744,.064,trim,{lit:false})
      for(const s of both)for(const u of [-.471,.157,.758])m.ball(m.shade(0x597138,.188),s*1.795,.467,u,.443,.58,.487,7,4)
    }
  })
}
export default function build(m){podium(m);memorial(m)}
