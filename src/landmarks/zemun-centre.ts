// One coordinate frame for the stands, paving and collisions. The long
// baseline follows the odd-numbered side of Masarikov trg from Gospodska.
export const angle=Math.atan2(154.19,65.77)
const c=Math.cos(angle),s=Math.sin(angle)
export const market=(u:number,v:number)=>[-3669.32+c*u-s*v,-3942.46+s*u+c*v] as const
// First counter centre, lateral offset, count, yaw offset and canopy type.
// Leave gaps opposite Piljarska, between blocks, and around the fountain.
export const stands=[
  [9,-4,12,0,0],[52,-4,9,0,0],[83,-4,9,0,0],[114,-4,12,0,0],
  [12,-9,11,0,1],[52,-9,9,0,1],[83,-9,9,0,1],[114,-9,12,0,1],
  [39,-14,12,0,0],[82,-14,9,0,0],[114,-14,12,0,0],
  [82,-19,9,0,1],[114,-19,12,0,1],
  [14,-13.8,10,-.236,2],[51,-22.3,10,-.236,2],[90,-31.8,11,-.236,2],
  [153,-7,8,-Math.PI/2,0],[130,-23,6,0,0],
  [-5,0,10,Math.PI/2,3],[-10,0,10,Math.PI/2,3],
  [-24,-3,6,Math.PI/2,3],[-29,-3,6,Math.PI/2,3]
]
export const pitch=3.03
export const standBoxes=stands.map(([u,v,n,a])=>{
  const d=(n-1)*pitch*.5
  return [...market(u+Math.cos(a)*d,v+Math.sin(a)*d),angle+a,n*pitch-.24,1.46,2.3]
})
export const taps=market(139,-34)
export const benches=[square(10,6.5),square(39,6.5),square(93,6.5),square(72,8)]
export const cross=[-3713.32,-3908.89] as const
export const arms=[-3656.91,-3782.52] as const
export const fountain=[-3696.06,-3977.71] as const
// Along the blue façade from its north corner. Positive v faces the square.
export function square(u:number,v:number){return [-3706+.441*u+.8975*v,-3847.9+.8975*u-.441*v] as const}
export const civicTrees=[
  ...[[-32,7.8],[-18,8.3],[-4,7.2],[9,7.9],[22,6.8],[38,7.3],[54,7.5],[67,6.7],[98,7.3],[110,6.8]]
    .map(([u,h])=>[...square(u,u>55?5.75:4.33),h]),
  [...square(77,27),8.4],[...square(96,28),7.9]
]
export const lamps=[
  ...[-25,2,15,46,61,104].map(u=>square(u,4.66)),
  ...[[-32,20],[-8,18],[18,16],[38,14]].map(([u,v])=>square(u,v)),
  [-3718.1,-3901.5],market(-14.8,24),market(-19.3,5),[-3709.7,-3962.4]
]
// Centres on the surveyed carriageway, with the kerb offset on either side.
export const lights=[
  [-3719,-3611.8,1.039,8.18],[-3735.6,-3639.95,1.039,8.13],
  [-3752.3,-3668.55,1.048,8.27],[-3769.4,-3697.27,1.014,6.46],
  [-3784.1,-3720.41,1.014,6.52],[-3799.9,-3744.65,.99,6.52],
  [-3815.7,-3768.61,.99,6.57],[-3830.7,-3791.43,.99,6.55],
  [-3846.7,-3815.82,.99,6.54],[-3868.9,-3847.9,.916,6.51],
  [-3886.8,-3871.3,.916,6.49],[-3905,-3895.5,.946,6.51],
  [-3925.8,-3920.7,.856,8.2],[-3946.8,-3945.2,.875,8.2],
  [-3970.3,-3973,.871,8.2],[-3989.3,-3995.6,.871,8.2]
]
export const pots=lights.flatMap(([x,z,a,d],i)=>[1,-1].flatMap(side=>{
  if([5,8,11].includes(i)||side===1&&[6,9,10,14,15].includes(i))return []
  return [[x-side*d*Math.sin(a),z+side*d*Math.cos(a),a,1.19,1.19,.94]]
}))
export const centreBoxes=[
  [...taps,angle,5.81,3.46,1.1],...benches.map(([x,z])=>[x,z,1.114,2.18,.57,.87]),
  ...standBoxes,...pots,...lamps.map(([x,z])=>[x,z,0,.28,.28,4.4]),
  [...cross,angle,5.1,4.34,1.26],[...arms,angle,1.89,1.28,2.19],
  [...fountain,angle,6.16,5.15,.76],[...square(81.4,3.83),1.114,11.7,3.98,1.8]
]
export function centreClear(x:number,z:number){
  if(x< -4016||x> -3530||z< -4030||z> -3590)return false
  const u=(x+3669.32)*c+(z+3942.46)*s,v=(z+3942.46)*c-(x+3669.32)*s
  if(v>31&&v<67&&u> -24&&u<167)return true
  if(u> -52&&u<168&&v>Math.min(-12,-12-.25*u)&&v<38)return true
  if(u>118&&u<158&&v> -63&&v< -38)return true
  if(x> -3700||Math.abs(z+3800.7-(x+3836.8)*1.42)>53)return false
  return lights.some(([a,b])=>(a-x)**2+(b-z)**2<289)
}
