import {sites} from './dusan-plots.mjs'
import {house,ink,metal,milk,pi,range,sides,cornice,ledge,pane,number,streetPlate,
  balcony,ac,display,stock,projecting,pavement} from './dusan-kit.mjs'
import {oldRow} from './dusan-pediment.mjs'
const site=sites.planet
const plaster=0xb8aa9a, green=0x498372, iron=0x424342, amber=0xf08834

function wheel(m,x,y,z,r){
  const p=(a,rad)=>[x+Math.cos(a)*rad,y+Math.sin(a)*rad,z]
  for(let i=0;i<18;i++){
    const a=i*pi/9,b=a+pi/9
    m.face(0x242526,p(a,r),p(b,r),p(b,r-.055),p(a,r-.055))
    if(i%3===0)m.rod(0x9c9d9a,[x,y,z],p(a,r-.034),.008,3)
  }
}

function bicycle(m,x,y,z,color){
  const pt=(u,v)=>[x+u,y+v,z]
  const a=pt(-.542,.354),b=pt(.542,.354)
  const c=pt(-.074,.361),d=pt(-.193,.861),f=pt(.329,.858)
  wheel(m,...a,.353)
  wheel(m,...b,.353)
  for(const [u,v] of [[a,c],[d,a],[d,c],[f,d],[f,c],[f,b]])
    m.rod(color,u,v,.025,5)
  m.rod(0xbab9af,d,pt(-.222,.979),.023,4)
  m.box(0x292628,x-.226,y+.983,z,.206,.055,.067)
  m.rod(0xbab9af,f,pt(.307,1.013),.023,4)
  m.rod(0x282628,pt(.301,1.01),pt(.444,1.056),.021,4)
}

function bikeShop(m,x){
  ledge(m,0x373941,x,1.69,.038,9.386,3.661,.123)
  for(const [i,s] of sides.entries()){
    const u=x+s*2.296
    display(m,u,.286,.148,4.162,2.602,{frame:0x202230,bays:3,door:i===0?0:-1,
      paneColor:i===0?0x42505a:0x65727a,transom:.62,light:0xfff2d6})
    ledge(m,0x252732,u,3.189,.157,4.604,.63,.284)
    ink(m,'PLANET',u-.699,3.189,.488,2.293,.369,amber,{space:.012,depth:.038,stretch:true})
    ink(m,'BIKE',u+1.212,3.189,.488,1.301,.369,0xf7f1e6,{space:.014,depth:.038,stretch:true})
    if(m.near)bicycle(m,u+(i?-.431:.393),.531,.624,i===0?amber:0xb8b7a4)
  }
  ledge(m,0xa77966,x,.295,.108,9.327,.105,.477)
}

function cornerBakery(m,x,w,h=0){
  ledge(m,0x925e44,x,.091,.044,w,.767,.186)
  display(m,x,.247+h,.049,w-.295,2.714-h,{frame:0x423e38,paneColor:0x6f6156,
    bays:3,door:0,transom:.628,art:stock(m,[0xd09a51,0xd9b06f,0xe6caa0,0x9f6c3b],13,3,.398,0x735846,'bread'),
    light:0xffc476})
  ledge(m,0x524b46,x,3.142,.057,w,.449,.341)
  ink(m,'ПЕКАРА СТУБ',x,3.153,.423,w-.416,.254,0xffe7cb,{font:'book',space:.101})
}

function upstairs(m,w){
  const bays=[-13.819,-9.552,-5.441,-1.376,1.979,5.122,9.515,13.551]
  for(let level=0;level<5;level++){
    const y=5.082+level*2.926
    for(const [k,x] of bays.entries()){
      const porch=k===0||k===2
      pane(m,x,y-(porch?.206:0),porch?2.981:k===3?1.677:2.156,porch?2.27:1.687,
        {count:porch?4:k===5?2:3,frame:k===3?0x978d81:milk,
          blind:(level+k*3)%7===0?.638:(level+k)%5===2?.318:0,blindColor:0xc7a478})
      if(porch){
        const enclosed=k===0&&[0,1,2,4].includes(level)||k===2&&level===0
        const color=k===0&&level===1?0x89a757:green
        balcony(m,x,y-1.181,3.107,{sill:0x837b72,rail:enclosed?iron:0x373936,
          panel:enclosed&&level>0?color:0,glass:enclosed,d:1.058})
        if(!enclosed&&m.near){
          ledge(m,0x704833,x-.441,y-.293,1.097,.729,.144,.151)
          ledge(m,0x485b39,x-.441,y-.163,1.121,.65,.119,.086)
        }
      }
      if((level*5+k)%9===2)ac(m,x+1.28,y-.837,.073)
    }
  }
  if(m.near){
    for(const x of [-11.911,-7.33,3.48,11.844])m.wall(0x908274,x,10.902,.031,.027,14.884)
    for(const x of [-1,1])m.box(0x76746b,x*(w/2-.095),9.018,.136,.118,18.012,.095)
  }
}

