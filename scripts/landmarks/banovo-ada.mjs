import {parcel,edge,ribbon,entrance,plant,word} from './banovo-kit.mjs'
import {ada,directory,garage,hm} from './banovo-ads.mjs'
import {footbridge} from './banovo-pasarela.mjs'
import {sin,cos,lerp,pi} from './kit.mjs'

// Way 485874154 in metres, origin at the Radnička / Paštrovićeva corner.
// U follows Radnička towards the Sava. Negative V goes uphill towards Visoka.
// The plan breaks at tenant boundaries, garage spurs and the roof car park.
const front=[[-4.76,-7.47],[-4.32,-5.64],[-3.37,-3.56],[-2.09,-1.96],[0,0],
  [1.93,.92],[4.11,1.24],[6.59,1.28],[9.34,.5],[12.81,-1.86],[15.68,-3],
  [17.99,-3.09],[19.07,-3.13],[23.18,-2.16],[27.13,-.29],[31.81,2.8],[34.18,3.63],
  [36.34,3.9],[38.4,3.65],[40.49,2.97],[42.95,2.26],[45.06,1.92],[70.31,1.92],
  [74.17,1.88],[76.41,1.4],[78.39,.22],[79.25,-.9]]
const west=[[84.33,-23.35],[84.33,-25.23],[83.72,-26.52],[82.87,-27.35],[81.3,-27.88],
  [79.75,-32.59],[70.75,-30.51],[68.74,-28.48],[64.67,-60.69],[68.36,-94.12],[72.4,-112.78]]
const south=[[79.99,-142.14],[79.39,-145.39],[78.12,-147.25],[78.69,-149.94],
  [78.17,-153.29],[75.75,-155.81],[75.98,-158.17],[75.64,-159.25],[74.19,-161.94],
  [72.17,-163.25],[63.51,-165.56],[41.24,-172.55],[38.34,-173.91],[36.31,-175.28],
  [34.35,-177.43],[30.13,-182.91],[26.61,-186.31],[24.27,-187.59],[21.88,-188.19],
  [18.67,-188.27],[16.09,-188.21],[13.82,-187.44],[12.51,-187.06],[8.18,-182.38],
  [5.23,-178.19],[2.52,-156.43],[1.63,-146.51]]
const east=[[.985,-140.27],[.132,-129.065],[-.86,-96.6],[-3.91,-86.53],
  [-5.612,-59.11],[-6.362,-46.63],[-7.14,-33.24]]
const white=0xeeeae1,stone=0xd7d3c7,slate=0x615e5a,iron=0x444347
const led=[0x419a76,0xca5252,0x5f75b2,0x47985f]

function chain(m,points,draw,closed=false){
  for(let j=0;j<points.length-(closed?0:1);j++){
    const p=points[j],q=points[(j+1)%points.length]
    edge(m,p,q,w=>draw(w,j,p,q))
  }
}

function band(m,w,y,d=.626,h=.594){
  if(!m.near)return m.wall(white,w/2,y,.178,w,h)
  m.box(white,w*.5,y,.063,w+.088,h,d,'blr')
  m.box(0xa49c91,w*.5,y-h*.5-.046,.052,w+.062,.087,d*.81,'blrt')
}

function fins(m,w,base,top,seed,lit=true){
  // Full-height folded aluminium fins. Hue alternates subtly along the arcs.
  const count=Math.max(1,Math.round(w/.645)),h=top-base
  if(!m.near){
    m.wall(0xb49a74,w*.5,base+h*.5,.082,w,h)
    return
  }
  const swatches=[0xba925f,0xd3b383,0xc6a476,0xd4b88c,0xb18c62]
  for(let i=0;i<count;i++){
    const x=w*(i+.5)/count
    const d=.399+.093*sin(seed+x*.314)
    const k=swatches[(i+seed)%swatches.length]
    if(!lit){
      m.wall(i%3?0xb1946e:0xb69d76,x,base+h*.5,.137,.272,h)
      continue
    }
    const skew=.136*sin(x*.113+seed*1.07)
    const a=x-.047,b=x+.047
    // Three visible faces. Concealed ends meet the white horizontal fascias.
    m.face(k,[a+skew,base,d],[b+skew,base,d],[b+skew,top,d],[a+skew,top,d])
    m.face(0x99754c,[a,base,.031],[a+skew,base,d],[a+skew,top,d],[a,top,.031])
    m.face(0xd4b480,[b+skew,base,d],[b,base,.031],[b,top,.031],[b+skew,top,d])
    for(const y of [5.758,11.376,17.082]){
      if(y<=base||y>top+.2)continue
      const group=Math.floor(i/11)+Math.round(y)+seed
      const col=led[group%4]
      m.lit(()=>{
        m.wall(col,x,y-.426,.137,w/count*.922,.074)
        if(i%2===0)m.wall(col,x+skew,y-.555,d+.011,.075,.259)
      })
    }
  }
}

