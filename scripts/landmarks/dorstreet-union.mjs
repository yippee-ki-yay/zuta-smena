import {plots,sites,plot} from './dorstreet-plots.mjs'
import {sides,ledge,number,pane,cornice,ink,pavement,display,
  ac,balcony,metal,milk,stone,windowGlass} from './dusan-kit.mjs'
import {between,range} from './kit.mjs'
import {level,edge} from './istok-kit.mjs'
const site=sites.union
const limestone=0xbbb8b0,glass=0x475966,screen=0x758288
const length=([x,z],[u,v])=>Math.hypot(u-x,v-z)

// Service ways 1279739571 and 1279739584 run under the upper floors.
// Use the same 2.55 m setback and 6.8 m opening as the wall colliders.
function podium(m,name,top,open){
  const p=plots[name].map(([x,z])=>[x-site[0],z-site[1]])
  const [a,b,c,d]=p
  const l=length(a,b),r=length(d,c)
  const floor=Math.max(...p.map(([x,z])=>level(m,site,x,z)))+4.51
  const soffit=floor-.16
  stone(m,()=>m.plan(limestone,p,soffit,top,0x66645f))
  m.face(0xaaa397,...p.map(([x,z])=>[x,soffit,z]))
  const at=(i,fn)=>edge(m,p,i,fn)
  const span=(u,v,U,V)=>{
    const pts=[between(a,b,u/l),between(a,b,v/l),between(d,c,V/r),between(d,c,U/r)]
    for(const [i,j] of [[0,3],[1,2]])pts[i]=between(pts[i],pts[j],2.55/length(pts[i],pts[j]))
    stone(m,()=>m.plan(0x8b8983,pts,-3.111,soffit,0xb1aaa0))
    edge(m,pts,0,w=>{
      if(m.near){
        ledge(m,0x635e58,0,soffit-.404,.04,w,.211,.089)
        range(Math.ceil(w/2.747),-w/2+.272,w/2-.272,x=>{
          if(w<2.854)return
          const b=level(m,site,x)
          pane(m,x,b+2.152,1.244,1.333,{z:.028,frame:screen,glass:0x39464a,top:true})
        })
      }
    })
    return pts
  }
  if(open){
    const left=span(0,3.74,0,3.6),right=span(10.54,l,10.4,r)
    if(m.near){
      for(const [part,i] of [[left,1],[right,3]])edge(m,part,i,w=>{
        const b=level(m,site)
        m.wall(0xb08548,0,b+1.384,.058,w,.221)
        for(let k=-1;k<=1;k++){
          const u=w*.299*k
          m.box(0x68645c,u,soffit-.064,.353,1.104,.12,.351,'t')
          m.lit(()=>m.box(0xffd8a1,u,soffit-.125,.353,.944,.024,.221,'t'))
        }
      })
    }
  }else{
    const ground=span(0,l,0,r)
    edge(m,ground,1,w=>{
      const b=level(m,site)
      m.at(0,b,0,0,()=>{
        display(m,0,.134,.086,w-.841,3.772,{frame:metal,bays:8,door:4,paneColor:0x4a535a,transom:.958,light:0xf0e5d5})
        number(m,.747,2.498,.568,'62')
        for(const x of [-w/2+.272,w/2-.272,-3.388,3.388]){
          ledge(m,limestone,x,2.688,.064,.437,5.819,.421)
        }
        ledge(m,0x37405b,0,4.344,.062,w-1.042,.782,.48)
        ink(m,'УНИВЕРЗИТЕТ УНИОН',-2.693,4.343,.573,5.543,.294,0xece6d5,{font:'narrow',space:.063})
        ink(m,'НИКОЛА ТЕСЛА',2.935,4.343,.574,4.758,.294,0xece6d5,{font:'narrow',space:.073})
        if(m.near){
          for(const s of sides)for(let i=0;i<3;i++){
            m.wall(0x858b87,4.919*s,1.447+.182*i,.573,1.573,.056)
          }
          ledge(m,0xb5b0a6,0,.079,.28,5.833,.157,.813)
        }
      })
    })
  }
  return {at,floor}
}

