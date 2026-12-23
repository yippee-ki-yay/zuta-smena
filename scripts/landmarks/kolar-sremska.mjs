import {lot,bays,rear,ledge,roofRoom,shops,sash,ink,ribbon,cooler,
  iron,stone,trim,glass,bone,steel,both,pi} from './kolar-kit.mjs'
import {relative} from './ground.mjs'

const centre=[-49,-576],ashlar=0xd6cbb7,grey=0x908a80,cream=0xe3d9c6

function artwork(m){
  // Slender welded tubes flare out towards a circular plinth and separate
  // into individual reeds at the top. The plinth follows OSM node 12703647174.
  const x=-1.27,z=-543.86
  m.at(x-centre[0],relative(x,z,...centre),z-centre[1],0,()=>{
    m.drum(0x706f6c,0,-.089,0,2.464,.51,34)
    const n=m.near?56:21
    for(let j=0;j<n;j++){
      const t=j*2*pi/n,colour=m.shade(0xadada6,.118)
      const point=y=>{
        const r=.998+1.351*Math.exp(-y*.664)
        return [r*Math.sin(t),y,r*Math.cos(t)]
      }
      const pts=(m.near?[.141,.479,1.109,1.983,3.179,4.995,7.927]:[.163,1.318,3.79]).concat(11.966+.864*m.random())
      const width=m.near?.041:.086
      for(let i=1;i<pts.length;i++)m.rod(colour,point(pts[i-1]),point(pts[i]),width,m.near?5:4)
      if(m.near&&j%2)for(let i=0;i<4;i++){
        const a=point(7.126+i*1.121+.512*m.random())
        m.rod(0x665c45,a,[a[0],a[1]+.316,a[2]],.066,5)
      }
    }
  })
}
function roundBays(m,w,g,j){
  const left=j<3
  const n=Math.max(2,Math.floor(w/1.961))
  const panel=left?0x4d514a:0x443c37
  const title=['','Кршенковић','','OFFICE','SHOES','OFFICE','SHOES'][j]
  shops(m,w,g,[[1,title,panel,bone,left?'perfume':'fashion',{variant:j%2,sign:{font:'narrow'}}]])
  ledge(m,w+.297,4.115,1.299,.373,iron)
  ribbon(m,0x767876,0,5.442,.264,w,2.334,n*2,steel,0)
  m.wall(0xd3a323,0,5.411,.348,w-.044,1.924)
  ink(m,j%2?'OFFICE':'SHOES',0,5.517,.389,w*.821,.898,0x222324,{lit:false})
  ledge(m,w+.173,6.745,.444,.242,0x8b877d)
  ribbon(m,0x647888,0,9.087,.091,w,4.482,n,steel,.431)
  bays(w,n+1,(x,b)=>m.box(cream,x-b*.5,9.078,.386,.223,4.576,.791,'btd'),0)
  for(let r=0;r<4;r++){
    const y=13.387+3.518*r
    bays(w,n,(x,b)=>{
      sash(m,x,y,.08,b*.617,1.765,{parts:2,frame:0xbdb4a7,sill:false,blinds:.331})
    },.009)
    ledge(m,w+.216,y-1.491,.457,.978,ashlar)
  }
  ledge(m,w+.371,25.644,.694,1.127,cream)
  ribbon(m,0x4a6479,0,29.486,.181,w-.009,6.761,n+1,0xcccfcc,.551)
  ledge(m,w+.212,32.962,.772,.227,trim)
  if(m.near){
    bays(w,n,(x,b)=>{
      m.rod(steel,[x-b*.498,32.971,.616],[x,34.051,1.112],.041,5)
      m.rod(steel,[x+b*.498,32.971,.616],[x,34.051,1.112],.041,5)
    },0)
    m.box(steel,0,34.041,1.114,w+.272,.098,.142,'b')
  }
}
function corner(m){
  lot(m,centre,393255586,[3,6],32.944,ashlar,(_,side)=>{
    for(let i=1;i<7;i++)side(i,i+1,(w,g)=>roundBays(m,w,g,i))
    side(3,4,()=>{
      ink(m,'Fitness',0,7.133,.859,4.898,.698,0x8356b4,{space:.009})
    })
    side(4,5,()=>{
      ink(m,'Suite',.056,7.145,.86,3.943,.726,0x8356b4,{space:.009})
      ink(m,'Zepter',0,11.814,.932,5.451,1.411,0x3b447b,{space:.027})
    })
    rear(m,side,[[0,1],[8,9]],7)
  })
}
function knez(m,id,a,b,first){
  lot(m,centre,id,[a,b],first?30.371:29.186,first?0xd3cbbc:0xc6beb0,(front,side)=>{
    front((w,g)=>{
      if(first)shops(m,w,g,[[6,'',iron],[12,'mts',0xb42e34,bone,'tech'],[4,'1',iron]])
      else shops(m,w,g,[[13,'OFFICE SHOES',0x373434,bone,'fashion',{variant:1}],[5,'3',iron],[4,'',iron]])
      ledge(m,w,4.217,1.312,.482,iron)
      ribbon(m,0x54606b,0,7.655,.133,w,6.562,14,steel,.485)
      bays(w,10,(x,b)=>m.box(cream,x-b*.5,7.684,.406,.199,6.571,.794,'btd'),0)
      ledge(m,w,11.243,.74,.646,stone)
      const n=first?7:8
      for(let r=0;r<5;r++){
        const y=13.049+r*3.458
        bays(w,n,(x,b,j)=>{
          sash(m,x,y,.121,b*.634,1.744,{frame:0x9c9b90,blinds:.324,sill:false})
          if((r*11+j)%17===1)cooler(m,x+.391,y-.938,.237,.743)
        })
        if(!first)ledge(m,w,y+1.792,.194,.193,0x908e85)
      }
      ledge(m,w,first?30.234:29.041,.653,.246,trim)
      roofRoom(m,w,first?30.371:29.186,first?.849:.609,5.148)
    })
    rear(m,side,[[0,1]],7)
  })
}
function timepiece(m){
  lot(m,centre,393255593,[4,6],22.782,0xb0a695,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[9,'',0x35291e],[6,'',iron],[6,'',0x362e2a]])
      ribbon(m,0x53636b,0,6.081,.115,w-.355,3.438,11,steel)
      for(let r=0;r<3;r++){
        const y=9.762+r*3.59
        ribbon(m,0x556773,w*.186,y,.141,w*.584,2.445,6,0x524943)
        ledge(m,w*.612,y+1.584,.271,.311,grey,w*.181)
      }
      m.at(-w*.273,15.099,.149,0,()=>{
        if(m.near){
          for(let i=0;i<12;i++){
            const a=i*pi/6,s=Math.sin(a),c=Math.cos(a)
            m.rod(0x46423a,[s*2.67,c*2.67,.125],[s*4.072,c*4.072,.125],.123,5)
            m.rod(0xe0d9ca,[s*2.849,c*2.849,.267],[s*3.912,c*3.912,.267],.079,5)
          }
          m.arch(stone,0,0,.253,3.548,3.548,.095,.09,31,0,0,2*pi)
          for(const [x,y] of [[-1.62,1.717],[2.07,-1.724]])m.rod(0x76372b,[0,0,.574],[x,y,.574],.119,6)
          m.ball(0x54443c,0,0,.581,.302,.312,.196,7,4)
        }
      })
      ledge(m,w,8.025,.615,.411,grey)
      ribbon(m,0x5e6771,0,21.026,.087,w-.484,1.681,9,0x575652)
      ledge(m,w,22.717,.373,.177,grey)
      roofRoom(m,w,22.782,.674,4.761,grey)
    })
    side(6,7,(w,g)=>shops(m,w,g,[[1,'',iron]]))
    side(7,8,(w,g)=>{
      shops(m,w,g,[[9,'',iron],[8,'',0x524940],[13,'',iron]])
      for(let r=0;r<5;r++)ribbon(m,0x596a72,0,6.118+r*3.536,.138,w-.636,2.331,14,0x5f5d54)
      ledge(m,w,22.667,.522,.193,grey)
    })
    rear(m,side,[[0,1],[1,2]],5)
  })
}
export default function build(m){
  corner(m)
  knez(m,393255585,2,3,true)
  knez(m,393255584,3,4,false)
  timepiece(m)
  artwork(m)
}
