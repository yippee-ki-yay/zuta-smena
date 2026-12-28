import {icon} from '../icons'
import type {Action} from '../input'
import type {ShiftBook} from '../taxi/ledger'
import {drawRound,fullTime,marks,minuteText,type Mark,type Match} from './match'
import {gamesOf,minuteOf,picked,prize,stakes,topPrize,totalOdds,type Game,type Picks,type Result,type Slip} from './slip'
import type {Club} from './clubs'
import './app.css'

const rsd=(n:number)=>n.toLocaleString('sr-Latn-RS')+' RSD'
const price=(n:number)=>n.toLocaleString('sr-Latn-RS',{minimumFractionDigits:2,maximumFractionDigits:2})
const named={'1':'home win',X:'draw','2':'away win'}
const badge=({colours:[a,b]}:Club)=>`<i style="--a:${a};--b:${b}"></i>`
export interface BetWindow{placed():void;refused():void;close():void}

/** Bethoven Bet, the other app on the driver's phone. The street waits while
 * it is open, and the games wait with it: they only run while he drives. */
export class BetApp{
  readonly root=document.createElement('section')
  private picks:Picks=[]
  private round:Match[]=[]
  private drawn=0
  private stake:number=stakes[1]
  /** The last slip, until the driver has seen how it ended. */
  private last?:Result
  private body:HTMLElement
  private foot:HTMLElement
  constructor(public book:ShiftBook,private front:BetWindow){
    this.root.id='bets';this.root.hidden=true
    this.root.setAttribute('role','dialog');this.root.setAttribute('aria-label','Bethoven Bet, football betting')
    this.root.innerHTML=`<div class="bet-phone">
        <header><div><b>Bethoven Bet</b><span>Oda golu · Ode to Goals</span></div><strong></strong>
          <button type="button" class="bet-close" aria-label="Put the phone away" title="Back to the street (Esc)">${icon('close',18,2.4)}</button></header>
        <div class="bet-body" tabindex="-1"></div><footer></footer></div>`
    document.body.append(this.root)
    this.body=this.root.querySelector('.bet-body')!
    this.foot=this.root.querySelector('footer')!
    this.root.querySelector<HTMLElement>('.bet-close')!.onclick=()=>front.close()
    this.root.addEventListener('click',ev=>{if(ev.target===this.root)front.close()})
    this.root.addEventListener('keydown',ev=>{
      const way={ArrowDown:[0,1],ArrowUp:[0,-1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[ev.code]
      if(!way)return
      this.move(way[0],way[1]);ev.preventDefault();ev.stopPropagation()
    })
  }
  open(){this.root.hidden=false;this.show()}
  hide(){this.root.hidden=true}
  /** Another driver's phone. */
  serve(book:ShiftBook){this.book=book;this.last=undefined;this.drawn=0}
  ended(result:Result){this.last=result}
  /** The controller's buttons arrive as driving commands. */
  command(action:Action){
    if(action==='upshift')this.move(0,-1)
    else if(action==='downshift')this.move(0,1)
    else if(action==='tunePrev')this.move(-1,0)
    else if(action==='tuneNext')this.move(1,0)
    else if(action==='refuel'||action==='accept')(document.activeElement as HTMLElement|null)?.closest<HTMLElement>('#bets button')?.click()
    else if(action==='camera')this.front.close()
  }
  /** To the nearest button that way. */
  private move(x:number,y:number){
    const all=[...this.root.querySelectorAll<HTMLButtonElement>('.bet-body button,footer button')].filter(b=>!b.disabled)
    const from=all.find(b=>b===document.activeElement)
    if(!from){all[0]?.focus();return}
    const mid=(b:Element)=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
    const [fx,fy]=mid(from)
    let best:HTMLButtonElement|undefined,least=Infinity
    for(const b of all){
      const [bx,by]=mid(b),along=(bx-fx)*x+(by-fy)*y,aside=Math.abs((bx-fx)*y)+Math.abs((by-fy)*x)
      if(along<4||x&&aside>12)continue
      const far=along+aside*.4
      if(far<least){least=far;best=b}
    }
    best?.focus();best?.scrollIntoView({block:'nearest'})
  }
  private show(){
    this.root.querySelector('header strong')!.textContent=this.book.trial?'Free bets':rsd(this.book.dinars)
    const {slip}=this.book
    if(slip)this.live(slip)
    else if(this.last)this.over(this.last)
    else this.coupon()
  }
  private coupon(){
    if(this.drawn!==this.book.round){
      this.drawn=this.book.round
      this.round=drawRound(this.drawn);this.picks=this.round.map(()=>null)
    }
    let league=''
    this.body.innerHTML=this.round.map((m,i)=>{
      const title=m.league===league?'':`<h3>${m.league}</h3>`
      league=m.league
      return title+`<div class="bet-match${m.derby?' derby':''}">
        <div class="bet-sides">${m.derby?'<em>Večiti derbi</em>':''}<span>${badge(m.home)}${m.home.name}</span><span>${badge(m.away)}${m.away.name}</span></div>
        <div class="bet-odds" role="group" aria-label="${m.home.name} against ${m.away.name}">${marks.map(k=>
          `<button type="button" data-game="${i}" data-mark="${k}" aria-label="${named[k]}, odds ${price(m.odds[k])}"><small>${k}</small>${price(m.odds[k])}</button>`).join('')}</div></div>`
    }).join('')
    for(const b of this.body.querySelectorAll<HTMLElement>('[data-mark]'))b.onclick=()=>{
      const i=+b.dataset.game!,k=b.dataset.mark as Mark
      this.picks[i]=this.picks[i]===k?null:k
      this.price()
    }
    this.foot.innerHTML=`<div class="bet-stakes" role="group" aria-label="Stake in dinars">${stakes.map(n=>`<button type="button" data-stake="${n}">${n}</button>`).join('')}</div>
      <p class="bet-sum" aria-live="polite"></p><button type="button" class="bet-go"></button><small>${this.book.trial?'Free in a test drive. You keep none of the winnings.':'In-game dinars only. The house has the edge, always.'}</small>`
    for(const b of this.foot.querySelectorAll<HTMLElement>('[data-stake]'))b.onclick=()=>{this.stake=+b.dataset.stake!;this.price()}
    this.foot.querySelector<HTMLElement>('.bet-go')!.onclick=()=>this.place()
    this.body.scrollTop=0
    this.price()
    this.body.querySelector<HTMLElement>('button')!.focus({preventScroll:true})
  }
  /** What the picks add up to. */
  private price(){
    const n=picked(this.picks),odds=totalOdds(this.round,this.picks),win=prize(odds,this.stake),free=this.book.trial,cash=free?Infinity:this.book.dinars
    for(const b of this.body.querySelectorAll<HTMLElement>('[data-mark]'))b.setAttribute('aria-pressed',String(this.picks[+b.dataset.game!]===b.dataset.mark))
    for(const b of this.foot.querySelectorAll<HTMLElement>('[data-stake]')){
      const n=Number(b.dataset.stake)
      b.setAttribute('aria-pressed',String(n===this.stake))
      b.classList.toggle('dear',n>cash)
    }
    this.foot.querySelector('.bet-sum')!.innerHTML=n?`<span>${n} ${n>1?'picks':'pick'} · odds ${price(odds)}</span><b>${rsd(win)}${win===topPrize?' max':''}</b>`:'<span>Pick 1, X or 2. Every pick has to come in.</span>'
    const go=this.foot.querySelector<HTMLButtonElement>('.bet-go')!
    // It stays a button either way: a disabled one would drop the focus.
    go.setAttribute('aria-disabled',String(!this.book.canBet(this.picks,this.stake)))
    go.textContent=cash<stakes[0]?'Drive a fare first · '+stakes[0]+' RSD minimum':cash<this.stake?'Not enough cash':n?free?'Place free bet':'Pay '+rsd(this.stake):'Pick a match'
  }
  private place(){
    if(!this.book.bet(this.picks,this.stake)){this.front.refused();return}
    this.front.placed();this.show()
  }
  private list(games:Game[],done:boolean){
    return games.map(({match:m,pick,score,good,goals},n)=>{
      const minute=done?fullTime:minuteOf(this.book.slip!)
      const seen=goals.filter(g=>g.minute<=minute).map(g=>minuteText(g.minute)+(g.home?' '+m.home.short:' '+m.away.short)).join(', ')
      return `<div class="bet-game ${good?'good':'bad'}" style="--n:${n}"><div class="bet-sides"><span>${badge(m.home)}${m.home.name}<b>${score[0]}</b></span><span>${badge(m.away)}${m.away.name}<b>${score[1]}</b></span>
        <small>${seen||'No goals'}</small></div><div class="bet-pick"><b>${pick}</b><small>${done?good?'Came in':'Missed':good?'Coming in':'Not yet'}</small></div></div>`
    }).join('')
  }
  private money(slip:Slip,label:string,win:number){
    return `<p class="bet-sum"><span>${this.book.trial?'Free bet':'Stake'} ${rsd(slip.stake)} · odds ${price(slip.odds)}</span><b>${label} ${rsd(win)}</b></p>`
  }
  private button(label:string,run:()=>void){
    const go=document.createElement('button')
    go.type='button';go.className='bet-go';go.textContent=label;go.onclick=run
    this.foot.append(go);go.focus({preventScroll:true})
  }
  private live(slip:Slip){
    const minute=minuteOf(slip)
    this.body.innerHTML=`<div class="bet-clock"><b>${minute?minuteText(minute):'Kick-off'}</b><span>The games run while you drive.</span><i style="--t:${minute/fullTime}"></i></div>`+this.list(gamesOf(slip),false)
    this.foot.innerHTML=this.money(slip,'Wins',prize(slip.odds,slip.stake))
    this.button('Back to the road',()=>this.front.close())
  }
  private over(r:Result){
    const title=r.pays?'Ode to Joy!':r.missed===1&&r.games.length>1?'Da-da-da-dum.':'Fate knocked.'
    const line=r.pays?'Every pick came in.':r.games.length===1?'It did not come in.':r.missed===1?'One match let you down.':r.missed+' of '+r.games.length+' picks missed.'
    this.body.innerHTML=`<div class="bet-clock ${r.pays?'won':'lost'}"><b>${title}</b><span>${line}</span></div>`+this.list(r.games,true)
    this.foot.innerHTML=this.money(r.slip,r.pays?'Won':'Lost',r.pays||(this.book.trial?0:r.slip.stake))
    this.button('New coupon',()=>{this.last=undefined;this.show()})
  }
}
