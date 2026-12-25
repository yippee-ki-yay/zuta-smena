import * as T from 'three'
import {coat} from './driver/surface'

const {sin,cos,PI}=Math
const {clamp}=T.MathUtils
type V=T.Vector3
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// A disposable surgical mask, hung by one elastic loop from the right
// plate screw. All coordinates are local metres relative to that screw.
function sew(){
  const pos:number[]=[],colors:number[]=[],index:number[]=[]
  function point(p:V,tint:number,k=1){
    pos.push(...p.toArray())
    colors.push(...new T.Color(tint).multiplyScalar(k).toArray())
    return pos.length/3-1
  }
  function quad(a:number,b:number,c:number,d:number){
    index.push(a,b,c,c,d,a)
  }
  function elastic(path:V[],radius:number){
    const curve=new T.CatmullRomCurve3(path)
    const mesh=new T.TubeGeometry(curve,32,radius,8)
    const p=mesh.getAttribute('position')
    const offset=pos.length/3
    for(let j=0;j<p.count;j++)point(v().fromBufferAttribute(p,j),0xf4f6ee)
    for(let j=0;j<mesh.index!.count;j++)index.push(mesh.index!.getX(j)+offset)
    mesh.dispose()
  }
  const folds=[
    [-1,0,.89],[-.932,.001,1.04],[-.88,0,.93],
    [-.55,.0006,.94],[-.402,.0035,1.12],[-.376,.004,1.01],[-.424,-.0005,.52],
    [-.043,.002,.96],[.026,.0045,1.11],[.055,.004,.96],[.022,-.0005,.47],
    [.392,.001,.93],[.494,.004,1.1],[.527,.0048,1],[.48,0,.57],
    [.835,.0006,.99],[.891,-.0002,.89],[.964,.0015,1],[1,0,.92]
  ]
  const cloth=(x:number,t:number,relief=0)=>{
    const f=sin(PI*t)
    const w=.0505*x*(.98+.022*cos(t*7-1)+.013*sin(t*17+x))
    const h=.169*t
    const y=-.102-h+.005*f-.012*x-.002*sin(t*4+x*5)
    // Hang over the lip of the bumper. Leave some convexity across the
    // centre and a pinch at each heat-welded end of the pleats.
    const drape=.072+.016*Math.tanh((-y-.121)*35)
    const z=drape+.010*(1-x*x)*(.59+.41*f)+.0031*x*sin(6*t)+.0022*sin(7*x+t*14)*f
    return v(.024+w+.038*t+.002*sin(4*t-x),y,z+relief*(.16+.84*Math.min(1,6*f)))
  }
  const rows=32,n=folds.length
  for(let i=0;i<=rows;i++){
    const t=i/rows
    for(let j=0;j<n;j++){
      const [x,depth,k]=folds[j]
      const col=j<=1||j>=n-2||i===0||i===rows?0xe2f5f4:0x65c6eb
      const id=point(cloth(x,t,depth),col,k*(.94+.047*sin(j*23+i*.94)))
      if(i&&j)quad(id-n-1,id-1,id,id-n)
    }
  }
  // White folded binding and rows of pressed dimples along the seams.
  for(const side of [-1,1]){
    elastic(Array.from({length:9},(_,i)=>cloth(side,i/8,.001)),.0016)
    for(let i=0;i<28;i++){
      const x=side*.919,t=(i+.52)/28
      const m=(u:number,b:number)=>point(cloth(x+u,t+b,.003),0x5ca4b3,.88)
      quad(m(-.014,-.008),m(-.014,.008),m(.014,.008),m(.014,-.008))
    }
    const t=side<0?0:1
    elastic(Array.from({length:11},(_,i)=>cloth(i/5-1,t,.001)),.0018)
  }
  const a=cloth(-.89,0),b=cloth(.89,0)
  elastic([a,v(-.016,-.068,.031),v(-.008,-.036,.006),v(-.006,0,.001),
    v(0,.005,.001),v(.006,.002,.001),v(.034,-.031,.019),v(.063,-.082,.051),b],.00165)
  elastic([cloth(-.88,1),v(.031,-.308,.09),v(.066,-.339,.099),v(.102,-.316,.106),cloth(.88,1)],.00169)
  const geo=new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

export class PlateMask {
  readonly mesh=new T.Mesh(sew(),coat(new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide}),'seat'))
  private rest=this.mesh.geometry.getAttribute('position').array.slice()
  private time=0
  private swing=0
  private sway=0
  private speed=0
  private drag=0
  private spring=0
  constructor(root:T.Group,screw:readonly [number,number,number]=[.246,.609,1.6546]){
    this.mesh.position.set(...screw)
    this.mesh.name='Hanging mask'
    this.mesh.userData.motionVertices=true
    this.mesh.receiveShadow=this.mesh.castShadow=true
    root.add(this.mesh)
  }
  update(dt:number,speed:number,steer:number,inside:boolean){
    this.mesh.visible=!inside
    dt=Math.min(.05,dt)
    const accel=clamp((speed-this.speed)/(dt||1),-15,15)
    this.speed=speed
    this.time+=dt
    const air=clamp(Math.abs(speed)/17,0,1),t=this.time
    // Damped pendulum, with small, faster flutter in the slipstream.
    const side=-clamp(steer*speed*speed*.056,-.62,.62)+air*sin(7*t)*.053
    const back=clamp(air*.37+accel*.029,0,.68)
    this.sway+=(42*(side-this.swing)-4.8*this.sway)*dt
    this.swing+=this.sway*dt
    this.spring+=(69*(back-this.drag)-6.2*this.spring)*dt
    this.drag=Math.max(0,this.drag+this.spring*dt)
    if(inside)return
    const p=this.mesh.geometry.getAttribute('position')
    const c=cos(this.swing),s=sin(this.swing),lift=sin(this.drag),down=cos(this.drag)
    const flutter=.0065*air,rest=this.rest
    for(let i=0;i<p.count;i++){
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2],u=Math.max(0,-y-.065)
      const wave=flutter*u*4*sin(t*29+.223*speed+56*y+29*x)
      p.setXYZ(i,x*c-y*s,(y+x*s)*c+(1-down)*u,z+u*lift+wave)
    }
    p.needsUpdate=true
    this.mesh.geometry.computeVertexNormals()
  }
  dispose(){
    this.mesh.material.dispose()
    this.mesh.geometry.dispose()
  }
}
