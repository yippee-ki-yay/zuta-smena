import {lot,bays,ledge,shops,ribbon,ink,iron,stone,steel,bronze,amber,bone,pi,both,canopy} from './kolar-kit.mjs'
import {relative} from './ground.mjs'
const centre=[139,-690],copper=0x617074,pane=0x425e67
function clock(m){
  const x=91.58,z=-659.19,black=0x232426,gold=0xba9459
  m.at(x-centre[0],relative(x,z,...centre),z-centre[1],.216,()=>{
    m.lathe(0xa9a8a0,0,0,0,[[2.226,-.51],[2.226,.162],[2.067,.162],[2.067,.319],[1.855,.319],[1.855,.469],[1.612,.469],[1.612,.626],[1.338,.626],[1.338,.791],[0,.791]],8,pi/8,false)
    m.box(black,0,1.565,0,1.642,1.574,1.642)
    for(const h of [.849,2.272])m.box(gold,0,h,0,1.697,.038,1.697)
    m.box(black,0,2.359,0,1.812,.162,1.812)
    m.lathe(black,0,0,0,[[.577,2.419],[.577,2.587],[.454,2.636],[.352,2.865],[.227,3.114],[.172,6.964],[.214,7.126],[.407,7.317]],12)
    for(const h of [3.071,6.933])m.drum(gold,0,h,0,.24,.052,10)
    m.box(black,0,7.925,0,1.334,1.289,1.334)
    m.lathe(black,0,0,0,[[.922,8.547],[.936,8.683],[.616,8.701],[.31,8.875],[.179,8.94],[0,8.996]],8)
    if(m.near)m.ball(gold,0,9,.01,.114,.124,.114,7,5)
    m.radial(4,0,0,()=>{
      for(const y of [1.275,1.967]){
        m.wall(gold,0,y,.841,1.161,.539)
        m.wall(black,0,y,.863,1.106,.481)
      }
      if(m.near)ink(m,'БЕОГРАД',0,1.977,.876,.879,.148,gold,{lit:false,font:'serif'})
      m.rod(black,[0,7.927,.655],[0,7.927,.783],.714,m.near?24:10,.675,true)
      m.lit(()=>m.rod(0xe9e4d3,[0,7.927,.785],[0,7.927,.798],.543,m.near?28:10,.543,true))
      if(!m.near)return
      for(let k=0;k<12;k++){
        const a=k*pi/6
        m.rod(black,[.437*Math.cos(a),7.927+.437*Math.sin(a),.819],[.514*Math.cos(a),7.927+.514*Math.sin(a),.819],.019,4)
      }
      for(const [u,v]of [[-.247,.149],[.345,.226]])m.rod(black,[0,7.927,.822],[u,7.927+v,.822],.032,5)
      m.rod(gold,[0,7.927,.819],[0,7.927,.861],.064,9,.051,true)
    })
  })
}
function tower(m,x,w,ad=false){
  const r=w*.5
  m.at(x,0,.092,0,()=>{
    m.box(0x9faaa6,0,8.206,.589,w,9.156,1.329,'b')
    m.arch(steel,0,12.719,1.229,r-.117,2.495,.176,4.52,m.near?16:8)
    m.archFill(0x385660,0,12.753,1.216,r-.155,2.484,12)
    m.reflect(()=>m.wall(pane,0,8.221,1.271,w-.283,9.132))
    if(ad){
      m.lit(()=>{
        m.wall(0x277b9a,0,8.393,1.342,w-.322,8.919)
        m.archFill(0x2487a2,0,12.805,1.341,r-.16,2.397,11)
      })
      if(m.near){
        m.wall(0xefe9dd,0,12.407,1.395,w-.643,1.742)
        ink(m,'СЛЕТ',0,12.433,1.421,w-.906,.496,0x83382f,{lit:false})
        m.arch(bone,0,8.274,1.409,r*.655,1.688,.132,.11,14,0,0,pi*2)
        m.arch(0x44abba,0,8.274,1.417,r*.457,1.196,.126,.1,14,0,0,pi*2)
      }
    }else if(m.near){
      bays(w,4,(u,b)=>m.box(0xc8c9c0,u+b/2,8.16,1.362,.098,9.246,.138,'btd'),.133)
      for(let i=0;i<=6;i++)m.box(stone,0,3.911+i*1.478,1.35,w-.122,.088,.099,'b')
      m.arch(stone,0,12.783,1.345,r*.548,1.282,.074,.139,11)
      for(let n=1;n<8;n++){
        const a=n*pi/8
        m.rod(stone,[r*.554*Math.cos(a),12.783+1.282*Math.sin(a),1.338],[(r-.166)*Math.cos(a),12.783+2.413*Math.sin(a),1.338],.045,5)
      }
    }
  })
}
function adBoard(m,x,w,text,c){
  m.box(iron,x,13.356,.511,w,3.282,.214)
  m.wall(0xe5dfd2,x,13.358,.639,w-.19,3.086)
  if(!m.near)return
  for(const s of both)m.box(steel,x+s*w*.41,12.51,.357,.091,4.965,.123)
  if(text)ink(m,text,x,13.827,.677,w*.878,.821,c,{font:'narrow',lit:false})
  m.wall(c,x,12.637,.691,w*.57,.274)
}
function glazing(m,w){
  const n=Math.round(w/1.548)
  for(let r=0;r<2;r++){
    const y=5.889+r*3.675
    ribbon(m,pane,0,y,.201,w-.033,3.574,n,copper,.649)
    ledge(m,w,y+1.796,.434,.114,copper)
  }
  bays(w,n,(x,b)=>m.box(copper,x-b/2,7.757,.296,.093,7.412,.179,'btd'),0)
  ledge(m,w,11.595,.309,.341,steel)
  ledge(m,w,4.095,1.146,.252,iron)
}
export default function build(m){
  clock(m)
  lot(m,centre,60746887,[16,0],11.719,0xb4b6b1,(front,side)=>{
    front((w,g)=>{
      glazing(m,w)
      shops(m,w,g,[[17,'',iron],[10,'',0x564c3f],[14,'',iron],[17,'',0x383e3a]],0,4.061)
      tower(m,-w*.296,5.743)
      tower(m,w*.232,5.137,true)
      adBoard(m,-w*.411,7.484,'',0xb63237)
      adBoard(m,-w*.033,13.684,'СТЕФАНОВ ГРАД',0x8d2420)
      for(const j of [-.391,-.211,.177,.339])canopy(m,w*j,3.491,.616,6.351,1.746,j>0?0x9d3828:0x322d26)
    })
    side(0,3,(w,g)=>{
      glazing(m,w)
      shops(m,w,g,[[9,'Pizzeria Trg',0xb52f28,amber,'glass',{awning:0xe5c896}],[11,'',iron]],0,4.041)
      adBoard(m,-3.275,6.714,'BEL MONDO',0x764d3a)
    })
    side(3,5,(w,g)=>{
      glazing(m,w)
      shops(m,w,g,[[9,'',iron],[6,'Tea talk',0x5f4d37,bone,'glass',{awning:0xe3bf79}],[4,'',iron]])
    })
    side(13,16,w=>glazing(m,w))
    side(5,6,w=>glazing(m,w))
  },3,copper)
  lot(m,centre,1370990329,[3,4],10.899,0xb4b6b1,(front,side)=>{
    front(w=>glazing(m,w))
    side(0,1,w=>glazing(m,w))
  },3,copper)
}