// A band of low planting crosses the green wall in alternating dark waves.
function garden(m){
  const pts=front.slice(13,20)
  chain(m,pts,(w,j,p)=>{
    const nx=m.near?Math.ceil(w/.616):1,ny=m.near?19:2
    const knots=Array.from({length:nx+1},(_,u)=>Array.from({length:ny+1},(_,v)=>[
      w*(u+(u===0||u===nx?0:(m.random()-.5)*.53))/nx,
      .624+10.401*(v+(v===0||v===ny?0:(m.random()-.5)*.61))/ny,
      .129+(u===0||u===nx?0:m.random()*.052)
    ]))
    for(let u=0;u<nx;u++)for(let v=0;v<ny;v++){
      const x=w*(u+.5)/nx,y=.624+10.401*(v+.5)/ny
      const t=.52+.51*sin((x+p[0])*.279-y*.936+.576*sin(y))
      const col=t>.673?0x435631:t>.36?0x40482c:0x39372c
      m.tri(m.shade(col,.08),knots[u][v],knots[u+1][v],knots[u+1][v+1])
      m.tri(m.shade(col,.074),knots[u][v],knots[u+1][v+1],knots[u][v+1])
      if(m.near)for(let k=0;k<2;k++){
        const a=x+.3*(m.random()-.5),b=y+.36*(m.random()-.5)
        const s=.056+m.random()*.086
        m.tri(m.shade(col,.394),[a+s*.41,b-s,.258],[a+s,b+s,.19],[a-s,b+.44*s,.187])
      }
    }
    m.box(stone,w/2,.379,.106,w+.042,.535,.296,'blr')
    if(m.near)for(let k=0;k<Math.round(w*.61);k++)m.lit(()=>m.wall(0xd8c786,w*(k+.5)/Math.round(w*.61),.72,.162,.312,.102))
  })
  // Follow the actual curve instead of laying a flat sign across a bend.
  const onWall=([x,y,z])=>{
    const i=Math.max(1,pts.findIndex(p=>p[0]>=x))
    const [u,v]=pts[i-1],[a,b]=pts[i]
    return [x,y,lerp(v,b,(x-u)/(a-u))+z]
  }
  m.lit(()=>ada({near:m.near,face:(col,...p)=>m.face(col,...p.map(onWall))},32.421,5.967,.523,5.09))
}

function streetFront(m){
  chain(m,front,(w,j)=>{
    band(m,w,11.446,.963,.664)
    if(j<4||j>=19){
      fins(m,w,-.572,11.111,j)
      band(m,w,5.811,.951,.391)
      return
    }
    if(j>12)return
    const n=Math.max(1,Math.round(w/1.435))
    if(j<=7){
      ribbon(m,0x39515b,w*.5,2.823,.106,w,5.363,n,0x363a3e,.731)
      ribbon(m,0x3a4f56,w*.5,8.574,.096,w,4.935,n,0x31383a,.663)
      band(m,w,5.663,1.498,.846)
      if(m.near)m.box(0x4d5052,w*.5,5.852,.551,w+.037,.234,.566,'blr')
    }else ribbon(m,0x415564,w*.5,5.758,.072,w,10.663,n,iron,.657)
  })
  garden(m)
  m.at(0,0,2.465,0,()=>directory(m))
  if(m.near){
    for(const j of [4,8,13,19])m.drum(white,front[j][0],5.877,front[j][1],.242,11.184,9)
    m.lit(()=>{
      word(m,0xd52334,'LINDEX',5.018,3.457,1.568,.696,.149)
      word(m,0xe8e2d4,'CALLIOPE',4.895,8.261,1.584,.631,.12)
    })
    m.at(4.772,0,1.338,0,()=>entrance(m,0,.151,.17,2.879,2.689,0x4e534e))
    m.at(17.53,.35,-2.219,0,()=>{
      m.box(iron,0,3.244,.183,8.801,.348,2.338,'b')
      for(let i=-1;i<=1;i++){
        entrance(m,i*2.713,.017,.274,2.633,2.939,0x777877)
        m.lit(()=>m.wall(0xf7edcb,i*2.713,3.103,1.378,2.175,.053))
      }
      m.box(0xb7afa0,0,-.139,.62,8.658,.287,2.527,'bd')
    })
    m.box(0x596262,1.208,2.467,1.234,1.293,4.547,.161,'b')
    m.lit(()=>m.wall(0xa7c1bb,1.208,2.63,1.327,1.149,3.996))
  }
}

