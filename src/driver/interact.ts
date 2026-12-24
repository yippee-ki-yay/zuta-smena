import * as T from 'three'
import type {View} from '../view'
import type {Yugo} from '../yugo'
import type {Radio} from '../radio'
import {lookSlop,type Action} from '../input'

const labels={
  gearbox:'Change gearbox mode · G',
  horn:'Horn · Hold H or press the pad',
  volume:'Radio power · K   /   Scroll for volume',
  tuning:'Tune · click or scroll',
  dial:'Open radio · V',
  shifter:'Left click to shift up · right click to shift down',
  lights:'Headlights · L',
  hazard:'Hazard lights · /',
}
type Hit=keyof typeof labels

// Pick against the physical controls in vehicle coordinates. Projection
// follows the car's spring travel and any user head movement.
export class CabinInput {
  private point=new T.Vector3()
  private lever=new T.Vector3()
  private held?:{x:number,y:number,pointer:number,slop:number,object?:Hit}
  private hint=document.createElement('span')
  private timer=0
  private beepUntil=0
  private nextNotch=0
  get horn(){return this.held?.object==='horn'||performance.now()<this.beepUntil}
  constructor(private canvas:HTMLCanvasElement,private view:View,private car:Yugo,private radio:Radio,
    private active:()=>boolean,private command:(action:Action)=>void){
    this.hint.id='cab-control'
    this.hint.hidden=true
    document.getElementById('hud')!.append(this.hint)
    canvas.addEventListener('pointerdown',e=>{
      if(!this.available())return
      this.hide()
      this.held={x:e.clientX,y:e.clientY,pointer:e.pointerId,slop:lookSlop(e.pointerType),object:this.pick(e)}
      if(this.held.object==='horn')this.beepUntil=performance.now()+95
    })
    canvas.addEventListener('pointermove',e=>{
      if(this.held?.pointer===e.pointerId){
        // Past the slop the press has become a look and lets the control go.
        // So does a button that came up where nothing reported it.
        if(e.pointerType==='mouse'&&e.buttons===0||
          Math.hypot(e.clientX-this.held.x,e.clientY-this.held.y)>this.held.slop)this.held=undefined
        return
      }
      if(!this.available()){this.hide();return}
      if(e.pointerType!=='mouse'||e.buttons!==0)return
      const hit=this.pick(e)
      if(!hit){this.hide();return}
      this.canvas.classList.add('interact')
      this.hint.textContent=labels[hit]
      this.hint.hidden=false
      this.hint.style.left=Math.min(e.clientX+17,innerWidth-this.hint.offsetWidth-12)+'px'
      this.hint.style.top=Math.max(8,e.clientY-43)+'px'
      clearTimeout(this.timer)
      this.timer=window.setTimeout(()=>this.hide(),1950)
    })
    canvas.addEventListener('pointerup',e=>{
      const prev=this.held
      this.held=undefined
      if(!prev?.object||prev.pointer!==e.pointerId||!this.available()||
        Math.hypot(e.clientX-prev.x,e.clientY-prev.y)>prev.slop)return
      this.apply(prev.object,e.button===2?-1:1,false)
    })
    canvas.addEventListener('pointercancel',()=>{this.held=undefined;this.hide()})
    // A press taken off the canvas ends over a menu or the map, where its
    // release is never seen here. The horn must not wait for it.
    canvas.addEventListener('lostpointercapture',e=>{if(this.held?.pointer===e.pointerId)this.held=undefined})
    canvas.addEventListener('pointerleave',()=>this.hide())
    canvas.addEventListener('wheel',e=>{
      if(!this.available()||!e.deltaY||e.ctrlKey||e.metaKey)return
      const hit=this.pick(e)
      if(hit!=='volume'&&hit!=='tuning'&&hit!=='shifter')return
      e.preventDefault()
      if(performance.now()<this.nextNotch)return
      this.nextNotch=performance.now()+(hit==='volume'?67:279)
      this.apply(hit,e.deltaY<0?1:-1,true)
    },{passive:false})
  }
  // Pausing, the map, a wreck or a lost window drops whatever was pressed.
  letGo(){
    this.held=undefined
    this.beepUntil=0
    this.hide()
  }
  private hide(){
    this.hint.hidden=true
    this.canvas.classList.remove('interact')
  }
  private available(){return this.view.inCabin&&!this.view.lookingBack&&this.active()}
  private apply(hit:Hit,sign:number,scroll:boolean){
    switch(hit){
      case 'gearbox':this.command('gearbox');break
      case 'horn':break
      case 'volume':if(scroll)this.radio.adjust(sign);else this.command('power');break
      case 'dial':this.command('radio');break
      case 'tuning':this.command(sign>0?'tuneNext':'tunePrev');break
      case 'shifter':this.command(sign>0?'upshift':'downshift');break
      case 'hazard':this.command('hazard');break
      case 'lights':this.command('lights');break
    }
  }
  private pick(e:MouseEvent){
    const rect=this.canvas.getBoundingClientRect(),cam=this.view.camera
    const x=e.clientX-rect.left,y=e.clientY-rect.top
    const near=(u:number,v:number,w:number,rx:number,ry=rx,min=11)=>{
      const p=this.point.set(u,v,w).applyMatrix4(this.car.root.matrixWorld)
      const scale=rect.height*.5*cam.projectionMatrix.elements[5]/Math.max(.15,cam.position.distanceTo(p))
      p.project(cam)
      if(p.z<0||p.z>1)return false
      const dx=(p.x+1)*.5*rect.width-x,dy=(1-p.y)*.5*rect.height-y
      return (dx/Math.max(min,rx*scale))**2+(dy/Math.max(min,ry*scale))**2<1
    }
    if(near(-.303,.834,-.415,.042,.022))return 'gearbox'
    if(near(-.344,.752,-.266,.085,.05))return 'horn'
    const q=this.car.shiftKnob(this.lever)
    if(near(q.x,q.y,q.z,.052,.049,17))return 'shifter'
    if(near(-.079,.451,-.353,.032,.038))return 'volume'
    if(near(.079,.451,-.353,.032,.038))return 'tuning'
    if(near(0,.45,-.367,.067,.033))return 'dial'
    if(near(-.615,.721,-.43,.024,.035))return 'lights'
    if(near(-.563,.721,-.43,.024,.035))return 'hazard'
    return undefined
  }
}
