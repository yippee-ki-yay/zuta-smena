import {site} from './runtime'

// Eastern Jurija Gagarina. The original building footprints still define
// the walls at street level. The bus stands use open-sided canopies.
export const jgsSites:ReturnType<typeof site>[]=[
  site('jgs-bbc','Belgrade Business Center · Jurija Gagarina 12',-3772,570,281,[94596477]),
  site('jgs-bas','BAS · Stanična zgrada u izgradnji',-3493,517,321,[914393264]),
  site('jgs-peroni','BAS · Dolazni i polazni peroni',-3596,456,331,[914393304,914393303]),
  site('jgs-rail','Železnička stanica Novi Beograd',-3364,336,350,[973255130,-18099488,1319101271]),
  site('jgs-viadukt','Novi Beograd · Vijadukt preko parkinga',-3571,186,264,[]),
  site('jgs-koloseci','Blok 42 · Skretnice na prilazu stanici',-3140,465,274,[]),
  site('jgs-nasip','Prilaz Novom železničkom mostu',-2890,613,275,[]),
  site('jgs-kristal','Kristal 888 · Auto perionica',-3569,720,195,[1363426552,1363426547]),
  site('jgs-saloni','eCom auto · Jurija Gagarina 15e',-3476,747,243,[808824897,808824890,808824891,1029693721,999882774,1363426548,1363426551]),
  site('jgs-objektiv','Objektiv · Jurija Gagarina 11–13',-3209,770,244,[484877662,484877663,484877664,484877665,484877666,1006050372]),
  site('jgs-sgs','SGS i Intracom · Jurija Gagarina 7b–7g',-3038,770,176,[484878709,484878710,484878711]),
  site('jgs-campus','Comtrade · Savski nasip 7',-3244,858,302,[38497079,1213794029,1259371928,1213794032,1259371929,1213794019,1259371958,1259371959,1259371961]),
  site('jgs-magacini','Magacini · Blok 68',-3646,771,238,[1298645033,1298645034,1298645035,1298645036,1298645037,1298645038,1298645043,1298645044]),
]

// Physical objects beneath open roof outlines and on former empty ground.
// All coordinates are in metres. Positive yaw rotates +X towards +Z.
export const jgsBoxes:number[][]=[]
function align(x:number,z:number,yaw:number){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (u:number,v:number,w:number,d:number,h:number,turn=0)=>{
    jgsBoxes.push([x+c*u-s*v,z+s*u+c*v,yaw+turn,w,d,h])
  }
}
const station=align(-3364,336,.57)
for(const x of [-360,-339,-306,-285,-257,-233,-208,-183,-135,-106,-78,-50,-24,1,26,48,95,107]){
  for(const z of [-37,-14,10.36])station(x,z,1.448,2.02,6.18)
}
station(-363.81,-14.25,1.18,57.28,6.8)
for(const x of [-14,-3,6,13])for(const z of [17.08,33.3,50.2])station(x,z,.487,.451,3.98)

const arrivals=align(-3626.901,532.163,.57),departures=align(-3549.233,389.061,.5675)
const bas=align(-3493,517,Math.atan2(-159.4,101))
const court=align(-3596,456,.57)
for(const [x,z] of [[-33,2.8],[-10,2.8],[7.35,2.8],[-18,18.26],[-12.21,18.26],[17,18.26]])court(x,z,2.52,12.44,3.56,.745)
for(const [x,z] of [[-54.4,-17.72],[37.14,-17.72],[-54.4,36.1],[37.14,36.1]])court(x,z,1.74,1.48,.691)
for(const i of [1,4,5,10,12])arrivals(-48.394+i*5.87,-7.484,2.52,12.44,3.56,-.727)
for(const i of [2,4,8,11,12,18,22])departures(-69.93+i*5.861,13.667,2.52,12.44,3.56,-Math.PI+.726)
for(const x of [-72,-59,-37,-22,4,26,37,61])bas(x,-44.766,2.52,12.44,3.56,.695)
for(const [fn,length] of [[arrivals,114.25],[departures,154.5]] as const){
  const n=Math.round(length/8)
  for(let i=0;i<=n;i++)fn((length-2.69)*(i/n-.5),0,.47,.5,4.68)
}
bas(-14,36.15,144,17.4,1.31)
bas(-62,54,6.41,6.42,3.5)
for(let x=-81;x<68;x+=6.2)bas(x,-35.02,.193,.214,4.96)
for(const [x,z,u,v] of [[-3571,585,-3518.65,619.68],[-3518.65,619.68,-3483,639.81]]){
  jgsBoxes.push([(x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),Math.hypot(v-z,u-x),.16,2.03])
}
for(let i=0;i<3;i++)jgsBoxes.push([-3460+i*7.1,627.4,.07,6.427,2.827,2.84])

