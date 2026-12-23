
import {
  parcel,bays,frameRow,rear,ledge,cornice,pilaster,shops,sash,ink,ribbon,rail,bow,
  trim,stone,bone,iron,glass,steel,both,cooler,roofRoom,address,notices
} from './press-kit.mjs'
const centre=[266,-600]
function institute(m){
  parcel(m,centre,393188938,[6,7],20.973,0xbfb6a5,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6,'',0x544a3d,bone,'glass'],[4,'24',0x3c3630],
        [8,'English Language Institute',0xded9c9,0x483f35,'books',{trim:trim,sign:{font:'narrow',lit:false}}]
      ],0,4.303)
      // Perforated sunburst pattern on the lower glass at the Dom omladine end.
      if(m.near)for(const x of [w*.5-1.658,w*.5-6.451]){
        for(let i=0;i<15;i++){
          const a=i*2*Math.PI/15
          m.rod(0xe6dfc6,[x+.592*Math.cos(a),1.526+.592*Math.sin(a),.841],
            [x+1.206*Math.cos(a),1.526+1.206*Math.sin(a),.841],.044,4,.092)
        }
      }
      for(let r=0;r<5;r++){
        const y=6.154+3.208*r
        frameRow(m,w,y,6,{width:.737,height:1.966,frame:0x968673,parts:3,blinds:.39,ac:.152})
        if(r<4)for(const s of both){
          const x=s*4.694
          m.box(0x9e8d77,x,y-1.412,.457,5.968,.197,1.133,'b')
          m.box(0xb1a58f,x,y-1.127,.961,5.927,.511,.143,'b')
          if(m.near){
            m.box(0x695f52,x,y-.491,.96,5.849,.047,.086)
            bays(5.957,13,u=>m.wall(0x635948,x+u,y-.706,1.001,.042,.397),.041)
            for(const t of both)m.box(0xb7ac96,x+t*2.899,y-1.149,.445,.178,.514,1.019)
          }
        }
      }
      cornice(m,w,20.951,trim,.644)
      ledge(m,w,4.454,.45,.263)
      roofRoom(m,w,20.966,.584)
    })
    rear(m,side,[[1,2],[2,3],[3,4]],5,3.208)
  })
}
function cafe(m){
  const concrete=0x938678
  parcel(m,centre,393188939,[2,6],25.439,concrete,(front,side)=>{
    front((w,g)=>{
      // Four small kinks in the survey fall within the depth of the shop box.
      m.box(concrete,0,12.378,.32,w-.13,26.022,1.149,'b')
      shops(m,w-.11,g,[[7,'Moj Caffe',0x39332d,0xffe5b3,'glass',{awning:0x403731,length:.831}],[3,'26',iron]],.893,4.225)
      for(let j=0;j<7;j++){
        const y=6.015+j*2.915
        for(const s of both){
          const x=s*2.284
          sash(m,x,y,.91,2.986,1.937,{parts:3,blinds:.334,frame:0x7b6c5f})
          if(m.near&&j%2===(s+1)/2)cooler(m,x+.826,y-1.121,1)
        }
        if(j<6)rail(m,0,y-1.386,.913,5.88,0x685d55,.924,.737)
      }
      for(const s of both)m.box(trim,s*(w*.5-.326),14.683,.893,.531,20.782,.212,'btd')
      cornice(m,w,25.443,trim,1.366)
    })
    rear(m,side,[[0,1]],7,2.915)
  })
}
function willow(m){
  const grey=0xa69f94
  parcel(m,centre,393188940,[9,11],23.142,grey,(front,side)=>{
    front((w,g)=>{
      m.box(grey,0,11.227,.038,w,23.714,.598,'b')
      shops(m,w,g,[
        [4,'Willow',0x464138,bone,'glass',{awning:0x564b3b,sign:{font:'serif'}}],
        [2,'28',iron],[4,'YUMZY',0xb55b3f,bone,'bakery'],[3,'Кључ',0xe0d6bf,0x962e25,'fashion',{sign:{lit:false}}]
      ],.329,4.21)
      for(let j=0;j<6;j++){
        const y=6.182+j*3.034
        frameRow(m,w,y,4,{height:2.131,z:.35,width:.743,frame:0xb9ada1,parts:2,blinds:.47,ac:.133})
        if(j<5)for(const s of both){
          if(j%2===0)bow(m,s*w*.225,y-1.398,.351,5.461)
          else rail(m,s*w*.225,y-1.338,.362,5.428,0x716154,.984,1.012)
        }
      }
      cornice(m,w,23.146,trim,.987)
      ledge(m,w,4.301,.908,.147)
    })
    rear(m,side,[[6,7],[0,1]],6,3.034)
  })
}
function eurocentar(m){
  const brick=0xad755b
  parcel(m,centre,393188941,[7,9],27.891,brick,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [4,'NALED',0x465850,bone,'bank'],[8,'EUROCENTAR',0x464746,stone,'glass',{sign:{font:'book'}}],
        [4,'Соло',0x493830,stone,'fashion']
      ],0,4.516)
      if(m.near){
        for(const s of both){
          notices(m,s*3.714,2.036,.938,1.011,1.669,0x364643,'30')
          m.box(steel,s*3.457,4.494,.824,.16,.191,1.739)
          m.rod(steel,[s*3.457,4.485,1.603],[s*3.457,5.489,.238],.04,5)
        }
      }
      ledge(m,w*.662,4.47,1.733,.216,0x444444)
      // The inset central curtain wall rises two modules above the returns.
      for(let j=0;j<7;j++){
        const y=6.209+3.25*j
        ribbon(m,j%2?0x75868e:0x677b87,-.23,y,.374,w-4.091,3.214,6,0x393f40,.61)
        m.wall(0x454a49,-.23,y+1.616,.429,w-4.068,.058)
        if(m.near)m.wall(0x353f41,-.23,y-.056,.445,w-4.073,.053)
      }
      for(const s of both){
        const a=s*6.734-.183
        m.box(brick,a,13.728,.048,1.916,27.678,.507,'bd')
        ribbon(m,0x687581,s*(w*.5-.316),15.871,.369,.641,22.879,1,0x494949)
        if(m.near)for(let j=0;j<64;j++)m.wall(0x956247,a,.252+j*.426,.321,1.838,.027)
      }
      m.box(0x484e51,-.198,28.216,-1.608,w-4.416,1.571,3.829)
      ledge(m,w-.317,27.788,.445,.144,steel)
      roofRoom(m,w,27.896,.417)
    })
    rear(m,side,[[0,1],[1,2],[2,3],[3,4],[4,5]],7,3.25)
  })
}
export default function build(m){institute(m);cafe(m);willow(m);eurocentar(m)}
