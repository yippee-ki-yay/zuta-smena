import {plot,ivory,pane,portal,yard} from './zemun-park-kit.mjs'
import {shop,roof,cornice,flag} from './zemun-centre-kit.mjs'
import {terrace} from './zemun-terase.mjs'
import {iron,sides,sign} from './zemun-kit.mjs'
import {range} from './kit.mjs'

const anchor=[-3551,-3996],stone=0x968e88,white=0xf5eee4

function gallery(m){
  const p=plot(m,anchor,708602085)
  p.shell(white,4.11)
  // Public arcade on the Danube side. Lanterns hang from the square piers.
  p.face(2,1,(w,grade)=>{
    m.at(0,.073,2.53,0,()=>roof(m,w,10.77,4.12,2.85,0xa45c43,.92))
    m.box(white,0,3.805,1.341,w,.786,2.681)
    m.box(0xd1c9ba,0,4.044,2.68,w+.25,.15,.346)
    const step=(w-.78)/13
    range(14,-w/2+.39,w/2-.39,(x,j)=>{
      const y=grade(x)
      m.box(white,x,1.89,2.231,.693,3.36,.76)
      m.box(stone,x,y+.171,2.231,.808,1.07,.866)
      if(m.near){
        m.box(ivory,x,3.26,2.231,.793,.226,.886)
        m.box(0x827b72,x,y+.694,2.231,.85,.1,.902)
        m.rod(iron,[x,2.984,2.58],[x,3.243,3.311],.036,6)
        m.rod(iron,[x,2.681,2.58],[x,3.092,3.004],.034,5)
        m.drum(iron,x,3.142,3.274,.241,.221,4,.065)
        m.lit(()=>m.drum(0xffebc6,x,2.829,3.274,.121,.41,4,.197))
        m.drum(iron,x,2.571,3.274,.036,.11,4,.163)
      }
      if(j===13)return
      const u=x+step/2
      if(j===3||j===10)portal(m,u,1.98,2.96)
      else pane(m,u,.59,2.39,2.31,{bays:3})
    })
    if(m.near)sign(m,iron,'STARA KAPETANIJA',0,3.604,2.713,.283,.135)
  })
  for(const [i,j] of [[0,3],[1,0],[3,2]])p.face(i,j,(w,g)=>{
    cornice(m,w,4)
    m.box(stone,0,-.015,.03,w,1.09,.125,'bd')
    if(i===0)range(13,.5*(4-w),.5*(w-4),(x,k)=>{
      if(k===4||k===11)portal(m,x,2.38,2.84)
      else pane(m,x,1.065,1.32,1.79,{frame:0x685844})
    })
    else{
      portal(m,0,2.37,2.74)
      if(m.near)sign(m,iron,'GALERIJA',0,3.11,.103,.224)
    }
  })
}

function venecija(m){
  const p=plot(m,anchor,1108265027),blue=0x1f3042
  p.shell(0xdbc3a2,3.97)
  p.face(0,3,(w,g)=>{
    roof(m,w,13.07,4.02,2.074,0x507873)
    shop(m,0,w,'',blue,3.69,g)
    for(const s of sides)m.at(s*w*.289,0,0,0,()=>terrace(m,w*.421,x=>g(x+s*w*.289),0xe8d3ad,''))
    m.box(blue,0,3.674,3.226,6.26,1.194,.169)
    if(m.near){
      m.lit(()=>sign(m,ivory,'VENECIJA',0,3.384,3.329,.531,.119))
      m.box(0xac3431,0,.037,1.844,3.782,.123,3.69)
      for(const s of sides)for(let i=0;i<26;i++){
        m.drum(i%2?ivory:0xc13427,s*2.212,i*.139-.087,3.228,.09,.142,8)
      }
    }
  })
  for(const [i,j] of [[1,0],[2,1],[3,2]])p.face(i,j,(w,g)=>{
    shop(m,0,w,'VENECIJA',blue,3.71,g)
    if(i===2)terrace(m,w,g,0xe6d1a4,'')
  })
}

function school(m){
  const p=plot(m,anchor,308101911),red=0x864543,grey=0xb1b3ae
  p.shell(grey,10.31)
  // Three ribbons of classroom glazing separated by staggered pale brick
  // panels. The stairwell breaks the horizontal bands down to the entrance.
  p.face(6,5,(w,g)=>{
    const h=11.82,step=(w-4.8)/12
    m.box(0x737474,0,h-.024,-9.49,w+.414,.37,19.43)
    m.box(grey,0,h-.757,-9.49,w,1.45,18.98)
    for(let i=0;i<12;i++){
      const x=-w/2+step*(i+.5)+(i>=7?4.8:0)
      m.box(0xd4d2c9,x-step/2+.04,h/2,.06,.213,h,.276)
      for(let k=0;k<3;k++){
        const y=1.27+k*3.55
        m.box(red,x,y-.64,.082,step-.17,1.267,.205)
        m.wall(0x34414a,x,y+1.104,.049,step-.24,2.247)
        if(!m.near)continue
        m.reflect(()=>m.wall(m.shade(0x627688,.129),x,y+1.086,.113,step-.346,2.112))
        range(8,x-step/2+.194,x+step/2-.194,u=>m.wall(white,u,y+1.113,.164,.093,2.209))
        m.wall(white,x,y+1.622,.172,step-.277,.093)
        m.box(grey,x,y-.033,.149,step,.104,.332)
        for(let j=0;j<3;j++)range(10,x-step*.432,x+step*.394,u=>{
          m.wall(0xc1a898,u+(j%2)*.232,y-.99+j*.346,.198,.216,.121)
        })
      }
    }
    const u=step
    m.at(u,0,.093,0,()=>{
      m.box(white,0,5.814,.134,4.71,12.364,.409)
      m.at(0,0,.361,0,()=>{
        portal(m,0,2.923,2.745)
        for(const y of [3.416,6.139,8.862])pane(m,0,y,3.44,2.442)
        m.box(0x5e6162,0,3.04,1.221,5.712,.267,2.54)
        if(m.near){
          sign(m,ivory,'LAZAR SAVATIC',0,2.96,2.511,.16)
          flag(m,2.06,4.83,.44)
        }
      })
    })
  })
  for(let i=0;i<p.ring.length;i++)if(i!==6)p.face(i,i?i-1:11,w=>yard(m,w,[1.89,5.314,8.739]))
}
export default function port(m){
  gallery(m)
  venecija(m)
  school(m)
}
