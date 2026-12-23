// Studentski trg 5 and 7. Kolarac has a lower arcade, three upper
// bays between broad piers, flanking triforia and the stepped attic.
import {section,range,both,ink,mould,sash,crown,retail,balcony,tympanum,door,glassPanel,address,iron,zinc,brass,light,pi} from './vasina-kit.mjs'
const rose=0xd4baa7,base=0xa49a8b,cream=0xe5dacc,dark=0x44382e
function hall(F){
  const {m,w,l,r,h,y,b}=F
  const pitch=(w-1.164)/5
  m.dressed(()=>mould(m,0,(b+9.236)/2,-.343,w,9.236-b,.607,base),2)
  mould(m,0,4.524,.074,w,.238,.688,0xb5a996)
  // Warm recessed shop display cases flank the three hall doors.
  for(const j of [-2,-1,0,1,2]){
    const x=j*pitch,a=y(x),outer=Math.abs(j)===2
    if(!outer){
      const w1=3.491
      mould(m,x,2.166,.311,w1,4.716,.095,0x433c34)
      door(m,x,a+.122,.451,2.984,3.411-a,dark,0x282b2d,true)
      m.wall(0x453d36,x,3.759,.483,3.381,.695)
      if(!j){
        ink(m,'КОЛАРАЦ',x,3.771,.537,2.831,.318,0xf3d593,{font:'serif',space:.154,lit:true})
      }else if(m.near){
        const sign=j<0?'ВЕЛИКА САЛА':'УЛАЗ'
        ink(m,sign,x,3.771,.537,2.834,.173,0xdabb7b,{font:'book',lit:false})
        for(const d of both){
          const col=(d>0)===(j>0)?0x90362d:0x454036
          mould(m,x+d*.769,1.896,.617,.552,.828,.053,col)
          ink(m,'К',x+d*.769,2.084,.695,.369,.191,light,{font:'serif',lit:false})
          for(let i=0;i<5;i++)m.wall(brass,x+d*.77,1.837-i*.054,.693,.461-.031*(i%3),.015)
        }
      }
    }else{
      const sign=j===2?'ГАЛЕРИЈА КНУ':'КЊИЖАРА КОЛАРАЦ'
      m.at(x,0,0,0,()=>retail({...F,w:pitch-.238,y:u=>y(x+u)},[[sign,1,j===2?'shop':'book',dark,0xffe4b1,{frame:dark,font:'narrow',board:.305}]],4.178,.322))
    }
    sash(m,x,6.929,.316,2.517,2.416,{arch:.484,frame:0x594c40,trim:0xbfb1a1,n:2,fan:true})
    for(const [i,t] of [[0,11.617],[1,15.622]]){
      sash(m,x,t,.239,outer?2.619:2.037,2.906,{n:outer?3:2,fan:true,frame:light,trim:cream,reveal:true})
      mould(m,x,t+1.702,.184,outer?3.011:2.441,.206,.425,cream)
      if(m.near){
        if(outer)range(2,x-.436,x+.436,u=>mould(m,u,t,.217,.133,3.282,.213,cream))
        mould(m,x,t-1.824,.21,2.214,.529,.146,cream)
        range(7,x-.873,x+.873,u=>m.wall(0xad9585,u,t-1.824,.379,.096,.294))
      }
    }
  }
  for(const j of [-2.5,-1.5,-.5,.5,1.5,2.5]){
    const u=j*pitch
    mould(m,u,2.076,-.149,.831,4.494,.938,0xb6a794)
    if(m.near)for(let k=0;k<10;k++)m.wall(0x544d45,u,.237+k*.43,.806,.84,.028)
    if(Math.abs(j)!==.5)mould(m,u,11.532,.024,.361,14.12,.393,0xe1caba)
  }
  for(const u of both){
    mould(m,u*w*.494,4.663,-.31,.349,9.396,.881,0xb7ab9b)
    mould(m,u*w*.479,13.82,-.347,.811,9.493,.819,rose)
  }
  balcony(m,0,9.126,.311,13.248,'metal',1.318,cream)
  mould(m,0,9.639,1.574,11.937,.866,.087,0x9a3332)
  ink(m,'ЗАДУЖБИНА  ИЛИЈЕ  М.  КОЛАРЦА',0,9.637,1.699,11.19,.324,0xfff1cc,{font:'book',space:.071,lit:false})
  for(const j of [-1.4,-.5,.5,1.4])m.rod(base,[j*pitch,8.405,.407],[j*pitch,9.034,1.385],.138,5)
  mould(m,0,9.266,.115,w+.194,.143,.521,cream)
  crown(F,h,cream,.938)
  range(27,l+.217,r-.217,x=>m.box(cream,x,h-.604,.537,.322,.389,.694,'bt'))
  m.dressed(()=>{
    mould(m,0,h+.565,-3.822,w*.924,1.239,3.633,rose)
    mould(m,0,h+1.789,-3.822,w*.656,1.958,3.638,rose)
    mould(m,0,h+2.967,-3.822,w*.394,.612,3.601,rose)
  },2)
  for(const j of [-4,-3,-1,0,1,3,4])m.reflect(()=>m.wall(0x55626a,j*2.149,h+.467,-.113,1.311,.625))
  ink(m,'ЗАДУЖБИНА',0,h+2.641,-.092,8.06,.468,0x715241,{space:.115,depth:.067,font:'book',lit:false})
  ink(m,'ИЛИЈЕ М. КОЛАРЦА',0,h+1.832,-.095,13.288,.591,0x715241,{space:.154,depth:.067,font:'book',lit:false})
  mould(m,0,h+3.298,-2.478,w*.411,.112,2.476,zinc)
}
function intesa(F){
  const {m,w,l,r,h,y}=F
  const stone=0xd9d4c7
  retail(F,[['КЊИЖАРА',2.782,'book',0x636158,light,{font:'narrow',number:'7'}],['',5.885,'bank',0xe6e2d1,iron,{frame:0x504f4d}]],4.471)
  ink(m,'АЛЕКСАНДАР БЕЛИЋ',l+1.383,3.358,.365,2.484,.142,0xffebbb,{font:'narrow'})
  ink(m,'BANCA INTESA',1.061,4.109,.471,5.267,.375,0x295544,{font:'serif',lit:false})
  m.wall(0xb36a41,3.997,4.094,.476,.543,.408)
  if(m.near)for(let i=0;i<3;i++)m.arch(0xfff9db,3.811+i*.178,4.07,.497,.07,.079,.044,.011,7,.119)
  mould(m,0,4.647,0,w,.213,.49,stone)
  for(const d of both){
    const x=2.779*d
    m.dressed(()=>mould(m,x,10.181,0,2.64,10.655,.577,0xbab6ad),2)
    for(const f of [0,1,2,3]){
      const t=6.349+f*3.555,u=f===3?.092:.627
      sash(m,x,t,u,1.626,2.218,{frame:light,reveal:true,fan:true,blind:f===1&&d===1?.552:0})
      if(f===1)mould(m,x,t-1.716,u,.912,.624,.113,0xdcd4c8)
      if(f===0||f===3)balcony(m,x,t-1.1,u,2.347,f===3?'metal':'stone',.425,stone)
    }
    for(const edge of both)mould(m,x+edge*1.243,10.111,.468,.183,10.642,.21,stone)
    mould(m,x,15.393,0,2.946,.189,.842,light)
  }
  for(let i=0;i<4;i++){
    const t=6.382+i*3.56
    sash(m,0,t,.036,1.716,2.837,{fan:true,n:3})
    balcony(m,0,t-1.562,.127,2.805,'metal',1.155,stone)
  }
  crown(F,h,stone,.437)
  for(let i=-1;i<=1;i++)m.box(stone,i*2.792,h+.233,-.227,2.291,.49,.652)
}
export default function build(m){
  section(m,'kolarac',plot=>{
    const a=plot(393274192,{ref:8,end:16,h:18.836,c:rose,finish:2})
    a.side(8,16,hall)
    a.side(7,8,F=>{
      crown(F)
      range(10,F.l+2.377,F.r-2.077,(x,j)=>{
        for(let f=0;f<4;f++)sash(m,x,2.192+f*4.338,.036,1.42,2.571,{reveal:true,fan:true,blind:(f+j)%7?.04:.37})
      })
    })
    a.rear([0,1,2,16,19,23,24,30],4,3.61,2.93)
    const q=plot(393274193,{h:19.376,ref:4,c:0xd0c9bb,finish:2})
    q.side(4,5,intesa)
    q.rear([0,1,5],5,3.422,2.332)
  })
}
