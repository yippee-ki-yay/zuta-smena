import {hat,icon,button,type Icon} from './icons'
import {segments} from './segments'
import type {Action} from './input'
import type {VehicleState} from './physics'
import type {View} from './view'
import {lengthLabel,type Maneuver} from './navigation'
import './hud.css'

export const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T
export function set(id:string,s:string){
  const el=$(id)
  if(el.textContent!==s)el.textContent=s
}
const key=(a:string)=>`<kbd>${a}</kbd>`
const hint=(label:string,...keys:string[])=>`<span data-key="${keys[0]}">${keys.map(key).join('')}<span>${label}</span></span>`
const hold=(code:string,name:Icon,label:string)=>`<button type="button" data-hold="${code}" aria-label="${label}">${icon(name,25,2.7)}</button>`
const timeNames=['Afternoon','Golden hour','Night'] as const
export const cameras=['Chase','Driver’s seat'] as const
export class Hud {
  distance=0
  hints=true
  private lastGear=''
  private lastMode=''
  private lastDirection=''
  private lastTime=''
  private toastTime=0
  private lastBindings=''
  get clean(){return this.hidden}
  private hidden=false
  private speedEl:HTMLElement
  constructor(public root:HTMLElement,private command:(cmd:Action)=>void){
    root.innerHTML=`
      <div class="switches">
        <div role="group" aria-label="Driving tools">
          <time id="time" datetime="22:00">${icon('moon')}<span class="assistive">22:00</span>${segments('22:00')}</time>
          ${button('atlasButton','map','VOZI phone and map (M)')}
          ${button('radio','radio','Car radio (V)')}
          ${button('camera','camera','Change camera (C)')}
          ${button('shopButton','shop','Kod Žike, cars and parts (J)')}
          <button type="button" class="square hat" id="newYear" aria-label="New Year mode">${hat}</button>
        </div>
        <button id="settings" type="button" aria-label="Settings" title="Settings (Esc)" aria-haspopup="dialog">${icon('settings',22,2)}<span>Settings</span></button>
      </div>
      <div id="notices" role="status" aria-live="polite"></div>
      <button id="guidance" title="Open route on the city map" hidden>
        <span id="nav-turn"></span>
        <span><b id="nav-distance"></b><span id="nav-street"></span></span>
        <small id="nav-total"></small>
      </button>
      <button id="ignition" hidden><span>Engine stalled</span><b>Restart</b></button>
      <div class="touch-gears">
        <button id="gear" title="Switch transmission (G)" aria-label="Switch transmission">A1</button>
        <button type="button" id="downshift" aria-label="Shift down">${icon('minus',19)}</button>
        <button type="button" data-hold="ShiftLeft" aria-label="Clutch" id="clutch">Clutch</button>
        <button type="button" id="upshift" aria-label="Shift up">${icon('plus',19)}</button>
      </div>
      <div class="touch-controls">
        <div class="touch-steer">${hold('KeyA','arrow','Steer left')}${hold('KeyD','arrow','Steer right')}</div>
        <div class="touch-middle">${hold('KeyH','horn','Honk')}${hold('KeyN','nitro','Nitro')}${hold('KeyF','beam','Flash high beams')}${hold('Space','brake','Handbrake')}</div>
        <div class="touch-pedals">${hold('KeyS','back','Brake and reverse')}${hold('KeyW','forward','Accelerate')}</div>
      </div>
      <div id="keytips" role="group" aria-label="Driving keys"></div>
      <a class="attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
      <output id="speed" class="assistive" aria-live="off" aria-label="Speed in kilometres per hour">0</output>`
    this.speedEl=$('speed')
    for(const [id,key] of Object.entries({atlasButton:'map',radio:'radio',gear:'gearbox',upshift:'upshift',downshift:'downshift',ignition:'restartTap',camera:'camera',shopButton:'shop',newYear:'newYear',settings:'pause',guidance:'map'})){
      const btn=$(id)
      const fire=()=>{this.command(key as Action);btn.blur()}
      const paddle=id==='upshift'||id==='downshift'||id==='ignition'
      // Secondary touches do not generate a click while a pedal is held.
      if(paddle)btn.addEventListener('pointerdown',ev=>{
        if(ev.button!==0)return
        ev.preventDefault();fire()
      })
      btn.addEventListener('click',ev=>{if(!paddle||ev.detail===0)fire()})
    }
  }
  notify(text:string,duration=2050){
    set('notices',text)
    $('notices').classList.add('show')
    this.toastTime=performance.now()+duration
  }
  /** The Santa hat, on or off. */
  dress(on:boolean){
    const btn=$('newYear')
    btn.setAttribute('aria-pressed',String(on))
    btn.title=on?'New Year mode is on':'Turn on New Year mode'
  }
  showHints(){this.lastBindings=''}
  toggle(){
    this.hidden=!this.hidden
    this.root.classList.toggle('clean',this.hidden)
    if(this.hidden)this.notify('HUD hidden · U to restore',1300)
  }
  private guide(step?:Maneuver){
    $('guidance').hidden=!step
    if(!step)return
    if(this.lastDirection!==step.direction){
      this.lastDirection=step.direction
      $('nav-turn').innerHTML=icon(step.direction,30,2.6)
    }
    set('nav-distance',step.direction==='uTurn'?'Turn around':lengthLabel(step.distance))
    set('nav-street',step.street)
    set('nav-total',step.direction==='destination'?'':lengthLabel(step.remaining))
  }
  update(dt:number,s:VehicleState,v:View,honking:boolean,handbrake:boolean,minutes:number,step?:Maneuver,prompt=''){
    this.distance+=Math.abs(s.speed)*dt
    this.guide(step)
    const now=performance.now()
    if(this.toastTime&&now>this.toastTime){$('notices').classList.remove('show');this.toastTime=0}
    $('keytips').classList.toggle('quiet',!this.hints)
    const speed=Math.round(Math.abs(s.speed)*3.6).toString()
    if(this.speedEl.textContent!==speed)this.speedEl.textContent=speed
    const manual=s.transmission!=='auto',pedal=s.transmission==='clutch'
    $('keytips').classList.toggle('honking',honking)
    $('keytips').classList.toggle('sliding',handbrake)
    $('keytips').classList.toggle('flashing',v.highBeam)
    $('keytips').classList.toggle('boosting',s.boost>.04)
    const bindings=s.transmission+prompt
    if(this.lastBindings!==bindings){
      this.lastBindings=bindings
      $('keytips').innerHTML=(prompt?hint(prompt,'Enter'):'')+
        hint('Gas','W')+hint(manual?'Brake':'Brake / reverse','S')+hint('Steer','A','D')+hint('Handbrake','Space')+
        (manual?hint('Shift down / up','Q','E'):'')+(pedal?hint('Clutch','Shift'):'')+hint('Honk','H')+hint('Flash','F')+hint('Nitro','N')
    }
    if(this.lastMode!==s.transmission){
      this.lastMode=s.transmission
      $('clutch').hidden=!pedal
      $('downshift').hidden=$('upshift').hidden=!manual
      this.root.querySelector<HTMLElement>('[data-hold=KeyS]')!.setAttribute('aria-label',manual?'Brake':'Brake and reverse')
    }
    const gear=(manual?'M':'A')+(s.gear<0?'R':s.gear===0?'N':s.gear)
    if(gear!==this.lastGear){
      this.lastGear=gear
      set('gear',gear)
    }
    $('gear').classList.toggle('open-clutch',manual&&s.clutch>.65)
    $('ignition').hidden=!s.stalled
    const raining=v.raining
    const clock=minutes+(raining?'wet':v.snowing?'snow':'dry')+v.time
    if(clock!==this.lastTime){
      this.lastTime=clock
      const time=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
      $('time').innerHTML=icon(raining?'rain':v.snowing?'snow':(['sun','sunset','moon'] as Icon[])[v.time],18,2.15)+'<span class="assistive">'+time+'</span>'+segments(time)
      $('time').setAttribute('datetime',time)
      $('time').setAttribute('aria-label',timeNames[v.time]+', '+time+(raining?', rain':v.snowing?', snow':''))
      $('time').classList.toggle('wet',raining)
    }
  }
}