function curtain(m,w,base,top,rows,n,pattern=0){
  const pitch=w/n,height=(top-base)/rows
  for(let j=0;j<rows;j++){
    const y=base+height*(j+.5)
    for(let k=0;k<n;k++){
      const u=w*((k+.5)/n-.5),c=m.shade(glass,.057)
      windowGlass(m,()=>m.wall(c,u,y,.041,pitch-.191,height-.557))
      if(m.near){
        m.wall(metal,u,y,.072,.067,height-.551)
        m.wall(metal,u,y+.423,.077,pitch-.191,.078)
        if((k+j*4)%9===3)m.wall(0xb1ad9e,u+.243*pitch,y+.711,.11,pitch*.388,.493)
        if(pattern===1&&k%3===0)ledge(m,screen,u-.5*pitch,y,0,.133,height,.202)
      }
    }
    if(m.near)ledge(m,0x91928f,0,y-height*.432,.074,w,.144,.112)
  }
}

function union(m){
  const a=podium(m,'union',22.207,false)
  a.at(1,w=>{
    cornice(m,w,22.207,0xbcbfb6)
    curtain(m,w,a.floor,21.662,5,7)
    if(m.near)for(let k=1;k<9;k++)m.wall(0xa2998e,w*(k/9-.5),a.floor+.046,.066,.021,.349)
  })
  a.at(0,w=>curtain(m,w,a.floor,21.8,5,6))
  const b=podium(m,'offices',41.6,true)
  for(const i of [0,1,2,3])b.at(i,w=>{
    const side=i%2===0
    curtain(m,w,side||i===3?b.floor:22.08,41.033,side||i===3?10:5,side?9:5,1)
    cornice(m,w,41.6,0x818581)
    if(m.near&&i!==1){
      ledge(m,screen,0,b.floor+.058,0,w,.266,.145)
      for(const s of sides)ledge(m,0x899398,s*(w/2-.123),23.155,.018,.249,35.487,.173)
    }
  })
  b.at(2,w=>{
    if(!m.near)return
    const x=7-w/2
    ledge(m,0x554e45,x,b.floor+.041,.031,6.889,.373,.155)
    for(let j=0;j<9;j++)m.wall(0xe4b950,x+.767*(j-4),b.floor+.049,.204,.384,.323)
    number(m,x+3.658,3.217,.04,'64')
  })
}

function meridian(m){
  const top=18.729
  const a=plot(m,site,'meridian',1,top,0x948f82)
  a.face(1,(w,at)=>{
    cornice(m,w,top,0xaaa391)
    ledge(m,0x918579,0,1.621,.009,w,4.145,.117)
    const width=w/3
    for(const [i,col] of [0x5d837d,0xa86e61,0x868973].entries()){
      const x=(i-1)*width
      ledge(m,col,x,11.124,.007,width-.018,14.739,.081)
      for(let j=0;j<5;j++){
        const y=5.154+j*2.883
        for(const s of sides){
          const u=x+s*1.88
          const porch=s>0&&i===2||s<0&&i===1
          pane(m,u,y,porch?2.898:2.41,porch?2.11:1.778,{z:.111,frame:j+i===4?0x956f58:milk,
            count:3,blind:(j+3*i+s)%7===4?.756:0})
          if(porch)balcony(m,u,y-.986,3.315,{panel:j===0||j===4?col:0,rail:metal,glass:j===1||j===4})
          if((j+2*i+s)%5===1)ac(m,u+1.092,y-1.127,.121)
        }
      }
    }
    const x=-7.256
    display(m,x,.107,.151,7.414,2.728,{bays:4,door:0,frame:0x3a3e43,paneColor:0x34424a})
    ledge(m,0x35383d,x,3.131,.154,7.493,.652,.271)
    ink(m,'MERIDIANBET',x,3.136,.46,6.619,.453,0xf5f3e6,{space:.062,slant:.079})
    if(m.near){
      for(let k=0;k<3;k++){
        const u=x-1.245+k*1.864
        m.wall(0x314857,u,1.491,.553,1.316,1.755)
        m.wall(k%2?0x914b56:0x553c68,u,1.236,.569,1.138,1.083)
        m.lit(()=>m.wall(0xbda86a,u,2.161,.592,1.071,.086))
      }
    }
    display(m,1.379,at(1.379),.164,2.623,3.098,{door:1,bays:2,frame:0x6f5a4c})
    number(m,2.943,2.804,.143,'66')
    for(const u of [-1.66,5.371,9.277])pane(m,u,1.681,3.264,2.523,{z:.156,frame:0x5b5245,blind:u>0?.667:.184,top:true,count:3})
  })
  a.back(3,5,7,2.883,5.154)
}

export default function groups(m){
  union(m)
  meridian(m)
  pavement(m,site,-74.736,-35.43,16.651,16.66,8.291,8.786,true)
}
