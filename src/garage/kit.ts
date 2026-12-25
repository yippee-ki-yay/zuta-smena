import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Forge,looks,wash,type Look,type PartMesh,isShared} from './forge'
import {leopard} from '../driver/interior'
import {colourOf,perksOf} from './catalogue'
import type {YugoState} from '../yugo'
import {perch,read,rear,top,yugo,type Shape} from '../cars/shape'

const {chrome,steel,gold,black,matt,carbon,red,white,yellow}=looks
const {sin,cos,PI,abs,sign}=Math
const {clamp,damp}=T.MathUtils
const TAU=2*PI

export interface Car{
  readonly root:T.Group
  readonly wheels:readonly PartMesh[]
  readonly lever:T.Object3D
  readonly contact:T.Object3D
  readonly lip:readonly T.Object3D[]
  readonly shape:Shape
  /** Let the body panels carry this along when they buckle. */
  bolt(mesh:PartMesh,on:boolean):void
  paint(colour:string):void
  gloves(on:boolean):void
  smokes(on:boolean):void
  /** Height of the body above stock, in metres. */
  ride:number
}
interface Fitting{
  /** Meshes on the body. Those in `bolted` take dents with it. */
  bolted?:PartMesh[]
  parts?:T.Object3D[]
  /** One copy on each wheel. */
  wheel?:()=>T.Object3D
  set?:(on:boolean)=>void
}

function barrel(f:Forge,lip:Look=chrome){
  // Bead, polished lip and a dark well behind the spokes.
  f.spin([[.176,.074],[.1745,.081],[.169,.083],[.1645,.078],[.161,.058],[.159,.02]],lip)
  f.spin([[.1605,.022],[.158,-.012],[.05,-.018],[.001,-.018]],matt)
  f.spin([[.112,-.004],[.109,.004],[.045,.004]],steel,40)
}
function spoke(outline:readonly (readonly [number,number])[],angle:number,depth:number,x:number,dish:(r:number)=>number){
  const shape=new T.Shape(outline.map(([r,w])=>new T.Vector2(r,w)))
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:3})
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+dish(Math.hypot(p.getX(i),p.getY(i))))
  g.computeVertexNormals()
  return g.rotateZ(angle).rotateY(PI/2).translate(x,0,0)
}
const both=(half:readonly (readonly [number,number])[])=>[...half,...half.map(([r,w])=>[r,-w] as [number,number]).reverse()]
function starRim(){
  const f=new Forge();barrel(f)
  const outline=both([[.018,.018],[.07,.0175],[.13,.0155],[.155,.024],[.163,.034]])
  for(let i=0;i<5;i++)f.add(spoke(outline,i*TAU/5,.016,.038,r=>.012*Math.max(0,1-r/.12)+.014*(r/.16)**2),chrome)
  f.spin([[.034,.04],[.034,.068],[.028,.073],[.0005,.074]],chrome,28).spin([[.021,.0745],[.019,.077],[.0005,.0775]],red,24)
  for(let i=0;i<5;i++){const a=(i+.5)*TAU/5;f.rod([.05,.026*cos(a),.026*sin(a)],[.077,.026*cos(a),.026*sin(a)],.0038,steel,.0038,6)}
  return f.mesh('Star rim')
}
function meshRim(){
  // The crossed bars are laid by hand: two leaning sets make the diamonds.
  const g=new Forge();barrel(g)
  for(let i=0;i<18;i++)for(const lean of [-.42,.42]){
    g.add(new T.BoxGeometry(.008,.13,.0062),gold,b=>b.rotateX(lean).translate(.057+.0035*sign(lean),.101,0).rotateX(i*TAU/18))
  }
  g.spin([[.05,.045],[.05,.064],[.04,.07],[.0005,.07]],gold,36).spin([[.026,.07],[.024,.08],[.0005,.081]],chrome,6)
  g.spin([[.161,.066],[.156,.0665],[.153,.06]],gold)
  for(let i=0;i<24;i++){const a=i*TAU/24;g.rod([.078,.1665*cos(a),.1665*sin(a)],[.0855,.1665*cos(a),.1665*sin(a)],.0026,gold,.0026,6)}
  return g.mesh('Mesh rim')
}
function neonRim(){
  const f=new Forge();barrel(f,black)
  for(let i=0;i<12;i++)f.add(spoke([[.03,-.007],[.1,-.004],[.158,.012],[.158,.027],[.1,.013],[.03,.007]],i*TAU/12,.007,.04,r=>.018*(r/.16)),carbon)
  f.spin([[.036,.036],[.036,.06],[.026,.068],[.0005,.069]],black,28)
  const ring=(r:number,x:number,hue:Look)=>f.add(new T.TorusGeometry(r,.0034,6,64),hue,g=>g.rotateY(PI/2).translate(x,0,0))
  ring(.1535,.071,[0x18e6ff,.4,0,3.1]);ring(.038,.064,[0xff2bd0,.4,0,3.1])
  return f.mesh('Neon rim')
}
function spinnerRim(){
  const f=new Forge();barrel(f)
  const outline=both([[.02,.022],[.09,.03],[.163,.041]])
  for(let i=0;i<5;i++)f.add(spoke(outline,i*TAU/5,.01,.034,r=>.01*(r/.16)),chrome)
  f.spin([[.03,.03],[.03,.07],[.0005,.07]],chrome,28)
  const wheel=f.mesh('Spinner rim'),s=new Forge()
  for(let i=0;i<3;i++)s.add(spoke(both([[.01,.014],[.05,.023],[.1,.017],[.152,.0015]]),i*TAU/3,.005,.077,r=>.006*(1-r/.15)),chrome)
  s.spin([[.03,.078],[.027,.093],[.0005,.098]],gold,28)
  const blades=s.mesh('Spinner',false)
  wheel.add(blades)
  return wheel
}
/** Bands painted on the sidewall. `wall` finds it: how far out the rubber is at this share of its height. */
function stripe(look:Look,wall:(share:number)=>[number,number],twice=false){
  const f=new Forge()
  const band=(a:number,b:number)=>{
    const [r0,x0]=wall(a),[r1,x1]=wall(b)
    f.spin([[r0,x0],[r1,x1]],look,56)
  }
  band(.456,.512)
  if(twice)band(.572,.633)
  return f.mesh('Tyre stripe',false)
}

