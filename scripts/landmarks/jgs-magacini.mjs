// The industrial yard just east of Marka Hristića. Six low halls front
// the curve of an internal track. OSM fence 195650171 hugs the boulevard.
import {site,edges,door,glass,lamp,ink,pole,sides,pi,white,silver,steel,amber,dark,red} from './jgs-kit.mjs'
const wall=0xb7b4a8,cap=0x787f82,rail=0x506268,ochre=0xb59052,brick=0x93503e

function shed(m,s,id,index){
  const p=s.building(id).p,bx=p[1][0]-p[0][0],bz=p[1][1]-p[0][1]
  const x=p.reduce((n,t)=>n+t[0],0)/4,z=p.reduce((n,t)=>n+t[1],0)/4
  const wide=Math.hypot(bx,bz),long=Math.hypot(p[3][0]-p[0][0],p[3][1]-p[0][1])
  const turn=long>wide?0:1,h=index>=6?8.787:5.874
  const roof=[0x879292,0x7c8287,0x746963][index%3]
  m.plan(index%2===0?0xb5b1a8:0xa8a69b,p,-1.167,h,cap)
  m.at(x,0,z,Math.atan2(bz,bx)+turn*pi/2,()=>{
    const half=Math.min(wide,long)*.5+.267,L=Math.max(wide,long)+.92,dy=half*.139
    for(const d of sides){
      const a=[d*half,h+.116,-L*.5],b=[d*half,h+.116,L*.5]
      const c=[0,h+.116+dy,L*.5],e=[0,h+.116+dy,-L*.5]
      if(d===1)m.face(roof,a,e,c,b)
      else m.face(roof,b,c,e,a)
      m.box(rail,d*half,h+.082,0,.192,.232,L)
      m.tri(wall,[-d*half,h-.248,d*(L*.5-.293)],[d*half,h-.248,d*(L*.5-.293)],[0,h+dy+.13,d*(L*.5-.293)])
      if(m.near){
        for(let j=-2;j<=2;j++){
          const z=L*j*.165
          m.rod(silver,[d*half,h+.156,z],[0,h+.145+dy,z],.063,4)
        }
        if(index%3!==2)m.box(steel,d*2.35,h+dy+.197,-L*.146,1.607,.844,1.842,'d')
      }
    }
    if(m.near)m.box(steel,0,h+.139+dy,0,.267,.233,L)
  })
  edges(m,p,(i,w)=>{
    const gable=i%2===turn
    const count=Math.max(1,Math.floor(w/4.462))
    if(!m.near){
      if(gable)m.wall(rail,-w*.122,2.039,.112,w*.438,4.035)
      else glass(m,0x364851,0,h-1.827,.112,w-.648,1.99)
      m.wall(index%2===0?brick:0x465e6f,0,1.178,.077,w,.513)
      return
    }
    m.box(cap,0,.077,.063,w,.883,.166,'bd')
    m.box(index%2===0?brick:0x465e6f,0,1.178,.069,w,.513,.161,'bd')
    m.box(cap,0,h-.049,.087,w,.206,.218,'b')
    if(gable){
      const gate=w*.438,a=-w*.122
      m.box(0x424c4d,a,2.071,.245,gate+.327,4.476,.253,'b')
      m.wall(index%2===0?0x546673:0x807665,a,2.039,.409,gate,4.035)
      door(m,w*.331,.266,2.401,1.302)
      if(m.near){
        for(let j=1;j<15;j++)m.wall(0x3a484e,a,j*.286,.447,gate,.042)
        m.box(steel,a,4.481,.839,gate+.64,.124,1.826,'b')
        m.box(ochre,w*.223,3.191,.182,.936,.879,.122,'b')
        ink(m,String(index+1),w*.223,3.152,.289,.614,.518,0x292d2d,{lit:false})
        lamp(m,amber,a,4.442,1.757,gate*.67,.059)
      }
    }else{
      for(let j=0;j<count;j++){
        const x=w*((j+.5)/count-.5),q=w/count
        m.box(wall,x-q*.5+.066,h*.5-.219,.176,.344,h+.458,.359,'bd')
        if(index%2===0&&j===1){
          m.box(0x6e7a7c,x,1.773,.179,q-.519,3.87,.294,'bd')
          continue
        }
        glass(m,0x364851,x,h-1.827,.114,q-.757,1.99)
        if(m.near){
          m.wall(steel,x,h-1.828,.194,q-.621,.068)
          for(let a=-1;a<=1;a++)m.wall(silver,x+a*(q-.812)/4,h-1.821,.184,.061,1.931)
          if(j%3===2)lamp(m,0xc0a474,x,h-2.562,.207,q-.982,.073)
        }
      }
    }
  })
}
function fence(m,s){
  // Keep a gap beside the wash entrance and the existing parking lane.
  const nodes=[[-3712.1,787.8],[-3713,745.6],[-3714.25,693.92],[-3683.57,695.05],[-3671.51,695.49],[-3582.34,701.59]]
  for(let i=0;i<nodes.length-1;i++){
    const [x,z]=nodes[i],[u,v]=nodes[i+1]
    const length=Math.hypot(u-x,v-z),steps=Math.ceil(length/(m.near?2.642:13.21))
    s.put(x,z,Math.atan2(v-z,u-x),()=>{
      for(let j=0;j<steps;j++){
        const w=length/steps,a=(j+.5)*w,y=s.atGround(a,0)
        m.box(m.shade(0xaba99e,.063),a,y+.142,0,w,.886,.248,'dlr')
        m.box(rail,a-w/2,y+.955,0,.105,2.181,.113,'d')
        m.box(rail,a,y+1.89,0,w+.023,.091,.119,'lr')
        if(!m.near)continue
        m.box(rail,a,y+.625,0,w,.072,.109,'lr')
        for(let q=1;q<=7;q++)m.box(rail,a+w*(q/8-.5),y+1.25,0,.044,1.246,.045,'dt')
        if(j%8===1&&i>=2){
          m.box(0x384d50,a,y+1.252,-.087,w-.076,1.098,.173,'b')
          m.at(a,y+1.262,-.197,pi,()=>{
            m.wall(ochre,0,.107,0,1.706,.187)
            m.wall(white,0,-.213,.02,.895,.088)
          })
        }
      }
    })
  }
}
function crates(m,s){
  // Freight containers sit well back from the fence and leave the
  // site's curved service track open on the west.
  for(let i=0;i<5;i++){
    const x=-3651.6+13.742*i,z=728.241+1.313*i,pass=i===3?2:1
    s.put(x,z,.057+pi,()=>{
      const y=s.atGround(0,0)
      for(let layer=0;layer<pass;layer++){
        const col=[0x4b635a,brick,0x425d74,ochre,0x8f8476][(i+layer)%5]
        const base=y+2.594*layer
        m.box(col,0,base+1.237,0,12.182,2.582,2.441,'d')
        if(!m.near)continue
        for(const d of sides){
          m.box(d===1?0x4e5052:0x5d5b57,0,base+1.231+d*1.22,0,12.219,.137,2.494)
          for(let j=-17;j<=17;j++){
            m.box(m.shade(col,.131),j*.329,base+1.203,d*1.235,.115,2.331,.053,'dt')
          }
          m.box(silver,5.361,base+.667,d*1.267,.712,.572,.031)
        }
      }
    })
  }
  for(const [x,z] of [[-3683.61,705.477],[-3648.14,706.243],[-3601.67,708.291],[-3633.96,779.133]]){
    s.put(x,z,.062,()=>pole(m,0,0,s.atGround(0,0),7.913))
  }
}
export default function magacini(m){
  const s=site(m,-3646,771)
  for(const [i,id] of [1298645033,1298645034,1298645035,1298645036,1298645037,1298645038,1298645043,1298645044].entries())shed(m,s,id,i)
  fence(m,s)
  crates(m,s)
}
