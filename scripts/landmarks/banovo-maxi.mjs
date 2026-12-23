import {parcel,ribbon,entrance,word,line,lightbox,edge} from './banovo-kit.mjs'

const outline=[[-3216.97,3087.47],[-3213.12,3095.7],[-3205.31,3112.42],[-3201.66,3120.25],
  [-3181.26,3110.77],[-3184.68,3103.44],[-3163.96,3093.81],[-3175.85,3068.38],[-3203.89,3081.4]]
const jade=0x258262,paint=0xe7e1d4,grey=0x807d79,navy=0x12447a,steel=0x505258

// Footway 39085133 connects the red shopfront to the first-floor gallery.
// The landing and open guard rails are separate from the supermarket wall.
function stairs(m,grade){
  const x1=28.64,x2=49.11,y1=grade(x1,3.37)-.022,y2=4.243
  const z=x=>3.37-.39*(x-x1)/(x2-x1)
  const n=m.near?21:7,step=.427*(21/n),rise=(y2-y1)/n
  const run=x1+n*step
  for(let i=0;i<n;i++){
    const x=x1+step*(i+.5),y=y1+rise*(i+1)
    m.box(0xa3a093,x,y-rise*.5-.089,z(x),step+.004,rise+.178,2.105,'r')
    if(m.near)m.wall(0x717067,x,y-.03,z(x)+1.059,step,.044)
  }
  m.box(0x888784,(run+x2)*.5,y2-.138,2.05,x2-run,.277,4.017)
  m.box(0x807d76,47.228,y2-.157,.428,3.96,.325,1.363)
  for(const x of [32.543,36.836,40.436,44.956,48.662]){
    const h=Math.min(y2,y1+(x-x1)/step*rise)
    m.box(0x6b7368,x,h*.5,z(x),.212,h,1.611,'dt')
  }
  const rail=([x,y,v],[X,Y,V],n)=>{
    for(const r of [.04,.519,1.067]){
      const radius=r>1?.055:.034
      m.rod(jade,[x,y+r,v],[X,Y+r,V],radius,5)
    }
    if(!m.near)return
    for(let i=0;i<=n;i++){
      const t=i/n
      m.box(jade,x+(X-x)*t,y+(Y-y)*t+.459,v+(V-v)*t,.069,1.268,.067,'td')
    }
  }
  for(const side of [-1,1])rail([x1,y1,z(x1)+side*1.041],[run,y2,z(run)+side*1.031],17)
  rail([run,y2,z(run)+1.031],[x2,y2,4.016],21)
  rail([x2,y2,4.016],[x2,y2,-.082],8)
  if(m.near)for(const x of [42.761,48.525]){
    m.box(steel,x,6.026,3.706,.108,3.567,.127,'dt')
    m.rod(steel,[x,6.971,3.731],[x,7.735,2.315],.051,5)
  }
  m.box(0x66413c,45.176,7.829,1.872,8.636,.172,4.636)
  m.box(0x502726,45.198,7.779,4.187,8.682,.281,.131,'b')
  if(m.near)for(const x of [42.28,46.586])m.lit(()=>m.box(0xffe4c3,x,7.691,2.014,2.051,.059,.157,'t'))
}

function leaf(m,x,y,z,s){
  m.tri(0x9abb4e,[x-.11*s,y,z],[x+.494*s,y+.114*s,z],[x+.875*s,y+.56*s,z])
  m.tri(0xc3d573,[x-.11*s,y,z],[x+.875*s,y+.56*s,z],[x+.154*s,y+.478*s,z])
}

function hardware(m,x,y,z,w,h){
  m.box(navy,x,y,z,w,h,.214,'b')
  m.wall(0xec9e37,x,y-h*.443,z+.126,w,.083*h)
  m.lit(()=>{
    const ink=0xf3e8d7,k=w/11.2
    const a=x-.365*w
    line(m,ink,[[-1.41,.34],[0,.84],[1.33,.34],[1.027,.34],[1.17,-.575],[-1.119,-.575]],a,y,z+.144,k,.116)
    word(m,ink,'WH',a,y-k*.304,z+.144,.644*k,.158)
    word(m,ink,'WOBY HAUS',x+.103*w,y-k*.223,z+.144,k*.772,.202,1.041)
    if(m.near)word(m,0xf5af42,'DOBRODOŠLI MAJSTORI',x+.117*w,y-k*.759,z+.155,k*.271,.159,1.085)
  })
}

