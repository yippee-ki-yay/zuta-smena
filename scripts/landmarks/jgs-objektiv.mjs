import {site,edges,door,glass,lamp,ink,pi,sides,cream,white,steel,amber,dark,silver,red} from './jgs-kit.mjs'
import {parking} from './jgs-parking-kit.mjs'
const green=0x384d55,lime=0xdbdacf,frame=0x646d76

// Office building No 11. The long, nearly continuous strip belongs to five
// attached addresses. The two long street walls are at different angles.
function module11(m,s,i){
  const p=s.building(484877662+i).p,h=14.683
  m.plan(0x898d8c,p,-1.401,h,0x747878)
  edges(m,p,(j,w)=>{
    if((j===0&&i>0)||(j===2&&i<4))return
    const stone=j===1||j===3?lime:0xbec2b9
    const side=j%2===0,n=side?2:3
    m.box(0x4b535a,0,1.766,.049,w,4.056,.173,'bd')
    m.box(stone,0,4.076,.139,w+.072,.698,.368,'b')
    m.box(stone,0,h-.621,.121,w+.118,1.472,.357,'b')
    for(let floor=0;floor<3;floor++){
      const y=5.527+3.238*floor
      glass(m,green,0,y,.166,w-.264,2.357)
      m.box(stone,0,y+1.626,.147,w+.036,.997,.328,'b')
      for(let k=0;k<n;k++){
        const x=-w/2+(k+.5)*w/n
        if(m.near)m.box(stone,x-w/(2*n)+.384,y,.181,.751,2.323,.429,'btd')
        else m.wall(stone,x-w/(2*n)+.384,y,.391,.751,2.323)
        if(m.near){
          const band=w/n-.766
          m.wall(dark,x+.359,y+.613,.21,band,.067)
          for(let q=1;q<4;q++)m.box(frame,x+.359+(q-2)*band/4,y,.274,.076,2.232,.168,'bdt')
          m.wall(0x858683,x-.016,y+1.629,.344,.036,.945)
          m.box(silver,x+.352,y-1.117,.333,band,.079,.173,'b')
          if((k+floor*5+i*2)%6===0){
            for(let n=0;n<7;n++)m.wall(0x95a5a2,x+.316,y+.418+n*.087,.316,band*.91,.045)
          }
        }
      }
      if(i===4||side)m.box(stone,w/2-.289,y,.197,.623,2.292,.398,'btd')
      if(m.near)m.wall(steel,0,y+1.61,.326,w,.048)
    }
    glass(m,0x374952,0,1.739,.173,w-.34,3.289)
    if(m.near){
      for(let k=0;k<6;k++){
        const x=w*(k/6-.5)+.068
        m.box(silver,x,1.743,.247,.078,3.524,.161,'btd')
        if(k%3===1)lamp(m,0xe1cbab,x+w/12,2.842,.265,w/6-.215,.065)
      }
      m.wall(silver,0,1.349,.195,w,.058)
      m.wall(steel,0,.217,.26,w,.324)
      m.box(silver,0,14.642,.134,w+.124,.19,.419)
    }
    if(!side&&m.near){
      door(m,-2.351,.315,2.673,2.225)
      m.box(0x313e46,-2.381,2.911,1.021,4.266,.161,2.273,'b')
      lamp(m,amber,-2.406,2.879,2.185,4.145,.061)
      if(m.near){
        const paper=['11G','11V','11B','11A','11'][i]
        m.box(dark,-.617,1.743,.37,.764,.822,.163,'b')
        ink(m,paper,-.617,1.801,.498,.649,.263,white)
        if(i===3){
          m.box(0x20262e,0,3.557,.411,w-.917,1.305,.304,'b')
          ink(m,'OBJEKTIV',-1.316,3.576,.592,7.463,.88,white,{stretch:true,slant:.109})
          m.box(red,4.018,3.564,.609,2.415,1.173,.092,'b')
          ink(m,'TV',4.016,3.544,.679,1.608,.665,white,{stretch:true})
        }
      }
    }
  })
  if(!m.near)return
  const x=p[0][0]+5.179,z=p[0][1]-5.952
  m.box(steel,x,15.183,z,4.113,1.048,2.3,'d')
  for(const d of sides){
    m.drum(0x46535b,x+d*.917,15.769,z,.795,.173,9)
    m.drum(silver,x+d*.917,15.92,z,.246,.204,6)
  }
}
function entry13(m,s){
  const p=s.building(1006050372).p
  m.plan(0x42484b,p,-1.129,9.223,steel)
  edges(m,p,(i,w)=>{
    for(const y of [2.219,6.383]){
      glass(m,0x3f6578,0,y,.099,w-.61,3.524)
      if(m.near)for(let j=-3;j<=3;j++)m.box(silver,j*w/7,y,.126,.107,3.652,.177,'btd')
      m.box(cream,0,y+1.98,.083,w+.112,.678,.391,'b')
      m.wall(silver,0,y+.823,.248,w,.066)
    }
    for(const d of sides)m.box(0xebe4d7,d*(w*.5-.418),4.169,.121,.736,9.786,.483,'bd')
    m.box(dark,0,8.936,.063,w+.154,.689,.199,'b')
    if(i%2===0)return
    door(m,-1.91,.239,2.773,2.431)
    m.box(steel,-1.883,3.161,1.199,5.934,.217,2.75,'b')
    m.box(0x194b71,3.431,3.967,.213,2.953,2.961,.358,'b')
    ink(m,'13',3.431,4.146,.435,2.471,1.781,white)
    lamp(m,amber,-1.849,3.09,2.594,4.942,.058)
  })
}

export default function objektiv(m){
  const s=site(m,-3209,770)
  for(let i=0;i<5;i++)module11(m,s,i)
  entry13(m,s)
  parking(m,s,-3228.53,757.21,.0356,17,3.262)
  s.put(-3233.38,758.91,pi+.049,()=>{
    const y=s.atGround(0,0)
    for(const d of sides)m.box(steel,d*1.223,y+.897,0,.153,2.779,.201,'d')
    m.box(0x253038,0,y+2.927,0,3.657,1.671,.296)
    ink(m,'JURIJA GAGARINA',0,y+3.369,.188,3.46,.174,white)
    ink(m,'11',0,y+2.754,.186,1.488,.794,white)
    lamp(m,red,0,y+2.244,.187,3.33,.091)
  })
}