// An aerofoil in z and y, flat side up: it pushes down, not up.
const foil=(z:number,y:number,chord:number,thick:number,tilt:number):[number,number][]=>
  Array.from({length:18},(_,i)=>{
    const t=i/18*TAU,u=.5-.5*cos(t),w=sin(t)*(1-u)**.5*thick
    const a=u*chord,b=(w<0?w*1.5:w*.5)
    return [z+a*cos(tilt)-b*sin(tilt),y+a*sin(tilt)+b*cos(tilt)]
  })
function rallyWing(){
  const f=new Forge()
  for(const x of [-.4,.4])f.slab([[1.06,1.352],[1.2,1.345],[1.385,1.492],[1.25,1.5]],.018,x,black)
  f.slab(foil(1.215,1.488,.2,.022,.2),1.16,0,red,12)
  f.box(1.16,.02,.006,0,1.544,1.408,black,[0,0,0],12)
  for(const x of [-.585,.585])f.slab([[1.19,1.44],[1.43,1.475],[1.435,1.575],[1.2,1.535]],.012,x,black)
  return f.mesh('Rally wing')
}
function gtWing(){
  const f=new Forge()
  for(const x of [-.33,.33]){
    f.slab([[1.0,1.36],[1.17,1.35],[1.3,1.52],[1.44,1.655],[1.36,1.665],[1.2,1.56],[1.1,1.45]],.014,x,steel)
    f.box(.055,.012,.18,x,1.361,1.085,steel)
  }
  f.slab(foil(1.3,1.655,.27,.024,.13),1.5,0,carbon,16)
  f.slab(foil(1.535,1.718,.1,.013,.52),1.5,0,yellow,16)
  for(const x of [-.755,.755]){
    f.slab([[1.26,1.56],[1.62,1.59],[1.655,1.81],[1.29,1.74]],.012,x,carbon)
    f.slab([[1.31,1.6],[1.45,1.612],[1.52,1.76],[1.38,1.735]],.0135,x,yellow)
  }
  return f.mesh('GT wing')
}
/** Distance of a table's value at x, for the curve of the bumpers. */
const along=(x:number,xs:readonly number[],zs:readonly number[])=>{
  x=abs(x)
  let i=1
  while(i<xs.length-1&&x>xs[i])i++
  const t=clamp((x-xs[i-1])/(xs[i]-xs[i-1]),0,1)
  return zs[i-1]+(zs[i]-zs[i-1])*t
}
/** The bumpers, seen from above. */
const frontZ=(s:Shape)=>(x:number)=>read(s.front,abs(x))
const rearZ=(s:Shape)=>(x:number)=>read(s.back,abs(x))
const tailX=[0,.3,.5,.7]
const tail=(x:number,y:number)=>{
  const rows:[number,number[]][]=[[.7,[1.655,1.648,1.634,1.613]],[.8,[1.657,1.648,1.635,1.614]],[.85,[1.64,1.634,1.62,1.6]],[.9,[1.622,1.613,1.597,1.573]],
    // The rear window, a little behind the frame around it.
    [.92,[1.5876,1.5785,1.561,1.54]],[1,[1.518,1.509,1.492,1.47]],[1.1,[1.431,1.421,1.403,1.38]]]
  let i=1
  while(i<rows.length-1&&y>rows[i][0])i++
  const [y0,a]=rows[i-1],[y1,b]=rows[i],t=clamp((y-y0)/(y1-y0),0,1)
  return along(x,tailX,a)*(1-t)+along(x,tailX,b)*t
}
function tread(f:Forge,x0:number,x1:number,y0:number,y1:number,z:(x:number)=>number,out:number){
  const w=x1-x0,h=y1-y0,g=new T.BoxGeometry(w,h,.008,Math.max(4,Math.round(w*14)),2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){const x=p.getX(i)+(x0+x1)/2;p.setXYZ(i,x,p.getY(i)+(y0+y1)/2,z(x)+out*.012+p.getZ(i))}
  f.add(g,steel)
  const nx=Math.round(w/.036),ny=Math.max(2,Math.round(h/.034))
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const x=x0+(i+.5)*w/nx,y=y0+(j+.5)*h/ny
    f.box(.021,.0055,.005,x,y,z(x)+out*.0175,chrome,[0,0,(i+j)%2?.78:-.78])
  }
  for(const x of [x0+.018,x1-.018])for(const y of [y0+.018,y1-.018])f.rod([x,y,z(x)+out*.014],[x,y,z(x)+out*.026],.009,black,.009,6)
}
function plates(s:Shape){
  const f=new Forge(),front=frontZ(s),z=s.nose-yugo.nose
  tread(f,-.51,-.275,.335,.462,front,-1);tread(f,.275,.51,.335,.462,front,-1)
  tread(f,-.72,.72,.385,.468,rearZ(s),1)
  // A skid plate from under the bumper back to the sump.
  f.slab([[-1.785+z,.33],[-1.5+z,.185],[-1.5+z,.178],[-1.79+z,.322]],1.16,0,steel,14)
  return f.mesh('Bumper plates')
}
function bullBar(){
  const f=new Forge(),z=-1.875
  f.pipe([[-.43,.27,-1.7],[-.43,.33,z+.03],[-.43,.6,z],[-.41,.735,z+.02],[-.33,.785,z+.03],[0,.79,z+.03],[.33,.785,z+.03],[.41,.735,z+.02],[.43,.6,z],[.43,.33,z+.03],[.43,.27,-1.7]],.024,chrome,90)
  f.pipe([[-.43,.52,z],[0,.52,z-.012],[.43,.52,z]],.019,chrome,20)
  for(const s of [-1,1]){
    f.pipe([[s*.42,.69,z+.01],[s*.62,.685,z+.05],[s*.75,.63,-1.76],[s*.765,.5,-1.735],[s*.72,.42,-1.74]],.017,chrome,36)
    f.pipe([[s*.14,.52,z],[s*.14,.785,z+.03]],.014,chrome,6)
    f.box(.09,.1,.05,s*.4,.4,-1.81,black)
    // Two rally lamps on the crossbar.
    const x=s*.265,y=.65
    f.rod([x,y,z+.075],[x,y,z-.02],.055,black,.073,24)
    f.rod([x,y,z-.021],[x,y,z-.028],.066,[0xffe9a8,.18,.1,.55],.063,24)
    f.add(new T.TorusGeometry(.069,.006,8,28),chrome,g=>g.translate(x,y,z-.022))
  }
  return f.mesh('Bull bar')
}
function tailpipes(){
  const f=new Forge()
  for(const x of [-.37,-.275]){
    f.add(new T.CylinderGeometry(.038,.035,.17,24,1,true),chrome,g=>g.rotateX(PI/2).translate(x,.186,1.71))
    f.add(new T.TorusGeometry(.037,.0045,8,24),chrome,g=>g.translate(x,.186,1.795))
    f.rod([x,.186,1.7],[x,.186,1.712],.034,matt)
  }
  f.rod([-.45,.19,1.56],[-.2,.19,1.56],.066,steel,.066,20)
  return f.mesh('Sport exhaust')
}
/** The big bottle on the rear shelf, or the shorter one a refill is shown with. */
function bottle(size=1){
  const f=new Forge(),blue:Look=[0x1453d8,.24,.25],y=.888
  f.rod([-.2,y,1.27],[.17,y,1.27],.064,blue,.064,26).ball(.03,.064,.064,-.2,y,1.27,blue,22).ball(.05,.064,.064,.17,y,1.27,blue,22)
  f.rod([-.06,y,1.27],[.06,y,1.27],.0652,white,.0652,26).rod([.2,y,1.27],[.27,y,1.27],.017,chrome)
  f.rod([.25,y,1.27],[.25,y+.05,1.27],.007,chrome).box(.02,.02,.18,-.13,.827,1.27,black).box(.02,.02,.18,.12,.827,1.27,black)
  const mesh=f.mesh('Nitro bottle',false)
  // Smaller about its own middle, standing on the same shelf.
  mesh.scale.setScalar(size);mesh.position.set(0,.817*(1-size),1.27*(1-size))
  return mesh
}

