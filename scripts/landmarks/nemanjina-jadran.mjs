import {scene,hull,edge,sides,indexed,pane,frieze,shop,ribbon} from './nemanjina-common.mjs'

// Palata Jadran. The long elevation faces up Nemanjina at a sharp angle,
// while its shorter return follows the narrowing pavement by Savski trg.
const Y=82.431,rail=0x756b60,gold=0xb4a17e,glass=0x667c87
function building(m,w,n,tower,seed,shopfront=false){
  const rows=tower?14:2,step=tower?3.104:3.506
  if(!shopfront){
    indexed(n/2,w,(x,i,b)=>{
      pane(m,x,1.667,.142,b-.241,3.773,rail,0x435058,{lit:i%7===0,sill:false})
      m.box(0x6a625a,x+b/2,1.315,.127,.234,4.623,.348,'b')
    })
  }
  for(let j=0;j<rows;j++){
    if(j===0&&tower){
      m.wall(0x4a5559,0,5.782,.13,w,3.212)
      indexed(n,w,(x,i,b)=>m.reflect(()=>m.wall(0x455e63,x,5.786,.196,b-.077,3.016)))
      continue
    }
    ribbon(m,w,step,n,4.148+j*step+step*.5,.118,j+seed,tower?0xa89168:0x918471,glass,tower?6:13)
    if(m.near){
      const y=4.137+j*step
      frieze(m,0x685f53,0,y,w,.233,.168,.165)
      frieze(m,0xbab7ab,0,y+.127,w,.061,.212,.213)
    }
  }
  const h=4.194+rows*step
  indexed(n/2,w,(x,i,b)=>{
    m.box(i%3===0?0xe4dccb:0xcac6b7,x-b/2,h*.5+1.923,.291,.189,h-3.811,.297,'b')
    if(m.near&&tower)m.box(gold,x-b/2,h+.278,.167,.246,.417,.631,'bd')
  })
  m.box(gold,0,h,.159,w+.551,.764,.693,'b')
  m.box(0xcfc3aa,0,h+.404,.23,w+.853,.213,.874,'b')
  m.box(rail,0,4.071,.257,w+.34,.379,.871,'b')
}
export default function build(m){
  scene(m,-194,344,()=>{
    hull(m,395050327,Y-2.004,49.996,gold,0x756e67,9)
    for(const id of [395050326,395050328])hull(m,id,Y-2.241,13.316,0xb4a38c,0x746e64,9)
    const run=(a,b,n,seed,tower=false,shops)=>edge(m,a,b,w=>m.at(0,Y,0,0,()=>{
      building(m,w,n,tower,seed,!!shops)
      if(shops)shops(w)
    }))
    run([-233.78,42.71],[-241.29,19.29],18,1,true,w=>{
      shop(m,-5.81,-.239,.149,11.863,'',0x334344)
      shop(m,2.716,-.131,.172,5.126,'ПОШТА',0xe8ae26,0x252e47,'glass')
      shop(m,8.723,-.158,.162,6.651,'JADRAN',0x463d32,0xf8ebc7)
      if(m.near){
        m.box(0xe9b728,5.13,2.755,.994,.175,1.328,1.537)
        m.wall(0xb58e43,5.116,2.777,1.783,.124,1.023)
      }
    })
    run([-241.29,19.29],[-255.02,23.76],10,4,true,()=>{
      shop(m,-3.642,-.164,.135,6.697,'ПОШТА',0xe8ae26,0x26304b)
      shop(m,3.535,-.39,.152,7.095,'',0x435355)
    })
    run([-255.02,23.76],[-247.52,47.39],18,2,true)
    run([-247.52,47.39],[-233.78,42.71],10,6,true)
    run([-225.74,67.79],[-233.78,42.71],18,8,false,()=>{
      shop(m,-7.942,-.421,.14,10.01,'КИНЕСКА РАДЊА',0x94302c,0xf7dfb4)
      shop(m,.57,-.298,.132,6.707,'',0x6c6253)
      shop(m,8.357,-.375,.137,8.766,'МОЈА КУХИЊЦА',0x633d32,0xffd89f,'bakery')
    })
    run([-243.29,73.45],[-225.74,67.79],12,3)
    run([-258.82,25.01],[-280.87,32.23],16,5,false,()=>{
      shop(m,-7.326,-.746,.142,8.077,'HAOS',0x90281e,0xf1d97e,'bakery',4.442)
      shop(m,-.785,-.954,.125,4.773,'',0x383631,0xe0cfb0,'glass',4.677)
      shop(m,6.583,-1.138,.13,9.788,'BANCA INTESA',0x1e624c,0xf8f2db,'bank',4.88)
    })
    run([-280.87,32.23],[-264.77,80.56],32,9)
    run([-264.77,80.56],[-251.51,76.16],10,12)
    m.at(-244.367,Y,33.366,-.312,()=>{
      m.box(0x8b8074,0,48.633,0,10.524,1.659,11.884,'d')
      m.box(0x626265,1.59,49.789,2.086,5.148,.723,3.881,'d')
      for(const [x,z,h] of [[3.882,3.971,5.378],[-4.222,-2.027,6.842],[3.087,-4.277,4.031]]){
        m.rod(0x3b3a33,[x,49.196,z],[x,49.196+h,z],.069,5)
        if(m.near)for(const s of sides)m.box(0xe5dfd2,x+s*.223,48.082+h,z,.273,1.684,.161)
      }
    })
  })
}
