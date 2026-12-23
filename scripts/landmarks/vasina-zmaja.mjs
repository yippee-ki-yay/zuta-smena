// Kralja Petra 50, 61 and 63. Reference views are linked in vasina.md.
// 50 turns onto Zmaja od Noćaja. The other corner has a curved parapet.
// The little green door at 61 is on the downhill edge of the pink façade.
import {section,sash,balcony,crown,ink,range,mould,tympanum,light,cream,iron,
  ac,retail,both,drain,door,glassPanel,address,pi,plant,stone} from './vasina-kit.mjs'
const lime=0xe4dcc5,pink=0xe5c7bc,blush=0xb19187,dusty=0xb5a898
function panel(m,x,y,z,w,h,c){
  if(!m.near)return
  mould(m,x,y,z,w,h,.083,c)
  m.wall(dusty,x,y,z+.089,w-.131,h-.115)
  m.wall(c,x,y,z+.118,w-.204,h-.196)
  for(const s of both)m.rod(dusty,[x-w*.38,y+s*h*.347,z+.139],[x+w*.38,y-s*h*.347,z+.139],.025,4)
  m.rod(lime,[x,y,z+.154],[x,y,z+.21],.172,9)
}
function fifty(F,main){
  const {m,w,h,l,r}=F
  if(main){
    retail(F,[['MAXI GO',5.782,'market',0xb52827,cream,{space:.008,doorAt:.31,project:true,short:'GO'}],
      ['',3.067,'portal',dusty,light,{number:'50',frame:0x606363}],
      ['YU SORBON',6.207,'fashion',0x45556b,cream,{font:'serif',awning:0x5b6574}]],4.196)
  }else retail(F,[['ШМИЗЛА',6.16,'fashion',0x3b3136,cream,{font:'book',space:.226}],
    ['MAXI GO',5.04,'market',0xb52827,cream],['',6.491,'market',0xadc1ae]],4.198)
  const center=l+w*.43,col=0xe8ddc8
  if(main){
    mould(m,center,12.344,-.001,4.667,16.096,.575,col)
    for(const s of both){
      mould(m,center+2.127*s,12.29,.273,.23,15.929,.314,dusty)
      mould(m,center+1.922*s,12.324,.34,.165,15.96,.261,col)
    }
    mould(m,center,4.366,.092,4.845,.187,1.363,dusty)
    balcony(m,center,19.077,.565,4.321,'stone',.551,col)
  }
  for(let f=0;f<5;f++){
    const y=6.292+3.477*f
    if(main){
      for(let i=-1;i<=1;i++){
        const x=center+i*1.006
        sash(m,x,y,.618,i?.644:1.088,2.328,{fan:true,trim:lime,n:i?1:2,frame:light})
        if(f<4)panel(m,x,y+1.767,.606,i?.712:1.004,.737,col)
      }
      for(const [i,u] of [l+2.399,r-5.623,r-2.237].entries()){
        const porch=i===2&&f<4
        sash(m,u,y-(porch?.141:0),.143,1.812,porch?2.643:2.143,{frame:light,trim:lime,n:3,fan:true,brow:f===3,reveal:true,blind:(i+3*f)%6===1?.44:0})
        if(porch)balcony(m,u,y-1.479,.183,2.767,f%2===1?'metal':'stone',1.047,lime)
        if(f===0||f===3)panel(m,u,y+1.683,.057,1.998,.832,col)
        if(m.near&&f===2&&i!==2)ac(m,u+1.389,y-.31,.119)
      }
    }else range(6,l+1.672,r-1.617,(x,i)=>{
      const open=(i===1||i===4)&&f!==4
      sash(m,x,y,.084,1.516,open?2.729:2.051,{frame:light,trim:lime,n:2,fan:true,blind:(i+f*7)%8===0?.82:0,brow:f===3})
      if(open)balcony(m,x,y-1.445,.117,2.36,'metal',.88,col)
      else if(f===0||f===2)panel(m,x,y+1.704,.063,1.719,.943,col)
      if(m.near&&(i+f*5)%7===2)ac(m,x+.451,y-1.54,.126)
    })
  }
  mould(m,0,4.332,-.026,w,.191,.426,dusty)
  mould(m,0,17.933,-.043,w,.097,.231,col)
  crown(F,h,col,.415)
}
function pinkCorner(F){
  const {m,l,r,w,h,y}=F
  m.dressed(()=>mould(m,0,1.826,-.054,w,5.055,.109,0xc09f95),9)
  const panelX=r-1.462,b=y(panelX)
  door(m,panelX,b,.177,1.68,3.239-b,0x164a3f,0x1d3329)
  if(m.near){
    const oak=0x1b483d
    for(const s of both){
      m.wall(oak,panelX+s*.371,b+.931,.371,.691,1.863)
      for(const u of [.55,1.339])mould(m,panelX+s*.371,b+u,.371,.527,.591,.083,0x2d5546)
      m.rod(0xb79562,[panelX+s*.097,b+1.276,.464],[panelX+s*.097,b+.893,.464],.021,5)
    }
    address(m,panelX-1.216,2.691,.104,'61')
    tympanum(m,panelX,3.739,.171,2.381,.315,pink)
    range(10,panelX-.789,panelX+.789,(u,i)=>{
      m.ball(0x344a29,u,2.937,.356,.174,.132,.173,6,3)
      if(i%2)m.ball(0xebd5c1,u,2.958,.498,.071,.078,.063,5,3)
    })
  }
  // Two glazed retail openings and a separately framed entrance bay.
  for(const x of [l+2.094,l+5.803]){
    glassPanel(m,x,y(x)+.237,2.987,.113,2.713,0x726458,0x464340,2.563,2)
    mould(m,x,3.131,.124,2.927,.628,.267,0x302d37)
    if(m.near){
      ink(m,'Jasmil',x,3.151,.437,2.257,.319,light,{font:'serif',slant:.187,lit:true})
      m.lit(()=>m.wall(0xf9d895,x,2.749,.347,2.238,.042))
      for(const s of both){
        const u=x+s*.521
        m.ball(0xe7ccae,u,2.224,.244,.127,.152,.101,7,4)
        m.drum(s<0?0xcfb3a1:0xa4b7b4,u,1.669,.243,.216,.771,7,.301)
        m.drum(s<0?0x9b7963:0xbcbbb3,u,.935,.248,.29,.676,7,.189)
      }
    }
  }
  mould(m,0,4.318,.052,w,.393,.156,pink)
  mould(m,0,4.618,.049,w,.126,.362,blush)
  for(const x of [l+2.094,l+5.803,panelX]){
    sash(m,x,6.191,.064,1.634,2.452,{frame:light,trim:pink,reveal:true,fan:true})
    if(m.near){
      mould(m,x,7.661,.078,2.086,.403,.166,pink)
      m.arch(blush,x,7.842,.321,.939,.266,.069,.109,8,0,pi,2*pi)
      m.rod(lime,[x,7.682,.341],[x,7.682,.391],.146,7)
      tympanum(m,x,7.961,.112,2.253,.345,pink)
    }
  }
  crown(F,h,pink,.412)
  m.box(pink,0,h+.317,-.143,w,.692,.329)
  m.archFill(pink,panelX,h+.636,.027,1.327,.681,10)
  m.arch(blush,panelX,h+.643,.139,1.327,.687,.105,.2,11)
  drain(m,r-.045,-.23,h,.139)
}
export default function build(m){
  section(m,'zmaja',plot=>{
    const a=plot(149626625,{h:22.25,c:lime,ref:8,end:0,finish:3})
    a.side(8,0,F=>fifty(F,true))
    a.side(7,8,F=>fifty(F,false))
    a.side(6,7,F=>fifty(F,false))
    a.rear([1,2,3,4,5],6,3.636,2.419)
    const b=plot(392648770,{h:8.973,c:pink,ref:1})
    b.side(1,2,pinkCorner)
    b.side(0,1,F=>{
      const {l,r,h}=F
      range(4,l+1.979,r-1.497,(x,i)=>{
        sash(m,x,6.197,.069,1.244,2.252,{frame:light,trim:pink,fan:true,reveal:true,brow:true})
        if(i<3)sash(m,x,2.473,.078,1.213,1.628,{frame:light,trim:pink,fan:true})
        else door(m,x,F.y(x),.113,1.418,3.237,0x503c36)
      })
      crown(F,h,pink)
    })
    b.rear([2,3,4],2,2.858,1.99)
    const c=plot(1225284707,{ref:2,h:10.796,c:0xede6d9})
    c.side(2,3,F=>{
      retail(F,[['Fox Caffe',5.32,'cafe',0x242528,light,{font:'serif',italic:.206}]],3.897)
      for(const s of both)for(const y of [5.541,8.733])sash(m,1.109*s,y,.094,1.249,2.246,{frame:light,fan:true})
      if(m.near)ac(m,-1.9,4.574,.102)
      crown(F)
    })
    c.rear([3,4],3,3.963,2.138)
  })
}
