// Požeška rises towards Kijevska. Store sills follow each lease separately,
// while the apartment slabs above them stay on a common horizontal datum.
import cuts from '../../src/landmarks/pozeska.json' with {type:'json'}
import {range} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {edge,level,paving} from './istok-kit.mjs'
import {entrance,lightbox,ribbon} from './banovo-kit.mjs'
import {condenser,ribbon as windows} from './ustanicka-kit.mjs'

export const plot=tilePlots([[-6,5],[-7,5],[-7,6],[-7,7],[-8,6],[-8,7],[-8,8],[-7,8]])
export function corners(origin,key){
  return cuts[key].map(([x,z])=>[x-origin[0],z-origin[1]])
}
export const stone=0xb9ad99,ivory=0xece5d6,steel=0x3c4040,red=0xb42c35,green=0x247354
export function sill(m,origin,x,w,z=.3){
  return Math.max(...[-.51,0,.51].map(t=>level(m,origin,x+t*w,z)))+.087
}
export function shops(m,origin,w,leases,depth=1.36){
  const bay=w/leases.length
  range(leases.length,(bay-w)/2,(w-bay)/2,(x,i)=>{
    const [name,col,ink,awning]=leases[i],y=sill(m,origin,x,bay)
    const b=bay-.21
    m.box(0x635d55,x,y+1.39,.05,b+.15,3.58,.17,'b')
    ribbon(m,0x43505a,x,y+1.46,.148,b,2.73,Math.ceil(b/1.49),steel,.78)
    if(m.near){
      const side=i%2?-1:1,door=Math.min(2.34,b*.46)
      entrance(m,x+side*b*.19,y,.253,door,2.58)
      // Leave a transom and a clear strip of glass around each display.
      const span=.69*b-door/2-.34,u=x-side*(.155*b+door*.25)
      if(span>1.24){
        if(/MAXI|BENU|APOTEKA|DR MAX|KIOSK|LILLY|DELFI|PEKARA|PRIMA|GRILL|PONCHO/.test(name)){
          m.finish('shelves',()=>m.wall(0xe9d2b7,u,y+1.28,.185,span,1.75))
          m.wall(steel,u,y+1.27,.219,.077,1.78)
        }else{
          const poster=Math.min(1.16,span*.6)
          m.wall(0xdcd4b9,u,y+1.61,.186,poster,1.47)
          m.wall(col,u,y+1.79,.191,poster*.91,.96)
          m.wall(steel,u,y+1.11,.21,poster*.78,.053)
          m.wall(steel,u,y+.98,.21,poster*.57,.041)
        }
        m.box(steel,u,y+.4,.18,span+.1,.16,.28,'b')
      }
      m.wall(0xa9a299,x,y+.28,.209,b,.22)
      m.lit(()=>m.wall(0xffe5ba,x,y+2.64,.214,b-.15,.048))
    }
    lightbox(m,x,y+3.23,.285,b+.09,.85,col,name,ink,.58)
    if(awning){
      m.finish('canvas',()=>m.face(awning,[x-b/2,y+2.58,depth],[x+b/2,y+2.58,depth],
        [x+b/2,y+2.99,.17],[x-b/2,y+2.99,.17]))
      m.box(awning,x,y+2.53,depth,b,.186,.086)
      if(m.near)for(const s of [-1,1])
        m.rod(steel,[x+s*b*.46,y+2.26,.21],[x+s*b*.46,y+2.58,depth],.023,4)
    }
    if(m.near)paving(m,origin,x,.66,b,1.29,0xa9a69e)
  })
}

// Precast panels, replacement casements, enclosed and open balconies.
export function flats(m,w,base,n,{balcony=false,band=false,paint=stone,step=2.93}={}){
  const bays=Math.max(1,Math.round(w/3.45)),pitch=(w-.36)/bays
  for(let j=0;j<n;j++){
    const f=base+j*step,y=f+1.62
    if(band){
      windows(m,0,y,w-.39,1.48,Math.round(w/1.34))
      m.box(paint,0,f+.33,.29,w+.09,1.04,.69,'b')
      continue
    }
    if(m.near)m.wall(0x82796c,0,f,.021,w,.046)
    range(bays,-(bays-1)*pitch/2,(bays-1)*pitch/2,(x,k)=>{
      const loggia=balcony&&bays>2&&(k===1||k===bays-2)
      const width=loggia?pitch-.13:pitch*.68
      if(loggia){
        m.box(0x645f57,x,f+1.47,.22,width,2.89,.51,'b')
        m.box(paint,x,f+.42,.7,width+.05,.88,.68,'b')
        if(m.near){
          m.at(x,0,.49,0,()=>windows(m,0,y,width-.21,1.89,3))
          if(m.random()<.46)m.at(x,0,.99,0,()=>windows(m,0,y+.24,width-.1,1.81,4))
          else m.box(steel,x,f+1.09,1,width,.073,.064)
        }
      }else if(m.near){
        windows(m,x,y,width,1.54,width>1.9?3:2)
        m.box(ivory,x,y-.808,.086,width+.17,.091,.256,'b')
        if(m.random()<.17)condenser(m,x+.32,y-1.2)
      }else m.wall(0x555956,x,y,.038,width,1.56)
    })
  }
}
export function block(m,origin,id,n,col,front,leases=[],balconies=[front]){
  const {plan,high,low}=plot(origin,id),base=high+3.82,top=base+n*2.93
  const passage=id===404314490
  if(passage){
    const [a,b,c,d]=corners(origin,'passage'),[p,q,r,s,t,u]=plan
    m.plan(col,[p,q,a,b],low-.87,base)
    m.plan(col,[c,d,r,s,t,u],low-.87,base)
    const corner=([x,z])=>[x,base,z]
    m.face(0x656158,corner(a),corner(d),corner(c),corner(b))
    for(const side of [[a,b],[c,d]])edge(m,side,0,w=>{
      m.box(steel,0,base-.073,0,w,.19,.19)
      if(m.near)m.lit(()=>m.box(ivory,0,base-.18,0,w*.66,.044,.16))
    })
  }
  m.plan(col,plan,passage?base:low-.87,top,0x82796e)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(w<3)return
    const street=i===front
    if(street&&leases.length)shops(m,origin,w,leases)
    if(!street&&!passage&&m.near&&w>7)entrance(m,0,sill(m,origin,0,2.6),.11)
    if(!street&&!balconies.includes(i)&&w<16){
      if(m.near)flats(m,w*.42,base,n)
    }else flats(m,w,base,n,{balcony:balconies.includes(i),paint:col})
    m.box(0x817b6f,0,top,.12,w+.16,.27,.44)
  }))
}
export function row(m,origin,id,front,leases,height=7.38,col=stone){
  const {plan,high,low}=plot(origin,id),top=high+height
  m.plan(col,plan,low-.76,top,0x71675e)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(w<2)return
    if(front===i)shops(m,origin,w,leases)
    if(height>6&&w>3)windows(m,0,top-1.92,w-.84,1.92,Math.ceil(w/1.39))
    m.box(steel,0,top,.094,w+.12,.22,.43)
  }))
}
