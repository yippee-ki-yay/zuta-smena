import {scene,hull,edge,palette as p,level,rad,pi,sin,cos,sides,indexed,pane,pilaster,frieze,classical,pediment,doors,stairs,hip,coat,flag,plaque} from './nemanjina-common.mjs'

// Former Ministries of Forests & Mines and Agriculture & Waterworks.
// The two entrances on Kneza Miloša have distinct offsets and ground levels.
const stone=0xcbb38c,light=0xe3cda8,rust=0xb49a79,marble=0x977f65
const glass=0x4e5657,tile=0xa75539,rail=0x4b4439,Y=95.62
function mullion(m,x,y,z,w,h,arch,lit,simple){
  pane(m,x,y,z,w,h,light,glass,{arch,lit,sill:!simple,split:!simple})
  if(!m.near||simple)return
  if(arch)m.arch(light,x,y+h/2-w/2,z+.112,w*.5,w*.5,.115,.132,8,h-w/2)
  if(!arch)for(const s of sides)m.wall(marble,x+s*w*.336,y,z+.075,.041,h)
}
function gallery(m,w,n,portal=false,rear=false,entryY=Y){
  const depth=portal?.49:.24
  const g=entryY-Y+.46
  m.dressed(()=>m.box(rust,0,.348,-depth*.39,w+.032,11.466,depth,'btd'),2)
  m.dressed(()=>m.box(stone,0,15.57,-depth*.45,w+.015,19.17,depth,'btd'),2)
  m.box(marble,0,-2.29,.014,w+.053,5.645,.291,'btd')
  for(const [y,h,d] of [[.553,.231,.34],[5.83,.319,.629],[10.78,.354,.438],[21.23,.574,.859],[25.034,.45,.592]])
    frieze(m,light,0,y,w+.219,h,.052,d)
  if(m.near){
    frieze(m,marble,0,20.863,w+.09,.202,.067,.553)
    frieze(m,stone,0,21.506,w+.282,.199,.194,.82)
    indexed(11,5.22,y=>m.wall(marble,0,3.249+y,.102,w+.08,.033))
    if(!rear)indexed(Math.max(3,Math.round(w/.634)),w,x=>m.box(light,x,20.783,.302,.254,.426,.477,'bt'))
  }
  indexed(n,w,(x,i,step)=>{
    const opening=portal&&Math.abs(x)<=step*1.077
    const lit=f=>(i*17+f*3+Math.floor(w))%19===0
    if(entryY<Y-.97||rear)mullion(m,x,-.821,.183,1.33,1.382,false,false,true)
    if(opening){
      const r=Math.min(step*.326,1.235),h=5.281-g
      m.archFill(0x453c30,x,5.281-r,.174,r,r,10,h-r)
      m.arch(light,x,5.281-r,.253,r,r,.158,.255,10,h-r)
      doors(m,x,g,.272,r*1.93,Math.min(h-r,3.23))
      if(m.near){
        for(let j=-3;j<=3;j++){
          const a=j*.441
          m.rod(marble,[x,5.281-r,.295],[x+r*.934*sin(a),5.281-r+.936*r*cos(a),.295],.025,4)
        }
      }
    }else mullion(m,x,3.021,.147,1.724,3.461,true,lit(0),rear)
    if(portal&&Math.abs(x)<step*1.078){
      if(m.near){
        m.wall(rust,x,12.356,.18,2.951,13.021)
        m.box(light,x,10.986,.676,3.211,.322,1.336,'b')
        m.box(rail,x,12.042,1.27,3.166,.087,.088)
        indexed(9,3.139,u=>m.box(rail,x+u,11.572,1.269,.045,.945,.043,'btd'))
      }
      for(const [j,y] of [8.358,13.17,17.838].entries())mullion(m,x,y,.248,1.982,3.643,false,lit(j+1),false)
      if(m.near)frieze(m,light,x,15.471,2.741,.298,.167,.478)
    }else{
      for(const [j,y] of [8.247,12.815,17.644].entries())mullion(m,x,y,.129,1.712,j===2?3.403:2.973,false,lit(j+1),rear)
      if(m.near&&!rear){
        pediment(m,x,9.925,.452,2.642,.729,light)
        m.box(light,x,6.581,.17,2.129,.278,.537,'b')
        m.wall(rust,x,15.286,.132,1.859,.563)
      }
    }
    mullion(m,x,23.162,.129,1.561,1.892,false,lit(4),rear)
    if(i<n-1&&!rear){
      const k=x+step/2
      if(portal&&Math.abs(k)<step*1.614){
        classical(m,k,6.133,.663,14.789,.552,light,'ionic')
      }else pilaster(m,k,10.986,.097,9.83,.772,light)
    }
  })
  if(!portal)return
  const d=w/n
  stairs(m,0,g,.241,d*3.309,5)
  for(const a of sides){
    const k=a*(w/2-.627)
    pilaster(m,k,.5,.151,20.536,.854,light,true)
    pilaster(m,k-a*d,5.851,.248,14.976,.974,light)
    m.box(light,k-a*d*.506,25.619,.185,d+1.384,.673,1.473,'b')
    if(m.near){
      const t=a*d*1.594
      plaque(m,t,2.531,.356,'МСП',.871,.52,0x926d37)
      m.box(light,k-a*d*.5,23.201,.187,d+1.142,3.33,.539,'b')
      m.archFill(marble,k-a*d*.51,22.721,.489,1.352,.897,8,.383)
      coat(m,k-a*d*.5,23.157,.688,1.431)
      for(const j of [-1,1])m.ball(stone,k-a*d*.51+j*.893,23.063,.743,.439,.429,.338,6,3)
    }
  }
  flag(m,-d*2.7,25.724,0,6.782,3.579)
}
function turret(m,u,v,r,a){
  m.at(u,Y,v,0,()=>{
    m.dressed(()=>m.drum(stone,0,10.905,0,r,32.427,24),2)
    for(const [j,y,h,c] of [[.296,2.925,6.168,rust],[.409,5.973,.422,light],[.474,21.129,.712,light],[.344,22.636,.193,light],[.288,27.02,.739,light]])
      m.drum(c,0,y,0,r+j,h,24)
    for(let i=0;i<4;i++){
      const t=rad*(a+22.5*i)
      m.at(0,0,0,t,()=>{
        for(const y of [3.034,8.471,13.312,17.815,24.602])
          mullion(m,0,y,r+(y===3.034?.398:.049),1.633,y===24.602?2.01:3.351,y===3.034,false,false)
      })
      m.at(0,0,0,t+rad*11.25,()=>{
        classical(m,0,6.103,r+.066,14.664,.437,light,'ionic')
        m.box(stone,0,23.91,r-.146,.649,5.811,1.085,'b')
        if(m.near){
          m.drum(light,0,27.828,r-.457,.456,1.382,6,.212)
          m.ball(light,0,28.69,r-.457,.343,.333,.317,6,4)
        }
      })
    }
    m.lathe(0x547469,0,26.994,0,[[r+.055,0],[r*.843,.813],[r*.612,1.387],[r*.339,1.627],[.31,1.708]],18)
    m.drum(p.copper,0,29.329,0,.52,1.547,9,.311)
    m.ball(p.copper,0,30.248,0,.332,.366,.353,8,4)
    if(m.near){
      for(let i=0;i<5;i++)m.at(0,0,0,rad*(a+i*22.5-11.25),()=>{
        m.rod(light,[0,27.323,r-.521],[0,28.614,.481],.079,4)
        m.rod(light,[0,25.421,r+.156],[0,25.501,r+.386],.361,8,.387,true)
      })
    }
  })
}
export default function build(m){
  scene(m,-62,502,()=>{
    hull(m,-8148726,89.897,30.974,stone,0x897060)
    const face=(a,b,n,s=0)=>edge(m,a,b,w=>m.at(0,Y,0,0,()=>gallery(m,w,n,s===1,s===2,level((a[0]+b[0])/2,(a[1]+b[1])/2))))
    face([-18,39.1],[-17.41,24.11],4)
    face([-15.79,64.51],[-15.33,38.91],7,1)
    face([-18.05,88.65],[-17.83,64.633],6)
    face([-17.13,112.24],[-16.65,88.76],7,1)
    face([-19.81,124],[-19.69,112.2],3)
    face([-23.22,18.712],[-37.64,18.881],4)
    face([-37.6,16.93],[-43.25,16.794],2)
    face([-43.22,17.911],[-53.96,17.641],3)
    face([-53.96,16.727],[-60.051,16.532],2)
    face([-60.082,18.52],[-71.046,18.047],3)
    face([-71.056,18.092],[-71.714,48],8,2)
    face([-72.527,47.971],[-72.652,59.602],3,2)
    face([-71.78,59.574],[-72.298,86.142],7,2)
    face([-73.257,86.098],[-73.503,98.2],3,2)
    face([-72.82,98.249],[-73.421,132.438],9,2)
    face([-73.379,132.521],[-62.723,132.575],3,2)
    face([-62.71,133.513],[-40.362,133.751],6,2)
    face([-40.42,132.922],[-30.867,133.003],3,2)
    m.at(-25.681,0,75.631,pi/2+.021,()=>{
      hip(m,0,Y+25.265,0,108.56,13.735,2.397,tile)
      hip(m,0,Y+25.265,41.389,113.865,10.137,1.879,tile)
    })
    for(const z of [24.336,54.491,91.712,126.62])hip(m,-46.458,Y+25.283,z,38.025,10.151,1.845,tile)
    turret(m,-23.323,24.319,5.805,-168.75)
    turret(m,-25.885,126.827,7.134,-78.75)
  })
}
