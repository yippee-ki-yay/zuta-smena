import {site} from './runtime'

// Use the survey frame of the model builders. U increases toward Slavija,
// V toward Birčaninova along Kneza Miloša.
const yaw=40.45*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw)
const pos=(u:number,v:number)=>[20.98+c*u-s*v,473.85+s*u+c*v]
export function nemanjinaClear(x:number,z:number){
  if(x< -235||x>379||z<249||z>820)return false
  const u=c*(x-20.98)+s*(z-473.85),v=c*(z-473.85)-s*(x-20.98)
  // The north side by the exposed bracing is open in the street views.
  // Omit only the synthesized curb trees. Leave the sidewalk to walkers.
  if (u>9&&u<51&&v> -13.4&&v< -11.8) {
    for(const t of [10.08,24.43,36.54,48.65])if(Math.abs(u-t)<.24)return true
  }
  return (u>21&&u<52&&v> -79&&v< -18)
      || (u>15&&u<60&&v>21&&v<99)
      || (u> -134&&u< -114&&v> -20&&v< -12.7)
      || (u> -124&&u< -113&&v>14.7&&v<21)
      || (u> -27&&u< -13&&v> -29&&v< -13)
      || (u> -21&&u< -12&&((v>44&&v<59)||(v>93&&v<107)))
      || (u>203&&u<289&&v>16&&v<29)
      || (u>373&&u<399&&v>16.8&&v<23)
}
export const nemanjinaTrees:number[][]=[
  [212.8,18.31,4.8],[218.3,18.18,5.18],[227.8,18.04,5.1],[236.8,17.98,4.96],
  [262.7,17.86,5.2],[267.7,17.78,4.73],[273.97,17.71,5.24],[281.9,17.66,5.53],
].map(([u,v,h])=>[...pos(u,v),h])
export const nemanjinaBoxes:number[][]=[]
function wall(u1:number,v1:number,u2:number,v2:number,d:number,h:number){
  nemanjinaBoxes.push([...pos((u1+u2)*.5,(v1+v2)*.5),yaw+Math.atan2(v2-v1,u2-u1),Math.hypot(u2-u1,v2-v1),d,h])
}
// Iron fences enclosing the two Generalštab lawns and the raised entrances.
wall(24.29,-77.48,24.31,-21.88,.24,1.93)
wall(24.31,-21.88,50.83,-21.36,.24,1.93)
wall(17.92,26.13,16.93,103.82,.23,1.12)
wall(17.92,26.13,57.21,26.89,.23,1.12)
wall(-130.93,-16.16,-117.36,-16.09,4.04,1.49)
wall(242.33,27.02,254.97,27.02,3.37,1.56)
wall(242.62,17.88,243.11,17.88,.47,5.55)
wall(254.12,17.88,254.59,17.88,.47,5.55)
wall(373.43,20.35,398.5,19.93,3.55,.72)
export const nemanjinaSites:ReturnType<typeof site>[]=[
  site('nemanjina-general-a','Generalštab · zgrada A',100,474,231,[393198777,1420589580,1420589581]),
  site('nemanjina-general-b','Generalštab · zgrada B i toranj',51,562,246,[295106066,295106069,1420589578,393198779]),
  site('nemanjina-vlada','Vlada Republike Srbije',17,409,232,[-15590236]),
  site('nemanjina-msp','Palata Ministarstva šuma i ruda · Ministarstvo spoljnih poslova',-62,502,245,[-8148726]),
  site('nemanjina-court','Vrhovni sud · Nemanjina 9',-44,359,214,[-2337315]),
  site('nemanjina-railway','Palata Ministarstva saobraćaja · Železnički muzej',-118,454,241,[-8148725]),
  site('nemanjina-puk','Kasarna VII puka · Nemanjina 15',161,526,215,[24030600,442806821,442806822]),
  site('nemanjina-stari','Stari Generalštab · Kneza Miloša 33',133,412,194,[37051072]),
  site('nemanjina-office','Ministarstva · Nemanjina 20–26',201,675,244,[393218397,393218399,393218400,393218401]),
  site('nemanjina-jadran','Palata Jadran · Nemanjina 4',-194,344,219,[395050326,395050327,395050328]),
  site('nemanjina-labour','Dom Radničke komore · Akademija 28 i Pekara Trpković',303,747,241,[246106000,393223998,393223999,393224000,393224001]),
]
