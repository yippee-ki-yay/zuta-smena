// Stanković Music School (1a) and the adjacent one-storey house at number 3.
// The common origin sits on the party wall between the two historic façades.
import {cos,sin,pi,range,tint} from './kit.mjs'
import {directions,plate,pane,rear,label} from './bulevar-detail.mjs'
const plaster=0xede8db,ash=0xc9c3b8,shell=0xe5ded2,shadow=0x9c9489
const glass=0x4b5d70,white=0xf1ede1,basalt=0x8a8a86,oak=0x674635
const schoolPlan=[[-6.604,-.584],[6.604,-.584],[6.562,-14.422],[-6.646,-14.422]]
const museumPlan=[[-6.65,0],[5.446,-.007],[6.65,-.01],[6.639,-7.526],[6.629,-14.4],[-6.691,-14.422]]

function portrait(m,x,k){
  m.box(shell,x,8.146,.701,.795,.803,.149,'b')
  if(!m.near)return
  const relief=tint(0xb4ac9d,1+k*.042)
  m.wall(0xaca598,x,8.148,.782,.596,.609)
  m.ball(relief,x,7.937,.818,.243,.093,.107,9,4)
  m.drum(relief,x,8.018,.819,.089,.191,8)
  m.ball(relief,x,8.163,.834,.155,.212,.129,9,5)
  m.ball(0x9f968a,x-.005,8.308,.847,.164,.092,.119,8,4)
  m.ball(0xd0c5b5,x+k*.061,8.149,.952,.039,.069,.04,6,3)
  for(const s of directions){
    m.ball(0x887f71,x+k*.048+s*.067,8.19,.944,.035,.011,.017,5,3)
    m.ball(shadow,x+s*.141,8.156,.859,.031,.068,.038,5,3)
  }
  if(k!==0)m.ball(0x938b7f,x+k*.018,8.039,.899,.123,.081,.071,7,4)
}

function archLight(m,x,k){
  const y=k===2||k===-2?8.991:9.209
  m.reflect(()=>m.archFill(glass,x,y,.659,.654,.586,15,.679))
  if(!m.near)return
  m.arch(shell,x,y,.722,.667,.602,.069,.225,14,.719)
  m.arch(white,x,y,.728,.601,.536,.052,.094,14,.711)
  for(let i=-2;i<=2;i++){
    const u=i*.199,v=Math.sqrt(.536*.536*(1-u*u/(.6*.6)))
    m.box(white,x+u,y+(v-.645)*.5,.694,i%2?.067:.025,.681+v,.09,'btd')
  }
  for(const [value,width] of [[-.65,.064],[-.292,.024],[.002,.064],[.291,.024]])
    m.box(white,x,y+value,.702,value>.2?1.008:1.275,width,.079,'b')
  m.box(shadow,x,y-.701,.707,1.417,.074,.196,'b')
  for(let i=0;i<5;i++){
    const a=i*pi/4
    const point=(u,v)=>[x+u*cos(a+v),y+u*sin(a+v)*.919,.759]
    m.dressed(()=>m.face(ash,point(.724,-.175),point(1.116,-.239),point(1.116,.239),point(.724,.175)),9)
  }
  m.box(ash,x,y+1.044,.718,.524,.077,.14,'b')
}

function inscription(m,x){
  m.box(0xd3d3cb,x,6.314,.722,.901,1.03,.111,'b')
  m.box(shadow,x,6.889,.713,1.004,.091,.171,'b')
  m.box(0xb0a493,x,5.785,.709,.947,.048,.199,'b')
  if(!m.near)return
  const color=0x7d766e
  label(m,color,'МУЗИЧКА ШКОЛА',x,6.498,.795,.056,.143,0,1.053)
  label(m,color,'СТАНКОВИЋ',x,6.352,.796,.077,.145)
  label(m,color,'ОСНОВАНА',x,6.184,.799,.073,.143)
  label(m,color,'1911',x,6.007,.801,.107,.121)
}

