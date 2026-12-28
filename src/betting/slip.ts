import {drawRound,fullTime,marks,outcome,playRound,scoreAt,type Goal,type Mark,type Match} from './match'

export type Picks=(Mark|null)[]
/** A paid slip, as it is saved. The two seeds bring back its games and its
 * goals, so opening the page again changes nothing. */
export interface Slip{round:number;luck:number;picks:Picks;stake:number;odds:number;time:number}
/** The most a slip pays, whatever the odds say. */
export const topPrize=50000
export const stakes=[50,100,200,500,1000] as const
/** Seconds of driving from the first whistle to the last. */
export const matchSeconds=150

export const picked=(picks:Picks)=>picks.filter(Boolean).length
export function totalOdds(round:readonly Match[],picks:Picks){
  const all=picks.reduce((sum,m,i)=>m?sum*round[i].odds[m]:sum,1)
  return Math.floor(100*all+1e-6)/100
}
export const prize=(odds:number,stake:number)=>Math.min(topPrize,Math.floor(odds*stake+1e-6))
export const minuteOf=(slip:Slip)=>Math.min(fullTime,Math.floor(fullTime*slip.time/matchSeconds))
export const finished=(slip:Slip)=>slip.time>=matchSeconds
/** A slip out of a save, or nothing if it makes no sense. */
export function readSlip(p:any):Slip|undefined{
  if(!p||![p.round,p.luck,p.stake].every(Number.isSafeInteger)||!stakes.includes(p.stake))return
  if(!Number.isFinite(p.time)||p.time<0||!Number.isFinite(p.odds)||p.odds<1||!Array.isArray(p.picks))return
  if(p.picks.length!==drawRound(p.round).length||!p.picks.every((m:unknown)=>m===null||marks.includes(m as Mark))||!picked(p.picks))return
  return {round:p.round,luck:p.luck,picks:[...p.picks],stake:p.stake,odds:p.odds,time:p.time}
}

export interface Game{match:Match;pick:Mark;goals:Goal[];score:[number,number];good:boolean}
/** The games on a slip as they stand now. */
export function gamesOf(slip:Slip,minute=minuteOf(slip)):Game[]{
  const round=drawRound(slip.round),goals=playRound(round,slip.luck)
  return round.flatMap((match,i)=>{
    const pick=slip.picks[i]
    if(!pick)return []
    const score=scoreAt(goals[i],minute)
    return [{match,pick,goals:goals[i],score,good:outcome(score)===pick}]
  })
}
/** What the final whistle leaves of a slip. */
export interface Result{slip:Slip;games:Game[];missed:number;pays:number}
export function resultOf(slip:Slip):Result{
  const games=gamesOf(slip,fullTime),missed=games.filter(g=>!g.good).length
  return {slip,games,missed,pays:missed?0:prize(slip.odds,slip.stake)}
}
export interface News{game:Game;goal:Goal}
/** Goals on this slip after one minute and up to another. */
export function goalsBetween(slip:Slip,from:number,to:number):News[]{
  if(to<=from)return []
  return gamesOf(slip,to).flatMap(game=>game.goals.filter(g=>g.minute>from&&g.minute<=to).map(goal=>({game,goal})))
}
