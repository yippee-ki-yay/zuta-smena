// Bulevar despota Stefana, looking back from Braće Jugovića.
import {parcel,plots,roofRoom,ledge,cornice,pilaster,bays,sash,shops,rear,both,rail,
  amber,trim,stone,iron,bone,steel,ink,doorway,plaque,arched,lintel,blockwork,
  joints,dormer,range,pi,sconce,tint} from './francuska-kit.mjs'

const origin=[153,-717], lime=0xe2dbcd, facing=0xb1a598, marble=0xe6e3dc
const stage=0x27262c, rust=0x985b43

// The east wall has six tall arches. The current black exhibition
// backings, including the two under the street gable, replace older glass.
function cinema(m,w,g,n){
  const front=n===2, width=front?2.052:1.739
  blockwork(m,w,-.821,3.81,facing,8,.103)
  joints(m,w,3.92,8.803,11,.039,0xb5a693)
  ledge(m,w,3.954,.141,.182,lime)
  cornice(m,w,9.367,lime,.396)
  ledge(m,w,9.547,.155,.098,trim)
  ledge(m,w,13.695,.22,.181,lime)
  cornice(m,w,14.537,lime,.556,true)
  for(const s of both)pilaster(m,s*(w*.5-.252),9.324,13.836,.411,lime,.169)
  bays(w,n,(x,b,j)=>{
    const entry=front&&j===1
    const low=g(x,.31)
    if(!entry){
      m.box(0x494340,x,1.821,.148,width,2.705,.099,'b')
      if(m.near){
        m.wall(0x25232a,x,1.812,.222,width-.166,2.518)
        if(j%2===0){
          // A set of original festival posters, lit behind their glass.
          const y=1.807
          m.lit(()=>m.wall([0x835039,0,0x42536d,0,0x874335][j],x,y,.249,width-.186,2.476))
          m.archFill(0xd1b083,x-.171,y,.274,.426,.46,10)
          m.archFill(stage,x+.113,y-.137,.291,.501,.544,10,.193)
          ink(m,'БАЛКАН',x,y-.727,.297,width-.357,.218,bone)
        }else{
          ink(m,'ФОНДАЦИЈА',x,1.956,.239,width-.28,.122,bone,{font:'narrow'})
          ink(m,'САША МАРЧЕТА',x,1.734,.244,width-.36,.119,bone,{font:'narrow'})
        }
      }
    }else{
      doorway(m,x,low,.169,width,2.969-low,iron)
      m.box(stage,x,3.336,.263,width+.489,.641,.493,'b')
      ink(m,'БАЛКАН',x,3.344,.536,width+.214,.381,bone,{font:'serif'})
      for(const s of both)sconce(m,x+s*1.372,2.368,.083)
      plaque(m,x+1.53,1.49,.172,.584,.396,0x365370,'6а',bone)
    }
    arched(m,x,4.729,.065,width,3.28,lime,{shade:stage,blind:true,depth:.264,n:14})
    if(m.near){
      const y=8.009-width*.5
      for(let k=1;k<8;k++){
        const a=k*pi/8,r=width*.5+.134
        m.rod(0xa09887,[x+r*Math.cos(a),y+r*Math.sin(a),.096],[x+(r+.683)*Math.cos(a),y+(r+.683)*Math.sin(a),.096],.021,3)
      }
      if(j%2===0){
        // Bent film strip motif on the blackout panels.
        for(let k=0;k<2;k++)m.arch(0xababae,x,5.87+(.502*k),.142,.337,.251,.056,.027,12,.152)
        m.box(0xd6c39d,x-.334,5.911,.137,.064,1.216,.044,'b')
      }else{
        ink(m,'BIOSKOP',x,6.414,.136,width*.711,.164,bone,{font:'book'})
        ink(m,'BALKAN',x,6.12,.136,width*.726,.216,bone)
      }
    }
    const wide=front?1.716:1.462
    m.box(0x8b8276,x,11.187,.045,wide,2.124,.116,'b')
    if(m.near){
      for(const s of both)m.box(lime,x+s*(wide*.5+.082),11.2,.123,.152,2.277,.233,'b')
      for(let k=0;k<9;k++)m.wall(0x766f67,x,10.312+.224*k,.121,wide-.072,.027)
    }
    lintel(m,x,12.432,.183,wide+.64,lime)
    ledge(m,wide+.362,10.047,.224,.114,lime,x)
    if(front&&m.near){
      for(const s of both)m.box(facing,x+s*1.168,12.164,.148,.183,.407,.248,'b')
      m.arch(lime,x,12.703,.231,1.134,.276,.134,.2,12)
      m.archFill(facing,x,12.713,.122,1.143,.264,13)
    }
  },front?.838:.902)
}