function hall(m){
  m.box(plaster,0,8.401,.075,7.562,6.781,1.154,'b')
  m.box(shell,0,4.848,.071,7.588,.406,1.239,'b')
  m.box(shell,0,11.063,.063,13.178,1.312,.241,'b')
  for(const s of directions)m.box(plaster,s*5.193,7.649,-.341,2.835,5.988,1.149,'b')
  for(let k=-2;k<=2;k++){
    const x=k*2.551
    const wing=Math.abs(k)===2
    if(wing){
      m.at(0,0,-.402,0,()=>{
        archLight(m,x,k)
        pane(m,x,7.386,.651,1.194,.389,3,white,glass)
        inscription(m,x)
      })
    }else{
      archLight(m,x,k)
      portrait(m,x,k)
      pane(m,x,6.819,.65,1.278,1.562,3,white,glass,.317)
      if(m.near){
        for(let i=-1;i<=1;i++)m.wall(white,x+i*.426,6.803,.705,.022,1.501)
        for(const h of [6.407,6.804,7.311])m.wall(white,x,h,.714,1.229,.022)
      }
    }
    if(m.near&&k<2){
      for(const y of [4.561,11.539]){
        for(const s of directions)m.box(ash,x+1.276+s*.296,y,.312,.515,.316,.745,'b')
        m.box(white,x+1.273,y+.144,.317,1.184,.07,.898,'b')
      }
    }
  }
  for(const y of [10.521,10.672,11.867,11.987]){
    m.box(y>11.6?ash:shell,0,y,.182,13.207,.111,.551,'b')
    m.box(shell,0,y+.029,.398,7.693,.122,.906,'b')
  }
  if(!m.near)return
  m.rod(0x6d6251,[0,5.672,.684],[.016,8.188,2.381],.024,6)
  for(let i=0;i<3;i++){
    const p=(a,b)=>[.016-.237*a-.318*b,8.163-1.027*a-1.071*b,2.362-.679*a+.312*b]
    const a=p(i/3,0),b=p(i/3,1),c=p((i+1)/3,1),d=p((i+1)/3,0)
    const col=[0xa52e3c,0x233a63,0xe6e4df][i]
    m.face(col,a,b,c,d);m.face(col,d,c,b,a)
  }
}

function schoolCrown(m){
  m.box(shell,0,12.039,.063,13.357,.211,.948,'b')
  for(const s of directions){
    m.box(shell,s*4.175,12.167,.008,4.747,.116,.27,'b')
    m.box(shell,s*4.175,12.846,.008,4.739,.152,.271,'b')
    m.box(shell,s*3.758,12.526,.047,.464,.758,.407,'b')
    m.box(shell,s*6.427,12.517,.036,.343,.719,.32,'b')
    if(m.near)range(16,1.925,6.241,t=>{
      const x=s*t
      m.lathe(shell,x,12.226,.012,[[.087,0],[.083,.101],[.051,.169],[.052,.323],[.068,.44],[.081,.536]],5)
    })
  }
  m.box(plaster,0,12.936,.212,3.717,1.686,.446,'b')
  m.box(shell,0,13.781,.18,3.194,.421,.481,'b')
  m.gable(plaster,0,13.946,.441,3.182,.394,.57,0xb2aba0)
  m.box(0xd8d5cc,0,12.705,.47,1.488,1.064,.162,'b')
  if(!m.near)return
  m.box(0xd9d4c9,0,13.249,.457,3.672,.114,.201,'b')
  m.box(0xada89c,0,14.351,.221,.203,.103,.728,'b')
  for(const s of directions){
    m.box(ash,s*1.298,12.732,.447,.093,1.021,.104,'b')
    m.rod(0x928b7c,[0,14.346,.472],[s*1.589,13.991,.467],.036,5)
  }
  label(m,0x858277,'ДОМ',0,12.947,.568,.112,.112)
  label(m,0x858277,'ПЕВАЧКЕ ДРУЖИНЕ',0,12.691,.569,.078,.117,0,1.042)
  label(m,0x858277,'СТАНКОВИЋ',0,12.379,.573,.116,.129)
}

