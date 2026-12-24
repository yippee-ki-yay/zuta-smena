import type {ShiftBook} from './ledger'

// Patch keeps a signed-in player's saves and offers them on any device. The
// game never asks anyone to sign in to play: a guest's shift stays in this
// browser, as it always has, and the account is an offer on the pause and
// end-of-shift screens. `window.patch` exists only where Patch serves the
// game, so everywhere else this does nothing.
export interface PatchPlayer{id:string;handle?:string;name?:string}
export interface PatchApi{
  getPlayer():Promise<PatchPlayer|null>
  signIn(options?:{reason?:string}):Promise<PatchPlayer|null>
  saves:{
    get(key:string):Promise<unknown>
    update(key:string,change:(now:unknown)=>unknown):Promise<unknown>
  }
}
type Copy={career:number;best:number;reputation:number;at:number;parts?:unknown}
const key='shift'
const whole=(n:unknown):n is number=>Number.isSafeInteger(n)&&(n as number)>=0
const usable=(p:unknown):p is Copy&Record<string,unknown>=>!!p&&typeof p==='object'&&
  whole((p as Copy).career)&&whole((p as Copy).best)
/** The copy that is further along: more earned over a career, or else the later one. */
export function ahead(a:Copy,b:Copy){
  return a.career!==b.career?a.career>b.career:(a.at||0)>(b.at||0)
}
/** The copy that is further along, with the best of both where it can only ever grow. */
export function merge<T extends Copy>(mine:T,theirs:unknown):T{
  if(!usable(theirs))return mine
  const base=(ahead(theirs,mine)?theirs:mine) as T
  const reputation=Math.max(whole(mine.reputation)?mine.reputation:0,whole(theirs.reputation)?theirs.reputation:0)
  // A part paid for on either device is in the garage on both.
  const parts=[mine,theirs].flatMap(p=>Array.isArray(p.parts)?p.parts as unknown[]:[])
  return {...base,...parts.length?{parts:[...new Set(parts)]}:{},reputation,best:Math.max(mine.best,theirs.best),career:Math.max(mine.career,theirs.career)}
}

export type CloudState='none'|'guest'|'saved'|'offline'
export class CloudSave{
  state:CloudState='none'
  player?:PatchPlayer
  private timer:ReturnType<typeof setTimeout>|undefined
  private writing=false
  private again=false
  /** `wait` holds writes together, so a burst of small expenses is one request. */
  constructor(private api:PatchApi|undefined,private book:ShiftBook,private changed:()=>void=()=>{},private wait=4000){
    if(api)book.onSave=()=>this.push()
  }
  get available(){return !!this.api}
  get label(){return this.player?.name||this.player?.handle||'your Patch account'}
  private set(state:CloudState){
    if(this.state===state)return
    this.state=state;this.changed()
  }
  /**
   * Find out who is playing and bring the two copies of the shift together.
   * Answers true when this device took over the account's copy, so the game
   * must lay the shift out again. Gives up after `patience` ms: a slow
   * network must not hold the game at the loading screen.
   */
  async connect(patience=2500){
    const api=this.api
    if(!api)return false
    let late=false
    const work=(async()=>{
      this.player=await api.getPlayer()??undefined
      if(!this.player){this.set('guest');return false}
      const theirs=await api.saves.get(key)
      const mine=this.book.snapshot()
      const taken=!late&&usable(theirs)&&ahead(theirs,mine)&&this.book.adopt(merge(mine,theirs))
      this.set('saved')
      // Whichever copy won, the account should now hold it.
      if(!taken&&(mine.career>0||mine.rides>0||mine.reputation>0))this.push(0)
      return taken
    })().catch(()=>{this.set('offline');return false})
    let timer:ReturnType<typeof setTimeout>|undefined
    const timeout=new Promise<false>(resolve=>{timer=setTimeout(()=>{late=true;resolve(false)},patience)})
    return Promise.race([work,timeout]).finally(()=>clearTimeout(timer))
  }
  /** The player chose to keep the shift on their account. Patch asks them, and loads the game again signed in. */
  async signIn(){
    if(!this.api||this.player)return !!this.player
    try{
      this.player=await this.api.signIn({reason:'keep_progress'})??undefined
      if(this.player){this.set('saved');this.push(0)}
    }catch{/* They stay a guest. */}
    return !!this.player
  }
  /** Copy the shift to the account soon. */
  push(delay=this.wait){
    if(!this.api||!this.player)return
    clearTimeout(this.timer)
    if(delay<=0)void this.write()
    else this.timer=setTimeout(()=>void this.write(),delay)
  }
  /** Before the page goes away. */
  flush(){if(this.timer!==undefined)this.push(0)}
  private async write(){
    clearTimeout(this.timer);this.timer=undefined
    if(this.writing){this.again=true;return}
    this.writing=true
    try{
      // Another device may have played on since. Never write over a copy
      // that is further along than this one.
      await this.api!.saves.update(key,now=>merge(this.book.snapshot(),now))
      this.set('saved')
    }catch{this.set('offline')}
    this.writing=false
    if(this.again){this.again=false;void this.write()}
  }
}
