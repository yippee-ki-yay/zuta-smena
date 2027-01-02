// What people carry apart from their bodies: umbrellas, shopping bags and
// raised hoods. Called by bake-crowd.mts, or alone:
//   node --import tsx native/tools/carried.mts
import {mkdirSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const {PI,sin,cos,min,max,hypot,sqrt,abs}=Math
type V=[number,number,number]
/** How the shader moves a corner: with the hand, as cloth, rib, stretcher,
 * runner or hood. The numbers of carried.wesl. */
const RIGID=0,CLOTH=1,RIB=2,STRETCHER=3,RUNNER=4,HOOD=5,GOODS=6
/** What it is made of. */
const COLOR=0,METAL=1,GRIP=2,CORD=3,BREAD=4,LEEK=5
const RIBS=8

class Shape{
  corners:number[]=[];index:number[]=[]
  /** Place and normal at rest, four numbers for the shader, what it is made of and how thick. */
  put(p:V,n:V,data:number[],made:number,thick=0){this.corners.push(...p,...n,...data,made,thick);return this.corners.length/12-1}
  quad(a:number,b:number,c:number,d:number){this.index.push(a,b,c,a,c,d)}
  /** A tube of `sides` along a path. */
  tube(path:V[],r:(i:number)=>number,sides:number,made:number,data:(i:number,a:number)=>number[],thin=false){
    const first=this.corners.length/12
    path.forEach((p,i)=>{
      const a=path[max(0,i-1)],b=path[min(path.length-1,i+1)],d=unit(sub(b,a))
      const u=unit(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0])),v=cross(u,d)
      for(let k=0;k<sides;k++){
        const t=k*2*PI/sides,n:V=[0,1,2].map(j=>u[j]*cos(t)+v[j]*sin(t)) as V
        this.put(thin?p:[0,1,2].map(j=>p[j]+n[j]*r(i)) as V,n,data(i,t),made,thin?r(i):0)
        if(i){const o=first+(i-1)*sides,l=(k+1)%sides;this.quad(o+k,o+sides+k,o+sides+l,o+l)}
      }
    })
    const last=first+(path.length-1)*sides
    for(let k=1;k<sides-1;k++)this.index.push(first,first+k,first+k+1,last,last+k+1,last+k)
  }
  /** Flat sided, each corner with its own shade. */
  face(p:V[],shade:number[],made=COLOR,kind=RIGID){
    const n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0]))),k=p.map((q,i)=>this.put(q,n,[kind,shade[i],0,0],made))
    this.quad(k[0],k[1],k[2],k[3])
  }
}
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(a:V):V=>{const l=hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const at=(list:number[][],y:number,k:number)=>{
  let i=1;while(i<list.length-1&&list[i][0]<y)i++
  const [a,b]=[list[i-1],list[i]],t=max(0,min(1,(y-a[0])/(b[0]-a[0]))),f=t*t*(3-2*t)
  return a[k]+(b[k]-a[k])*f
}

/** Height of the top over the hand, and length of a rib, as in the shader. */
const TOP=.87,RIB_LENGTH=.56
const canopy=(s:number,a:number):V=>{const bend=1.5-.25*s;return [RIB_LENGTH*s*sin(bend)*sin(a),TOP-RIB_LENGTH*s*cos(bend),-RIB_LENGTH*s*sin(bend)*cos(a)]}
function umbrella(level:number){
  const g=new Shape(),n=[5,2,1][level],rings=[8,4,2][level]
  for(let r=0;r<RIBS;r++){
    const first=g.corners.length/12,base=r*2*PI/RIBS
    for(let j=0;j<=rings;j++)for(let i=0;i<=n;i++){
      const s=max(.012,j/rings),f=i/n
      g.put(canopy(s,base+f*2*PI/RIBS),[0,1,0],[CLOTH,s,base,f],COLOR)
      if(i&&j){const k=first+j*(n+1)+i,l=k-n-1;g.quad(l-1,k-1,k,l)}
    }
  }
  const line=(from:number,to:number,count:number):V[]=>Array.from({length:count+1},(_,i)=>[0,from+(to-from)*i/count,0])
  const shaft=(path:V[],r:(i:number)=>number,sides:number,made:number)=>g.tube(path,r,sides,made,()=>[RIGID,1,0,0],made===METAL)
  shaft(line(.05,TOP,1),()=>.0052,[8,5,3][level],METAL)
  const handle=[.008,.0125,.0135,.0125,.0135,.0125,.0135,.012,.0075]
  if(level<2)shaft(line(-.085,.07,level?2:8),i=>level?.013:handle[i],level?6:12,GRIP)
  if(level===0){
    shaft([[0,TOP,0],[0,TOP+.006,0],[0,TOP+.012,0],[0,TOP+.04,0]],i=>[.014,.013,.0055,.003][i],8,METAL)
    for(let r=0;r<RIBS;r++){
      const a=r*2*PI/RIBS
      g.tube(Array.from({length:8},(_,i)=>canopy(.02+.98*i/7,a)),()=>.0021,4,METAL,(i,t)=>[RIB,.02+.98*i/7,a,t],true)
      // The bead that holds the cloth.
      g.tube([1,1.012,1.03].map(s=>canopy(s,a)),i=>[.0038,.0044,.002][i],6,METAL,(i,t)=>[RIB,[1,1.012,1.03][i],a,t],true)
      g.tube([0,1].map(t=>canopy(.02+.45*t,a)),()=>.0019,4,METAL,(i,t)=>[STRETCHER,i,a,t],true)
    }
    g.tube([[0,-.016,0],[0,.016,0]],()=>.0095,10,GRIP,()=>[RUNNER,0,0,0])
  }
  return g
}

function bag(level:number){
  const g=new Shape(),w=.054,d=.132,top=-.1,bottom=-.392
  const steps=level?1:4
  for(const s of [-1,1]){
    // Broad sides bulge a little, the narrow ones are folded in.
    for(let i=0;i<steps;i++)for(let j=0;j<steps;j++){
      const P=(a:number,b:number):V=>{const u=a/steps,v=b/steps;return [s*(w+(level?0:.009*sin(PI*u)*sin(PI*v)*(1+.5*sin(7*u+3*v)))),bottom+(top-bottom)*v,s*(d-2*d*u)]}
      const shade=(b:number)=>.78+.22*b/steps
      g.face([P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],[shade(j),shade(j),shade(j+1),shade(j+1)])
    }
    const fold=.026
    g.face([[-s*w,bottom,s*d],[0,bottom,s*d],[0,top,s*(d-fold)],[-s*w,top,s*d]],[.78,.62,.55,.96])
    g.face([[0,bottom,s*d],[s*w,bottom,s*d],[s*w,top,s*d],[0,top,s*(d-fold)]],[.62,.78,.96,.55])
    // The turned-in rim.
    g.face([[s*w,top,s*-d],[s*w,top,s*d],[s*(w-.004),top-.06,s*d],[s*(w-.004),top-.06,s*-d]],[.6,.6,.2,.2])
    const hold:V[]=level?[[s*.05,top-.01,-.05],[s*.008,-.006,-.035],[s*.008,-.006,.035],[s*.05,top-.01,.05]]:
      Array.from({length:15},(_,i):V=>{const a=PI*i/14,up=sin(a)**.55;return [s*(.052-.044*up),top-.012+(.108-.012*abs(cos(a)))*up,-cos(a)*(.055-.014*up)]})
    g.tube(hold,()=>.0031,level?3:6,CORD,()=>[RIGID,1,0,0],true)
  }
  g.face([[-w,bottom,-d],[w,bottom,-d],[w,bottom,d],[-w,bottom,d]],[.4,.4,.4,.4])
  // The dark inside keeps within the folds of the narrow sides.
  for(const s of [-1,1]){const y=top-.045,x=s*(w-.004);g.face([[x,y,d-.003],[0,y,d-.026],[0,y,.026-d],[x,y,.003-d]],[.16,.16,.16,.16])}
  // Bread and a leek look out of some.
  const sides=level?5:10
  const loaf:V[]=[[.012,top-.07,-.06],[.016,top+.05,-.066],[.018,top+.11,-.071],[.019,top+.135,-.073]]
  g.tube(loaf,i=>[.031,.031,.024,.008][i],sides,BREAD,i=>[GOODS,1-.1*(i%2),0,0])
  for(const [x,z,lean] of [[-.012,.03,.25],[-.02,.05,.5],[0,.055,.05],[-.006,.042,-.2]])
    g.tube([[x,top-.06,z],[x+.01*lean,top+.07,z+.03*lean],[x+.03*lean,top+.15+.02*lean,z+.11*lean]],i=>[.013,.014,.004][i],level?3:6,LEEK,i=>[GOODS,.6+.2*i,0,0])
  return g
}

/** A hood over the head, from the neck joint (0, 1.518, -0.014) of the standing pose. */
function hood(level:number){
  const g=new Shape(),across=level?12:30,rows=level?7:18
  // Height, half width, half depth, how far the middle sits back.
  const form=[[1.45,.113,.108,.016],[1.475,.098,.094,.014],[1.51,.088,.09,.014],[1.555,.093,.108,.014],[1.61,.1,.124,.016],[1.66,.1025,.13,.018],[1.71,.1,.1285,.02],[1.75,.083,.108,.022],[1.775,.06,.077,.024],[1.793,.006,.008,.026]]
  const point=(u:number,y:number,thin=1):V=>{
    // The opening is an arch round the face, closed over the brow.
    const e=(y-1.6)/.162,open=.93*sqrt(max(0,1-e*e)),a=open+(2*PI-2*open)*u
    const r=at(form,y,1)*thin,d=at(form,y,2)*thin,back=max(0,-cos(a))
    const drape=.0035*sin(y*70+4*sin(a))*back+.003*sin(a*5+y*30)
    // A seam runs over the crown, and the cloth hangs in a small peak behind.
    return [sin(a)*(r+drape),y-.012*back*Math.max(0,1-abs(y-1.55)/.06)-1.518,-cos(a)*(d+drape)+at(form,y,3)+.016*back**3*Math.exp(-(((y-1.7)/.05)**2))+.014]
  }
  const first=0
  for(let j=0;j<=rows;j++)for(let i=-1;i<=across+1;i++){
    const t=j/rows,y=1.45+.343*(t+.12*sin(PI*2*t)/PI)
    const u=max(0,min(1,i/across)),lip=i<0||i>across
    const p=point(u,y,lip?.94:1),e=.004
    const q=point(min(1,u+e),y),o=point(max(0,u-e),y),h=point(u,min(1.792,y+e)),l=point(u,max(1.45,y-e))
    const n=unit(cross(sub(h,l),sub(q,o)))
    const shade=lip?.5:.72+.28*min(1,t*3)
    g.put(p,n.some(isNaN)?[0,1,0]:n,[HOOD,shade,0,0],COLOR)
    if(j&&i>-1){const w=across+3,k=first+j*w+i+1,b=k-w;g.quad(b-1,k-1,k,b)}
  }
  return g
}

export function carried(folder:string){
  const shapes:any[]=[],chunks:Buffer[]=[];let size=0
  for(const [name,make,levels] of [['umbrella',umbrella,3],['bag',bag,2],['hood',hood,2]] as const)for(let level=0;level<levels;level++){
    const g=make(level),b=Buffer.concat([Buffer.from(Float32Array.from(g.corners).buffer),Buffer.from(Uint32Array.from(g.index).buffer)])
    shapes.push({name,level,vertices:g.corners.length/12,indices:g.index.length,at:size});chunks.push(b);size+=b.length
    console.log(name,'level',level,g.corners.length/12,'corners',g.index.length/3,'triangles')
  }
  const text=Buffer.from(JSON.stringify(shapes)),pad=(4-text.length%4)%4,top=Buffer.alloc(8)
  top.write('ZSC1');top.writeUInt32LE(text.length+pad,4)
  mkdirSync(folder,{recursive:true})
  writeFileSync(join(folder,'carried.zsc'),Buffer.concat([top,text,Buffer.alloc(pad,32),...chunks]))
}
if(process.argv[1]?.endsWith('carried.mts'))carried(join(dirname(fileURLToPath(import.meta.url)),'../baked/crowd'))
