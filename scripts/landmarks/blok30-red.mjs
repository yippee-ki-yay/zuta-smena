// Blok 29. Two staggered runs of opposed flats with full-depth light courts.
// At the exposed gables the red brick stair returns frame a pale lift tower.
import {atSite,record,edges,wall,roof,glass,pane,canopy,hedge,grey,bone,slate,white,shell,sides} from './blok30-kit.mjs'
import {apartments,plinth,lobby,rib,eyebrow,services} from './pupin-residential.mjs'

const ids=[508449117,508449115,508449113,508449112,723883317,508449108,508449106,508449105,508449103,508449110]
const brick=0xad5239,greyCast=0xb6b3aa,panel=0xd0cfc8,ochre=0xd7a03a

function ribbon(m,b,i,w,x,y,h,j){
  const front=i===0
  const ground=y+3.68,step=(h-ground)/7
  wall(m,w,b.low-.987,h-.072,panel)
  plinth(m,0,w,b.low-.927,ground,0x8d5140)
  eyebrow(m,w,ground-.106,.421,1.083,greyCast)
  if(front){
    lobby(m,x,3.377,b.address)
    canopy(m,x,ground-.322,.06,4.591,1.625)
    if(m.near)for(const s of sides)hedge(m,s*w*.409,.461,w*.133,.494)
  }
  const pitch=(w-.638)/3
  for(let a=-1;a<=1;a++){
    const loggia=a===(front?-1:1)
    apartments(m,a*pitch,pitch-.154,ground,step,7,loggia?'loggia':'ribbon')
    if(!m.near)continue
    for(const s of sides)rib(m,a*pitch+s*(pitch*.5-.042),ground,h,.088,loggia?1.013:.348,0xb7b7ae)
  }
  for(let k=1;k<7;k++){
    const a=ground+k*step
    if(!m.near)continue
    m.box(greyCast,0,a,.514,w,.181,1.073,'blrt')
    m.wall(0x807d76,0,a-.059,1.091,w,.054)
  }
  eyebrow(m,w,h-.114,.773,1.028,greyCast)
  for(const s of sides)rib(m,s*(w*.5-.148),ground,h,.275,.456,panel)
  if(j%3===0)m.box(greyCast,0,h+.225,-2.541,5.343,.587,3.15,'d')
}

function gable(m,b,i,w,h,y,full){
  wall(m,w,b.low-.931,h-.069,greyCast)
  const ground=y+3.634,step=(h-ground)/7
  if(full){
    // The landing at the end has a projecting lift shaft and two glazed
    // strips with coloured reveal panels on either side.
    for(let j=0;j<7;j++){
      const a=ground+(j+.45)*step
      pane(m,0,a,.12,w-.265,step-.197,0x465661,1.495)
      m.wall(grey,0,a+.812,.153,w-.264,.067)
    }
    for(const s of sides)rib(m,w*.316*s,y,h,w*.057,.284,ochre)
    rib(m,0,y,h+1.355,w*.316,.908,greyCast)
    if(m.near)for(let j=0;j<7;j++){
      const a=ground+(j+.487)*step
      m.box(grey,0,a,1.066,.876,.816,.378,'b')
      glass(m,0,a,1.273,.562,.556,0x334043)
    }
    return
  }
  const side=i===1||i===8?-1:1
  if(w>7.161){
    m.wall(brick,0,y+1.886,.07,w,3.789)
    const span=w*.471
    apartments(m,side*w*.187,span,ground,step,7,'rooms')
    rib(m,-side*w*.294,ground,h,w*.372,.454,greyCast)
    rib(m,side*w*.461,ground,h,.342,.453,greyCast)
    // A short brick return continues above the last storey.
    m.box(brick,side*w*.074,h+.612,-1.832,w*.706,1.383,3.82,'d')
    if(m.near)for(let j=1;j<7;j++)m.wall(grey,-side*w*.298,ground+j*step,.491,w*.344,.035)
  }else{
    m.wall(brick,0,(h+y)*.5,.086,w-.084,h-y)
    if(m.near)for(let j=0;j<7;j++){
      const a=ground+(j+.644)*step
      pane(m,0,a,.119,w-.392,.924,0x536370)
      m.wall(bone,0,a-.523,.152,w-.391,.122)
    }
  }
}

export default function build(m){
  atSite(m,-3610.3,-862.3,()=>{
    const pieces=ids.map(id=>record(m,id))
    const y=pieces.reduce((a,b)=>a+b.level/pieces.length,0)
    const h=y+24.551
    const segments=new Set()
    function key(p,q){return p.join(',')+'/'+q.join(',')}
    for(const b of pieces)b.p.forEach((p,i)=>segments.add(key(p,b.p[(i+1)%b.p.length])))
    pieces.forEach((b,j)=>{
      roof(m,b,h)
      edges(m,b,(i,w,x)=>{
        const start=b.p[i],end=b.p[(i+1)%b.p.length]
        if(segments.has(key(end,start)))return
        // The last H has an additional survey point on one light court.
        const side=b.p.length===13&&i>=5?i-1:i
        if(side===0||side===6)ribbon(m,b,side,w,x,y,h,j)
        else if(side===3||side===9){
          const exposed=(j===0&&side===3)||(j===9&&side===9)
          if(exposed)gable(m,b,side,w,h,y,true)
          else{
            wall(m,w,b.low-.97,h-.054,greyCast)
            if(m.near&&w>3)for(let k=0;k<7;k++)pane(m,0,y+5.133+k*2.975,.08,w-.433,1.507)
          }
        }else gable(m,b,side,w,h,y,false)
      })
      if(j%2===0){
        const [x,z]=b.p[1],[u,v]=b.p[10]
        services(m,(x+u)*.5,h,(z+v)*.5,5.195,.565,j+1)
      }
    })
  })
}
