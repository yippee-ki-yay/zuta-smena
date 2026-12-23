import {plot,sites} from './dorstreet-plots.mjs'
import {sides,ledge,number,pane,cornice,ink,pavement,display,stock,projecting,hip} from './dusan-kit.mjs'
const site=sites.pub
const zinc=0x534e47, cold=0x61605d, pine=0x453328, brass=0xb78c4b

function oldHouse(m){
  const h=4.719
  const a=plot(m,site,'gray',3,h,cold,0x694e3c,9)
  a.face(3,(w,at)=>{
    cornice(m,w,h,0x676057,.294)
    ledge(m,0x7c766c,0,.566,.012,w,1.682,.124)
    ledge(m,0x4a4641,0,1.466,.014,w,.112,.185)
    for(const x of [-4.724,-2.485,2.792,4.956]){
      pane(m,x,2.631,1.157,1.998,{count:2,top:true,frame:0x938d7a,glass:0x423e38})
      pane(m,x,.615,1.091,.563,{z:.168,count:3,frame:0x66625b,glass:0x323331})
      ledge(m,zinc,x,3.747,.019,1.429,.107,.165)
    }
    const entry=.075*w
    display(m,entry,at(entry),.113,1.576,3.55,{door:1,bays:2,frame:pine,transom:.836,light:0})
    number(m,entry+1.108,2.662,.177,'47')
    if(m.near){
      for(const s of sides)m.box(0x554f47,s*(w/2-.107),2.257,.171,.117,4.442,.144)
      streamMarks(m,w)
    }
  })
  a.back(1,1,3,1,2.149)
  hip(m,a.plan,a.base+h-.007,2.661,3,0x67503d)
  const b=plot(m,site,'rear',3,7.441,0xbda387,0x74513f)
  b.back(1,2,4,3.266,1.838)
  b.back(2,2,3,3.266,1.838)
  hip(m,b.plan,b.base+7.431,1.658,1)
  plot(m,site,'wing',3,3.713,0x896e59)
}
function streamMarks(m,w){
  for(let i=0;i<44;i++){
    const x=(m.random()-.5)*(w-.57),y=m.random()*.737+.498
    const size=.032+m.random()*.077
    m.face(0x736c61,[x-size,y,.157],[x+size*.57,y-.027,.157],
      [x+size,y+size*.51,.157],[x-size*.64,y+size*m.random(),.157])
  }
}

function bar(m){
  const a=plot(m,site,'pub',3,3.636,0x635046)
  const b=plot(m,site,'pubSide',3,3.637,0x443b32)
  for(const [j,shell] of [a,b].entries())shell.face(3,(w,at)=>{
    const x=j===0?-.59:.488
    ledge(m,0x262524,0,3.434,.032,w,.691,.172)
    ledge(m,0x876847,0,3.738,.046,w,.066,.259)
    ledge(m,pine,0,.342,.032,w,1.229,.186)
    display(m,x,.531,.165,w-1.566,2.346,{frame:pine,bays:2,paneColor:0x53443a,transom:.574,
      light:0xffb865,art:stock(m,[0x646748,0xb07a35,0x773b22,0xb98a4c,0x7c8746],11,3,.388,0x8a6440,'bar')})
    const u=j===0?1.59:-1.59
    display(m,u,at(u),.151,1.122,2.919,{frame:pine,bays:1,door:0,transom:.514,paneColor:0x353634,light:0xffbe70})
    number(m,u,3.008,.547,j===0?'49':'49а')
    if(j===1){
      ledge(m,0xe1d8be,0,3.385,.199,w-.386,.517,.146)
      ink(m,'PUB 49',0,3.371,.367,w-.996,.357,0x302d27,{lit:false,space:.107})
      projecting(m,1.544,3.318,.749,.908,0x3a3028,()=>{
        ink(m,'49',0,.036,.023,.567,.389,0xe4b96c,{font:'serif'})
        for(const s of sides)m.wall(brass,0,s*.356,.037,.647,.019)
      })
    }else if(m.near){
      ledge(m,pine,0,3.141,.133,w-.126,.279,.812)
      for(const q of [-1.439,0,1.439])m.lit(()=>m.ball(0xffb664,q,2.963,.761,.064,.068,.064,6,3))
      for(const s of sides)m.wall(brass,0,3.455+s*.139,.229,w-.367,.025)
    }
  })
  b.back(1,1,2,1,1.742)
  hip(m,a.plan,a.base+3.626,.903,0,0x6c5543)
  hip(m,b.plan,b.base+3.626,.893,0,0x614c3e)
}

export default function pub(m){
  oldHouse(m)
  bar(m)
  pavement(m,site,-67.28,-45.161,-18.476,-18.365,-10.969,-10.8)
}
