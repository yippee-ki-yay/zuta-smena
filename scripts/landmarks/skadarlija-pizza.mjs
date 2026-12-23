// From the Gospodar Jevremova crossing to the pharmacy just before the
// next signal. The two low tiled houses sit between much taller party walls.
import {local,house,plinth,masonry,course,cornice,sash,doors,door,apartment,ac,grille,glassPanel,canvas,plaque,menu,label,disc,baguette,closedBlinds,bollard,scar,slab,drain,roof,range,pi,tint,ivory,iron,sides} from './skadarlija-kit.mjs'
const center=[323.25,-942.46]
const red=0xbe3731,green=0x35644d,brick=0x914a35

// Wheat stalk in the old bakery fascia.
function wheat(m,x,y,z,d=1,c=0xcb9342){
  baguette(m,c,[x,y,z],[x+d*.051,y+.322,z],.012)
  for(let k=0;k<3;k++)for(const side of sides){
    const u=x+.014*d*(k+1),v=y+.066*k+.08
    baguette(m,c,[u,v,z],[u+side*.066,v+.089,z],.028)
  }
}
function bakery(m,p){
  const {w,y}=p
  const charcoal=0x252525,oak=0x806046
  const b=y(2.75)
  m.box(charcoal,-.549,3.206,.206,7.654,.806,.37,'b')
  m.lit(()=>label(m,ivory,'ПЕКАРА   КЛАС',-.831,3.089,.416,.267,.09,1.163))
  if(m.near){
    for(const d of sides)wheat(m,1.616,3.039,.416,d)
    canvas(m,-.564,2.836,.065,7.612,1.279,.261,[charcoal],.118)
    glassPanel(m,-2.31,.632,2.814,.083,3.391,0x51483c,charcoal,2.251,2)
    course(m,charcoal,-2.297,1.65,.1,3.286,2.181,.171)
    m.wall(0xbba27e,-2.298,1.654,.292,3.168,2.048)
    m.wall(oak,-2.297,1.617,.302,2.953,1.869)
    // A bread poster rendered in woodcut-like graphic shapes.
    for(const s of sides)for(const t of sides){
      const x=-2.29+s*.675,yy=1.598+t*.431
      if(s===-1&&t===1){
        label(m,ivory,'КЛАС',x,yy-.067,.316,.186,.136)
        wheat(m,x-.565,yy-.156,.316,-1,ivory)
        continue
      }
      const a=[x-.367,yy-.165,.321],b=[x+.367,yy+.128,.321]
      for(let k=0;k<7;k++)disc(m,0xe0ad67,x+(k-3)*.105,yy+(k-3)*.049,.318,.206,9)
      for(const j of [-1,0,1]){
        const q=x+.182*j,v=yy+.077*j
        baguette(m,ivory,[q-.135,v-.108,.339],[q+.095,v+.101,.339],.056)
      }
    }
    glassPanel(m,.704,1.016,2.842,.078,2.426,0x453b2a,charcoal,2.236,1)
    m.box(0x60544c,.704,.493,.177,2.413,1.093,.358,'bd')
    m.box(0xc8c1ae,.704,1.068,.276,2.494,.09,.523,'b')
    for(let k=0;k<3;k++){
      const yy=1.134+k*.319
      m.wall(0xb68852,.609,yy,.147,1.979,.045)
      m.lit(()=>m.wall(0xfdd998,.606,yy+.248,.145,1.949,.038))
      range(6,-.215,1.432,(q,l)=>{
        const c=m.shade(0xda974c,.21)
        m.wall(c,q,yy+.095,.167,.253,.115)
        m.wall(tint(c,1.34),q,yy+.168,.165,.164,.038)
        if(l%3===k)m.wall(0xf8e6c8,q,yy+.004,.184,.124,.065)
      })
    }
    menu(m,1.488,2.042,.271,.411,.771,9,0x653b27,ivory,'')
  }
  door(m,2.575,b,.098,1.149,2.815-b,charcoal,0x34362f,false)
  door(m,3.959,b,.098,1.05,2.815-b,charcoal,0x34362f,false)
}
function sixteenA(m,g){
  const stone=0xaba18e,stone2=0xb8ac96
  const corner=house(m,g,'F16a',[8,0],23.51,stone,0x69625a,9)
  const ground=4.116
  function face(p,which){
    const {w,y,top}=p,n=which===2?6:3
    const module=w/n
    masonry(p,0xc4bdac,ground,.203,.55)
    plinth(p,.531,0x72665b)
    course(m,0x9f9889,0,ground-.137,.009,w,.277,.118)
    cornice(p,top,0xa49684)
    if(m.near)for(let k=0;k<45;k++)scar(m,m.shade(stone,.119),(m.random()-.5)*w*.913,ground+m.random()*18.592,.013,m.random()*1.991,m.random()*2.812)
    for(let k=0;k<6;k++){
      const v=ground+k*3.112+1.689
      range(n,-w*.5+module*.527,w*.5-module*.527,(x,i)=>{
        const wide=i===0||i===n-1
        const frame=m.shade((i+k)%3?0xe3ddd1:0xb0a595,.107)
        apartment(m,x,v,.018,wide?1.964:1.407,1.765,wide?3:2,frame,1,false,m.random()<.39)
        if(i===1&&k%2===0)ac(m,x-.251,v-1.33,.042)
        if(((which===1&&i===2)||(which===2&&i===0))&&k>0){
          slab(m,x,v-1.264,.071,2.619,.867,0xa59882,0x5a5651)
        }
      })
    }
    if(m.near){
      for(const dir of sides)drain(m,(w*.5-.141)*dir,-1.093,top,.127,.064,0x7d7463)
      for(let k=0;k<3;k++)m.wall(stone2,(k-1)*w*.288,top-.939,.027,w*.235,.439)
    }
    if(which===1)bakery(m,p)
    else if(which===2){
      plaque(m,-1.919,2.672,.212,'61')
      // The grocery extends round the corner facing the pedestrian lane.
      glassPanel(m,-5.38,.537,2.897,.083,6.128,0x495652,0x756456,2.248,4)
      door(m,-3.848,y(-3.848),.179,1.197,2.79-y(-3.848),0x524942,0x394440,false)
      course(m,0x28704b,-5.347,3.255,.039,6.441,.75,.249)
      m.lit(()=>label(m,0xeae9b4,'SUPER MINI',-5.373,3.116,.312,.239,.16,1.214))
      canvas(m,-5.348,2.911,.102,6.381,1.296,.348,[0x286040])
      for(const x of [-.469,2.475,5.401,8.18]){
        sash(m,x,2.291,1.515,1.695,{trim:0x918367})
        grille(m,0x5e5545,x,2.296,.183,1.474,1.646)
      }
    }else{
      for(const x of [-2.862,-.124])glassPanel(m,x,.561,2.989,.059,2.231,0x3b494c,0x45423f,2.427,2)
      doors(m,3.641,y(3.641),.041,1.292,3.376-y(3.641),0x413934)
      glassPanel(m,1.982,.481,2.997,.088,1.492,0x434a49,iron,2.415,1)
      course(m,0x325472,1.073,3.354,.071,3.61,.677,.134)
      if(m.near)for(let k=0;k<5;k++)m.wall(ivory,1.083,3.494-.068*k,.222,k%2?2.11:2.688,.022)
      plaque(m,3.657,3.624,.126,'16A')
      ac(m,-2.789,3.44,.087,.875)
    }
  }
  corner.face(p=>face(p,1))
  corner.facet(7,8,p=>face(p,0))
  corner.facet(0,2,p=>face(p,2))
  corner.back(2,4,6,2,2.52,3.209)
  corner.back(4,5,5,2,5.32,3.209)
  corner.back(5,6,5,2,5.32,3.209)
  const cap=(i,j)=>corner.facet(i,j,p=>{
    course(m,0x807262,0,p.top-.095,.026,p.w,.212,.213)
    if(!m.near)return
    for(let k=0;k<57;k++)scar(m,m.shade(0x9d9686,.231),(m.random()-.5)*p.w*.874,8.11+14.071*m.random(),.015,2*m.random(),2.497*m.random())
  })
  cap(6,7)
}
function bucko(m,p){
  const {w,y}=p,black=0x2a231e,white=0xe4dece
  m.wall(white,.213,1.364,.164,7.382,3.627)
  const x=.264,z=.187
  m.reflect(()=>m.wall(0x46332d,x,1.656,z,3.927,2.142))
  // Cutaway counter, stacked takeaway boxes and price card behind the glass.
  course(m,0x9d9590,x,.336,.113,3.861,1.264,.296)
  course(m,black,x,1.034,.171,4.047,.108,.646)
  course(m,0xbcb5a7,x,1.106,.186,4.082,.032,.648)
  for(const d of sides)course(m,black,x+d*1.946,1.838,.081,.097,1.937,.286)
  canvas(m,x,3.358,.114,4.803,1.578,.52,[green,white,red],.27)
  if(!m.near)return
  m.lit(()=>m.wall(0xffdf9d,x,2.568,.359,3.641,.065))
  for(let j=0;j<4;j++){
    m.box(white,x-1.471,1.168+j*.106,.348,.565,.086,.352,'bd')
    m.wall(red,x-1.473,1.172+j*.106,.536,.437,.023)
  }
  for(const k of [0,1]){
    const a=x+k*.853-.641
    m.drum(0x969087,a,1.152,.433,.418,.027,11,.419)
    m.drum(0xc58443,a,1.184,.436,.361,.041,11,.344)
    m.drum(0xe7cb7f,a,1.204,.439,.311,.022,10,.311)
    for(let q=0;q<6;q++)m.drum(k?0x925e36:red,a+Math.cos(q*1.047)*.212,1.217,.439+Math.sin(q*1.047)*.212,.059,.009,5,.059)
  }
  menu(m,1.517,1.997,.256,.915,.915,9,0xeee0ac,0x552d28,'PIZZA')
  // Two hand-lettered fields flank the hatch.
  for(const d of sides){
    const a=x+2.724*d
    label(m,red,d<0?'PIZZA':'BUCKO',a,1.879,.193,.209,.164,1.143)
    label(m,green,d<0?'SENDVIČI':'OD 1997',a,1.581,.196,.143,.159,1.091)
    for(let k=0;k<3;k++)m.wall(k===1?red:green,a,1.445-.062*k,.209,(1.176-.124*k),.029)
  }
  label(m,black,'BUCKO',x,2.63,1.722,.117,.18)
  plaque(m,4.069,2.189,.094,'18')
  doors(m,-4.226,y(-4.226),.048,1.269,2.862-y(-4.226),0x524234)
}
function lowHouses(m,g,food){
  const c=food?0x847261:0xcaa05c,roofCol=food?0x93523e:brick
  const a=house(m,g,food?'F18':'F20',[-1,0],food?6.922:7.174,c,roofCol,9)
  a.face(p=>{
    const {w,y,top}=p
    plinth(p,.575,0x72685b)
    if(!food){
      for(const d of sides)for(const offset of [2.617,5.958]){
        const x=offset*d
        sash(m,x,2.281,1.689,2.247,{n:3,frame:green,trim:0xc2a575})
        grille(m,iron,x,2.012,.156,1.633,1.638,11)
      }
      doors(m,0,y(0),.018,1.981,3.488,0x435849,true)
      plaque(m,1.274,2.383,.121,'20')
      course(m,0x8b785a,0,3.771,.018,w,.161,.267)
    }
    const n=food?4:6
    range(n,-.5*w+1.431,.5*w-1.431,(u,k)=>{
      const x=u+(food?0:k%2===0?.257:-.257),winY=food?4.762:5.198
      apartment(m,x,winY,.043,1.309,1.865,2,food?ivory:green,1)
      closedBlinds(m,x,winY+(food?0:.606),.161,1.242,food?1.774:.636,food?m.shade(ivory,.061):green)
      course(m,food?0x695748:0x896044,x,winY-.964,.059,1.594,.121,.291)
    })
    for(const d of sides)drain(m,d*(w*.5-.134),-.647,top,.171,.064,0x756556)
    if(m.near)for(let j=0;j<35;j++)scar(m,m.shade(c,.073),(m.random()-.5)*w*.937,1.16+5.29*m.random(),.015,.19+.55*m.random(),.274+.48*m.random())
    cornice(p,top,food?0x564435:0x8e6849,true)
    roof(m,w,top,food?9.246:8.036,2.551,roofCol,c)
    if(food)bucko(m,p)
  })
  a.back(food?3:1,food?4:2,2,3,1.71,3.468)
  if(!food)a.back(2,3,2,2,1.727,3.49)
}

