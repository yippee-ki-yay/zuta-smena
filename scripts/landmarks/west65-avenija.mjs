// West 65 Avenija: eleven apartment houses round a paved garden. One light kit
// draws them all: stone shops, a graphite first floor, then loggias between
// brick-red and ochre fields, and a white penthouse set back on the roof.
import {ShapeUtils,Vector2} from 'three'
import {frame,plan,grade,side,col} from './west65-kit.mjs'
import {ink} from './inscriptions.mjs'
import {lerp} from './kit.mjs'

const white=0xeceae3,red=0x9f4c30,ochre=0xc47e33,graphite=0x5c6065,stone=0xa09484,pane=0x40505a,slate=0x66757d
// OpenStreetMap outlines with their storeys.
const houses=[
  [484395172,8,[[-4775.84,-284.77],[-4759.42,-273.9],[-4741.3,-301.77],[-4757.45,-313.33]]],
  [517434942,8,[[-4755.82,-315.99],[-4739.6,-303.85],[-4720.11,-326.7],[-4737.35,-339.09]]],
  [517434943,8,[[-4735.69,-341.56],[-4718.21,-329.08],[-4703.77,-361.89],[-4719.08,-371.56]]],
  [517434944,8,[[-4712.02,-382.67],[-4683.19,-364.37],[-4672.72,-380.76],[-4701.55,-399.06]]],
  [517434945,8,[[-4749.73,-266.29],[-4721.49,-248.11],[-4710.06,-262.04],[-4740.11,-281.23]]],
  [517434946,8,[[-4680.92,-362.96],[-4655.41,-346.39],[-4644.73,-362.74],[-4670.25,-379.3]]],
  [517434947,6,[[-4701.47,-330.33],[-4678.27,-310.82],[-4666.96,-328.94],[-4694.71,-346.56]]],
  [517434948,6,[[-4723.44,-299.75],[-4698.87,-277.77],[-4685.96,-294.27],[-4710.32,-314.43]]],
  [532088515,8,[[-4719.06,-246.59],[-4689.78,-227.78],[-4682.03,-243.47],[-4707.43,-260.16]]],
  [532708572,6,[[-4696.4,-276.15],[-4671.3,-260.1],[-4659.48,-274.85],[-4683.74,-292.32]]],
  [667301476,8,[[-4653,-344.77],[-4627.94,-323.87],[-4615.05,-343.88],[-4642.39,-361.21]]]
].map(([id,n,r])=>{
  // Counterclockwise seen from above, so each wall runs left to right outside.
  const ring=r.map(plan),area=ring.reduce((s,[u,v],i)=>{const [a,b]=ring[(i+1)%4];return s+u*b-a*v},0)
  return {id,n,ring:area>0?ring:ring.reverse()}
})
const shops=[[-4706.1,-359.6,'AROMA'],[-4656.9,-366.9,'EURO SUMAR'],[-4663.9,-354.5,'HUB'],[-4677.9,-330.2,'RITUAL'],[-4696.5,-332.7,'WINE CORNER'],[-4737.8,-309.6,'LABORATORIJA'],[-4740,-277.3,'KAFETERIJA'],[-4631.6,-328.9,'ETNO VRANEŠA'],[-4693.8,-326.3,'EAT HEALTHY'],[-4716.7,-295,'ATLAS'],[-4710,-288.4,'MERMETA'],[-4702.9,-281.9,'HEDIONIA'],[-4691.7,-274.7,'MASS LIGHT'],[-4686.1,-269.9,'LUNIS'],[-4738.7,-260.7,'MEGA CONCEPT'],[-4725.8,-251,'KIWI SUN'],[-4711.8,-242.2,'LADY'],[-4704.8,-237.9,'MOJA SALATA BAR'],[-4694.5,-231.1,'VINOLUX'],[-4685.8,-242.8,'PINOT'],[-4698,-251.9,'POKE OLAKINO'],[-4731.1,-316.6,'OLIVA'],[-4715.4,-337.8,'ID HAIR'],[-4728.7,-347.4,'DAKOM'],[-4745.9,-324.5,'TINA CASA'],[-4676.4,-263.6,'CAMPANIA'],[-4665.1,-277.1,'HUGO'],[-4698.7,-302.4,'CHOCO'],[-4693.6,-341.6,'SLOJ'],[-4658,-355.8,'FUN2PLAY']].map(([x,z,n])=>[plan([x,z]),n])
const inside=(r,[u,v])=>{let h=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>v)!==(r[j][1]>v)&&u<(r[j][0]-r[i][0])*(v-r[i][1])/(r[j][1]-r[i][1])+r[i][0])h=!h;return h}
const near=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return [Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy),t]}
const G0=4.3,H=3.02

