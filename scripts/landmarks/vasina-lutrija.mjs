// Clock pavilion and the two unequal wings at Vasina 20. The five-sided
// chamfer follows the actual corner rather than a rotated rectangular box.
import {section,retail,door,sash,balcony,mould,crown,ink,range,both,iron,zinc,light,walnut,cream,brass,pi,tint,tympanum,drain,ac,address} from './vasina-kit.mjs'
const ochre=0xe2c588,creamStone=0xe5d2ae,plinth=0x897e72,archStone=0xb0a288,doorwood=0x42251c,dark=0x353237,slate=0x3e444e
function stoneLines({m,w,h,l,r},levels=true){
  mould(m,0,.333,.01,w,1.532,.167,plinth)
  mould(m,0,1.044,.014,w,.157,.252,0xb4a992)
  mould(m,0,5.249,0,w+.094,.358,.351,creamStone)
  mould(m,0,5.554,0,w+.093,.149,.277,0xccad76)
  if(m.near){
    for(let y=1.45;y<4.972;y+=.446)m.wall(0x886d45,0,y,.02,w,.029)
    for(let y=.23;y<1.11;y+=.372)m.wall(0x635d57,0,y,.18,w,.024)
    if(levels)for(let y=5.88;y<10.46;y+=.417)m.wall(0xae905d,0,y,.02,w,.026)
    mould(m,0,5.037,.016,w,.113,.237,tint(creamStone,.863))
    mould(m,0,6.004,.016,w,.132,.182,creamStone)
    mould(m,0,10.217,.011,w,.225,.268,creamStone)
    range(Math.floor(w/.31),l+.143,r-.143,x=>m.box(0xe9d6af,x,10.469,.247,.154,.231,.23,'b'))
  }
  crown({m,w,h,c:creamStone},10.966,creamStone,.485)
}
function civicPodium(m,x,y,z,h,depth=.23,r=.143){
  m.drum(creamStone,x,y+h/2,z,r,h,9,r*.879)
  if(!m.near)return
  for(const [t,width,ht] of [[0,1.844,.141],[.13,1.452,.094],[h-.236,1.423,.089],[h-.098,1.54,.132],[h,1.964,.121]]){
    m.drum(0xdec69a,x,y+t,z,width*r,ht,10,width*r)
  }
  for(const d of both)m.ball(creamStone,x+d*.139,y+h-.143,z+depth*.565,.112,.083,.081,6,3)
}
function facade(F,n,short=false){
  const {m,l,r,w}=F
  stoneLines(F,false)
  const step=(w-1.83)/n
  for(let i=0;i<n;i++){
    const x=step*(i-(n-1)*.5)
    const W=Math.min(1.855,step*.566)
    sash(m,x,2.697,.19,W,3.11,{n:2,fan:true,arch:.741,frame:0x72604a,trim:0xd7b97f,glass:0x303538})
    if(m.near){
      for(const d of [-.32,-.19,-.066,.065,.19,.32])m.wall(iron,x+d*W,2.375,.399,.022,2.13)
      for(const h of [1.575,2.431,3.132])m.wall(iron,x,h,.425,W,.036)
      mould(m,x,4.438,.21,.256,.496,.156,0xd9c299)
      for(const d of both)mould(m,x+d*(W*.5+.142),3.552,.133,.371,.133,.23,creamStone)
    }
    const middle=i>0&&i<n-1
    sash(m,x,7.675,.124,W-.09,2.928,{n:2,frame:light,trim:creamStone,fan:true,brow:true,reveal:true,pediment:!short&&(i===0||i===n-1||i===Math.floor(n/2))})
    if(m.near){
      mould(m,x,5.877,.133,W+.08,.529,.13,0xbb9d67)
      if(short&&middle){
        for(const s of both)civicPodium(m,x+s*(W*.5+.305),6.102,.324,3.373)
      }
      if(!short&&i%3===1)ac(m,x+1.122,6.271,.215,.72)
    }
  }
  for(const s of both){
    const a=s*(w*.5-.408)
    mould(m,a,7.716,.014,.733,4.712,.285,0xe3c58c)
    if(m.near)for(let j=0;j<11;j++)mould(m,a,5.794+j*.409,.298,.739,.031,.026,0x96784a)
  }
  if(short){
    tympanum(m,0,10.934,.441,w*.667,1.472,creamStone)
    if(m.near)for(let i=0;i<7;i++){
      const x=(i-3)*.879
      m.drum(brass,x,11.157,.465,.163,.363,7)
    }
  }
  // Hipped tile roof rises from the actual fascia, with a ridge running
  // parallel to each street. No sloping geometry bridges the inner court.
  m.face(0x80604b,[l,10.967,.064],[r,10.967,.064],[r-3.41,13.311,-4.11],[l+3.199,13.311,-4.11])
  if(m.near){
    for(let i=0;i<w/.345;i++)mould(m,l+.172+i*.345,11.267,.065,.025,.548,.023,iron)
    for(const h of [10.993,11.551])mould(m,0,h,.054,w,.039,.045,iron)
  }
}
function lantern(F){
  const {m,w}=F
  stoneLines(F)
  const g=F.y()+.34
  for(let i=0;i<3;i++)mould(m,0,g-.075-i*.151,0,3.04+(i*.257),.17,.779+.253*i,plinth)
  m.archFill(doorwood,0,3.265,.302,1.001,1.128,16,3.011)
  m.arch(0x84735e,0,3.265,.515,1.028,1.107,.287,.479,14,3.261)
  m.lit(()=>m.archFill(0xe5ae6a,0,3.263,.34,.945,1.036,14))
  for(const d of both){
    mould(m,d*.48,(g+3.264)/2,.341,.913,3.264-g,.153,doorwood)
    if(m.near){
      mould(m,d*.48,1.943,.496,.492,1.077,.035,0x281e1b)
      m.lit(()=>m.wall(0xf3c789,d*.481,1.956,.538,.296,.832))
      for(const j of [-1,0,1])m.wall(walnut,d*.481+.069*j,1.956,.548,.016,.832)
      for(const t of [.829,2.806])mould(m,d*.48,t,.496,.597,.439,.055,0x58352a)
      m.drum(brass,d*.137,1.524,.611,.022,.43,6)
    }
    civicPodium(m,d*1.26,g,.433,3.456,.205,.181)
    if(m.near){
      m.rod(brass,[d*1.362,6.341,.595],[d*1.362,8.526,1.015],.026,5)
      mould(m,d*1.362,7.734,.91,.131,1.344,.12,d===1?0x96302c:0xe8dfc3)
    }
  }
  if(m.near){
    for(let i=1;i<6;i++){
      const a=i*pi/6
      m.rod(dark,[0,3.298,.369],[.967*Math.cos(a),3.278+1.049*Math.sin(a),.369],.026,5)
    }
    address(m,-1.931,2.28,.219,'20')
    mould(m,0,3.285,.308,2.025,.119,.294,walnut)
  }
  tympanum(m,0,4.272,.435,3.624,.742,archStone)
  sash(m,0,7.315,.304,1.986,2.624,{n:2,frame:light,fan:true,trim:creamStone,reveal:true})
  balcony(m,0,5.991,.24,3.052,'stone',.523,creamStone)
  m.archFill(creamStone,0,8.685,.241,1.126,1.114,12)
  for(let i=0;i<3;i++)m.arch(i===1?0x977c51:creamStone,0,8.671,.481,.746+i*.221,.712+i*.237,.116,.274,16)
  for(const s of both)civicPodium(m,s*1.289,6.164,.426,2.682)
  for(const d of both){
    const x=d*(w*.5-.315)
    for(let j=0;j<12;j++)mould(m,x,5.853+j*.397,.011,.821,.359,.349,0xe5c889)
    mould(m,x,10.014,.19,.967,.533,.29,creamStone)
  }
  // Dark zinc mansard, clock face and crown railing.
  m.box(slate,0,12.946,-2.216,w*.723,4.91,4.328)
  m.face(slate,[-w*.483,10.935,.083],[w*.483,10.935,.083],[w*.321,14.514,.014],[-w*.321,14.514,.014])
  for(const s of both)m.box(iron,s*w*.476,12.139,-2.956,.829,2.862,1.398)
  mould(m,0,14.912,-.453,w*.857,.864,.617,slate)
  tympanum(m,0,10.967,.43,w+.092,.932,creamStone)
  m.at(0,13.017,.237,0,()=>{
    const n=m.near?36:16
    m.archFill(iron,0,0,0,.924,.924,n)
    m.archFill(iron,0,0,0,-.924,-.924,n)
    m.arch(iron,0,0,.046,.744,.744,.123,.173,n,0,0,pi*2)
    for(const s of both)m.lit(()=>m.archFill(0x77b2bc,0,0,.035,s*.751,s*.751,n))
    if(m.near)for(let i=0;i<12;i++){
      const a=pi*i/6
      m.rod(dark,[.612*Math.cos(a),.612*Math.sin(a),.057],[.709*Math.cos(a),.709*Math.sin(a),.057],.025,5)
    }
    m.rod(dark,[0,0,.109],[0,.56,.109],.036,5)
    m.rod(dark,[0,0,.109],[-.363,.21,.109],.046,5)
  })
  if(m.near){
    for(let j=0;j<16;j++)mould(m,(j-7.5)*.236,15.678,-.151,.036,j%5===0?.853:.662,.045,iron)
    mould(m,0,15.872,-.134,3.702,.046,.044,iron)
    m.drum(iron,0,16.152,-.147,.036,1.88,6)
  }
}
function skripta(m,plot){
  const b=plot(393270282,{h:25.827,c:0xddd8c9,ref:0,end:3,roof:0x77746c})
  const red=0xbe2630,creamBoard=0xefebdf
  b.side(0,3,F=>{
    const {l,r,w}=F
    retail(F,[['KFC',10.41,'cafe',red,cream,{font:'serif',italic:.13,cap:.702,project:true}],
      ['Skripta',6.339,'book',0xb44e2f,cream,{font:'serif'}],
      ['ВОЈНА КЊИГА',9,'book',0x343433,creamBoard,{font:'book',space:.07}],
      ['PAUL & SHARK',7.3,'fashion',0x22283a,cream,{font:'serif'}],['',2.41,'portal',0x8b8273,light,{number:'22'}],['',11.34,'shop',0x4c4640]],4.046)
    crown(F,F.h,creamBoard)
    for(let i=0;i<7;i++){
      const y=5.676+i*3.054
      for(const [x,ww] of [[l+2.82,2.287],[r-3.663,2.471],[r-8.16,2.364],[r-12.562,2.536]]){
        sash(m,x,y,.044,ww,1.524,{frame:0x797573,n:3,blind:i%3===0?.511:0})
      }
      const a=l+6.776,d=r-14.617
      range(7,a+1.192,d-1.244,(x,k)=>{
        sash(m,x,y,.018,2.356,2.131,{n:3,frame:0xb7b2ab,blind:(k*3+i)%9===6?.53:0})
        if(m.near&&(k+7*i)%17===4)ac(m,x+.882,y-.55,.397)
      })
      mould(m,(a+d)*.5,y-1.212,.013,d-a,.163,1.104,0xaa9e8a)
      m.box(0x85887e,(a+d)*.5,y-.684,1.042,d-a,.842,.057,'d')
      if(m.near){
        range(8,a,d,x=>m.box(0x8b6050,x,y,.527,.098,3.04,1.064,'btd'))
        range(15,a,d,x=>m.wall(iron,x,y-.713,1.081,.061,.879))
        m.wall(iron,(a+d)*.5,y-.281,1.09,d-a,.066)
      }
    }
  })
  b.side(7,0,F=>{
    retail(F,[['KFC',1,'cafe',red,cream,{font:'serif',italic:.126,cap:.67}]],4.046)
    for(let i=0;i<7;i++)for(const d of both)sash(m,2.903*d,5.673+i*3.047,.016,2.123,1.554,{n:3})
    crown(F)
  })
  b.rear([5,6],8,3.612)
}
export default function build(m){
  section(m,'lutrija',plot=>{
    const l=plot(393270280,{h:10.78,ref:1,c:ochre,roof:0x80604b})
    l.side(0,1,F=>facade(F,5,true))
    l.side(1,3,lantern)
    l.side(3,4,F=>facade(F,11))
    l.rear([4,5,7],2,3.32,2.924)
    skripta(m,plot)
  })
}
