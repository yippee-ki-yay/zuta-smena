import {icon} from '../icons'
import type {Action} from '../input'
import type {ShiftBook} from '../taxi/ledger'
import {carOf,catalogue,categories,perkLabels,pocket,refit,type Angle,type Category,type Item} from './catalogue'
import type {CarId} from '../cars/shape'
import type {Refreshments} from './refreshments'
import './shop.css'

const rsd=(n:number)=>n.toLocaleString('sr-Latn-RS')+' RSD'
export interface ShopWindow{
  /** Show a car with these parts on, seen from here. */
  preview(fitted:readonly string[],angle:Angle,lamp:boolean,car:CarId):void
  /** Why the driver cannot change cars right now, or nothing. */
  tied():string
  /** Something was bought, fitted or taken off. */
  changed(item:Item,what:'bought'|'fitted'|'removed'):void
  refused():void
  close():void
}

const lookup=new Map(catalogue.map(i=>[i.id,i]))
const itemOf=(id:string)=>lookup.get(id)
/** Kod Žike: cars, parts, smells and drinks, paid with fares. */
export class Shop{
  readonly root=document.createElement('section')
  private tab:Category='cars'
  private picked:Item=catalogue[0]
  private list:HTMLElement
  private detail:HTMLElement
  /** The clock of a test drive, for the sign where the cash is shown. */
  clock=''
  constructor(public book:ShiftBook,private front:ShopWindow){
    this.root.id='shop';this.root.hidden=true
    this.root.setAttribute('role','dialog');this.root.setAttribute('aria-label','Kod Žike, cars and parts')
    this.root.innerHTML=`<header>
        <div class="shop-sign"><b>Kod Žike</b><span>Delovi i auto-plac · dok ima svetla</span></div>
        <strong id="shopCash"></strong>
        <button type="button" id="shopClose" aria-label="Close the shop" title="Back to the street (J)">${icon('close',18,2.4)}</button>
      </header>
      <nav aria-label="Departments">${categories.map(c=>`<button type="button" data-tab="${c.id}" title="${c.local}">${c.name}</button>`).join('')}</nav>
      <div class="shop-list" role="listbox" aria-label="Parts"></div>
      <article class="shop-detail" aria-live="polite"></article>
      <footer></footer>`
    document.body.append(this.root)
    this.list=this.root.querySelector('.shop-list')!
    this.detail=this.root.querySelector('.shop-detail')!
    this.root.querySelector<HTMLElement>('#shopClose')!.onclick=()=>front.close()
    for(const b of this.root.querySelectorAll<HTMLElement>('[data-tab]'))b.onclick=()=>this.turn(b.dataset.tab as Category)
    this.root.addEventListener('keydown',ev=>{
      const step={ArrowDown:1,ArrowUp:-1}[ev.code],side={ArrowRight:1,ArrowLeft:-1}[ev.code]
      if(step)this.move(step)
      else if(side)this.shift(side)
      else if((ev.code==='Enter'||ev.code==='NumpadEnter')&&!ev.repeat&&!(ev.target as HTMLElement).closest('nav,header,footer'))this.act()
      else return
      ev.preventDefault();ev.stopPropagation()
    })
  }
  get visible(){return !this.root.hidden}
  open(){
    this.root.hidden=false
    this.turn(this.tab,this.picked)
  }
  hide(){this.root.hidden=true}
  /** Serve another driver, starting from the yard. */
  serve(book:ShiftBook){
    this.book=book
    this.tab='cars';this.picked=catalogue[0]
    this.root.classList.toggle('trial',book.trial)
  }
  /** The controller's buttons arrive as driving commands. True when the shop used it. */
  command(action:Action){
    if(action==='upshift')this.move(-1)
    else if(action==='downshift')this.move(1)
    else if(action==='tunePrev')this.shift(-1)
    else if(action==='tuneNext')this.shift(1)
    else if(action==='refuel'||action==='accept')this.act()
    else if(action==='camera')this.front.close()
    else return false
    return true
  }
  private get shelf(){
    // A test drive gets a fresh car after every wreck, so it has no use for a life.
    return catalogue.filter(i=>i.category===this.tab&&!(this.book.trial&&i.supply==='life'))
  }
  private move(by:number){
    const shelf=this.shelf,i=shelf.indexOf(this.picked)
    this.pick(shelf[(i+by+shelf.length)%shelf.length])
  }
  private shift(by:number){
    const i=categories.findIndex(c=>c.id===this.tab)
    this.turn(categories[(i+by+categories.length)%categories.length].id)
  }
  private turn(tab:Category,item?:Item){
    this.tab=tab
    for(const b of this.root.querySelectorAll<HTMLElement>('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
    this.list.replaceChildren(...this.shelf.map(i=>{
      const b=document.createElement('button')
      b.type='button';b.className='shop-item';b.dataset.id=i.id
      b.setAttribute('role','option')
      b.innerHTML=`<span><b></b><small></small></span><em></em>`
      b.querySelector('b')!.textContent=i.name
      if(i.colour){
        const chip=document.createElement('i')
        chip.style.setProperty('--paint',i.colour);b.prepend(chip)
      }
      b.querySelector('small')!.textContent=[i.class,...perkLabels(i)].filter(Boolean).join(' · ')
      b.onclick=()=>this.pick(i)
      b.ondblclick=()=>this.act()
      return b
    }))
    this.list.scrollTop=0
    // The first look at the yard is at the driver's own car.
    this.pick(item?.category===tab&&item!==catalogue[0]?item:this.shelf.find(i=>i.car?i.car===this.book.car:this.book.fitted.includes(i.id))??this.shelf[0])
  }
  private pick(item:Item){
    this.picked=item
    this.refresh()
    const row=this.list.querySelector<HTMLElement>(`[data-id="${item.id}"]`)!
    row.focus({preventScroll:true});row.scrollIntoView({block:'nearest'})
    this.show()
  }
  private show(){
    const i=this.picked
    // The big bottle stands in for the stock one once it is on board.
    const asIs=i.car||i.supply||i.refill&&this.book.owns('nitro')
    this.front.preview(asIs?this.book.fitted:refit(this.book.fitted,i.id,true),i.angle,i.id==='beacon',i.car??this.book.car)
  }
  /** What the button does now: buy it, fit it, take it off, or nothing. */
  private get offer(){
    const b=this.book,i=this.picked,on=b.fitted.includes(i.id),free=b.trial
    if(i.car){
      if(i.car===b.car)return {label:'This is your car',can:false}
      const tied=this.front.tied()
      if(tied)return {label:tied,can:false}
      if(free)return {label:'Take this one',can:b.canSwap(i.car)}
      return {label:b.swapPrice(i.car)<0?'Trade down · cash back':'Trade in and drive away',can:b.canSwap(i.car)}
    }
    if(i.supply)return b.stock(i.id)>=pocket?{label:i.supply==='life'?'Even a cat has only nine':'The glovebox is full',can:false}:{label:free?'Take one':'Buy one',can:b.canBuy(i.id)}
    if(i.refill)return !b.bottleFull?{label:'Refill · +'+Math.max(.1,b.nitroSize-b.nitro).toFixed(1)+' s',can:b.canBuy(i.id)}:{label:'The bottle is full',can:false}
    if(i.colour&&b.owns(i.id))return {label:on?'Back to taxi yellow':'Paint it again',can:true}
    if(i.subject){
      if(on)return b.isFixed(i.id)?{label:'You know this one',can:false}:{label:'Forget it',can:true}
      return {label:'Learn it',can:b.owns(i.id)||b.canBuy(i.id)}
    }
    if(on)return b.isFixed(i.id)?{label:'Fitted for good',can:false}:{label:'Take it off',can:true}
    if(b.owns(i.id))return {label:'Fit it again',can:true}
    return {label:free?i.colour?'Paint it':'Fit it':i.colour?'Buy and paint':'Buy and fit',can:b.canBuy(i.id)}
  }
  private act(){
    const b=this.book,i=this.picked
    if(!this.offer.can){this.front.refused();return}
    if(i.car){
      b.swap(i.car)
      this.front.changed(i,'bought')
      this.refresh();this.show()
      return
    }
    const owned=b.owns(i.id),on=b.fitted.includes(i.id)
    if(owned){b.fit(i.id,!on);this.front.changed(i,on?'removed':'fitted')}
    else{b.buy(i.id);this.front.changed(i,'bought')}
    this.refresh()
    // Taking a part off should show the car without it.
    if(on)this.front.preview(b.fitted,i.angle,false,b.car);else this.show()
  }
  refresh(){
    const b=this.book,i=this.picked
    this.root.querySelector('#shopCash')!.textContent=b.trial?'All free · '+this.clock:rsd(b.dinars)
    for(const row of this.list.querySelectorAll<HTMLElement>('.shop-item')){
      const item=itemOf(row.dataset.id!)!,tag=row.querySelector('em')!,n=b.stock(item.id)
      const price=item.car?item.price:b.priceOf(item.id)
      const state=item.car?item.car===b.car?'on':'sale':item.supply||item.refill?'sale':b.fitted.includes(item.id)?'on':b.owns(item.id)?'owned':'sale'
      row.setAttribute('aria-selected',String(item===i))
      row.dataset.state=state
      row.classList.toggle('dear',state==='sale'&&b.dinars<(item.car?b.swapPrice(item.car):price))
      tag.textContent=state==='on'?item.car?'Your car':item.subject?'Learned':'On the car':state==='owned'?item.colour&&!b.trial?'Paid for':'In the garage':item.refill&&b.bottleFull?'Full':(n?n+(item.supply==='life'?' to spend · ':' in the glovebox · '):'')+(item.refill&&b.trial?'Free':rsd(item.refill?price:item.price))
    }
    const {label,can}=this.offer,price=i.car?i.car===b.car?0:b.swapPrice(i.car):b.priceOf(i.id),short=price-b.dinars,sale=i.supply||!b.owns(i.id)
    // A part that shares its place with another says what it replaces.
    const rival=i.slot&&!b.fitted.includes(i.id)?b.fitted.map(itemOf).find(o=>o?.slot===i.slot):undefined
    this.detail.innerHTML=`<h2></h2><p></p><small></small><button type="button" class="shop-buy"><span></span><b></b></button>`
    this.detail.querySelector('h2')!.textContent=i.local
    this.detail.querySelector('p')!.textContent=i.about
    this.detail.querySelector('small')!.textContent=i.colour?rival?'Goes over the '+rival.name.toLowerCase().replace('danube','Danube')+'. You can have either back for free.':b.fitted.includes(i.id)?'':'You can go back to taxi yellow for free.':rival?'Replaces the '+rival.name.toLowerCase()+', which '+(rival.name.endsWith('s')?'stay':'stays')+' in the garage.':i.permanent&&!b.trial&&!b.owns(i.id)?'Fitted for good.':''
    if(i.subject)this.detail.querySelector('small')!.textContent='Riders bring it up on the way. A good answer makes a big tip likelier.'
    if(b.trial)this.detail.querySelector('small')!.textContent=i.car==='yugo'?'Every shift starts in this one.':i.refill?'':rsd(i.price)+' in a real shift.'
    else if(i.car){
      const now=carOf(b.car)!
      this.detail.querySelector('small')!.textContent=i.car===b.car?'Worth '+rsd(b.tradeIn)+' to Žika as it stands'+(b.damage?', dents and all.':'.')
        :'Žika takes your '+now.name+' for '+rsd(b.tradeIn)+(b.fitted.length?'. Your parts move over.':'.')
    }
    const buy=this.detail.querySelector<HTMLButtonElement>('.shop-buy')!
    buy.disabled=!can
    buy.querySelector('span')!.textContent=!can&&sale&&short>0&&!(i.car&&this.front.tied())?'Earn '+rsd(short)+' more':label
    buy.querySelector('b')!.textContent=sale&&b.trial&&can?'Free':sale&&price?price<0?'+'+rsd(-price):rsd(price):''
    buy.onclick=()=>this.act()
    const p=b.perks,footer=this.root.querySelector('footer')!
    if(b.trial){
      footer.innerHTML=`<button type="button" class="shop-go">${icon('car',21,2.2)}<span>Start driving</span><kbd>J</kbd></button>`
      footer.querySelector('button')!.onclick=()=>this.front.close()
    }else footer.textContent=p.tips?'Your cab gets a big tip on about '+Math.round(p.tips*100)+' of 100 good rides.':'A big tip is 60% of the fare on top. A nicer cab gets more of them.'
  }
}

const quick=[['rakija','5','Šljivovica'],['coffee','6','Kafa'],['treat','7','Ratluk'],['beacon','8','Rotacija']] as const
/** The glovebox in the HUD: what is left to drink or hand out, and the switch for the lamp. */
export class Glovebox{
  private root=document.createElement('div')
  private slots:{id:typeof quick[number][0];button:HTMLButtonElement;last:string}[]
  constructor(hud:HTMLElement,command:(action:Action)=>void){
    this.root.id='glovebox'
    this.root.setAttribute('role','group');this.root.setAttribute('aria-label','Glovebox')
    this.slots=quick.map(([id,key,name])=>{
      const button=document.createElement('button')
      button.type='button';button.hidden=true
      button.innerHTML=`<kbd>${key}</kbd><span>${name}</span><b></b>`
      button.onclick=()=>{command(id);button.blur()}
      this.root.append(button)
      return {id,button,last:''}
    })
    hud.append(this.root)
  }
  update(book:ShiftBook,fresh:Refreshments){
    for(const s of this.slots){
      const lamp=s.id==='beacon',n=lamp?0:book.stock(s.id)
      const active=s.id==='beacon'?fresh.beacon:fresh.active(s.id),left=s.id==='beacon'?0:fresh.left(s.id)
      const seconds=s.id==='rakija'||s.id==='coffee'?Math.ceil(fresh[s.id]):0
      const text=lamp?active?'On':'Off':active?seconds?seconds+' s':'Served':'×'+n
      const key=[text,active,n,lamp&&book.fitted.includes('beacon')].join()
      if(key===s.last)continue
      s.last=key
      s.button.hidden=lamp?!book.fitted.includes('beacon'):!n&&!active
      s.button.classList.toggle('active',active)
      s.button.style.setProperty('--left',String(lamp?+active:left))
      s.button.querySelector('b')!.textContent=text
    }
  }
}