function bikes(m){
  const top=18.693
  const a=house(m,site,'bike',3,top,plaster)
  a.face(3,(w,at)=>{
    cornice(m,w,top,0xada397,.194)
    ledge(m,0x88796a,0,3.584,.024,w,.129,.277)
    upstairs(m,w)
    cornerBakery(m,-w/2+2.129,4.124)
    bikeShop(m,-6.715)
    display(m,2.494,.137,.063,8.009,2.611,{door:1,bays:5,paneColor:0x43494b,
      art:stock(m,[0xd7aa46,0x7b9a70,0xe4c3a2,0xb7412b,0xe2dfc6],23,4,.352,0x9b7665)})
    ledge(m,0xedd5a3,2.496,3.064,.026,8.293,.646,.312)
    ink(m,'SUNCE',2.608,3.065,.365,3.722,.46,0xc7372d,{slant:.12})
    if(m.near)m.wall(0xea951d,2.547,2.668,.392,8.286,.083)
    display(m,9.99,at(9.99),.044,2.694,3.152,{bays:2,door:1,frame:0x493f39})
    number(m,11.557,2.662,.109,'55а')
    number(m,-11.386,2.616,.573,'55')
    for(const x of [7.773,13.613])pane(m,x,1.824,x>10?3.244:1.573,2.581,{frame:0x5f6360,top:true,blind:.874,blindColor:0x938c7d})
    streetPlate(m,-14.982,3.954,.08,'ЦАРА ДУШАНА')
  })
  a.face(0,(w,at)=>{
    cornice(m,w,top,0xb1a595)
    cornerBakery(m,w/2-2.177,4.323,.033)
    display(m,-2.12,at(-2.12),.034,4.517,3.066,{door:0,bays:3,frame:0x575651,paneColor:0x4c5250})
    if(m.near)for(const s of sides)m.wall(0x90857a,s*4.543,10.924,.023,.067,15)
    for(let i=0;i<5;i++){
      const y=5.08+i*2.926
      pane(m,2.884,y-.18,2.335,2.33,{count:3,blind:i===3?.278:0})
      balcony(m,2.835,y-1.175,2.661,{rail:iron,panel:i===1||i===4?green:0,glass:i===1||i===4})
      pane(m,-2.751,y,2.033,1.68,{count:3,frame:i%2?milk:0xab9b86})
      if(i%2===0)ac(m,.644,y-.581,.122)
    }
  })
  a.back(1,5,7,2.926,5.082)
}

function panino(m){
  const a=house(m,site,'stub',0,15.63,0xccc6bb)
  a.face(0,(w,at)=>{
    cornice(m,w,15.63)
    display(m,-1.644,at(-1.644),.022,2.021,2.89,{door:0,bays:2})
    pane(m,1.286,1.617,2.681,2.136,{count:3,blind:.733})
    for(let i=0;i<4;i++)for(const s of sides)pane(m,1.557*s,4.963+2.886*i,1.811,1.648,{count:3})
  })
  const b=house(m,site,'panino',0,18.367,0xb6af9e)
  b.face(0,(w,at)=>{
    cornice(m,w,18.367,0xe8e2d0)
    ledge(m,0xb6aa93,0,3.218,.039,w,.187,.244)
    display(m,3.746,at(3.746),.051,6.6,2.611,{door:0,bays:4,frame:0x8c3a2f,
      art:stock(m,[0x904725,0xbda768,0xb04526,0xe3d2ad],14,2,.46,0x857154,'bread')})
    ledge(m,0xf2e6d4,3.823,2.88,.051,6.854,.593,.51)
    ink(m,'Paninoteca',3.831,2.929,.588,4.167,.413,0xc94a30,{font:'serif',slant:.148})
    projecting(m,6.852,2.877,.641,.574,0xf2e6d4,()=>{
      ink(m,'P',0,.013,.026,.47,.405,0xc94a30,{font:'serif',slant:.162})
    })
    display(m,-1.139,at(-1.139),.023,2.069,2.699,{door:1,bays:2})
    number(m,-2.443,2.158,.036,'32')
    for(let i=0;i<5;i++){
      const y=4.585+2.94*i
      range(5,-6.846,6.846,(x,j)=>{
        pane(m,x,y,2.353,1.628,{count:3,blind:(i*4+j)%8===2?.66:0,blindColor:0xb1a895})
        if(j===1||j===4)balcony(m,x,y-.952,2.674,{rail:iron,panel:0x978d7c})
      })
    }
    pane(m,-5.54,1.053,4.296,2.141,{count:4,frame:iron,top:true,blind:.792})
  })
  b.back(2,5,4,2.94,4.585)
}

export default function planet(m){
  bikes(m)
  panino(m)
  oldRow(m)
  pavement(m,site,11.22,79.683,-15.191,-15.083,-10.833,-10.787)
}
