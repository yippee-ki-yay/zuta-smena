import {read,rings,clamp,mix,dist,tileKey,XMIN,XMAX,ZMIN,ZMAX,type XZ,type Road,type Roads,type RawBuilding} from './geo'
import {extent,grayOutside,grid,hasTile,inside,zonePath} from './area'
import {airport,mapDestinations} from './places'
import {fuelSites} from './fuel/sites'
import {pumpStop} from './fuel/bay'
import type {Route,Position,Destination} from './navigation'
import {passages,span} from './passages'
import {ground as airfield,runways} from './airport/field'

const overviewLabels=new Set([airport.title,'Surčin','Zvezdara','Mirijevo','Mali Mokri Lug','Kaluđerica','Zemun','Rakovica',
  'Medaković','Vidikovac','Žarkovo','Banjica','Kumodraž','Veliki Mokri Lug','Altina'])
type Marker={x:number;z:number;value:Destination;pump?:boolean}
type District=[string,number,number,string]
const fill=(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string)=>{
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function trace(p:Path2D,points:XZ[]){
  p.moveTo(points[0].x,points[0].z)
  for(let i=1;i<points.length;i++)p.lineTo(points[i].x,points[i].z)
}
function addRing(p:Path2D,r:number[],x=0,z=0,k=1){
  p.moveTo(x+r[0]*k,z+r[1]*k)
  for(let i=2;i<r.length;i+=2)p.lineTo(x+r[i]*k,z+r[i+1]*k)
  p.closePath()
}
const avg=(r:Road)=>Math.min(5,Math.floor((r.idx+1)/2))
const font=(size:number,w=680)=>w+' '+size+'px "Manrope Variable", sans-serif'
export class Chart {
  private c:CanvasRenderingContext2D
  private x=0
  private z=0
  private s=.2
  private scheduled=false
  private w=1
  private h=1
  private left=0
  private lower=0
  private markers:Marker[]=[]
  private zones:District[]=[]
  private painted=new Map<string,Path2D|null>()
  private overview=Array.from({length:6},()=>new Path2D())
  private water:Path2D[]=[]
  private beaches=new Path2D()
  private green=new Path2D()
  private airfield=new Path2D()
  private runways=new Path2D()
  private zone=zonePath()
  /** Showing the detailed area, or the whole map with the old part around it. */
  private full?:'zone'|'map'='zone'
  private dragStart?:XZ
  private panning=false
  private pointers=new Map<number,XZ>()
  pos!:Position
  route?:Route
  future?:Route
  selection?:Destination
  constructor(private canvas:HTMLCanvasElement,private roads:Roads,private pick:(p:XZ,value?:Destination)=>void){
    this.c=canvas.getContext('2d',{alpha:false})!
    read<District[]>('./map/districts.bg').then(labels=>{this.zones=labels.filter(([name])=>!name.includes('(')&&name!=='Beograd');this.invalidate()})
    for(const r of roads.roads)if(r.points.length)trace(this.overview[avg(r)],r.points)
    for(const poly of roads.beaches)for(const r of poly)addRing(this.beaches,r)
    for(const poly of roads.green)for(const r of poly)addRing(this.green,r)
    for(const poly of airfield)for(const r of poly)addRing(this.airfield,r.flat())
    for(const {a,b} of runways){this.runways.moveTo(...a);this.runways.lineTo(...b)}
    for(const poly of roads.water){
      const p=new Path2D()
      for(const r of poly)addRing(p,r)
      this.water.push(p)
    }
    const at=(e:MouseEvent)=>{
      const box=canvas.getBoundingClientRect()
      return {x:(e.clientX-box.left)*canvas.clientWidth/box.width,z:(e.clientY-box.top)*canvas.clientHeight/box.height}
    }
    const pinch=()=>{const [a,b]=this.pointers.values();return dist(a,b)||1}
    canvas.addEventListener('pointerdown',e=>{
      canvas.setPointerCapture(e.pointerId)
      this.pointers.set(e.pointerId,at(e))
      this.dragStart=at(e);this.panning=this.pointers.size>=2
    })
    canvas.addEventListener('pointermove',e=>{
      const a=this.pointers.get(e.pointerId),p=at(e)
      if(!a){
        canvas.style.cursor=this.hit(p)?'pointer':'crosshair'
        return
      }
      if(this.pointers.size===2){
        const old=pinch()
        this.pointers.set(e.pointerId,p)
        const [u,v]=this.pointers.values()
        this.zoom(pinch()/old,(u.x+v.x)/2,(u.z+v.z)/2)
        return
      }
      if(this.dragStart&&dist(this.dragStart,p)>4)this.panning=true
      this.pointers.set(e.pointerId,p)
      if(this.panning){
        this.full=undefined
        this.x-=(p.x-a.x)/this.s;this.z-=(p.z-a.z)/this.s
        canvas.style.cursor='grabbing'
        this.invalidate()
      }
    })
    canvas.addEventListener('pointerup',e=>{
      const p=at(e)
      if(this.pointers.size===1&&!this.panning){
        const marker=this.hit(p)
        this.pick(marker?.value||this.unproject(p),marker?.value)
      }
      this.pointers.delete(e.pointerId)
      canvas.style.cursor='crosshair'
    })
    canvas.addEventListener('lostpointercapture',e=>this.pointers.delete(e.pointerId))
    canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      const p=at(e)
      this.zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode===1?.055:.0026),-1.4,1.4)),p.x,p.z)
    },{passive:false})
  }
  private hit(q:XZ){
    return this.markers.find(m=>dist(q,m)<16)
  }
  private px(x:number){return (x-this.x)*this.s+(this.left+this.w)/2}
  private pz(z:number){return (z-this.z)*this.s+(this.h-this.lower)/2}
  private unproject(p:XZ){
    return {x:(p.x-this.px(0))/this.s,z:(p.z-this.pz(0))/this.s}
  }
  private scaleFor({west,east,north,south}:typeof extent){
    const margin=this.w>715?92:34
    return Math.min(Math.max(100,this.w-this.left-margin)/(east-west),
      Math.max(100,this.h-this.lower-74)/(south-north))
  }
  private minScale(){return this.scaleFor(grid)}
  resize(){
    this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight
    const scale=Math.min(2,window.devicePixelRatio||1)
    this.canvas.width=this.w*scale;this.canvas.height=this.h*scale
    this.left=innerWidth>715?352:0
    this.lower=innerWidth<=715?Math.min(this.h*.5,(document.getElementById('mapShelf')?.offsetHeight??282)+12):0
    if(this.full)this.overviewPosition(this.full)
    this.invalidate()
  }
  zoom(factor:number,x=(this.left+this.w)/2,z=(this.h-this.lower)/2){
    const focus=this.unproject({x,z})
    this.s=clamp(this.s*factor,this.minScale(),4.2)
    const now=this.unproject({x,z})
    this.x+=focus.x-now.x;this.z+=focus.z-now.z
    this.full=this.s<=this.minScale()+.00001?'map':undefined
    if(this.full)this.overviewPosition(this.full)
    this.invalidate()
  }
  center(you:Position,route?:Route){
    this.pos=you
    this.resize()
    this.route=route;this.selection=route?.destination
    if(route)this.fit(route.points)
    else this.overviewPosition()
    this.invalidate()
  }
  overviewPosition(full:'zone'|'map'='zone'){
    // Keep the airport and both runways in view when opening the city map.
    const area=full==='zone'?{...extent,west:grid.west}:grid
    this.full=full
    this.s=this.scaleFor(area)
    this.x=(area.west+area.east)/2+(this.left?16/this.s:0)
    this.z=(area.north+area.south)/2
    this.invalidate()
  }
  locate(){this.full=undefined;this.s=Math.max(this.s,.55);this.x=this.pos.x;this.z=this.pos.z;this.invalidate()}
  fit(points:XZ[]){
    this.full=undefined
    let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity
    for(const {x,z} of points){
      xmin=Math.min(x,xmin);xmax=Math.max(x,xmax);zmin=Math.min(z,zmin);zmax=Math.max(z,zmax)
    }
    this.x=(xmin+xmax)/2;this.z=(zmin+zmax)/2
    const avail=Math.max(95,this.w-this.left-134),height=Math.max(110,this.h-this.lower-166)
    this.s=clamp(Math.min(avail/Math.max(150,xmax-xmin),height/Math.max(150,zmax-zmin)),this.minScale(),1.1)
    this.invalidate()
  }
  invalidate(){
    if(this.scheduled||!this.pos||!this.canvas.clientWidth)return
    this.scheduled=true
    requestAnimationFrame(()=>{this.scheduled=false;if(this.canvas.clientWidth)this.draw()})
  }
  private blocks(a:XZ,b:XZ){
    if(this.s<.86)return
    const c=this.c
    c.fillStyle='#374652'
    const tx=Math.floor(a.x/512),tz=Math.floor(a.z/512)
    for(let x=tx;x<=Math.floor(b.x/512);x++)for(let z=tz;z<=Math.floor(b.z/512);z++){
      if(!hasTile(x,z))continue
      const key=tileKey(x,z)
      if(this.painted.has(key)){
        const p=this.painted.get(key)
        if(p)c.fill(p,'evenodd')
        continue
      }
      this.painted.set(key,null)
      read<RawBuilding[]>('./map/b/'+key+'.bg').then(data=>{
        const p=new Path2D()
        // An open deck over a lane is no building on the map.
        for(const v of passages(key,data))if(v[0]!==span)for(const r of rings(v[5]))addRing(p,r,x*512,z*512,.1)
        this.painted.set(key,p)
        if(this.painted.size>76)this.painted.delete(this.painted.keys().next().value!)
        this.invalidate()
      })
    }
  }
  private draw(){
    const c=this.c,w=this.w,h=this.h,dpr=this.canvas.width/w
    this.s=Math.max(this.s,this.minScale())
    const s=this.s
    this.x=clamp(this.x,XMIN,XMAX);this.z=clamp(this.z,ZMIN,ZMAX)
    const offX=this.px(0),offZ=this.pz(0)
    c.setTransform(dpr,0,0,dpr,0,0)
    c.fillStyle='#121e29';c.fillRect(0,0,w,h)
    c.fillStyle='#2b3741'
    for(let x=offX%24;x<w;x+=24)for(let z=offZ%24;z<h;z+=24)c.fillRect(x,z,1.3,1.3)
    c.save()
    c.translate(offX,offZ);c.scale(s,s)
    c.save()
    c.beginPath();c.rect(XMIN,ZMIN,XMAX-XMIN,ZMAX-ZMIN);c.clip()
    c.fillStyle='#273845';c.fillRect(XMIN,ZMIN,XMAX-XMIN,ZMAX-ZMIN)
    c.fillStyle='#285648';c.fill(this.green)
    c.fillStyle='#c7b58d';c.fill(this.beaches,'evenodd')
    c.fillStyle='#1b6685';c.strokeStyle='#4291a5';c.lineWidth=1/s
    for(const lake of this.water){c.fill(lake,'evenodd');c.stroke(lake)}
    const a=this.unproject({x:this.left,z:0}),b=this.unproject({x:w,z:h})
    c.fillStyle='#51626f';c.fill(this.airfield,'evenodd')
    c.lineWidth=Math.max(45,2.2/s);c.strokeStyle='#8a9ba7';c.lineCap='butt';c.stroke(this.runways)
    this.blocks(a,b)
    const names:Road[]=[]
    const local=s>.155
    const lines=local?Array.from({length:6},()=>new Path2D()):this.overview
    if(local){
      const roads=new Set<Road>()
      for(const p of this.roads.grid.within(this.x,this.z,Math.max(w-this.left,h+this.lower)*.52/s+25))roads.add(p.road)
      for(const r of roads){
        if(!r.segments.length)continue
        trace(lines[avg(r)],r.points)
        if(r.name&&r.idx>=(s>.75?1:4))names.push(r)
      }
    }
    c.lineCap='round';c.lineJoin='round'
    const widths=[2.9,4.5,5.3,6.3,7.6,8.6],colors=['#485863','#657a88','#889ca7','#a9b7bb','#c2c9c3','#e7d097']
    const start=s<.044?2:s<.19?1:0
    for(let pass=0;pass<2;pass++)for(let j=start;j<6;j++){
      const width=Math.max(widths[j]*.82,(.35+j*.28)/s)
      if(!pass&&j<3&&s<.18)continue
      c.lineWidth=pass?width:width+.95/s;c.strokeStyle=pass?colors[j]:'#1a252c'
      c.stroke(lines[j])
    }
    // Free-drive districts outside the fare boundary. A route across it keeps its colour.
    grayOutside(c,this.zone,XMIN,ZMIN,XMAX-XMIN,ZMAX-ZMIN)
    if(this.future){
      const path=new Path2D()
      trace(path,this.future.points)
      c.setLineDash([6/s,6/s])
      c.strokeStyle='#ffce45';c.lineWidth=4/s;c.stroke(path)
      c.setLineDash([])
    }
    if(this.route&&this.route.points.length>1){
      const path=new Path2D()
      trace(path,this.route.points)
      for(const [color,width] of [['#461d13',8.5],['#ffd3ad',6.7],['#ff642f',4.6]] as const){
        c.strokeStyle=color;c.lineWidth=width/s;c.stroke(path)
      }
    }
    c.restore()
    c.lineJoin='round'
    c.strokeStyle='#0e1824';c.lineWidth=4/s;c.stroke(this.zone)
    c.strokeStyle='#f5c95e';c.lineWidth=1.65/s;c.setLineDash([7/s,5/s]);c.stroke(this.zone)
    c.restore()
    const boxes:number[][]=[],block=(x:number,z:number,dx:number,dz:number)=>{
      if(x-dx<this.left+4||x+dx>w-4||z-dz<8||z+dz>h-this.lower-14)return false
      for(const [a,b,s,t] of boxes)if(Math.abs(a-x)<s+dx+5&&Math.abs(b-z)<t+dz+4)return false
      boxes.push([x,z,dx,dz]);return true
    }
    const px=this.px(this.pos.x),pz=this.pz(this.pos.z)
    const small=s<.054
    const showEnd=this.future&&dist(this.pos,this.future.destination)*s>(small?26:34)
    const showPin=this.selection&&dist(this.pos,this.selection)*s>42
    boxes.push([px,pz,small?10:16,small?11:17])
    this.markers=[]
    if(this.selection&&showPin)boxes.push([this.px(this.selection.x),this.pz(this.selection.z)-14,17,20])
    if(this.future&&showEnd)boxes.push([this.px(this.future.destination.x),this.pz(this.future.destination.z),13,13])
    // Reserve space for the terminal pin before placing the airport label.
    if(!this.selection||dist(airport,this.selection)>=15){
      const x=this.px(airport.x),z=this.pz(airport.z)
      if(block(x,z,12,12))this.markers.push({x,z,value:airport})
    }
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
    const label=(title:string,x:number,z:number,size:number,bold:number,col:string,bg:string)=>{
      c.font=font(size,bold);c.lineWidth=3.4;c.strokeStyle=bg;c.strokeText(title,x,z);c.fillStyle=col;c.fillText(title,x,z)
    }
    const river=(title:string,x:number,z:number,r:number)=>{
      const u=this.px(x),v=this.pz(z)
      if(!block(u,v,40,17))return
      c.save();c.translate(u,v);c.rotate(r)
      label(title,0,0,12,780,'#9cd8e6','#17516a');c.restore()
    }
    if(s<.63){
      for(const [i,[n,x,z,k]] of this.zones.entries()){
        const major=overviewLabels.has(n)
        const big=k==='suburb'||k==='town'||major,old=!inside(x,z)
        if(k==='neighbourhood'&&s<.23||!big&&s<(k==='quarter'?.064:.111)||small&&i>6&&!old&&!major)continue
        const u=this.px(x),v=this.pz(z)
        const title=n===airport.title&&s<.08?'AERODROM':small&&n==='Stari grad'?'CENTAR':big?n.toUpperCase():n
        const size=small?10:big?clamp(10+s*35,10,16):11,bold=big?800:700
        c.font=font(size,bold)
        const width=c.measureText(title).width*.5+2
        const cx=clamp(u,this.left+width+7,w-width-10)
        // At phone scale a 34 px shift can swap neighbouring districts.
        const offsets=n===airport.title?[0,24,-24]:i<9||major?(small?[0,-6,6,-12,12,16,-16]:[0,-18,18,-34,34]):[0]
        if(Math.abs(cx-u)>(small?32:4))continue
        for(const off of offsets)if(block(cx,v+off,width,size*.57)){
          label(title,cx,v+off,size,bold,old?big?'#b9bdc0':'#a2a7abe8':big?'#f6f7ec':'#d3dce3e8',old?'#26292ce8':'#152731e8')
          break
        }
      }
    }
    if(s>.048){
      river('S A V A',-4100,1590,-.22)
      river('D U N A V',1480,-2040,.22)
    }
    const featured=['Kalemegdan','Genex','Most na Adi','Hram Svetog Save','Hotel Srbija','Ada Mall','Blok 45','Bogoslovija','Sava centar',
      'Astronomska opservatorija','Cvetkova pijaca','Pijaca Mirijevo','OŠ Dragojlo Dudić','Pijaca Kaluđerica','Gardoš','Stadion Zemun','TC Stadion','TC Banjica','Košutnjak','Spomen-park Jajinci','Petlovo brdo']
    for(const d of mapDestinations){
      if(d===airport||this.selection&&dist(d,this.selection)<15||s<.033||s<.134&&!featured.includes(d.title))continue
      const x=this.px(d.x),z=this.pz(d.z)
      if(!block(x,z,12,12))continue
      this.markers.push({x,z,value:d})
    }
    // Fuel stations appear once the streets around them can be told apart.
    if(s>.075)for(const site of fuelSites){
      const x=this.px(site.x),z=this.pz(site.z)
      if(x<this.left-12||x>w+12||z< -12||z>h+12||this.selection&&dist(site,this.selection)<15||!block(x,z,10,10))continue
      this.markers.push({x,z,value:pumpStop(site),pump:true})
    }
    if(names.length){
      names.sort((a,b)=>b.idx-a.idx||b.length-a.length)
      const seen=new Set<string>()
      for(const r of names){
        if(seen.has(r.name))continue
        const size=r.idx>=6?11.5:10.5
        const width=r.name.length*size*.28
        if(r.length*s<2*width+18)continue
        const seg=r.segments.find(u=>u.along+u.length>=r.length/2)!
        if(!seg)continue
        const t=clamp((r.length*.5-seg.along)/seg.length)
        const u=this.px(mix(seg.a.x,seg.b.x,t)),v=this.pz(mix(seg.a.z,seg.b.z,t))
        const dx=Math.abs(seg.dx)*width+7,dz=Math.abs(seg.dz)*width+8
        if(!block(u,v,dx,dz))continue
        c.save();c.translate(u,v);c.rotate(Math.atan2(seg.dz,seg.dx)+(seg.dx<0?Math.PI:0))
        if(inside(seg.a.x,seg.a.z))label(r.name,0,0,size,690,'#e6ebef','#17242bee')
        else label(r.name,0,0,size,690,'#b4b8bb','#26292cee')
        c.restore();seen.add(r.name)
        if(seen.size>115)break
      }
    }
    for(const m of this.markers){
      const {x,z}=m
      if(m.pump){
        fill(c,x,z,10.5,'#172532');fill(c,x,z,9,'#5edff7')
        c.fillStyle=c.strokeStyle='#172532'
        c.beginPath();c.roundRect(x-4.6,z-4.8,6.2,9.6,1);c.fill()
        c.fillStyle='#5edff7';c.fillRect(x-3.4,z-3.6,3.8,2.7)
        c.lineWidth=1.25;c.beginPath();c.moveTo(x+1.6,z-1);c.lineTo(x+3.9,z-1);c.lineTo(x+3.9,z+3.6);c.stroke()
        continue
      }
      fill(c,x,z,12,'#172532');fill(c,x,z,10.5,'#fbe1cd')
      fill(c,x,z,9,'#ce4c20')
      if(m.value===airport){
        c.save();c.translate(x,z);c.rotate(.52)
        c.fillStyle='#fff';c.beginPath()
        c.moveTo(0,-7);c.lineTo(1.1,-5);c.lineTo(1.1,-2);c.lineTo(6,1);c.lineTo(6,2)
        c.lineTo(1,1);c.lineTo(1,4);c.lineTo(2.5,6);c.lineTo(-2.5,6);c.lineTo(-1,4)
        c.lineTo(-1,1);c.lineTo(-6,2);c.lineTo(-6,1);c.lineTo(-1.1,-2);c.lineTo(-1.1,-5)
        c.closePath();c.fill();c.restore()
        continue
      }
      c.fillStyle='#fff';c.fillRect(x-4,z+3.5,8,1.35)
      for(let i=-1;i<=1;i++)c.fillRect(x+i*2.85-.65,z-1.26,1.3,3.75)
      c.beginPath();c.moveTo(x-5.1,z-2);c.lineTo(x,z-5.05);c.lineTo(x+5.1,z-2);c.fill()
    }
    if(this.future&&showEnd){
      const p=this.future.destination,u=this.px(p.x),v=this.pz(p.z)
      c.fillStyle='#18252c';c.strokeStyle='#fcebc8';c.lineWidth=2
      c.beginPath();c.roundRect(u-12,v-12,24,24,7);c.fill();c.stroke()
      c.fillStyle='#ffca31'
      for(let x=-2;x<2;x++)for(let z=-2;z<2;z++)if((x+z)%2===0)c.fillRect(u+x*4,v+z*4,4,4)
    }
    if(this.selection&&showPin){
      const u=this.px(this.selection.x),v=this.pz(this.selection.z)
      c.save();c.translate(u,v)
      c.shadowColor='#06172399';c.shadowBlur=8
      c.fillStyle='#ff632c';c.strokeStyle='#fff7ed';c.lineWidth=2
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3,-4,-13,-13,-13,-21)
      c.arc(0,-21,13,Math.PI,Math.PI*2)
      c.bezierCurveTo(13,-13,3,-4,0,0);c.fill();c.stroke()
      fill(c,0,-21,5.2,'#fff');c.restore()
    }
    c.save();c.translate(px,pz);c.rotate(this.pos.heading)
    if(small)c.scale(.69,.69)
    fill(c,0,0,23,'#ff6d3228');fill(c,0,0,16,'#15222c')
    c.beginPath();c.moveTo(0,-11);c.lineTo(8,8);c.lineTo(0,4);c.lineTo(-8,8);c.closePath()
    c.lineWidth=3;c.strokeStyle='#fffaf1';c.stroke();c.fillStyle='#ff642f';c.fill();c.restore()
    const meters=[10,20,50,100,200,500,1000,2000,5000].find(v=>v*s>45)??5000
    c.lineWidth=2;c.strokeStyle='#fff'
    const x=w-24,z=h-29-this.lower
    c.beginPath();c.moveTo(x-meters*s,z-4);c.lineTo(x-meters*s,z);c.lineTo(x,z);c.lineTo(x,z-4);c.stroke()
    label(meters>=1000?meters/1000+' km':meters+' m',x-meters*s*.5,z-12,11,750,'white','#192631')
  }
}
