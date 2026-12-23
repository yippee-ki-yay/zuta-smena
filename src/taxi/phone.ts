import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {coat} from '../driver/surface'
import {instrumentGlass} from '../driver/coachwork'
import {Minimap} from '../minimap'
import {drawPhone,W,H} from './phone-screen'
import type {TaxiShift} from './dispatch'
import type {Roads} from '../geo'
import type {VehicleState} from '../physics'
import type {Navigation} from '../navigation'
import type {Yugo} from '../yugo'
import type {View} from '../view'
import type {Action} from '../input'

function screenGeometry(width:number,height:number,radius:number){
  const a=width*.5,b=height*.5,r=radius
  const shape=new T.Shape()
  shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r)
  shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b)
  shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r)
  shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b)
  const geo=new T.ShapeGeometry(shape,5)
  const uv=geo.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/width+.5,uv.getY(i)/height+.5)
  return geo
}

/** Retract the mount toward the windscreen on narrower displays.
 * The joint lifts over the forearm, then tips the lower corner out
 * of the way so the phone can sit below the driver's door mirror. */
export function placeHandset(root:T.Group,aspect=1.515){
  const slide=Math.max(0,Math.min(1,(1.515-aspect)/.23))
  root.position.set(-.613-.004*slide,.934+(.042-.048*slide)*slide,-.102-.053*slide)
  root.rotation.set(-.256+.11*slide,.478+.22*slide,-.033-.13*slide,'YXZ')
}

function mount(parent:T.Group,face:T.Texture){
  const root=new T.Group(),plastic:T.BufferGeometry[]=[]
  root.name='VOZI dash mount'
  placeHandset(root)
  root.scale.setScalar(.91)
  const block=(x:number,y:number,z:number,w:number,h:number,d:number,r:number,col:number)=>{
    const geom=new RoundedBoxGeometry(w,h,d,2,r)
    const c=new T.Color(col)
    const colors=new Float32Array(geom.getAttribute('position').count*3)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    geom.setAttribute('color',new T.BufferAttribute(colors,3))
    plastic.push(geom.translate(x,y,z))
  }
  block(0,0,-.007,.109,.206,.014,.006,0x272832)
  block(0,0,-.002,.106,.203,.004,.002,0x0b0c0e)
  block(0,0,-.022,.098,.082,.02,.008,0x2b2d30)
  for(const k of [-1,1]){
    block(k*.055,-.014,-.011,.012,.042,.034,.004,0x1f2226)
    block(k*.053,-.014,.004,.009,.039,.007,.002,0x2b2e31)
    block(k*.055,.039,-.007,.002,.023,.005,.001,0x93908f)
  }
  block(0,-.108,-.007,.018,.014,.009,.003,0x211f1f)
  // The bracket runs back to the dashboard. A separate flexible lead
  // curls around its underside and disappears under the trim.
  root.updateMatrix()
  const local=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyMatrix4(root.matrix.clone().invert())
  const pipe=(path:T.Vector3[],r:number,col:number)=>{
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(path),18,r,8).toNonIndexed()
    const c=new T.Color(col),colors=new Float32Array(g.getAttribute('position').count*3)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    plastic.push(g)
  }
  pipe([new T.Vector3(0,0,-.022),local(-.633,.878,-.245),local(-.636,.797,-.364),local(-.619,.805,-.47)],.010,0x222326)
  pipe([new T.Vector3(0,-.109,-.007),new T.Vector3(.003,-.133,-.021),local(-.602,.584,-.257),
    local(-.574,.535,-.322),local(-.57,.581,-.49)],.0029,0x17181c)
  const hardware=new T.Mesh(mergeGeometries(plastic),new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.18}))
  for(const g of plastic)g.dispose()
  coat(hardware.material,'rubber')
  hardware.receiveShadow=true
  // Cover glass shares the glare treatment of the two instrument dials.
  // The emissive map is kept in display space by the final colour pass.
  const glass=instrumentGlass(face)
  glass.toneMapped=false
  glass.emissiveIntensity=.979
  glass.specularIntensity=.084
  const screen=new T.Mesh(screenGeometry(.098,.196,.008),glass)
  screen.position.z=.00045
  screen.name='VOZI · map and ride offers'
  root.add(hardware,screen)
  parent.add(root)
  return {root,screen,hardware}
}

