import {icon} from '../icons'
import type {Action} from '../input'
import './panel.css'

export interface PumpOffer {
  station:string
  /** The tank's level, shown beside the name. */
  tank:string
  /** Show the controller's buttons in place of the keys. */
  pad?:boolean
  /** What Enter does here, with its price line. Empty when nothing is for sale. */
  fuel?:{label:string;detail:string;price:string;enabled:boolean}
  repair?:{label:string;detail:string;price:string;enabled:boolean}
  /** A job in progress, with what it has come to so far. `done` runs from 0 to 1. */
  busy?:{repair:boolean;label:string;detail:string;price:string;done:number}
}

// The two choices at the pump, and while one is running, a way to stop it. They can be clicked as well as keyed, so
// the panel also works on a phone.
export class PumpPanel {
  private el=document.createElement('section')
  private shown=''
  constructor(container:HTMLElement,command:(action:Action)=>void){
    this.el.id='pump'
    this.el.hidden=true
    this.el.setAttribute('aria-label','Fuel station')
    this.el.addEventListener('click',ev=>{
      const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-act]')
      if(b&&!b.disabled)command(b.dataset.act as Action)
    })
    container.append(this.el)
  }
  show(offer?:PumpOffer){
    // The figures of a running job change every frame. Only their text does:
    // a new button under the finger would swallow the tap that stops it.
    const busy=offer?.busy
    const key=offer?JSON.stringify(busy?[offer.station,offer.pad,busy.label]:offer):''
    if(key!==this.shown){
      this.shown=key
      this.el.hidden=!offer
      if(offer)this.draw(offer)
    }
    if(!busy||!offer)return
    this.el.style.setProperty('--done',(busy.done*100).toFixed(1)+'%')
    for(const [part,text] of [['header small',offer.tank],['.busy small',busy.detail],['.busy strong',busy.price]]){
      const el=this.el.querySelector(part)!
      if(el.textContent!==text)el.textContent=text
    }
  }
  private draw(offer:PumpOffer){
    const keys={refuel:offer.pad?'X':'↵',repair:offer.pad?'LB + X':'R'},busy=offer.busy
    const line=(act:'refuel'|'repair',o:NonNullable<PumpOffer['fuel']>)=>
      `<button type="button" data-act="${act}"${o.enabled?'':' disabled'}><kbd>${keys[act]}</kbd><span>${o.label}<small>${o.detail}</small></span><strong>${o.price}</strong></button>`
    this.el.innerHTML=`<header>${icon('fuel',19,2.3)}${offer.station}<small>${offer.tank}</small></header>`+
      (busy?`<button type="button" class="busy" data-act="${busy.repair?'repair':'refuel'}"><span>${busy.label}<small></small></span><strong></strong><i></i><em><kbd>${keys[busy.repair?'repair':'refuel']}</kbd>Stop here</em></button>`:
        (offer.fuel?line('refuel',offer.fuel):'')+(offer.repair?line('repair',offer.repair):''))
  }
}
