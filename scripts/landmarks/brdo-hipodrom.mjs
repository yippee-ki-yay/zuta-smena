// The stands of the Belgrade racecourse, on the slope above the finish.
import {tilePlots} from './tile-plots.mjs'
import {pi,range,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {level,pose,facing,walls,guard,shop,hip,ribbon} from './brdo-kit.mjs'
import staza,{PARTS} from './brdo-staza.mjs'
export const site=PARTS[0]
const plot=tilePlots([[-6,5]])
const CONC=0xb0aca2,WOOD=0x9a6a3c,BLUE=0x2d5c9c,RED=0xb53a32,WHITE=0xeeeee9
export default function hipodrom(m){
  staza(m,site)
  // Old grandstand: bare steps with rows of seats, open to the sky since the fire.
  pose(m,site,-2839,2738.4,facing(.53,-.85),()=>{
    const w=45.6,g=level(m,site,0,7),n=13
    for(let r=0;r<n;r++){
      const z=6.6-r*.98,h=1.2+r*.46
      m.box(CONC,0,g+h/2-1,z-.49,w,h+2,1,'d');if(r===0)m.box(0x8d897f,0,g+.2,z+.02,w,2,.08,'b')
      if(r&&r<n-1)for(let k=0;k<6;k++){
        const x=-w/2+4+k*7.5,col=[BLUE,WHITE,RED][(k+(r>6?1:0))%3]
        if(m.near)for(let i=0;i<11;i++){if((i*7+k*5+r*3)%17===0)continue;m.box(col,x-2.8+i*.56,g+h+.36,z-.5,.44,.07,.42);m.box(col,x-2.8+i*.56,g+h+.58,z-.7,.44,.4,.06,'d')}
        else m.box(col,x,g+h+.45,z-.6,6.2,.4,.3,'d')
      }
      if(m.near)for(const x of [-15.1,-7.6,-.1,7.4,14.9])m.box(0xd8d5cc,x,g+h+.12,z-.25,1,.24,.5)
    }
    const top=g+1.2+12*.46
    m.box(CONC,0,top-3,-6.6,w,8.2,1,'d');guard(m,0x4d6f9e,[-w/2,top+1.1,-6.6],[w/2,top+1.1,-6.6],1,.6)
    for(const s of [-1,1])m.at(s*(w/2+.12),0,0,0,()=>{for(let r=0;r<n;r+=3)m.box(0x9d998f,0,g+(1.2+r*.46)/2-.8,6.1-r*.98-1.4,.24,3.4+r*.46,3,'d')})
    // Four stumps of the burnt roof.
    for(let i=0;i<7;i++)m.box(0x8b877e,-21+i*7,top+1.6,-6.2,.5,3.4,.6)
    guard(m,0xb5413a,[-w/2,g+1.2,6.9],[w/2,g+1.2,6.9],1,.5)
    // The judges' box: a timber cabin on steel legs beside the stand.
    m.at(w/2+4.6,0,1,0,()=>{
      const y=level(m,site)-.2
      for(const a of [-2,2])for(const b of [-1.4,1.4])m.box(0x4c4f50,a,y+2.6,b,.2,5.4,.2)
      m.finish('boards',()=>m.box(WOOD,0,y+6.5,0,5.2,2.8,3.8));m.box(0x6b4526,0,y+8.05,.2,6,.22,4.8)
      for(const [u,yaw] of [[0,0],[1,pi/2],[1,-pi/2]])m.at(0,0,0,yaw,()=>m.reflect(()=>m.wall(0x37444d,0,y+6.8,u?2.62:1.92,u?2.8:4.4,1.2)))
      guard(m,0x5b4a38,[-2.9,y+5.2,2.7],[2.9,y+5.2,2.7],1,.3);m.box(0x7a5531,0,y+5.1,2.3,5.8,.12,1.1)
      for(const s of [-1,1])m.rod(0x4c4f50,[-2.6,y+5.1,-1.4+s*.4],[-6.4,y,-1.4+s*.4],.07,4)
    })
    // Name on the back wall, over Paštrovićeva.
    m.at(0,0,-7.15,pi,()=>{m.box(0x2a5a3c,0,top-.4,.05,26,2,.12,'b');if(m.near)sign(m,WHITE,'HIPODROM BEOGRAD',0,top-.95,.16,1.12,.17)
      for(let i=0;i<8;i++){const x=-19.6+i*5.6,y=level(m,site,x,.4);m.box(0x3f4549,x,y+1.2,.04,2.6,2.4,.1,'b')}})
  })
  // The guests' stand with a glass front and a tiled roof.
  pose(m,site,-2868.6,2709.6,facing(.86,-.5),y=>{
    m.box(0xe8e1d2,0,y+1.9,0,9.4,4.6,13,'dt');hip(m,0xa8533a,9.4,13,y+4.2,2.2,.9)
    shop(m,0,y+.5,6.55,8,2.7,0xf0ede4);m.box(CONC,0,y+.1,8,9.4,.5,3);guard(m,WHITE,[-4.6,y+.35,9.4],[4.6,y+.35,9.4],1,.3)
    for(const s of [-1,1])m.at(0,0,0,s*pi/2,()=>ribbon(m,0x46525a,0,y+2.2,4.75,9,1.5,6,0xf0ede4))
  })
  // The riding club, its bar and the stables behind.
  for(const [id,h,col,roof] of [[412743358,3.3,0xe4dac6,0x9b4c36],[412743359,5.6,0xd9c7a6,0x8d4633],[412743360,3.1,0xcfc4b0,0x7c5140]]){
    const {plan,low}=plot(site,id);m.plan(col,plan,low-.4,low+h,roof)
    walls(m,plan,(w,i,nx,nz)=>{if(w<3)return;m.box(0xf0ede4,0,low+h-.12,.1,w,.24,.3,'b')
      const n=Math.max(1,Math.round(w/3.2));for(let k=0;k<n;k++){const x=-w/2+(k+.5)*w/n;if(h>4){m.reflect(()=>m.wall(0x3d4850,x,low+4,.04,1.3,1.2));m.box(0x5a3f2a,x,low+1.2,.05,1.5,2.3,.08,'b')}else shop(m,x,low+.7,.04,w/n-.8,1.7,0x6b4a30)}})
  }
  pose(m,site,-2797,2765.6,facing(.5,.86),()=>{if(m.near)sign(m,0x2a5a3c,'KK BEOGRAD',0,level(m,site)+5,.4,.62,.18)})
  // Winning post, starter's flags and the results board on the infield.
  pose(m,site,-2776,2694.5,facing(.43,-.9),y=>{
    m.rod(WHITE,[0,y,0],[0,y+6.2,0],.11,8);for(let k=0;k<5;k+=2)m.rod(RED,[0,y+k*1.2,0],[0,y+k*1.2+1.2,0],.12,8);m.rod(RED,[0,y+6.2,-.06],[0,y+6.2,.06],.8,m.near?20:8,.8,true)
  })
  pose(m,site,-2752,2646,facing(-.43,.9),y=>{for(const s of [-1,1])m.box(0x54595c,s*4,y+1.6,0,.25,3.6,.25);m.box(0x22282c,0,y+4.2,0,10,3.6,.35);if(m.near){m.lit(()=>{sign(m,0xf0c14a,'TRKA 5',-.1,y+4.9,.22,.75,.16);for(let r=0;r<2;r++)sign(m,0xf0c14a,['3 7 1 4','1 12 6'][r].replace('.',''),-.1,y+3.6-r*.85,.22,.55,.16)})}})
  range(7,0,1,(t,i)=>pose(m,site,lerp(-2826,-2660,t),lerp(2706,2784,t),facing(.43,-.9),y=>{m.rod(WHITE,[0,y,0],[0,y+7,0],.06,6);m.box([RED,WHITE,BLUE,0xe2b93b][i%4],.75,y+6.2,0,1.4,.9,.03)}))
}