function terrace(m,pts,y,roof,glazed){
  m.plan(0xd7d1c6,pts,y,roof,0xa9a597)
  chain(m,pts,(w,j)=>{
    if(glazed(j)){
      ribbon(m,0x44606b,w*.5,(y+roof)*.5,.087,w,roof-y-.557,Math.max(1,Math.round(w/1.558)),0x484d4d,0)
      if(m.near){
        const count=Math.round(w/2.474)
        for(let i=0;i<count;i++)m.box(0xd2b487,w*(i+.5)/count,(y+roof)/2,.367,.194,roof-y-.147,.597,'btd')
      }
    }else fins(m,w,y+.287,roof-.224,j,false)
    band(m,w,roof,.951,.565)
  },true)
}

function rail(m,pts,y){
  chain(m,pts,(w,j)=>{
    m.reflect(()=>m.wall(0x738a8d,w*.5,y+.499,.032,w,1.042))
    m.box(slate,w/2,y+1.056,.057,w+.067,.087,.12,'blr')
    if(!m.near)return
    const n=Math.max(1,Math.round(w/2.142))
    for(let i=0;i<n;i++)m.wall(0x718079,i*w/n,y+.56,.073,.079,1.029)
    if(j%4)return
    const x=w*.5
    m.rod(0x6f6d6c,[x,y,0],[x,y+2.883,0],.054,5)
    m.lathe(slate,x,y,0,[[.31,2.997],[0,3.117]],6)
    m.lit(()=>m.lathe(0xffedd1,x,y,0,[[.066,2.818],[.31,2.997]],6))
  })
}

function sideAds(m,w){
  const board=(x,width,col)=>{
    m.box(0xc5beac,x,8.633,.452,width+.196,5.349,.32,'b')
    m.wall(col,x,8.622,.646,width,5.112)
  }
  board(5.023,7.973,0xe9e6dc)
  board(13.937,7.691,0x433c36)
  board(22.041,6.863,0x555063)
  m.lit(()=>hm(m,4.97,8.624,.735,2.122))
  if(!m.near)return
  m.lit(()=>{
    word(m,white,'STARBUCKS',13.937,6.781,.737,.591,.182)
    word(m,white,'CINESTAR',22.021,7.032,.738,.554,.159)
  })
  for(let j=0;j<16;j++){
    const r=1.231,p=t=>[13.95+r*cos(t*pi/8),9.233+r*sin(t*pi/8),.678]
    m.tri(0x347057,[13.95,9.233,.678],p(j),p(j+1))
  }
  m.lit(()=>word(m,white,'S',13.953,8.599,.716,1.299,.184))
}

function upper(m){
  const mid=[[-4.76,-7.47],[-3.91,-6.476],[-1.89,-5.321],[3.16,-4.711],[6.67,-3.415],
    [11.232,-2.13],[17.45,-1.65],[23.16,-2.428],[31.49,-5.881],[35.423,-6.056],
    [39.287,-5.19],[42.375,-2.912],[44.958,.133],[48.014,1.92],
    ...front.slice(22),...west,[76.22,-127.08],[74.033,-132.497],[69.584,-135.912],[47.469,-141.523],
    [33.21,-142.82],[16.818,-141.736],[7.419,-139.735],[3.168,-136.287],[.132,-129.065],...east.slice(2)]
  terrace(m,mid,11.372,17.072,j=>j<13)
  rail(m,front.slice(2,22),11.776)
  const high=[[.831,-20.224],[1.683,-13.522],[3.995,-9.102],[7.16,-7.812],[11.952,-7.239],
    [19.367,-7.467],[25.383,-8.856],[33.778,-12.187],[41.613,-13.333],[47.49,-12.306],[55.448,-9.636],
    [60.072,-11.043],[62.023,-15.09],[57.379,-62.715],[62.959,-93.961],[64.932,-113.964],
    [62.43,-120.552],[55.583,-124.974],[30.296,-126.416],[15.428,-124.445],[9.413,-118.844],
    [6.381,-111.98],[6.123,-78.711],[.52,-47.75]]
  terrace(m,high,17.038,22.771,j=>j<12||j===13||j===14)
  rail(m,mid.slice(0,14),17.395)
  rail(m,high.slice(0,12),23.044)
  if(m.near){
    for(const [x,z]of [[9.01,-5.49],[25.64,-6.192],[39.056,-8.127],[45.347,-4.016]])plant(m,x,17.083,z,2.615)
    // Current food court sits behind the curved upper promenade.
    m.box(0x678088,13.216,14.526,-2.337,7.552,.812,.231,'b')
    m.lit(()=>word(m,white,'FOOD COURT',13.212,14.359,-2.21,.39))
  }
  // Rounded perforated cinema volume and longitudinal atrium skylight.
  const cinema=[[6.838,-39.835],[7.36,-31.651],[8.652,-26.719],[11.478,-23.812],
    [15.27,-22.114],[23.921,-20.114],[43.538,-20.667],[49.389,-22.875],[52.061,-27.19],
    [52.923,-33.75],[51.654,-62.421],[49.81,-66.193],[43.432,-68.753],[15.832,-68.996],
    [11.989,-67.742],[9.068,-65.682],[7.734,-61.01]]
  m.plan(0xd8d9d6,cinema,22.617,30.84,0xabaeaf)
  chain(m,cinema,(w,j)=>{
    m.box(0xc6c8c7,w*.5,30.81,.031,w+.039,.202,.193,'blr')
    if(!m.near||j>9)return
    for(let i=0;i<14;i++)m.wall(0xb5b7b3,w*.5,23.677+i*.495,.047,w,.102)
  },true)
  m.box(0x929695,27.332,23.171,-94.681,12.591,.824,47.612,'d')
  const n=m.near?8:4
  for(let j=0;j<n;j++){
    const pt=(i,z)=>[27.332-6.328*cos(pi*i/n),23.51+2.295*sin(pi*i/n),z]
    m.reflect(()=>m.face(0x526873,pt(j,-70.81),pt(j+1,-70.81),pt(j+1,-118.55),pt(j,-118.55)))
    if(m.near)for(let k=0;k<=7;k++){
      const z=-70.801-6.818*k
      m.rod(white,pt(j,z),pt(j+1,z),.079,4)
    }
  }
  m.box(0xc1bfb5,41.191,23.832,-101.543,6.953,2.151,22.17,'d')
}