function shopfront(m,w,g,names,seed){
  const n=Math.max(2,Math.round(w/4.3)),d=w/n
  if(!m.near){m.reflect(()=>m.wall(pane,0,g+1.75,.12,w*.9,2.7));return}
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*d
    m.reflect(()=>m.wall(m.shade(0x45535a,.2),x,g+1.75,.06,d-1.05,2.9))
    m.wall(0x8d8880,x,g+2.45,.09,d-1.05,.07)
    for(const q of [-.25,0,.25])m.wall(0x8d8880,x+q*(d-1.05),g+1.75,.09,.06,2.9)
    if((i+seed)%3===0)m.wall(0x7c5a3c,x+(d-1.05)*.125,g+1.2,.1,.95,2.2)
    // Shades over a few of the cafe fronts.
    if((i*5+seed)%4===1)m.face([0xe9e5da,0x7d4a36,0x3d4a44][(i+seed)%3],[x-d/2+.6,g+2.75,1.35],[x+d/2-.6,g+2.75,1.35],[x+d/2-.6,g+3.3,.1],[x-d/2+.6,g+3.3,.1])
    m.lit(()=>m.wall(0xe8c48c,x-d/2+(i?0:.2),g+3.35,.09,.16,.16))
  }
  m.wall(0x5b524a,0,g+3.72,.07,w,.07);m.wall(0x5b524a,0,g+.3,.07,w,.07)
  for(const [t,name] of names){
    const i=Math.max(0,Math.min(n-1,Math.floor(t*n))),x=(i+.5-n/2)*d
    m.wall(0x1d1f21,x,g+3.55,.12,d-.7,.74)
    ink(m,name,x,g+3.55,.15,d-1.2,.46,0xf6f1e4,{lit:true})
  }
}
function facade(m,w,n,seed,names,g){
  const floors=n-3,b0=G0+H,top=b0+floors*H,rnd=()=>m.random()
  shopfront(m,w,g,names,seed)
  // Graphite first floor.
  m.wall(graphite,0,G0+H/2,.03,w,H)
  const k=Math.round(w/(m.near?2.6:9))
  m.reflect(()=>{for(let i=0;i<k;i++)m.wall(m.shade(pane,.15),(i+.5-k/2)*w/k,G0+1.6,.09,w/k*(m.near?.56:.75),1.7)})
  // Bays: loggias (L) at the corners, coloured fields (F) between them.
  const field=w>24?6.4:Math.min(8.2,w-9.4),bays=w>24
    ?[['L',4.4],['F',field],['L',w-8.8-2*field],['F',field],['L',4.4]]:[['L',(w-field)/2],['F',field],['L',(w-field)/2]]
  let x0=-w/2
  bays.forEach(([kind,bw],b)=>{
    const x=x0+bw/2;x0+=bw
    if(kind==='F'){
      const paint=(seed+b)%4===0?white:(seed+(b>>1))%2?ochre:red
      m.wall(paint,x,(b0+top)/2,.06,bw,top-b0)
      const cols=bw>7?3:2
      for(let j=0;j<floors;j++){
        const y=b0+j*H
        if(!m.near){m.reflect(()=>m.wall(pane,x,y+1.6,.14,bw*.5,1.9));continue}
        for(let c=0;c<cols;c++){
          const u=x+(c+.5-cols/2)*bw/cols
          m.reflect(()=>m.wall(m.shade(rnd()<.2?0x9aa3a2:pane,.2),u-.3,y+1.55,.1,1.05,2.2))
          m.wall(slate,u+.52,y+1.55,.1,.5,2.2)
        }
      }
      return
    }
    m.wall(0x34383b,x,(b0+top)/2,.04,bw,top-b0)
    for(let j=0;j<floors;j++){
      const y=b0+j*H,left=(j+b+seed)%2?1:-1,panel=bw*.36
      if(!m.near){
        m.wall(red,x+left*(bw-panel)/2,y+1.6,.12,panel,2.4)
        m.wall(white,x,y+.16,.75,bw,.46)
        continue
      }
      m.wall(paneled(j,seed),x+left*(bw-panel)/2,y+1.58,.1,panel,2.64)
      const gw=(bw-panel-.3)/2
      m.reflect(()=>{for(const q of [-.5,.5])m.wall(m.shade(rnd()<.28?0xa9b0ab:pane,.18),x-left*panel/2+q*gw,y+1.5,.12,gw-.1,2.3)})
      m.box(white,x,y+.02,.5,bw+.06,.26,1.05,'b')
      m.reflect(()=>m.wall(0x3b474d,x,y+.68,.99,bw-.1,.9))
      m.wall(0x23272a,x,y+1.16,1,bw,.06)
      const a=rnd()
      if(a<.17){
        // White sun blinds drop from the slab above.
        const q=bw*.45,s=x+left*bw*.22
        m.face(0xe3e1da,[s-q/2,y+1.75,1.2],[s+q/2,y+1.75,1.2],[s+q/2,y+H-.12,.98],[s-q/2,y+H-.12,.98])
      }else if(a<.4)m.box([0x5d7a3c,0x6d8b48,0x4b6a35][j%3],x-left*bw*.25,y+1.18,.8,bw*.3,.3,.24,'d')
    }
  })
  // White frame, parapet and party edges.
  m.box(white,0,top+.35,.4,w+.1,.95,.86,'b')
  for(const s of [-1,1])m.box(white,s*(w/2-.14),(b0+top)/2,.35,.28,top-b0,.7,'btd')
}
const paneled=(j,seed)=>(seed+j)%5===0?0x86402b:red

