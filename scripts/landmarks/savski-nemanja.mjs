import {pi,tau,cos,sin,rad,lerp,tint,between} from './kit.mjs'
import {sides} from './savski-common.mjs'

// Stefan Nemanja on Savski trg. Static bronze study, 23.5 m to the sword tip.
// Individual robe folds and helmet tears are generated in the statue's frame.
const alloy=0x4f756a,shadow=0x294b44,highlight=0x719488
const cloak=0x496d62,umbra=0x223933,hair=0x344e47,metal=0x8da092
const ochre=0xae864d,gold=0xd9bd8b,oldGold=0xa78b5d,blade=0x8a9082
const fold=(a,h)=>.117*cos(9*a-.22*h)+.051*cos(18*a+.397*h)+.086*sin(6*a-.67*h)
const faceted=(m,col,a,b,c,d)=>{
  m.face(col,a,b,c,d)
  m.face(tint(col,.684),d,c,b,a)
}
function line(m,col,points,radius,n=6,tip=radius){
  for(let j=0;j<points.length-1;j++)m.rod(col,points[j],points[j+1],lerp(radius,tip,j/(points.length-1)),n,lerp(radius,tip,(j+1)/(points.length-1)))
}
function body(m,col,profile,steps,ridge,join=true){
  const emit=(j,i)=>{
    const a=tau*i/steps
    const [y,w,d,x,z,r=0]=profile[j]
    const change=r*(ridge?ridge(a,y):0)
    return [x+(w+change)*sin(a),y,z+(d+change)*cos(a)]
  }
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<steps;i++){
    const a=emit(j,i),b=emit(j,i+1),c=emit(j+1,i+1),d=emit(j+1,i)
    const k=sin((i+.5)/steps*7*tau+j*.14)
    m.face(tint(col,1+.028*k),a,b,c,d)
  }
  if(join){
    for(const end of [0,profile.length-1]){
      const [y,,,x,z]=profile[end],center=[x,y,z]
      for(let i=0;i<steps;i++){
        const a=emit(end,i),b=emit(end,i+1)
        m.tri(col,center,end?a:b,end?b:a)
      }
    }
  }
}
function staff(m){
  const n=m.near?46:18
  m.lathe(shadow,0,0,0,[[3.5,-.51],[3.5,.138],[0,.138]],n)
  m.lathe(gold,0,0,0,[[3.38,.139],[3.49,.14],[3.49,.174],[3.38,.174]],n)
  m.lathe(ochre,0,0,0,[[1.152,-.37],[1.152,.198],[1.226,.241],[1.232,.462],[1.384,.54],[1.387,.654],[1.22,.79],[1.18,1.597],[1.292,1.786],[1.261,2.212],[1.684,2.346],[2.184,2.773],[2.413,3.175],[2.528,3.851],[2.542,4.471],[2.474,4.572],[0,4.572]],n)
  body(m,gold,[[.573,1.163,1.163,0,0,.35],[.857,1.492,1.492,0,0,.94],[1.329,1.582,1.582,0,0,1.146],[1.865,1.464,1.464,0,0,.973],[2.077,1.186,1.186,0,0,.5]],m.near?80:18,a=>.093*cos(16*a))
  m.drum(alloy,0,5.371,0,2.482,2.099,n,2.412)
  if(!m.near)return
  for(const [h,r]of [[.24,1.227],[.426,1.276],[.721,1.285],[2.128,1.251],[2.294,1.55],[4.513,2.554]]){
    m.lathe(gold,0,h,0,[[r-.141,-.036],[r,-.055],[r+.03,0],[r,.045],[r-.142,.037]],n)
  }
  // Chased relief bands around the lower bowl, broken by vertical straps.
  m.radial(8,2.478,4.534,()=>{
    m.box(oldGold,0,.953,-.032,.331,1.957,.154)
    m.box(ochre,0,.942,.068,.151,1.883,.086)
    for(const y of [.242,.713,1.181,1.643])m.ball(gold,0,y,.119,.063,.119,.046,5,3)
  })
  m.radial(24,2.477,3.798,(i)=>{
    m.ball(m.shade(ochre,.185),0,.373,.049,.133,.191,.099,6,4)
    m.rod(oldGold,[0,-.252,-.131],[0,.235,.067],.218,7,.144)
    for(const s of sides)m.rod(i%3===0?gold:ochre,[.121*s,.118,.055],[s*.252,.267*(i%2?.86:-.93),.011],.082,5,.054)
    m.rod(oldGold,[-.311,.552,.019],[.301,.552,.019],.035,5)
  })
  m.radial(10,2.37,.16,()=>m.box(0x989582,0,.006,0,.042,.028,2.034))
}
function helmet(m){
  const n=m.near?82:25,h=m.near?21:8
  const profile=(i,j,size=0)=>{
    const a=tau*i/n,u=j/h
    const y=5.824+4.672*u+.347*cos(3*a+.35)*(1-u)**3+.088*sin(7*a+4.6*u)
    const r=size+3.24*Math.sqrt(Math.max(.019,1-u*u))+.115*cos(a*3-.503)+.047*sin(i*1.775+j*2.24)
    return [r*sin(a),y,r*cos(a)]
  }
  const holes=[[-.67,.361,.315,.185],[.148,.083,.206,.185],[.974,.591,.161,.155],[.75,.023,.241,.217],[-1.613,.194,.491,.211],[-.897,.803,.115,.189],[1.633,.247,.19,.29],[2.712,.413,.265,.129]]
  const present=(i,j)=>{
    if(j<0||j>=h)return false
    const a=tau*(i+.5)/n,y=(j+.5)/h
    for(const [q,u,w,l]of holes){
      const dx=Math.atan2(sin(a-q),cos(a-q))
      if((dx/w)**2+((y-u)/l)**2<1+.205*cos(i*3.7+j*2.92))return false
    }
    return true
  }
  for(let i=0;i<n;i++)for(let j=0;j<h;j++){
    if(!present(i,j))continue
    const a=profile(i,j),b=profile(i+1,j),c=profile(i+1,j+1),d=profile(i,j+1)
    faceted(m,m.shade(alloy,.091),a,b,c,d)
    if(!m.near)continue
    if(!present(i,j-1))m.rod(shadow,a,b,.069,5)
    if(!present(i+1,j))m.rod(shadow,b,c,.062,5)
    if(!present(i,j+1))m.rod(shadow,c,d,.059,5)
    if(!present(i-1,j))m.rod(shadow,d,a,.062,5)
  }
  m.ball(0x4d6e5f,0,8.056,0,2.402,2.602,2.32,n/2|0,h)
  m.ball(shadow,0,10.102,0,1.54,.572,1.312,m.near?25:11,6)
  // Small fixtures on the lower ring shine into the broken helmet.
  if(m.near){
    m.radial(7,2.962,.184,()=>{
      m.drum(0x74634d,0,0,0,.188,.071,8)
      m.lit(()=>m.drum(0xffdea1,0,.046,0,.143,.027,8))
    })
    for(const s of sides)m.at(0,0,0,.72*s,()=>{
      m.lit(()=>m.box(0xdbac5e,0,7.441,2.331,.257,1.631,.074))
    })
  }
  // Three splayed bronze fragments carry the shattered helmet to grade.
  for(const [a,angle,width] of [[2.97,.22,1.845],[1.766,.331,1.219],[-1.943,-.176,1.376]]){
    m.at(0,0,0,-a,()=>{
      const wing=(t,v)=>{
        const x=t*angle+width*v*(1-t*.426)+.122*cos(v*4+t*3)
        const u=6.376*t-.438+.219*sin(v*4+t*3)
        const r=6.194-3.251*t+.324*sin(t*pi)-.399*v*v
        return [x,u,r]
      }
      const k=m.near?15:4,l=m.near?9:3
      for(let j=0;j<k;j++)for(let i=0;i<l;i++){
        const a=(i/l)*2-1,b=a+2/l,t=j/k,q=t+1/k
        faceted(m,m.shade(cloak,.109),wing(t,a),wing(t,b),wing(q,b),wing(q,a))
      }
      for(const s of sides)line(m,shadow,Array.from({length:k+1},(_,j)=>wing(j/k,s)),.129,5,.075)
    })
  }
  if(!m.near)return
  for(const [a,b] of [[.456,.701],[-1.291,-.787],[2.182,2.915],[-2.426,-2.541]]){
    const p=Array.from({length:12},(_,i)=>profile((lerp(a,b,i/11)+sin(i*12.177)*.061)*n/tau,h*(.949-i*.061),.054))
    line(m,shadow,p,.054,5,.018)
  }
  for(const s of sides)m.at(0,0,0,-.022*s,()=>{
    m.box(ochre,0,8.623,2.183,.15,1.068,.277)
    m.box(ochre,0,8.803,2.173,.811,.151,.271)
  })
}
function robe(m){
  for(const s of sides)m.ball(shadow,s*.727,10.518,.839,.407,.266,.79,10,5,-.067,s*.045)
  body(m,cloak,[
    [10.222,1.469,1.115,.067,.025,.47],
    [10.525,1.518,1.124,0,.031,1.316],
    [10.881,1.281,.989,-.016,.032,.933],
    [11.424,1.305,.942,-.095,.011,1.272],
    [12.187,1.184,.906,-.071,-.077,1.019],
    [13.241,1.209,.979,-.089,-.045,1.133],
    [14.514,1.247,.964,-.047,-.032,1.033],
    [15.479,1.226,.872,-.027,.016,.791],
    [15.761,1.061,.784,-.004,.064,.272],
    [16.402,1.21,.833,-.031,.049,.857],
    [17.617,1.398,.943,-.062,.011,.691],
    [18.176,1.617,.95,-.055,-.092,.309],
    [18.505,1.265,.812,-.079,-.107,.19],
    [18.877,.719,.563,-.046,.152,.342],
    [19.168,.531,.499,-.01,.222,.197]
  ],m.near?61:16,fold)
  // Pleated hem. In front two patterned strips drop from the belt.
  body(m,alloy,[[15.435,1.255,.963,-.035,0],[15.872,1.211,.925,-.063,0],[15.992,1.162,.891,-.051,0]],m.near?34:12)
  if(m.near){
    for(const y of [15.478,15.953])line(m,highlight,Array.from({length:26},(_,i)=>[1.269*sin(i*tau/25),y,.97*cos(i*tau/25)]),.045)
    for(let i=-3;i<4;i++)m.ball(highlight,1.238*sin(.35*i),15.71,.95*cos(.35*i),.107,.138,.074,6,4)
    for(const s of sides){
      const pos=(j,k)=>[s*.2+k+.093*sin(.38*j),15.426-.318*j,1.07+.07*cos(.44*j)+.045*sin(1.14*j)]
      for(let i=0;i<15;i++){
        m.face(alloy,pos(i+1,-.173),pos(i+1,.173),pos(i,.173),pos(i,-.173))
        m.rod(shadow,pos(i,.18),pos(i+1,.18),.033,4)
        const pt=pos(i,.002)
        m.rod(highlight,pt,pos(i+.5,-.088),.025,4)
        m.rod(highlight,pos(i+.5,-.088),pos(i+1,.002),.025,4)
      }
    }
  }
  // The mantle hangs loose outside the tunic, gathered at the right breast.
  const point=(u,v)=>{
    const a=-.77+u*6.674
    const edge=cos(a)>0&&a<2?1:0
    const top=18.206-.503*sin(a)+.156*cos(2*a)
    const low=12.501+.923*sin(a)+1.37*cos(a)+edge*1.5
    const x=sin(a)*(1.517+.375*v)+.045*sin(a*12+v*2)
    const z=cos(a)*(1.072+.184*v)-v*.219+.047*cos(a*7-v*2)
    return [x,lerp(top,low,v),z]
  }
  const l=m.near?33:12,k=m.near?9:3
  for(let i=0;i<l;i++){
    const u=i/l,w=(i+1)/l,a=-.77+(u+w)*3.337
    if(cos(a)>.23)continue
    for(let j=0;j<k;j++){
      const v=j/k,b=(j+1)/k
      faceted(m,m.shade(cloak,.046),point(u,b),point(w,b),point(w,v),point(u,v))
    }
  }
  // Overlapping pleats funnel from the left elbow up towards the clasp.
  for(let j=0;j<(m.near?8:4);j++){
    const d=j*(m.near?.239:.46)
    const pts=[[-.834,18.04,.956],[-.191,17.905-.432*d,1.093],[.516,17.944-.775*d,1.037],[1.06,18.146-.974*d,.914],[1.492,18.154-1.14*d,.531],[1.66,17.736-1.178*d,.127]]
    const offset=[.032,.079,.121,.176,.263,.274]
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],mid=between(a,b,.51)
      mid[1]-=.054
      mid[2]+=.034
      m.rod(j%2?cloak:alloy,a,mid,offset[i-1],8,(offset[i-1]+offset[i])*.5)
      m.rod(j%2?cloak:alloy,mid,b,(offset[i-1]+offset[i])*.5,8,offset[i])
      m.ball(j%2?cloak:alloy,...b,offset[i],offset[i],offset[i],7,4)
    }
  }
  m.ball(ochre,-.844,18.04,.956,.188,.21,.119,8,5)
}

