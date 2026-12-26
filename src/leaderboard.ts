import {icon} from './icons'
import {bestShift,thisWeek,type Boards,type Page} from './taxi/boards'
import type {CloudSave} from './taxi/cloud'
import type {Action} from './input'
import './leaderboard.css'

const number=new Intl.NumberFormat('sr-Latn-RS',{maximumFractionDigits:0})
const lists=[
  {stat:bestShift,title:'Best shift',about:'The most earned in a single shift.'},
  {stat:thisWeek,title:'This week',about:'Every fare since Monday. It starts over each week.'}
] as const
const add=(to:Element,tag:string,text='',name='')=>{
  const el=document.createElement(tag)
  // Players pick their own names, so they only ever go in as text.
  el.textContent=text;el.className=name
  to.append(el)
  return el
}

/** Patch's two boards in full. It opens over the start screen or the end-of-shift slip and changes nothing behind it. */
export class Leaderboard{
  readonly root=document.createElement('dialog')
  private chosen=0
  private pages:(Page|undefined)[]=[]
  /** Counts the readings, so that a slow answer never lands on a newer one. */
  private reading=0
  private body:HTMLElement
  private foot:HTMLElement
  constructor(private boards:Boards,private account:CloudSave){
    const el=this.root
    el.id='leaderboard'
    el.setAttribute('aria-labelledby','boardTitle')
    el.innerHTML=`<header><h2 id="boardTitle">${icon('trophy',25,2.2)}Leaderboard</h2>
        <button type="button" class="square" aria-label="Close" title="Close (Esc)">${icon('close')}</button></header>
      <div class="board-tabs">${lists.map(l=>`<button type="button">${l.title}</button>`).join('')}</div>
      <div class="board-list" tabindex="-1"></div><footer></footer>`
    this.body=el.querySelector('.board-list')!
    this.foot=el.querySelector('footer')!
    el.querySelector<HTMLElement>('header button')!.onclick=()=>el.close()
    this.tabs.forEach((tab,i)=>{tab.onclick=()=>this.pick(i)})
    // A click beside the panel lands on the dialog itself.
    el.addEventListener('click',ev=>{
      if(ev.target!==el)return
      const box=el.getBoundingClientRect()
      if(ev.clientX<box.left||ev.clientX>box.right||ev.clientY<box.top||ev.clientY>box.bottom)el.close()
    })
    // The screen behind has keys of its own. Enter must not start a shift from here.
    window.addEventListener('keydown',ev=>{
      if(!this.open)return
      ev.stopImmediatePropagation()
      if(ev.code==='ArrowLeft'||ev.code==='ArrowRight'){this.pick(1-this.chosen);ev.preventDefault()}
    },true)
    document.body.append(el)
  }
  /** Patch serves the game and has its boards. */
  get available(){return this.boards.available}
  get open(){return this.root.open}
  private get tabs(){return [...this.root.querySelectorAll<HTMLButtonElement>('.board-tabs button')]}
  show(){
    if(this.open||!this.available)return
    this.pages=[]
    this.root.showModal()
    this.pick(this.chosen)
    this.tabs[this.chosen].focus({preventScroll:true})
  }
  /** The controller's buttons while the board is up. */
  command(action:Action){
    if(action==='camera'||action==='pause'||action==='cancel')this.root.close()
    else if(action==='tunePrev'||action==='tuneNext')this.pick(1-this.chosen)
    else if(action==='upshift'||action==='downshift')this.body.scrollBy({top:action==='upshift'?-220:220,behavior:'smooth'})
  }
  /** The player signed in or out while it was up. */
  refresh(){if(this.open){this.pages=[];void this.read()}}
  private pick(i:number){
    this.chosen=i
    this.tabs.forEach((tab,n)=>tab.setAttribute('aria-pressed',String(n===i)))
    void this.read()
  }
  private async read(){
    const i=this.chosen,turn=++this.reading
    if(!this.pages[i]){
      this.say('Loading…')
      let page:Page|undefined
      try{page=await this.boards.page(lists[i].stat)}catch{/* Said below. */}
      if(turn!==this.reading||!this.open)return
      if(!page){
        const again=add(this.say('The leaderboard could not be loaded.'),'button','Try again')
        again.onclick=()=>void this.read()
        return
      }
      this.pages[i]=page
    }
    this.fill(this.pages[i]!)
  }
  private say(text:string){
    this.body.replaceChildren();this.foot.replaceChildren()
    const note=add(this.body,'div','','board-note')
    note.setAttribute('role','status')
    add(note,'p',text)
    return note
  }
  private row(to:Element,rank:number,name:string,value:number,mine:boolean){
    const el=add(to,'li','',(mine?'mine ':'')+(rank<4?'top':''))
    add(el,'i',String(rank));add(el,'span',name)
    if(mine)add(el,'em','You')
    add(el,'b',number.format(value)+' RSD')
    return el
  }
  private fill(page:Page){
    const {body,foot}=this,{about}=lists[this.chosen]
    let mine:HTMLElement|undefined
    if(!page.entries.length)this.say('Nobody is on this board yet. Finish a ride to be the first.')
    else{
      body.replaceChildren();foot.replaceChildren()
      const list=add(body,'ol')
      for(const e of page.entries){
        const own=e.player.id===this.account.player?.id
        const el=this.row(list,e.rank,e.player.name||e.player.handle||'Driver',e.value,own)
        if(own)mine=el
      }
      // Too far down for the list: the driver's own line stays in sight below it.
      if(!mine&&page.me)this.row(add(foot,'ol'),page.me.rank,this.account.label,page.me.value,true)
    }
    add(foot,'p',about+(page.total?' '+number.format(page.total)+(page.total===1?' driver.':' drivers.'):''))
    if(this.account.state==='guest'){
      const join=add(foot,'button','Sign in to get on the board')
      join.onclick=()=>void this.account.signIn()
    }else if(page.entries.length&&this.account.player&&!page.me)add(foot,'p','You are not on it yet. Finish a ride to get on.')
    // The list has its final height only now that the lines below it are in.
    body.scrollTop=0
    mine?.scrollIntoView({block:'center'})
  }
}
