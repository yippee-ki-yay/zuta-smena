// Products and door positions come from the existing photographic shop
// panels. Each panel is cut around its entrance and folded over a shallow
// display case in the building's coordinate system.
import {clamp,type XZ} from './geo'
import {type Builder,type P,type UV} from './mesh'

export interface ShopFace {x:number;z:number;u:number;v:number;len:number;angle:number}
export const shopPoint=(s:ShopFace,d:number,y:number,out=0):P=>[s.x+s.u*d+s.v*out,y,s.z+s.v*d-s.u*out]
export interface Bay {
  left:number;right:number;bottom:number;top:number;lintel:number;depth:number
  code:number;category:number;name:string;seed:number;postal?:boolean
}

// Each bay contributes a rectangle to the same ground-light texture as
// street lamps. These are not point lights, halos or volumetric sources.
export interface ShopLight {
  x:number;y:number;z:number;u:number;v:number;half:number;warm:boolean;strength:number
}
const warmDisplay=(code:number)=>code===17||code===19||(code>=22&&code<=24)||code===38||code===43||code===45||code>=48
export function shopLight(s:ShopFace,b:Bay):ShopLight{
  const [x,y,z]=shopPoint(s,(b.left+b.right)*.5,b.bottom+3.4)
  const warm=warmDisplay(b.code)
  const strength=(warm?.282:.349)*(.86+(b.seed%47)*.006)
  return {x,y,z,u:s.u,v:s.v,half:(b.right-b.left)*.5,warm,strength}
}

// Horizontal bounds of the shop door, read from each atlas tile. A slight
// crop inside the frame avoids repeating its outer trim on the recess.
const doorBounds:Record<number,[number,number]>={
  17:[.48,.725],18:[.405,.595],19:[.587,.771],20:[.54,.744],
  21:[.39,.562],22:[.412,.625],23:[.382,.566],24:[.555,.752],
  32:[.286,.50],33:[.733,.984],34:[.601,.813],35:[.733,.983],
  36:[.723,.981],37:[.509,.748],38:[.317,.694],39:[.726,.979],
  40:[.745,.967],41:[.752,.953],42:[.39,.61],43:[.686,.902],
  44:[.748,.972],45:[.773,.98],46:[.346,.613],47:[.76,.98],
  48:[.719,.968],49:[.752,.976],50:[.748,.973],51:[.749,.972],
  52:[.738,.978],53:[.749,.975],54:[.751,.974],55:[.739,.976]
}

function inside(x:number,z:number,loops:XZ[][]){
  let hit=false
  for(const ring of loops)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)hit=!hit
  }
  return hit
}

// Test both jambs and the centre in the surveyed footprint. Kiosks, tiny
// returns and shops opening onto a narrow courtyard keep the flush panel.
export function recess(s:ShopFace,b:Bay,loops:XZ[][],roof:number){
  const w=b.right-b.left
  if(!doorBounds[b.code]||w<2.32||b.lintel-b.bottom<1.65||b.lintel>=roof-.04)return 0
  let d=clamp(w*.156,.49,1.13)
  for(let i=0;i<3&&d>.29;i++,d*=.61){
    if([b.left+.028,(b.left+b.right)*.5,b.right-.028].every(u=>{
      const [x,,z]=shopPoint(s,u,0,-d)
      return inside(x,z,loops)
    }))return d
  }
  return 0
}

interface Wall {
  base:number;top:number;bottom1:number;bottom2:number;color:number;trim:number
  tags:number;uv:UV;ao:number
}

