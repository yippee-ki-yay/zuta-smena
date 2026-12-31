import {icon,button,logo,type Icon} from './icons'
import {$,cameras} from './hud'
import {times,type View} from './view'
import type {Transmission} from './physics'
import type {Action,Input} from './input'
import {WheelMenu} from './driver/wheel-menu'
import './panels.css'
import {handheld} from './device'
import {discordLink} from './links'

export interface Preferences {
  transmission:Transmission
  time:0|1|2|'auto'
  quality:number
  /** The driver chose the graphics, or was asked and kept them. The game does not ask again. */
  graphicsPicked:boolean
  /** The game asked about Low graphics, and got an answer. */
  lowAsked:boolean
  motionBlur:boolean
  hints:boolean
  muted:boolean
  voices:boolean
  /** Snow, lights and holiday radio. On only when the player clicks the Santa hat. */
  newYear:boolean
}
export const modes:Transmission[]=['auto','manual','clutch']
export const modeNames=['Automatic','Manual','Manual + clutch']
/** The graphics from the simplest up. The setting counts from Economy, so Low is -1. */
export const profiles=['Low','Economy','Balanced','High']
export const profileName=(quality:number)=>profiles[quality+1]
const driving=[
 ['Take a fare','Enter'],['City map','M'],['Accelerate','W','↑'],['Brake','S','↓'],['Steer','A D','← →'],['Handbrake, drift','Space'],
 ['Shift down / up','Q','E'],['Honk','H'],['Double flash','F'],['Nitro','W + N'],['Camera','C'],['Radio','V'],['Žika’s shop','J'],['Bethoven Bet','Shift + M'],['Settings','Esc','P']
]
const extraKeys=[
 ['Skip or cancel','Backspace'],['First to fourth','1 – 4'],['Higher gears','E'],['Neutral','0'],['Reverse','−'],['Clutch','Shift'],['Restart engine','I'],['Transmission','G'],
 ['Šljivovica, coffee','5','6'],['Ratluk for the rider','7'],['Blue light','8'],
 ['Headlights','L'],['Indicators',',','.'],['Hazard lights','/'],['Radio power','K'],['Tune radio','[',']'],
 ['Look around','Drag'],['Look back','B'],['Face forward','Z'],['Look at console','Y'],['Driver close-up','Shift C'],['Time of day','T'],['Sound','O'],['Full screen','Alt ↵'],['Toggle HUD','U'],['Save a photo','X']
]
const touchHelp='Hold the arrows on the left to steer and the pedals on the right to brake and drive. Use − and + to shift or tap the gear display to change transmission mode. Drag a finger across the view to look around. A tap works the cab controls. Tap the phone for directions.'
const keys=(rows:string[][])=>`<div class="key-list">${rows.map(([title,...items])=>`<div><span>${title}</span>${items.map(k=>`<kbd>${k}</kbd>`).join('')}</div>`).join('')}</div>`
const choices=(id:string,list:readonly string[])=>`<div class="choices" id="${id}">${list.map((v,i)=>`<button type="button" data-index="${i}">${v}</button>`).join('')}</div>`
const check=(id:string,art:Icon,name:string)=>`<label class="toggle"><input id="${id}" type="checkbox"/>${icon(art,22)}<span>${name}</span></label>`
export const defaults:Preferences={transmission:'auto',time:'auto',quality:handheld?0:1,graphicsPicked:false,lowAsked:false,motionBlur:typeof matchMedia!=='function'||!matchMedia('(prefers-reduced-motion: reduce)').matches,hints:true,voices:true,muted:false,newYear:false}
export function settings():Preferences{
  try{
    const v=JSON.parse(localStorage.getItem('bg45.settings')??'{}')
    const clean={...defaults}
    for(const k of ['muted','hints','voices','motionBlur','newYear'] as const)if(typeof v[k]==='boolean')clean[k]=v[k]
    // Saves from before automatic became the default hold 'manual' whether or
    // not anyone picked it. Those start in automatic once.
    if(modes.includes(v.transmission)&&(v.gearbox||v.transmission!=='manual'))clean.transmission=v.transmission
    if(v.time===0||v.time===1||v.time===2)clean.time=v.time
    if([-1,0,1,2].includes(v.quality))clean.quality=v.quality
    // Older saves do not say who chose, but anything other than the default was picked by hand.
    clean.graphicsPicked=v.graphicsPicked===true||clean.quality!==defaults.quality
    clean.lowAsked=v.lowAsked===true
    return clean
  }catch{return {...defaults}}
}
export function persist(v:Preferences){try{localStorage.setItem('bg45.settings',JSON.stringify({...v,gearbox:true}))}catch{}}
export class Menu {
  root=document.createElement('div')
  private tab=0
  constructor(
    private prefs:Preferences,private view:View,command:(key:Action)=>void,
    edit:(key:keyof Preferences|'camera',value:number|string|boolean)=>void
  ){
    this.root.className='veil'
    this.root.id='menu';this.root.hidden=true
    this.root.innerHTML=`<div class="settings-panel" role="dialog" aria-modal="true" aria-label="Settings">
      <div class="menu-heading">${logo}${button('full','fullscreen','Full screen (Alt + Enter)')}${button('closeMenu','close','Close settings')}</div>
      <div class="resume-row"><button id="resume" class="primary">${icon('play',16)} Resume</button>
        <button id="showMap" class="subtle">${icon('map',18)} City map</button>
        <button id="showShop" class="subtle">${icon('shop',18)} Žika’s shop</button></div>
      <div id="career" hidden><i>${icon('person',19,2.1)}</i><span><b></b><small></small></span><button id="keepProgress" class="subtle" hidden>Save to Patch account</button><button id="goHome" class="subtle"></button></div>
      <nav class="tabs" aria-label="Menu sections"><button>Settings</button><button>Controls</button><button>Wheel</button><button>Credits</button></nav>
      <div class="tab-page">
        <div class="setting"><span>Gearbox</span>${choices('gearChoices',modeNames)}</div>
        <div id="gearHelp"></div>
        <div class="setting"><span>Camera</span>${choices('viewChoices',cameras)}</div>
        <div class="setting"><span>Time of day</span>${choices('timeChoices',[...times,'Auto'])}</div>
        <div class="setting"><span>Graphics</span>${choices('qualityChoices',profiles)}</div>
        <div class="toggles">${check('muteAudio','sound','Sound')}${check('voices','voice','Voices')}${check('motionBlur','blur','Motion blur')}${check('toggleTips','keys','Key hints')}</div>
      </div>
      <div class="tab-page" hidden>
        <p>Accept on the VOZI phone. Stop in yellow for pickup and green for drop-off. Honk to ask for space. ${handheld?'Tap the headlight button':'Tap F'} for a double flash or hold to repeat. Drivers make room when the road is clear. Open the map to find repairs between fares, and Žika’s shop to refill nitro.</p>
        ${handheld?'<p>'+touchHelp+'</p>':keys(driving)+`<details><summary>More shortcuts</summary>${keys(extraKeys)}</details>`}
        <details><summary>Driving the Yugo</summary>
          <p>Hold a mouse button and drag to look around. The pointer stays free to click the cab controls and the phone. Press Z to face forward or Y to inspect the console when parked. Click the shifter to shift up, right-click to shift down. Press the Yugo badge to honk.</p>
          <p>In Manual, the clutch is assisted. Press Q twice from first for reverse and W to accelerate. In Automatic, keep holding S for a second after you stop, or press it again, for reverse.</p>
          <p>With Manual + clutch, hold Shift to start, shift or stop. Ease off Shift as you accelerate. Press Shift + I after a stall.</p>
          <p>Tap N for a burst or hold it under acceleration. Lift off to save the rest. A full bottle lasts six seconds. Refill it on the Engine shelf at Žika’s and pay for the amount you used.</p>
          <p>With a passenger aboard, use nitro or get a driver to move over. Pass cleanly within six seconds to earn a 40 RSD tip. Up to three passes count per ride.</p>
          <p>Choose a time in Settings to keep it across shifts. Auto changes the light every five minutes. Press T to skip to the next time of day.</p>
          <p>The wipers start automatically in a shower. Allow more room to brake until the road dries.</p>
          <p>Click the Santa hat at the top of the screen for snow, city lights and holiday radio. Click it again to go back. The snow takes about three seconds to settle or melt. Ploughed lanes grip better than the edges, and tunnels stay dry. Riders allow a little more time.</p>
        </details>
        <details><summary>Radio</summary><p>The radio is on when your shift starts, tuned to Turbo. Press V to open it. Pick Narodna, Turbo, Rap or Tape and use the arrows or the bracket keys to change songs. K switches the radio on or off without opening it. In the cab, click the left knob for power, the right knob to tune or the display for stations, and scroll a knob to adjust it. Your own files${import.meta.env.MODE==='patch'?' are':' and live FM, which connects to the broadcaster over the internet, are'} at the bottom of the radio.</p></details>
        <details><summary>Touch &amp; gamepad</summary>
          ${handheld?'':`<p>${touchHelp}</p>`}
          <p>Use the left stick to steer, the triggers for pedals and the right stick to look around. Hold A for the handbrake to drift and B for the camera. Hold the left bumper and press Y to take a fare. At a gas station press X to refuel, or hold the left bumper and press X to repair. Press X again to stop early. Press the left stick to honk or Y to flash. Press the right stick while accelerating for nitro. Shift with the D-pad. Use the left bumper for the clutch and click the right stick off the gas to start.</p>
        </details>
      </div>
      <div class="tab-page wheel-panel" hidden></div>
      <div class="tab-page text-content" hidden>
        <h3>Žuta Smena · Belgrade Taxi</h3>
        <p>An independent driving simulation set in Belgrade, Serbia. Buildings combine surveyed footprints, original landmark models and inferred architecture. Business names come from mapped locations. Storefront designs and sign placement are interpretations.</p>
        <h3>Map and terrain</h3>
        <p>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · ODbL. Serbia extract by <a target="_blank" rel="noopener" href="https://download.geofabrik.de/europe/serbia.html">Geofabrik</a>. <a target="_blank" href="./map/README.txt">Map data and licenses</a>.</p>
        <p>Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA&#59; all rights reserved.</p>
        <p>Estimated floor counts use a modified <a href="https://doi.org/10.2909/42690e05-edf4-43fc-8020-33e130f62023" target="_blank" rel="noopener">Urban Atlas 2012 layer</a> from the European Union’s Copernicus Land Monitoring Service.</p>
        <h3>Art and sound</h3>
        <p>Original Yugo 45, traffic, crowds, bridges and buildings. Sky and surface textures from <a href="https://polyhaven.com" target="_blank" rel="noopener">Poly Haven</a> (CC0). Title illustration and additional facade and foliage sheets made with OpenAI image generation. <a target="_blank" href="./audio/credits.txt">Field recordings and effects</a>.</p>
        <p>The fictional driver and passengers speak Serbian, sometimes strongly, with English captions. Synthetic voices from Google Gemini 3.8 Flash TTS. <a href="./audio/voices.txt" target="_blank" rel="noopener">Voice credits</a>.</p>
        <p>Original <a href="./audio/tapes.txt" target="_blank" rel="noopener">radio music</a>.${import.meta.env.MODE==='patch'?'':' Optional live radio from <a href="https://rts.rs/lat/radio/frekvencije.html" target="_blank" rel="noopener">Radio Beograd</a> and <a href="https://www.playradio.rs/" target="_blank" rel="noopener">Play Radio</a>. Broadcasts belong to their respective owners.'}</p>
        <p>Built with Three.js, Rapier and Blender. <a href="./licenses.txt" target="_blank" rel="noopener">Software licenses</a>. Signs and routes in this game are for simulation only.</p>
      </div>
      ${discordLink('talk',icon('voice',18))}
    </div>`
    document.body.append(this.root)
    const fullscreen=()=>{
      const btn=$('full')
      btn.hidden=!document.fullscreenEnabled
      btn.innerHTML=icon(document.fullscreenElement?'reduce':'fullscreen')
      btn.setAttribute('aria-label',btn.title=(document.fullscreenElement?'Exit full screen':'Full screen')+' (Alt + Enter)')
    }
    document.addEventListener('fullscreenchange',fullscreen)
    fullscreen()
    for(const [id,k] of Object.entries({full:'fullscreen',resume:'pause',closeMenu:'pause',showMap:'map',showShop:'shop',goHome:'home'})){
      $(id).addEventListener('click',()=>command(k as Action))
    }
    this.root.addEventListener('click',ev=>{if(ev.target===this.root)command('pause')})
    this.root.querySelectorAll('.tabs button').forEach((el,i)=>el.addEventListener('click',()=>this.chooseTab(i)))
    $('gearChoices').querySelectorAll('button').forEach((el,i)=>el.addEventListener('click',()=>{edit('transmission',modes[i]);this.sync()}))
    $('timeChoices').querySelectorAll('button').forEach((el,i)=>el.addEventListener('click',()=>{edit('time',i===times.length?'auto':i);this.sync()}))
    for(const [id,f] of [['viewChoices','camera'],['qualityChoices','quality']] as const){
      $(id).querySelectorAll('button').forEach((el,i)=>el.addEventListener('click',()=>{edit(f,f==='quality'?i-1:i);this.sync()}))
    }
    for(const [id,k] of [['motionBlur','motionBlur'],['muteAudio','muted'],['voices','voices'],['toggleTips','hints']] as const){
      const el=$<HTMLInputElement>(id)
      el.addEventListener('change',()=>{edit(k,k==='muted'?!el.checked:el.checked);this.sync()})
    }
  }
  /** The driver's standing, and the offer to keep it on an account, where there is one to make. */
  career?:()=>{title:string;detail:string;keep?:()=>void;home:string}
  private wheel?:WheelMenu
  attachWheel(input:Input){
    this.wheel=new WheelMenu(this.root.querySelector<HTMLElement>('.wheel-panel')!,input)
  }
  private chooseTab(index:number){
    this.wheel?.visible(index===2)
    this.tab=index
    this.root.querySelectorAll('.tabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
    this.root.querySelectorAll<HTMLElement>('.tab-page').forEach((el,i)=>el.hidden=i!==index)
  }
  sync(){
    this.chooseTab(this.tab)
    const career=this.career?.()
    $('career').hidden=!career
    if(career){
      $('career').querySelector('b')!.textContent=career.title
      $('career').querySelector('small')!.textContent=career.detail
      $('keepProgress').hidden=!career.keep
      $('keepProgress').onclick=career.keep??null
      $('goHome').textContent=career.home
    }
    const mode=modes.indexOf(this.prefs.transmission)
    $('gearChoices').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===mode)))
    $('gearHelp').textContent=['To reverse, keep holding the brake for a second after you stop, or press it again.','Clutch assist is on. '+(handheld?'− shifts down and + shifts up.':'Q shifts down and E shifts up.'),'Hold '+(handheld?'Clutch':'Shift')+' to change gear. Ease off as you accelerate.'][mode]
    const time=this.prefs.time==='auto'?times.length:this.prefs.time
    for(const [id,n] of [['timeChoices',time],['viewChoices',this.view.mode],['qualityChoices',this.prefs.quality+1]] as const){
      $(id).querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(n===i)))
    }
    $<HTMLInputElement>('motionBlur').checked=this.prefs.motionBlur&&this.view.pipeline.hdr
    $<HTMLInputElement>('motionBlur').disabled=!this.view.pipeline.hdr
    $<HTMLInputElement>('muteAudio').checked=!this.prefs.muted
    $<HTMLInputElement>('voices').checked=this.prefs.voices
    $<HTMLInputElement>('toggleTips').checked=this.prefs.hints
  }
  visible(on:boolean){
    this.root.hidden=!on
    if(on){
      this.sync()
      $('resume').focus({preventScroll:true})
    }else {this.wheel?.visible(false);this.tab=0}
  }
}
