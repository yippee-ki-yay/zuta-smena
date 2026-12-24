import {icon,button,logo} from './icons'
import {$,cameras} from './hud'
import {times,type View} from './view'
import type {Transmission} from './physics'
import type {Action} from './input'
import './panels.css'

export interface Preferences {
  transmission:Transmission
  traffic:number
  pedestrians:number
  quality:number
  motionBlur:boolean
  paint:string
  hints:boolean
  muted:boolean
  voices:boolean
}
export const modes:Transmission[]=['auto','manual','clutch']
export const modeNames=['Automatic','Manual','Manual + clutch']
const profiles=['Economy','Balanced','High']
const paints=[
  ['Taxi','#ffbd16'],['Crvena','#e52a17'],['Dunav','#185386'],['Krem','#f6dec3'],
  ['Maslina','#48624a'],['Bela','#dfe5e6'],['Grafit','#30353c']
]
const driving=[
 ['Take a fare','Enter'],['City map','M'],['Accelerate','W','↑'],['Brake','S','↓'],['Steer','A D','← →'],
 ['Shift down / up','Q','E'],['Honk','H'],['Double flash','F'],['Nitro','W + N'],['Camera','C'],['Radio','V'],['Žika’s shop','J'],['Settings','Esc','P']
]
const extraKeys=[
 ['Skip or cancel','Backspace'],['First to fourth','1 – 4'],['Neutral','0'],['Reverse','−'],['Clutch','Shift'],['Restart engine','I'],['Transmission','G'],
 ['Šljivovica, coffee','5','6'],['Ratluk for the rider','7'],['Blue light','8'],
 ['Handbrake','Space'],['Headlights','L'],['Indicators',',','.'],['Hazard lights','/'],['Radio power','K'],['Tune radio','[',']'],
 ['Look around','Drag'],['Look back','B'],['Face forward','Z'],['Look at console','Y'],['Driver close-up','Shift C'],['Time of day','T'],['Sound','O'],['Full screen','Alt ↵'],['Toggle HUD','U'],['Save a photo','X']
]
const keys=(rows:string[][])=>`<div class="key-list">${rows.map(([title,...items])=>`<div><span>${title}</span>${items.map(k=>`<kbd>${k}</kbd>`).join('')}</div>`).join('')}</div>`
const choices=(id:string,list:readonly string[])=>`<div class="choices" id="${id}">${list.map((v,i)=>`<button type="button" data-index="${i}">${v}</button>`).join('')}</div>`
const slider=(id:string,label:string)=>`<label class="slider"><span>${label}</span><input type="range" id="${id}" min="0" max="1.5" step=".25"/><output for="${id}" id="${id}-output"></output></label>`
const check=(id:string,name:string)=>`<label class="toggle"><input id="${id}" type="checkbox"/><span>${name}</span></label>`
export const defaults:Preferences={transmission:'auto',traffic:1,pedestrians:1,quality:1,motionBlur:typeof matchMedia!=='function'||!matchMedia('(prefers-reduced-motion: reduce)').matches,paint:paints[0][1],hints:true,voices:true,muted:false}
export function settings():Preferences{
  try{
    const v=JSON.parse(localStorage.getItem('bg45.settings')??'{}')
    const clean={...defaults}
    for(const k of ['muted','hints','voices','motionBlur'] as const)if(typeof v[k]==='boolean')clean[k]=v[k]
    for(const k of ['traffic','pedestrians'] as const)if(v[k]>=0&&v[k]<=1.5)clean[k]=+v[k]
    // Saves from before automatic became the default hold 'manual' whether or
    // not anyone picked it. Those start in automatic once.
    if(modes.includes(v.transmission)&&(v.gearbox||v.transmission!=='manual'))clean.transmission=v.transmission
    if([0,1,2].includes(v.quality))clean.quality=v.quality
    if(v.taxi&&paints.some(p=>p[1]===v.paint))clean.paint=v.paint
    return clean
  }catch{return {...defaults}}
}
export function persist(v:Preferences){try{localStorage.setItem('bg45.settings',JSON.stringify({...v,taxi:true,gearbox:true}))}catch{}}
export class Menu {
  root=document.createElement('div')
  private tab=0
  constructor(
    private prefs:Preferences,private view:View,command:(key:Action)=>void,
    edit:(key:keyof Preferences|'camera'|'time',value:number|string|boolean)=>void
  ){
    this.root.className='veil'
    this.root.id='menu';this.root.hidden=true
    this.root.innerHTML=`<div class="settings-panel" role="dialog" aria-modal="true" aria-label="Settings">
      <div class="menu-heading">${logo}${button('full','fullscreen','Full screen (Alt + Enter)')}${button('closeMenu','close','Close settings')}</div>
      <div class="resume-row"><button id="resume" class="primary">${icon('play',16)} Resume</button>
        <button id="showMap" class="subtle">${icon('map',18)} City map</button>
        <button id="showShop" class="subtle">${icon('shop',18)} Žika’s shop</button></div>
      <div id="career" hidden><span><b></b><small></small></span><button id="keepProgress" class="subtle" hidden>Save to Patch account</button></div>
      <nav class="tabs" aria-label="Menu sections"><button>Settings</button><button>Controls</button><button>Credits</button></nav>
      <div class="tab-page">
        <div class="setting"><span>Gearbox</span>${choices('gearChoices',modeNames)}</div>
        <div id="gearHelp"></div>
        <div class="setting"><span>Camera</span>${choices('viewChoices',cameras)}</div>
        <div class="setting"><span>Time of day</span>${choices('timeChoices',times)}</div>
        <div class="setting"><span>Graphics</span>${choices('qualityChoices',profiles)}</div>
        <div class="toggles">${check('muteAudio','Sound')}${check('voices','Voices')}${check('motionBlur','Motion blur')}${check('toggleTips','Key hints')}</div>
        <details id="moreSettings"><summary>Taxi, traffic &amp; extras</summary>
        <div class="paints"><span>Yugo 45 Taxi</span>${paints.map(([name,color])=>`<button aria-label="${name}" title="${name}" data-paint="${color}" style="--paint:${color}"></button>`).join('')}</div>
        ${slider('trafficDensity','Traffic')}${slider('peopleDensity','Pedestrians')}
        <div class="extras-row"><button id="free" class="subtle">${icon('car',17)} Free drive</button><button id="photo" class="subtle">${icon('download',17)} Save a photo</button></div>
        </details>
      </div>
      <div class="tab-page" hidden>
        <p>Accept on the VOZI phone. Stop in yellow for pickup and green for drop-off. Honk to ask for space. Tap F for a double flash or hold to repeat. Drivers make room when the road is clear. Open the map to find repairs between fares, and Žika’s shop to refill nitro.</p>
        ${keys(driving)}
        <details><summary>More shortcuts</summary>${keys(extraKeys)}</details>
        <details><summary>Driving the Yugo</summary>
          <p>Hold a mouse button and drag to look around. The pointer stays free to click the cab controls and the phone. Press Z to face forward or Y to inspect the console when parked. Click the shifter to shift up, right-click to shift down. Press the Yugo badge to honk.</p>
          <p>In Manual, the clutch is assisted. Press Q twice from first for reverse and W to accelerate. In Automatic, hold S for reverse.</p>
          <p>With Manual + clutch, hold Shift to start, shift or stop. Ease off Shift as you accelerate. Press Shift + I after a stall.</p>
          <p>Tap N for a burst or hold it under acceleration. Lift off to save the rest. A full bottle lasts six seconds. Refill it on the Engine shelf at Žika’s and pay for the amount you used.</p>
          <p>With a passenger aboard, use nitro or get a driver to move over. Pass cleanly within six seconds to earn a 40 RSD tip. Up to three passes count per ride.</p>
          <p>The light changes every 90 seconds. Press T to skip to the next time of day.</p>
          <p>The wipers start automatically in a shower. Allow more room to brake until the road dries.</p>
        </details>
        <details><summary>Radio</summary><p>Press V and the music starts. Pick Narodna, Turbo, Rap or Tape and use the arrows or the bracket keys to change songs. K switches the radio on or off without opening it. In the cab, click the left knob for power, the right knob to tune or the display for stations, and scroll a knob to adjust it. Your own files${import.meta.env.MODE==='patch'?' are':' and live FM, which connects to the broadcaster over the internet, are'} at the bottom of the radio.</p></details>
        <details><summary>Touch &amp; gamepad</summary>
          <p>Hold the arrows to drive. Use − and + to shift or tap the gear display to change transmission mode. Drag a finger across the view to look around. A tap works the cab controls. Tap the phone for directions.</p>
          <p>Use the left stick to steer, the triggers for pedals and the right stick to look around. Press A for the handbrake and B for the camera. Hold the left bumper and press Y to take a fare. At a gas station press X to refuel, or hold the left bumper and press X to repair. Press X again to stop early. Press the left stick to honk or Y to flash. Press the right stick while accelerating for nitro. Shift with the D-pad. Use the left bumper for the clutch and click the right stick off the gas to start.</p>
        </details>
      </div>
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
    for(const [id,k] of Object.entries({full:'fullscreen',free:'free',resume:'pause',closeMenu:'pause',showMap:'map',showShop:'shop',photo:'photo'})){
      $(id).addEventListener('click',()=>command(k as Action))
    }
    this.root.addEventListener('click',ev=>{if(ev.target===this.root)command('pause')})
    this.root.querySelectorAll('.tabs button').forEach((el,i)=>el.addEventListener('click',()=>this.chooseTab(i)))
    this.root.querySelectorAll<HTMLButtonElement>('button[data-paint]').forEach(el=>{
      el.addEventListener('click',()=>{edit('paint',el.dataset.paint!);this.sync()})
    })
    $('gearChoices').querySelectorAll('button').forEach((el,i)=>el.addEventListener('click',()=>{edit('transmission',modes[i]);this.sync()}))
    for(const [id,f] of [['timeChoices','time'],['viewChoices','camera'],['qualityChoices','quality']] as const){
      $(id).querySelectorAll('button').forEach((el,i)=>el.addEventListener('click',()=>{edit(f,i);this.sync()}))
    }
    for(const [id,k] of [['trafficDensity','traffic'],['peopleDensity','pedestrians']] as const){
      const el=$<HTMLInputElement>(id)
      el.addEventListener('input',()=>{edit(k,el.valueAsNumber);this.sync()})
    }
    for(const [id,k] of [['motionBlur','motionBlur'],['muteAudio','muted'],['voices','voices'],['toggleTips','hints']] as const){
      const el=$<HTMLInputElement>(id)
      el.addEventListener('change',()=>{edit(k,k==='muted'?!el.checked:el.checked);this.sync()})
    }
  }
  /** The driver's standing, and the offer to keep it on an account, where there is one to make. */
  career?:()=>{title:string;detail:string;keep?:()=>void}
  private chooseTab(index:number){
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
    }
    this.root.querySelectorAll<HTMLButtonElement>('button[data-paint]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.paint===this.prefs.paint)))
    const mode=modes.indexOf(this.prefs.transmission)
    $('gearChoices').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===mode)))
    $('gearHelp').textContent=['Hold the brake to reverse.','Clutch assist is on. Q shifts down and E shifts up.','Hold Shift to change gear. Ease off as you accelerate.'][mode]
    for(const [id,n] of [['timeChoices',this.view.time],['viewChoices',this.view.mode],['qualityChoices',this.prefs.quality]] as const){
      $(id).querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(n===i)))
    }
    for(const [id,k] of [['trafficDensity','traffic'],['peopleDensity','pedestrians']] as const){
      $<HTMLInputElement>(id).valueAsNumber=this.prefs[k]
      $(id+'-output').textContent=Math.round(this.prefs[k]*100)+'%'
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
    }else this.tab=0
  }
}