function house(m,{n,ring},index){
  const top=G0+H*(n-2),[cu,cv]=[0,1].map(k=>ring.reduce((s,p)=>s+p[k],0)/4)
  const shrink=f=>ring.map(([u,v])=>[lerp(cu,u,f),lerp(cv,v,f)]),flat=r=>r.map(([u,v])=>[u,-v])
  const low=Math.min(...ring.map(([u,v])=>grade(m,u,v)))-.4
  m.plan(stone,flat(ring),low,G0,stone)
  m.plan(white,flat(ring),G0,top+.1,0xb9b5ab)
  const pent=shrink(.8),hi=top+H*.98
  m.plan(white,flat(pent),top,hi,0xc6c2b8)
  m.plan(graphite,flat(shrink(.85)),hi,hi+.24,0xbdb9af)
  const edge=(r,i)=>[r[i],r[(i+1)%4]]
  for(let i=0;i<4;i++){
    let [a,b]=edge(ring,i)
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    const out=[(mid[0]-cu),(mid[1]-cv)],l=Math.hypot(...out),probe=[mid[0]+out[0]/l*4.5,mid[1]+out[1]/l*4.5]
    // Blind walls where the neighbour stands a few metres away.
    const blind=houses.some(h=>h.ring!==ring&&inside(h.ring,probe))
    side(m,a,b,()=>{
      if(blind){
        if(m.near)for(let j=0;j<n-3;j++)m.reflect(()=>m.wall(pane,w*.2,G0+H*(j+1)+1.6,.05,1.1,1.5))
        return
      }
      // A name belongs to the closest wall of all.
      const own=p=>houses.every(h=>h.ring.every((_,q)=>near(p,...edge(h.ring,q))[0]>=near(p,a,b)[0]-.001))
      const names=shops.filter(([p])=>own(p)).map(([p,name])=>[near(p,a,b)[1],name])
      facade(m,w,n,index*3+i,names,grade(m,...mid)-.03)
    })
    ;[a,b]=edge(pent,i)
    side(m,a,b,()=>m.reflect(()=>{const w=Math.hypot(b[0]-a[0],b[1]-a[1]),c=m.near?Math.round(w/3):2;for(let q=0;q<c;q++)if(!m.near||m.random()<.8)m.wall(m.shade(pane,.12),(q+.5-c/2)*w/c,top+1.6,.05,w/c*.62,2.1)}))
  }
  // Lift heads, flues and coolers.
  m.box(white,cu,hi+1.3,-cv,4.6,2.4,3.4,'d')
  if(m.near)for(let i=0;i<7;i++){const u=cu+(m.random()-.5)*13,v=cv+(m.random()-.5)*9;m.box(i%3?0xdedbd2:0x9aa0a2,u,hi+.8,-v,.7+m.random(),1.3+m.random()*.8,.8,'d')}
}

