import {hat,icon,logo,type Icon} from './icons'
import type {TestDrive} from './taxi/test-drive'
import {testSeconds} from './taxi/test-drive'
import './start-screen.css'
import {discord} from './links'

const rsd=(n:number)=>n.toLocaleString('sr-Latn-RS')+' RSD'
const minutes=testSeconds/60
export type Controls='keys'|'touch'|'pad'
export interface Career{rides:number;dinars:number;car:string;
  /** The shift is waiting on the street with a rider, who will not wait through a test drive. */
  busy:boolean}

const pressed:Record<Controls,readonly (readonly [string,...string[]])[]>={
  keys:[['Drive','W','A','S','D'],['Drift','Space'],['Accept a ride','Enter'],['Nitro','W + N'],['Honk','H'],['Map','M'],['Žika’s shop','J'],['Camera','C'],['Settings','Esc']],
  touch:[['Steer','Left arrows'],['Gas and brake','Right pedals'],['Accept a ride','Tap the phone'],['Look around','Drag']],
  pad:[['Steer','Left stick'],['Gas and brake','RT','LT'],['Drift','A'],['Accept a ride','LB + Y'],['Nitro','Right stick'],['Honk','Left stick click'],['Camera','B'],['Map','View'],['Settings','Menu']]
}
const steps=(how:Controls):[Icon,string,string][]=>[
  ['person','Accept a ride','It comes in on the phone on your dash. '+(how==='touch'?'Tap Accept.':how==='pad'?'Press LB + Y.':'Press Enter.')],
  ['route','Pick up the rider','Follow the arrows and stop in the yellow zone.'],
  ['destination','Beat the clock','Drop them off in the green zone. If time runs out, they leave without paying.']
]
const notes:[Icon,string][]=[
  ['shop','Spend dinars at Žika’s on cars, parts, paint and nitro.'],
  ['forward','Clean rides build a reputation that brings better fares.'],
  ['mechanic','Crashes damage the car. Gas stations repair and refuel it.']
]
const escape=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]!)
const plural=(n:number,one:string)=>n+' '+one+(n===1?'':'s')

