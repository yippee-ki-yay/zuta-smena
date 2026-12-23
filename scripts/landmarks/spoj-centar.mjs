import {sites,plot} from './spoj-plots.mjs'
import {ledge,range,sides,tint,ink,metal,milk,stone,pane,pavement,number,streetPlate,windowGlass} from './dusan-kit.mjs'
import {display,entry} from './petar-shop.mjs'
import {terminal} from './spoj-details.mjs'

const site=sites.centar
const ivory=0xd9d7d1,stoneGrey=0xb7b6b3,frame=0x384046,glass=0x53616a
const lower=7.04,course=3.114,top=lower+4*course

// Sliding metal screens over the loggias. Each folded strip is a series of
// open diamonds against dark glass, obviating alpha tests and texture fetches.
function screen(m,x,y,z,h){
  const half=.218
  const n=Math.floor(h/.419)
  for(let j=0;j<n;j++){
    const a=y+j*h/n,b=a+h/(2*n)
    for(const s of sides){
      const p=s*half,q=p*.65
      const col=s>0?ivory:stoneGrey
      const bottom=[[x,a,z],[x+p,b,z],[x+q,b,z],[x,a+.086,z]]
      const upper=[[x+p,b,z],[x,a+h/n,z],[x,a+h/n-.086,z],[x+q,b,z]]
      m.face(col,...(s<0?bottom.reverse():bottom))
      m.face(col,...(s<0?upper.reverse():upper))
    }
  }
}

function band(m,w,n,lo,hi,z=.022){
  const b=(hi+lo)/2,d=w/n
  m.wall(frame,0,b,z,w,hi-lo)
  for(let i=0;i<n;i++){
    const x=(i+.5)*d-w/2
    windowGlass(m,()=>m.wall(m.shade(glass,.117),x,b,z+.018,d-.075,hi-lo-.156))
    if(m.near&&i%4===2)m.wall(0x817c70,x-d*.276,b,z+.037,d*.33,hi-lo-.239)
  }
}

function apartments(m,w,n,rows){
  const y0=top-course*rows,d=w/n
  ledge(m,ivory,0,y0,.027,w,.22,.759)
  ledge(m,ivory,0,top,.017,w,.183,.723)
  for(let j=0;j<n;j++){
    const x=-w/2+d*(j+.5),bal=[0,4,7].includes(j%9)
    if(m.near&&j>0){
      ledge(m,ivory,x-d/2,(y0+top)/2,.052,.317,top-y0,.548)
      for(let i=0;i<rows;i++)m.wall(0x9a9c9c,x-d/2,top-course*i-.448,.616,.311,.017)
    }
    for(let f=0;f<rows;f++){
      const y=y0+(f+.5)*course,w1=d*(bal?.87:.623)
      if(bal){
        pane(m,x,y,w1,2.84,{frame,glass,count:2,z:.087,sill:false})
        ledge(m,frame,x,y-1.431,.057,w1+.198,.209,.682)
        if(m.near){
          m.wall(0x627176,x,y-1.048,.653,w1+.08,.637)
          m.wall(metal,x,y-.681,.661,w1+.081,.067)
          screen(m,x-w1*.428,y-1.405,.683,2.931)
        }
      }else{
        ledge(m,ivory,x,y,.029,d-.028,course-.022,.403)
        pane(m,x,y,w1,2.667,{frame,glass,z:.444,top:true,sill:false})
        if(m.near){
          ledge(m,frame,x,y+1.371,.392,w1+.211,.132,.271)
          ledge(m,frame,x,y-1.339,.407,w1+.127,.1,.258)
          m.wall(metal,x,y-.73,.628,w1,.037)
        }
      }
    }
  }
  band(m,w,n*2,top+.126,top+2.436)
  ledge(m,frame,0,top+2.467,.013,w,.123,.296)
  if(m.near)for(let j=0;j<n;j+=2){
    const x=-w/2+(j+.5)*d
    m.lit(()=>m.wall(0xe4c996,x,y0-.141,.701,.119,.054))
  }
}