// Garden court from its mapped paving and grass beds.
const court=[[-4759.42,-273.9],[-4755.4,-270.75],[-4749.73,-266.29],[-4740.11,-281.23],[-4710.06,-262.04],[-4707.43,-260.16],[-4682.03,-243.47],[-4678.5,-248.94],[-4671.3,-260.1],[-4696.4,-276.15],[-4698.87,-277.77],[-4723.44,-299.75],[-4710.32,-314.43],[-4685.96,-294.27],[-4683.74,-292.32],[-4659.48,-274.85],[-4656.91,-278.85],[-4634.97,-312.94],[-4627.94,-323.87],[-4653,-344.77],[-4655.41,-346.39],[-4680.92,-362.96],[-4683.19,-364.37],[-4712.02,-382.67],[-4715.86,-376.62],[-4719.08,-371.56],[-4703.77,-361.89],[-4718.21,-329.08],[-4720.11,-326.7],[-4739.6,-303.85],[-4741.3,-301.77]].map(plan)
const island=[[-4701.47,-330.33],[-4694.71,-346.56],[-4666.96,-328.94],[-4678.27,-310.82]].map(plan)
const beds=[[-4667,-292.6,10.4,12.4],[-4658.2,-283.5,3.7,4.6],[-4654.4,-289.3,3.7,4.6],[-4650.7,-308,4.5,3.8],[-4656.2,-311.7,4.5,3.8],[-4671.2,-304.2,5.6,8.1],[-4665,-312.8,5.6,8.1],[-4650.3,-315.7,12,5.6],[-4642.7,-307.4,3.9,11],[-4649,-297.5,3.9,9.2],[-4659.9,-321.5,4.3,6.4],[-4677.7,-297.2,9.4,5],[-4636.7,-321.8,4.5,3.7],[-4644.6,-326.9,11,3.9],[-4656.5,-334.3,11,3.9],[-4670.3,-343.3,11,3.9]].map(([x,z,w,d])=>[...plan([x,z]),w,d])
function garden(m){
  const y=(u,v)=>grade(m,u,v)
  const pts=court.concat(island),all=pts.map(([u,v])=>new Vector2(u,-v)),outer=all.slice(0,court.length),hole=all.slice(court.length)
  const paint=(a,b,c,k)=>{
    const l=[a.distanceTo(b),b.distanceTo(c),c.distanceTo(a)],i=l.indexOf(Math.max(...l))
    if(l[i]>13&&k<9){const [p,q,r]=[[a,b,c],[b,c,a],[c,a,b]][i],h=p.clone().add(q).multiplyScalar(.5);paint(p,h,r,k+1);paint(h,q,r,k+1);return}
    const f=p=>[p.x,y(p.x,-p.y)+.05,p.y],n=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
    n>0?m.tri(0xd6d0c4,f(a),f(c),f(b)):m.tri(0xd6d0c4,f(a),f(b),f(c))
  }
  m.grain=.5646
  m.finish('slabs',()=>{for(const [a,b,c] of ShapeUtils.triangulateShape(outer,[hole]))paint(all[a],all[b],all[c],0)})
  // Dark granite bands across the paving.
  for(let v=-92;v<92;v+=5.5)for(let u=-112;u<-2;u+=6){
    const q=[[u,v],[u+3,v],[u+6,v]];if(!q.every(p=>inside(court,p)&&!inside(island,p)))continue
    const h=p=>y(...p)+.062
    m.face(0x7d7870,[u,h(q[0]),-v+.17],[u+6,h(q[2]),-v+.17],[u+6,h(q[2]),-v-.17],[u,h(q[0]),-v-.17])
  }
  beds.forEach(([u,v,w,d],i)=>{
    const h=y(u,v)
    m.box(0xc9c3b7,u,h+.1,-v,w,.42,d,'d');m.finish('foliage',()=>m.box(0x8fae5c,u,h+.13,-v,w-.4,.46,d-.4,'d'))
    // Low shrubs here; the trees come from west65Trees in the city's planting.
    m.finish('foliage',()=>{for(let j=0;j<3;j++)m.ball(m.shade(0x86a058,.2),u+(m.random()-.5)*(w-1.4),h+.45,-v+(m.random()-.5)*(d-1.4),.5+.3*m.random(),.42,.55,5,3)})
    m.box(0xd8d3c8,u,h+.32,-v+d/2+.3,Math.min(2.4,w*.6),.42,.5,'d')
  })
  // Fountain: a dark wet slab with two fields of low jets.
  const [fu,fv]=plan([-4658.9,-302]),fy=y(fu,fv)+.07
  m.reflect(()=>m.box(0x32373b,fu,fy,-fv,9.5,.06,9.4,'d'))
  m.lit(()=>{for(let i=0;i<6;i++)for(let j=0;j<7;j++){const u=fu-3.6+i*1.1+(i>2?1.7:0),v=fv-3.3+j*1.1;m.rod(0xf0cde0,[u,fy,-v],[u,fy+.6+.3*((i*3+j)%3),-v],.03,3,.012)}})
  for(const [a,b] of [[-20,-16],[-20,2],[-26,-38],[-42,6],[-46,-20],[-62,10],[-58,28],[-74,-28],[-80,0],[-34,20],[-92,-10],[-66,-46]]){
    if(!inside(court,[a,b]))continue
    const h=y(a,b)
    m.rod(0x232527,[a,h,-b],[a,h+3.7,-b],.07,5,.045);m.lathe(0x232527,a,h+3.7,-b,[[.1,0],[.42,.12],[.1,.28]],8)
    m.lit(()=>m.box(0xffe2b4,a,h+3.68,-b,.5,.07,.5,'t'))
  }
}
export default function avenija(m){
  frame(m,[-52,2],()=>{
    houses.forEach((h,i)=>house(m,h,i))
    if(m.near)garden(m)
  })
}
