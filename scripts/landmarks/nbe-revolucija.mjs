// The unfinished Museum of the Revolution in Blok 13, Vjenceslav Richter.
// Only the basement was built, from 1978. Sources are in nbe-landmarks.md.
import {rad} from './kit.mjs'
import {place} from './nbe-kit.mjs'

const X=-2130.5,Z=-859,yaw=30*rad,c0=Math.cos(yaw),s0=Math.sin(yaw),{level}=place(X,Z)
const lv=(x,z)=>level(X+c0*x-s0*z,Z+s0*x+c0*z)
export default function build(m){
  m.at(0,0,0,yaw,()=>{
    const n=m.near,h=1.9,L=35,c=0x86847a
    m.finish('asphalt',()=>m.face(0x8b8a7e,[-L,.55,L],[L,.55,L],[L,.55,-L],[-L,.55,-L]))
    for(let k=0;k<4;k++)m.at(0,0,0,k*Math.PI/2,()=>{
      // The outer walls are broken where people climb in.
      for(const [a,b,t] of k%2?[[-35,-9,h],[-5,20,h+.25],[22,35,h]]:[[-35,12,h],[14,35,h+.1]]){
        const N=Math.ceil((b-a)/6)
        for(let i=0;i<N;i++){const x=a+(i+.5)*(b-a)/N;m.box(m.shade(c,.1),x,(t-1)/2,L-.25,(b-a)/N,t+1,.5,'d')}
      }
      if(!n)return
      // Damp stains and loops of paint, drawn for the game.
      for(let i=0;i<7;i++){const x=-31+i*9.7+2*m.random();m.wall(m.shade(0x77756b,.12),x,.75,L+.012,1.2+2*m.random(),1.5)}
      for(let i=0;i<4;i++){const x=-26+i*15+4*m.random(),col=[0x3f6d8c,0xa84a3c,0x4f8557,0xc49a3a][(i+k)%4]
        for(let j=0;j<5;j++)m.wall(m.shade(col,.1),x+j*.62,.85+.12*Math.sin(j*2+k),L+.02,.42,.75+.3*Math.sin(j*3+i))
        m.wall(0xe7e4da,x+1.2,.62,L+.025,2.7,.07)}
      // Starter bars above the walls.
      for(let i=0;i<20;i++){const x=-33+i*3.4+m.random();m.rod(0x7b4a33,[x,h,L-.25],[x+.1*(m.random()-.5),h+.5+.4*m.random(),L-.25],.025,3)}
    })
    // Column stumps and inner walls on the slab.
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=-26+i*13,z=-26+j*13,t=.9+1.1*((i*3+j*5)%4)/3
      m.box(m.shade(c,.08),x,.5+t/2,z,.8,t,.8,'d')
      if(n)for(const [u,v] of [[-.28,-.28],[.28,-.28],[-.28,.28],[.28,.28]])m.rod(0x7b4a33,[x+u,.5+t,z+v],[x+u,1.2+t,z+v],.025,3)}
    m.box(m.shade(c),-6.5,1.1,0,.4,1.3,38,'d');m.box(m.shade(c),8,1.1,-13,28,1.3,.4,'d')
    // Self-sown shrubs along and inside the ruin.
    m.finish('foliage',()=>{for(let i=0;i<(n?34:16);i++){
      const a=i*2.4,out=i%2,r=out?L+1.4:6+22*m.random(),x=out?(i%4<2?(i%4?1:-1)*r:(m.random()-.5)*66):r*Math.sin(a),z=out?(i%4<2?(m.random()-.5)*66:(i%4===2?-1:1)*r):r*Math.cos(a)
      const s=.7+1.1*m.random(),y=out?lv(x,z):.5;for(let k=0;k<(n?3:1);k++){const t=s*(1-.22*k);m.ball(m.shade(i%3?0x71894f:0x86945a,.12),x+k*.8*Math.sin(i*3+k*2),y+t*.45,z+k*.8*Math.cos(i*3+k*2),t*1.2,t*(.7+.3*m.random()),t,n?6:5,n?4:3)}}})
  })
}
