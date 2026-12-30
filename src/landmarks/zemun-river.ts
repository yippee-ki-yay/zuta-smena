// Kej oslobođenja in game metres, upstream to downstream. Looking
// downstream the river is to the left (negative transverse offset).
export const quay=[
  [-3516,-3997],[-3508.73,-3984],[-3456.16,-3880.38],[-3425,-3811],
  [-3404,-3764],[-3385,-3717],[-3367,-3661],[-3353.72,-3588.62],[-3322,-3463]
]
export const quayBreak=3
export const avenue:number[][]=[],furniture:number[][]=[]
let distance=0
for(let i=1;i<quay.length;i++){
  const [x,z]=quay[i-1],[u,v]=quay[i],a=Math.atan2(v-z,u-x),len=Math.hypot(u-x,v-z)
  const at=(t:number,r:number)=>[x+Math.cos(a)*t-Math.sin(a)*r,z+Math.sin(a)*t+Math.cos(a)*r]
  for(let j=Math.ceil((distance-7)/12);j*12+7<distance+len;j++){
    const t=j*12+7-distance
    const plant=(offset:number,d:number,h:number)=>{
      const [px,pz]=at(t+d,offset)
      if(Math.hypot(px+3439.35,pz+3811.73)>6&&Math.abs(pz+3636)>4)
        avenue.push([px,pz,h,0])
    }
    if(j%9!==6)plant(-5.5,0,10.7+(j*7%6))
    if(j%7!==4)plant(6.1,1.7,11+j*5%4)
    // Keep the pier approach and the monument axis open.
    const add=(kind:number,d:number,r:number)=>{
      const [px,pz]=at(t+d,r)
      if(Math.abs(pz+3636)>4)furniture.push([i<=quayBreak?0:1,kind,px,pz,a])
    }
    if(j%3!==2)add(0,5.4,4.58)
    if(j%2===0)add(1,5.4,-4.56)
    if(j===3||j===12||j===25||j===36)add(2,6,-5.32)
  }
  distance+=len
}
export const statue=[-3439.35,-3811.73]
export const quayBoxes=[
  ...furniture.map(([,kind,x,z,a])=>[x,z,a,...[[2.03,.66,.88],[.32,.32,5],[1.87,.92,2.36]][kind]]),
  [...statue,1.15,3.7,3.7,1.17]
]
export function riverClear(x:number,z:number){
  if(x< -3530||x> -3300||z< -4009||z> -3453)return false
  for(let i=1;i<quay.length;i++){
    const [ax,az]=quay[i-1],[bx,bz]=quay[i]
    if(z<az-10||z>bz+10)continue
    const dx=bx-ax,dz=bz-az
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
    if((x-ax-dx*t)**2+(z-az-dz*t)**2<9.3**2)return true
  }
  return false
}
