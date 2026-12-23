
import {
  parcel,bays,frameRow,ledge,cornice,rear,pilaster,shops,sash,ink,rail,solid,
  stone,bone,iron,steel,both,pi,cooler,trim,glass,roofRoom
} from './press-kit.mjs'
const centre=[484,-621]
const chalk=0xe8e5dd,alba=0xf1efe8,walnut=0x4b382c, plinth=0x716151
function granite(m,w){
  m.dressed(()=>m.box(plinth,0,2.15,.148,w,6.642,.483,'b'),3)
  if(m.near){
    for(let j=0;j<10;j++)m.wall(0x524636,0,.29+j*.546,.402,w,.036)
    bays(w,Math.ceil(w/1.327),x=>m.wall(0x524636,x,2.685,.411,.033,5.452),0)
  }
  ledge(m,w,5.457,.543,.146,0x5f4836)
  ledge(m,w,5.634,.619,.145,0x9f9586)
}
function gate(m,w){
  m.wall(iron,0,2.418,.452,w,4.808)
  for(const s of both){
    const x=s*w*.245
    m.reflect(()=>m.wall(0x414344,x,2.347,.49,w*.469,4.542))
    if(m.near){
      for(let j=0;j<5;j++){
        const y=.687+j*.624
        m.arch(0x332f2b,x,y,.526,.473,.433,.056,.054,8,.087)
        m.rod(0x443a32,[x,y+.126,.518],[x,y+.126,.571],.121,7,.094,true)
      }
      for(const y of [.417,3.781,4.579])m.box(iron,x,y,.546,w*.445,.119,.059,'b')
      m.box(0xb29960,s*.137,1.344,.621,.053,.638,.065,'b')
    }
  }
  ledge(m,w+.551,4.898,.877,.223,trim)
  if(m.near){
    m.box(0xb2a78f,2.578,2.669,.444,1.446,.79,.094,'b')
    ink(m,'ТРГОВАЧКА',2.578,2.833,.534,1.311,.158,walnut,{font:'narrow',lit:false})
    ink(m,'ШКОЛА',2.578,2.574,.534,1.096,.178,walnut,{font:'narrow',lit:false})
  }
}
function endowment(m,w){
  const c=0x302e2c,font={font:'narrow',lit:false}
  const x=w*.5-2.413
  m.box(chalk,x,15.746,.418,4.994,22.027,.985,'b')
  m.box(chalk,x,25.235,-1.614,4.994,3.08,5.044,'fd')
  m.box(0xafa497,x,26.794,-1.609,5.076,.177,5.076,'d')
  ink(m,'ДОМ',x-.666,25.156,.987,2.823,.663,c,font)
  ink(m,'ТРГОВАЧКЕ ОМЛАДИНЕ',x,24.431,.987,4.338,.31,c,font)
  for(const [j,letter] of [...'ЗАДУЖБИНА'].entries())
    ink(m,letter,x,23.165-j*1.161,.997,.856,1.029,c,{...font,depth:.074,far:true})
  const lines=['НИКОЛЕ И МАРИЈЕ НАУМОВИЋ','ЛЕГАТ КЋЕРИ','ЕВГЕНИЈЕ Н.Д. КИКИ','БЕОГРАДСКОЈ','ТРГОВАЧКОЈ ОМЛАДИНИ']
  lines.forEach((name,i)=>{
    ink(m,name,x,[11.463,10.799,9.945,9.139,8.528][i],.997,4.264,i===2?.527:.38,c,font)
  })
  if(m.near){
    m.box(plinth,x,2.476,.766,4.994,6.368,.458,'b')
    ledge(m,5.018,5.629,1.154,.195,0x9c8e7b,x)
    for(let j=0;j<3;j++)m.box(iron,x+(j-1)*1.417,5.869,.984,.236,.152,.259)
    for(let j=0;j<9;j++)m.wall(0x524737,x,.223+.621*j,1.021,4.972,.036)
  }
}
function baysOfSchool(m,w,n){
  for(let i=0;i<4;i++){
    const y=7.661+i*4.323
    frameRow(m,w,y,n,{height:i===3?2.128:2.337,width:.496,parts:2,frame:walnut,ac:0,blinds:.148,sill:true})
    if(m.near&&i===2)bays(w,n,(x,b)=>{
      m.box(alba,x,y+1.393,.129,b*.654,.194,.319,'b')
      for(let j=-4;j<=4;j++)m.wall(0xb1a899,x+.18*j,y+1.379,.318,.043,.129)
    })
  }
  for(let j=0;j<=n;j++)pilaster(m,w*(j/n-.5),5.674,18.216,.367,chalk,.184)
  ledge(m,w,18.513,.385,.224,alba)
  cornice(m,w,22.841,alba,.553,true)
}
function school(m){
  parcel(m,centre,393520209,[0,2],22.864,chalk,(front,side)=>{
    front((w,g)=>{
      granite(m,w)
      m.at(2.296,0,0,0,()=>baysOfSchool(m,w-4.683,10))
      const x=-w*.5+2.323
      m.box(chalk,x,16.188,.444,4.701,21.206,.966,'b')
      for(let i=0;i<4;i++)sash(m,x,7.67+i*4.327,.973,1.689,2.284,{frame:walnut,blinds:.294})
      sash(m,x,24.03,.971,1.183,.549,{frame:walnut,parts:1,cross:false,sill:false})
      shops(m,w,g,[
        [10,'Maxi Go',0x752e27,bone,'bakery',{depth:.571}],
        [7,'',plinth,bone,'glass',{depth:.58}],[4,'',plinth,bone,'glass',{depth:.564}],
        [6,'Fikatra',0x53483c,bone,'books',{depth:.537}],[11,'Моделина',0x69513c,bone,'fashion',{depth:.532}]
      ],.386,4.479)
      m.at(-.717,g(-.717),.741,0,()=>gate(m,3.711))
      roofRoom(m,w,22.881,.624,6.732,0xe9e6df)
    })
    side(10,0,(w,g)=>{
      granite(m,w)
      m.at(-2.457,0,.159,0,()=>baysOfSchool(m,w-5.233,7))
      endowment(m,w)
      bays(w-4.844,6,(x,b,j)=>{
        const u=x-2.537
        sash(m,u,2.729+g(u),.439,2.161,2.93,{frame:walnut,parts:2,blinds:.166})
        if(m.near)for(let q=-3;q<=3;q++)m.wall(iron,u+q*.242,2.668+g(u),.555,.033,2.866)
      })
    })
    rear(m,side,[[2,3],[3,4],[4,5],[5,6],[7,8],[8,9],[9,10]],4,4.323,7.661)
  })
}
function hilandarska(m){
  parcel(m,centre,393520212,[0,1],22.757,0xa89783,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[6,'',0x554032],[8,'',0x605143],[3,'3',0x544536],[10,'',0x62554a]])
      for(let r=0;r<6;r++){
        const y=5.941+r*2.976
        frameRow(m,w,y,7,{width:.642,height:1.804,parts:3,ac:.17,frame:trim})
        if(r<5)for(const s of both){
          const x=s*6.642
          solid(m,x,y-1.392,9.088,0x968270,.995)
          if(m.near)m.box(0x756958,x,y-.602,.992,8.628,.049,.055)
        }
      }
      for(const s of both)pilaster(m,s*(w*.5-.472),4.364,22.243,.484,0x847560,.256)
      cornice(m,w,22.75,trim,.514)
      roofRoom(m,w,22.806,.636)
    })
    rear(m,side,[[2,3],[3,4]],6,2.976)
  })
}
export default function build(m){school(m);hilandarska(m)}
