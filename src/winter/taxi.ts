import * as T from 'three'
import {Builder,add,mul,type P} from '../mesh'
import {geometry} from '../materials'
import {read,rear,top,yugo,type Shape} from '../cars/shape'

const colours=[0xff2a1c,0x2bd04a,0xffb52e,0x2f7dff]
const red=0xb0141d,wool=0xf4f1ea,horn=0x7a5230,fir=0x1d4a2a
function ball(b:Builder,[x,y,z]:P,r:number,col:number,n=6){
  for(let j=0;j<n;j++){
    const lat=(k:number)=>-Math.PI/2+k*Math.PI/n
    for(let i=0;i<n;i++){
      const at=(u:number,v:number):P=>{const a=u*2*Math.PI/n,c=Math.cos(lat(v));return [Math.cos(a)*c,Math.sin(lat(v)),Math.sin(a)*c]}
      const k=b.size
      for(const [u,v] of [[i,j],[i,j+1],[i+1,j+1],[i+1,j]]){const d=at(u,v);b.vert(add([x,y,z],mul(d,r)),d,0,0,col,0)}
      b.indices.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
}
/** Edge of the roof on one side, from the windscreen to the rear window. */
function edge(s:Shape,side:number,t:number):P{
  const from=s.screenTop[2]+.05,to=s.backTop[2]-.03,z=from+(to-from)*t
  if(s===yugo)return [side*(.545+.02*Math.sin(t*3)),1.352+.022*Math.sin(t*Math.PI),z]
  const x=read(s.rails.map(p=>[p[2],p[0]] as const),z)-.045
  return [side*x,top(s,x,z)+.012,z]
}
/** Strings of lights, antlers, a red nose and a Santa hat on the taxi sign.
 * Everything is placed by the measurements of the car, so it fits all of them. */
export function festoon(s:Shape){
  const solid=new Builder(),bulbs=new Builder(),root=new T.Group()
  const string=(line:P[],gap:number,r:number)=>{
    let carry=0,n=0
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
      solid.tube(a,b,r*.3,0x16301c,3)
      for(;carry<d;carry+=gap){
        const t=carry/d
        ball(bulbs,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+r*.4,a[2]+(b[2]-a[2])*t],r,colours[n++%4],4)
      }
      carry-=d
    }
  }
  const left=Array.from({length:9},(_,i)=>edge(s,-1,i/8)),right=Array.from({length:9},(_,i)=>edge(s,1,i/8)).reverse()
  const y=(x:number,z:number)=>s===yugo?1.376-.02*(x/.5)**2:top(s,x,z)+.012
  const over=(z:number,from:P,to:P)=>[from,...[-.3,0,.3].map(x=>{const u=x*Math.sign(to[0]);return [u,y(u,z),z] as P}),to]
  string([...left,...over(left[8][2],left[8],right[0]).slice(1,-1),...right],.135,.0135)
  // Inside, along the top of the windscreen, where the driver sees it.
  const [,h,z]=s.screenTop
  string(Array.from({length:13},(_,i)=>{const t=i/6-1;return [t*.47,h-.052-.026*Math.abs(Math.sin(t*Math.PI*2)),z+.075] as P}),.079,.0052)
  for(const side of [-1,1]){
    // Antlers stand at the front corners of the roof.
    const [x,at,q]=edge(s,side,.13),to=(u:number,v:number,w=0):P=>[x+side*u,at+v,q+w]
    solid.tube(to(-.02,-.01),to(.03,.13),.013,horn,6,.011)
    solid.tube(to(.03,.13),to(.09,.33),.011,horn,6,.006)
    solid.tube(to(.035,.15),to(-.05,.27,-.02),.009,horn,5,.005)
    solid.tube(to(.06,.23),to(.15,.29,.02),.008,horn,5,.004)
  }
  // The nose sits on the front above the plate, the wreath at the back.
  const nose=s.front[0][1]
  ball(solid,[0,s.bonnet-.2,nose-.035],.085,0xc21519,10)
  const wreath:P=[0,s===yugo?.835:Math.max(s.plate[1]+.2,.84),0]
  wreath[2]=(s===yugo?1.695:rear(s,0,wreath[1]))+.03
  const ring=(i:number):P=>{const a=i*Math.PI/6;return [Math.cos(a)*.075,wreath[1]+Math.sin(a)*.075,wreath[2]]}
  for(let i=0;i<12;i++){
    solid.tube(ring(i),ring(i+1),.022,i%2?fir:0x265c35,6)
    if(i%3===1)ball(bulbs,add(ring(i),[0,0,.024]),.007,colours[2],4)
    if(i%3===0)ball(solid,add(ring(i),[0,0,.022]),.011,i%2?0xd9a531:red,5)
  }
  for(const side of [-1,1])solid.tube([0,wreath[1]+.075,wreath[2]+.026],[side*.05,wreath[1]+.095,wreath[2]+.026],.008,red,5,.024)
  // A hat for the sign, folded over to one side.
  const [sx,sy,sz]=s.sign,brim=sy+.052,spine:[P,number][]=[[[sx-.06,brim,sz],.07],[[sx-.055,brim+.055,sz],.056],[[sx-.02,brim+.1,sz],.036],[[sx+.045,brim+.115,sz],.015]]
  for(let i=1;i<spine.length;i++)solid.tube(spine[i-1][0],spine[i][0],spine[i-1][1],red,12,spine[i][1])
  solid.tube([sx-.06,brim-.014,sz],[sx-.06,brim+.018,sz],.077,wool,12)
  ball(solid,[sx+.055,brim+.108,sz],.024,wool,7)
  const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78})
  cloth.name='Taxi · Christmas'
  const glow=new T.MeshBasicMaterial({vertexColors:true})
  const trim=new T.Mesh(geometry(solid.finish()),cloth),lights=new T.Mesh(geometry(bulbs.finish()),glow)
  trim.castShadow=true
  root.add(trim,lights);root.name='Christmas'
  let clock=0
  return {root,
    update(dt:number,night:number){
      clock+=dt
      glow.color.setScalar((.75+1.5*night)*(.86+.14*Math.sin(clock*2.6)))
    },
    dispose(){root.removeFromParent();for(const m of [trim,lights]){m.geometry.dispose();(m.material as T.Material).dispose()}}}
}
