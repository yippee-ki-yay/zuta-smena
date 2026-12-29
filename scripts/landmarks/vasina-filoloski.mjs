// Former school building at Studentski trg 3. The middle entrance and
// both side risalits step out by different amounts in the cadastral ring.
import {section,range,crown,sash,ink,mould,door,both,light,brass,tint,blue,address,tympanum} from './vasina-kit.mjs'
const plaster=0xb4ac9e,base=0xcbc0ae,ivory=0xe2dace,limestone=0xd1c9bb,zinc=0x655f57
function windowTop(m,x,y,z,tooth){
  if(!m.near)return
  mould(m,x,y,z,1.819,.122,.316,limestone)
  mould(m,x,y+.131,z,1.617,.121,.121,ivory)
  for(const d of both){
    const u=x+d*.298
    if(tooth){
      m.rod(0xbfb5a5,[x,y+.341,z+.246],[x+d*.559,y+.243,z+.239],.103,4,.061)
      m.ball(ivory,u,y+.241,z+.187,.091,.146,.082,5,4)
    }
    m.box(ivory,x+d*.674,y-.201,z+.17,.137,.294,.164,'b')
  }
  m.box(ivory,x,y+.217,z+.198,.301,.515,.17,'b')
  m.ball(limestone,x,y+.399,z+.269,.163,.18,.083,7,4)
}
function row(F,num,out=0,mid=false){
  const {m,l,r,w,h,y,b}=F,z=out+.04
  m.dressed(()=>mould(m,0,(b+5.417)*.5,-.065,w,5.417-b,z+.07,base),2)
  mould(m,0,b/2+.451,z,w,.92-b,.155,0xb6aea3)
  mould(m,0,5.29,z,w+.099,.208,.424,ivory)
  mould(m,0,5.575,z,w+.056,.281,.224,base)
  if(m.near){
    for(let k=0;k<11;k++)m.wall(0x897f70,0,1.14+k*.371,z+.019,w,.028)
    range(Math.floor(w/.412),l+.161,r-.161,x=>m.box(ivory,x,16.02,z+.287,.177,.291,.328,'b'))
  }
  const interval=w/num
  range(num,l+interval/2,r-interval/2,(x,j)=>{
    const a=mid&&Math.abs(j-(num-1)*.5)<.1
    if(!a){
      const h=2.734,bot=mid?1.623:1.604
      const drawn=sash(m,x,bot+h/2,z+.049,1.355,h,{n:3,frame:ivory,trim:limestone,fan:true,reveal:true})
      if(m.near&&drawn){
        mould(m,x,4.518,z+.057,1.768,.208,.179,limestone)
        mould(m,x,4.61,z+.114,.249,.438,.246,ivory)
        if(j%3!==2&&Math.max(y(x-.6),y(x+.6))<.4){
          m.wall(0x655f5a,x,.633,z+.23,1.178,.287)
          range(7,x-.516,x+.516,q=>m.wall(0x373437,q,.631,z+.249,.034,.287))
        }
      }
    }
    for(const [f,t]of [[0,7.791],[1,12.867]]){
      const angle=mid&&f===1
      const height=f?2.844:2.78
      sash(m,x,t,z+.034,mid?1.766:1.438,height,{n:3,frame:light,trim:ivory,reveal:true,fan:true,arch:angle?.313:0,
        blind:!mid&&(j+f*9)%13===6?.397:0})
      windowTop(m,x,t+height/2+.207,z+.045,true)
      if(m.near){
        mould(m,x,t-height/2-.414,z+.019,mid?2.18:1.699,.414,.089,limestone)
        mould(m,x,t-height/2-.394,z+.111,mid?1.962:1.485,.322,.054,plaster)
      }
    }
    if(m.near&&j!==0){
      const u=x-interval/2
      mould(m,u,10.643,z-.11,.335,9.949,.303,limestone)
      mould(m,u,15.638,z,.654,.284,.318,ivory)
      mould(m,u,5.997,z,.501,.419,.393,base)
      if(!mid)m.lit(()=>m.wall(0xffdeb0,u,6.359,z+.259,.214,.093))
    }
  })
  for(const d of both){
    const x=d*(w/2-.177)
    mould(m,x,10.61,z-.043,.344,10.064,.319,base)
    mould(m,x,15.469,z,.513,.312,.372,ivory)
    if(m.near)for(let j=0;j<11;j++)mould(m,x,1.256+j*.367,z+.044,.356,.321,.161,base)
  }
  m.at(0,0,z,0,()=>crown(F,h,limestone,.617))
  mould(m,0,h-.771,z,w+.11,.219,.398,ivory)
  mould(m,0,h-1.257,z,w+.067,.107,.224,limestone)
  if(mid){
    const g=y(0)
    mould(m,0,g+2.071,z,3.291,4.441,.163,limestone)
    door(m,0,g+.093,z+.206,2.75,3.919,0x4c4034,0x312d2a,true)
    for(const d of both){
      m.drum(ivory,d*1.708,2.656,z+.623,.227,4.116,9,.203)
      mould(m,d*1.705,.418,z+.062,.609,.846,.787,base)
      mould(m,d*1.705,4.624,z+.192,.711,.237,.771,ivory)
      if(m.near)m.rod(0x8e8380,[1.304*d,5.771,z+.58],[1.754*d,7.913,z+2.436],.042,5)
    }
    mould(m,0,4.962,z+.094,4.556,.369,1.11,base)
    ink(m,'ФИЛОЛОШКИ ФАКУЛТЕТ',0,4.941,z+1.228,4.113,.202,0x524938,{font:'book',lit:false})
    m.box(brass,-2.443,2.737,z+.155,.788,.739,.139,'b')
    address(m,2.623,2.65,z+.103,'3')
    mould(m,0,h+.314,z-.882,w+.231,.682,1.588,base)
    mould(m,0,h+.754,z-.882,w+.38,.184,1.749,ivory)
    tympanum(m,0,h+.873,z+.433,5.916,1.03,light)
  }
}
export default function build(m){
  section(m,'filoloski',plot=>{
    const a=plot(393487509,{h:16.763,ref:21,end:34,finish:2,c:plaster,roof:0x8b6454})
    for(const [i,j,n] of [[21,22,2],[23,24,4],[25,26,2],[27,28,3],[29,30,2],[31,32,3],[33,34,2],[15,21,9],[34,35,8],[35,0,10]]){
      a.side(i,j,F=>{
        row(F,n,0,i===27)
        const {w,l,r,h}=F
        m.face(0x8d5440,[l,h+.024,.183],[r,h+.024,.183],[r-1.982,h+2.021,-5.983],[l+1.982,h+2.021,-5.983])
      })
    }
    a.rear([1,2,7,9,12,13,14],3,3.221,3.109)
  })
}