export class DashboardPhone{
  private canvas=document.createElement('canvas')
  private ctx:CanvasRenderingContext2D
  private texture:T.CanvasTexture
  private kit
  private map:Minimap
  private wrapper=document.createElement('div')
  private accept:HTMLButtonElement
  private decline:HTMLButtonElement
  private location:HTMLElement
  private details:HTMLElement
  private path:HTMLButtonElement
  private previous=''
  private dirty=true
  private since=0
  private corners=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([x,y])=>new T.Vector3(x*.049,y*.098,0))
  private points=this.corners.map(()=>new T.Vector3())
  constructor(container:HTMLElement,private car:Yugo,roads:Roads,private view:View,private taxi:TaxiShift,private nav:Navigation,command:(a:Action)=>void){
    this.map=new Minimap(roads)
    this.canvas.width=W;this.canvas.height=H
    this.ctx=this.canvas.getContext('2d',{alpha:false})!
    this.texture=new T.CanvasTexture(this.canvas)
    this.texture.colorSpace=T.SRGBColorSpace
    this.texture.anisotropy=4
    this.kit=mount(car.root,this.texture)
    const wrap=this.wrapper
    wrap.className='vozi-phone'
    wrap.setAttribute('role','group');wrap.setAttribute('aria-label','VOZI taxi phone')
    wrap.innerHTML=`<button class="drive-minimap" aria-keyshortcuts="M" title="Open city map (M)"></button>
      <button id="ride-yes" aria-keyshortcuts="Enter"></button>
      <button id="ride-no" title="Skip ride (Backspace)" aria-label="Skip ride" aria-keyshortcuts="Backspace"></button>
      <span class="drive-minimap-street assistive"></span><output class="assistive" id="ride-state" aria-live="polite"></output>`
    this.location=wrap.querySelector('span')!
    this.details=wrap.querySelector('output')!
    this.accept=wrap.querySelector('#ride-yes')!
    this.decline=wrap.querySelector('#ride-no')!
    this.path=wrap.querySelector('.drive-minimap')!
    this.path.onclick=()=>command('map')
    this.accept.onclick=()=>command('accept')
    this.decline.onclick=()=>command('skip')
    wrap.prepend(this.canvas)
    container.append(wrap)
    document.fonts.ready.then(()=>this.dirty=true)
  }
  tap(yes:boolean){
    if(!this.kit.root.visible||!this.view.inCabin||this.view.consoleView||this.view.lookingBack)return
    const {root}=this.kit
    root.updateMatrix()
    const point=new T.Vector3(yes?.014:-.0325,-.077,.001).applyMatrix4(root.matrix)
    this.car.arms.tapPhone(point,root.quaternion)
  }
  private position(){
    const {root,screen}=this.kit
    const v=this.view,cam=v.camera
    const active=v.inCabin&&!v.lookingBack
    root.visible=active
    let projected=false
    if(active){
      placeHandset(root,cam.aspect)
      screen.updateWorldMatrix(true,false)
      cam.updateMatrixWorld()
      for(let i=0;i<4;i++)this.points[i].copy(this.corners[i]).applyMatrix4(screen.matrixWorld).project(cam)
      const [a,b,c,d]=this.points
      const x0=(Math.min(a.x,c.x)+1)*innerWidth*.5,y0=(1-Math.max(a.y,b.y))*innerHeight*.5
      const w=(Math.max(b.x,d.x)+1)*innerWidth*.5-x0,h=(1-Math.min(c.y,d.y))*innerHeight*.5-y0
      const feasible=cam.aspect>=1.29&&w>=125&&h>=226
      projected=feasible&&x0>-w*.018&&x0+w<innerWidth*1.05&&y0+h<innerHeight*1.06&&a.z>0&&a.z<1
      if(projected){
        const style=this.wrapper.style
        style.transform='translate3d('+Math.round(x0)+'px,'+Math.round(y0)+'px,0)'
        style.width=Math.round(w)+'px';style.height=Math.round(h)+'px'
      }
      // Looking away from the handset in the cabin should take the glass
      // out of frame too. Narrow touch screens use the compact phone.
      root.visible=cam.aspect>=1.29&&innerHeight>=610
      if(!root.visible)projected=false
    }
    const hidden=root.visible&&!projected&&(v.consoleView||v.hold>0||Math.abs(v.orbit)>.18||v.tilt>.18||this.car.arms.glance.pitch>.1)
    if(!projected&&!hidden)root.visible=false
    const wrap=this.wrapper
    if(!projected&&wrap.hasAttribute('style'))wrap.removeAttribute('style')
    wrap.hidden=hidden
    wrap.classList.toggle('mounted',projected)
  }
  update(dt:number,s:VehicleState,street:string){
    const t=this.taxi
    this.position()
    this.since+=dt
    const label=t.stage+'-'+t.fare.id+'-'+t.message+'-'+!!t.messageFor+'-'+t.challenge.status+'-'+t.prompt+'-'+(this.nav.step?.street||'')
    const changed=this.previous!==label
    if(!changed&&!this.dirty&&this.since<1/18)return
    this.since=0;this.dirty=false;this.previous=label
    if(!this.car.arms.touchingPhone||!this.kit.root.visible){
      drawPhone(this.ctx,this.map,s,street,t,this.nav)
      this.texture.needsUpdate=true
    }
    if(street!==this.location.textContent){
      this.location.textContent=street
      this.path.setAttribute('aria-label','Open city map at '+street)
    }
    if(changed){
      this.wrapper.dataset.state=t.stage
      this.wrapper.inert=t.wrecked
      this.accept.hidden=t.active||t.wrecked
      this.decline.hidden=t.active||t.stage==='off'||t.wrecked
      this.accept.title=t.prompt+' (Enter)'
      this.accept.setAttribute('aria-label',t.prompt+(t.stage==='offer'?' ride':''))
      this.details.textContent=t.wrecked?'Shift over · Yugo out of service':[t.stage,t.fare.name,t.fare.pickup.title,t.fare.drop.title,t.message].join(' · ')
    }
  }
  dispose(){
    this.wrapper.remove();this.kit.root.removeFromParent()
    for(const mesh of [this.kit.screen,this.kit.hardware]){mesh.geometry.dispose();mesh.material.dispose()}
    this.texture.dispose();this.map.dispose()
  }
}
