import {itemOf} from '../garage/catalogue'
import {Lana,Marija,Nigel} from './cast'
import type {TaxiShift} from './dispatch'
import type {ShiftBook} from './ledger'
import type {CloudSave} from './cloud'

export const keys=[
  'prva-smena','pet-zvezdica','sviraj-majstore','kod-zike','kasnim-brate',
  'cista-sedista','posten-taksista','pobegla-mlada','ide-gas','bice-sve-u-redu',
  'izvoli-komsija','gospodin-covek','balkan-tuning','dobra-kinta','legenda-beograda'
] as const
export type Achievement=typeof keys[number]

/** Keep a bounded, deduplicated history of earned goals through rollbacks and offline play. */
export function history(...lists:unknown[]):Achievement[]{
  return keys.filter(k=>lists.some(list=>Array.isArray(list)&&list.includes(k)))
}

/** Only a paid receipt can certify a passenger challenge. */
export function rideGoals({act,story,fare,stars,offeredRatluk}:TaxiShift){
  const goals:Achievement[]=['prva-smena']
  if(stars===5)goals.push('pet-zvezdica')
  if((story.name==='hello'||story.name==='wave')&&story.bonus>0)goals.push('sviraj-majstore')
  if(fare.urgent)goals.push('kasnim-brate')
  if(act?.who==='gane'&&!act.spoiled)goals.push('cista-sedista')
  if(act instanceof Nigel&&!act.total&&!act.spoiled)goals.push('posten-taksista')
  if(act?.who==='jovana'&&!act.spoiled)goals.push('pobegla-mlada')
  if(act instanceof Lana&&act.reachedThousand)goals.push('ide-gas')
  if(act instanceof Marija&&act.smoothCount>=2)goals.push('bice-sve-u-redu')
  if(offeredRatluk)goals.push('izvoli-komsija')
  return goals
}

/** Old saves have aggregate stars. Above four per ride proves at least one five. */
export function savedGoals(book:ShiftBook){
  const goals:Achievement[]=[]
  if(book.career>0||book.rides>0)goals.push('prva-smena')
  if(book.rides>0&&book.stars>4*book.rides)goals.push('pet-zvezdica')
  if(book.parts.length)goals.push('kod-zike')
  if(book.car!=='yugo')goals.push('gospodin-covek')
  const slots=book.fitted.map(id=>itemOf(id)?.slot)
  if(book.fitted.includes('neon')&&slots.includes('rims')&&slots.includes('spoiler'))goals.push('balkan-tuning')
  if(book.career>=25000)goals.push('dobra-kinta')
  if(book.tier.name==='Legend')goals.push('legenda-beograda')
  return goals
}

export interface AchievementApi{
  ready():Promise<unknown>
  has(feature:'achievements'):boolean
  achievements():Promise<{key:string;unlocked_at:string|null}[]>
  unlock(key:string,options:{volume:number}):Promise<boolean>
}

/** Patch owns the banners and profile. Guest and offline progress travels with
 * the shift. Neither a slow request nor an old SDK should hold up the game. */
export class Achievements{
  private done=new Set<string>()
  private sending?:Promise<void>
  private loaded=false
  constructor(private api:Partial<AchievementApi>|undefined,private book:ShiftBook,
              private account:Pick<CloudSave,'player'>,private volume:()=>number){
    if(!book.trial)book.onProgress=()=>void this.send()
  }
  send():Promise<void>{
    if(!this.api?.unlock||!this.account.player||this.book.trial||!this.book.awards.some(k=>!this.done.has(k)))return Promise.resolve()
    return this.sending??=this.post(this.api).catch(()=>{}).finally(()=>{this.sending=undefined})
  }
  private async post(api:Partial<AchievementApi>){
    await api.ready?.()
    if(!api.has?.('achievements')||!api.unlock)return
    if(!this.loaded&&api.achievements){
      try{
        for(const goal of await api.achievements())if(goal.unlocked_at)this.done.add(goal.key)
        this.loaded=true
      }catch{/* The grant itself is idempotent. */}
    }
    const tried=new Set<string>()
    for(;;){
      const key=this.book.awards.find(k=>!this.done.has(k)&&!tried.has(k))
      if(!key||!this.account.player)return
      tried.add(key)
      try{
        await api.unlock(key,{volume:this.volume()})
        this.done.add(key)
      }catch{/* Retry at the next progress change or reconnect. */}
    }
  }
}
