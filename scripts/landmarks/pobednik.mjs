import {sin,cos,pi,tau,rad} from './kit.mjs'

const stone=0xe2d1b2, sandstone=0xd9bb96, bronze=0x507566, dark=0x365148, patina=0x719882

function victor(m) {
  const sides=m.near?11:6, rows=m.near?6:4
  const form=(c,x,y,z,rx,ry,rz,pitch=0,roll=0)=>m.ball(c,x,y,z,rx,ry,rz,sides,rows,pitch,roll)
  const tube=(c,a,b,r,t)=>m.rod(c,a,b,r,sides,t)
  m.lathe(dark,0,0,0,[[.741,0],[.691,.23],[0,.24]],20)
  // A bronze relief silhouette on a small round plinth.
  for (const s of [-1,1]) {
    const leg=[s*.202,2.037,-.102]
    const knee=[s*.277,1.084,s*.194]
    const ankle=[s*.319,.326,s*.384]
    tube(bronze,leg,knee,.257,.149)
    form(patina,...knee,.15,.188,.155)
    tube(bronze,knee,ankle,.157,.093)
    form(bronze,s*.296,.768,s*.282-.053,.148,.285,.116,-s*.244)
    form(dark,ankle[0],.28,ankle[2]+.082,.123,.105,.258,.091)
  }
  form(bronze,0,2.059,-.074,.432,.362,.343)
  form(bronze,0,2.654,-.045,.407,.752,.304,-.047)
  form(patina,0,3.093,-.061,.526,.39,.323,-.122)
  form(dark,0,3.242,-.149,.564,.231,.215)
  tube(bronze,[0,3.3,-.064],[0,3.814,.08],.252,.181)
  form(bronze,-.012,3.941,.096,.249,.307,.246,-.102)
  form(bronze,-.014,3.868,.204,.186,.218,.179)
  form(dark,-.021,4.063,.077,.256,.195,.269)
  if(m.near){
    tube(patina,[0,4.035,.338],[-.018,3.886,.411],.052,.042)
    form(patina,0,4.009,.301,.204,.04,.054)
    for(const s of [-1,1])form(patina,s*.231,3.943,.089,.054,.094,.049)
  }
  for(const s of [-1,1]){
    const shoulder=[s*.506,3.165,-.017]
    const elbow=s>0?[.597,2.515,.14]:[-.592,2.581,-.074]
    const hand=s>0?[.614,2.826,.883]:[-.664,2.299,.486]
    form(bronze,...shoulder,.228,.245,.215)
    tube(bronze,shoulder,elbow,.203,.137)
    form(patina,...elbow,.137,.131,.135)
    tube(bronze,elbow,hand,.145,.088)
    form(bronze,...hand,.126,.104,.172)
  }
  // Sword and perched falcon.
  tube(dark,[-.663,2.57,.491],[-.582,.196,.228],.064,.037)
  form(patina,-.66,2.559,.491,.082,.094,.085)
  tube(dark,[-.681,2.179,.229],[-.681,2.181,.692],.043,.041)
  form(dark,.613,2.937,.888,.132,.055,.253)
  form(patina,.613,3.23,.951,.154,.246,.168,.24)
  form(dark,.613,3.32,1.119,.085,.092,.09)
  tube(patina,[.611,3.377,1.159],[.611,3.335,1.321],.051,.014)
  for(const s of [-1,1]){
    tube(dark,[.62+s*.062,3.139,.951],[.62+s*.088,2.969,.974],.022,.021)
    form(dark,.616+s*.093,3.172,.841,.095,.276,.103,.807)
    tube(dark,[.617+s*.083,3.204,.882],[.654+s*.096,2.929,.387],.09,.027)
  }
}

export default function pobednik(m) {
  // Restoration survey total 17.25 m, including 4.35 m base, 8.65 m fluted
  // column and capital, and a 4.25 m bronze figure.
  m.at(0,0,0,-34.04*rad,()=>{
    for(let i=0;i<4;i++){
      const w=6.01-i*.593
      m.box(stone,0,-.928+i*.226,0,w,2.374,w+.3,'d')
    }
    m.box(sandstone,0,1.125,0,3.609,.448,3.609)
    m.dressed(()=>m.box(stone,0,2.72,0,3.331,2.914,3.331),3)
    m.box(sandstone,0,4.213,0,3.468,.273,3.468)
    const n=m.near?28:14
    const profile=[[1.266,4.35],[1.249,4.451],[1.156,4.544],[1.139,4.64],[1.035,4.69]]
    m.lathe(stone,0,0,0,profile,n)
    if(m.near){
      for(let i=0;i<22;i++){
        const p=(j,top)=>{
          const a=tau*(i+j/6)/22
          const y=top?12.014:4.679,r=(top?.84:1.041)-.041*sin(pi*j/6)
          return [r*sin(a),y,r*cos(a)]
        }
        for(let j=0;j<6;j++)m.face(j===0||j===5?0xd6c19f:stone,p(j,0),p(j+1,0),p(j+1,1),p(j,1))
      }
    }else m.lathe(stone,0,0,0,[[1.04,4.677],[.84,12.011]],n)
    m.lathe(stone,0,0,0,[[.849,11.98],[.895,12.069],[.895,12.129],[.929,12.151],[.93,12.223],[1.049,12.303],[1.15,12.463],[1.171,12.609],[1.233,12.687],[0,12.69]],n)
    m.box(sandstone,0,12.811,0,2.387,.378,2.387)
    m.at(0,13,0,pi,()=>victor(m))
  })
}