function banks(m,w,at){
  const purple=0x242754,orange=0xe3903c,green=0x197254
  band(m,w,36,3.563,lower)
  ledge(m,ivory,0,3.473,0,w,.243,.646)
  // Locate the branch entrances either side of the two apartment entrances.
  for(const [l,r,door] of [[-28.346,-25.15,-1],[-21.617,-10.163,3],[-9.963,-4.4,-1],
    [-4.177,2.99,-1],[3.158,12.093,1],[16.279,22.153,-1],[22.254,28.413,3]]){
    const x=(l+r)/2,width=r-l,b=at(x)
    display(m,x,b,.047,width,3.353-b,{frame,bays:Math.round(width/1.57),door,paneColor:0x505b61,transom:.854})
    if(!m.near)continue
    for(const h of [.88,1.169])m.wall(0x95a9aa,x,b+h,.505,width-.257,.058)
    if(door<0){
      const c=x<-5?purple:green
      m.wall(c,x+.381,b+1.543,.518,.778,1.292)
      range(3,b+1.5,b+1.811,k=>m.wall(0xf2e9cd,x+.383,k,.529,.478,.039))
      m.wall(0xeab15e,x+.382,b+1.294,.529,.233,.115)
    }
  }
  for(const [x,name,width,color,sign,dist] of [[-16.62,'NLB Komercijalna banka',9.771,purple,milk,-1],[5.08,'BANCA INTESA',9.948,green,0xfff8df,1]]){
    ledge(m,color,x,2.993,.17,width,.704,.527)
    if(!m.near)continue
    ink(m,name,x+.428,2.99,.712,width-.978,.343,sign,{font:dist<0?'bold':'serif'})
    const u=x-width*.5+.593
    if(dist>0){
      m.wall(orange,u,3.017,.718,.814,.508)
      for(const s of [-1,0,1])m.archFill(green,u+s*.244,2.996,.731,.111,.153,6,.196)
    }else{
      m.arch(milk,u,2.988,.716,.249,.247,.048,.012,17,0,0,2*Math.PI)
      m.wall(milk,u,2.968,.754,.307,.046)
      m.wall(milk,u-.118,3.034,.752,.059,.192)
    }
    terminal(m,x+dist*3.819,at(x+dist*3.819),color,.551)
  }
  for(const [x,s,w] of [[-23.36,'35',3.227],[14.204,'35A',3.764]]){
    const b=at(x)
    stone(m,()=>ledge(m,0x948b7b,x,1.397,.029,w,4.038,.485))
    display(m,x,b,.49,w*.641,3.144-b,{door:1,frame,bays:2})
    number(m,x-w*.41,b+2.391,.565,s)
    ledge(m,stoneGrey,x,3.277,.277,w+.067,.201,1.076)
  }
  streetPlate(m,w*.5-.949,3.023,.506,'ЦАРА ДУШАНА')
}

// Preserved single-storey frontage and semicircular portal toward the
// smaller street, below two levels of continuous horizontal glazing.
function heritage(m,w,at,n,portal){
  const eave=3.923,cream=0xe7dfd0
  const floor=at(0)
  ledge(m,cream,0,.907,.025,w,5.959,.109)
  if(m.near)for(let i=0;i<17;i++)m.wall(0xbab6ad,0,-1.841+i*.333,.145,w,.011)
  ledge(m,0xb2a89a,0,floor+.056,.059,w,.773,.128)
  ledge(m,0xe1d9c8,0,eave-.201,.045,w,.352,.408)
  ledge(m,0xa05f45,0,eave+.023,.044,w,.104,.422)
  const d=w/n
  range(n,(d-w)/2,(w-d)/2,(x,i)=>{
    const b=at(x)
    if(portal&&i===Math.floor(n*.64)){
      m.archFill(0x413d38,x,b+2.972,.16,1.424,.89,14,3.214)
      m.arch(cream,x,b+2.968,.184,1.442,.908,.198,.128,13,3.147)
      entry(m,x,b,2.33,2.983,0x5d5046,.183)
      number(m,x-1.745,b+2.351,.166,'12')
    }else{
      pane(m,x,b+2.401,1.479,2.321,{frame:0x56534d,z:.173})
      ledge(m,ivory,x,b+3.675,.133,1.983,.14,.277)
      for(const s of sides)ledge(m,ivory,x+s*.873,b+2.485,.153,.157,2.464,.147)
    }
  })
  for(let y of [eave+.11,lower]){
    band(m,w,n*3,y,y+2.948)
    ledge(m,frame,0,y+2.911,.022,w,.195,.541)
  }
}

export default function dorcolCentar(m){
  const a=plot(m,site,'centar',8,top+2.495,0xbebfc0,0x787672,2)
  a.face(8,(w,at)=>{
    banks(m,w,at)
    apartments(m,w,17,4)
  })
  a.face(7,(w,at)=>{
    apartments(m,w,14,4)
    band(m,w,28,3.591,lower)
    range(10,-w*.45,w*.45,(x,j)=>{
      const b=at(x)
      display(m,x,b,.035,w*.099,3.369-b,{bays:3,door:j%3===0?1:-1,transom:1.051})
    })
    ledge(m,ivory,0,3.476,.04,w,.238,.589)
  })
  for(const i of [5,6]){
    a.face(i,(w,at)=>{
      apartments(m,w,i===5?16:3,3)
      heritage(m,w,at,i===5?11:2,i===5)
    })
  }
  for(const [i,n] of [[0,5],[1,11],[2,6],[3,11],[4,5]])a.back(i,5,n,3.16,5.419)
  pavement(m,site,-285.75,-228.783,-15.22,-15.99,-11.468,-11.128)
}
