import {sites,plot} from './spoj-plots.mjs'
import {edge} from './istok-kit.mjs'
import {ledge,pane,number,streetPlate,range,stock,pavement,cornice,windowGlass,ac,balcony,ink,milk,sides} from './dusan-kit.mjs'
import {display,entry} from './petar-shop.mjs'
import {shop,shutter} from './drapsin-details.mjs'
import {recess} from './spoj-details.mjs'

const site=sites.house
const ivory=0xe1ddd3,grey=0xb9b5a9,glass=0x667277,frame=0x414748,bronze=0x776652
const cap=12.461,step=3.177,terrace=cap+3*step

function historic(m,x,w,b,n,door=false){
  ledge(m,ivory,x,4.111,.019,w,9.165,.13)
  ledge(m,grey,x,4.441,.036,w,.147,.318)
  ledge(m,0xbfb8ac,x,8.347,.027,w,.191,.324)
  ledge(m,ivory,x,8.594,.023,w,.238,.547)
  ledge(m,0x84847a,x,8.761,.037,w,.099,.556)
  if(m.near)range(18,.645,8.14,y=>m.wall(0xbeb9b0,x,y,.159,w,.018))
  for(let j=0;j<n;j++){
    const d=w/n,u=x+d*(j-(n-1)/2)
    pane(m,u,6.274,Math.min(1.582,d*.594),2.363,{top:true,frame:grey,z:.194})
    if(m.near){
      for(const s of sides)ledge(m,ivory,u+s*d*.439,6.339,.139,.267,3.287,.152)
      ledge(m,grey,u,7.671,.127,Math.min(2.184,d-.264),.209,.231)
      ledge(m,milk,u,7.802,.139,Math.min(2.293,d-.205),.066,.27)
      ledge(m,ivory,u,4.917,.139,Math.min(2.183,d-.264),.111,.241)
    }
    display(m,u,b,.169,Math.min(2.049,d*.738),3.415-b,{frame:bronze,bays:2,paneColor:0x786c5c,door:door&&j===0?0:-1,transom:.759})
    if(m.near)for(let k=0;k<4;k++)m.wall(0xc9bfa9,u,3.418+k*.097,.177,.254+k*.089,.036)
  }
  for(const s of sides)ledge(m,ivory,x+s*(w/2-.181),6.32,.146,.337,3.495,.281)
}

// The new wing 'floats' on a dark glass level above the retained fabric.
// Model the square overhung corner independently of the chamfer at grade.
function screen(m,w,wide,n,side=false){
  const pitch=w/n
  ledge(m,0x51524f,0,cap-.23,-.092,w,.417,.54)
  for(let row=0;row<3;row++){
    const b=cap+row*step
    for(let j=0;j<n;j++){
      const x=(j+.5)*pitch-w/2
      pane(m,x,b+1.523,pitch-.171,2.862,{frame:grey,glass,count:3,sill:false})
      if(m.near){
        const covered=(j+row)%3!==1
        m.wall(0x9ca49e,x,b+.522,.449,pitch-.179,.873)
        m.wall(0x88938c,x,b+.985,.479,pitch-.076,.053)
        if(covered)range(wide?12:8,x-pitch*.423,x+pitch*.423,u=>{
          const col=side?0xe5dfd3:0xe0d8c7
          m.face(col,[u-.038,b+.101,.662],[u+.038,b+.101,.526],[u+.038,b+3.105,.526],[u-.038,b+3.105,.662])
          m.wall(0xeee8dc,u-.04,b+1.594,.666,.043,3.002)
        })
        else range(4,x-pitch*.332,x+pitch*.332,u=>m.wall(0x626e49,u,b+.204,.477,pitch*.175,.239+m.random()*.221))
        ledge(m,ivory,x+pitch/2-.113,b+1.579,.036,.21,step,.587)
      }
    }
    ledge(m,ivory,0,b,.031,w,.129,.673)
  }
  ledge(m,ivory,0,terrace,.014,w,.213,.696)
  for(let j=0;j<n*3;j++)ledge(m,m.shade(0x696e48,.14),w*((j+.5)/(n*3)-.5),terrace+.28,.028,w/(n*3),.416,.477)
}

