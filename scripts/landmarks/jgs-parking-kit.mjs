import {white,sides} from './jgs-kit.mjs'

// Locations shared with the game fleet in jgs.sites.ts. A thin strip
// sampled at each end follows the ground without cutting the tyres.
export function parking(m,s,x,z,angle,n,pitch,depth=5.1,end=false){
  s.put(x,z,angle,()=>{
    const stroke=(a,b,c,d,w,color)=>{
      const len=Math.hypot(c-a,d-b),l=w*.5/len
      const u=(d-b)*l,v=(a-c)*l
      const A=s.atGround(a,b)+.089,B=s.atGround(c,d)+.089
      m.face(color,[a-u,A,b-v],[c-u,B,d-v],[c+u,B,d+v],[a+u,A,b+v])
    }
    for(let i=0;i<=n;i++){
      const a=(i-.5)*pitch
      if(i<n){
        const q=(x,z)=>[x,s.atGround(x,z)+.052,z]
        const b=a+pitch,front=depth*.5+.297,back=-depth*.5-.297
        m.face(i%3===1?0x6f7371:0x717573,q(a,front),q(b,front),q(b,back),q(a,back))
      }
      stroke(a,-depth*.5,a,depth*.5,.093,white)
      if(!m.near||i===n)continue
      const b=i*pitch
      stroke(a,-depth*.5,a+pitch,-depth*.5,.094,white)
      if(end){
        const h=s.atGround(b,-depth*.5)+.101
        m.box(0x474747,b,h,-depth*.5,1.426,.169,.183)
        for(const side of sides)m.box(0xeab847,b-.429*side,h,-depth*.5,.26,.187,.212,'d')
      }
    }
  })
}
