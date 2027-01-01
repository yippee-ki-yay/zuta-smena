// The church of Saints Constantine and Helen in Voždovac: pale cut stone,
// blind arcades under every cornice, and a bell tower over the west door.
import {pi} from './kit.mjs'
import {cross} from './brdo-kit.mjs'
import {turns,level,lancet,quad,pose,facing} from './voz-kit.mjs'
export const site=[1098.5,3636.65]
const STONE=0xd3cdbd,PALE=0xe2ddcf,JOINT=0xbab4a4,ROOF=0x8d9a93,CAP=0x77a98f,DARK=0x343c42,GOLD=0xd8a93f
// A row of small hanging arches along a cornice.
const frieze=(m,w,y,z,step=.95)=>{if(!m.near)return;const n=Math.round(w/step),k=w/n;for(let i=0;i<n;i++)m.arch(PALE,-w/2+(i+.5)*k,y,z,k*.47,k*.42,.1,.14,7)}
const cornice=(m,w,y,z)=>{m.box(PALE,0,y,z+.12,w+.3,.16,.3,'b');m.box(PALE,0,y+.2,z+.22,w+.55,.22,.5,'b')}
const courses=(m,w,y0,y1,z)=>{if(!m.near)return;for(let y=y0,k=0;y<y1;y+=.62,k++){m.box(JOINT,0,y,z,w,.025,.03,'b');for(let x=-w/2+(k%2?.6:1.2);x<w/2;x+=1.2)m.box(JOINT,x,y+.31,z,.025,.6,.03,'b')}}
export default function konstantin(m){
  m.at(0,0,0,-.3066,()=>{
    const g=Math.max(level(m,site,-9,0),level(m,site,9,0))+.25,n=m.near?18:10
    m.box(0xa7a093,1,g-.35,0,24.6,1.2,10.5,'d');m.box(0xb3ac9e,-11,g-.45,0,3.4,.8,5,'d')
    // Lower walls with their lean-to roof, and the tall nave above.
    m.box(STONE,0,g+2.9,0,20.6,6,9.9,'dt');m.box(STONE,0,g+6.9,0,20,3.4,8.3,'dt')
    for(const s of [-1,1])quad(m,ROOF,[-10.5,g+5.95,s*5.3],[10.5,g+5.95,s*5.3],[10.5,g+6.5,s*4.1],[-10.5,g+6.5,s*4.1],[0,1,s])
    for(const yaw of [0,pi])m.at(0,0,0,yaw,()=>{
      cornice(m,20.6,g+5.6,4.95);cornice(m,20,g+8.3,4.15);frieze(m,19.6,g+7.95,4.18)
      for(let i=0;i<7;i++){const x=-8.6+i*2.87
        m.archFill(0xc3bdae,x,g+3.7,5,1.02,1.02,10,3);if(m.near)m.arch(PALE,x,g+3.7,5,1.2,1.2,.2,.24,12,3.2)
        lancet(m,x,g+1.5,5,.46,2.2,{trim:PALE,t:.1})
        for(const d of [-.42,.42])lancet(m,x+d,g+6.75,4.15,.36,.95,{trim:PALE,t:.1})
      }
      courses(m,20.6,g+.5,g+1.2,4.97)
    })
    // The nave roof and the east gable with its rose.
    const E=g+8.55,T=g+10.9
    for(const s of [-1,1])quad(m,ROOF,[-10.2,E,s*4.65],[10.5,E,s*4.65],[10.5,T,0],[-10.2,T,0],[0,1,s])
    for(const [x,d] of [[10,1],[-10,-1]]){const q=[[x,E-.1,4.3],[x,E-.1,-4.3],[x,T-.12,0]];m.tri(STONE,...(d>0?q:[q[1],q[0],q[2]]))}
    m.at(10,0,0,-pi/2,()=>{
      for(const s of [-1,1]){quad(m,PALE,[s*4.7,E-.2,.35],[0,T-.2,.35],[0,T+.16,.35],[s*4.7,E+.16,.35],[0,0,1]);quad(m,PALE,[s*4.7,E-.2,.35],[0,T-.2,.35],[0,T-.2,0],[s*4.7,E-.2,0],[0,-1,0])
        if(m.near)for(let k=0;k<4;k++)m.arch(PALE,s*(.75+k*.98),E+1.6-k*.5,.05,.44,.42,.1,.14,7)}
      m.rod(0xb39a55,[0,E+.3,0],[0,E+.3,.1],.72,m.near?18:8,.72,true);if(m.near){m.arch(PALE,0,E+.3,.1,.8,.8,.1,.14,18,0,0,2*pi);for(let k=0;k<8;k++)m.rod(DARK,[0,E+.3,.12],[.6*Math.cos(k*pi/4),E+.3+.6*Math.sin(k*pi/4),.12],.05,4)}
      cross(m,0,T+.05,.1,1,GOLD)
      // The five-sided apse with a small chapel at either shoulder.
      const R=3.5;m.lathe(STONE,0,g,-.3,[[R,-.8],[R,6]],8,pi/8,false);m.lathe(PALE,0,g,-.3,[[R+.02,5.5],[R+.35,5.75],[R+.35,6],[R,6.02]],8,pi/8,false);m.lathe(ROOF,0,g,-.3,[[R+.3,6],[0,7.7]],8,pi/8,false)
      for(const a of [-1,0,1])m.at(0,0,-.3,a*pi/4,()=>{const z=R*Math.cos(pi/8);lancet(m,0,g+1.5,z,.86,2.1,{trim:PALE,glass:a?0x2b3247:0x394a86,t:.16});frieze(m,2.3,g+5.1,z+.02,.58);if(!a&&m.near){m.box(0xc9a24a,-.18,g+2.4,z+.07,.2,1.2,.02);m.box(0xb8433a,.18,g+2.4,z+.07,.2,1.1,.02)}})
      for(const s of [-1,1]){m.box(STONE,s*3.95,g+1.6,.9,1.9,4.2,2,'d');m.box(PALE,s*3.95,g+3.75,.95,2.2,.2,2.3);m.lathe(ROOF,s*3.95,g+3.85,.9,[[1.5,0],[0,.75]],4,pi/4,false);m.archFill(0xbdb6a7,s*3.95,g+2.3,1.93,.55,.55,9,2);if(m.near)m.arch(PALE,s*3.95,g+2.3,1.94,.72,.72,.16,.16,10,2.1)}
    })
    // West front: a deep arched and gabled porch on two columns.
    m.at(-10.3,0,0,pi/2,()=>{
      cornice(m,9.9,g+5.6,0);cornice(m,8.6,g+8.3,-.3);courses(m,9.8,g+.4,g+5.4,.02)
      m.at(0,0,1,0,()=>{
        for(const s of [-1,1]){
          m.box(STONE,s*2.2,g+4,-.5,.75,3.2,1.1);m.rod(0xc9c2b2,[s*2.05,g+.2,-.05],[s*2.05,g+2.1,-.05],.2,10);m.box(PALE,s*2.05,g+2.3,-.05,.62,.42,.6);m.box(PALE,s*2.05,g+.12,-.05,.6,.3,.6);m.box(STONE,s*2.9,g+2.5,-.6,.75,5.4,.9,'d')
          quad(m,PALE,[s*3.2,g+4.6,.25],[0,g+6.5,.25],[0,g+7,.25],[s*3.2,g+5.1,.25],[0,0,1]);quad(m,ROOF,[s*3.25,g+5.1,.3],[0,g+7.02,.3],[0,g+7.02,-1],[s*3.25,g+5.1,-1],[0,1,0]);quad(m,STONE,[s*3.1,g+4,.06],[0,g+4,.06],[0,g+6.7,.06],[s*3.1,g+4.9,.06],[0,0,1])
        }
        m.archFill(0x6d675c,0,g+2.9,.1,1.62,1.62,14,2.8);m.arch(0xbfb7a4,0,g+2.9,.12,1.86,1.86,.28,.3,16);if(m.near)m.arch(PALE,0,g+2.9,.2,2,2,.1,.3,16)
        m.archFill(0x2c4a82,0,g+2.95,.13,1.05,1.05,12,.1);if(m.near)for(const s of [-1,1]){m.box(s>0?0xc8b98a:0xa8503e,s*.4,g+3.2,.16,.34,.75,.02);m.ball(0xe0b766,s*.4,g+3.7,.16,.14,.14,.02,8,5)}
        m.box(PALE,0,g+2.7,.14,2.5,.2,.1);m.box(0x33261f,0,g+1.35,.13,1.7,2.6,.08);if(m.near)m.box(0x5e4a3c,0,g+1.35,.19,.05,2.5,.03)
        cross(m,0,g+6.95,.2,.9,0x6b665a);m.box(0xb3ac9e,0,g-.02,.9,5.2,.3,2.2,'d')
      })
      for(const s of [-1,1]){m.archFill(0xc3bdae,s*3.95,g+3.9,.03,.72,.72,10,3.2);if(m.near)m.arch(PALE,s*3.95,g+3.9,.04,.88,.88,.16,.2,10,3.3);lancet(m,s*3.95,g+1.3,.05,.36,2,{trim:PALE,t:.08});for(const d of [-.34,.34])lancet(m,s*3.1+d,g+6.7,-.28,.32,.95,{trim:PALE,t:.1})}
    })
    // The tower, then the eight-sided lantern and its copper cap.
    m.at(-7.8,0,0,0,()=>{
      m.box(STONE,0,g+9.6,0,4.7,4.2,4.7,'d');m.box(PALE,0,g+11.7,0,5,.25,5);m.box(STONE,0,g+14,0,4.3,4.6,4.3,'d')
      for(const a of turns(4))m.at(0,0,0,a,()=>{
        m.archFill(0xcac4b5,0,g+14.5,2.17,1.25,1.25,12,2.4);if(m.near)m.arch(PALE,0,g+14.5,2.18,1.4,1.4,.16,.18,12,2.5)
        for(const s of [-.5,.5])lancet(m,s,g+12.3,2.19,.6,2.1,{trim:PALE,glass:0x8f9487,t:.13});if(m.near){m.rod(0xb39a55,[0,g+15.05,2.2],[0,g+15.05,2.26],.28,10,.28,true);frieze(m,2.4,g+10.6,2.37,.6)}
        m.box(PALE,0,g+16.3,2.2,4.9,.2,.5,'b')
        quad(m,PALE,[-2.45,g+16.4,2.45],[2.45,g+16.4,2.45],[1.1,g+17,1.95],[-1.1,g+17,1.95],[0,1,1])
      })
      m.lathe(PALE,0,g,0,[[2.35,16.4],[2.1,17],[1.95,17.1]],8,pi/8,false);m.lathe(STONE,0,g,0,[[1.95,17],[1.95,19.1]],8,pi/8,false)
      for(const a of turns(8))m.at(0,0,0,a,()=>{for(const s of [-.26,.26])lancet(m,s,g+17.35,1.8,.28,1,{trim:PALE,t:.07});frieze(m,1.4,g+18.75,1.84,.35)})
      m.lathe(PALE,0,g,0,[[2,19],[2.3,19.2],[2.3,19.45],[1.9,19.5]],8,pi/8,false);m.lathe(CAP,0,g,0,[[2.15,19.45],[1.7,20.1],[.8,20.55],[0,20.7]],n,pi/8)
      cross(m,0,g+20.6,0,1.9,GOLD)
    })
  })
  // The three-arched churchyard gate by the park, wrought iron in each arch.
  pose(m,site,1114.6,3611.6,facing(.6,-.8),()=>{
    const g=Math.max(level(m,site,-3.4,0),level(m,site,3.4,0)),W=0xbdb7a9,A=[[-2.55,.82,2.3],[0,1.25,3],[2.55,.82,2.3]]
    for(const x of [-3.62,-1.53,1.53,3.62])m.box(W,x,g+1.1,0,.5,2.9,.62,'d')
    for(const r of [0,pi])m.at(0,0,0,r,()=>{
      for(const [x,R,y] of A){const n=m.near?14:6,top=x?y+R+.55:y+R+1.25,w=x?1.3:1.52
        for(let i=0;i<n;i++){const a=pi-pi*i/n,b=pi-pi*(i+1)/n,p=q=>[x+R*Math.cos(q),g+y-.5+R*Math.sin(q),.31];const P=p(a),Q=p(b);quad(m,W,P,Q,[Q[0],g+top,.31],[P[0],g+top,.31],[0,0,1]);quad(m,0xa59f92,P,Q,[Q[0],Q[1],0],[P[0],P[1],0],[x-(P[0]+Q[0])/2,-.5,0])}
        for(const s of [-1,1])m.box(W,x+s*(R+w)/2,g+(top+2.4)/2,.155,w-R,top-2.4,.31,'b')
      }
      m.arch(PALE,0,g+4.15,.33,.52,.52,.1,.1,16,0,0,2*pi)
    })
    m.box(PALE,0,g+5.3,0,3.4,.2,.95);for(const s of [-1,1]){m.box(PALE,s*2.75,g+3.78,0,2.5,.18,.95);quad(m,PALE,[s*1.75,g+5.4,.45],[0,g+5.85,.45],[0,g+5.85,-.45],[s*1.75,g+5.4,-.45],[0,1,0]);for(const z of [-1,1])m.tri(PALE,...(s*z>0?[[0,g+5.4,z*.45],[s*1.75,g+5.4,z*.45],[0,g+5.85,z*.45]]:[[s*1.75,g+5.4,z*.45],[0,g+5.4,z*.45],[0,g+5.85,z*.45]]))}
    cross(m,0,g+5.8,0,1.1,0x6e695e)
    if(m.near)for(const [x,R,y] of A)for(const s of [-1,1])m.at(x+s*R,0,0,s*1.15,()=>{for(let k=0;k<5;k++)m.rod(0x25282a,[-s*(.1+k*R*.21),g+.1,0],[-s*(.1+k*R*.21),g+y-.6+R*.25*k*.8,0],.025,4);m.box(0x25282a,-s*R*.48,g+.35,0,R*.92,.05,.05);m.box(0x25282a,-s*R*.48,g+1.5,0,R*.92,.05,.05)})
  })
}
