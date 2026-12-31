import {leagues,partizanac,zvezdica,type Club} from './clubs'

/** What a match can be backed for: home win, draw or away win. */
export type Mark='1'|'X'|'2'
export const marks:readonly Mark[]=['1','X','2']
export interface Match{
  home:Club
  away:Club
  league:string
  derby:boolean
  odds:Record<Mark,number>
  /** Goals each side can expect. The odds and the score both come from these. */
  rates:[number,number]
}
export interface Goal{minute:number;home:boolean}

/** What the bookmaker keeps for himself: 7% on every pick, so on a long slip it adds up. */
export const margin=.07
/** The last whistle, stoppage time and all. */
export const fullTime=94
const most=9

/** A small seeded generator, so that a saved number brings back the same games. */
export function dice(seed:number){
  let a=seed>>>0
  return ()=>{
    a=a+0x6d2b79f5>>>0
    let t=Math.imul(a^a>>>15,1|a)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
export const newSeed=()=>1+Math.floor(Math.random()*4294967294)

/** How likely 0, 1, 2… goals are. */
function spread(rate:number){
  const p=[Math.exp(-rate)]
  for(let n=1;n<=most;n++)p.push(p[n-1]*rate/n)
  const sum=p.reduce((a,b)=>a+b)
  return p.map(v=>v/sum)
}
export function chances([home,away]:readonly [number,number]):Record<Mark,number>{
  const a=spread(home),b=spread(away),out={'1':0,X:0,'2':0}
  a.forEach((p,i)=>b.forEach((q,j)=>{out[i>j?'1':i<j?'2':'X']+=p*q}))
  return out
}
function fixture(home:Club,away:Club,league:string):Match{
  const edge=(home.strength-away.strength)*.027
  const rates:[number,number]=[1.5*Math.exp(edge),1.15*Math.exp(-edge)]
  const p=chances(rates)
  const price=(m:Mark)=>Math.max(1.01,Math.floor(100*(1-margin)/p[m]+1e-9)/100)
  return {home,away,league,rates,odds:{'1':price('1'),X:price('X'),'2':price('2')},
    derby:[home,away].includes(zvezdica)&&[home,away].includes(partizanac)}
}
/** The six games on the coupon. */
export function drawRound(seed:number):Match[]{
  const roll=dice(seed)
  return leagues.flatMap(({name,clubs,games})=>{
    const left=[...clubs],pull=()=>left.splice(Math.floor(roll()*left.length),1)[0]
    return Array.from({length:games},()=>{
      const home=pull(),away=pull()
      return fixture(home,away,name)
    })
  })
}
/** Every goal of the round in order. The later minutes see more of them, which changes no result. */
export function playRound(round:readonly Match[],luck:number):Goal[][]{
  const roll=dice(luck)
  return round.map(({rates})=>{
    const goals:Goal[]=[]
    for(const home of [true,false]){
      let u=roll(),n=0
      const p=spread(rates[home?0:1])
      while(n<most&&u>=p[n])u-=p[n++]
      while(n--)goals.push({home,minute:1+Math.floor(fullTime*roll()**.8)})
    }
    return goals.sort((a,b)=>a.minute-b.minute)
  })
}
export function scoreAt(goals:readonly Goal[],minute:number):[number,number]{
  const seen=goals.filter(g=>g.minute<=minute),home=seen.filter(g=>g.home).length
  return [home,seen.length-home]
}
export const outcome=([a,b]:readonly [number,number]):Mark=>a>b?'1':a<b?'2':'X'
export const minuteText=(minute:number)=>minute>90?'90+'+(minute-90)+'′':minute+'′'
