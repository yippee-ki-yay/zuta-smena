import {clamp,type Entry,type Shop} from './geo'

type Unit={left:number;right:number;shop:Shop}
type Doorway={at:number;label:string;evidence:number;plateOnly:boolean}

// Resolve the measured points on a frontage before drawing the shop bays.
// Shops can contract on one side of a real entrance. Keep a readable shop
// and put its number on a jamb when a separate door cannot fit.
export function frontagePlan(length:number,front:Shop[],entries:Entry[]){
  const shops:Unit[]=[],doors:Doorway[]=[]
  for(let j=0;j<front.length;j++){
    const shop=front[j],v=shop[1],pos=length*v/1000
    const lo=j?length*(v+front[j-1][1])/2000:.06
    const hi=j+1<front.length?length*(v+front[j+1][1])/2000:length-.06
    const width=Math.min(hi-lo,shop[2]===8?10.5:7.8)
    if(width<1.3)continue
    const left=clamp(pos-width*.5,lo,hi-width)
    shops.push({left,right:left+width,shop})
  }
  for(const [,offset,evidence,label] of entries){
    const pad=Math.min(length/2,.93)
    const target=clamp(length*offset*.001,pad,length-pad)
    let at=target,plateOnly=false
    if(!evidence && shops.length){
      const gaps=Array.from({length:shops.length+1},(_,i)=>{
        const a=(shops[i-1]?.right??0)+1.04,b=(shops[i]?.left??length)-1.04
        return {a,b}
      }).filter(g=>g.a<=g.b).map(g=>clamp(at,g.a,g.b))
      if(gaps.length)at=gaps.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0]
    }
    const overlaps=shops.filter(u=>at+1.035>u.left&&at-1.035<u.right)
    if(overlaps.length){
      const room=overlaps.every(u=>Math.max(at-1.035-u.left,u.right-at-1.035)>=1.7)
      if(evidence&&room){
        for(const u of overlaps){
          if(at-u.left>u.right-at)u.right=at-1.035
          else u.left=at+1.035
        }
      }else{
        if(!label)continue
        const jambs=overlaps.flatMap(u=>[u.left+.22,u.right-.22])
        at=jambs.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0]
        plateOnly=true
      }
    }
    if(doors.some(d=>Math.abs(d.at-at)<(d.plateOnly||plateOnly?.34:1.54)))continue
    doors.push({at,evidence,label,plateOnly})
  }
  return {doors,shops}
}