function pharmacy(m,p){
  const {w,y}=p
  const brown=0x4a3731,fern=0x168261
  const end=-w*.5+.257
  const x=-.273
  glassPanel(m,.018,.282,3.101,.108,w-.666,0x3a4147,brown,2.519,7)
  door(m,x,y(x),.219,1.72,3.078-y(x),brown,0x424951,true)
  m.box(0xae2321,0,3.587,.323,w,.996,.623,'b')
  m.lit(()=>{
    label(m,ivory,'APOTEKA',-2.612,3.403,.659,.318,.125,1.103)
    label(m,ivory,'PRIMA',1.759,3.406,.657,.329,.153,1.166)
  })
  m.box(fern,0,7.145,.178,w-.109,1.129,.381,'b')
  if(!m.near)return
  m.box(iron,end,4.247,.664,.132,.097,1.323,'bt')
  for(const d of sides)m.at(end+d*.053,4.247,1.338,-d*pi/2,()=>{
    for(const sign of sides){
      m.box(0x1f3026,0,0,.018,sign>0?1.12:.378,sign>0?.378:1.12,.095,'b')
      m.lit(()=>m.wall(0x1cea69,0,0,.088,sign>0?1.065:.324,sign>0?.324:1.065))
      m.wall(0x223326,0,0,.103,sign>0?1.004:.26,sign>0?.26:1.004)
    }
    m.lit(()=>label(m,0xff3424,'PRIMA',0,-.058,.119,.126,.19,1.177))
  })
  // Coloured cartons in the storefront displays.
  for(const s of sides)for(let k=0;k<4;k++){
    const y=.672+k*.336
    m.wall(0xa7a092,2.781*s,y,.258,3.391,.067)
    m.lit(()=>m.wall(0xfff0b5,2.781*s,y-.048,.241,3.306,.029))
    range(11,1.346,4.166,(u,i)=>{
      const c=[0xbcc3b9,0xab6256,0xc7d7e2,0xc4b588][(k*3+i)%4],h=.125+m.random()*.117
      if(m.random()>.731)return
      m.wall(c,u*s,y+h*.5,.266,.191,h)
      m.wall(0xe2d9cb,u*s,y+h*.63,.281,.184,.049)
    })
  }
  plaque(m,4.808,2.137,.161,'24')
}
function infill(m,g,ap){
  const facade=ap?0xc8bba6:0xc7b297,top=ap?26.732:23.629
  const a=house(m,g,ap?'F24':'F22',[-1,0],top,facade,0x645c56,9)
  a.face(p=>{
    const {w,y}=p
    masonry(p,0xbdae93,4.257,.685,.295)
    plinth(p,.629,0x60584e)
    for(let i=0;i<(ap?7:6);i++){
      const high=5.723+i*3.12
      if(ap){
        course(m,0xc7ad7a,0,high-1.437,.028,w,.792,.206)
        if(m.near)for(let r=0;r<6;r++)m.wall(0x937f5d,0,high-1.757+r*.127,.243,w,.021)
        range(4,-3.464,3.464,(x,k)=>{
          apartment(m,x,high,.052,2.092,1.831,2,k%2?0xd6cdc0:0x867f71,0,false,m.random()<.386)
          if((i+k*2)%5===3)ac(m,x-.397,high-1.341,.226,.809)
        })
      }else{
        for(const d of sides){
          const x=d*3.418
          course(m,facade,x,high,.018,3.369,3.121,.894)
          apartment(m,x,high+.038,.918,2.378,1.943,3,ivory,1,false,m.random()<.413)
          if(m.near)for(const s of sides)m.at(x+s*1.69,high,.465,-s*pi/2,()=>apartment(m,0,.048,.051,.674,1.882,1,ivory,0,true))
          if(d<0&&i%2===0)ac(m,x-1.029,high-1.269,.93)
        }
        apartment(m,0,high,.024,2.371,2.187,3,ivory,0,false,m.random()<.453)
        slab(m,0,high-1.416,.011,3.32,.914,0xbdac92,0x564f46)
      }
    }
    cornice(p,top,tint(facade,.872))
    for(const s of sides)drain(m,s*(w*.5-.12),-.449,top,.204,.076,0x928876)
    if(ap)pharmacy(m,p)
    else{
      doors(m,0,y(0),.039,2.452,3.442,0x463931)
      plaque(m,1.667,2.526,.072,'22')
      for(const s of sides){
        glassPanel(m,s*3.507,.412,3.429,.056,3.096,0x363c3b,iron,2.651,2)
        course(m,0x67584a,s*3.418,3.901,.084,3.67,.728,.931)
      }
    }
  })
  if(ap)a.back(4,5,8,6,2.461,3.186)
  else a.back(0,1,6,4,2.437,3.341)
}
function parking(m,g){
  if(!m.near)return
  const u=29.746,v=3.002
  m.at(u,g(u,v),v,pi*.5,()=>{
    m.rod(0x817e74,[0,-.181,0],[0,3.417,0],.043,6)
    m.box(0x868580,0,2.638,.066,.746,1.587,.07,'tb')
    m.wall(0xf0f1e3,0,3.067,.111,.74,.731)
    m.wall(0x245591,0,3.067,.124,.699,.697)
    label(m,0xeef0ec,'P',0,2.896,.147,.414,.197)
    m.wall(0xf2cb44,0,2.281,.117,.747,.824)
    label(m,iron,'ЗОНА',0,2.501,.149,.108,.157,1.172)
    for(let k=0;k<6;k++)m.wall(iron,0,2.431-.081*k,.142,k%3?.579:.417,.029)
  })
  // The short row guards the corner. Leave a wheelchair-width gap at the
  // actual pedestrian way and the generated crossing.
  for(const [a,b]of [[25.8,3.684],[26.36,5.658],[26.76,7.474]])bollard(m,g,a,b)
}
export default function pizza(m){
  local(m,center,g=>{
    sixteenA(m,g)
    lowHouses(m,g,true)
    lowHouses(m,g,false)
    infill(m,g,false)
    infill(m,g,true)
    parking(m,g)
  })
}
