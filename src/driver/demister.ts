import * as T from 'three'
import {coat} from './surface'

// The original copper tubes are 1.24 mm across. From the chase camera
// most are thinner than a pixel. Reconstruct the ten strips and bus bars
// on the deformed rear window and integrate their actual pixel coverage.
export function fitDemister(rubber:T.Mesh,pane:T.Mesh){
  cutWires(rubber)
  return print(pane,flatten(pane))
}
/** Elements for a rear window that carries its own coordinates. */
export function printDemister(pane:T.Mesh){
  const g=pane.geometry,index=g.getIndex()!,from=g.attributes.uv,uv=new T.BufferAttribute(new Float32Array(from.count*2),2)
  const triangles:number[]=[],rear=(i:number)=>Math.floor(from.getX(i))===1
  for(let i=0;i<from.count;i++)if(rear(i))uv.setXY(i,((from.getX(i)-1.02)/.96*2-1)*1.03,(from.getY(i)-.12)*9/.76)
  for(let i=0;i<index.count;i+=3){
    const t=[index.getX(i),index.getX(i+1),index.getX(i+2)]
    if(t.every(rear))triangles.push(...t)
  }
  return print(pane,{uv,triangles})
}
function cutWires(rubber:T.Mesh){
  // The wires in the glTF are batched with the black rubber gasket. The
  // copper colour ratios survive the baked cavity shading on these triangles.
  const trim=rubber.geometry,ids=trim.getIndex()!,pos=trim.attributes.position,c=trim.attributes.color
  const wire=new Uint8Array(pos.count)
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i)
    if(y>.89&&y<1.30&&pos.getZ(i)>1.15&&Math.abs(pos.getX(i))<.652
      &&c.getX(i)>1.6*c.getY(i)&&c.getY(i)>c.getZ(i))wire[i]=1
  }
  const keep:number[]=[]
  for(let i=0;i<ids.count;i+=3){
    const a=ids.getX(i),b=ids.getX(i+1),d=ids.getX(i+2)
    if(!(wire[a]&&wire[b]&&wire[d]))keep.push(a,b,d)
  }
  trim.setIndex(keep)
}
function flatten(pane:T.Mesh){
  const glass=pane.geometry,index=glass.getIndex()!,p=glass.attributes.position,n=glass.attributes.normal
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  const rear=(i:number)=>p.getZ(i)>1.15&&Math.abs(n.getX(i))<.7
  const triangles:number[]=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    if(rear(a)&&rear(b)&&rear(c))triangles.push(a,b,c)
  }
  for(let i=0;i<p.count;i++)if(rear(i)){
    // Invert the bowed window surface in scripts/yugo.py once at load.
    // Store the coordinates independently of subsequent body damage.
    const x=p.getX(i),z=p.getZ(i)+.012/Math.hypot(1,.94)
    let t=(1.608-z)/.399,u=0
    for(let j=0;j<3;j++){
      const edgeZ=1.586-.399*t
      const y=.856+.026*(edgeZ+.648)/2.234
      const edgeY=y+t*(1.33-y)
      const w=.731-.114*(edgeY-.88)/.46-.024*Math.max(0,(edgeZ-1.4)/.244)**2
      u=x/w
      t=(1.586-z+.035*(1-u*u))/(.399-.002*(1-u*u))
    }
    uv.setXY(i,u,(t-.157)*9/.658)
  }
  return {uv,triangles}
}
function print(pane:T.Mesh,{uv,triangles}:{uv:T.BufferAttribute;triangles:number[]}){
  const {position:p,normal:n}=pane.geometry.attributes
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',p)
  geom.setAttribute('normal',n)
  geom.setAttribute('uv',uv)
  geom.setIndex(triangles)
  const mat=new T.MeshStandardMaterial({color:0x825036,metalness:.58,roughness:.413,
    transparent:true,depthWrite:false,side:T.DoubleSide})
  mat.forceSinglePass=true
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 heater;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      heater=uv;
    `)
    s.fragmentShader=`
      varying vec2 heater;
      float coverage(float delta,float halfWidth,float pixel){
        float w=max(.00001,pixel);
        return clamp((halfWidth+.5*w-abs(delta))/w,0.,min(1.,2.*halfWidth/w));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pixel=fwidth(heater);
      float row=clamp(floor(heater.y+.5),0.,9.);
      float strip=coverage(heater.y-row,.0141,pixel.y)*step(abs(heater.x),.868);
      float bus=coverage(abs(heater.x)-.868,.00234,pixel.x)*step(abs(heater.y-4.5),4.60);
      diffuseColor.a=.87*max(strip,bus);
      if(diffuseColor.a<.003)discard;
    `)
  }
  const mesh=new T.Mesh(geom,coat(mat,'metal'))
  mesh.name='Printed rear demister'
  mesh.receiveShadow=true
  mesh.renderOrder=8
  pane.add(mesh)
  return ()=>{mesh.removeFromParent();geom.dispose();mat.dispose()}
}

