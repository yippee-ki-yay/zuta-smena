// Mega Maxi at the corner of Radnička and Obrenovački drum: a graphite box
// with coloured boards. The boards on the road side follow photos from 2024;
// the entrances face the car park in the west.
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {level,walls,ribs,shop,quad,pose,facing} from './brdo-kit.mjs'
export const site=[-4072,2918]
const plot=tilePlots([[-8,5]])
const INK=0x33363c,RIB=0x3c4046,RED=0xc23b30,WHITE=0xf2f2ee,YELLOW=0xf0b72f,LIME=0xc9cf3c,TEAL=0x3a9fc0
export default function mega(m){
  const {plan,low}=plot(site,51072220),H=low+11.6
  m.plan(INK,plan,low-.6,H,0x8f9496)
  const board=(x,y,w,h,col,word,ink,s,z=.16)=>{m.box(col,x,y,z,w,h,.16,'b');if(m.near&&word)sign(m,ink,word,x,y-s/2,z+.1,s,.17)}
  const maxi=(x,y,k)=>{m.box(WHITE,x,y,.2,8.6*k,3.6*k,.2,'b');m.box(RED,x-2.7*k,y,.32,2.4*k,2.6*k,.06,'b');if(m.near){sign(m,RED,'MEGA',x+1.5*k,y+.15*k,.32,1.15*k,.2);sign(m,RED,'MAXI',x+1.5*k,y-1.4*k,.32,1.15*k,.2);sign(m,WHITE,'M',x-2.7*k,y-.7*k,.37,1.4*k,.2)}}
  walls(m,plan,(w,i,nx,nz)=>{
    const g=level(m,site);ribs(m,RIB,w,g+.6,H-g-.8,0,1.5)
    m.box(0x26292d,0,g+.2,.05,w,.9,.12,'b');m.box(0x4a4e54,0,H-.1,.04,w+.1,.3,.2,'b')
    if(nz>.7&&w>60){
      // Radnička: a thin white line turns up at the corner; three boards by it.
      m.box(WHITE,-2,g+2.4,.1,w-10,.16,.08,'b');m.arch(WHITE,w/2-7.2,g+4.4,.14,2,2,.16,.08,8,0,-Math.PI/2,0);m.box(WHITE,w/2-5.12,g+7,.1,.16,5.2,.08,'b')
      m.rod(YELLOW,[w/2-12,g+9,.06],[w/2-12,g+9,.24],1.55,m.near?28:10,1.55,true);if(m.near)sign(m,INK,'PETSPOT',w/2-12,g+8.82,.28,.36,.18)
      board(w/2-12,g+6.4,7,1.5,YELLOW,'TEHNOMANIJA',INK,.52);board(w/2-12,g+4.6,7,1.2,TEAL,'APOTEKA',WHITE,.68)
      maxi(-w/2+13,g+7.6,1.5);board(-4,g+7.4,12,2.4,0x24489a,'GIGATRON',WHITE,1.3);board(12,g+7.4,9,2.4,0x2c62c4,'PEPCO',WHITE,1.4)
    }else if(nx>.7&&w>60){
      // Service side: the sale poster, a red band under the eaves and the docks.
      const x=-w/2+7.5
      m.box(0xd8572f,x,g+7.6,.16,9,6.6,.18,'b');maxi(x-.6,g+9.3,.82)
      if(m.near)['CENTAR','MEGA','POPUSTA'].forEach((t,k)=>sign(m,YELLOW,t,x-1.4,g+6.4-k*1.05,.28,.82,.2))
      for(let k=0;k<2;k++)for(const s of [-1,1])quad(m,LIME,[x+3,g+5+k*1.8,.3],[x+3+s*1.6,g+6.1+k*1.8,.3],[x+3+s*1.6,g+7+k*1.8,.3],[x+3,g+5.9+k*1.8,.3],[0,0,1])
      m.box(RED,6,H-1.4,.12,w-22,1.9,.14,'b');m.arch(RED,-w/2+17.2,H-3.55,.2,1.4,1.4,1.7,.14,10,0,Math.PI/2,Math.PI)
      board(-w/2+15.6,g+4.3,3,3.2,WHITE,'',WHITE,1);if(m.near)m.at(-w/2+15.6,g+4.6,.27,0,()=>{m.ball(RED,0,0,0,.8,.7,.05,10,6)})
      for(let k=0;k<5;k++){const u=-w/2+34+k*17,f=level(m,site,u,2);m.box(0x24272b,u,f+4.9,1.8,9,.4,3.6);m.box(0x9aa0a3,u,f+2.1,.08,3.8,4,.14,'b');if(m.near)for(const s of [-1,1])m.box(0xe0a92e,u+s*2.2,f+.6,1,.2,1.4,.2)}
    }else if(nx<-.7&&w>50){
      // The car park: glass lobby under a red frame and a row of shops.
      const n=5,k=w/n
      for(let j=0;j<n;j++){const x=-w/2+(j+.5)*k;shop(m,x,g+.1,.08,k-3,3.6,0x2a2d31);m.box(0x2a2d31,x,g+4.2,1.5,k-2,.3,3)
        if(j===2){m.box(RED,x,g+9.6,1.6,k-3,.7,3.2);for(const s of [-1,1])m.box(RED,x+s*(k/2-1.8),g+4.8,1.6,.7,9.6,3.2,'d');shop(m,x,g+4.6,.1,k-4.4,4.4,0x2a2d31);m.at(0,0,1.3,0,()=>maxi(x,g+7.3,1.15))}
        else board(x,g+6.6,k-6,1.9,[0x2c62c4,WHITE,0,0x24489a,0x2f8f5b][j],['PEPCO','BENU','','GIGATRON','DR MAX'][j],[WHITE,0x2f8f5b,0,WHITE,WHITE][j],1.05)}
    }else if(w>25){m.box(RED,0,H-1.4,.1,w-2,1.5,.12,'b')}
  })
  for(let i=0;i<9;i++)pose(m,site,-4108+(i%3)*22+Math.floor(i/3)*13-8,2882+(i%3)*10+Math.floor(i/3)*30,facing(.37,.93),()=>{m.box(0xa7adb0,0,H+.9,0,[6,4.5,7][i%3],1.9,3.2,'d');if(m.near)for(const s of [-1,1])m.drum(0x62696d,s*1.2,H+1.95,0,.8,.2,12)})
}
