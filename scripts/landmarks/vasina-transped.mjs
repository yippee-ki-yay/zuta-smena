// Kralja Petra 45. The cantilever of the office block reads as three
// continuous red ribbons from the Zmaja od Noćaja intersection. Narrow
// flanking walls and the full-width shadow over the shops are important.
import {section,range,pi,sash,mould,balcony,ink,ac,retail,light,cream,iron,
  crown,glassPanel,tint,door,drain,address,both} from './vasina-kit.mjs'
const red=0x994651,pale=0xb6aca1,ash=0x918b87,cement=0xbeb7ad
function travel(F){
  const {m,w,h,r,l,y}=F
  const mid=5.009
  retail(F,[['',6.261,'portal',0x77716e,light,{frame:0x46454a,number:'43'}],
    ['TRANŠPED TURS',9.437,'hotel',0x365b7a,cream,{number:'45',project:true,short:'TT',doorAt:-.427}],
    ['Super Star Si',8.918,'fashion',0x2e2f36,cream,{italic:.138,font:'serif'}],
    ['',5.192,'portal',0x999292,light,{number:'47'}],
    ['',9.845,'shop',0x595554,light,{frame:0x524744,doorAt:-.387}]],4.028)
  // Split the entrance on its own datum so the office soffit stays level.
  for(const d of both){
    const u=d*(w/2-.499)
    m.dressed(()=>mould(m,u,(h+mid)/2,-.028,1.017,h-mid,1.775,cement),9)
    if(m.near)mould(m,u,h-.328,.132,.994,.671,1.681,pale)
  }
  mould(m,0,4.629,-.033,w,.979,1.824,0x77736d)
  if(m.near){
    mould(m,0,4.105,.029,w,.118,1.773,0x363738)
    range(18,l+1.062,r-1.062,u=>{
      m.lit(()=>m.box(0xffe3b6,u,4.018,1.429,.396,.073,.253,'b'))
      m.box(0x222427,u,4.457,1.809,.046,.629,.085,'b')
    })
  }
  const count=23,span=(w-2.022)/count
  for(let f=0;f<6;f++){
    const t=mid+f*3.252
    // Two floors share a structural bay. A darker line separates each pair.
    const band=f%2===1?red:0x515056
    mould(m,0,t+2.735,.117,w-1.883,1.124,1.463,band)
    mould(m,0,t+2.197,.274,w-1.875,.128,1.357,tint(band,.734))
    if(m.near)mould(m,0,t+3.232,.091,w-1.861,.091,1.547,0x615856)
    range(count,-(count-1)*span/2,(count-1)*span/2,(u,k)=>{
      const tint=k%7===f?0x7f7e7b:m.shade(0x434953,.116)
      m.reflect(()=>m.wall(tint,u,t+1.046,1.048,span-.045,2.196))
      if(!m.near)return
      mould(m,u+span*.5,t+1.116,.985,.083,2.168,.267,0x6b6866)
      m.wall(0x737476,u,t+1.763,1.112,span,.059)
      if((f*11+3*k)%13<4){
        const length=.43+.127*((f*13+k*7)%11)
        m.wall(m.shade(0xa39c91,.074),u,t+2.141-length*.5,1.133,span-.154,length)
        m.wall(0x69655e,u,t+2.13-length,1.151,span-.147,.038)
      }
      if((k+f*19)%11===3)ac(m,u,t+2.74,1.648,.753)
    })
  }
  mould(m,0,h-.167,.016,w,.348,1.739,pale)
  if(m.near){
    const u=l+6.344
    ink(m,'ТРАНШПЕД',u,h-1.093,1.733,9.662,.556,cream,{font:'narrow',lit:false,space:.048})
    m.box(0x797471,u,h+1.13,-7.3,6.301,2.636,4.323,'d')
    range(8,l+2.877,r-2.877,x=>m.drum(iron,x,h+.243,-4.67,.492,.56,8))
  }
}
function couture(F){
  const {m,w,r,l,h}=F
  retail(F,[['Biljana Tipsarević',6.095,'fashion',0x232225,light,{font:'serif',number:'42',space:.104}],
    ['',2.659,'portal',0x78695d,light,{number:'42'}],['',4.375,'fashion',0x332f2b],
    ['ADMIRAL KLUB',10.126,'shop',0x233351,0xffb639,{number:'38',font:'narrow',cap:.642,project:true,short:'A',italic:.07,frame:0x2b3344}],
    ['',6.365,'portal',0x716f6c,cream,{frame:iron}]],4.086)
  mould(m,0,4.33,.026,w,.382,1.57,0x756d68)
  if(m.near){
    const u=l+18.113
    for(const d of both){
      mould(m,u+d*3.965,2.014,.362,.256,3.428,.123,0x262932)
      m.lit(()=>m.wall(0xe4ba66,u+d*3.965,2.084,.532,.047,3.087))
    }
  }
  const count=9,pitch=(w-.972)/count
  for(let i=0;i<count;i++){
    const x=(i-4)*pitch,lodge=i===0||i===3||i===5||i===8
    const z=lodge?.296:1.204
    mould(m,x,15.982,.037,pitch+.005,23.171,z-.019,lodge?0x666367:m.shade(0xb9aa96,.051))
    if(!lodge)mould(m,x-pitch/2+.046,16.171,z,.113,22.911,.137,cement)
    for(let f=0;f<7;f++){
      const t=6.068+3.271*f,closed=(i*17+f*5)%9
      if(lodge){
        glassPanel(m,x,t-1.447,t+1.203,.389,pitch-.314,m.shade(0x373e46,.104),light,t+.736,3)
        balcony(m,x,t-1.467,.219,pitch-.125,f%3?'solid':'metal',1.171,m.shade(pale,.109))
        if(m.near&&closed<=1)glassPanel(m,x,t-.474,t+1.429,1.396,pitch-.149,0x525c5e,light,t+.738,4)
      }else{
        sash(m,x,t,1.294,2.428,1.836,{frame:i%2?light:0x674d3f,n:3,fan:true,trim:cement,blind:closed<3?.235+closed*.259:0})
        if(m.near&&closed%4===1)ac(m,x-.177,t-1.211,1.336)
      }
    }
  }
  for(const d of both)mould(m,d*(w/2-.249),15.954,-.017,.497,23.277,1.385,cement)
  crown(F,h,pale,1.434)
}
export default function build(m){
  section(m,'transped',plot=>{
    const a=plot(38575546,{ref:1,h:25.161,c:0x837e79,roof:ash,finish:9})
    a.side(1,2,travel)
    a.side(2,3,({h})=>{
      for(let f=0;f<6;f++)glassPanel(m,-.56,5.563+3.217*f,7.474+3.217*f,.076,1.127,0x524f58,iron,0,2)
      mould(m,1.574,(h+4.247)*.5,.009,1.481,h-4.247,.099,ash)
    })
    a.rear([0,3,4,5,6,7],7,2.552,2.369)
    const b=plot(149626622,{ref:3,end:0,h:27.847,c:cement,finish:2})
    b.side(3,0,couture)
    b.rear([0,1,2],8,3.68,2.337)
  })
}
