import type {View} from '../view'
import type {VehicleState,Collider} from '../physics'
import type {DriveAudio} from '../audio'
import type {Radio} from '../radio'
import type {Yugo} from '../yugo'
import type {CityMap} from '../city-map'
import {Weather} from '../weather'
import {speechId} from './speech'
import {Remote} from './remote'
import {cars,F,L,transit} from './protocol'

export class Session{
  readonly peers=new Map<number,Remote>()
  readonly nearby:Remote[]=[]
  private rides=0
  private earned=0
  private ws?:WebSocket
  private retry=0
  private attempts=0
  private lastPing=0
  private lastMap=0
  private offset=0
  private synced=false
  private time=2
  private changed=0
  private lastWeather=-1
  private forecast=new Weather(()=>.5)
  private nextSend=0
  private sent=false
  private packet=new Float32Array(F.length)
  private badge=document.createElement('span')
  private room=''
  private ping=0
  private name=''
  constructor(private view:View,private hud:HTMLElement,private atlas:CityMap){
    this.badge.id='online-status';this.badge.hidden=true;hud.append(this.badge)
    window.addEventListener('pagehide',()=>this.disconnect())
    window.addEventListener('pageshow',()=>{if(this.room&&!this.ws)this.connect()})
  }
  private show(status:string){
    this.badge.textContent=this.room+' · '+(status||((this.peers.size+1)+' online · '+this.ping+' ms'))
  }
  join(room:string,name:string){
    this.leave()
    this.rides=this.earned=0
    this.room=room;this.name=name;this.badge.hidden=false;this.attempts=0
    this.connect()
  }
  private connect(){
    this.show(this.attempts?'Reconnecting…':'Connecting…')
    const url=new URL('/drive',location.href)
    url.protocol=location.protocol==='https:'?'wss:':'ws:'
    url.search=new URLSearchParams({room:this.room,name:this.name}).toString()
    const ws=this.ws=new WebSocket(url)
    ws.binaryType='arraybuffer'
    ws.onmessage=e=>{
      if(this.ws!==ws)return
      const now=performance.now()
      if(typeof e.data!=='string'){
        const a=new Float32Array(e.data)
        this.peers.get(a[F.id])?.receive(a,now-transit(now+this.offset,a[F.stamp]))
        return
      }
      const m=JSON.parse(e.data)
      if(m.self){
        this.attempts=0;this.synced=true;this.lastWeather=-1
        this.lastPing=now;ws.send('ping');this.score()
      }
      if(m.age!==undefined){
        this.ping=m.self?0:Math.round(now-this.lastPing)
        this.offset=m.age+this.ping/2-now
      }
      if(m.time!==undefined){this.time=m.time;this.changed=m.changed}
      if(m.join)this.peers.set(m.join,new Remote(m.join,m.name,this.view.scene,this.hud))
      const scored=this.peers.get(m.score??m.join)
      if(scored){scored.rides=m.rides;scored.earned=m.earned}
      if(m.away){
        const p=this.peers.get(m.away)
        if(p){p.hide();p.pose=undefined}
      }
      if(m.leave){this.peers.get(m.leave)?.dispose();this.peers.delete(m.leave)}
      this.show('')
    }
    ws.onclose=e=>{
      if(this.ws!==ws)return
      this.disconnect()
      if(e.code===1008){this.show('Update rejected · return to start');return}
      this.show(e.code===4001?'Room full · retrying':'Disconnected · retrying')
      this.retry=window.setTimeout(()=>this.connect(),Math.min(10000,600*2**this.attempts++)+Math.random()*300)
    }
  }
  credit(amount:number){
    if(!this.room)return
    this.rides++;this.earned+=Math.round(amount);this.score()
  }
  private score(){
    if(this.ws?.readyState===1)this.ws.send('score '+this.rides+' '+this.earned)
  }
  private disconnect(){
    clearTimeout(this.retry)
    this.ws?.close();this.ws=undefined;this.synced=false;this.sent=false
    for(const p of this.peers.values())p.dispose()
    this.peers.clear();this.nearby.length=0;this.atlas.drivers([])
  }
  leave(){this.disconnect();this.room='';this.badge.hidden=true}
  away(){
    if(this.sent&&this.ws?.readyState===1)this.ws.send('away')
    this.sent=false;this.nearby.length=0
    for(const p of this.peers.values())p.hide()
  }
  setTime(time:number){if(this.ws?.readyState===1)this.ws.send('time'+time)}
  clock(weather:Weather){
    if(!this.synced)return
    const age=Math.max(0,(performance.now()+this.offset)*.001)
    this.view.roomTime(this.time,Math.max(0,age-this.changed*.001))
    if(this.lastWeather<0){this.forecast=new Weather(()=>.5);this.lastWeather=0}
    this.forecast.winter=weather.winter
    this.forecast.advance(Math.max(0,age-this.lastWeather))
    this.lastWeather=Math.max(age,this.lastWeather)
    weather.rain=this.forecast.rain;weather.wet=this.forecast.wet
    weather.clouds=this.forecast.clouds;weather.snow=this.forecast.snow
    return age
  }
  collide(x:number,z:number,r:number,out:Collider[]){
    for(const p of this.peers.values())p.collide(x,z,r,out)
  }
  map(){
    if(!this.room||performance.now()-this.lastMap<400)return
    this.lastMap=performance.now()
    const drivers=[...this.peers.values()].map(p=>({
      name:p.name,rides:p.rides,earned:p.earned,
      point:p.pose&&this.lastMap-p.received<2500?
        {x:p.pose[F.x],z:p.pose[F.z],title:p.name,detail:'Online driver'}:undefined
    }))
    drivers.push({name:this.name+' (you)',rides:this.rides,earned:this.earned,point:undefined})
    this.atlas.drivers(drivers.sort((a,b)=>b.earned-a.earned))
  }
  update(dt:number,s:VehicleState,car:Yugo,audio:DriveAudio,radio:Radio,beacon:boolean,free:boolean){
    const ws=this.ws
    if(!this.synced||ws?.readyState!==1)return
    const now=performance.now(),v=this.view
    if(now-this.lastPing>3000){this.lastPing=now;ws.send('ping')}
    const sw=car.switches,dir=sw.lit?sw.signal:0
    const flags=(!v.flashDark&&v.lights?L.head:0)|(!v.flashDark&&v.highBeam?L.high:0)|
      (s.braking?L.stop:0)|(s.gear<0?L.reverse:0)|(dir===-1||dir===2?L.left:0)|
      (dir>0?L.right:0)|(beacon?L.beacon:0)|(car.arms.honking?L.horn:0)|(free?L.free:0)
    const a=this.packet,voices=audio.voices,line=voices?.recording,host=radio.presenterClip
    const speech=line?speechId('./audio/dialogue/'+line.key+'.mp3'):host?speechId(host.getAttribute('src')??''):0
    if((now>=this.nextSend||flags!==a[F.flags]||speech!==a[F.speech]||!this.sent||Math.abs(s.speed)>.08&&this.nextSend-now>32)&&ws.bufferedAmount<1024){
      a[1]=s.x;a[2]=s.y;a[3]=s.z;s.quaternion.toArray(a,F.qx)
      a[8]=s.vx;a[9]=s.vy;a[10]=s.vz;a[F.heading]=s.heading;a[F.steer]=s.steer;a[F.roll]=s.roll
      a[F.rpm]=s.stalled?0:s.rpm;a[F.flags]=flags;a[F.model]=cars.indexOf(car.shape.id)
      a[F.paint]=car.bodyColour;a[F.ride]=car.ride;a[F.track]=radio.broadcast
      a[F.seconds]=a[F.track]?radio.playhead:0;a[F.volume]=a[F.track]||host?radio.mixLevel:0
      a[F.speech]=speech
      a[F.offset]=line?voices!.playhead:host?.currentTime??0
      a[F.rate]=line?.rate??1
      a[F.stamp]=Math.max(0,now+this.offset)%60000
      ws.send(a);this.sent=true
      this.nextSend=now+(Math.abs(s.speed)<.08?100:32)
    }
    this.nearby.length=0
    let slots=3
    for(const p of this.peers.values()){
      const radioSlot=!!(p.pose?.[F.track]||p.pose?.[F.speech])&&Math.hypot(p.x-s.x,p.z-s.z)<25&&slots-- > 0
      p.update(now,dt,s,v.camera,audio.exterior,radioSlot,!!voices?.audible)
      if(p.root.visible)this.nearby.push(p)
    }
  }
}
