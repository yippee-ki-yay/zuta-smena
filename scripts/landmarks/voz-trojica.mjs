// The Holy Trinity church in Kumodraž: white plaster with a thin red-brown
// string course, a belfry in the west front and an octagonal dome.
import {pi} from './kit.mjs'
import {cross} from './brdo-kit.mjs'
import {level,lancet,lunette,drum,quad} from './voz-kit.mjs'
export const site=[3418,8050]
const WHITE=0xf0ece3,SHADE=0xe2ddd2,RED=0x8d4a3c,ROOF=0x565c5b,CAP=0x5f8079,STONE=0xa39d90,DARK=0x2f383d
export default function trojica(m){
  const g=Math.max(level(m,site,-6,0),level(m,site,8,0),level(m,site))+.35,line=(x,z,w,y=4.5)=>m.box(RED,x,g+y,z+.05,w,.18,.14,'b')
  m.box(STONE,-1.9,g-.1,0,10.6,1.3,10.4,'d');m.box(WHITE,-1.9,g+4.8,0,10,9,9.8,'d')
  m.box(0x6a6e6c,-1.9,g+9.5,0,10.5,.3,10.3)
  for(const yaw of [0,pi])m.at(-1.9,0,0,yaw,()=>{
    line(0,4.9,10);line(0,4.9,10.1,8.9);const f=yaw?-1:1
    // A wide curved gable over the middle, with twin windows and a rosette.
    m.at(f*1.2,0,0,0,()=>{m.box(WHITE,0,g+4.9,4.95,6.4,9.6,.5,'d');lunette(m,WHITE,6.4,g+9.6,2.1,5.2,5.2,ROOF,{rim:RED,over:.2});if(m.near){m.arch(SHADE,0,g+8.7,5.22,1.9,1.9,.2,.1,14,.4);for(let k=0;k<8;k++)m.ball(SHADE,.42*Math.cos(k*pi/4),g+9.2+.42*Math.sin(k*pi/4),5.24,.17,.17,.05,6,4);m.ball(DARK,0,g+9.2,5.24,.14,.14,.05,6,4)}
      for(const s of [-.45,.45])lancet(m,s,g+5,5.2,.34,2.2,{trim:SHADE,t:.1});line(-2,5.2,2.2);line(2,5.2,2.2);if(m.near)m.rod(0x3b4143,[3.05,g+.2,5.28],[3.05,g+9.5,5.28],.05,5)})
    lancet(m,f*-3.4,g+5,4.9,.32,2,{trim:SHADE,t:.16})
  })
  // Choir and apse, lower than the nave.
  m.box(STONE,5.4,g-.1,0,5.2,1.3,6.5,'d');m.box(WHITE,5.2,g+3.9,0,5,7.9,6,'dt')
  m.at(7.6,0,0,-pi/2,()=>{const n=m.near?24:10;m.lathe(STONE,0,g,0,[[3.2,-.8],[3.2,.5]],n);m.lathe(WHITE,0,g,0,[[3.02,0],[3,7.8]],n);m.lathe(RED,0,g,0,[[3.02,4.4],[3.1,4.42],[3.1,4.58],[3,4.6]],n);m.lathe(SHADE,0,g,0,[[3,7.6],[3.25,7.75],[3.25,7.95]],n);m.lathe(ROOF,0,g,0,[[3.3,7.95],[1.6,8.9],[0,9.3]],n);for(const a of [-.9,0,.9])m.at(0,0,0,a,()=>{lancet(m,0,g+5,2.98,.34,2,{trim:SHADE,t:.1});if(m.near)m.arch(SHADE,0,g+6.6,3,.95,.95,.1,.1,10)})})
  for(const s of [-1,1]){quad(m,ROOF,[2.8,g+7.85,s*3.2],[7.7,g+7.85,s*3.2],[7.7,g+9.3,0],[2.8,g+9.3,0],[0,1,s]);m.at(0,0,0,s>0?0:pi,()=>{line(s*5.2,3,5);lancet(m,s*5,g+5,3,.34,2,{trim:SHADE,t:.1})})}
  m.at(3.1,0,0,-pi/2,()=>lunette(m,WHITE,7.4,g+9.6,1.9,.1,2,ROOF,{rim:RED,over:.15}))
  // Dome over the crossing.
  m.at(-.5,0,0,0,()=>{
    m.box(WHITE,0,g+11,0,7,3,7,'d');for(let k=0;k<4;k++)m.at(0,0,0,k*pi/2,()=>{quad(m,ROOF,[-3.7,g+12.4,3.7],[3.7,g+12.4,3.7],[2.5,g+13.2,2.7],[-2.5,g+13.2,2.7],[0,1,1]);m.box(RED,0,g+12.35,3.5,7.2,.14,.3)})
    drum(m,g+12.9,2.9,4.1,{wall:WHITE,trim:SHADE,roof:CAP,sides:8,cap:1.1,win:.36});cross(m,0,g+18.1,0,.9,0x3f4a46)
  })
  // West front: portal, shoulders and the open belfry.
  m.at(-6.9,0,0,pi/2,()=>{
    m.box(WHITE,0,g+5,-.6,9.9,9.4,1.6,'d');line(0,.2,9.9);line(0,.2,9.9,8.9)
    for(const s of [-1,1]){const q=m.near?8:4;for(let i=0;i<q;i++){const X=t=>s*(2.3+2.6*t),Y=t=>g+11.9-2.3*Math.sin(t*pi/2),a=i/q,b=(i+1)/q;quad(m,WHITE,[X(a),g+9.5,.2],[X(b),g+9.5,.2],[X(b),Y(b),.2],[X(a),Y(a),.2],[0,0,1]);quad(m,WHITE,[X(a),g+9.5,-1.4],[X(b),g+9.5,-1.4],[X(b),Y(b),-1.4],[X(a),Y(a),-1.4],[0,0,-1]);quad(m,ROOF,[X(a),Y(a)+.1,.4],[X(b),Y(b)+.1,.4],[X(b),Y(b)+.1,-1.5],[X(a),Y(a)+.1,-1.5],[0,1,s])}}
    m.box(WHITE,0,g+11.6,-1.9,4.7,8.2,4.4,'d')
    for(const [x,z,r,w] of [[0,.3,0,4.7],[0,-4.1,pi,4.7],[2.35,-1.9,-pi/2,4.4],[-2.35,-1.9,pi/2,4.4]])m.at(x,0,z,r,()=>{m.archFill(0x23292c,0,g+13.9,.03,1.05,1.05,12,.5);if(m.near)m.arch(SHADE,0,g+13.9,.04,1.25,1.25,.18,.14,12,.6);lunette(m,WHITE,w,g+15.6,.5,0,w>4.5?2.2:2.3,CAP,{rim:SHADE,over:.3})})
    cross(m,0,g+16.2,-1.9,1,0x3f4a46)
    // Gabled portal and the steps to it.
    for(const s of [-1,1]){m.box(SHADE,s*1.95,g+2.5,.5,.55,5.2,.7,'d');m.box(WHITE,s*1.3,g+2.1,.4,.6,4.2,.5,'d')}
    m.box(WHITE,0,g+4.6,.45,3.4,1,.55);m.box(SHADE,0,g+5.15,.55,4.6,.2,1);lunette(m,WHITE,4.5,g+5.2,1.3,.85,.8,ROOF,{rim:SHADE,over:.2});m.archFill(0xd9d2bf,0,g+4.7,.87,1,.9,12,.1);if(m.near)for(let k=0;k<4;k++)m.box(0x7d7464,0,g+4.8+k*.17,.89,1.5-k*.28,.05,.02)
    m.box(0x35291f,0,g+1.9,.42,1.8,3.7,.3);if(m.near)m.box(0x6b513c,0,g+1.9,.58,.06,3.6,.03)
    for(let k=0;k<6;k++)m.box(0xa79f92,0,g-.35-k*.13,1.3+k*.36,4.2+k*.5,.7,1.4+k*.1,'d')
    cross(m,0,g+6.6,.7,.7,0x3f4a46)
  })
}
