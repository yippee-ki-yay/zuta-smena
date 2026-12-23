// The blind face at Dobračina carries the vertical insurance name. The
// watchmaker's bay and savings bank beyond it are separate parcels.
import {section,crown,sash,balcony,ink,glassPanel,door,retail,mould,drain,range,both,light,iron,blue,brass,cream,ac,pi,tint} from './vasina-kit.mjs'
const enamel=0x163b74,plaster=0xe1decd
function dunav(m,plot){
  const wing=plot(263728826,{h:19.995,c:plaster,finish:9,roof:0x837e71,ref:0})
  wing.side(0,2,F=>{
    const {w,h,l,r}=F
    crown(F,h,0xdad7c7,.146)
    // Long recessed office ribbons are separated by pale end piers.
    for(let j=0;j<4;j++){
      const y=5.804+3.765*j
      glassPanel(m,-.596,y-1.009,y+.84,.038,w-3.011,0x455360,0x968f7d,0,9)
      mould(m,-.601,y-1.085,0,w-2.699,.183,.217,0xc6bfa9)
      if(m.near)range(4,l+.88,r-2.043,(x,k)=>{
        if((k+j)%4===2)m.wall(0xada28b,x,y+.352,.106,1.77,.867)
        m.box(0xd3cebb,x,y,.148,.286,2.174,.225,'b')
      })
    }
    retail(F,[['NLB Komercijalna banka',9.65,'bank',0x482575,cream,{number:'12',space:.014}],
      ['ДУНАВ',9.22,'shop',enamel,cream,{space:.186,cap:.608}]],3.873)
    mould(m,0,4.019,.022,w+.43,.36,1.071,0xdddbc9)
    if(m.near)for(const x of [l+3.16,r-2.68])m.drum(0xe4dfd1,x,1.913,.877,.183,4.031,12)
  })
  wing.side(2,4,F=>{
    const {w,y,h,l,r}=F
    crown(F,h,plaster,.155)
    glassPanel(m,0,-.356,3.661,.018,w-.214,0x344152,0x4b4c4b,2.697,11)
    mould(m,0,3.932,.019,w+.36,.381,1.177,0xe1decc)
    for(const x of [l+3.807,l+7.537])m.drum(0xe8e7d7,x,1.734,.968,.179,4.31,9)
    door(m,l+1.841,y(l+1.841),.23,2.06,3.233)
    const mid=l+2.246
    for(const j of [0,1,2,3]){
      const t=5.781+j*3.735
      glassPanel(m,5.14,t-1.05,t+.842,.051,9.927,0x43505b,0x979584,0,5)
      mould(m,5.14,t-1.111,0,10.29,.149,.218,0xbbb9a8)
    }
    m.reflect(()=>m.wall(0x37464b,l+5.91,11.837,.017,1.566,14.592))
    for(let i=0;i<5;i++)m.wall(0xa9a590,l+5.9,4.62+i*3.61,.045,1.643,.055)
    if(m.near){
      const name='ДУНАВ ОСИГУРАЊЕ'
      for(let i=0;i<name.length;i++)if(name[i]!==' ')ink(m,name[i],mid,16.249-i*.779,.208,.937,.585,enamel,{lit:false,depth:.128})
      m.at(mid,18.15,.103,0,()=>m.arch(enamel,0,0,.035,.81,.81,.128,.047,20,0,0,2*pi))
      for(const s of both)m.rod(enamel,[mid+s*.415,17.757,.215],[mid,18.61,.215],.098,5)
      m.rod(enamel,[mid,18.61,.215],[mid,17.428,.215],.061,5)
    }
  })
  wing.rear([4,5],5)
}
export default function build(m){
  section(m,'banka',plot=>{
    dunav(m,plot)
    const jeweller=plot(1384745124,{h:18.604,c:0xe1c39a,ref:0,roof:0x835442})
    jeweller.side(0,1,F=>{
      const {l,r,w,c,h}=F
      retail(F,[['',3.4,'shop',0x746859],['ZIGGY',5.12,'fashion',0x242021,cream,{font:'narrow',project:true,short:'Z'}],['14',2.06,'portal',0x98846d,cream,{number:'14'}],['VITANOV',6.49,'optics',0x1e232b,0xffdc92,{font:'serif',space:.119,relief:true}]],3.955)
      mould(m,0,4.142,0,w,.21,.314,0xd1b588)
      crown(F,h,c,.365)
      for(let j=0;j<4;j++){
        const cy=5.901+j*3.419
        range(5,l+1.944,r-1.946,(x,k)=>{
          const middle=k>0&&k<4
          if(middle&&k===2)balcony(m,x,cy-1.112,.143,8.917,'metal',.856)
          sash(m,x,cy,0,1.77,middle?2.264:1.996,{frame:0xe9e4cf,fan:true,trim:0xe2cca5,brow:j===0&&!middle,reveal:true,blind:(k+j*3)%6===3?.53:0})
          if(!middle&&j===2&&m.near)ac(m,x,cy-1.44,.172)
        })
      }
      if(m.near)for(const s of both)drain(m,s*(w/2-.187),.1,h-.4)
    })
    jeweller.rear([2],5)
    const bank=plot(315899089,{h:21.117,ref:0,end:2,c:0xddd5bd,roof:0x7e796a})
    bank.side(0,2,F=>{
      const {w,h,l,r}=F
      crown(F,h,0xdfd9c8,.285)
      retail(F,[['БАНКА ПОШТАНСКА ШТЕДИОНИЦА',17.98,'bank',0x233e62,0xfffcf0,{cap:.435,space:.065,number:'18',doorAt:-.2}],['',2.08,'portal',0x8b8373],['',10.633,'shop',0x7c705d]],4.178)
      for(const s of both)mould(m,s*(w/2-.182),12.614,.022,.208,16.864,.169,0xeadfc9)
      for(let j=0;j<5;j++){
        const y=5.836+j*3.284
        range(9,l+2.064,r-2.064,(x,k)=>{
          const mid=k===3||k===5
          sash(m,x,y,.003,mid?1.589:1.728,mid?2.338:1.756,{n:mid?2:3,blind:(k*9+j)%11===2?.784:0,trim:0xdbcfb4})
          if(mid)balcony(m,x,y-1.17,.068,2.365,'solid',.841,0xd9d1ba)
          if(m.near&&(k+j*17)%9===4)ac(m,x-.035,y-1.338,.128)
        })
      }
      if(m.near){
        for(let k=0;k<6;k++)mould(m,l+.686+k*2.705,1.636,0,.13,3.18,.35,0x8b8578)
        mould(m,0,4.266,0,w,.181,.347,0xe1d7bf)
      }
    })
    bank.side(5,0,F=>{
      mould(m,0,1.946,0,F.w,4.406,.154,0xaba395)
      for(let j=0;j<5;j++){
        const y=j*3.284+5.836
        sash(m,-1.59,y,0,1.832,1.772,{n:3,blind:j===1||j===3?.8:0})
        sash(m,3.076,y,0,1.914,1.773,{n:3})
        if(j===1&&m.near)ac(m,3.143,y-1.318,.081)
      }
      m.wall(0x9c988a,-4.269,12.4,.046,1.089,16.221)
      if(m.near)for(let i=0;i<52;i++)for(let j=0;j<4;j++){
        m.wall(0x554e45,-4.659+j*.269,4.747+i*.302,.058,.128,.12)
      }
      crown(F)
    })
    bank.rear([3,4],6)
  })
}