function sword(m) {
  // Figure's right hand closes around the upright grip. Knees and feet remain
  // planted while the body weight and sword both lean slightly to the right.
  line(m,alloy,[[-1.214,17.923,.003],[-1.527,17.041,.291],[-1.602,16.628,.528]],.577,9,.51)
  m.ball(cloak,-1.57,16.674,.473,.541,.607,.582,10,6)
  m.rod(cloak,[-1.625,16.703,.492],[-1.191,18.083,1.292],.498,11,.284)
  m.rod(highlight,[-1.251,17.884,1.173],[-1.201,17.996,1.246],.37,11,.361)
  m.ball(alloy,-1.174,18.376,1.366,.339,.49,.336,11,8)
  if(m.near){
    for(let i=0;i<4;i++)m.ball(highlight,-1.113,18.176+i*.168,1.617,.246,.117,.16,8,5,0,.093)
    m.ball(alloy,-.946,18.673,1.469,.17,.333,.137,9,6,-.432,-.442)
  }
  m.rod(oldGold,[-1.143,17.622,1.535],[-1.078,18.925,1.535],.113,10,.096)
  m.ball(gold,-1.154,17.572,1.535,.159,.193,.151,9,6)
  m.rod(ochre,[-1.611,18.848,1.58],[-.59,18.851,1.504],.072,8,.062)
  m.ball(oldGold,-1.101,18.879,1.533,.144,.094,.129,7,4)
  const edge=[[-1.231,18.905,1.539],[-.944,18.905,1.532],[-.916,23.5,1.375]]
  m.tri(blade,...edge)
  m.tri(shadow,edge[1],edge[0],edge[2])
  m.rod(metal,[-1.124,18.941,1.556],edge[2],.063,6,.019)
}
function charter(m){
  m.ball(cloak,1.524,16.594,.153,.608,.881,.723,10,7,.512)
  line(m,cloak,[[1.691,16.194,.326],[1.654,15.883,.863],[1.6,15.834,1.321]],.552,9,.428)
  m.rod(alloy,[1.612,15.834,1.156],[1.6,15.834,1.249],.519,11,.541)
  m.at(1.578,15.615,1.742,-.17,()=>{
    const point=(x,y)=>[x*(.938+y*.058),-y,.012-.169*morph(y)+.069*x]
    function morph(y){return sin(y*1.682)}
    const n=m.near?16:4,w=.834
    for(let i=0;i<n;i++){
      const a=i*2.167/n,b=(i+1)*2.167/n
      faceted(m,0x93866a,point(-w,b),point(w,b),point(w,a),point(-w,a))
      if(!m.near)continue
      for(let j=0;j<5;j++){
        const u=j*.281-.695
        const P=point(u,b-.051)
        P[2]+=.024
        const Q=point(u+.144+m.random()*.105,b-.05)
        Q[2]+=.024
        if(m.random()<.916)m.rod(0x594e36,P,Q,.017,4)
      }
    }
    m.rod(oldGold,[-.898,.016,.003],[.903,.016,.003],.163,10,.147,true)
    m.ball(alloy,0,.17,-.173,.414,.311,.349,10,6)
    if(m.near)for(let j=0;j<4;j++)m.ball(alloy,-.243+j*.166,.112,.117,.098,.259,.129,9,5,-.489)
  })
}
function head(m){
  const n=m.near?30:11
  body(m,alloy,[
    [18.94,.295,.309,0,.309],[19.107,.398,.422,0,.397],[19.313,.541,.554,-.019,.429],
    [19.796,.699,.613,-.053,.477],[20.077,.722,.673,-.031,.421],
    [20.427,.681,.675,-.055,.447],[20.738,.497,.479,-.042,.423],
    [20.887,.136,.173,-.044,.398]
  ],n)
  body(m,hair,[[17.597,.044,.066,-.118,1.092],[17.944,.267,.214,-.102,1.024],[18.661,.41,.305,-.069,.984],[19.334,.577,.369,-.006,.819],[19.548,.483,.316,-.012,.809]],n,a=>.024*cos(13*a))
  m.ball(hair,-.049,20.543,.329,.714,.454,.752,m.near?18:9,8)
  for(const s of sides){
    m.ball(hair,s*.611,19.663,.052,.263,.855,.638,m.near?12:6,6,-.15,s*.151)
    line(m,hair,[[s*.503,20.016,.134],[s*.691,19.482,.009],[s*.756,18.994,-.137],[s*1.045,18.441,-.251]],.336,9,.274)
    m.ball(alloy,s*.651,19.694,.614,.107,.235,.134,8,4,.252)
    m.ball(umbra,s*.244,19.913,1.049,.204,.082,.082,9,4,0,s*.075)
    m.rod(highlight,[.072*s,19.992,1.104],[.499*s,20.034,.954],.097,7,.068)
    m.rod(highlight,[.073*s,19.727,1.073],[.477*s,19.77,.962],.139,8,.082)
    m.rod(hair,[0,19.452,1.201],[.392*s,19.216,1.124],.105,7,.024)
    if(!m.near)continue
    m.ball(highlight,s*.239,19.918,1.116,.126,.043,.041,9,5)
    m.ball(umbra,s*.238,19.901,1.149,.039,.04,.028,7,4)
    for(let i=0;i<13;i++){
      const t=i/12
      m.ball(i%2?ochre:oldGold,s*(.602-.069*t),20.193-t*1.957,.948+.079*sin(t*pi),.059,.074,.069,6,4)
    }
    for(let i=0;i<6;i++){
      const x=s*(.062+.081*i)
      line(m,i%2?shadow:cloak,[[x,19.283,1.194-.16*i/6],[x*.724,18.863,1.231-.13*i/6],[x*.571,18.392,1.301-.097*i/6],[-.1+x*.213,17.896+.05*i,1.245]],.044,5,.016)
    }
  }
  m.rod(alloy,[0,20.071,1.067],[-.012,19.583,1.343],.09,8,.13,true)
  m.ball(umbra,0,19.268,1.197,.164,.038,.033,8,4)
  // Circlet, bead chains and raised quatrefoils.
  body(m,shadow,[[20.169,.765,.782,-.041,.411],[20.384,.774,.798,-.04,.391]],n)
  if(!m.near)return
  for(const y of [20.184,20.398]){
    const points=Array.from({length:28},(_,i)=>[-.041+.779*sin(tau*i/27),y,.397+.8*cos(tau*i/27)])
    line(m,highlight,points,.025,5)
  }
  for(let i=0;i<14;i++)m.ball(ochre,-.041+.787*sin(tau*i/14),20.286,.394+.804*cos(tau*i/14),.071,.081,.075,6,4)
}
export default function nemanja(m){
  // The figure looks towards Nemanjina. The station entrance sits 7m off-axis.
  m.at(0,0,0,-62.73*rad,()=>{
    staff(m);helmet(m)
    if(m.near){robe(m);sword(m);charter(m);head(m)}
    else{
      // Preserve the silhouette beyond the square.
      body(m,cloak,[[10.27,1.534,1.053,0,.081],[11.286,1.258,1.076,0,.01],[15.581,1.225,.981,0,.025],[17.797,1.677,.992,0,0],[18.917,.671,.641,0,.163]],11)
      m.ball(alloy,-.052,20.019,.368,.746,.957,.851,9,6)
      m.rod(hair,[0,19.436,.851],[0,17.854,1.12],.514,8,.15)
      m.rod(hair,[0,20.108,.049],[0,18.311,-.207],.641,8,1.001)
      for(const s of sides)m.rod(cloak,[s*1.479,17.889,-.37],[s*1.489,12.793,-.538],.426,6,.297)
      line(m,alloy,[[-1.127,17.927,.039],[-1.497,16.667,.517],[-1.183,18.419,1.411]],.584,7,.327)
      m.rod(metal,[-1.165,17.926,1.516],[-.906,23.5,1.365],.112,5,.023)
      m.rod(ochre,[-1.661,18.849,1.537],[-.563,18.849,1.518],.081,6)
      m.rod(alloy,[1.303,17.744,-.048],[1.658,15.771,1.517],.587,8,.488)
      m.box(oldGold,1.617,14.567,1.641,1.716,2.363,.154)
    }
  })
}