function doorway(m,x){
  m.box(0x8a8374,x,1.616,-.323,2.403,3.376,.423,'b')
  m.box(0x4b362b,x,1.797,-.152,1.809,3.301,.162,'b')
  m.box(shell,x,3.978,.061,2.483,1.279,.318,'b')
  for(const s of directions){
    m.box(shell,x+s*1.103,1.112,-.177,.307,4.758,.692,'b')
    if(!m.near)continue
    const u=x+s*.402
    m.box(oak,u,1.722,-.063,.789,2.764,.144,'b')
    for(let j=0;j<3;j++)m.wall(0x5b3c2b,u,.88+j*.706,.025,.556,.511)
    m.box(0xa38254,x+s*.109,1.526,.065,.026,.267,.052,'b')
    m.reflect(()=>m.wall(0x333736,u,3.118,.029,.694,.392))
  }
  range(4,-.153,.247,(y,i)=>m.box(basalt,x,y,.218-i*.128,2.339,.131,.922-i*.115,'b'))
  if(!m.near)return
  // Carved overdoor panel with a reclining figure and the lyre.
  m.wall(0xb6afa2,x,3.954,.229,1.738,.871)
  m.ball(0x9d988c,x+.431,4.152,.249,.177,.189,.085,6,4)
  m.ball(0x908f84,x+.185,3.891,.267,.393,.155,.12,7,4,0,.424)
  m.rod(0xa6a095,[x-.061,3.796,.263],[x-.498,4.073,.293],.098,6,.077)
  m.rod(0x8b8578,[x-.498,4.073,.293],[x-.65,3.714,.323],.084,6,.052)
  m.rod(0x757165,[x+.325,4.011,.304],[x-.022,3.942,.345],.065,6,.049)
  m.arch(0x8c877d,x-.034,3.953,.379,-.172,-.251,-.041,.058,9)
  m.box(shadow,x,4.424,.152,2.03,.081,.213,'b')
}

function school(m){
  m.plan(plaster,schoolPlan,-1.916,11.989,0x777363)
  m.box(0xb6aba0,1.278,2.748,-.271,10.653,3.916,.621,'b')
  m.box(basalt,1.271,-.152,-.238,10.638,2.578,.783,'b')
  if(m.near)for(let j=0;j<7;j++){
    const y=1.425+j*.476
    const count=j%2===0?8:9
    const w=10.66/count
    for(let i=0;i<count;i++){
      m.dressed(()=>m.box(m.shade(0xbeb6a9,.049),1.271+w*(i-(count-1)*.5),y,.021,w-.018,.453,.214,'b'),9)
    }
  }
  for(const [j,x] of [-2.518,.046,2.611,5.157].entries()){
    pane(m,x,2.935,.141,1.013,1.984,2,white,0x415059,.496)
    m.box(plaster,x,1.683,.094,1.168,.611,.217,'b')
    m.box(shell,x,1.861,.151,1.197,.087,.291,'b')
    if(!m.near)continue
    m.wall(0x46484a,x,.666,.179,.753,.268)
    for(const s of directions)m.wall(j>1?0x2d3235:basalt,x+s*.183,.664,.194,.306,.202)
  }
  m.box(shell,1.272,1.261,.127,10.694,.265,.218,'b')
  doorway(m,-5.343)
  if(m.near){
    m.box(0x384867,-3.756,2.403,.173,.484,.416,.058,'b')
    label(m,linen,'1A',-3.752,2.321,.223,.152,.122)
    m.box(0xb9b9b1,-3.291,1.617,.204,.573,.342,.094,'b')
    label(m,0x635e54,'ШКОЛА',-3.299,1.568,.274,.061,.124)
    m.rod(0x8a8376,[6.414,.317,.198],[6.413,10.772,.201],.056,6)
  }
  hall(m)
  schoolCrown(m)
  rear(m,schoolPlan,[1,2,3],3,2.886,3.199,glass)
}
const linen=0xf0ede4