/** The first thing after loading: how to play, and the two ways to do it. It also closes a test drive. */
export class StartScreen{
  readonly root=document.createElement('section')
  private busy=false
  /** The controls it explains. */
  how:Controls='keys'
  /** Opens the leaderboard, where there is one. */
  board?:()=>void
  constructor(private go:{shift():void;test():void},private newYear:{on():boolean;pick(on:boolean):void}){
    this.root.id='start';this.root.hidden=true
    this.root.setAttribute('role','dialog');this.root.setAttribute('aria-labelledby','startTitle')
    document.body.append(this.root)
    // Enter works wherever the focus is, and the arrows go between the two choices.
    document.addEventListener('keydown',ev=>{
      if(this.root.hidden||this.busy||ev.repeat||ev.altKey||ev.ctrlKey||ev.metaKey)return
      const [first,second]=this.root.querySelectorAll<HTMLButtonElement>('.start-choice')
      if(ev.code==='ArrowDown'||ev.code==='ArrowUp'){(document.activeElement===first?second:first).focus();ev.preventDefault()}
      else if((ev.code==='Enter'||ev.code==='NumpadEnter')&&!(ev.target instanceof HTMLButtonElement||ev.target instanceof HTMLAnchorElement)){first.click();ev.preventDefault()}
    })
  }
  get visible(){return !this.root.hidden}
  hide(){this.root.hidden=true}
  /** The car is being fetched. */
  wait(on:boolean){
    this.busy=on
    this.root.classList.toggle('waiting',on)
    for(const b of this.root.querySelectorAll('button'))b.disabled=on
  }
  problem(text:string){
    const el=this.root.querySelector<HTMLElement>('.start-problem')
    if(el){el.textContent=text;el.hidden=false}
  }
  private choices(career:Career,again:boolean,how:Controls){
    const going=career.rides>0||career.dinars>0||career.busy
    const key=(name:string)=>how==='touch'?'':`<kbd>${name}</kbd>`
    return `<footer>
      <p class="start-problem" role="alert" hidden></p>
      <button type="button" class="start-choice shift"><span><b>${going?'Continue your shift':'Start your shift'}</b>
        <small>${going?escape(rsd(career.dinars)+' · '+career.car+' · '+plural(career.rides,'ride')):'Earn dinars and buy better cars. Your progress is saved.'}</small></span>${key(how==='pad'?'Menu':'Enter')}</button>
      <button type="button" class="start-choice test"><span><b>${again?'Another '+minutes+' minutes':'Test drive · '+minutes+' min'}</b>
        <small>${career.busy?'Ends your current ride. ':''}Any car, any part, all free. Nothing is saved.</small></span>${how==='pad'?key('X'):''}</button>
      <a class="start-talk" href="${discord}" target="_blank" rel="noopener">${icon('voice',17,2.2)}<span><b>Join the Discord</b> · bugs, ideas and records</span></a>
    </footer>`
  }
  private fill(html:string){
    this.root.innerHTML=html
    if(this.board){
      const button=document.createElement('button')
      button.type='button';button.className='start-board'
      button.innerHTML=icon('trophy',19,2.3)+'Leaderboard'+(this.how==='pad'?'<kbd>B</kbd>':'')
      button.onclick=()=>this.board!()
      this.root.querySelector('header')!.append(button)
    }
    this.busy=false;this.root.classList.remove('waiting')
    this.root.querySelector<HTMLElement>('.shift')!.onclick=()=>this.go.shift()
    this.root.querySelector<HTMLElement>('.test')!.onclick=()=>this.go.test()
    const cap=document.createElement('button')
    const show=()=>{
      const on=this.newYear.on()
      cap.setAttribute('aria-pressed',String(on))
      cap.title=on?'New Year mode is on':'Turn on New Year mode'
    }
    cap.type='button';cap.className='start-hat hat';cap.innerHTML=hat
    cap.setAttribute('aria-label','New Year mode')
    cap.onclick=()=>{this.newYear.pick(!this.newYear.on());show()}
    show()
    this.root.querySelector('header')!.insertBefore(cap,this.root.querySelector('header h1'))
    this.root.hidden=false
    this.root.querySelector<HTMLElement>('.start-choice')!.focus({preventScroll:true})
  }
  welcome(career:Career,how:Controls){
    this.how=how
    this.fill(`<header>${logo}<h1 id="startTitle">You drive a taxi in Belgrade</h1></header>
      <div class="start-body">
        <ol>${steps(how).map(([art,title,text])=>`<li>${icon(art,20,2.4)}<div><b>${title}</b><span>${text}</span></div></li>`).join('')}</ol>
        <h2>Controls</h2>
        <div class="key-list">${pressed[how].map(([title,...keys])=>`<div><span>${title}</span>${keys.map(k=>`<kbd>${k}</kbd>`).join('')}</div>`).join('')}</div>
        <h2>Good to know</h2>
        <ul>${notes.map(([art,text])=>`<li>${icon(art,18,2.3)}<span>${text}</span></li>`).join('')}</ul>
      </div>${this.choices(career,false,how)}`)
  }
  /** What the test drive was, and what it would take to own it. */
  report(drive:TestDrive,career:Career,how:Controls){
    this.how=how
    const {cars,parts,worth,rides,earned}=drive.report
    const line=(a:string,b:string)=>`<div class="slip-line"><span>${escape(a)}</span><b>${escape(b)}</b></div>`
    const dearest=Math.max(...cars.map(c=>c.price))
    this.fill(`<header>${logo}<h1 id="startTitle">${drive.over?'Time’s up':'Test drive over'}</h1></header>
      <div class="start-body"><div class="start-slip">
        <h2>What you drove</h2>${cars.map(c=>line(c.name,rsd(c.price))).join('')}
        ${parts.length?line(plural(parts.length,'part')+' fitted',rsd(worth)):''}
        ${rides?`<h2>On paper</h2>${line(plural(rides,'ride')+' done',rsd(earned))}`:''}
        <p>${dearest+worth>2500?'The prices are what Žika charges in a real shift. Every ride you finish gets you closer.':'Žika has faster cars in the yard. Try one next time.'}</p>
      </div></div>${this.choices({...career,busy:false},true,how)}`)
  }
}