function print(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  const face=document.createElement('canvas')
  face.width=w;face.height=h
  draw(face.getContext('2d')!)
  const map=new T.CanvasTexture(face)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  // Cut out, not blended, so that it takes part in the motion buffers.
  return new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.38,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
}
/** Vinyl laid over the curve of the tailgate and its window. */
function sticker(name:string,x:number,y:number,w:number,h:number,mat:T.MeshStandardMaterial,s:Shape):PartMesh{
  const g=new T.PlaneGeometry(w,h,16,8),p=g.attributes.position,stock=s===yugo
  const down=stock?undefined:slope(s,y)
  for(let i=0;i<p.count;i++){
    const a=p.getX(i)+x,b=p.getY(i)
    if(down){const [y,z,ny,nz]=down(a,b);p.setXYZ(i,a,y+.006*ny,z+.006*nz)}
    else p.setXYZ(i,a,b+y,tail(a,b+y)+.0055)
  }
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat)
  mesh.name=name;mesh.receiveShadow=true
  return mesh
}
/** Follow the tail up or down from this height, so that a sloping window does not stretch the print. */
function slope(s:Shape,from:number){
  return (x:number,distance:number):[number,number,number,number]=>{
    const step=.01*sign(distance||1)
    let y=from,z=rear(s,x,y),left=abs(distance)
    for(let i=0;i<80&&left>1e-5;i++){
      const z2=rear(s,x,y+step),l=Math.hypot(step,z2-z),t=Math.min(1,left/l)
      y+=step*t;z+=(z2-z)*t;left-=l*t
    }
    const dz=rear(s,x,y+.01)-rear(s,x,y-.01),l=Math.hypot(.02,dz)
    return [y,z,-dz/l,.02/l]
  }
}
/** Low on the rear window. */
const onGlass=(s:Shape)=>s.backBase[1]+.36*(s.backTop[1]-s.backBase[1])
const fakeTaxi=(s:Shape)=>sticker('Sticker',0,s===yugo?.997:onGlass(s),.5,.15,print(840,252,c=>{
  c.fillStyle='#fff';c.beginPath();c.roundRect(0,0,840,252,44);c.fill()
  c.fillStyle='#0c0d0e';c.beginPath();c.roundRect(11,11,818,230,36);c.fill()
  c.textAlign='center';c.textBaseline='alphabetic'
  c.font='italic 800 150px "Barlow Condensed","Arial Narrow",sans-serif'
  c.fillStyle='#fff';c.fillText('FAKE',222,158,340)
  c.fillStyle='#ffc21c';c.beginPath();c.roundRect(410,38,392,140,16);c.fill()
  c.fillStyle='#0c0d0e';c.fillText('TAXI',606,158,350)
  for(let i=0;i<26;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#ffc21c':'#0c0d0e';c.fillRect(34+i*29.7,190+j*17,29.7,17)}
}),s)
const plinBadge=(s:Shape)=>sticker('Plin sticker',.4,s===yugo?.797:s.plate[1]+.02,.118,.118,print(256,256,c=>{
  c.fillStyle='#fff';c.beginPath();c.arc(128,128,127,0,TAU);c.fill()
  c.fillStyle='#0b6b3a';c.beginPath();c.arc(128,128,114,0,TAU);c.fill()
  c.fillStyle='#fff';c.textAlign='center';c.font='800 92px "Barlow Condensed","Arial Narrow",sans-serif';c.fillText('PLIN',128,146,190)
  c.font='700 32px "Barlow Condensed","Arial Narrow",sans-serif';c.fillText('AUTO-GAS',128,186,150)
}),s)

/** Something on a string or a spring, pushed about by the driving. */
class Swing{
  x=0;z=0
  private vx=0
  private vz=0
  constructor(private stiff:number,private drag:number){}
  step(dt:number,side:number,fore:number){
    for(let left=Math.min(dt,.06);left>1e-5;left-=.012){
      const h=Math.min(left,.012)
      this.vx+=(this.stiff*(side-this.x)-this.drag*this.vx)*h;this.x=clamp(this.x+this.vx*h,-.9,.9)
      this.vz+=(this.stiff*(fore-this.z)-this.drag*this.vz)*h;this.z=clamp(this.z+this.vz*h,-.9,.9)
    }
  }
}
function pine(hue:number,drop:number,lean:number,x=0,z=0){
  const s=new T.Shape(),half:[number,number][]=[[0,0],[.012,-.02],[.007,-.02],[.02,-.041],[.012,-.041],[.027,-.066],[.006,-.066],[.006,-.076],[.013,-.076],[.013,-.084]]
  half.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y))
  for(const [x,y] of half.slice(1).reverse())s.lineTo(-x,y)
  const f=new Forge(),paper:Look=[hue,.82,0]
  f.add(new T.ExtrudeGeometry(s,{depth:.0022,bevelEnabled:false}),paper,g=>g.translate(0,-drop,-.0011).rotateY(lean).translate(x,0,z))
  f.box(.02,.009,.0032,x,-drop-.056,z,white,[0,lean,0]).rod([0,0,0],[x,-drop,z],.0007,white,.0007,5)
  return f.mesh('Jelkica',false)
}
function dice(){
  const f=new Forge(),plush:Look=[0xd3182b,.98,0]
  for(const [x,drop,turn] of [[-.02,.062,.4],[.026,.09,-.5]]){
    const r=.0185
    const spots:[number,number,number][]=[]
    const six=(put:(u:number,v:number)=>[number,number,number])=>{for(const u of [-1,1])for(const v of [-1,0,1])spots.push(put(u*.0085,v*.0095))}
    six((u,v)=>[u,v,r]);six((u,v)=>[u,v,-r]);six((u,v)=>[r,v,u]);six((u,v)=>[-r,v,u])
    const place=(b:T.BufferGeometry)=>b.rotateY(turn).translate(x,-drop-r,0)
    f.add(new RoundedBoxGeometry(2*r,2*r,2*r,3,.006),plush,place)
    for(const [a,b,c] of spots)f.add(new T.SphereGeometry(.0031,8,6),white,q=>place(q.translate(a,b,c)))
    f.rod([x*.2,0,0],[x,-drop,0],.0007,white,.0007,5)
  }
  return f.mesh('Fuzzy dice',false)
}
function dog(){
  const coat:Look=[0x8a5528,.92,0],pale:Look=[0xd9b58a,.92,0],ink:Look=[0x120e0c,.3,0]
  const body=new Forge()
  body.ball(.026,.026,.038,0,.026,-.006,coat).ball(.02,.026,.019,0,.038,.02,coat).ball(.014,.02,.012,0,.034,.032,pale)
  for(const x of [-.016,.016])body.ball(.009,.009,.018,x,.009,.036,pale,10).ball(.011,.016,.018,x*1.3,.014,-.022,coat,10)
  body.rod([0,.03,-.04],[.006,.052,-.056],.005,coat,.003,8)
  const base=body.mesh('Dog',false),head=new Forge()
  head.ball(.0215,.02,.0215,0,.012,.004,coat).ball(.0125,.0105,.015,0,.006,.022,pale).ball(.005,.004,.004,0,.0115,.0365,ink,8)
  for(const x of [-1,1])head.ball(.0055,.017,.011,x*.0215,.007,-.002,[0x4e2d12,.95,0],10).ball(.0032,.0036,.0026,x*.0095,.017,.0225,ink,8)
  const nod=head.mesh('Dog head',false)
  nod.position.set(0,.062,.021)
  base.add(nod)
  base.position.set(.33,.814,-.54);base.rotation.y=-.55
  return {base,nod}
}
function can(){
  const f=new Forge()
  f.rod([0,0,0],[0,.112,0],.0205,[0x1f7fc4,.3,.6],.0205,24).rod([0,.03,0],[0,.082,0],.0207,white,.0207,24)
  f.rod([0,.112,0],[0,.122,0],.0205,chrome,.012,24).rod([0,.119,0],[0,.147,0],.0165,[0x0d3f79,.4,.1],.0165,24)
  const mesh=f.mesh('Deodorant',false)
  mesh.position.set(.52,.814,-.55)
  return mesh
}
function packet(){
  const f=new Forge()
  f.box(.056,.022,.086,0,.011,0,[0x5a1420,.35,.05]).box(.0565,.0225,.012,0,.011,-.018,gold).box(.03,.0006,.022,0,.0222,.016,gold)
  for(let i=0;i<3;i++)f.rod([-.015+i*.012,.012,-.043],[-.015+i*.012,.0125,-.053-.004*i],.0038,[0x6b3d1d,.8,0],.0038,8)
  const mesh=f.mesh('Cigarettes',false)
  mesh.position.set(.17,.814,-.56);mesh.rotation.y=.5
  return mesh
}
function knob(){
  const f=new Forge()
  f.add(new T.TorusGeometry(.0135,.0048,10,24),chrome,g=>g.rotateX(PI/2+.3).translate(0,.098,.031))
  f.add(new T.CylinderGeometry(.016,.028,.034,20),red,g=>g.translate(0,.017,.004))
  return f.mesh('Short shifter',false)
}

