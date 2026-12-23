// Blok 32's two residential volumes and Comtrade. Paired cantilevers step
// over one another, leaving long recessed ribbons of glass around the sides.
import {pi,tint} from './kit.mjs'
import {ink} from './inscriptions.mjs'
import {atSite,record,edges,wall,roof,pane,glass,boxPlan,heightAt,doors,display,shop,interior,canopy,diner,label,hedge,plant,white,shell,bone,frame,grey,slate,black,red,sides} from './blok30-kit.mjs'
const ivory=0xe4e4dc,aluminium=0xc0c5c6,coal=0x373d43,teal=0x244048,navy=0x30495c
const ids=[914935803,914935802,914935801,914935800,914935799]

function frontage(m,b,i,w,n){
  const y=heightAt(m)
  pane(m,0,y+1.875,.078,w-.073,3.771,0x30505a,2.699)
  if(m.near){
    m.box(coal,0,y+3.693,.177,w,.318,.492,'b')
    const count=Math.max(2,Math.round(w/5.418))
    for(let k=0;k<count;k++){
      const u=(k+.5-.5*count)*w/count
      if(n===0&&i>1||n===1&&i===0||n===3||n===4&&i!==1||n===2&&Math.abs(u+2.361)>6.482){
        interior(m,u,y,.129,w/count-.403,k+5*i+n,'lobby')
      }
      m.box(slate,u-w/count*.5+.091,y+1.865,.116,.225,3.816,.369,'btd')
      m.lit(()=>m.wall(0xf4ca95,u,y+3.572,.466,2.084,.067))
    }
  }
  if(n===0&&i===0){
    // The restaurant and ice cream parlour share the east piazza.
    shop(m,-2.264,18.911,'Voulez-Vous',teal,0xf4dab5,'cafe',7)
    diner(m,-2.78,11.943,2.585,3)
    shop(m,16.37,10.936,'crna ovca',0x1d2428,white,'retail',5)
    m.at(8.813,heightAt(m,8.813),0,0,()=>doors(m,0,.052,.26,3.31,2.895))
    display(m,-15.826,3.427,.304,1)
    hedge(m,-19.391,.508,5.993,.629)
    if(m.near){
      m.box(0x36272c,-2.296,y+3.688,.801,19.418,.124,1.796,'b')
      for(const p of [-10.921,-6.209,-.912,5.541]){
        m.rod(0x494946,[p,y+2.639,.444],[p,y+3.601,1.641],.046,5)
      }
    }
    return
  }
  if(n===0&&i===1){
    diner(m,6.129,10.72,2.891,6)
    ink(m,'crna ovca',5.942,y+3.111,.491,5.221,.51,white,{space:.059})
    m.at(-4.176,heightAt(m,-4.176),0,0,()=>doors(m,0,.072,.209,3.886,3.122))
    hedge(m,-9.3,.481,4.493)
    return
  }
  if(n===1&&i===1){
    shop(m,-3.493,12.551,'Stamevski',0x584237,0xffd5a4,'cafe',4)
    diner(m,7.622,6.448,2.558,3)
    m.at(4.11,heightAt(m,4.11),0,0,()=>doors(m,0,.075,.244,3.453,3.216))
    return
  }
  if(n===1&&i===3){
    shop(m,4.129,13.191,'Enoteka Premier',0x512931,0xf5d396,'retail',3)
    return
  }
  if(n===4&&i===1){
    shop(m,5.692,11.193,'Dr Žutić',0x263e65,white,'retail',3)
    shop(m,-5.739,11.114,'Galen Pharm',0x18644d,white,'retail',4)
    for(const s of sides)hedge(m,9.81*s,.564,2.813,.543)
    if(m.near)m.lit(()=>{
      m.wall(0x4eb986,-.012,y+3.295,.603,.89,.254)
      m.wall(0x4eb986,-.012,y+3.295,.619,.258,.864)
    })
    return
  }
  if(n===2&&i===1){
    m.at(-2.361,heightAt(m,-2.361),0,0,()=>doors(m,0,.043,.287,6.839,3.337))
    canopy(m,-2.341,y+3.489,.039,8.128,1.858)
  }else{
    for(const [,p,,address] of b.doors.filter(a=>a[0]===i)){
      const x=(.5-p*.001)*w
      m.at(x,heightAt(m,x),0,0,()=>{
        doors(m,0,.076,.184,3.052,2.943)
        if(m.near)label(m,address,1.142,2.097,.386,.69,.345,0x263856,white)
      })
    }
  }
  if(i===1||i===2||w>30){
    for(const s of sides)hedge(m,s*w*.39,.517,w*.119)
    if(m.near&&w>17)display(m,-w*.246,2.655,.264,n)
  }
}

