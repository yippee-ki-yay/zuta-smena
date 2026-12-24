import {site} from './runtime'

export const partizanSites:ReturnType<typeof site>[]=[
  site('partizan','Stadion Partizana',-74,2360,425,[-138187])
]

// Floodlights stand outside the stadium outline, which keeps its own walls.
const towers=[[-83.4,2467.4],[33.7,2378.1],[-62.7,2251.7],[-179.8,2340.2]]
const columns=[-9.4,-5.8,1.2,4.8].flatMap(u=>[78.6,87.6].map(v=>
  [-72.2+u*.6061-v*.7954,2360.7+u*.7954+v*.6061,.91956,.8,.8,4]))
export const partizanBoxes:number[][]=[...towers.map(([x,z])=>[x,z,.91956,2,1.7,34]),...columns]

export function partizanClear(x:number,z:number){
  const dx=x+72.2,dz=z-2360.7
  const u=dx*.6061+dz*.7954,v=dz*.6061-dx*.7954
  return (Math.abs(u)/124)**2.4+(Math.abs(v)/78)**2.4<1||towers.some(([a,b])=>Math.hypot(x-a,z-b)<3)||
    (Math.abs(u+2.3)<9&&v>70&&v<92)
}
