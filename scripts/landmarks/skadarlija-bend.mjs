// Pre-war stepped corner and deep radial loggias opposite Gospodar Jevremova.
import {house,local,range,tint,plinth,masonry,cornice,glassPanel,course,apartment,closedBlinds,ac,drain,canvas,plaque,door,doors,label,baguette,grille,bollard,disc,ivory,iron,gold,sides,pi} from './skadarlija-kit.mjs'
const center=[308.57,-964.12]
const ochre=0xcfbea3,stone=0xbbb3a2,brass=0x987c53,chalk=0xe6e0d3,chrome=0xbbc1bc

function bottles(m,x,y,z,w){
  if(!m.near)return
  range(8,x-w*.421,x+w*.421,(u,i)=>{
    const c=[0x547f39,0x597138,0x717f38][i%3]
    m.box(c,u,y+.061,z,.24,.139+m.random()*.149,.146,'b')
    if(i%2===0)m.box(0xbb3842,u,y+.187,z+.046,.159,.096,.109,'b')
  })
  m.box(0x754737,x,y-.051,z-.018,w,.184,.273,'b')
}
function cornermould(m,a,c,b,h,front,back=.058){
  const ring=a.ring.slice(2,8),pt=(k,v,d)=>{
    const [x,z]=ring[k],p=ring[Math.max(k-1,0)],q=ring[Math.min(k+1,5)]
    const s=q[0]-p[0],t=q[1]-p[1],L=Math.hypot(s,t)
    return [x-d*t/L,a.origin+v,z+d*s/L]
  }
  for(let k=0;k<5;k++){
    const f=(i,v)=>pt(k+i,b+v*h,front),r=(i,v)=>pt(k+i,b+v*h,back)
    m.face(c,f(0,0),f(1,0),f(1,1),f(0,1))
    m.face(tint(c,1.031),f(0,1),f(1,1),r(1,1),r(0,1))
    m.face(tint(c,.867),r(0,0),r(1,0),f(1,0),f(0,0))
    if(k===0)m.face(c,r(0,0),f(0,0),f(0,1),r(0,1))
    if(k===4)m.face(c,f(1,0),r(1,0),r(1,1),f(1,1))
  }
}
function ribbon(m,x,y,w,d,c){
  course(m,tint(c,.917),x,y-.127,.012,w,.254,d)
  course(m,c,x,y+.369,d-.142,w,.612,.145)
  if(!m.near)return
  for(const s of sides)course(m,c,x+s*(w*.5-.059),y+.368,.05,.119,.612,d-.045)
  for(const h of [y+.717,y+.913])m.box(chrome,x,h,d-.041,w,.053,.055,'b')
  range(4,x-w*.479,x+w*.479,u=>m.wall(0x807a70,u,y+.818,d,.035,.249))
  course(m,tint(c,.747),x,y-.063,d-.035,w,.039,.068)
}
function tower(m,g){
  const top=24.576
  const a=house(m,g,'F23',[7,9],top,ochre,0x706559,9)
  function base(p){
    plinth(p,1.884,0x998c7a,2)
    if(m.near)for(let k=0;k<5;k++)m.wall(0x645c55,0,1.552-k*.381,.055,p.w,.032)
    course(m,stone,0,4.894,.011,p.w,.358,.437)
    cornice(p,top,0xd3c3a7)
  }
  for(let j=2;j<7;j++)a.facet(j,j+1,p=>{
    base(p)
    if(j%2===0){
      const width=Math.min(p.w-.247,.918)
      apartment(m,0,3.271,.031,width,1.735,1,ivory,1)
      m.wall(iron,0,.637,.127,width,.812)
      grille(m,0x746858,0,.655,.178,width,.793,5)
      for(let row=0;row<6;row++)apartment(m,0,6.519+row*3.174,.041,width,2.698,1,ivory,1,false,row===2&&j===2)
    }
  })
  for(let n=0;n<6;n++){
    const y=5.094+3.174*n
    cornermould(m,a,ochre,y-.289,.289,1.298,-.071)
    cornermould(m,a,tint(ochre,.97),y+.082,.613,1.278,1.106)
    if(m.near){
      cornermould(m,a,0x7c7366,y-.102,.053,1.327,1.259)
      cornermould(m,a,chrome,y+.724,.051,1.307,1.171)
      cornermould(m,a,chrome,y+.907,.051,1.307,1.212)
      for(let j=2;j<7;j++)if(j%2===0)a.facet(j,j+1,p=>{
        if(n===1)canvas(m,0,y+2.871,.049,p.w-.163,1.491,.497,[0xddd8c6])
        m.wall(chrome,0,y+.819,1.284,.037,.216)
      })
    }
  }
  cornermould(m,a,ochre,top-.183,.188,1.389,-.081)
  a.facet(7,9,p=>{
    const {w,y}=p,x0=35.31-(27.25+47.78)/2
    base(p)
    const shell=0xd1c1a8
    for(const [x,width]of [[-8.977,2.461],[-1.874,4.459],[6.717,7.041]]){
      m.box(shell,x,14.801,.224,width,19.477,.441,'btd')
    }
    for(let row=0;row<6;row++){
      const b=5.114+row*3.174
      for(const x of [-8.96,-1.84,4.839,8.501])apartment(m,x,b+1.493,.462,x< -6?.645:1.991,1.871,x< -6?1:2,chalk,1,false,(x>5&&row===2)||(x<0&&row===4))
      for(const x of [-5.945,1.791]){
        apartment(m,x,b+1.38,.013,2.263,2.612,3,ivory,1)
        ribbon(m,x,b,x<0?3.564:2.89,1.062,ochre)
        if(row===1&&x<0){
          canvas(m,x,b+2.949,.061,2.987,1.275,1.787,[0xf2f2e7])
          bottles(m,x,b+.788,1.186,2.592)
        }
        if((x>0?row===2:row===4))bottles(m,x,b+.833,1.124,2.361)
      }
      if(row<3)ac(m,-4.001,b+1.721,.511,.781)
      if(row%2===1)ac(m,-.372,b+.857,.532,.769)
    }
    for(const x of [-9.196,-7.447,-5.287,-3.858,.511,2.474,5.124,7.227,9.216]){
      apartment(m,x,3.321,.043,1.132,1.888,2,ivory,1,false,x===2.474)
      if(x< -2.859){
        m.wall(iron,x,.757,.092,.681,.685)
        grille(m,0x8f7e67,x,.775,.117,.66,.67,5)
      }
    }
    door(m,x0,y(x0),.117,1.738,2.891-y(x0),0x66594a)
    canvas(m,x0,3.047,.057,2.145,1.168,.346,[0x948775])
    plaque(m,x0+1.158,2.259,.137,'23')
    for(const [x,w]of [[1.568,3.589],[6.828,6.11]]){
      glassPanel(m,x,.132,2.577,.109,w,0x384246,0x453d37,2.132,3)
      course(m,0x453d41,x,2.844,.146,w+.207,.583,.249)
    }
    door(m,8.496,y(8.496),.237,1.219,2.567-y(8.496),0x453a38,0x514449,false)
    label(m,0xdba8ac,'ALLURE',7.001,2.725,.414,.213,.147,1.226)
    for(const x of [-9.994,9.974])drain(m,x,-.879,top,.662,.073)
  })
  a.facet(0,2,p=>{
    const {w}=p
    base(p)
    for(let k=0;k<6;k++){
      const b=5.112+k*3.174
      range(7,-9.412,9.412,(x,i)=>{
        apartment(m,x,b+1.493,.013,i===6?.871:1.847,1.871,i===6?1:2,chalk,1,false,(k+i)%4===2)
        if(i===1||i===4)ribbon(m,x,b,3.315,1.028,ochre)
        if(i===3&&k%2===1)ac(m,x,b+1.015,.143)
      })
    }
    range(7,-9.412,9.412,x=>apartment(m,x,3.178,.059,1.647,1.802,2,ivory,1))
    plaque(m,w*.5-1.827,2.486,.143,'ГОСПОДАР ЈЕВРЕМОВА',.221)
    m.reflect(()=>m.wall(0x424948,w*.5-3.141,13.191,.137,1.296,19.033))
    if(m.near)for(let n=0;n<18;n++)m.wall(0x6f7371,w*.5-3.141,4.312+n*1.031,.159,1.304,.057)
  })
  a.back(10,11,6,5,3.371,3.219)
  a.back(11,12,5,4,4.759,3.209)
}
function lantern(m,x,y,z){
  if(!m.near)return
  m.rod(iron,[x,y+.222,z],[x,y+.222,z+.279],.021,4)
  m.rod(iron,[x,y+.097,z+.279],[x,y+.222,z+.279],.021,4)
  m.lit(()=>m.drum(0xffe8ab,x,y,z+.279,.079,.219,5,.116))
  m.drum(iron,x,y+.135,z+.279,.136,.102,5,.021)
  m.drum(iron,x,y-.134,z+.279,.036,.065,5,.092)
}
function pearl(m,g){
  const c=0xdec397
  const a=house(m,g,'F25',[2,3],24.819,c,0x6a5849,9)
  a.face(p=>{
    const {w,y,top}=p
    plinth(p,.904,0x846d56)
    masonry(p,0xb9a993,4.261,.918,.551)
    course(m,0xd0bda6,0,4.266,.063,w,.146,.198)
    for(let row=0;row<6;row++){
      const b=4.427+3.335*row
      range(6,-6.126,6.126,(x,i)=>{
        apartment(m,x,b+1.454,.032,1.217,2.245,2,ivory,1,false,(row*3+i)%5===4)
        if(row===0&&i===0)bottles(m,x,b+.439,.221,1.279)
        if((row===0&&i>1)||(row+i)%7===2)ac(m,x+.982,b+1.861,.062,.78)
      })
      if(row<5&&row!==0)for(const s of sides)ribbon(m,s*3.659,b,4.629,1.128,c)
      if(m.near)for(let j=0;j<3;j++)m.wall(tint(c,.925),0,b+j*1.118,.018,w,.029)
    }
    for(const s of sides)drain(m,(w*.5-.135)*s,-.638,top,.179,.08)
    doors(m,1.136,y(1.136),.145,1.887,2.959-y(1.136),0x564636)
    for(const [w,t,z]of [[2.872,3.325,.082],[2.608,3.202,.142],[2.398,3.122,.199]])for(const d of sides){
      course(m,0x968572,1.136+d*w*.5,t*.5,z,.131,t,.147)
      course(m,0x968572,1.136,t,z,w+.133,.131,.154)
    }
    for(const s of sides)lantern(m,1.134+1.518*s,3.572,.196)
    course(m,brass,1.136,3.62,.045,1.913,.295,.164)
    label(m,iron,'ФРАНЦУСКА 25',1.136,3.559,.23,.111,.124,1.083)
    for(const x of [3.755,6.074]){
      apartment(m,x,2.172,.049,1.246,2.047,2,iron)
      closedBlinds(m,x,2.172,.153,1.168,1.939,0xb5a692)
      grille(m,0x695647,x,2.193,.179,1.151,1.949,9)
    }
    glassPanel(m,-3.983,.392,3.288,.088,5.728,0x354452,iron,2.441,4)
    door(m,-2.371,y(-2.371),.191,1.494,3.306-y(-2.371),iron,0x425267,false)
    canvas(m,-4.037,3.694,.081,5.793,.692,.301,[0x1e2631])
    for(const d of sides)m.at(2.794+d*.041,4.219,.864,-d*pi/2,()=>{
      m.box(0x251f20,0,0,.011,1.615,.811,.082,'b')
      label(m,0xe0d6bd,'BLACK PEARL',0,-.226,.089,.106,.101,1.163)
      if(m.near){
        disc(m,ivory,0,.13,.081,.172,12)
        disc(m,0x251f20,0,.13,.104,.145,12)
        disc(m,ivory,0,.067,.131,.052,9)
      }
    })
    cornice(p)
  })
  a.back(3,4,5,3,4.739,3.333)
  a.back(4,5,5,1,4.739,3.333)
}
function gate(m,g){
  const a=house(m,g,'F27',[3,4],12.998,0xe3d9bf,0x91553e)
  a.face(p=>{
    plinth(p,1.214,0x877867)
    for(let k=0;k<3;k++){
      range(5,-4.847,4.847,x=>apartment(m,x,2.589+k*3.95,.057,1.362,2.282,2,ivory,1))
      course(m,0xc5b8a0,0,4.179+k*3.96,.012,p.w,.241,.315)
    }
    doors(m,0,p.y(0),.129,1.873,3.936-p.y(0),0x584331,true)
    plaque(m,1.44,2.246,.103,'27')
    cornice(p,p.top,ivory,true)
  })
  a.back(2,3,3,4,2.755,3.865)
  a.back(4,5,3,4,2.755,3.865)
}
function mapBoard(m,g){
  if(!m.near)return
  const u=25.795,v=-9.382
  m.at(u,g(u,v),v,pi/2-.178,()=>{
    m.box(iron,0,1.489,0,1.103,3.073,.123,'d')
    for(const d of sides)m.at(0,0,d*.071,d>0?0:pi,()=>{
      m.wall(0x89362a,0,2.858,.015,1.097,.324)
      label(m,ivory,'СКАДАРЛИЈА',0,2.833,.038,.07,.143)
      label(m,0xc9ba96,'SKADARLIJA',0,2.744,.044,.041,.109)
      m.wall(0x34393a,0,1.827,.018,.946,1.016)
      for(let k=0;k<8;k++){
        const x=-.416+k*.123
        baguette(m,0xb6b09f,[x-.051,1.458,.035],[x+.054,2.198,.035],.015)
        baguette(m,0xb6b09f,[-.411,1.514+k*.094,.035],[.407,1.411+k*.094,.035],.012)
      }
      baguette(m,gold,[-.361,1.424,.048],[.251,2.24,.048],.028)
      disc(m,0xd44638,-.027,1.881,.061,.049,9)
      for(let n=0;n<9;n++)m.wall(stone,-.083,1.224-n*.073,.026,n%3?.737:.444,.019)
      label(m,ivory,'БЕОГРАД',0,.319,.038,.092,.159)
    })
  })
  for(const [x,z]of [[24.073,-9.394],[23.348,-10.959],[22.924,-12.476],[22.402,-14.157]])bollard(m,g,x,z)
}
export default function bend(m){
  local(m,center,g=>{tower(m,g);pearl(m,g);gate(m,g);mapBoard(m,g)})
}