function museum(m){
  // The low cornice and garlands between the school and the tall hotel.
  const wall=0xe3dac8,slate=0x554e4b
  m.plan(wall,museumPlan,-1.723,5.361,slate)
  m.box(0x958a78,0,-.226,.046,13.32,1.461,.177,'b')
  const a=[-6.756,5.297,.214],b=[6.719,5.297,.214],c=[6.714,5.297,-14.436],d=[-6.746,5.297,-14.436]
  const l=[-2.886,7.22,-6.55],r=[2.844,7.22,-6.55]
  m.face(slate,a,b,r,l)
  m.face(slate,c,d,l,r)
  m.tri(slate,d,a,l)
  m.tri(slate,b,c,r)
  for(const [col,y,h,d] of [[shadow,3.941,.093,.152],[shell,4.118,.252,.212],
    [0xb3ab9c,4.328,.117,.267],[wall,4.718,.636,.179],[ash,4.997,.237,.325],
    [shadow,5.166,.092,.479],[plaster,5.296,.157,.527],[slate,5.426,.132,.627]]){
    m.box(col,0,y,d/2-.047,13.353,h,d,'b')
  }
  range(5,-5.281,3.565,(x,i)=>{
    pane(m,x,2.398,.031,1.091,2.102,2,oak,0x404747,.294,i===2)
    m.box(tint(oak,.69),x,2.676,.107,1.062,.081,.114,'b')
    m.box(shadow,x,1.265,.141,1.346,.123,.319,'b')
    m.box(0xbeb2a0,x,3.551,.122,1.344,.115,.295,'b')
    m.box(0x756957,x,1.032,.049,.972,.243,.119,'b')
    if(!m.near)return
    for(const s of directions){
      m.box(oak,x+s*.301,2.031,.077,.035,1.31,.058,'b')
      m.arch(shadow,x+s*.28,3.834,.173,-.232,-.173,-.053,.062,8)
      m.ball(0x988a77,x+s*.581,3.829,.159,.093,.083,.045,7,3)
      m.box(ash,x+s*.701,2.477,.077,.057,2.288,.125,'b')
    }
    for(let k=0;k<8;k++)m.wall(0x51483e,x-.444+k*.129,1.036,.113,.031,.183)
    m.ball(shadow,x,3.824,.169,.098,.093,.047,7,4)
    m.box(shadow,x,4.658,.088,1.443,.341,.058,'b')
    m.box(plaster,x,4.648,.112,1.389,.26,.065,'b')
    for(const s of directions)m.ball(0xbaad9b,x+s*.753,4.611,.144,.077,.088,.052,6,3)
  })
  m.box(0x7c6352,5.667,1.877,.042,1.626,3.514,.132,'b')
  m.box(0x49382d,5.665,1.757,.127,1.43,3.035,.131,'b')
  m.box(basalt,5.651,.241,.034,1.709,.193,.511,'b')
  m.box(0x312e2c,5.585,3.764,.147,1.773,.448,.161,'b')
  if(!m.near)return
  for(const s of directions){
    pane(m,5.677+s*.311,2.247,.199,.491,1.749,1,oak,0x484338,.357)
    m.box(0x847264,5.677+s*.334,.834,.204,.479,.832,.061,'b')
  }
  m.box(0xb49962,5.734,1.507,.252,.021,.26,.089,'b')
  m.lit(()=>label(m,linen,'MUZEJ 90',5.669,3.667,.248,.167,.171))
  plate(m,4.525,2.255,.113,'3')
  m.box(0x443d36,4.528,1.626,.101,.462,.699,.103,'b')
  m.wall(0x964739,4.534,1.721,.164,.356,.389)
  label(m,0xf8efe3,'90',4.538,1.637,.17,.157,.149)
  range(4,1.361,1.476,y=>m.wall(linen,4.529,y,.176,.289,.018))
  m.rod(0x847765,[-6.423,-.631,.097],[-6.423,5.407,.126],.067,6)
  m.rod(shadow,[-6.57,5.318,.441],[6.588,5.318,.441],.078,7)
  for(let i=0;i<31;i++){
    const x=-6.448+i*.432
    m.box(ash,x,5.035,.223,.092,.162,.132,'b')
  }
  rear(m,museumPlan,[4],1,2.426,0,glass,oak)
}

export default function stankovic(m){
  m.at(0,0,0,2.291863,()=>{
    m.at(-6.604,-.186,0,0,()=>school(m))
    m.at(6.65,.182,0,0,()=>museum(m))
  })
}