export default function build(m){
  parcel(m,-3284,2545,[-3288.16,2463.36],[-3310.98,2474.16],(map,grade)=>{
    const plan=[...front,...west,...south,...east]
    m.plan(0xc6b594,plan,-1.226,11.444,0xaaa99f)
    streetFront(m)
    chain(m,[...front.slice(-1),...west],(w,i)=>{
      fins(m,w,-.647,11.211,i,i<8)
      band(m,w,11.453,.931)
      band(m,w,5.794,.928,.383)
    })
    chain(m,[...east,front[0]],(w,i,p,q)=>{
      const h=grade((p[0]+q[0])*.5,(p[1]+q[1])*.5)
      if(i===4||i===0)garage(m,w,h,i===0)
      else fins(m,w,i===1||i===3?5.96:Math.max(-1.103,h-2.697),11.353,i+3)
      if(i===6)sideAds(m,w)
      band(m,w,11.442,.904)
      if(i!==4&&i!==0)band(m,w,5.741,.868,.412)
    })
    upper(m)
    // Deck against the uphill street at Visoka. The shallow fourth level
    // wraps the cinema while the exposed car park sits one storey lower.
    const deck=[west.at(-1),...south,east[0],east[1],[34.705,-127.283],[62.413,-119.232]]
    m.plan(0xd7d4cb,deck,11.415,14.157,0x92918e)
    chain(m,[west.at(-1),...south,east[0]],(w,j)=>{
      if(j>=6&&j<=10)return
      band(m,w,14.237,.426,.272)
      m.box(0xe8e5db,w*.5,14.809,.024,w+.089,.96,.218,'blr')
      if(j<4||j>10)fins(m,w,10.473,14.005,j,false)
    })
    // Gate on the customer-only spur from Visoka. It ends at the roof edge
    // in the drive graph, so the arm stays down.
    m.at(75.64,14.157,-159.25,-pi/2-.162,()=>{
      for(const s of [-1,1]){
        const x=s*3.46
        m.box(0xaaa69b,x,.166,0,.819,.347,2.505,'d')
        m.box(iron,x,.862,.18,.456,1.261,.553,'d')
        m.box(0x174281,x,1.957,.059,1.195,1.208,.179,'d')
        m.lit(()=>word(m,white,'P',x,1.559,.172,.766,.193))
        if(m.near)m.lit(()=>m.wall(0xef5022,x,1.075,.466,.254,.077))
      }
      m.box(white,0,1.052,.368,6.736,.182,.172)
      for(let i=-4;i<=4;i++)m.wall(0xc1232a,i*.748,1.052,.481,.318,.177)
      if(m.near)m.box(slate,-5.528,1.289,-.264,2.082,2.641,1.806,'d')
    })
    if(m.near){
      for(let j=0;j<16;j++)m.box(0xd9d7d1,9.584+j*2.642,14.189,-151.612,.111,.034,4.659,'d')
      for(let j=0;j<7;j++){
        const x=15.019+j*7.119,z=-163.833+.479*j
        m.rod(iron,[x,14.15,z],[x,18.959,z],.067,5)
        m.lit(()=>m.drum(0xeddab5,x,18.986,z,.369,.145,7))
      }
    }
    footbridge(m,map,grade)
  })
}
