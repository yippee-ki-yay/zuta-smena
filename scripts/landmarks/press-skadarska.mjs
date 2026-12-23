
import {
  parcel,bays,frameRow,rear,ledge,pilaster,shops,sash,ink,rail,solid,cooler,
  trim,stone,bone,iron,steel,both,roofRoom,notices,cornice,address
} from './press-kit.mjs'
const centre=[228,-656]

function corner(m){
  // Continuous curved parapet follows both streets at Braće Jugovića 23.
  const cream=0xe9decb
  parcel(m,centre,392733867,[1,2],21.034,cream,(front,side)=>{
    const balcony=[
      [190.84,-649.778],[189.873,-649.778],[189.812,-647.35],[189.94,-646.543],
      [190.26,-645.626],[190.71,-644.826],[191.358,-644.099],[192.239,-643.563],
      [193.386,-643.253],[196.012,-642.961],[196.133,-643.937],[192.2,-644.32],[190.79,-647.29]
    ]
    for(let i=0;i<4;i++){
      const y=4.569+3.273*i
      m.plan(cream,balcony,y-.174,y+.536)
      if(m.near){
        m.plan(0xbfb2a1,balcony,y-.147,y-.105)
        for(let j=1;j<=8;j++)for(const h of [.647,.788]){
          const [x,z]=balcony[j],[u,v]=balcony[j+1]
          m.rod(steel,[x,y+h,z],[u,y+h,v],.028,5)
          if(j%2)m.rod(steel,[x,y+.533,z],[x,y+.813,z],.026,4)
        }
      }
    }
    front((w,g)=>{
      shops(m,w,g,[[4,'Lulu Pekare',0x312b23,bone,'bakery',{awning:stone,length:.615}],[3,'',iron]],0,4.364)
      for(let i=0;i<5;i++){
        sash(m,-2.095,5.973+i*3.273,.077,1.467,2.211,{parts:1,frame:stone})
        if(i%2===0)cooler(m,-.711,6.134+i*3.273,.042)
      }
      cornice(m,w,21.029)
    })
    side(0,1,(w,g)=>{
      shops(m,w,g,[[1,'Lulu',0x493728,bone,'bakery']],0,4.364)
      for(let j=0;j<5;j++)sash(m,0,5.986+j*3.273,.076,2.385,2.441,{parts:3,frame:stone})
      cornice(m,w,21.029)
    })
    side(9,0,(w,g)=>{
      shops(m,w,g,[
        [3,'Leskovac u malom',0x662822,bone,'bakery',{depth:.582}],
        [4,'Intermezzo',0x79624f,bone,'books',{depth:.627}],[4,'Riviera',0x1a3849,0xf4cb59,'bank'],
        [3,'23',0x645649],[4,'',iron],[6,'Lulu Pekare',0x412f24,bone,'bakery']
      ],0,4.364)
      for(let i=0;i<5;i++){
        const y=6.253+i*3.273
        bays(w,7,(x,b,j)=>sash(m,x,y-(j===6?.28:0),.073,j<6?1.87:1.58,j===6?2.221:1.722,{frame:0x716758,blinds:.29}))
        if(i===1||i===3)cooler(m,.377,y-1.026,.096)
      }
      if(m.near){
        m.box(0x795743,-2.927,2.922,.913,.845,.766,.084)
        ink(m,'СОКИЋ',-2.927,2.959,.975,.753,.133,stone,{lit:false,font:'serif'})
      }
      cornice(m,w,21.029)
    })
    rear(m,side,[[5,6],[7,8],[8,9],[2,3],[3,4]],5,3.273)
  })
}
function eleven(m){
  const buff=0xcabdac
  parcel(m,centre,392733865,[0,1],20.362,buff,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [5,'Blue Collar Vintage',0xd8d5c6,iron,'fashion',{sign:{font:'narrow',lit:false}}],
        [2,'11',0x564e42],[4,'Yalla Yalla',0x284239,0xffffae,'bakery'],
        [4,'Beef Noodles',0x6f2b20,bone,'glass',{awning:0x562420}]
      ])
      for(let r=0;r<5;r++){
        const y=6.104+r*3.097
        bays(w,4,(x,b,i)=>{
          const outer=i===0||i===3
          sash(m,x,y-(outer?.218:0),.078,outer?1.734:1.744,outer?2.31:1.825,{parts:outer?1:2,frame:trim,blinds:.534})
          if(outer&&r<4){
            solid(m,x,y-1.385,2.656,0xaaa08f,.88)
            if(m.near)m.wall(0x675f56,x,y-.944,.914,2.141,.072)
          }
          if((r*7+i)%6===2)cooler(m,x+1.257,y-.793,.077)
        })
      }
      for(const s of both)m.box(0xa69e93,s*(w*.5-.444),11.845,.059,.767,15.173,.171,'bt')
      ledge(m,w,4.296,.421,.191)
      cornice(m,w,20.374,trim,.626)
      roofRoom(m,w,20.374,.75)
      address(m,w,11)
    })
    rear(m,side,[[2,3],[3,4]],5,3.097)
  })
}
function fifteen(m){
  const plaster=0xb4aa98, pale=0xd5c6a8
  parcel(m,centre,393068160,[0,1],22.394,plaster,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6,'Бутик Сандра',0x2a2926,bone,'fashion',{sign:{font:'serif'}}],
        [5,'OCULUS',iron,bone,'jewelry'],[2,'15',0x624d36],[6,'TERRANOVA',0x362e2b,bone,'fashion']
      ])
      for(let i=0;i<5;i++){
        const y=6.251+i*3.538
        bays(w,5,(x,b,j)=>{
          const bevel=j===0||j===4
          sash(m,x,y-(bevel?.267:0),.125,b*(bevel?.637:.613),bevel?2.562:2.121,{frame:0x8e816e,parts:3,blinds:.603})
          if(bevel&&i!==4)solid(m,x,y-1.686,3.189,0xaba390,.879)
          if(!bevel&&m.near){
            m.box(pale,x,y+1.198,.131,2.687,.196,.336,'b')
            m.box(0x998e7d,x,y-1.531,.059,2.371,.503,.178,'b')
          }
          if(i===0&&j===2||i===3&&j===3)cooler(m,x-.604,y-1.337,.159)
        },.486)
      }
      for(const s of both){
        for(const delta of [1.821,5.526]){
          const x=s*delta
          pilaster(m,x,4.328,20.986,.422,pale,.343,4)
          if(m.near){
            for(let j=0;j<33;j++){
              const y=4.96+j*.473
              m.rod(0xb9ac93,[x-.235,y,.363],[x+.233,y+.265,.363],.043,5)
            }
            m.box(pale,x,21.051,.192,.756,.538,.607)
          }
        }
      }
      ledge(m,w,4.346,.471,.266,pale)
      cornice(m,w,22.417,pale,.773,true)
      address(m,w,15)
    })
    rear(m,side,[[2,3]],5,3.538,6.312)
  })
}
function tail(m){
  const sandstone=0xcfc5ad
  parcel(m,centre,393068161,[0,1],20.695,sandstone,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[
        [6,'TERRANOVA',0x362e2b,bone,'fashion',{variant:1}],
        [2,'17',iron],[4,'Donna',0xbca895,bone,'fashion',{sign:{font:'serif'}}],
        [4,'Sip & style',0x453931,bone,'beauty',{sign:{font:'book',slant:.116}}]
      ])
      for(let i=0;i<5;i++){
        const y=6.262+3.154*i
        frameRow(m,w,y,5,{width:.671,height:1.922,parts:2,blinds:.437,ac:.17,frame:trim})
        if(i<4)solid(m,0,y-1.541,w*.628,0xbeb3a2,.932)
      }
      ledge(m,w,4.369,.47,.31,trim)
      ledge(m,w,16.977,.41,.209,trim)
      cornice(m,w,20.683,sandstone,.797)
      roofRoom(m,w,20.678,.566)
      address(m,w,17)
    })
    rear(m,side,[[2,3]],5,3.154)
  })
  parcel(m,centre,393068162,[0,1],22.861,0xc1b9a9,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[2,'19',0x443b36],[12,'Бомбај',0x773328,bone,'fashion',{awning:0x743528,sign:{font:'serif'}}]])
      for(let i=0;i<6;i++){
        const y=6.101+3.027*i
        frameRow(m,w,y,4,{width:.79,height:1.78,parts:3,frame:0x795e48,ac:.263})
        if(i<5)for(const s of both)rail(m,s*w*.36,y-1.526,.095,2.951,0x483f36,.933,.957)
      }
      ledge(m,w,4.342,.411,.311,trim)
      cornice(m,w,22.881,trim,.621)
      address(m,w,19)
    })
    rear(m,side,[[3,4],[4,5]],6,3.027)
  })
}
export default function build(m){corner(m);eleven(m);fifteen(m);tail(m)}
