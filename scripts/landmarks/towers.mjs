import {range,rad,pi} from './kit.mjs'

export function panels(m,points,callback){
  const area=points.reduce((sum,[x,z],i)=>{
    const [a,b]=points[(i+1)%points.length]
    return sum+x*b-z*a
  },0)
  const p=area>0?[...points].reverse():points
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i],[a,b]=p[(i+1)%p.length]
    const w=Math.hypot(a-x,b-z)
    m.at((x+a)/2,0,(z+b)/2,Math.atan2(b-z,a-x),()=>callback(w,i))
  }
}
export function mast(m,x,y,z,h){
  m.rod(0x666b73,[x,y,z],[x,y+h,z],h*.023,7,h*.003)
  if(!m.near)return
  for(const s of [-1,1]){
    m.rod(0x838285,[x+s*h*.096,y,z],[x,y+h*.719,z],h*.0054,5)
    m.box(0xe0e4e3,x+s*h*.046,y+h*.682,z,h*.022,h*.17,h*.027)
  }
  m.ball(0xd44533,x,y+h,z,.115,.123,.115,6,4)
}
export function usce(m,two) {
  const H=two?103.9:115,w=two?53.116:43.183,d=two?20.578:20.451
  const count=two?22:25
  const bayHeight=(H-7.525)/count
  const glass=two?0x5d808c:0x457080,metal=two?0x829396:0x3a565f
  m.at(0,0,0,(two?33.70:33.87)*rad,()=>{
    m.reflect(()=>m.box(glass,0,(H-3.7)/2,0,w,H+3.7,d))
    m.box(0x777f84,0,H,0,w+.195,.241,d+.182)
    m.box(0x617079,0,H+.757,0,w*.687,1.271,d*.617)
    if(!two)mast(m,0,H+.662,0,23.737)
    for(let i=0;i<4;i++){
      const side=i%2===1
      const W=side?d:w
      m.at(0,0,0,i*pi/2,()=>{
        const D=(side?w:d)/2
        m.at(0,0,D,0,()=>{
          if(side&&two){
            m.box(0xbebfc3,0,(H-2.669)/2,.063,W,H+2.605,.169,'b')
            m.reflect(()=>m.wall(glass,0,H*.503,.188,2.998,H*.99))
            if(m.near){
              range(12,-W*.492,W*.492,x=>m.wall(0xacacaa,x,H/2,.193,.064,H))
              range(count,5.278,H-1.429,y=>m.wall(0xacacaa,0,y,.183,W,.045))
            }
            return
          }
          const n=Math.round(W/1.572)
          const dw=W/n
          m.box(metal,0,6.31,.116,W,.561,.316)
          for(let j=0;j<count;j++){
            const y=6.861+bayHeight*(j+.5)
            const shade=m.shade(glass,.103)
            if(m.near){
              for(let k=0;k<n;k++){
                const x=(k+.5)*dw-W/2
                const col=two?m.shade(shade,.137):m.shade(shade,.091)
                m.reflect(()=>m.wall(col,x,y,.061,dw-.04,bayHeight-.223))
                if(m.random()<.39)m.wall(0x8e9997,x,y+bayHeight*.349,.105,dw-.113,m.random()*.713+.079)
              }
              m.wall(metal,0,y+bayHeight*.441,.143,W,.098)
            }else m.reflect(()=>m.wall(shade,0,y,.086,W,bayHeight-.38))
            m.wall(metal,0,y-bayHeight*.459,.116,W,bayHeight*.108)
          }
          range(n+1,-W*.5,W*.5,(x,j)=>{
            const bold=j%4===0||j===n
            if(!m.near&&!bold)return
            const width=bold?.176:.073
            if(two)m.box(bold?0xa4adb1:0x899b9f,x,H/2,.205,width,H,.364,'bt')
            else m.wall(bold?0x273d47:metal,x,H/2,.182,width,H)
          })
          if(!side&&m.near){
            m.box(0x45484b,0,5.52,1.735,13.812,.397,3.42)
            m.reflect(()=>m.wall(0x2c444d,0,2.741,.221,10.436,5.419))
            range(7,-5.212,5.212,x=>m.box(0x8c979c,x,2.699,.291,.084,5.352,.154))
            for(const k of [-1,1])m.drum(0xb9b7ae,k*6.359,2.688,2.94,.157,5.334,9)
          }
        })
      })
    }
  })
}
