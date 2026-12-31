import {type Maneuver,type Navigation,lengthLabel} from '../navigation'
import type {VehicleState} from '../physics'
import type {Minimap} from '../minimap'
import type {TaxiShift} from './dispatch'
import {standingLine} from './reputation'
import {handheld} from '../device'
import {roles} from './cast'
import {minuteText} from '../betting/match'
import {minuteOf} from '../betting/slip'

type Ink=CanvasRenderingContext2D
const sun='#ffca36',milk='#fffdf4',dim='#64707b',ink='#111925'
export const W=420,H=840
function plate(c:Ink,x:number,y:number,w:number,h:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function stroke(c:Ink,points:number[][],width:number,style:string){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
  c.lineWidth=width;c.lineJoin=c.lineCap='round';c.strokeStyle=style;c.stroke()
}
function text(c:Ink,s:string,x:number,y:number,size:number,color:string,max=380,align:CanvasTextAlign='left',display=false){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
  c.font=display?'800 '+size+'px "Barlow Condensed",sans-serif':'800 '+size+'px "Manrope Variable",sans-serif'
  c.fillText(s,x,y,max)
}
/** A remark in full, in smaller type when it takes more than two lines. */
function split(c:Ink,s:string,y:number,size:number,col:string,max=358){
  for(const [px,rows] of [[size,2],[size*.84,3],[size*.69,4]]){
    c.font='800 '+px+'px "Manrope Variable",sans-serif'
    const lines=['']
    for(const word of s.split(' ')){
      const last=lines[lines.length-1],longer=last+(last?' ':'')+word
      if(last&&c.measureText(longer).width>max)lines.push(word)
      else lines[lines.length-1]=longer
    }
    if(lines.length>rows&&rows<4)continue
    lines.forEach((row,i)=>text(c,row,27,y-(rows-2)*5+i*px*1.15,px,col,max))
    return
  }
}
function arrow(c:Ink,d:Maneuver['direction']){
  c.save()
  c.translate(57,156)
  if(d==='left'||d==='slightLeft'||d==='uTurn')c.scale(-1,1)
  if(d==='circle'){
    c.beginPath();c.arc(0,0,21,.8,Math.PI*2+.27);c.lineWidth=9;c.strokeStyle=sun;c.stroke()
    stroke(c,[[11,-7],[22,9],[34,-5]],8,sun)
  }else if(d==='destination'){
    stroke(c,[[-12,24],[-12,-22],[23,-22],[23,1],[-12,1]],8,sun)
  }else if(d==='straight'){
    stroke(c,[[0,25],[0,-23]],10,sun)
    stroke(c,[[-19,-3],[0,-23],[19,-3]],10,sun)
  }else if(d==='uTurn'){
    stroke(c,[[-14,25],[-14,-8],[-6,-19],[9,-19],[16,-8],[16,13]],9,sun)
    stroke(c,[[4,3],[16,17],[29,3]],9,sun)
  }else{
    if(d.startsWith('slight'))c.rotate(-Math.PI*.25)
    stroke(c,[[-17,25],[-17,-9],[24,-9]],10,sun)
    stroke(c,[[9,-26],[26,-9],[9,9]],10,sun)
  }
  c.restore()
}
function footer(c:Ink,primary:string,skip:boolean,color=sun){
  if(skip){
    plate(c,22,699,95,105,31,'#e3e5e4')
    stroke(c,[[58,740],[81,763]],8,'#39404a')
    stroke(c,[[58,763],[81,740]],8,'#39404a')
  }
  const x=skip?129:22,w=398-x
  plate(c,x,699,w,105,31,color)
  if(primary==='Accept'&&!handheld){
    const p=x+34
    stroke(c,[[p+29,739],[p+29,756],[p,756]],6,ink)
    stroke(c,[[p+10,745],[p,756],[p+10,767]],6,ink)
    text(c,primary,x+w*.59,752,45,ink,w-102,'center')
  }else text(c,primary,x+w*.5,752,39,ink,w-29,'center')
}
function handle(c:Ink,color:string){
  plate(c,152,819,116,8,4,color)
}

/** Where the betting app sits on the glass: beside the map button while there
 * is room, or on the clear side of the map during a ride. */
export function betIcon(t:TaxiShift,guided:boolean):[number,number]|undefined{
  if(t.wrecked)return
  if(t.stage==='offer'||t.stage==='off'&&!guided)return [207,116]
  return t.stage==='receipt'||t.stage==='missed'?[284,116]:[16,320]
}
export const iconSize:[number,number]=[120,66]
/** A line from the betting app, laid over the screen for a few seconds. */
export interface Alert{title:string;line:string;good:boolean}
function football(c:Ink,x:number,y:number){
  plate(c,x-15,y-15,30,30,15,milk)
  c.fillStyle=ink;c.beginPath()
  for(let i=0;i<5;i++)c.lineTo(x+6.6*Math.sin(i*Math.PI*.4),y-6.6*Math.cos(i*Math.PI*.4))
  c.fill()
  for(let i=0;i<5;i++){
    const s=Math.sin(i*Math.PI*.4),k=-Math.cos(i*Math.PI*.4)
    stroke(c,[[x+6*s,y+6*k],[x+13.5*s,y+13.5*k]],2.4,ink)
  }
}
function betting(c:Ink,t:TaxiShift,guided:boolean,alert?:Alert){
  const at=betIcon(t,guided)
  if(!at)return
  const [x,y]=at,[w,h]=iconSize
  if(alert){
    const top=y>200?y-11:y
    plate(c,12,top,W-24,84,18,alert.good?'#0f7a49':'#8c2f35')
    text(c,alert.title,28,top+27,30,sun,362,'left',true)
    text(c,alert.line,28,top+59,27,milk,362)
    return
  }
  const {slip}=t.book
  plate(c,x,y,w,h,20,milk)
  plate(c,x+4,y+4,w-8,h-8,16,'#00a859')
  football(c,x+29,y+h/2)
  text(c,slip?minuteText(minuteOf(slip)):'BET',x+79,y+h/2+2,slip?34:42,milk,68,'center',true)
}

export function drawPhone(c:Ink,map:Minimap,s:VehicleState,street:string,t:TaxiShift,nav:Navigation,alert?:Alert){
  const a=t.fare,stage=t.stage,offer=stage==='offer',message=t.messageFor>0&&!t.driverSpeaking?t.message:''
  const target=offer?a.pickup:t.target
  const line=t.line||nav.line
  c.fillStyle=ink;c.fillRect(0,0,W,H)
  c.save();c.translate(0,95)
  const close=t.approachDistance<85||offer&&a.intro
  map.draw(c,W,offer?302:stage==='off'?538:552,s,line||undefined,target||nav.route?.destination,close)
  c.restore()
  const countdown=t.active&&!t.locked&&!t.walkout
  plate(c,0,0,W,98,0,ink)
  // Three offset squares form the cab rank insignia.
  for(const [x,y] of [[23,40],[35,52],[47,40]])plate(c,x,y,12.6,12.6,1,sun)
  text(c,'VOZI',70,52,47,milk,100,'left',true)
  if(countdown){
    const relaxed=!t.pickup&&a.relaxed,warning=(t.pickup||a.urgent)&&t.remaining<16
    text(c,t.timeLabel,393,50,t.pickup?58:48,relaxed?'#7df2be':warning?'#ff7552':sun,218,'right',true)
    if(!relaxed&&t.remaining>0){
      plate(c,0,91,W,7,0,'#434c56')
      plate(c,0,91,W*t.remaining/t.budget,7,0,warning?'#ff5943':sun)
    }
  }else text(c,t.book.dinars+' RSD',397,54,36,sun,180,'right',true)
  if(offer){
    plate(c,18,119,183,62,31,ink)
    plate(c,38,142,18,18,9,'#5eeba7')
    text(c,'New ride',69,151,28,milk,116)
    plate(c,0,366,W,508,38,milk)
    plate(c,23,390,62,62,31,a.female?'#f9c3a4':'#a6d2de')
    text(c,a.name[0],54,420,37,ink,50,'center')
    text(c,a.name,99,419,39,ink,129)
    text(c,a.price+' RSD',396,420,41,ink,168,'right',true)
    stroke(c,[[42,493],[42,563]],5,'#b0b5bb')
    plate(c,27,478,30,30,15,ink);plate(c,35,486,14,14,7,milk)
    plate(c,28,553,28,28,5,'#e79500')
    text(c,a.pickup.title,77,492,36,ink,317)
    text(c,a.drop.title,77,565,36,ink,317)
    const tag=a.cast?roles[a.cast].tag:a.premium?'Premium':''
    text(c,lengthLabel(a.distance)+'  ·  '+t.timeLabel+(tag?'  ·  '+tag:''),25,646,33,a.urgent?'#ac3326':a.relaxed?'#17704a':tag?'#9a6200':dim,370)
    footer(c,'Accept',true)
    handle(c,'#929594')
  }else if(stage==='wrecked'){
    plate(c,0,433,W,441,38,milk)
    text(c,'Shift over',210,519,57,ink,367,'center',true)
    text(c,'Taxi out of service',210,604,34,'#ac3326',365,'center')
    text(c,t.book.tier.name+'  ·  Fares completed  '+t.book.rides,210,702,32,ink,364,'center')
    handle(c,'#929594')
  }else if(stage==='receipt'||stage==='missed'){
    const ok=stage==='receipt'
    plate(c,0,228,W,675,38,milk)
    text(c,ok?'Trip complete':'Ride missed',210,296,51,ink,371,'center',true)
    if(ok){
      text(c,'★'.repeat(t.stars)+'☆'.repeat(5-t.stars),210,377,54,'#d88a02',365,'center')
      text(c,'+'+(t.charge+t.tip)+' RSD',210,467,72,ink,382,'center',true)
      const late=t.lateFee,extras=t.tip-t.drivingTip
      text(c,'Fare '+(t.charge+late)+(late?'  ·  Late −'+late:''),210,532,31,dim,358,'center')
      const tips=t.drivingTip?'Good driving +'+t.drivingTip+(extras?'  ·  Extras +'+extras:''):'Tip '+t.tip
      text(c,tips,210,582,30,t.tip?'#17704a':dim,364,'center')
      text(c,t.promoted?'You are now '+t.promoted:t.act?t.act.result:t.story.bonus?'Includes '+t.story.bonus+' RSD bonus':t.book.tier.name+'  ·  '+standingLine(t.book.reputation),210,642,31,ink,364,'center')
    }else{
      text(c,t.reason,210,419,36,'#b53425',360,'center')
      text(c,t.deserted?a.name+' has left':'No fare charged',210,502,32,dim,357,'center')
    }
    footer(c,t.prompt,true);handle(c,'#929594')
  }else{
    const maneuver=t.active?t.rides.step:nav.step
    const imminent=t.active&&t.approachDistance<48
    if(!offer&&(t.active||maneuver)){
      plate(c,10,112,400,97,19,'rgba(16,28,39,.97)')
      arrow(c,imminent?'destination':maneuver?.direction||'straight')
      const street=imminent?t.stopText:maneuver?.street||t.stopText
      text(c,street,104,144,33,milk,275)
      const small=t.walkout?'Time ran out':t.locked?'Please wait':imminent?Math.round(t.approachDistance)+' m':maneuver?lengthLabel(maneuver.distance):'At the curb'
      text(c,small,104,182,29,sun,278)
    }
    if(t.stage==='riding'&&t.story.active){
      plate(c,12,226,W-24,62,16,ink)
      text(c,t.story.label,210,257,32,sun,364,'center',true)
    }
    const {act}=t
    if(t.stage==='riding'&&act&&!t.walkout){
      // What the ride hangs on: a stomach, a doubt, a lead, a crowd, a contraction.
      const color=act.alarm?'#ff7552':sun
      plate(c,12,226,W-24,84,16,ink)
      text(c,act.hint+(act.open?handheld?'':'  ·  9':''),210,253,32,color,364,'center',true)
      plate(c,28,283,W-56,12,6,'#434c56')
      if(act.level>.02)plate(c,28,283,(W-56)*act.level,12,Math.min(6,(W-56)*act.level/2),color)
    }
    if(message){
      plate(c,11,392,W-22,175,26,'#fffaf0')
      text(c,a.name,28,429,30,'#986607')
      split(c,message,477,32,ink)
    }
    if(stage==='off'){
      plate(c,0,588,W,276,27,milk)
      text(c,street,210,639,36,ink,366,'center')
      if(t.outside)footer(c,'No fares here',false,'#cfd2d3')
      else footer(c,'Find a fare',false);handle(c,'#929594')
    }else{
      plate(c,0,602,W,247,27,ink)
      text(c,t.walkout?'NO FARE':t.keys?'KEYS':t.locked?stage==='boarding'?'DOOR OPEN':'ARRIVED':t.pickup?'PICKUP':t.via?'VIA':'DROP-OFF',21,640,32,sun,172,'left',true)
      text(c,a.name,397,640,31,'#dbe2ef',183,'right')
      text(c,t.locked||t.walkout?t.stopText:target?.title||street,21,700,41,milk,377)
      const metres=maneuver?.remaining??t.approachDistance
      const sub=t.walkout?a.name+' has had enough':t.locked?'Please wait':imminent?t.stopText:Number.isFinite(metres)?lengthLabel(metres)+' away':'Finding route…'
      const showTip=stage==='riding'&&!t.walkout&&!t.locked&&!imminent
      text(c,sub,21,766,33,t.atCurb?'#7df2be':'#c0ced8',showTip?195:340)
      if(showTip){
        const tip=t.projectedDrivingTip
        text(c,'Driving +'+tip,397,766,34,tip?'#7df2be':'#c0ced8',167,'right',true)
      }
      handle(c,'#818b96')
    }
  }
  // Opening the top third always expands the same phone into map view.
  if(offer||stage==='off'&&!nav.step){
    plate(c,334,118,67,62,18,ink)
    text(c,handheld?'Map':'M',367,150,handheld?26:33,milk,55,'center')
  }
  betting(c,t,!!nav.step,alert)
}
