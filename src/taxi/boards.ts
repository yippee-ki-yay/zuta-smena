import type {CloudSave,PatchApi,PatchPlayer} from './cloud'
import type {ShiftBook} from './ledger'

// Patch ranks its signed-in players on two boards, set up in the game's
// settings there: the most ever grossed in one shift, and what the fares of
// this week add up to. Test drives have books of their own and never get here.
export const bestShift='best-shift',thisWeek='earned-this-week'
const record='zuta-smena.week.v1'

type Row={rank:number;value:number}
export type Entry=Row&{player:PatchPlayer}
/** The top of a board, and the driver's own place on it, which may be further down. */
export interface Page{entries:Entry[];total:number;me?:Row}
/** The most Patch hands out at once. */
const pageSize=100
export interface BoardApi{
  score(stat:string,value:number):Promise<unknown>
  leaderboard(stat:string,options?:{around?:'me';limit?:number}):Promise<{total:number;entries:Entry[];me?:Row|null}>
}
export type Place=Row&{total:number}

/** The ISO week a moment falls in, in UTC, as Patch counts its weekly boards. */
export function isoWeek(at:number){
  const day=new Date(at)
  day.setUTCHours(0,0,0,0)
  // The week belongs to the year its Thursday is in.
  day.setUTCDate(day.getUTCDate()+4-(day.getUTCDay()||7))
  const year=day.getUTCFullYear()
  return year+'-W'+String(Math.ceil(((day.getTime()-Date.UTC(year,0,1))/864e5+1)/7)).padStart(2,'0')
}

export class Boards{
  best?:Place
  week?:Place
  /** Fares paid this week that Patch has not been told of: a guest's, or those it could not be reached for. */
  private owed=0
  private owedWeek=''
  private posted=0
  private sending?:Promise<void>
  private readonly api?:PatchApi&BoardApi
  constructor(api:(PatchApi&Partial<BoardApi>)|undefined,private book:ShiftBook,private account:CloudSave,private changed:()=>void=()=>{},private now=Date.now){
    // An older Patch page may have saves and no boards.
    if(!api?.score||!api.leaderboard)return
    this.api=api as PatchApi&BoardApi
    try{
      const p=JSON.parse(localStorage.getItem(record)||'null')
      if(Number.isSafeInteger(p?.owed)&&p.owed>0&&typeof p.week==='string'){this.owed=p.owed;this.owedWeek=p.week}
    }catch{/* Nothing is owed. */}
    book.onEarn=amount=>{this.owe(amount);void this.send()}
  }
  get available(){return !!this.api}
  private owe(amount:number,week=isoWeek(this.now())){
    if(!(amount>0))return
    // Last week's board is closed. What was not posted by then is let go.
    if(this.owedWeek!==week){this.owed=0;this.owedWeek=week}
    this.owed+=Math.round(amount);this.write()
  }
  private write(){
    try{
      if(this.owed)localStorage.setItem(record,JSON.stringify({week:this.owedWeek,owed:this.owed}))
      else localStorage.removeItem(record)
    }catch{/* This session only. */}
  }
  /** Post what is new. One at a time, and again if a fare was paid meanwhile. */
  send():Promise<void>{
    if(!this.api||!this.account.player)return Promise.resolve()
    return this.sending??=this.post().finally(()=>{this.sending=undefined})
  }
  private async post(){
    const api=this.api!
    for(;;){
      const {best}=this.book,week=isoWeek(this.now())
      const owed=this.owedWeek===week?this.owed:0
      if(best<=this.posted&&!owed)return
      if(best>this.posted){
        try{await api.score(bestShift,best);this.posted=best}
        catch{return}
      }
      if(owed){
        // Weekly pay is added up by Patch. Strike it off first, so that a
        // page closed halfway can lose a fare but never count one twice.
        this.owed-=owed;this.write()
        try{await api.score(thisWeek,owed)}
        catch{if(isoWeek(this.now())===week)this.owe(owed,week);return}
      }
    }
  }
  /** The top of a board, for guests too. Throws when Patch cannot be reached. */
  async page(stat:string):Promise<Page>{
    if(!this.api)throw Error('no boards')
    await this.send()
    const {entries,total}=await this.api.leaderboard(stat,{limit:pageSize}),id=this.account.player?.id
    let me:Row|null|undefined=id?entries.find(e=>e.player.id===id):undefined
    // The list is worth showing without the driver's own place.
    if(id&&!me&&total>entries.length)me=await this.api.leaderboard(stat,{around:'me',limit:1}).then(p=>p.me,()=>undefined)
    return {entries,total,me:me?{rank:me.rank,value:me.value}:undefined}
  }
  /** Look up where the driver stands, once everything is posted. Without an answer the last one stays. */
  async look(){
    if(!this.api||!this.account.player)return
    await this.send()
    const place=async(stat:string)=>{
      const {me,total}=await this.api!.leaderboard(stat,{around:'me',limit:1})
      return me?{rank:me.rank,value:me.value,total}:undefined
    }
    try{[this.best,this.week]=await Promise.all([place(bestShift),place(thisWeek)])}
    catch{return}
    this.changed()
  }
}