// Only split faces that contain recessed shops. UVs and vertex occlusion
// stay on the original plane so brickwork and upper floors remain continuous.
export function cutFront(m:Builder,s:ShopFace,bays:Bay[],wall:Wall){
  const {base,top,bottom1,bottom2,color,trim,tags,uv,ao}=wall
  const n:P=[s.v,0,-s.u]
  const vertex=(x:number,y:number)=>{
    const f=(y-base)/(top-base)
    m.vert(shopPoint(s,x,y),n,uv[0]+(uv[2]-uv[0])*x/s.len,uv[1]+(uv[3]-uv[1])*f,
      color,tags,ao+(1-ao)*f)
  }
  const panel=(x0:number,x1:number,y0:number,y1:number)=>{
    if(y1-y0<.0001)return
    const i=m.size
    vertex(x0,y0);vertex(x0,y1);vertex(x1,y1);vertex(x1,y0)
    m.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  const lower=(x:number)=>bottom1+(bottom2-bottom1)*x/s.len
  const part=(x0:number,x1:number,through?:Bay)=>{
    if(x1-x0<.0001)return
    const sill=through?through.bottom+.04:top
    const high=Math.min(sill,base)
    m.quad(shopPoint(s,x0,Math.min(high-.01,lower(x0))),shopPoint(s,x0,high),
      shopPoint(s,x1,high),shopPoint(s,x1,Math.min(high-.01,lower(x1))),trim,15,[x0/6,0,x1/6,.32],.46)
    panel(x0,x1,base,sill)
    if(through)panel(x0,x1,Math.max(base,through.lintel),top)
  }
  let x=0
  for(const b of bays){
    if(!b.depth)continue
    part(x,b.left)
    part(b.left,b.right,b)
    x=b.right
  }
  part(x,s.len)
}

type PostalSigns={board:UV;number:(label:string)=>UV}
const WALL=64,METAL=65,LIGHT=66
// These extrusions are backed by the wall and meet at the corners. Draw
// only visible faces, leaving room in the trim budget for the interior.
export function shopFrame(m:Builder,s:ShopFace,b:Bay,col:number,metal:number){
  const {left:l,right:r,top,lintel}=b
  const p=shopPoint,base=b.bottom+.04,t=Math.min(.077,(r-l)*.034)
  const front=(x:number,w:number,y:number,h:number,d:number,c:number)=>{
    m.quad(p(s,x,y,d),p(s,x,y+h,d),p(s,x+w,y+h,d),p(s,x+w,y,d),c)
  }
  const rail=(y:number,h:number,d:number,c:number)=>{
    front(l,r-l,y,h,d,c)
    for(const at of [y,y+h])m.quad(p(s,l,at),p(s,l,at,d),p(s,r,at,d),p(s,r,at),c)
  }
  rail(base-.07,.14,.109,0x5e5c59)
  rail(lintel-.069,.088,.159,metal)
  rail(top-.01,.1,.177,0xa7a196)
  for(const x of [l+.002,r-t-.002]){
    front(x,t,base-.071,top-base+.061,.163,0x494948)
    front(x,t,lintel+.012,top-lintel-.021,.168,col)
    for(const at of [x,x+t])m.quad(p(s,at,base-.071),p(s,at,top),p(s,at,top,.163),p(s,at,base-.071,.163),0x494948)
    const end=x<l+.01?l:r
    m.quad(p(s,end,top-.01),p(s,end,top+.09),p(s,end,top+.09,.177),p(s,end,top-.01,.177),0xa7a196)
  }
}

// Folded canvas with a slight sag and steel side stays. A shallow shop
// gets less projection so the leading edge always clears the doorway.
export function canopy(m:Builder,s:ShopFace,b:Bay,color:number){
  const {left:l,right:r,bottom,lintel,seed}=b
  const drop=clamp(lintel-bottom-2.03,.105,.56)
  const reach=.174+drop*1.56,tip=lintel-drop*.715
  const middle=lintel-drop*.404
  const cloth=seed%4?67:68,repeats=Math.round((r-l)/.86)
  const panel=(lo:number,y:number,z:number,hi:number,y1:number,z1:number)=>{
    m.quad(shopPoint(s,l,y,z),shopPoint(s,l,y1,z1),shopPoint(s,r,y1,z1),shopPoint(s,r,y,z),
      color,cloth,[0,lo,repeats,hi])
  }
  panel(.55,middle,reach*.55,1,lintel,.053)
  panel(.18,tip,reach,.55,middle,reach*.55)
  panel(0,lintel-drop,reach,.18,tip,reach)
  for(const x of [l+.073,r-.073]){
    const fix=shopPoint(s,x,lintel-drop,.078),end=shopPoint(s,x,tip-.024,reach-.025)
    m.tube(fix,end,.019,0x5e5a52,4,.016,METAL)
  }
}

type Step=[height:number,depth:number]
// Normalised cuts follow the visible counters, shop plinths and shelf lips.
// Depth is positive behind the exterior glazing.
function profile(code:number,main:boolean):Step[]{
  if(!main&&code!==17&&code!==42)return [[0,code===32?.12:.52],[1,code===32?.12:.52]]
  // The steps follow a physical horizontal edge in the image. Never split
  // a standing person, a chair, a display poster or a hanging garment.
  switch(code){
    case 17:return [[0,.18],[.14,.18],[.14,.26],[.29,.26],[.29,.38],[.46,.38],[.46,.53],[.61,.53],[.61,.73],[1,.73]]
    case 18:return [[0,.18],[.068,.18],[.068,.56],[1,.56]]
    case 19:case 24:return [[0,.18],[.14,.18],[.14,.68],[1,.68]]
    case 20:return [[0,.16],[.068,.16],[.068,.25],[.38,.36],[.38,.57],[1,.57]]
    case 21:return [[0,.17],[.127,.17],[.127,.59],[1,.59]]
    case 22:return [[0,.17],[.219,.17],[.219,.69],[1,.69]]
    case 23:return [[0,.17],[.14,.17],[.14,.27],[.33,.27],[.33,.51],[1,.51]]
    case 32:return [[0,.54],[1,.54]]
    case 39:case 52:return [[0,.18],[.127,.18],[.127,.63],[1,.63]]
    case 40:return [[0,.16],[.107,.16],[.107,.22],[.278,.22],[.278,.34],[.386,.34],[.386,.51],[1,.51]]
    case 42:return [[0,.17],[.132,.17],[.132,.43],[1,.43]]
    case 43:return [[0,.15],[.214,.15],[.214,.42],[1,.42]]
    case 44:return [[0,.18],[.096,.18],[.096,.57],[1,.57]]
    case 45:return [[0,.16],[.168,.16],[.168,.41],[1,.41]]
    case 47:return [[0,.17],[.123,.17],[.123,.23],[.49,.37],[.49,.74],[1,.74]]
    case 48:return [[0,.16],[.155,.16],[.155,.22],[.417,.24],[.417,.35],[.586,.38],[.586,.59],[1,.59]]
    case 49:return [[0,.17],[.192,.17],[.192,.27],[.577,.41],[.577,.59],[1,.59]]
    case 50:case 55:return [[0,.54],[1,.54]]
    case 51:return [[0,.19],[.276,.19],[.276,.26],[.496,.26],[.496,.72],[1,.72]]
    case 53:return [[0,.16],[.153,.16],[.153,.24],[.578,.34],[.578,.72],[1,.72]]
    default:return [[0,.61],[1,.61]]
  }
}
// Backing surfaces live with the shell, not the short-range trim batch.
// At the detail cutoff the building remains closed in all directions.
export function shopInterior(shell:Builder,detail:Builder,s:ShopFace,b:Bay,metal:number,post?:PostalSigns){
  const {left,right,lintel,code,depth,seed}=b
  const w=right-left,base=b.bottom+.04,h=lintel-base,unit=seed%113
  const [photoL,photoR]=doorBounds[code]
  const double=code===38||code===46
  const door=clamp((photoR-photoL)*w,.86,double?1.67:1.16)
  const rightWidth=(w-door)*(1-photoR)/(1-photoR+photoL)
  const xR=rightWidth<.215?w:w-rightWidth,xL=xR-door
  const entry=.19*depth
  const glass=code>=32?.978:.729
  const cafe=code===19||code===22||code===24||code===50||code===52||code===54||code===55
  const brass=code===38||code===43||code===45||cafe
  const frame=code===19||code===44||code===55?0x294539:code===17||code===22||code===41||code===51?0x702922:
    code===21||code===39||code===45||code===52?0x5f4433:brass?0x82684a:metal
  const wall=brass?0x6e543c:code===18||code>=32&&code<=37||code===42?0x83868a:0x534c47
  const warm=warmDisplay(code)
  const lamp=warm?0xffce8f:0xebf6ff
  const p=(x:number,y:number,z:number)=>shopPoint(s,right-x,base+y,-z)

  function reveal(x:number,y0:number,y1:number,z0:number,z1:number){
    // A shared return only runs from the door to the adjoining display.
    // Two overlapping full-depth walls would shimmer at oblique angles.
    const edge=x===0||x===w?0:entry
    if(z0===edge&&z1===edge)return
    shell.quad(p(x,y0,z0),p(x,y1,z1),p(x,y1,edge),p(x,y0,edge),wall,WALL,undefined,.5)
  }
  function horizontal(x0:number,x1:number,y:number,z0:number,z1:number,col:number){
    shell.quad(p(x0,y,z0),p(x1,y,z0),p(x1,y,z1),p(x0,y,z1),col,WALL)
  }
  function slice(x0:number,x1:number,u0:number,u1:number,steps:Step[]){
    if(x1-x0<.001)return
    const yUV=(f:number)=>.028+(glass-.028)*f
    horizontal(x0,x1,0,0,steps[0][1]*depth,0x59544e)
    for(let i=1;i<steps.length;i++){
      const [lo,a]=steps[i-1],[hi,d]=steps[i]
      const y0=lo*h,y1=hi*h,z0=a*depth,z1=d*depth
      if(y1===y0){
        horizontal(x0,x1,y1,z0,z1,brass?0x77583d:0x85817c)
        if(code===17||code===48||code===47||code===49||code===51||code===53){
          const lip=code===17?frame:0xa3a19b
          front(x0,x1,y1-.025,y1+.008,z0-.009,lip)
        }
        continue
      }
      shell.quad(p(x1,y0,z0),p(x1,y1,z1),p(x0,y1,z1),p(x0,y0,z0),
        0xffffff,code,[unit+u1,yUV(lo),unit+u0,yUV(hi)],lo===0?.73:1)
      reveal(x0,y0,y1,z0,z1);reveal(x1,y0,y1,z0,z1)
    }
    horizontal(x0,x1,h,0,steps[steps.length-1][1]*depth,wall)
  }

  const front=(x0:number,x1:number,y0:number,y1:number,d:number,col:number,kind=METAL)=>{
    detail.quad(p(x1,y0,d),p(x1,y1,d),p(x0,y1,d),p(x0,y0,d),col,kind)
  }
  function upright(x:number,y0:number,y1:number,d:number,t:number,col:number){
    front(x-t,x+t,y0,y1,d,col)
    for(const q of [x-t,x+t])detail.quad(p(q,y0,d),p(q,y1,d),p(q,y1,d+.045),p(q,y0,d+.045),col,METAL)
  }
  slice(xL,xR,photoL+.011,photoR-.008,[[0,.19],[1,.19]])
  for(const u of [xL,xR])if(u<w)upright(u,0,h,-.051,.031,frame)
  if(h>2.58)front(xL,xR,2.152,2.208,entry-.033,frame)
  front(xL,xR,0,.073,entry-.02,frame)
  const handle=Math.min(1.09,h*.56)
  for(const x of double?[xL+door*.447,xL+door*.553]:[xL+.138]){
    const low=handle-.233,high=handle+.241
    upright(x,low,high,entry-.066,.014,brass?0xd8bd84:0xbcbfbf)
    for(const y of [low,high])detail.quad(p(x-.015,y,entry-.066),p(x+.015,y,entry-.066),
      p(x+.015,y,entry),p(x-.015,y,entry),metal,METAL)
  }
  if(double)upright((xL+xR)*.5,0,Math.min(2.21,h),entry-.015,.028,frame)

  // Fitted postal hall behind the glazing, with a row of numbered service
  // windows, a writing ledge, queue belt and lockable P.O. boxes.
  function postalHall(x0:number,x1:number,sign:PostalSigns){
    const span=x1-x0
    if(span<1.28)return
    const blue=0x203962,yellow=0xf1bb28,steel=0xa4a7a7
    const d=.37*depth,low=Math.min(.93,h*.45),top=Math.min(h-.14,2.24)
    const a=x0+.045,end=x1-.04,lockers=span>2.59,b=end-(lockers?.79:0)
    const n=Math.min(3,Math.max(1,Math.floor((b-a)/1.19)))
    const step=(b-a)/n
    function label(x:number,y:number,w:number,height:number,z:number,rect:UV){
      detail.quad(p(x+w/2,y-height/2,z),p(x+w/2,y+height/2,z),p(x-w/2,y+height/2,z),p(x-w/2,y-height/2,z),
        0xffffff,31,[rect[2],rect[1],rect[0],rect[3]])
    }
    front(a,b,.03,low,d,0xa5967b,WALL)
    front(a,b,.025,.121,d-.006,blue)
    front(a,b,low-.114,low-.061,d-.006,yellow)
    front(a,b,low-.056,low,d-.087,0x65412f,WALL)
    detail.quad(p(a,low,d-.087),p(b,low,d-.087),p(b,low,depth*.53),p(a,low,depth*.53),0x967053,WALL)
    front(a,b,top-.208,top,d,blue)
    front(a,b,top-.229,top-.211,d,yellow)
    for(let j=0;j<=n;j++){
      const x=a+step*j
      upright(x,0,top,d-.018,.022,steel)
      if(j===n)break
      const center=x+step*.5
      label(x+.164,top-.104,.18,.159,d-.005,sign.number('0'+(j+1)))
      front(center-.137,center+.137,top-.144,top-.054,d-.01,0x131924)
      for(let k=-1;k<=1;k++)front(center+k*.049-.012,center+k*.049+.012,top-.113,top-.074,d-.015,0xef6c48,LIGHT)
      front(center-.248,center+.248,low+.121,low+.154,d-.003,steel)
      front(x+.116,x+.308,low+.018,low+.282,d-.005,0xe5e4d4,WALL)
    }
    if(lockers){
      front(b+.02,end,.04,top,d,0x303739)
      const width=(end-b-.05)/3,height=(top-.33)/6
      for(let i=0;i<3;i++)for(let j=0;j<6;j++){
        const left=b+.042+i*width,y=.14+height*j
        front(left,left+width-.013,y,y+height-.014,d-.009,(i+j)%5===0?yellow:0xa09e94)
        front(left+.031,left+.066,y+.056,y+.079,d-.013,blue)
      }
      label((b+end)*.5,top-.089,.683,.143,d-.006,sign.board)
    }
    const from=a+.13,to=b-.13
    for(const x of [from,to]){
      const y=low-.146
      upright(x,0,y,.069,.022,steel)
      front(x-.074,x+.074,0,.04,.047,0x35383b)
    }
    front(from,to,low-.287,low-.158,.058,blue)
    label((from+to)*.5,low-.221,.5,.093,.054,sign.board)
  }

  function showcase(x0:number,x1:number,u0:number,u1:number,main:boolean){
    const span=x1-x0
    if(code===17&&main){
      // The chalkboard on the old red timber shop is flush. Only the
      // neighbouring bread racks step back into the room.
      const board=x0+span*(.222-u0)/(u1-u0)
      slice(x0,board,u0,.222,[[0,.19],[1,.19]])
      slice(board,x1,.222,u1,profile(code,main))
      upright(board,0,h,-.007,.022,frame)
    }else slice(x0,x1,u0,u1,profile(code,main))
    if(span<.73)return
    if(post&&main)postalHall(x0,x1,post)
    if(code===32&&!main&&x0===0){
      // Recessed cash machine in the left stone panel. The screen and
      // keypad are in the panel, while the metal shroud projects over them.
      const pos=(u:number)=>x0+span*((u-u0)/(u1-u0))
      const a=pos(.057),b=pos(.237),low=.202*h,top=.769*h,blue=0x1f416c
      for(const x of [a,b]){
        front(x-.031,x+.031,low,top,-.034,blue)
        for(const q of [x-.031,x+.031])detail.quad(p(q,low,-.034),p(q,top,-.034),p(q,top,.12*depth),p(q,low,.12*depth),blue,METAL)
      }
      for(const y of [low,top]){
        front(a-.031,b+.031,y-.028,y+.028,-.034,blue)
        detail.quad(p(a,y,-.034),p(b,y,-.034),p(b,y,.12*depth),p(a,y,.12*depth),blue,METAL)
      }
      const mid=(a+b)*.5
      front(mid-.078,mid+.078,top-.067,top-.053,-.023,0x90cfff,LIGHT)
      return
    }
    const divisions=Math.max(1,Math.round(span/(cafe?2.67:3.21)))
    const cut=span/divisions
    for(let j=0;j<divisions;j++){
      if(j)upright(x0+cut*j,0,h,-.008,.018,frame)
      const x=x0+cut*(j+.5)
      if(cafe&&main&&h>1.9&&depth>.53){
        // Pendants sit in front of the counter with real drop cords,
        // shades and warm diffusers visible from an oblique angle.
        const d=.35*depth,drop=h-.34-.074*((seed+j)%3)
        front(x-.008,x+.008,drop,h,d,0x231e19)
        detail.tube(p(x,drop,d),p(x,drop-.135,d),.029,frame,6,.132,METAL)
        detail.tube(p(x,drop-.131,d),p(x,drop-.194,d),.086,lamp,6,.048,LIGHT)
      }else if(code!==32||main){
        const bar=Math.min(.69,cut*.26)
        front(x-bar,x+bar,h-.112,h-.093,.245*depth,lamp,LIGHT)
      }
    }
  }
  const leftMain=xL>=w-xR
  showcase(0,xL,.02,photoL-.007,leftMain)
  showcase(xR,w,photoR+.006,.991,!leftMain)
}
