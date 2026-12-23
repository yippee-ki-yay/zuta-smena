
import {
  parcel,cutback,pressFootings,bays,rear,ledge,cornice,pitched,pilaster,crown,shops,portal,interior,sash,
  ink,rail,bow,trim,steel,both,stone,bone,iron,glass,cooler,notices
} from './press-kit.mjs'
const centre=[301,-658]

function lamp(m,x,y,z){
  if(!m.near)return
  m.rod(iron,[x,y+.227,z],[x,y+.242,z+.479],.036,5)
  m.rod(iron,[x,y-.321,z],[x,y-.136,z+.479],.034,5)
  m.drum(iron,x,y+.294,z+.458,.217,.126,6,.111)
  m.lit(()=>m.drum(0xf8cf91,x,y+.023,z+.458,.123,.404,6,.176))
  m.drum(iron,x,y-.194,z+.458,.131,.069,6,.141)
}

function metropolis(m){
  const tan=0xbaac96, sandy=0xc7baa6
  parcel(m,centre,393068158,[0,1],23.695,tan,(front,side)=>{
    front((w,g)=>{
      bays(w,9,(x,b,i)=>{
        const gate=i===4, span=gate?3.843:2.515
        const ground=g(x,.451), h=(gate?3.489:2.942)-ground
        m.at(x,ground,0,0,()=>{
          if(i===2||i===6){
            m.box(0x766c5c,0,h*.51,.164,2.276,h*1.037,.34,'b')
            m.wall(0xb7b2a3,0,h*.507,.365,1.976,h*.857)
            m.box(0x988975,0,h+.24,.229,2.68,.273,.532,'b')
            if(i===2)notices(m,0,1.819,.488,1.256,1.622,0x442428,'METROPOLIS')
            if(i===6)notices(m,0,1.711,.457,1.034,1.589,0x233f5d,'ATM')
          }else{
            m.reflect(()=>m.archFill(gate?0x282320:glass,0,h,.458,span*.5,gate?1.596:1.132,12))
            if(m.near){
              m.arch(0x51483d,0,h,.519,span*.5,gate?1.596:1.132,.113,.513,14,h+.381)
              m.box(iron,0,h-.022,.436,span,.09,.166,'b')
              for(const s of both)m.rod(iron,[0,h,.478],[s*span*.362,h+(gate?1.122:.817),.478],.034,5)
            }
            if(i%2===1||gate)portal(m,span-.012,h,.561,gate?0x3d3226:iron)
            else interior(m,span-.031,h,.463,i,i>4?'bank':'cafe')
          }
        })
        for(let r=0;r<4;r++){
          const y=7.316+3.639*r
          sash(m,x,y,.066,2.167,2.522,{frame:stone,parts:3,blinds:.14})
          if(!r)rail(m,x,y-1.434,.061,2.761,iron,1.142,.741)
          if(r===1&&m.near){
            m.box(0x776650,x,y-1.478,.137,.342,.277,.277,'b')
            for(const s of both)m.rod(0x8d7d66,[x+s*.543,y-1.534,.137],[x+s*.498,y-1.486,.492],.157,6,.076)
          }
          if(r===2&&m.near){
            m.rod(0x85765f,[x,y+1.862,.026],[x,y+1.862,.129],.347,12,.323,true)
            m.rod(0xcebfaa,[x,y+1.862,.114],[x,y+1.862,.161],.21,8,.217,true)
          }
        }
        sash(m,x,21.688,.081,2.018,1.817,{frame:0x887663,parts:2})
        if(i>0)pilaster(m,x-b*.5,5.677,19.117,.511,sandy,.406)
      },.47)
      for(const s of both)lamp(m,s*2.46,3.799,.171)
      ledge(m,w,19.343,.807,.473,sandy)
      cornice(m,w,23.711,trim,.631)
      ink(m,'МУЗИЧКА КУЋА МЕТРОПОЛИС',-10.336,4.874,.628,13.653,.571,0xba3934,{font:'narrow'})
      ink(m,'HALKBANK',10.165,4.988,.555,6.412,.545,0x196288)
      if(m.near)for(const s of both){
        const x=s*15.746
        m.box(0x1a465e,x,4.725,.648,.096,1.168,1.242)
        for(let j=-1;j<2;j++)m.box(0xc8dfe7,x,4.667,.653+j*.244,.134,.663,.093)
      }
      ink(m,'21',2.617,2.707,.167,.447,.29,bone,{lit:false})
    })
    rear(m,side,[[3,4],[5,6],[6,7],[7,8],[8,9]],5,3.739,6.861)
  })
}
function parish(m){
  const stoneBase=0x998f80, limestone=0xdfd4c0, masonry=0xcfc2ae
  parcel(m,centre,794688668,[11,13],10.967,masonry,(front,side)=>{
    front((w,g)=>{
      m.box(stoneBase,0,2.126,.043,w,5.491,.141,'b')
      m.box(0x686155,0,.317,.131,w,1.393,.239,'b')
      for(let j=0;j<9;j++)ledge(m,w,.976+j*.44,.169,.038,0x63594c)
      const h=g(0)
      m.at(0,h,0,0,()=>{
        const head=3.483-h
        m.reflect(()=>m.archFill(0x342f29,0,head,.276,1.654,1.136,12,head+.136))
        m.arch(0xbdb39e,0,head,.409,1.676,1.176,.184,.198,14,head+.412)
        for(const s of both){
          m.box(0x595346,s*.778,head*.478,.376,1.505,head,.151,'b')
          if(m.near){
            m.wall(0x383d3a,s*.778,head*.535,.478,1.062,head*.492)
            for(let k=-2;k<=2;k++)m.wall(0x807664,s*.778+.177*k,head*.531,.516,.043,head*.508)
            m.wall(0x736955,s*.778,.442,.491,1.163,.566)
            m.box(0xb89454,s*.176,1.304,.541,.041,.504,.057)
            crown(m,s*.778,head-.335,.477,1.429,.348,trim)
          }
          lamp(m,s*2.459,3.43-h,.274)
        }
      })
      for(const s of both){
        sash(m,4.126*s,2.814,.228,2.479,3.211,{parts:2,frame:0x6b6059,blinds:1})
        for(let j=0;j<7;j++)m.wall(0x3c372f,s*4.126+.362*(j-3),2.868,.376,.036,3.08)
        pilaster(m,s*5.923,.236,9.817,.543,limestone,.323)
        pilaster(m,s*2.704,4.694,9.96,.387,limestone,.372)
      }
      ledge(m,w,4.942,.586,.269,limestone)
      // The oriel stands over the paired door leaves.
      const ledges=[[-2.369,-.041],[-2.369,.129],[-1.604,1.103],[1.604,1.103],[2.369,.129],[2.369,-.041]]
      m.plan(0xbcae97,ledges,4.822,9.941)
      for(let i=1;i<4;i++){
        const [ax,az]=ledges[i],[bx,bz]=ledges[i+1]
        m.at((ax+bx)/2,0,(az+bz)/2,Math.atan2(bz-az,bx-ax),()=>{
          const len=Math.hypot(ax-bx,az-bz)
          sash(m,0,7.49,.081,len-.22,3.521,{parts:i===2?3:1,frame:trim})
          ledge(m,len,5.395,.267,.191,limestone)
          ledge(m,len,9.509,.239,.269,limestone)
        })
      }
      for(const s of both){
        const x=s*4.176
        sash(m,x,7.248,.069,2.048,2.738,{frame:trim})
        m.reflect(()=>m.archFill(glass,x,8.611,.115,1.014,.866,10))
        m.arch(limestone,x,8.611,.269,1.05,.91,.179,.27,12,2.863)
        if(m.near){
          for(let j=0;j<7;j++)m.arch(0x8d816d,x+(j-3)*.281,5.356,.223,.099,.186,.038,.051,5,.191)
          m.box(limestone,x,9.532,.192,.476,.363,.591)
        }
      }
      m.box(0x4f493e,2.513,2.281,.233,.826,.584,.084)
      ink(m,'Sveti Petar',2.513,2.342,.291,.753,.11,0xdfc18c,{font:'serif',lit:false})
      cornice(m,w,10.969,limestone,.635,true)
      pitched(m,w,11.105,5.196,0x815648,2.043)
    })
    m.box(0xd4c6a9,311,12.741,-676.542,13.966,4.006,19.448,'d')
    m.gable(0xd3c4af,311,14.721,-666.6,14.291,4.006,19.984,0x875340)
    m.box(0x493e2f,311,19.336,-666.963,.143,2.169,.134)
    m.box(0x493e2f,311,19.638,-666.963,1.103,.144,.134)
    rear(m,side,[[8,9],[9,10],[16,17],[19,20]],2,4.068,3.418)
  },2)
}
function institute(m){
  const beige=0xc9bca8, ash=0xaba18f
  cutback(m,centre,393068163,[0,1],24.689,beige,5.578,()=>pressFootings[393068163],(front,side)=>{
    front((w,g)=>{
      m.at(-1.684,0,0,0,()=>shops(m,w-3.413,g,[
        [7,'Службени гласник',0x704339,bone,'books',{sign:{font:'serif'}}],
        [7,'Pub No25',0x413225,0xffe2a6,'glass',{awning:0x463e36,length:1.227}],
        [5,'ИМПП',0x595249,stone,'glass']
      ],0,4.439))
      ledge(m,w,5.687,.406,.246,ash)
      for(let j=0;j<5;j++){
        const y=7.581+3.693*j
        bays(w,6,(x,b,i)=>{
          sash(m,x,y,.072,2.237,j<3?2.472:1.853,{parts:j<3?3:2,frame:0x897765,blinds:.32})
          if(!j)crown(m,x,y+1.315,.14,2.783,.584,stone,i===1||i===4)
          if(j===1||j===2)ledge(m,2.499,y-1.287,.217,.245,trim,x)
        })
      }
      for(const s of both){
        pilaster(m,s*(w*.5-.391),5.462,16.563,.746,ash,.373,4)
        pilaster(m,s*3.615,5.462,16.563,.509,ash,.345,3)
      }
      bow(m,0,5.984,.1,5.864,true)
      cornice(m,w,16.964,ash,.645,true)
      cornice(m,w,24.689,trim,.493)
      if(m.near){
        m.rod(steel,[0,7.769,.699],[0,10.958,2.177],.044,6)
        for(let j=0;j<3;j++)m.box([0xa72b28,0x304b72,bone][j],-.628,10.497-j*.296,2.214,1.295,.294,.046)
      }
    })
    rear(m,side,[[2,3],[3,4]],5,3.693,7.581)
    side(1,2,w=>{
      if(m.near)for(let j=0;j<11;j++)m.wall(0x997e66,0,j*1.129+8.088,.079,w,.033)
      ledge(m,w,24.679,.283,.22,ash)
    })
  })
}
export default function build(m){metropolis(m);parish(m);institute(m)}