function apartment(m,b,n){
  // P+7+setback. Both towers have the same section in the developer's plan.
  const y=b.level+4.149,step=3.235,h=y+step*7
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.839,h-.058,teal,0,0)
    frontage(m,b,i,w,n)
    const front=i===1,side=i===0||i===2
    const glazing=side?0x485d68:0x405b69
    for(let j=0;j<7;j++){
      const a=y+j*step
      pane(m,0,a+step*.592,.119,w-.095,step*.793,glazing,1.773,0x27353c)
      const k=(j+2*n+i)%4
      // The corners project on alternating floors. Carry both slabs over
      // the adjoining edge while keeping the middle ribbon recessed.
      const q=(j+n)%2===0
      const west=(i%2===0)===q?2.367:1.263
      const east=(i%2===0)===q?1.263:2.367
      const parts=side?[
        [-.5,-.284,west],[-.284,-.107,k%2?.25:.893],[-.107,.089,k<2?1.685:.315],
        [.089,.323,k%2?1.112:.231],[.323,.5,east]
      ]:[
        [-.5,-.192+.043*k,west],[-.192+.043*k,.19,k%3?.256:1.019],[.19,.5,east]
      ]
      if(!m.near){
        m.box(ivory,0,a+.575,.789,w+2.785,1.473,1.622,'b')
        continue
      }
      for(const [l,r,d]of parts){
        const left=l*w-(l===-.5?west-.088:0),right=r*w+(r===.5?east-.088:0)
        const x=(left+right)*.5,span=right-left
        const h=d>1?1.521:1.364
        m.box(ivory,x,a+.482,d*.5-.026,span,h,d+.05,'b')
        m.wall(0xb6b5ae,x,a+.482-h*.442,d+.029,span,.054)
        const columns=Math.ceil(span/3.369)
        for(let k=1;k<columns;k++)m.wall(0xc7c7c3,left+k*span/columns,a+.48,d+.035,.035,h-.057)
        if(d>1.01){
          m.box(coal,x,a+1.487,d-.024,span,.039,.055)
          for(const s of sides)m.wall(0x6b7171,x+span*.34*s,a+1.264,d+.047,.051,.44)
          if(m.random()>.41){
            const u=x+(m.random()-.5)*span*.366
            const n=Math.max(3,Math.floor(span/1.768))
            m.wall(0x52633f,u,a+1.31,d-.281,span*.437,.215)
            for(let k=0;k<n;k++){
              const leaf=m.random()*.306
              m.wall(m.shade(0x546e45,.21),u+(k/n-.408)*span*.446,a+1.411+leaf*.5,d-.243,.466,.218+leaf)
            }
          }
        }
      }
      if(m.random()<.711){
        const q=(m.random()-.5)*w*.717
        m.wall(0xa99d8f,q,a+2.309,.169,w*.126,.942)
        m.wall(0x766f65,q,a+1.841,.187,w*.126,.051)
      }
      if(front||side)for(const s of sides)m.wall(0x6c6c65,w*.38*s,a+1.877,.201,.122,1.676)
    }
    m.box(ivory,0,h-.021,.359,w+.471,.596,.849,'b')
  })
  boxPlan(m,b,(w,d)=>{
    const W=w-5.146,D=d-5.119
    m.box(ivory,0,h+1.367,0,W,2.946,D,'d')
    for(const s of sides){
      m.at(0,h+1.466,s*D*.5,s===1?0:pi,()=>pane(m,0,0,.087,W-.244,1.976))
      m.at(s*W*.5,h+1.466,0,s===1?-pi*.5:pi*.5,()=>pane(m,0,0,.086,D-.779,1.911))
    }
    m.box(ivory,0,h+2.756,0,W+1.078,.403,D+1.095,'d')
    plant(m,0,h+2.931,2.13,pi*.5,6.99)
  })
}

function comtrade(m,b){
  const y=b.level+4.028,h=b.level+25.776
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.813,h-.062,ivory,0,0)
    frontage(m,b,i,w,2)
    pane(m,0,y+1.886,.128,w-.066,2.205,0x466376)
    m.box(ivory,0,y+.261,.392,w+.631,1.297,.882,'b')
    for(let j=0;j<5;j++){
      const a=y+4.137+j*3.428
      pane(m,0,a+1.629,.114,w-.171,3.143,0x3e5a77,1.522,0xa8adb1)
      m.box(aluminium,0,a,.456,w+.773,.329,.966,'b')
      if(!m.near)continue
      m.wall(grey,0,a+2.408,.168,w-.285,.043)
      for(let k=0;k<Math.floor(w/2.027);k++){
        if(m.random()<.57)continue
        const x=-w*.5+1.266+2.026*k,q=.491+m.random()*2.161
        m.wall(m.shade(0x7a8998,.138),x,a+3.145-.5*q,.149,1.244,q)
      }
    }
    m.box(ivory,0,h-.139,.226,w+.533,.556,.686,'b')
    if(i===1||i===0){
      for(let j=-3;j<=3;j++)m.box(frame,j*2.19,h+.763,.055,.078,1.594,.079)
      ink(m,'COMTRADE',1.204,h+1.226,.148,13.986,1.433,0x464e54,{depth:.149,far:true,lit:false})
      m.box(0x982936,-7.289,h+1.223,.176,1.942,1.284,.154)
      m.wall(white,-7.288,h+1.241,.276,1.258,.251)
    }
  })
  boxPlan(m,b,()=>plant(m,0,h,1.611,0,13.86))
}
function gallery(m,b,n){
  const h=b.level+8.022
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.835,h-.059,ivory,0,0)
    if(i===0||i===2)return
    frontage(m,b,i,w,n)
    pane(m,0,h-1.789,.094,w-.477,2.067)
    canopy(m,0,h-3.899,0,w,1.116)
    m.box(ivory,0,h-.275,.181,w,.642,.524,'b')
    if(m.near)for(let j=0;j<5;j++)m.wall(shell,(j-2)*w*.199,h-3.481,.249,.036,.576)
  })
}
export default function build(m){
  atSite(m,-3804.7,-1073,()=>{
    ids.forEach((id,n)=>{
      const b=record(m,id)
      if(n<2)apartment(m,b,n)
      else if(n===2)comtrade(m,b)
      else gallery(m,b,n)
    })
  })
}
