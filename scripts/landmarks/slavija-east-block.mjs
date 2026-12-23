// The low original wing of Hotel Slavija extends east, paralleling Makenzijeva.
// Its eight bands of rooms stand behind the long dark, stepped ground floor.
import {range,tint,mix} from './kit.mjs'
import {sign} from './lettering.mjs'
import {pane,unit,plate,valance,roofBox} from './bulevar-detail.mjs'
import {doors} from './novi-kit.mjs'
import {blockAnchor,facade,glazing,band,disc,baguette,white,faces,signBox,topGear} from './slavija-east-kit.mjs'
const outline=[[568.71,911.1],[572.76,921.33],[593.15,913.41],[595.72,912.23],[594.55,909.29],[596.53,906.62],[637.46,937.2],[649.91,919.97],[642.62,914.43],[637.93,920.62],[597.89,889.56],[587.11,903.79]]
const block=[[592.99,906.56],[637.46,937.2],[645.14,927.34],[602.22,894.12]]
const deck=5.813,step=2.972,upper=deck+step*8,cream=0xd4c9b3,moss=0xa5a281,concrete=0xb5ae9c
const pale=0xedece5,green=0x449666,red=0xc42c36
function rooms(m,w,side){
  const number=side===2?14:side===0?15:3
  const gap=w/number
  for(let i=0;i<number;i++){
    const x=(i+.5)*gap-w/2
    const dark=side===1||side===0&&i>10
    m.box(side===0&&i===11?0x8e817a:cream,x-gap*.5,deck+step*4,.161,.283,step*8,.421,'bd')
    for(let j=0;j<8;j++){
      const y=deck+step*(j+.5)
      const paneCol=mix(m.shade(0x485969,.17),0x988181,dark?.3:.05)
      const h=step-1.15,useMoss=i%3!==0||side===2
      m.reflect(()=>m.wall(paneCol,x,y+.12,.065,gap-.32,h))
      m.wall(m.shade(useMoss?moss:concrete,.068),x,y-step*.5+.397,.077,gap-.262,.771)
      if(!m.near)continue
      m.wall(0x524d47,x,y-.905,.158,gap-.266,.15)
      m.box(cream,x,y+1.174,.135,gap-.289,.288,.282,'btd')
      for(const u of [-.453,-.138,.164,.45]){
        m.wall(pale,x+u*gap,y+.116,.181,.093,h+.08)
      }
      for(const u of [-.292,.003,.323]){
        const q=x+gap*u
        if(m.random()<.32){
          const l=m.random()*1.13+.263
          m.wall(m.shade(dark?0xc4b9a5:0xd8d8cf,.141),q,y+h*.5+.097-l/2,.147,gap*.265,l)
          m.wall(0x8d8d84,q,y+h*.5+.063-l,.169,gap*.257,.036)
        }
      }
      m.wall(0x858886,x,y+.567,.187,gap-.38,.054)
      m.wall(pale,x,y-.771,.204,gap-.279,.066)
      m.box(0x8e9189,x,y-.823,.263,gap-.24,.056,.308,'b')
    }
  }
  range(9,deck,upper,v=>{
    m.box(tint(cream,.951),0,v,.156,w+.332,.172,.455,'b')
    if(m.near)m.wall(0x625e56,0,v-.113,.142,w,.062)
  })
  // Some rear bays are in scaffold, as seen from the courtyard in November.
  if(side===0&&m.near){
    const length=w*.57
    range(15,-w*.49,-w*.49+length,(x,i)=>{
      m.box(i%3===0?0x8e4139:0xb2a19d,x,deck+step*4,.728,.054,step*8+.42,.054,'btd')
      if(i===14)return
      const gap=length/14
      for(let j=0;j<8;j++){
        const y=deck+j*step
        m.box(0x998879,x+gap/2,y,.572,gap,.084,.728,'b')
        m.wall(0x8c453e,x+gap/2,y+1,.711,gap,.045)
        if((i+j)%3===0)baguette(m,0xb2a19d,[x,y,.728],[x+gap,y+step,.728],.023)
      }
    })
  }
}
function courtyard(m){
  const frame=facade(m,blockAnchor,block)
  m.dressed(()=>m.plan(0xa59782,frame.pts,deck-.111,upper+.34,0x888575),3)
  frame.all((w,g,i)=>rooms(m,w,i))
  m.at(14.91,0,18.61,.62,()=>{
    roofBox(m,-16.98,upper+.32,0,8.434,5.71,1.031,0xbfae9a)
    roofBox(m,14.14,upper+.32,0,5.698,6.79,1.22,0xbcb09e)
    topGear(m,-3.742,upper+.32,-1.11,4.079,1.028,1.544)
    m.box(0x7a7772,1,upper+.57,1,24,.425,.543)
  })
}
function maxi(m,w,base){
  // The ascending street puts the sliding doors midway up the two bays.
  m.at(0,base,.13,0,()=>{
    glazing(m,w,-.62,2.918,Math.floor(w/1.41),1,.048)
    m.box(0xe7dfd3,0,3.237,.06,w,.694,.342,'b')
    for(const z of [-1,1])m.wall(green,z*(w*.25+.87),3.24,.251,w*.5-1.915,.082)
    m.lit(()=>sign(m,red,'MAXI',0,3.013,.267,.468,.221,.06,.982))
    m.wall(green,.473,3.581,.239,.49,.051)
    if(!m.near)return
    doors(m,2,2.318,2.43,0,.192)
    for(let s of faces){
      const n=Math.floor(w*.243)
      for(let j=0;j<n;j++){
        const x=s*(1.828+1.674*j)
        if(x*s>w*.5-.56)continue
        const c=j%2===0?green:red
        m.wall(c,x,1.306,.122,1.106,1.539)
        m.wall(0xe7e6d8,x,1.201,.132,.977,1.133)
        m.wall(c,x,1.359,.15,.401,.423)
        disc(m,0xf1c334,x-.179,1.108,.18,.19,8)
        disc(m,0xbe2937,x+.149,1.162,.196,.166,8)
        m.wall(0xb72836,x,.815,.184,.69,.042)
        m.wall(0xbf394a,x,.741,.184,.529,.04)
      }
    }
    m.wall(red,0,.332,.23,w,.131)
  })
}
function podium(m){
  const {pts,all}=facade(m,blockAnchor,outline)
  m.plan(0x444d51,pts,-4.01,deck,0x655f58)
  all((w,g,i)=>{
    if(i===10||i===11)return
    m.box(0x868787,0,deck+.015,.063,w,.188,.315,'bd')
    m.box(0x242e34,0,deck-.157,.019,w,.101,.14,'bd')
    if(w<4.31)return
    if(i===9){
      // Makenzijeva frontage, including the painted green strip above Maxi.
      m.at(w/4,0,0,0,()=>{
        glazing(m,w/2,3.811,5.136,Math.floor(w/1.94),1,.038)
        m.box(0x4a5156,0,3.66,.211,w/2,.226,.608,'b')
      })
      range(6,-w/2+w/12,w/2-w/12,(x,k)=>{
        const gap=w/6
        const a=g(x,.051)
        m.at(x,0,0,0,()=>{
          if(k===1||k===2){
            if(k===1)m.at(gap/2,0,0,0,()=>maxi(m,2*gap-.18,g(x+gap/2,.17)))
          }else{
            const top=k===0?a+2.719:3.54
            glazing(m,gap-.21,a-.524,top,6,1,.133)
            m.box(0x4c5252,0,top+.069,.144,gap,.156,.279,'bd')
            if(k===0)signBox(m,0x4b3e36,'SLAVIJA HOME',0xfff5e8,0,top+.304,.232,gap-.369,.603,.351)
            if(k===3)signBox(m,0x7a7669,'HOTEL SLAVIJA',pale,0,top+.224,.284,gap-.35,.517,.296)
            if(k===4)m.at(0,a,.086,0,()=>doors(m,2,2.481,2.656,0,.092))
            if(m.near){
              for(let j=0;j<5;j++)m.wall(0xcfd1ca,-gap*.411+j*gap*.21,a+1.09,.223,.913,.046)
            }
          }
          if(k!==1)m.box(0x888b8b,gap*.5,1.69,.137,.23,7.4,.312,'bd')
        })
      })
    }else if(i===0){
      glazing(m,w,-1.624,3.113,7,1,.084)
      glazing(m,w,3.47,5.071,9,1,.056)
      m.at(0,g(0),.164,0,()=>doors(m,2,2.17,2.761,0,.047))
      signBox(m,0x182638,'SLAVIJA',white,0,2.427,.238,w-.251,.631,.369)
      plate(m,w*.5-.477,g(w*.5-.477)+1.605,.219,'9')
      if(m.near){
        valance(m,0,2.98,.242,w-.17,1.26,0x29354b,.135)
        unit(m,-w*.29,4.778,.222)
      }
    }else if(i===5){
      const n=Math.round(w/2.117)
      range(n,-w*.5+.989,w*.5-.989,x=>{
        if(g(x)>.72)m.wall(0x3a4247,x,4.165,.026,1.65,1.723)
        else m.wall(0x4f585f,x,3.211,.047,1.79,2.981)
      })
      m.box(0x786e62,0,4.956,.29,w,.259,.754,'b')
    }else{
      const a=g(0)
      glazing(m,w*.861,a-.644,5.058,Math.ceil(w/1.62),1,.057)
      if(i===8||i===7)signBox(m,0x41483f,i===8?'SLAVIJA HOME':'SLAVIJA',pale,0,5.293,.173,w,.656,.409)
    }
    band(m,0x494d4f,0,w,.321,g,.217,-.21)
  })
}
function endHouse(m){
  const outline=[[568.71,911.1],[572.76,921.33],[593.15,913.41],[595.72,912.23],[594.55,909.29],[596.53,906.62],[587.11,903.79]]
  const {pts,all}=facade(m,blockAnchor,outline)
  m.plan(0xb5ae9e,pts,deck-.042,deck+13.673,0x777677)
  m.at(-22.8,0,15,0,()=>topGear(m,0,deck+13.673,0,5.742,1.221,3.084))
  all((w,g,i)=>{
    if(i===2||i===3||i===4)return
    const n=Math.floor(w/3.325)
    for(let j=0;j<4;j++){
      const y=deck+2.1+j*3.229
      range(n,-w/2+w/(2*n),w/2-w/(2*n),x=>{
        pane(m,x,y,.128,2.451,1.794,3,0xe6e3da,0x4a5867,.25,m.random()<.219)
        if(i===1&&m.random()<.18)unit(m,x+.679,y-1.144,.074)
      })
      m.box(cream,0,y-1.467,.074,w,.133,.319,'b')
    }
    m.box(cream,0,deck+13.592,.167,w+.234,.193,.377,'bd')
  })
}
export default function slavijaEastBlock(m){
  podium(m)
  courtyard(m)
  endHouse(m)
}
