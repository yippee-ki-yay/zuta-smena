// Restoran Golf in Košutnjak, 1936: a plain white house with a cellar of rough
// stone under a steep tiled roof, and five wide arches on the garden side.
// The outline is surveyed; the elevations follow a written description.
import {pi,range,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {level,pose,facing,hip,shop,guard,quad} from './brdo-kit.mjs'
export const site=[-2548,4372]
const WHITE=0xeee7d8,STONE=0x9f9484,TILE=0x9c4a32,WOOD=0x5c3a24,GREEN=0x2f4d3a
export default function golf(m){
  const E=facing(.905,-.426)
  pose(m,site,-2550,4375.1,E,()=>{
    const g=Math.max(level(m,site,-18,8),level(m,site,18,8)),w=40.4,d=19.2,z=d/2
    m.box(STONE,0,g+.1,0,w+.3,2.4,d+.3,'d');m.box(WHITE,0,g+3.6,0,w,5.2,d,'dt');hip(m,TILE,w,d,g+6.2,6,1.1)
    // Five arches with doors to the terrace.
    for(let i=0;i<5;i++){const x=(i-2)*6.1
      m.reflect(()=>m.archFill(0x3c4a50,x,g+3.1,z+.04,2.2,1.7,m.near?18:8,2.1))
      m.arch(STONE,x,g+3.1,z+.2,2.2,1.7,.42,.24,m.near?18:8,2.1)
      if(m.near){for(const u of [-1.1,0,1.1])m.box(WHITE,x+u,g+2.4+(u?0:.15),z+.1,.1,3.2+(u?.3:.9),.1,'b');m.box(WHITE,x,g+3.1,z+.1,4.3,.12,.1,'b')}
      m.lit(()=>m.wall(0xf2dca6,x,g+3.2,z+.06,3.6,.28))}
    // Terrace, its low wall and steps to the garden.
    m.box(0xb5a996,0,g+.1,z+3.6,w-4,2,7.4,'d');for(const s of [-1,1])m.box(STONE,s*(w/4+1.2),g+1.45,z+7.1,w/2-5,.75,.45)
    for(let k=0;k<5;k++)m.box(STONE,0,g+.95-k*.22,z+7.5+k*.38,5.4,.3,.5)
    // Dormers in the garden slope and two chimneys.
    for(const x of [-10,0,10]){m.at(x,g+7.2,z-1.6,0,()=>{m.box(WHITE,0,.7,-1,2.2,1.6,2.6,'d');m.reflect(()=>m.wall(0x3c4a50,0,.75,.32,1.4,.95));m.finish('tiles',()=>{for(const s of [-1,1])quad(m,TILE,[0,2.3,.6],[0,2.3,-3],[s*1.5,1.4,-3],[s*1.5,1.4,.6],[s,2,0])});m.tri(WHITE,[-1.4,1.45,.34],[1.4,1.45,.34],[0,2.25,.34])})}
    for(const x of [-7,8]){m.box(STONE,x,g+12,-1.6,1.4,3.6,1.1);m.box(TILE,x,g+13.9,-1.6,1.7,.2,1.4)}
    // The road side: small windows with green shutters and a timber porch.
    m.at(0,0,0,pi,()=>{
      for(let i=0;i<9;i++){const x=(i-4)*4.3;if(i===4)continue;m.reflect(()=>m.wall(0x3c4a50,x,g+3.7,z+.04,1.25,1.7));m.box(STONE,x,g+2.78,z+.12,1.6,.16,.26);if(m.near)for(const s of [-1,1])m.box(GREEN,x+s*.98,g+3.7,z+.08,.62,1.76,.08,'b')}
      const y=level(m,site,0,z+2.4);m.box(WOOD,0,g+1.9,z+.08,2.2,3,.14,'b');for(const s of [-1,1])m.box(WOOD,s*2.1,(y+g+4.1)/2,z+2.8,.26,g+4.1-y,.26);m.box(STONE,0,g-.1,z+1.6,5,.9,3.2)
      m.finish('tiles',()=>{for(const s of [-1,1])quad(m,TILE,[0,g+5.7,z-.5],[0,g+5.7,z+3.5],[s*2.9,g+4,z+3.5],[s*2.9,g+4,z-.5],[s,2,0])});m.tri(WOOD,[-2.4,g+4.1,z+3.2],[2.4,g+4.1,z+3.2],[0,g+5.5,z+3.2])
      if(m.near)sign(m,0xe9d9a8,'GOLF',.05,g+4.35,z+3.28,.62,.17)
    })
    for(const s of [-1,1])m.at(0,0,0,s*pi/2,()=>{for(const x of [-5,0,5]){m.reflect(()=>m.wall(0x3c4a50,x,g+3.7,w/2+.04,1.25,1.7));if(m.near)for(const k of [-1,1])m.box(GREEN,x+k*.98,g+3.7,w/2+.08,.62,1.76,.08,'b')}})
  })
  // Kitchen wing and the covered summer hall.
  pose(m,site,-2531.8,4381,E,g=>{m.box(WHITE,0,g+1.9,0,8,5,9,'dt');hip(m,TILE,8,9,g+4.4,2.4,.7)})
  pose(m,site,-2516.9,4371.7,facing(-.426,-.905),g=>{
    const w=25,d=8.4;hip(m,TILE,w,d,g+3.5,2.2,.6);m.box(0xb5a996,0,g+.1,0,w,.7,d,'d');m.box(WHITE,0,g+1.8,-d/2+.15,w,3.4,.3,'d')
    for(let i=0;i<=6;i++)m.box(WOOD,-w/2+.2+i*(w-.4)/6,g+1.9,d/2-.2,.24,3.2,.24);if(m.near)for(let i=0;i<6;i++){m.box(WOOD,-w/2+2.2+i*4.1,g+1.15,.4,1.9,.08,1.1);for(const s of [-1,1])m.box(0x7a5233,-w/2+2.2+i*4.1,g+.85,.4+s*.95,1.9,.08,.34)}
  })
  pose(m,site,-2535.2,4348.6,facing(-.426,-.905),g=>{m.box(WHITE,0,g+1.2,0,16.2,3.6,6.4,'dt');hip(m,TILE,16.2,6.4,g+3,1.9,.6);for(let i=-2;i<=2;i++)m.reflect(()=>m.wall(0x3c4a50,i*3,g+1.6,3.24,1.4,1.2))})
  // The garden: fountain, tables under parasols and a sign by the drive.
  pose(m,site,-2529,4361.5,0,g=>{const n=m.near?28:12;m.lathe(STONE,0,g,0,[[3,-.4],[3,.55],[2.6,.55],[2.6,.25]],n);m.reflect(()=>m.lathe(0x5f8791,0,g,0,[[2.6,.34],[0,.34]],n));m.lathe(STONE,0,g,0,[[.35,.3],[.25,1.3],[.9,1.6],[.95,1.75],[0,1.6]],n)})
  if(m.near)for(const [x,z] of [[-2535.4,4359.5],[-2523,4356.6],[-2518.5,4362],[-2535.6,4366.6],[-2526,4368.4]])pose(m,site,x,z,x,g=>{m.drum(WHITE,0,g+.72,0,.6,.06,12);m.rod(0x6b4a30,[0,g,0],[0,g+2.5,0],.04,5);m.lathe(0xe8dfc6,0,g,0,[[1.7,2.2],[0,2.85]],8);m.lathe(0xc9bfa5,0,g,0,[[0,2.8],[1.7,2.17]],8);range(4,0,2*pi,a=>m.at(0,0,0,a,()=>{m.box(0x5c3a24,0,g+.45,1.05,.42,.06,.42);m.box(0x5c3a24,0,g+.75,1.25,.42,.6,.05)}))})
  pose(m,site,-2582.5,4352,facing(-.95,-.3),g=>{for(const s of [-1,1])m.box(WOOD,s*1.5,g+1.2,0,.18,2.8,.18);m.box(GREEN,0,g+2,0,3.4,1.2,.14);if(m.near)for(const r of [0,pi])m.at(0,0,0,r,()=>{sign(m,0xf2ead2,'RESTORAN',0,g+2.2,.09,.26,.16);sign(m,0xf2ead2,'GOLF',0,g+1.6,.09,.48,.18)})})
}
