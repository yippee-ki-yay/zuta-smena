// Kulturni centar Čukarica. The Kirovljeva elevation has two deep
// rows of concrete sunbreaks over a recessed sidewalk arcade.
import {range,pi,cos,sin} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {level,edge,steps,doors} from './istok-kit.mjs'
import {sign} from './lettering.mjs'
import {glazing,white,frame} from './south-kit.mjs'
const plot=tilePlots([[-7,5]]),anchor=[-3366,2951],plaster=0xe4d7b8,rose=0xb67e69

function marquee(m,w){
  const y=Math.max(level(m,anchor,-3),level(m,anchor,3))+.64
  m.box(0xbf9a84,0,5.9,.1,w,13.4,.29)
  glazing(m,w-1,2.82,3.88,.27)
  doors(m,0,y,.36,5.3,4,frame,3.44)
  steps(m,anchor,7.15,y,4.32,2.64)
  for(const s of [-1,1]){
    m.dressed(()=>m.box(0x987c70,s*3.51,2.16,2.34,.56,5,.67),9)
    m.box(plaster,s*7.1,5.66,.39,3.46,13.28,.55)
    if(m.near)range(4,1.32,4.44,t=>m.wall(0x644637,s*7.1,t,.685,3.01,.056))
  }
  m.box(0x222e48,0,y+3.99,1.67,9.73,1.09,3.73)
  m.box(white,0,y+3.4,1.72,8.83,.115,3.52)
  m.lit(()=>{
    sign(m,0x49d5bc,'ТЕАТАР НА БРДУ',0,y+3.71,3.567,.51,.187,0,1.035)
    for(const s of [-1,1]){
      const pt=i=>[4.19*s+sin(i*pi/5)*(i%2?.149:.332),y+4.01+cos(i*pi/5)*(i%2?.149:.332),3.584]
      for(let i=0;i<10;i++)m.tri(0xffd864,[4.19*s,y+4.01,3.584],pt(i+1),pt(i))
    }
    range(4,-2.55,2.55,x=>m.box(0xfff8dc,x,y+3.288,2.83,.195,.12,.195))
  })
  m.box(0xd3af91,0,8.65,.28,10.74,7.11,.32)
  if(m.near){
    range(6,6.03,11.82,t=>m.wall(0xb99885,0,t,.46,10.7,.045))
    sign(m,frame,'КУЛТУРНИ ЦЕНТАР',0,8.41,.479,.484,.157)
    sign(m,frame,'ЧУКАРИЦА',0,7.43,.479,.62,.151)
  }
}
export default function kultura(m){
  const {plan,low}=plot(anchor,38966490)
  m.plan(plaster,plan,low-.95,12.31,0x81796c)
  m.at(-2,0,-4,.614,()=>{
    m.box(0xc78762,0,13.94,0,29,3.47,20)
    m.box(0x967461,0,15.65,0,29.46,.27,20.38)
  })
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(white,0,12.27,.16,w+.31,.28,.41)
    if(i===4)return marquee(m,w)
    if(w<9)return
    const n=Math.round(w/2.36),dx=w/n
    for(const y of [6.72,9.95]){
      glazing(m,w-.24,y,2.4,0,dx)
      m.box(white,0,y+1.498,.45,w+.02,.42,1.09)
    }
    m.box(white,0,5.31,.48,w,.47,1.17)
    range(n+1,-w/2,w/2,x=>m.box(white,x,8.64,.52,.227,6.9,1.22))
    if(i===1||i===7){
      range(9,.54-w/2,w/2-.54,x=>m.box(rose,x,1.46,.86,.36,7.19,.36))
      glazing(m,w-.61,3.39,1.51)
      m.at(w*.23,0,0,0,()=>{
        const y=level(m,anchor,0)+.27
        doors(m,0,y,.18,5.36,4)
        m.box(0x762f27,0,4.31,1.23,7.67,.32,2.56)
      })
    }
  }))
}
