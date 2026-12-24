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
  /** A job in progress, 0 to 1. */
  busy?:{label:string;done:number}
}

// The two choices at the pump. They can be clicked as well as keyed, so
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
    const key=offer?JSON.stringify(offer.busy?{...offer,busy:{label:offer.busy.label}}:offer):''
    if(offer?.busy)this.el.style.setProperty('--done',Math.round(offer.busy.done*100)+'%')
    if(key===this.shown)return
    this.shown=key
    this.el.hidden=!offer
    if(!offer)return
    const line=(act:string,keys:string,o:NonNullable<PumpOffer['fuel']>)=>
      `<button type="button" data-act="${act}"${o.enabled?'':' disabled'}><kbd>${keys}</kbd><span>${o.label}<small>${o.detail}</small></span><strong>${o.price}</strong></button>`
    this.el.innerHTML=`<header>${icon('fuel',19,2.3)}${offer.station}<small>${offer.tank}</small></header>`+
      (offer.busy?`<div class="busy">${offer.busy.label}<i></i></div>`:
        (offer.fuel?line('refuel',offer.pad?'X':'↵',offer.fuel):'')+(offer.repair?line('repair',offer.pad?'LB + X':'R',offer.repair):''))
  }
}