// The mansard is lower than no. 6. Its red tiled return and three
// pairs of windows are legible all the way across the square.
function roof(m,w){
  const d=29.442, inset=2.929, b=14.492,t=17.164,h=w*.5
  const p=[[-h,b,0],[h,b,0],[h,b,-d],[-h,b,-d]]
  const q=[[-h+inset,t,-inset],[h-inset,t,-inset],[h-inset,t,-d+inset],[-h+inset,t,-d+inset]]
  for(let j=0;j<4;j++)m.face(rust,p[j],p[(j+1)%4],q[(j+1)%4],q[j])
  m.face(tint(rust,.88),...q)
  for(const x of [-1.9,1.9])dormer(m,x,b+.116,-.673,2.283,1.731,2.688,rust)
  m.at(-h,b,-d*.5,pi*.5,()=>{
    for(const x of [-8.353,-1.247,9.311])dormer(m,x,.183,-.721,2.725,1.644,3.071,rust)
  })
  if(m.near){
    for(const x of [-2.914,1.064]){
      m.box(0xcdbda4,x,t+.428,-d*.42,1.182,1.047,.711,'d')
      m.box(trim,x,t+1.007,-d*.42,1.286,.129,.842,'d')
    }
  }
}
function narrow(m,w,g){
  shops(m,w,g,[[2.19,'6',0x343435,bone],[5.4,'Aurelio',0x353139,0xe2c39a,'bakery',{sign:{font:'serif',slant:.132}}],[4.7,'',0x484953,bone,'glass']],0,4.306)
  const stucco=0xd6d1c9, stonework=0x8e8880
  const x=-w*.268
  const skin=[[-2.288,-.06],[-2.288,.639],[-1.626,.977],[0,1.174],[1.626,.977],[2.288,.639],[2.288,-.06]]
  m.plan(stucco,skin.map(([u,z])=>[x+u,z]),4.499,21.867)
  m.box(0xcec8bd,2.266,12.813,.119,7.193,17.11,.272,'b')
  for(let r=0;r<5;r++){
    const y=6.143+3.346*r
    for(const s of both)m.at(x+s*.999,0,.998,-s*.121,()=>{
      sash(m,0,y,.072,1.698,1.908,{parts:2,blinds:.48,frame:bone})
    })
    m.box(stonework,2.352,y,.279,5.546,2.066,.242,'b')
    for(const s of both)sash(m,2.352+s*1.347,y,.419,2.463,1.967,{frame:trim,parts:3,blinds:.59})
    if(m.near){
      m.box(stucco,2.352,y,.442,.288,2.091,.177,'b')
      if(r===0||r===3)m.box(steel,4.45,y-1.212,.567,.701,.418,.328)
    }
  }
  pilaster(m,x,4.463,21.35,.255,stone,1.198,2)
  ledge(m,w,4.347,1.253,.222,stone)
  ledge(m,w,21.422,.362,.181,trim)
  roofRoom(m,w,21.545,.79,5.81,stucco)
}
function grey(m,w,g){
  // The representation is upstairs. Its nameplate belongs by the
  // apartment entrance, not above a retail window.
  shops(m,w,g,[[2.28,'4',0x5e564b,bone],[8.416,'',0x464440,bone,'glass']],0,4.276)
  const x=-w*.5+2.511
  plaque(m,x,2.083,.876,1.69,.404,0x947d50,'РЕПУБЛИКА СРПСКА',bone)
  ledge(m,w,4.218,.859,.253,0x918674)
  for(let k=0;k<4;k++){
    const y=6.22+k*3.454
    m.box(0x746f66,0,y,.063,w*.734,2.018,.162,'b')
    for(const s of both){
      sash(m,s*w*.178,y,.184,w*.326,1.846,{frame:0xa6a199,parts:4})
      if(m.near)for(let j=0;j<5;j++)m.box(0x857e73,s*.521,y-.784+j*.397,.256,.133,.143,.115,'b')
    }
    m.box(0xb1a695,0,y,.176,.887,1.917,.217,'b')
    ledge(m,w*.761,y+1.072,.325,.16,trim)
    if(k===0)rail(m,0,4.58,.025,w*.742,iron,.78,.561)
  }
  ledge(m,w,18.016,.37,.263,trim)
  roofRoom(m,w,18.151,.494)
}
export default function build(m){
  parcel(m,origin,plots[393068156],[3,4],14.471,lime,(front,side)=>{
    front((w,g)=>{cinema(m,w,g,2);roof(m,w)})
    side(2,3,(w,g)=>cinema(m,w,g,6))
    rear(m,side,[[0,2]],2,4.85,6.245)
  })
  parcel(m,origin,plots[393068155],[4,5],21.45,0xcfc8bb,(front,side)=>{
    front((w,g)=>narrow(m,w,g))
    rear(m,side,[[0,2]],5,3.347,6.143)
    rear(m,side,[[3,4]],2,3.347,16.18)
  })
  parcel(m,origin,plots[864972711],[2,3],18.053,0xaaa092,(front,side)=>{
    front((w,g)=>grey(m,w,g))
    rear(m,side,[[0,1]],4,3.454,6.22)
  })
}
