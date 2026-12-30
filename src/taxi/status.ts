import {rebuildPrice,savedRides} from './ledger'
import {itemOf} from '../garage/catalogue'
import {standingLine} from './reputation'
import type {CloudSave} from './cloud'
import type {Boards,Place} from './boards'
import {towPrice} from '../fuel/tank'
import {icon} from '../icons'
import {dial,segments} from '../segments'
import {set,$} from '../hud'
import type {VehicleState} from '../physics'
import type {Action} from '../input'
import {dist} from '../geo'
import type {TaxiShift} from './dispatch'
import {handheld} from '../device'
import {roles} from './cast'
import './status.css'

const number=new Intl.NumberFormat('sr-Latn-RS',{maximumFractionDigits:0})
export const amount=(n:number)=>number.format(n)+' RSD'
const ranked=(p?:Place)=>p?' · #'+number.format(p.rank)+' of '+number.format(p.total):''
const signed=(n:number)=>(n>0?'+':'−')+Math.abs(n)

export class ShiftStatus{
  private panel=document.createElement('section')
  private receipt=document.createElement('section')
  private last=-1
  private previous=''
  private cash=0
  private still=matchMedia('(prefers-reduced-motion: reduce)')
  private health=-1
  private nitro=-1
  private fuel=-1
  private figures=-1
  private title=''
  private sizes=''
  /** The nearest pump, for the low fuel and repair hints. */
  pump?:{name:string;distance:number}
  /** The controller is in use, so name its button in the tow hint. */
  pad=false
  /** The player's Patch account, where the game is served by Patch. */
  account?:CloudSave
  /** Where the player stands among Patch's drivers. */
  boards?:Boards
  /** Opens the leaderboard. */
  board?:()=>void
  private slip=''
  constructor(container:HTMLElement,private taxi:TaxiShift,command:(action:Action)=>void){
    const el=this.panel,over=this.receipt
    el.id='shift'
    el.innerHTML=`<button id="shiftBook" title="Earnings and repairs (M)" aria-label="Earnings and repairs">
        <span id="money" aria-label="Cash" aria-live="polite"><span class="assistive"></span><span class="lit"></span></span>
        <span class="car-gauges">
        <span id="health" aria-label="Condition of the car">${icon('mechanic',18,2.6)}<i></i><b></b></span>
        <span id="boostGauge" aria-label="Nitro" title="Accelerate with N · Refill at Žika’s shop">${icon('nitro',18,2.6)}<i></i><b></b></span>
        <span id="fuelGauge" aria-label="Fuel" title="Fuel · Fill up at a gas station">${dial()}${icon('fuel',13,2.6)}<b></b></span>
        </span>
      </button>
      <div id="fareNote" role="status" hidden><i></i><div><b></b><small></small></div></div>`
    // The direction sign hangs below the slip, however long the message.
    el.append($('guidance'))
    container.append(el)
    // The nitro gauge leads to where nitro is sold.
    $('shiftBook').onclick=ev=>command((ev.target as Element).closest('#boostGauge')?'shop':'map')
    // With no keyboard, tap the hint to call the tow or find a pump.
    $('fareNote').onclick=()=>{
      const b=taxi.book
      if(b.dry)command('accept')
      else if(taxi.stage==='riding'&&taxi.act?.open)command('fee')
      else if(!taxi.active&&(b.lowFuel||b.condition<=25))command('station')
    }
    over.id='totaled';over.hidden=true
    over.setAttribute('role','dialog')
    over.setAttribute('aria-modal','true')
    over.setAttribute('aria-labelledby','shiftEnd')
    over.innerHTML=`<div class="shift-slip">
      <div class="check-stripe"></div>
      <div class="slip-head"><b>VOZI</b> BEOGRAD <span>BG • 045 • YU</span></div>
      <h1 id="shiftEnd">Shift over</h1>
      <p>Your car is totaled.</p>
      <div class="slip-line"><span>Fares completed</span><b id="endCount"></b></div>
      <div class="slip-line"><span>Expenses</span><b id="endCosts"></b></div>
      <div class="slip-line"><span>Best shift</span><b id="endBest"></b></div>
      <div class="slip-line" id="endWeekLine" hidden><span>Earned this week</span><b id="endWeek"></b></div>
      <div class="slip-line"><span>Reputation</span><b id="endRep"></b></div>
      <div class="slip-line end-pay"><span id="endMoneyLabel">Take-home pay</span><b id="endMoney"></b></div>
      <button id="rebuild">${icon('mechanic',19,2.5)} <span></span> <kbd>Enter</kbd></button>
      <button id="newShift">${icon('undo',19,2.5)} <span></span> <kbd>Enter</kbd></button>
      <small id="endNote"></small>
      <button id="slipBoard" hidden>${icon('trophy',18,2.3)} See the leaderboard</button>
      <button id="keepCareer" hidden>Sign in to join the leaderboard and keep this career</button>
      <small id="endAccount" hidden></small>
      </div>`
    document.body.append(over)
    $('rebuild').onclick=()=>command('accept')
    $('newShift').onclick=()=>command('restartShift')
    $('slipBoard').onclick=()=>this.board?.()
    $('keepCareer').onclick=()=>void this.account?.signIn()
  }
  /** The account changed while the slip was up. */
  refresh(){if(!this.receipt.hidden)this.choices()}
  /** Another screen is up. The slip would cover it and take its clicks, so it waits for the driver to come back. */
  away(){this.receipt.hidden=true}
  /** Another driver's books: show their cash as it is, without counting up to it. */
  reset(){this.last=-1}
  /** The slip's choices follow the cash in hand and who is signed in. */
  private choices(){
    const b=this.taxi.book,cloud=this.account,best=this.boards?.best,week=this.boards?.week
    const code=[b.canRebuild,b.lives,b.dinars,b.reputation,cloud?.state,cloud?.label,best?.rank,best?.total,week?.rank,week?.total,week?.value].join()
    if(code===this.slip)return false
    this.slip=code
    // A life beats a rebuild: it is paid for, and the ride goes on too.
    const life=b.canRevive,pay=life||b.canRebuild,point=b.checkpoint
    $('rebuild').hidden=!pay
    $('rebuild').querySelector('span')!.textContent=life?'Use a life · '+b.lives+' left':'Rebuild the car · '+amount(rebuildPrice)
    $('newShift').querySelector('span')!.textContent=point?'Start again from the save':'Start a new shift'
    $('newShift').classList.toggle('second',pay)
    $('newShift').querySelector('kbd')!.hidden=pay
    set('endMoneyLabel',pay?'Cash in hand':'Take-home pay')
    set('endRep',b.tier.name+' · '+standingLine(b.reputation))
    const over=point?'Starting again takes you back to your save: '+point.rides+' rides, '+amount(point.dinars)+' and what you owned then.'
      :'A new shift starts with a plain Yugo, no cash and nothing from Žika. The game saves every '+savedRides+' rides.'
    set('endNote',(life?'A life puts you back on the same street with your ride, cash and parts. '
      :pay?'Rebuilding keeps your parts and the rest of your cash. '
      :'A rebuild costs '+amount(rebuildPrice)+'. A life from Žika costs '+amount(itemOf('life')!.price)+', bought before you need it. ')+over)
    set('endBest',amount(b.best)+ranked(best))
    $('endWeekLine').hidden=!week
    if(week)set('endWeek',amount(week.value)+ranked(week))
    $('slipBoard').hidden=!this.board
    $('keepCareer').hidden=cloud?.state!=='guest'
    const kept=cloud?.state==='saved'||cloud?.state==='offline'
    $('endAccount').hidden=!kept
    if(kept)set('endAccount',cloud!.state==='saved'?'Career saved to '+cloud!.label:'Could not reach Patch. The career is saved in this browser.')
    return true
  }
  /** The slip waits while the last crash is still playing out. */
  update(dt:number,s:VehicleState,crashing=false){
    const t=this.taxi,b=t.book,a=t.fare,root=this.panel
    if(t.wrecked)$('hud').classList.add('knockout')
    if(t.wrecked&&!crashing&&this.receipt.hidden){
      set('endCount',String(b.rides))
      set('endCosts',amount(b.gross-b.dinars))
      set('endMoney',amount(b.dinars))
      this.slip='';this.choices()
      void this.boards?.look()
      this.receipt.hidden=false
      $(b.canRevive||b.canRebuild?'rebuild':'newShift').focus({preventScroll:true})
    }else if(t.wrecked&&!this.receipt.hidden)this.choices()
    else if(!t.wrecked&&!this.receipt.hidden){
      this.receipt.hidden=true
      $('hud').classList.remove('knockout')
      $('world').focus({preventScroll:true})
    }else if(!t.wrecked)$('hud').classList.remove('knockout')
    root.hidden=t.wrecked
    if(root.hidden)return
    if(b.dinars!==this.last){
      if(this.last<0||b.dinars<this.last)this.cash=b.dinars
      else $('money').animate([{color:'#fff3d6',transform:'scale(1.1)'},{color:'#ffae53',transform:'scale(1)'}],{duration:750})
      this.last=b.dinars
    }
    const boost=$('boostGauge')
    boost.classList.toggle('flow',s.boost>.05&&b.nitro>0)
    // A bigger bottle or tank changes the scale of its gauge.
    const sizes=b.nitroSize+'/'+b.tankSize+'/'+b.perks.armour
    if(this.sizes!==sizes){this.sizes=sizes;this.nitro=this.fuel=this.health=-1}
    const quantity=Math.ceil(b.nitro*10-1e-6)
    if(this.nitro!==quantity){
      this.nitro=quantity
      boost.classList.toggle('empty',!quantity)
      boost.querySelector('b')!.textContent=quantity?(quantity/10).toFixed(1)+' s':'Refill'
      boost.style.setProperty('--life',String(100*quantity/(b.nitroSize*10)))
      boost.title=quantity?'Accelerate with N · Refill at Žika’s shop':'Refill nitro at Žika’s shop'
    }
    const litres=Math.ceil(b.fuel-1e-6)
    if(this.fuel!==litres){
      this.fuel=litres
      const gauge=$('fuelGauge')
      gauge.classList.toggle('low',b.lowFuel&&!b.dry)
      gauge.classList.toggle('dry',b.dry)
      gauge.querySelector('b')!.textContent=litres?litres+' L':'Empty'
      gauge.style.setProperty('--life',String(100*b.fuel/b.tankSize))
      gauge.title='Fuel · '+litres+' of '+b.tankSize+' litres'
    }
    if(this.health!==b.health){
      this.health=b.health
      const gauge=$('health')
      gauge.querySelector('b')!.textContent=b.condition+'%'
      gauge.style.setProperty('--life',String(b.condition))
      gauge.classList.toggle('low',b.condition<=24)
      gauge.style.setProperty('--status',b.condition>60?'#6fdc5c':b.condition>24?'#ffb02e':'#ff4a2e')
      gauge.title='Condition · '+Math.round(b.health*(1+b.perks.armour))+' / '+Math.round(b.capacity*(1+b.perks.armour))
    }
    this.cash+=Math.min(b.dinars-this.cash,dt*Math.max(700,(b.dinars-this.cash)*5))
    const cash=Math.round(this.cash)
    if(this.figures!==cash){
      this.figures=cash
      const [words,lit]=$('money').children
      words.textContent=amount(cash)
      lit.innerHTML=segments(String(cash).padStart(4,' '))
    }
    let label='',detail='',symbol:'pin'|'person'|'destination'|'mechanic'|'horn'|'radio'|'route'|'car'|'undo'|'fuel'='person'
    const pump=this.pump?this.pump.name+' · '+Math.round(this.pump.distance/10)*10+' m':'Find a gas station'
    if(b.dry&&!t.locked){
      label='Out of fuel';symbol='fuel'
      detail=this.pump&&this.pump.distance<9?'Fill up at the pump':(this.pad?'X':handheld?'Tap here':'Enter')+' · Tow to '+(this.pump?.name??'a pump')+' · '+amount(Math.min(b.dinars,towPrice))
    }else if(t.stage==='offer'&&a.intro){
      label='Pick up '+a.name
      detail='Accept on the phone · '+Math.round(dist(s,a.pickup))+' m'
    }else if(t.stage==='offer'&&t.elapsed<6){
      label=(a.urgent?'Rush · No pay if late':a.relaxed?'No hurry':'New ride')+' · '+a.name+(a.cast?' · '+roles[a.cast].tag:'');detail=a.pickup.title+' → '+a.drop.title
    }else if(t.stage==='pickup'&&t.approachDistance<85){
      label=t.approachDistance<10?'Stop for '+a.name:'Pick up '+a.name
      detail=(t.approachDistance<19?t.stopText:'Yellow zone')+' · '+Math.round(t.approachDistance)+' m'
    }else if(t.collecting){
      label='Collecting the keys';detail='Look to your right';symbol='person'
    }else if(t.walkout){
      label=a.name+' has had enough';detail=t.locked?'Out of time · No fare':'Out of time · '+t.stopText;symbol='person'
    }else if(t.stage==='leaving'&&t.act&&t.messageFor>0){
      label=a.name;detail=t.message
    }else if(t.locked){
      label=t.stage==='boarding'?a.name+' is getting in':a.name+' is getting out';detail='Wait for the door'
    }else if(t.stage==='riding'){
      if(t.approachDistance<31&&(!t.via||t.keys)){
        label=t.keys?'Stop for the keys':'Stop for drop-off'
        detail=t.stopText+' · '+Math.round(t.approachDistance)+' m'
        symbol=t.keys?'person':'destination'
      }else if(t.story.active){
        label=a.name+' · '+t.story.hint
        detail='Extra tip +'+amount(t.story.reward)+' · '+Math.ceil(t.story.timeLeft)+' s'
        symbol=t.story.name==='music'||t.story.name==='quiet'?'radio':t.story.name==='hello'||t.story.name==='wave'?'horn':'car'
      }else if(t.via){
        const extra=a.original?a.price-a.original.price:0
        label=(t.keys?'Keys':'Detour')+(extra?' · +'+amount(extra):'')
        detail=(t.keys?'Stop at ':'Pass ')+t.via.title;symbol='route'
      }else if(t.approachDistance<72){
        label='Drop off '+a.name
        detail='Green zone · '+Math.round(t.approachDistance)+' m';symbol='destination'
      }else if(t.act&&!t.messageFor){
        const {act}=t
        label=a.name+' · '+act.hint+(act.open?this.pad?' · X':handheld?' · Tap here':' · 9':'')
        detail=act.detail;symbol='car'
      }else if(t.messageFor>0){
        label=t.driverSpeaking?'You':a.name;detail=t.message;if(t.driverSpeaking)symbol='car'
      }
    }else if(t.stage==='receipt'&&t.act&&t.messageFor>0){
      label='You';detail=t.message;symbol='car'
    }else if(t.stage==='receipt'){
      // A new tier is the headline. Otherwise the ride's pay is, with what it did for the driver's name.
      label=(t.promoted?'Now '+t.promoted+'  ·  ':'')+'+'+amount(t.charge+t.tip)
      detail=t.promoted?b.tier.perk:t.act?t.act.result+'  ·  '+'★'.repeat(t.stars)+(t.standing?'  ·  Rep '+signed(t.standing):''):'Fare '+t.charge+'  ·  '+(t.bakshish?'Big tip ':'Tip ')+t.tip+'  ·  '+'★'.repeat(t.stars)+(t.standing?'  ·  Rep '+signed(t.standing):'')
      symbol='destination'
    }else if(t.stage==='missed'){
      label=t.reason;detail=(t.deserted?a.name+(t.reason==='Time ran out'?' left without paying':' did not wait'):'Try again or find a new fare')+(t.standing?'  ·  Rep '+signed(t.standing):'');symbol='undo'
    }else if(b.lowFuel&&!t.active){
      label='Fuel low · '+Math.ceil(b.fuel)+' L';detail=pump;symbol='fuel'
    }else if(b.condition<=25&&!t.active){
      label='Repairs needed';detail=pump;symbol='mechanic'
    }
    // The driver also has opinions with nobody in the back.
    if(!label&&t.messageFor>0&&t.driverSpeaking){label='You';detail=t.message;symbol='car'}
    const code=label+detail+symbol
    if(this.previous!==code){
      this.previous=code
      const note=$('fareNote')
      note.hidden=!label
      note.querySelector('b')!.textContent=label
      // A new message is printed out of the meter. A changing distance is not.
      if(label&&label!==this.title&&!this.still.matches)
        note.animate([{transform:'translateY(-100%)'},{transform:'none'}],{duration:380,easing:'steps(9)'})
      this.title=label
      note.querySelector('small')!.textContent=detail
      note.querySelector('i')!.innerHTML=icon(symbol,21,2.35)
      note.dataset.kind=t.stage
      note.classList.toggle('tap',symbol==='fuel'||symbol==='mechanic'&&label==='Repairs needed'||t.stage==='riding'&&!!t.act?.open)
    }
  }
}