// Foot of the rail embankment at street level. Stop at the abutment to
// preserve the two lanes under the existing approach to the railway bridge.
const batter=[
  [110.6,-42.91,14.41],[119.7,-41.17,9.25],[151,-39.52,9.36],
  [177.4,-37.56,14.8],[204.3,-34.3,14.86],[246,-29.46,10.61],
  [274.7,-26.44,8.84],[403.7,-24.72,8.95],[454,-27.1,8.95],
  [534,-26.88,9.74],[560.9,-27.97,9.21],[594.1,-29.46,6.76],
  [611,-31.5,4.45],[634,-32.16,-1.3],[646,-24.84,-12.73],
]
for(let i=1;i<batter.length;i++)for(const k of [1,2]){
  const a=batter[i-1],b=batter[i],dx=b[0]-a[0],dz=b[k]-a[k]
  station((a[0]+b[0])/2,(a[k]+b[k])/2,Math.hypot(dx,dz)+.08,.43,3.4,Math.atan2(dz,dx))
}
station(111.563,-14.285,2,56.96,7.4)
station(645.6,-18.817,2.27,12.17,13.6)
const wash=align(-3569.423,719.917,Math.PI+.057)
for(let i=-2;i<=2;i++)wash(i*5.415,0,.231,9.953,3.38)
jgsBoxes.push([-3551.22,709.79,.1,2.13,.524,5.71])
jgsBoxes.push([-3468.804,764.917,-.024,7.902,1.329,2.074],[-3497.192,710.249,.051,.48,.459,5.2])
for(let i=0;i<3;i++)jgsBoxes.push([-3532.06+i*3.438,705.137+i*.174,-.183,.129,.122,4.414])
for(const side of [-1,1])jgsBoxes.push([-3233.38+side*1.221,758.91+side*.059,.049,.153,.201,2.25])
jgsBoxes.push([-3348.12,793.941,.137,.473,.551,4.91])
const cafe=align(-3271,884,-.551)
for(const u of [-5,0,5])cafe(u,0,2.517,1.353,.89)
const fence=[[-3712.1,787.8],[-3713,745.6],[-3714.25,693.92],[-3683.57,695.05],[-3671.51,695.49],[-3582.34,701.59]]
for(let i=1;i<fence.length;i++){
  const [x,z]=fence[i-1],[u,v]=fence[i]
  jgsBoxes.push([(x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),Math.hypot(v-z,u-x),.237,1.946])
}
for(let i=0;i<5;i++)jgsBoxes.push([-3651.6+13.742*i,728.241+1.313*i,.057,12.182,2.441,i===3?5.1:2.53])
const beds=[[-3788,568.51,3.746],[-3761,616,2.356],[-3798,615,2.661],[-3742,607,2.182]]
for(const [x,z,r] of beds){
  const at=align(x,z,.084)
  for(const i of [-1,0,1])at(0,i*r*.651,r*(i?1.432:1.937),r*.652,.491)
}
const south=align(-3780.3,603.25,.0594014)
const east=align(-3745.2,562.15,4.58033465)
for(const x of [-2.35,.787,6.55,9.686])south(x,4.618,2.477,1.155,.924)
for(const x of [-18.18,-5.9,14.88])south(x,1.48,4.52,1.39,.568)
for(const x of [-18,7.257,18.787])east(x,1.44,6.66,1.39,.568)
jgsBoxes.push([-3749.068,611.702,-.32,3.266,.499,3.943])

// The tile mask still treats the coach court as lawns and the station
// bridges as empty ground. Keep trees and incidental props off the deck.
const c=Math.cos(.57),s=Math.sin(.57)
export function jgsClear(x:number,z:number){
  if(x< -3805||x> -2765||z<70||z>790)return false
  if(x< -3736&&z>560&&z<624){
    if(beds.some(([u,v,r])=>(u-x)**2+(v-z)**2<(r+1.53)**2))return true
    if(x> -3786&&x< -3768&&z>601&&z<611)return true
  }
  if(x> -3705&&x< -3448&&z>306&&z<594){
    const u=(x+3596)*c+(z-456)*s,v=(z-456)*c-(x+3596)*s
    if(u> -79&&u<91&&v> -99&&v<95)return true
  }
  if(x> -3582&&x< -3552&&z>710&&z<728)return true
  if(x> -3538&&x< -3496&&z>704&&z<733)return true
  const u=(x+3364)*c+(z-336)*s,v=(z-336)*c-(x+3364)*s
  if(u< -369||u>678)return false
  if(u<116)return v> -46&&v<16.6
  if(u<246)return v> -42&&v<16.8
  if(u<612)return v> -30&&v<11
  return v> -34&&v<9-(u-612)*.35
}

// Wild saplings along the slopes, arranged in clumps, set into the
// sloping ground. The dy offset is relative to the unmodified terrain.
export const jgsTrees:number[][]=beds.map(([x,z,r])=>[x,z,2.384*r+.672,.463])
for(let i=0;i<64;i++){
  if(i%8===2||i%13===5)continue
  const u=256+5.708*i+Math.sin(33*i)*1.16
  const drop=Math.max(0,(u-551)*.074)
  const fraction=.54+.21*Math.cos(i*7.64)
  const v=-2.24-drop+fraction*13.39
  const h=6.375+Math.sin(i*7.29)*1.67
  const top=8.031+Math.max(0,(u-117)*.0101)
  const y=top-(top+2.82)*fraction-.49
  jgsTrees.push([-3364+u*c-v*s,336+u*s+v*c,h,Math.max(.24,y)])
}

// Stock at the Jurija Gagarina 15e dealership and the visitors' bays
// beside the offices. Existing fleet models keep their normal hitboxes.
export const jgsParking:number[][]=[]
for(let i=0;i<10;i++){
  const x=-3533.71+i*3.141
  jgsParking.push([x,710.3+i*.156,.051])
  if(i!==4&&i!==5)jgsParking.push([x-.63,721.09+i*.156,Math.PI+.051])
}
for(let i=0;i<7;i++)jgsParking.push([-3539.22-.145*i,738.26+3.16*i,-1.515])
for(let i=0;i<17;i++)jgsParking.push([-3228.53+i*3.26,757.21+.116*i,.038])
for(let i=0;i<10;i++)jgsParking.push([-3055.43+i*3.284,760.61,.013])