export default function build(m){
  parcel(m,-3191,3093,outline[7],outline[0],(map,grade)=>{
    const p=outline.map(map)
    m.plan(0x928a7d,p,-1.47,4.175)
    m.plan(0xbbb4a6,p,4.171,8.858,0x756e64)
    m.plan(0x62544a,p,8.844,9.081,0x777671)
    m.box(0x645e54,22.644,8.976,.211,45.716,.37,.842)
    m.box(0x766855,22.686,4.202,.168,45.71,.264,.572,'b')
    // Plinth follows the rise along Požeška. Glazing, shop signs and awnings
    // step up independently at the different leases.
    for(const [x,w] of [[6.119,11.784],[18.623,12.849],[28.628,6.831],[38.707,12.826]]){
      const g=grade(x,.15)
      ribbon(m,0x495252,x,(g+4.061)/2,.069,w,4.061-g,Math.round(w/1.412),0x554944,.76)
      m.box(steel,x,g+.104,.11,w+.054,.288,.241,'bd')
    }
    ribbon(m,0x445360,22.603,6.072,.095,44.821,3.528,29,0x604c45,.751)
    for(let i=0;i<8;i++){
      const x=.148+6.413*i
      m.box(0xc9c6b9,x,4.763,.2,.315,8.069,.413,'bd')
      if(m.near)m.box(0x615a52,x+.03,7.939,.355,.383,.211,.387,'b')
    }
    for(const [x,w] of [[5.099,2.541],[18.785,2.14],[26.802,2.138],[42.63,2.982]]){
      const g=grade(x,.14)
      entrance(m,x,g,.324,w,Math.min(2.627,3.448-g),0xb5b2ae)
    }
    stairs(m,grade)
    entrance(m,42.529,4.257,.331,2.894,2.643)
    m.box(0xb91c2a,37.353,7.542,.396,14.134,2.167,.328,'b')
    m.lit(()=>{
      word(m,0xf9ebdc,'MAXI',36.319,6.913,.629,1.179,.241,1.176)
      leaf(m,38.427,8.127,.666,.878)
    })
    m.box(0xb2202c,42.766,7.915,4.243,3.454,.847,.157,'b')
    if(m.near)m.lit(()=>word(m,paint,'MAXI',42.766,7.693,4.338,.456,.203,1.112))
    hardware(m,26.934,4.698,.554,8.791,1.78)
    lightbox(m,17.21,4.684,.522,9.592,1.579,0x314459,'AUTO ŠKOLA MM JANE',0xf6e5ba,.438)
    if(m.near){
      m.box(0x2f5397,11.384,4.676,.499,1.584,1.624,.178,'b')
      m.lit(()=>word(m,0xece7d6,'L',11.384,4.293,.614,.815,.202))
      m.wall(0x69a26c,40.728,2.081,.271,7.519,1.194)
      for(const x of [38.71,40.137]){
        m.wall(0xdce2bc,x,2.327,.304,.885,.087)
        m.wall(0xf7c98a,x,2.053,.304,.837,.156)
      }
      // Three lit tool display bays with a steel lower rail, aisle labels,
      // staggered orange cartons and pegboards behind the glazing.
      for(let i=0;i<3;i++){
        const x=1.747+i*3.852
        m.box(0x535c66,x,2.172,.223,2.284,2.203,.178,'b')
        m.wall(0x283345,x,2.139,.342,2.187,2.056)
        for(let j=0;j<3;j++){
          const y=1.27+j*.603
          m.wall(0x979891,x,y,.427,2.129,.054)
          for(let k=0;k<5;k++){
            const sku=x-.821+k*.41
            const h=.218+m.random()*.187
            m.box(m.shade((k+i+j)%3?0xb27438:0x556682,.176),sku,y+h*.5+.047,.372,.34,h,.121,'bd')
            m.wall(0xf8dcb1,sku,y+h*.57,.452,.191,.054)
          }
        }
        m.lit(()=>m.wall(0xf5deb9,x,3.176,.423,1.964,.061))
      }
      hardware(m,5.149,4.664,.542,9.492,1.846)
      for(const x of [10.951,17.171,24.162]){
        m.box(0xbfbab2,x,7.803,.419,1.126,.768,.449,'b')
        m.wall(0x494950,x+.136,7.803,.686,.622,.527)
      }
    }
    m.box(0x968f82,13.413,9.746,-18.236,17.951,1.329,9.371,'d')
    m.box(steel,13.413,10.402,-18.236,18.111,.168,9.663)
    for(let i=0;i<3;i++)m.box(0xbcb8b1,29.194+i*3.71,9.913,-20.991,2.275,1.716,4.968,'d')
    // Long ribbed walls and service bays on the Bore Markovića side.
    for(const [i,j] of [[0,3],[3,4],[5,6],[6,7]])edge(m,p[i],p[j],len=>{
      m.box(0x9d978d,len/2,4.315,.133,len,.348,.372,'b')
      ribbon(m,0x4f5754,len*.5,6.579,.113,len-.713,2.623,Math.round(len/2.067),steel,.693)
      if(m.near){
        const n=Math.round(len/.681)
        for(let k=0;k<n;k++)m.wall(0x756f69,(k+.5)*len/n,2.503,.157,.06,3.212)
        if(i===3||i===5){
          m.box(0x706e6a,len/2,2.201,.139,6.357,4.096,.288,'bd')
          for(let k=0;k<12;k++)m.wall(0x504f4e,len/2,.921+k*.285,.321,6.296,.048)
          m.box(0x5d564f,len/2,4.531,.339,7.476,.215,.801,'b')
        }
      }
    })
  })
}