/** Move a part that was drawn for the Yugo to its place on another car. */
function at<M extends T.Object3D>(part:M,x:number,y:number,z:number){
  part.position.x+=x;part.position.y+=y;part.position.z+=z
  return part
}
/** Pull a wing to the end of the roof, or down to the edge of the boot. */
function wing(part:PartMesh,s:Shape){
  if(s===yugo)return part
  const {lid,y,z}=perch(s)
  part.geometry.scale(s.half/yugo.half,1,1)
  // Under the feet of both wings the Yugo's roof is at 1.35, 1.12 behind the seat.
  return at(part,0,y-1.353,z-(lid?1.30:1.20))
}
const pipes=(s:Shape):[number,number,number]=>{
  if(s===yugo)return [0,0,0]
  const [x,y]=s.exhaust??[-.45,.18]
  return [x+.3225,Math.max(.13,y-.02)-.186,s.stern-1.785]
}
/** The parcel shelf, below the lower edge of the rear window. */
function shelfOf(s:Shape){
  const z=s.backBase[2]-(s.boot?.36:.30)
  return {y:Math.min(s.belt+.02,top(s,0,z)-.17)-.817,z:z-1.27}
}

/** The parts from the shop, as they look on the car. Each is built the first time it is shown. */
export class Kit{
  private fittings=new Map<string,Fitting>()
  private on=new Set<string>()
  private stockIndex:{all:T.BufferAttribute;bare:T.BufferAttribute}[]
  private swing=new Swing(48,1.7)
  private nod=new Swing(130,3.1)
  private hanging:T.Object3D[]=[]
  private head?:T.Object3D
  private blades:{mesh:T.Object3D;wheel:T.Object3D;side:number}[]=[]
  private spin=0
  private phase=0
  private lastSpeed=0
  private lamp={sweep:{value:0},power:{value:0}}
  private glow={power:{value:0}}
  private dome?:T.MeshStandardMaterial
  private tubes?:T.Object3D
  private ground:T.Object3D[]=[]
  constructor(private car:Car){
    // Bare wheels keep the tyre and lose the pressed steel disc.
    this.stockIndex=car.wheels.map(w=>{
      w.geometry=w.geometry.clone()
      const all=w.geometry.index as T.BufferAttribute,p=w.geometry.attributes.position,keep:number[]=[]
      const inside=(i:number)=>Math.hypot(p.getY(i),p.getZ(i))<=car.shape.rim+(car.shape===yugo?0:.001)
      for(let i=0;i<all.count;i+=3){
        const t=[all.getX(i),all.getX(i+1),all.getX(i+2)]
        if(!t.every(inside))keep.push(...t)
      }
      return {all,bare:new T.BufferAttribute(new (all.array.constructor as Uint16ArrayConstructor)(keep),1)}
    })
  }
  /** Put these on the car and take everything else off. */
  show(ids:readonly string[]){
    const next=new Set(ids)
    for(const id of this.on)if(!next.has(id))this.switch(id,false)
    for(const id of next)if(!this.on.has(id))this.switch(id,true)
    this.on=next
    this.car.ride=perksOf(ids).lift
    this.car.paint(colourOf(ids))
    const bare=ids.some(id=>id.startsWith('rims-'))
    this.car.wheels.forEach((w,i)=>w.geometry.setIndex(bare?this.stockIndex[i].bare:this.stockIndex[i].all))
  }
  has(id:string){return this.on.has(id)}
  private switch(id:string,on:boolean){
    let f=this.fittings.get(id)
    if(!f){
      if(!on)return
      f=this.make(id)
      this.fittings.set(id,f)
      for(const m of [...f.bolted??[],...f.parts??[]])if(!m.parent)this.car.root.add(m)
      if(f.wheel){
        f.parts=this.car.wheels.map(w=>{
          const rim=f!.wheel!()
          w.add(rim)
          return rim
        })
        if(id==='rims-spin')this.blades=f.parts.map((rim,i)=>({mesh:rim.children[0],wheel:this.car.wheels[i],side:i&1?-1:1}))
      }
    }
    for(const m of f.parts??[])m.visible=on
    for(const m of f.bolted??[]){m.visible=on;this.car.bolt(m,on)}
    f.set?.(on)
  }
  private make(id:string):Fitting{
    const s=this.car.shape,shelf=s===yugo?{y:0,z:0}:shelfOf(s)
    switch(id){
      case 'rims-star':return {wheel:this.copies(()=>this.rim(starRim()))}
      case 'rims-mesh':return {wheel:this.copies(()=>this.rim(meshRim()))}
      case 'rims-neon':return {wheel:this.copies(()=>this.rim(neonRim()))}
      case 'rims-spin':return {wheel:this.copies(()=>this.rim(spinnerRim()))}
      case 'tyres-rain':return {wheel:this.copies(()=>stripe([0x3d9be8,.7,0],this.wall))}
      case 'tyres-sport':return {wheel:this.copies(()=>stripe([0xf4c419,.7,0],this.wall))}
      case 'tyres-slick':return {wheel:this.copies(()=>stripe([0xe0241c,.7,0],this.wall,true))}
      case 'gloves':return {set:on=>this.car.gloves(on)}
      case 'smokes':return {parts:[packet()],set:on=>this.car.smokes(on)}
      case 'shifter':{const k=knob();this.car.lever.add(k);return {parts:[k]}}
      case 'exhaust':return {bolted:[at(tailpipes(),...pipes(s))]}
      case 'nitro':return {parts:[at(bottle(),0,shelf.y,shelf.z)]}
      case 'nitro-fill':return {parts:[at(bottle(.72),0,shelf.y,shelf.z)]}
      case 'plin':return {bolted:[plinBadge(s)]}
      case 'fake-taxi':return {bolted:[fakeTaxi(s)]}
      case 'wing-lip':return {set:on=>{for(const p of this.car.lip)p.visible=on}}
      case 'wing-rally':return {bolted:[wing(rallyWing(),s)]}
      case 'wing-gt':return {bolted:[wing(gtWing(),s)]}
      case 'plates':return {bolted:[plates(s)]}
      case 'bullbar':return {bolted:[at(bullBar(),0,s===yugo?0:.02,s.nose-yugo.nose)]}
      case 'tree':return {parts:[this.hang([pine(0x1f8a3c,.034,.25)],0)]}
      case 'trees':return {parts:[this.hang([pine(0x1f8a3c,.03,.15,0,.006),pine(0xf2c22b,.052,.5,-.034,-.004),pine(0xd64a8f,.044,-.4,.034,-.01)],0)]}
      case 'dice':return {parts:[this.hang([dice()],.075)]}
      case 'deodorant':return {parts:[can()]}
      case 'dog':{const d=dog();this.head=d.nod;return {parts:[d.base]}}
      case 'leopard':return {set:on=>{leopard.value=on?1:0}}
      case 'neon':return this.underglow()
      case 'beacon':return this.beacon()
      default:return {}
    }
  }
  /** Blow a rim up to the size of these wheels and bring its face level with the tyre. */
  private rim(mesh:PartMesh){
    const s=this.car.shape
    if(s===yugo)return mesh
    const size=(s.rim+.004)/.1745
    mesh.scale.set(1,size,size)
    mesh.position.x=this.wall(.02)[1]-.0775
    return mesh
  }
  private wall=(share:number):[number,number]=>{
    const s=this.car.shape,r=s.rim+share*(s.radius-s.rim)
    if(s===yugo)return [r,.0785]
    // Read the bulge of the tyre off the wheel itself.
    const p=this.car.wheels[0].geometry.attributes.position
    let below=[0,0],above=[9,0]
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),q=Math.hypot(p.getY(i),p.getZ(i))
      if(x<=0)continue
      if(q<=r&&(q>below[0]+.002||q>below[0]-.002&&x>below[1]))below=[q,x]
      if(q>=r&&(q<above[0]-.002||q<above[0]+.002&&x>above[1]))above=[q,x]
    }
    const t=above[0]>below[0]?(r-below[0])/(above[0]-below[0]):0
    return [r,below[1]+(above[1]-below[1])*clamp(t,0,1)+.0022]
  }
  /** The first call builds the part. The others reuse its shape. */
  private copies(build:()=>PartMesh){
    let first:PartMesh|undefined
    return ()=>first?first.clone():first=build()
  }
  private hang(things:T.Object3D[],x:number){
    const pivot=new T.Group()
    pivot.name='Mirror charm'
    pivot.position.set(x,1.178,-.3)
    pivot.add(...things)
    this.hanging.push(pivot)
    return pivot
  }
  private underglow():Fitting{
    const f=new Forge(),light:Look=[0xb43cff,.4,0,3.4]
    const s=this.car.shape,side=s.half-.08,run=s.wheelbase/2-.355,y=.2-.6*s.lift,wide=2*(s.half-yugo.half),long=s.stern-s.nose-3.515
    for(const x of [-side,side])f.rod([x,y,s.shift-run],[x,y,s.shift+run],.009,light,.009,8)
    f.rod([-.5,y,s.nose+.285],[.5,y,s.nose+.285],.009,light,.009,8).rod([-.15,y+.005,s.stern-.23],[.5,y+.005,s.stern-.23],.009,light,.009,8)
    const spill=wash('Underglow',3.5+wide,5.6+long,`
      vec2 q=abs(m)-vec2(${(.60+wide/2).toFixed(3)},${(1.62+long/2).toFixed(3)});
      float d=length(max(q,0.))+min(max(q.x,q.y),0.);
      float edge=1.-smoothstep(.75,1.,max(abs(vUv.x),abs(vUv.y)));
      light=vec3(.50,.10,1.25)*power*edge*(d>0.?exp(-d*3.9):.55+.45*exp(d*3.));`,this.glow)
    this.car.root.add(spill)
    this.ground.push(spill)
    this.tubes=f.mesh('Neon tubes',false)
    return {parts:[this.tubes,spill]}
  }
  private beacon():Fitting{
    const f=new Forge()
    f.rod([0,-.014,0],[0,.02,0],.068,black,.064,28).add(new T.TorusGeometry(.063,.005,8,32),chrome,g=>g.rotateX(PI/2).translate(0,.021,0))
    const base=f.mesh('Beacon'),glass=new T.MeshStandardMaterial({color:0x0b2fd0,roughness:.12,metalness:.1,emissive:0x1d55ff,emissiveIntensity:0})
    // The mirror behind the glass turns, and with it the bright side.
    glass.customProgramCacheKey=()=>'beacon'
    glass.onBeforeCompile=p=>{
      p.uniforms.sweep=this.lamp.sweep
      p.vertexShader='varying vec3 vDome;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDome=position;')
      p.fragmentShader='uniform float sweep;\nvarying vec3 vDome;\n'+p.fragmentShader.replace('#include <emissivemap_fragment>',`
        float facing=dot(normalize(vDome.xz+1e-5),vec2(cos(sweep),sin(sweep)));
        totalEmissiveRadiance*=.16+2.7*pow(abs(facing),7.);
        diffuseColor.rgb*=.8+.35*step(.5,fract(atan(vDome.z,vDome.x)*5.1));`)
    }
    this.dome=glass
    const dome=new T.Mesh(new T.LatheGeometry([[.056,.02],[.056,.07],[.051,.092],[.036,.107],[.0005,.112]].map(([r,y])=>new T.Vector2(r,y)),32),glass)
    dome.name='Beacon glass'
    base.add(dome)
    const s=this.car.shape,z=s===yugo?-.03:Math.max(-.03,s.screenTop[2]+.2)
    base.position.set(-.33,s===yugo?1.379:top(s,-.33,z)+.012,z);base.rotation.z=.07
    const sweep=wash('Beacon sweep',17,17,`
      float r=length(m);
      float beam=pow(abs(dot(m/max(r,.01),vec2(cos(sweep),sin(sweep)))),26.);
      light=vec3(.05,.17,1.5)*power*(1.-smoothstep(5.,8.4,r))*(beam*1.5/(1.+.12*r*r)+.10*exp(-.3*r));`,this.lamp)
    this.car.root.add(sweep)
    this.ground.push(sweep)
    return {parts:[base,sweep]}
  }
  update(s:YugoState){
    if(!this.on.size)return
    const dt=Math.min(.06,s.dt??0)
    this.phase=(this.phase+dt)%600
    const outside=!s.cockpit&&this.car.contact.visible
    const dark=s.night?1:s.period===1?.55:.25
    if(this.has('neon')){
      this.glow.power.value=dark*(.93+.07*sin(this.phase*3.1))
      this.ground.find(g=>g.name==='Underglow')!.visible=outside
    }
    if(this.has('beacon')){
      const lit=!!s.beacon
      if(lit)this.lamp.sweep.value=(this.lamp.sweep.value+dt*8.2)%TAU
      this.dome!.emissiveIntensity=lit?2.2:0
      this.lamp.power.value=lit?dark:0
      this.ground.find(g=>g.name==='Beacon sweep')!.visible=lit&&(s.grounded??true)
    }
    // Light lies on the road: undo the body's own lean and height.
    for(const g of this.ground)if(g.visible){
      g.quaternion.copy(this.car.contact.quaternion)
      g.position.copy(this.car.contact.position)
      g.position.y+=.012
    }
    if(this.blades.length&&this.has('rims-spin')){
      const wheel=s.speed/this.car.shape.radius
      // They are dragged along slowly and run on for a long time.
      this.spin=damp(this.spin,wheel,abs(wheel)>abs(this.spin)?1.15:.2,dt)
      for(const b of this.blades)b.mesh.rotation.x+=((this.spin-wheel)*b.side*dt)%TAU
    }
    if(this.hanging.length||this.head){
      const accel=dt?clamp((s.speed-this.lastSpeed)/dt,-14,14):0,side=clamp(s.steer*s.speed*s.speed*.042,-.75,.75)
      this.lastSpeed=s.speed
      const tremble=Math.min(1,abs(s.speed)/9)
      this.swing.step(dt,-side+.02*tremble*sin(this.phase*7.3),-accel*.045+.03*tremble*sin(this.phase*5.1))
      this.nod.step(dt,-side*.5,.05*sin(this.phase*2.2)+accel*.05+.16*tremble*sin(this.phase*9.7))
      for(const h of this.hanging)h.rotation.set(-this.swing.z,.35*this.swing.x,this.swing.x)
      this.head?.rotation.set(this.nod.z,0,this.nod.x)
    }
  }
  dispose(){
    for(const f of this.fittings.values())for(const m of [...f.parts??[],...f.bolted??[]])m.traverse(o=>{
      if(o instanceof T.Mesh){
        o.geometry.dispose()
        for(const mat of [o.material].flat() as T.MeshStandardMaterial[])if(!isShared(mat)){mat.map?.dispose();mat.dispose()}
      }
    })
  }
}
