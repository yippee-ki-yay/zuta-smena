// Jurija Gagarina 15d/15e. Retail and service workshops on the south
// carriageway opposite BAS. Do not close the dealership drive-through.
import {site,edges,door,glass,lamp,pi,sides,ink,silver,cream,amber,white,dark,red,steel,rubber,blue,pole} from './jgs-kit.mjs'
import {parking} from './jgs-parking-kit.mjs'
const azure=0x2365a4,lemon=0xffbe2d,teal=0x14757b,coal=0x293139,slab=0xbfc3c2
function shell(m,s,id,h,body,trim,front){
  const p=s.building(id).p
  m.plan(body,p,-1.331,h,steel)
  edges(m,p,(i,w)=>{
    m.box(0x777977,0,.04,.026,w,.711,.185,'bd')
    m.box(trim,0,h-.227,.088,w+.226,.584,.271,'b')
    if(m.near){
      for(let j=0;j<Math.floor(w/1.261);j++){
        const x=-w/2+.463+j*1.262
        m.wall(steel,x,h*.5,.049,.04,h-.824)
      }
      for(const side of sides)m.box(steel,side*(w/2-.172),h/2-.127,.081,.137,h+.3,.22,'bdt')
    }
    front(i,w)
  })
}
function shutter(m,x,width,h,color=steel){
  m.box(0x292f33,x,h*.466,.193,width+.213,h*1.056,.256,'bd')
  m.wall(color,x,h*.496,.337,width,h-.062)
  if(m.near){
    for(let i=0;i<12;i++)m.wall(0x5a6669,x,h*(i+.375)/12,.361,width-.101,.042)
    for(let j=-1;j<=1;j++)glass(m,0x2e4758,x+j*width*.274,h*.713,.4,width*.234,.408)
    for(const side of sides)m.box(0x9caaae,x+side*width*.5,h*.493,.306,.14,h+.081,.268)
  }
}
function dealership(m,s){
  shell(m,s,808824897,6.594,slab,coal,(i,w)=>{
    if(i===1){
      m.box(0x203e54,0,4.951,.18,w-.413,2.031,.51,'b')
      ink(m,'eCom',-2.58,4.916,.463,5.141,1.024,white,{stretch:true,slant:.126})
      ink(m,'auto',2.617,4.983,.475,4.562,.968,0x5ec6f6,{stretch:true,slant:.126})
      ink(m,'PRODAJA I SERVIS VOZILA',-.01,4.21,.475,7.781,.193,white)
      glass(m,0x284e65,0,1.953,.189,w-.492,3.673)
      m.box(steel,0,3.739,.917,w,.286,2.032,'b')
      lamp(m,0xb7e7ff,0,3.672,1.953,w-.27,.052)
      door(m,-.3,.251,2.792,2.27)
      if(m.near)for(const j of [-2,-1,1,2]){
        m.wall(cream,j*1.987,1.813,.364,.112,3.51)
        lamp(m,amber,j*1.987+.652,2.949,.361,1.012,.058)
      }
    }else if(i===0||i===2){
      glass(m,0x3c5f73,0,4.887,.113,w-1.37,1.73)
      for(let j=-5;j<=5;j++){
        m.box(steel,j*4.789,2.823,.173,.159,6.319,.224,'bdt')
        if(i===0&&j<4)shutter(m,j*4.78+2.39,3.969,3.55,0x879594)
        else glass(m,0x3c5f73,j*4.79+1.41,2.494,.132,2.315,1.625)
      }
      m.box(0x15587a,0,3.777,.17,w,.204,.254,'b')
    }else shutter(m,0,4.71,3.38)
  })
  parking(m,s,-3533.71,710.3,.05,10,3.141,5.03,true)
  parking(m,s,-3534.34,721.09,.05,10,3.141)
  parking(m,s,-3539.22,738.26,pi*.5+.046,7,3.162)
  // The dealer's three flags and a two-sided mast line the frontage.
  s.put(-3497.192,710.249,pi+.051,()=>{
    const y=s.atGround(0,0)
    m.box(steel,0,y+3.46,0,.48,7.673,.459,'d')
    for(const d of sides)m.at(0,y+6.23,0,d===1?0:pi,()=>{
      m.box(0x19344a,0,0,.177,5.432,2.116,.38,'b')
      ink(m,'eCom auto',0,.218,.408,4.913,.684,white,{stretch:true,slant:.166})
      ink(m,'15 E',0,-.568,.412,1.61,.328,0x5ec6f6)
    })
  })
  for(let i=0;i<3;i++){
    s.put(-3532.06+i*3.438,705.137+i*.174,pi-.183,()=>{
      const y=s.atGround(0,0)
      m.drum(steel,0,y+3.75,0,.067,8.24,6,.047)
      const col=i===1?white:azure
      m.box(col,-.702,y+6.143,0,1.327,3.191,.045,'dt')
      m.box(i===1?azure:white,-.7,y+6.501,0,1.342,.363,.064,'dt')
      if(m.near)for(let j=0;j<4;j++)m.wall(i===1?azure:white,-.683,y+5.95-j*.206,.049,.457+j*.13,.067)
    })
  }
  for(const x of [-3536.1,-3501.66])s.put(x,720,.026,()=>pole(m,0,0,s.atGround(0,0),6.938))
}
function tyre(m,x,y,z,h){
  if(!m.near)return
  for(let j=0;j<h;j++)m.drum(0x28282a,x,y+.113+.213*j,z,.373,.193,10)
  m.drum(0x16171a,x,y+.213*h,z,.203,.036,8)
}
function tyres(m,s){
  shell(m,s,808824890,4.826,0xf3e6d0,red,(i,w)=>{
    if(i===1){
      m.box(red,0,3.953,.232,w+.044,1.036,.486)
      ink(m,'VULKANIZER',0,3.931,.519,7.751,.698,white,{stretch:true})
      m.box(0x1f365a,0,5.228,.044,7.769,1.247,.221)
      ink(m,'0-24',0,5.203,.181,4.446,.883,lemon,{stretch:true})
      m.box(steel,0,3.276,1.142,w,.17,2.324,'b')
      lamp(m,amber,0,3.225,2.333,8.481,.082)
      // Dark aperture and receding workshop rack behind the folded door.
      m.wall(0x192027,-1.293,1.474,.193,5.274,3.436)
      m.box(steel,-1.293,2.886,.28,5.341,.585,.216)
      door(m,2.873,.277,2.532,1.442)
      for(const side of sides){
        const x=-1.263+side*2.457
        m.box(red,x,1.135,.648,.141,3.173,1.416,'bdt')
        if(!m.near)continue
        m.box(steel,x,1.168,1.543,.273,3.278,.182,'dt')
        m.wall(lemon,x,1.495,1.671,.187,.368)
      }
      for(let j=0;j<5;j++)tyre(m,-3.133+j*.822,.034,.39,4+j%2)
      tyre(m,1.798,.038,1.628,6)
      tyre(m,1.874,.035,2.475,4)
      if(m.near){
        m.box(silver,3.686,.715,1.021,.47,1.717,.618)
        m.wall(steel,3.666,.989,1.334,.351,.41)
        m.lit(()=>m.box(white,-1.351,3.12,1.435,3.971,.063,.111))
        for(const d of sides)m.rod(rubber,[d*3.196,5.224,.168],[d*3.196,5.224,.241],.463,12,.463,true)
      }
    }else if(i===0||i===2){
      for(const j of [-1,0,1])shutter(m,j*5.881,4.942,3.273)
      m.box(0x243951,0,4.157,.142,w,1.04,.37)
      ink(m,'GUME I SERVIS',0,4.221,.364,14.748,.651,white,{space:.178})
      if(m.near)for(const v of sides)tyre(m,v*8.42,0,.514,5)
    }
  })
  shell(m,s,808824891,3.91,0xd2d7da,0x236196,(i,w)=>{
    if(i===1){
      shutter(m,-1.424,4.836,2.786)
      door(m,2.525,.24,2.472,1.428)
      m.box(blue,0,3.35,.206,w,.832,.498)
      ink(m,'AUTO STAKLA',0,3.38,.486,w-.978,.511,white,{space:.095})
    }else if(i===0||i===2){
      for(let j=-2;j<=2;j++){
        if(i===2)shutter(m,j*5.387,4.241,2.866)
        else glass(m,0x42626d,j*5.417,2.193,.154,4.867,1.854)
      }
    }
  })
  shell(m,s,1029693721,5.287,0xb6bebe,0x424f57,(i,w)=>{
    if(i===0){
      shutter(m,-3.619,4.376,3.481)
      shutter(m,3.619,4.376,3.481)
      m.box(red,0,4.47,.321,w,.852,.286)
      ink(m,'GUME',0,4.461,.509,6.12,.679,white,{stretch:true})
    }else for(let j=-2;j<=2;j++)glass(m,0x526d78,j*2.918,3.369,.084,2.498,1.223)
  })
}
function tigar(m,s){
  s.put(-3468.804,764.917,-.024,()=>{
    m.box(white,0,4.48,0,9.311,.68,6.216)
    for(const d of sides){
      m.box(blue,d*4.558,4.558,0,.347,.789,6.482,'b')
      m.box(blue,0,4.558,d*3.17,9.424,.812,.194)
      m.box(steel,d*3.399,1.886,0,.35,4.928,.464,'dt')
      m.at(0,0,d*3.292,d===1?0:pi,()=>{
        ink(m,'TIGAR GAS',0,4.598,.048,6.903,.55,white,{stretch:true})
        lamp(m,0xffbe69,0,4.215,.069,8.893,.068)
      })
    }
    m.box(0x8d8e88,0,-.186,0,7.914,.72,1.37,'d')
    for(const x of [-1.974,1.974]){
      m.box(teal,x,1.065,0,1.132,1.824,.752,'d')
      m.box(blue,x,1.86,0,1.172,.691,.814)
      if(m.near)for(const side of sides)m.at(x,0,side*.429,side===1?0:pi,()=>{
        lamp(m,white,0,1.904,.038,.776,.218)
        m.wall(cream,0,1.163,.044,.638,.414)
        m.rod(rubber,[.514,.57,.115],[.474,1.29,.146],.044,5)
        m.lit(()=>m.box(white,0,4.063,1.081,2.82,.09,.232,'t'))
      })
    }
  })
}
function service(m,s,id,h){
  shell(m,s,id,h,0xb8bdba,0x616d78,(i,w)=>{
    if(i===1){
      door(m,2.803,.268,2.441,1.474)
      shutter(m,-1.756,4.878,2.723)
      if(m.near)lamp(m,amber,2.744,2.642,.391,1.722,.071)
    }else if(i%2===0)for(const j of [-1,0,1])glass(m,0x445663,j*w*.274,2.183,.089,w*.214,1.13)
    if(h>5)glass(m,0x4a626f,0,4.752,.109,w-.765,1.681)
  })
}

export default function saloni(m){
  const s=site(m,-3476,747)
  dealership(m,s)
  tyres(m,s)
  tigar(m,s)
  service(m,s,1363426548,3.377)
  service(m,s,1363426551,6.671)
}
