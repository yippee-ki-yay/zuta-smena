// The 1840 house and secondary buildings of the Pedagogical Museum at
// the top of Uzun Mirkova. The columns leave the stone base visible.
import {section,range,both,sash,ink,drain,mould,crown,door,brass,address,light,cream,pi,tint} from './vasina-kit.mjs'
const yellow=0xe4c98d,white=0xeee2cc,base=0xd1b88e,roof=0xad4e31,shadow=0x726048
function old(F,n,front=false){
  const {m,w,l,r,h,b,y}=F
  const pitch=(w-.813)/n
  m.dressed(()=>mould(m,0,(b+1.754)/2,-.028,w,1.754-b,.231,base),2)
  mould(m,0,1.724,.008,w+.038,.143,.336,white)
  mould(m,0,2.721,.013,w,.156,.222,white)
  mould(m,0,2.585,.013,w,.048,.192,shadow)
  range(n,l+.403+pitch/2,r-.403-pitch/2,(x,i)=>{
    const side=(!i||i===n-1)
    sash(m,x,4.134,.033,1.425,2.677,{fan:true,n:2,frame:light,trim:white,reveal:true,brow:side,glass:0x464341})
    if(m.near){
      mould(m,x,5.522,.06,1.759,.156,.186,white)
      for(const d of both)mould(m,x+d*.828,4.18,.046,.192,2.886,.201,white)
      const under=.91
      mould(m,x,under,.201,1.036,.848,.042,white)
      m.wall(0x33302f,x,under,.251,.857,.638)
      for(const d of both)for(let i=-2;i<=2;i++){
        const a=i*.234
        const x1=Math.max(a-.317,-.423),x2=Math.min(.423,a+.317)
        m.rod(0xb0a38c,[x+x1,under+(x1-a)*d,.266],[x+x2,under+(x2-a)*d,.266],.023,4)
      }
    }
  })
  for(const d of both){
    for(const t of [.729,pitch+.168]){
      const x=d*(w/2-t)
      mould(m,x,3.828,.027,.674,4.188,.266,white)
      mould(m,x,5.965,.046,.867,.223,.293,base)
      mould(m,x,6.122,.046,.974,.148,.355,white)
    }
  }
  if(front){
    range(4,-pitch*1.473,pitch*1.473,(x,i)=>{
      const a=x+Math.sign(x)*(i===0||i===3?-.693:.016)
      m.drum(white,a,3.865,.397,.338,4.267,12,.302)
      if(m.near)for(let k=0;k<7;k++){
        const t=(k-3)*.47
        m.rod(0xc8bda9,[a+.322*Math.sin(t),1.881,.397+.322*Math.cos(t)],
          [a+.301*Math.sin(t),5.812,.397+.301*Math.cos(t)],.016,4)
      }
      m.drum(base,a,5.951,.397,.394,.195,13,.449)
      m.drum(white,a,6.073,.397,.483,.111,13)
      m.box(white,a,6.161,.362,1.093,.096,.994)
    })
    mould(m,0,6.683,.04,w,.949,.689,0xecd8b3)
    ink(m,'ПЕДАГОШКИ МУЗЕЈ',0,6.68,.809,7.331,.397,0x504433,{font:'book',space:.159,lit:false,depth:.058})
    address(m,l+.334,2.437,.345,'14')
  }
  crown(F,h,white,front?.927:.583)
  mould(m,0,7.182,.044,w+.128,.181,front?.805:.479,white)
  if(m.near)for(const d of both)drain(m,d*(w*.5-.169),b,h,.334)
}
function hip(m,y,w,d,top,c=roof){
  const a=w/2+.439,b=d+.436
  const g=Math.max(.221,a-d*.452)
  const u=y+top,z=-d*.5
  const L=[-a,y,.436],R=[a,y,.436],Q=[a,y,-b],P=[-a,y,-b],A=[-g,u,z],B=[g,u,z]
  m.face(c,L,R,B,A);m.face(tint(c,.81),Q,P,A,B)
  m.tri(tint(c,.923),P,L,A);m.tri(tint(c,.971),R,Q,B)
  if(m.near){
    for(const [p,q] of [[L,A],[R,B],[Q,B],[P,A],[A,B]])m.rod(0xb56443,p,q,.117,6)
    range(Math.ceil(w/.246),-a+.04,a-.04,x=>m.rod(0x8c4028,[x,y+.021,.423],[x*g/a,u+.012,z],.031,4))
  }
  for(const d of both){
    m.box(0xbf8a64,g*.813*d,u+.084,z-.482,.726,2.445,.567,'d')
    m.box(0x804532,g*.813*d,u+1.331,z-.482,.873,.247,.742)
  }
}
export default function build(m){
  section(m,'realka',plot=>{
    const a=plot(38575534,{c:yellow,ref:0,h:7.696,finish:2,roof})
    a.side(0,1,F=>{old(F,5,true);hip(m,F.h,F.w,15.953,2.793)})
    a.side(1,3,F=>old(F,4))
    a.side(6,0,F=>old(F,3))
    a.rear([3,4,5],1,3.34,4.031)
    const b=plot(38575535,{ref:0,c:0xe9c78e,h:6.442,finish:2,roof})
    b.side(0,1,F=>{
      const {w,l,r,h,y}=F
      mould(m,0,.471,.025,w,1.887,.117,base)
      range(3,l+1.942,r-1.855,(x,k)=>{
        if(k!==1)sash(m,x,3.079,.03,1.43,2.556,{fan:true,reveal:true,brow:true,trim:light,frame:0x4b4332})
        else door(m,x,y(x),.196,1.974,4.133,0x4d4336,0x362e28,true)
        if(m.near)for(const d of both)mould(m,x+d*1.161,3.053,.088,.198,3.582,.194,white)
      })
      address(m,l+.395,1.986,.096,'1')
      crown(F,h,white,.527)
      ink(m,'ПЕДАГОШКИ МУЗЕЈ',0,5.347,.173,5.127,.224,0x6a5440,{font:'book',lit:false,space:.183})
      m.rod(0x90938e,[-1.298,4.737,.13],[-1.298,6.142,1.679],.055,6)
      for(let i=0;i<3;i++){
        const p=(u,v)=>[-1.298+.46*u-.046*v,6.121-.487*v-.067*u,1.672-.103*u-.419*v]
        m.face([0xb12629,0x223774,light][i],p(0,i),p(1,i),p(1,i+1),p(0,i+1))
        m.face([0xb12629,0x223774,light][i],p(0,i+1),p(1,i+1),p(1,i),p(0,i))
      }
    })
    b.side(1,2,F=>{
      range(7,F.l+2.217,F.r-2.272,u=>sash(m,u,3.366,.04,1.477,2.481,{reveal:true,brow:true,trim:white,fan:true}))
      crown(F,F.h,white,.537)
      hip(m,F.h,F.w,10.417,2.696)
    })
    b.rear([2,3,5],1,3.335,3.156)
    const c=plot(393277312,{ref:4,c:0xe8d6b4,h:10.637,finish:2,roof:0x7f5c49})
    c.side(4,0,F=>{
      range(6,F.l+1.648,F.r-1.648,x=>{
        for(const t of [2.777,7.501])sash(m,x,t,.032,1.478,2.68,{fan:true,reveal:true,frame:white,brow:t>4,pediment:t>4})
      })
      mould(m,0,4.954,.021,F.w,.318,.276,white)
      crown(F,F.h,white,.518)
      hip(m,F.h,F.w,8.429,1.877,0x77483c)
    })
    c.rear([0,1,2,3],2,3.263,2.984)
  })
}
