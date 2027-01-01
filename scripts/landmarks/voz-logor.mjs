// The museum of the Banjica camp: the long former barracks, its concrete
// gateway with iron bars, and the memorial wall by the street.
import {pi} from './kit.mjs'
import {sign} from './lettering.mjs'
import {level,plot,walls,pose,facing,casement,quad} from './voz-kit.mjs'
export const site=[655,4410]
const WALL=0xd8d2c3,BASE=0x9d978b,ROOF=0x8a5847,CONC=0xa59e8f
export default function logor(m){
  const {plan,low,high}=plot(site,429965859),H=high+10.9
  m.plan(WALL,plan,low-.8,H,0x858079)
  walls(m,plan,w=>{
    const g=level(m,site);m.box(BASE,0,g+.35,.06,w+.1,1.5,.14,'b');m.box(0xe9e5da,0,H-.15,.16,w+.3,.3,.4,'b');m.box(0xc3bdad,0,g+4.5,.05,w,.14,.1,'b')
    if(w<4)return;const n=Math.round(w/3.9),k=w/n
    for(let j=0;j<n;j++){const x=-w/2+(j+.5)*k;for(let y=H-1.9,f=0;y>g+1.6&&f<4;y-=3.45,f++)casement(m,x,y,.02,1.35,1.75,{leaves:2,glass:0x3b454b,sill:f?0xbdb7a8:0xbdb7a8});if(m.near&&j%7===3)m.rod(0x7c8385,[x+k/2,g+.3,.12],[x+k/2,H-.3,.12],.06,5)}
  })
  // Low tiled roofs round the two inner yards.
  m.at(0,0,0,-.5203,()=>{
    const ridge=(u,v,w,d,along)=>{const r=2.2,o=.5,y=H+.05,c=[[-w/2-o,y,-d/2-o],[w/2+o,y,-d/2-o],[w/2+o,y,d/2+o],[-w/2-o,y,d/2+o]];m.at(u,0,v,0,()=>m.finish('tiles',()=>{
      if(along){const e=d/2-w/2,a=[0,y+r,-e],b=[0,y+r,e];quad(m,ROOF,c[3],c[0],a,b,[-1,1,0]);quad(m,ROOF,c[1],c[2],b,a,[1,1,0]);m.tri(ROOF,c[1],c[0],a);m.tri(ROOF,c[3],c[2],b)}
      else{const e=w/2-d/2,a=[-e,y+r,0],b=[e,y+r,0];quad(m,ROOF,c[0],c[1],b,a,[0,1,-1]);quad(m,ROOF,c[2],c[3],a,b,[0,1,1]);m.tri(ROOF,c[0],c[3],a);m.tri(ROOF,c[2],c[1],b)}}))}
    ridge(-23,0,16,241,true);ridge(24,1,16,249,true);for(const v of [-116,-40,40,106])ridge(0,v,31,15,false)
    // The middle of the long front steps forward and up.
    m.box(WALL,-36.4,H+.9,-.6,11,2,32.2,'d');m.box(0xe9e5da,-36.4,H+1.95,-.6,11.8,.25,33)
  })
  // The gateway: two leaning slabs of pebbled concrete and a barred gate.
  pose(m,site,547.4,4356.5,facing(-.545,-.838),()=>{
    const g=Math.max(level(m,site,-5,0),level(m,site,5,0))
    const slab=(x0,x1,h0,h1,d)=>{const f=[[x0,g-.8,d],[x1,g-.8,d],[x1,g+h1,d],[x0,g+h0,d]],b=f.map(([x,y])=>[x,y,-d]);quad(m,CONC,...f,[0,0,1]);quad(m,CONC,...b,[0,0,-1]);for(let i=1;i<4;i++){const j=(i+1)%4;quad(m,0x938c7e,f[i],f[j],b[j],b[i],[i===1?1:i===3?-1:0,i===2?1:0,0])}}
    slab(-8,-2.3,3.1,4,.3);slab(2.3,6.2,4,2,.3);m.at(2.5,0,-2,pi/2,()=>m.box(0x9a9385,0,g+1.2,0,4,4,.35,'d'))
    if(m.near){for(const [t,y] of [['МУЗЕЈ',2.55],['БАЊИЧКОГ',2],['ЛОГОРА',1.45]])sign(m,0x1f2022,t,-5.5+t.length*.17-.6,g+y-.1,.36,.42,.24)
    }
    // Both leaves stand open over the path.
    for(const q of [-1,1])m.at(q*2.2,0,-.3,q*1.35,()=>{if(m.near)for(let k=0;k<8;k++)m.rod(0x1c1e20,[-q*k*.28,g+.1,0],[-q*k*.28,g+3.7,0],.035,5);for(const y of [.5,1.9,3.3])m.box(0x1c1e20,-q*1,g+y,0,2.05,.08,.06)})
    for(const [a,b] of [[-13,-8],[6.2,13]])for(let k=0;k<4;k++){const x=a+(b-a)*(k+.5)/4,o=level(m,site,x,0);m.box(0x8b8371,x,o+.6,0,(b-a)/4+.02,1.9,.35,'d')}
  })
  // The memorial by the corner: cracked concrete with two lines of verse.
  pose(m,site,549.2,4336.3,facing(-.907,-.42),()=>{
    const g=level(m,site);m.box(0xb0a99b,0,g-.05,.8,8,.4,3.6,'d');m.box(0x857e70,0,g+1.5,0,6.6,3.3,.8,'d');m.box(0x777062,2.1,g+2.3,-.9,2.2,4.9,.7,'d')
    if(m.near){sign(m,0x25282a,'СМРЋУ МЕ ПЛАШЕ',-.1,g+1.95,.43,.36,.2);sign(m,0x25282a,'ПОНОСНА ПТИЦО БУНО',-.1,g+1.35,.43,.3,.2)
      const c=[[.55,3.1],[.75,2.5],[.95,2.2],[.9,1.3],[1.1,.2]];for(let i=1;i<5;i++)m.rod(0x3e3a33,[c[i-1][0],g+c[i-1][1],.4],[c[i][0],g+c[i][1],.4],.014,4)}
    for(const s of [-1,0,1]){m.box(0x6d675b,s*2,g+.3,1.7,.8,.5,.5,'d');if(m.near)m.finish('flowers',()=>m.ball(s?0xb83a35:0xe6dfd4,s*2,g+.65,1.7,.35,.2,.2,7,4))}
  })
  pose(m,site,606.9,4438.4,facing(-.86,.5),()=>{const g=level(m,site);m.box(0x8b857a,0,g+.75,0,.7,1.7,.7,'d');m.ball(0x4b4438,0,g+1.95,0,.33,.3,.2,9,6);m.ball(0x4b4438,0,g+2.35,.03,.15,.21,.18,9,7)})
}
