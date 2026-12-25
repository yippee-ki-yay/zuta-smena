import {site,type Landmark} from './runtime'

// Famous buildings between Ušće and Staro sajmište. Notes and sources are in
// scripts/landmarks/nbe-landmarks.md.
export const noviEastSites:Landmark[]=[
  site('nbe-msub','Muzej savremene umetnosti',-1392,-1066.1,300,[36005092,533992126]),
  site('nbe-kula','Staro sajmište · Centralna kula',-1400.7,-303.7,300,[419080531]),
  site('nbe-hyatt','Hyatt Regency Beograd',-2016.4,-344.4,330,[23787977,1293941252]),
  site('nbe-nis','NIS · Milentija Popovića 1',-1889.2,-364.8,330,[203161876,203161794]),
  site('nbe-revolucija','Temelji Muzeja revolucije',-2130.5,-859,180,[685010087]),
  site('nbe-vatra','Večna vatra · Park prijateljstva',-1935.1,-1147.5,200,[])
]

type Strip=[x:number,z:number,angle:number,half:number,near:number,far:number]
// Ground that the models take up: no trees, parked cars or street furniture.
const taken:Strip[]=[
  [-1392,-1066.1,.911,32,-24,48],[-1400.7,-303.7,1.047,19,-15,24],
  [-2016.4,-344.4,-1.03,37,-66,30],[-1889.2,-364.8,.45,52,-22,42],
  [-2130.5,-859,.524,36,-36,36],[-1935.1,-1147.5,.558,11,-11,11]
]
// Gaps in the trees through which photographs show the buildings from the road.
const views:Strip[]=[
  [-1392,-1066.1,.911,9,-75,-20],[-1400.7,-303.7,1.047,20,20,52],
  [-2016.4,-344.4,.35,42,0,62],[-2016.4,-344.4,-2.2,14,30,95],[-2016.4,-344.4,-.49,20,40,150],
  [-1889.2,-364.8,.45,62,-22,68],[-1889.2,-364.8,.45,44,60,118],
  [-1935.1,-1147.5,.558,26,-26,30],[-1935.1,-1147.5,.558,13,28,190]
]
const within=(strips:Strip[],x:number,z:number)=>x<-1330&&x>-2200&&z<-190&&z>-1190&&
  strips.some(([X,Z,a,half,near,far])=>{
    const c=Math.cos(a),s=Math.sin(a),v=-s*(x-X)+c*(z-Z)
    return v>near&&v<far&&Math.abs(c*(x-X)+s*(z-Z))<half
  })
export const noviEastClear=(x:number,z:number)=>within(taken,x,z)
export const noviEastView=(x:number,z:number)=>within(views,x,z)
