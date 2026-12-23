import {sites,plot} from './spoj-plots.mjs'
import {ledge,pane,ink,metal,milk,range,number,streetPlate,pavement,stock,ac,balcony,sides} from './dusan-kit.mjs'
import {display,entry} from './petar-shop.mjs'
import {recess,menu} from './spoj-details.mjs'
import {boxes} from './drapsin-details.mjs'

const site=sites.idea,skin=0x928f87,ivory=0xd0ccc0,red=0xbb1e2a,frame=0x222930
const glass=0x484b49
function popy(m,x,b){
  const amber=0xf2b54c,green=0x60848b
  ledge(m,0x27719a,x,b+1.269,.053,4.224,4.859,.098)
  display(m,x,b+.234,.125,3.915,2.937,{bays:4,door:3,frame,paneColor:0x715134,
    art:stock(m,[milk,amber,green],11,3,.383,0xa8794e,'cafe')})
  ledge(m,frame,x,b+3.465,.161,4.127,.573,.536)
  if(!m.near)return
  const y=b+3.342
  m.archFill(0x663b28,x,y,.711,.393,.401,13,.452)
  m.arch(green,x,y,.735,.395,.393,.063,.008,22,0,0,2*Math.PI)
  ink(m,'PoPy',x,y+.284,.747,.671,.217,amber,{slant:.067})
  ink(m,'Coffee',x,y-.148,.747,.791,.236,amber,{slant:.067})
  ink(m,'FAMILY',x,y-.361,.747,.539,.09,milk)
  for(const u of [-1.552,-.433,.886]){
    m.rod(metal,[x+u,b+3.11,.397],[x+u,b+2.795,.399],.022,4)
    m.drum(frame,x+u,b+2.776,.399,.168,.117,7,.079)
    m.lit(()=>m.wall(0xfcd48e,x+u,b+2.681,.499,.154,.058))
  }
  menu(m,x-1.451,b+1.564,.614,.612,1.516)
  for(const j of [0,1,2])m.box(0xb1794b,x-.197,b+.469,.669+j*.122,2.076,.068,.101)
  for(const s of sides){
    const u=x-.197+s*.814
    for(const z of [.623,.979])m.box(metal,u,b+.208,z,.067,.512,.069)
    m.box(metal,u,b+.655,.584,.078,.637,.067)
  }
  for(const y of [.72,.913])m.box(0xa86e43,x-.197,b+y,.611,2.046,.138,.055)
}

function market(m,w,at){
  // The long glazed band follows a 90 cm fall. Stage each group of panes
  // separately at the threshold, with a single unbroken horizontal head.
  const start=1.578,width=(w/2-start-.17)/5
  for(let j=0;j<5;j++){
    const x=start+width*(j+.5),b=at(x)
    const art=j===4?null:j%3===0?stock(m,[0x9b533b,0x84a648,0xdec366,0xba833b],14,4,.357,0x75573a):boxes(m,width)
    display(m,x,b,.043,width-.093,3.997-b,{bays:3,frame,paneColor:0x545445,transom:1.034,door:j===4?1:-1,art})
    if(m.near){
      ledge(m,0x272b2d,x,b+.088,.113,width,.311,.367)
      if(j===2)ink(m,'ДОБРО ДОШЛИ',x,3.483,.551,3.469,.284,0xfff4db)
    }
  }
  const door=start+width*4.5
  ledge(m,red,door-1.756,3.522,.316,.965,1.136,1.448)
  if(m.near){
    ink(m,'0-24h',door-1.747,3.198,1.788,.651,.163,milk)
    ink(m,'IDEA',door+.341,3.712,.577,2.361,.526,0xfafcf5,{slant:.083})
    ink(m,'ДОРЋОЛ',door+.348,3.274,.576,2.202,.281,milk,{font:'book',slant:.216})
    ledge(m,frame,door+.273,4.085,.127,3.164,.107,1.129)
  }
  const b=at(0)
  entry(m,-.09,b,2.149,3.634,0x56524f)
  number(m,1.331,b+2.67,.202,'40')
  for(let j=0;j<4;j++){
    const x=-w/2+2.926+j*5.426,b=at(x)
    display(m,x,b,.072,5.214,3.678-b,{door:j===3?2:-1,bays:4,frame,paneColor:glass,
      art:j%2===0?stock(m,[0x5b6343,0x793b32,0x56382b,0x645a43],15,4,.34,0xaa865d,'bar'):boxes(m,5.08)})
    ledge(m,frame,x,3.832,.039,5.442,.314,.419)
  }
  streetPlate(m,w/2-.761,4.634,.561,'ЦАРА ДУШАНА')
}

export default function idea(m){
  const a=plot(m,site,'idea',1,21.912,skin)
  a.face(1,(w,at)=>{
    ledge(m,0x69655f,0,4.138,.012,w,.196,.289)
    ledge(m,0x75716b,0,21.779,.002,w,.337,.448)
    // Each of the three stair cores has paired concrete balconies, a run
    // of thin French rails and an individually enclosed bay.
    for(let i=0;i<3;i++){
      const u=(i-1)*w/3
      for(let j=0;j<6;j++){
        const b=4.379+j*2.881
        for(const s of sides){
          const x=u+5.85*s
          pane(m,x,b+1.257,2.667,2.216,{frame:ivory,blind:[.22,.064,.873,.119,.483][(i+3+j+s)%5],count:3})
          if(m.near)balcony(m,x,b,2.787,{d:.344,sill:0x807b6e,rail:0x4a4946})
          if((j+3*i+s)%4===1)ac(m,x-s*1.432,b+1.634,.263)
        }
        const close=(i+3*j)%8===1
        if(close){
          pane(m,u,b+1.251,5.285,2.124,{frame:ivory,count:5})
          balcony(m,u,b,6.817,{d:.937,panel:0xaaa79e,glass:true,rail:ivory})
        }else for(const s of sides)recess(m,u+1.862*s,b,3.691,2.872,0x9e998e,
          {d:.957,blind:j===1?.511:.073,bars:(i+s+j)%4===1,rail:0x55514d})
        if(m.near)for(const s of sides)ledge(m,0x9c988e,u+s*3.85,b+1.376,.022,.261,2.866,.233)
      }
    }
    market(m,w,at)
  })
  a.face(0,(w,at)=>{
    ledge(m,0x827d75,0,4.138,.034,w,.184,.297)
    for(let j=0;j<6;j++){
      const b=4.379+2.881*j
      recess(m,-4.419,b,4.514,2.89,0x979286,{blind:j%2?.761:.084,d:.657})
      for(const x of [.273,4.479])pane(m,x,b+1.481,2.124,1.559,{count:3,blind:j%3?.156:.52})
    }
    display(m,-2.229,at(-2.229),.057,8.814,3.921-at(-2.229),
      {bays:6,frame,paneColor:glass,transom:.989,art:boxes(m,8.627)})
    streetPlate(m,-5.848,4.385,.765,'КРАЉА ПЕТРА')
    popy(m,4.519,at(4.519))
  })
  a.back(2,5,4,2.883,8.617)
  a.back(3,6,15,2.883,5.823)
  pavement(m,site,-366.728,-320.175,15.242,15.651,6.747,6.819,true)
}
