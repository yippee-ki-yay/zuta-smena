import * as T from 'three'
import {perch,rear,top,type Shape} from './shape'

type Part=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
// Forward of the trailing edge and above the panel. The last point is
// tucked into the lid.
const section:[number,number][]=[[-.115,-.003],[-.06,.004],[-.02,.017],[.018,.037],[.024,.033],[.014,.004],[-.02,-.006]]

/** A small spoiler in the colour of the car: on the edge of the boot, or over the rear window. */
export function ownLip(s:Shape,lacquer:Part,stop:Part):Part[]{
  const {lid,z,y}=perch(s),half=lid?Math.min(.60,s.half*.66):s.rails.at(-6)![0]-.05,n=28
  const at=(x:number)=>lid?new T.Vector3(x,y-.02*(x/half)**2,Math.min(z+.03,rear(s,x,y-.03))):new T.Vector3(x,top(s,x,z)+.002,z+.02-.05*(x/half)**2)
  const pos:number[]=[],index:number[]=[]
  section.forEach((a,k)=>{
    const b=section[(k+1)%section.length],base=pos.length/3
    for(let i=0;i<=n;i++){
      const u=i/n*2-1,p=at(u*half),tall=1-.72*T.MathUtils.smoothstep(Math.abs(u),.72,1)
      for(const [dz,dy] of [a,b])pos.push(p.x,p.y+(dy>0?dy*tall:dy),p.z+dz)
      if(i<n){const j=base+2*i;index.push(j,j+1,j+2,j+1,j+3,j+2)}
    }
  })
  const lip=mesh('LipLacquer',pos,index,[1,1,1],lacquer.material)
  const q:number[]=[],w=.17,lit:number[]=[]
  for(let i=0;i<=8;i++){
    const x=(i/4-1)*w,c=at(x)
    q.push(x,c.y+.028,c.z+.0245,x,c.y+.014,c.z+.0205)
    if(i<8)lit.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)
  }
  return [lip,mesh('LipStop',q,lit,[.62,.02,.02],stop.material)]
}
function mesh(name:string,pos:number[],index:number[],tint:number[],mat:T.MeshStandardMaterial):Part{
  const g=new T.BufferGeometry(),n=pos.length/3
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(2*n),2))
  g.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:3*n},(_,i)=>tint[i%3]),3))
  g.setIndex(index)
  g.computeVertexNormals()
  // Wind every face outwards, whichever way the strip was laid.
  const normal=g.getAttribute('normal'),centre=new T.Box3().setFromBufferAttribute(g.getAttribute('position') as T.BufferAttribute).getCenter(new T.Vector3())
  let out=0
  for(let i=0;i<n;i++)out+=(pos[3*i+1]-centre.y)*normal.getY(i)+(name==='LipStop'?normal.getZ(i):0)
  if(out<0){g.setIndex(index.map((_,i)=>index[i-i%3+[0,2,1][i%3]]));g.computeVertexNormals()}
  const part=new T.Mesh(g,mat)
  part.name=name;part.visible=false;part.castShadow=part.receiveShadow=true
  return part
}