function upper(m,a){
  m.at(291.5-site[0],a.base,-1269.2-site[1],.645,()=>{
    const band=[[-248.268,32.632],[-248.272,13.362],[-220.595,13.53],[-220.627,24.482],[-232.494,24.381],[-232.464,32.633]]
    m.plan(0x9a988d,band,cap-.384,terrace,0x858580)
    // MeshBook.plan leaves the underside open. Close the soffit above
    // the chamfer and up the return where the screen overhangs the wall.
    const under=band.map(([x,z])=>[x,cap-.385,z])
    for(const i of [0,1,2,5])m.tri(0x605e59,under[4],under[i],under[(i+1)%6])
    for(const i of [0,1])edge(m,band,i,w=>screen(m,w,i===1,i===0?5:7,i===0))
    for(const i of [2,3,4,5])edge(m,band,i,w=>{
      range(Math.ceil(w/4),-w*.362,w*.362,x=>{
        for(let k=0;k<3;k++)pane(m,x,cap+1.64+step*k,2.18,2.318,{frame,glass})
      })
    })
    const roof=[[-245.03,30.057],[-245.03,16.372],[-223.022,16.391],[-223.013,22.512],[-234.334,22.504],[-234.339,30.066]]
    m.plan(0x575c5d,roof,terrace,terrace+3.127,0x898682)
    for(let i=0;i<6;i++)edge(m,roof,i,w=>{
      const n=Math.ceil(w/2.288)
      range(n,-w*.5+w/(2*n),w*.5-w/(2*n),x=>{
        pane(m,x,terrace+1.581,w/n-.48,2.841,{frame:bronze,count:1,sill:false})
        ledge(m,grey,x-w/(2*n)+.051,terrace+1.638,.01,.103,2.979,.135)
      })
    })
  })
}

export default function house(m){
  const a=plot(m,site,'house',3,cap-.286,0x9d9e99,0x777875,2)
  for(const i of [0,2,3,4,6])a.face(i,(w,at)=>{
    const n=Math.ceil(w/1.488)
    range(n,-w/2+w/(2*n),w/2-w/(2*n),x=>{
      windowGlass(m,()=>m.wall(m.shade(glass,.124),x,10.51,.051,w/n-.054,3.586))
    })
    if(i===6||i===0){
      const l=i===6?-w/2+9.478:-w/2,r=i===6?w/2:w/2-10.146
      const x=(l+r)/2
      historic(m,x,r-l,at(x),i===6?4:5)
      const u=i===6?(l-w/2)/2:(r+w/2)/2,width=i===6?9.478:10.146
      ledge(m,grey,u,4.561,.021,width,9.864,.097)
      display(m,u,at(u),.144,width-.381,3.693,{bays:5,door:1,frame})
      for(let j=0;j<3;j++){
        const v=u+(i===6?1.101:-1.128),b=4.161+j*2.699
        pane(m,u,b+1.181,width-.461,2.582,{frame,count:6,z:.137})
        balcony(m,v,b,width-.314-2.366,{sill:0xccc9bf,rail:0x828984,d:1.24,panel:0x98a3a2,z:.134})
      }
    }else historic(m,0,w,at(0),i===3?1:2,i===2||i===3)
    if(i===2)number(m,.728,2.43,.198,'18')
    if(i===4)streetPlate(m,1.029,3.961,.183,'ЦАРА ДУШАНА')
  })
  upper(m,a)
  a.back(8,2,4,3.174,6.02)
  a.back(16,2,4,3.174,6.02)

  const b=plot(m,site,'cira',1,22.176,0x999a96)
  b.face(1,(w,at)=>{
    cornice(m,w,22.186,0x9b9489,.357)
    ledge(m,0x74716b,0,3.908,.021,w,.481,.253)
    for(let j=0;j<5;j++){
      const y=4.103+3.546*j
      for(const s of sides){
        pane(m,s*2.478,y+1.377,3.312,1.622,{frame:j===2||j===4?0x71645a:milk,count:4,blind:(j+2+s)%3?.286:.784})
        ledge(m,j%3===0?0x967c72:0xafa496,s*2.477,y+.071,.022,4.681,.754,.103)
        recess(m,s*6.607,y,3.793,3.549,0x948f86,{rail:0x5e5a53,d:.521,blind:j===2?.791:.089})
      }
      ac(m,j%2?.387:-.387,y+.608)
    }
    const x=5.764
    shop(m,x,at(x),5.25,'Ćirin izbor',0x637337,stock(m,[0xc1915a,0xbc8143,0xe3d0a3,0x788446],14,4,.387),
      {door:0,bays:4,frame:0x6a583b,text:0xf5f1d9,sign:.74,letters:.428,font:'serif'})
    ink(m,'ZDRAVA HRANA',x,at(x)+2.362,.536,2.241,.157,milk)
    entry(m,1.108,at(1.108),2.202,3.284)
    number(m,2.563,2.442,.128,'48')
    shutter(m,-1.783,at(-1.783),2.972,3.122)
    shop(m,-5.959,at(-5.959),4.795,'UNILAB',0x19788a,null,{bays:4,door:1,frame,sign:.615,letters:.336})
    if(m.near)for(let i=0;i<3;i++)m.wall(0xb2ccc2,-5.959,.722+i*.175,.541,4.389,.073)
  })
  b.back(3,5,5,3.546,5.639)
  pavement(m,site,-245.69,-199.175,13.46,13.839,6.756,6.864)
}
