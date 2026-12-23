import {sides,edge,panel,shop,billboard,wallBase} from './slavija-ne-common.mjs'
import {sign} from './lettering.mjs'

const original=[496,688]
const p=[[486.92,685.62],[486.96,687.07],[490.31,693.54],[494.21,701.07],[499.3,697.67],[503.4,693.94],[503.63,688.94],[506.21,686.07],[494.69,675.84],[491.84,679.1],[487.42,684.16]]
const outbuilding=[p[3],[495.08,702.79],[503.4,704],[512.69,695.24],[508.99,691.66],p[5],p[4]]
const ivory=0xdbc8b0,concrete=0xb6afa1,steel=0x55545a,wood=0x6c5040
const height=29.137,first=6.149,pitch=3.234
function windowBay(m,x,y,w,roll,air){
  m.wall(0x51483e,x,y,.071,w+.183,1.85)
  m.reflect(()=>m.wall(m.shade(0x66737b,.17),x,y,.091,w,1.659))
  if(!m.near)return
  for(const i of [-.332,0,.332])m.wall(0xc4b8a5,x+w*i,y,.135,.062,1.734)
  m.box(0xb1a99e,x,y-.887,.164,w+.232,.1,.247,'b')
  if(roll>.57){
    const d=roll>.826?1.391:.538
    m.wall(0xb7b1a7,x,y+.83-d*.5,.179,w,d)
    for(let j=0;j<d/.163;j++)m.wall(0x8f8a7e,x,y+.83-j*.163,.192,w,.022)
  }else if(roll<.175){
    const l=x-w*.5,r=x+w*.5
    m.face(0xb8b7ae,[l,y+.253,.683],[r,y+.253,.683],[r,y+.85,.16],[l,y+.85,.16])
    m.wall(0x7f7b70,x,y+.209,.682,w,.107)
  }
  if(air){
    m.box(0xc4bdb4,x+w*.331,y-1.212,.237,.757,.429,.348,'b')
    m.wall(0x494946,x+w*.331,y-1.212,.423,.415,.312)
    for(let i=-2;i<=2;i++)m.wall(0xa29d8b,x+w*.331+.07*i,y-1.21,.441,.026,.306)
  }
}
function rhythm(m,w,n,balcony=-1,b=first,rows=7){
  const dx=w/n
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const x=(i+.5)*dx-w*.5,y=b+pitch*j+1.617
    if(i===balcony){
      m.wall(0x54463f,x,y,.073,dx*.926,2.849)
      m.reflect(()=>m.wall(0x3f454a,x,y,.127,dx*.793,2.59))
      m.box(0xa79789,x,y-1.494,.391,dx,.142,.86,'b')
      m.box(ivory,x,y-1.214,.779,dx,.429,.127,'b')
      if(m.near){
        m.box(steel,x,y-.654,.804,dx,.059,.069)
        for(let k=-3;k<=3;k++)m.wall(steel,x+k*dx*.14,y-.82,.836,.032,.436)
        if(j%2===1)m.box(m.shade(0x825746),x,y-.917,.625,dx*.55,.226,.222)
      }
    }else windowBay(m,x,y,Math.min(dx*.582,2.159),m.random(),m.random()<.169)
  }
  if(m.near){
    for(let j=0;j<=rows;j++)m.wall(0xb0a291,0,b+pitch*j,.049,w,.046)
    for(let i=0;i<n;i++)m.wall(0xbdac9e,(i-n/2)*dx,b+pitch*rows/2,.042,.042,pitch*rows)
    for(const side of sides)m.rod(0x736959,[side*(w*.5-.096),.029,.117],[side*(w*.5-.096),b+pitch*rows,.117],.049,6)
  }
}
function tower(m) {
  m.dressed(()=>m.plan(ivory,p,-2,height,0x85847f),9)
  m.plan(0x978d83,p,height,height+.382,0x817f77)
  edge(m,p[1],p[3],w=>{
    rhythm(m,w,4,3)
    const y=wallBase(m,original)
    panel(m,w,3.674,first,10,1,{z:.122,col:0x536572,seam:true})
    shop(m,w,y,3.569,'MOZZART BET',{band:0x152a41,font:0xf1bb42,letters:.636,shade:0x243245})
    if(m.near){
      m.lit(()=>sign(m,0xfdd04b,'SLOT',w*.341,1.478,.359,.353,.147))
      m.box(0x272927,0,first-.193,.312,w,.199,.643,'b')
      for(let j=0;j<5;j++)m.box(steel,-w*.5+(j+.5)*w/5,first-.614,.142,.132,.842,.283,'b')
    }
  })
  for(const [a,b] of [[8,9],[9,10],[10,0],[0,1]]){
    edge(m,p[a],p[b],w=>{
      rhythm(m,w,Math.max(1,Math.round(w/3.291)))
      panel(m,w,3.621,first,Math.ceil(w/1.351),1,{seam:true})
      if(w>2)shop(m,w,wallBase(m,original),3.598,a===8?'ALISA':'ŠUMADIJA',{band:a===8?0x702932:0x4b4340,font:0xffe4bd,fold:a===8,letters:.447})
      else panel(m,w,-.512,3.59,1,1,{z:.149})
    })
  }
  edge(m,p[3],p[5],w=>{
    m.wall(0xa8a398,0,16.45,.522,w,23.316)
    if(m.near)for(const side of sides){
      m.box(0x7f7b75,side*w*.458,16.77,.577,.113,22.67,.136)
      for(let i=0;i<2;i++)m.box(0x6d6a6b,side*(2.72+i)*.957,28.315,.819,.251,.16,.782)
    }
    billboard(m,w-.769,22.11,0,16.947,.693)
  })
  // Brown loggias and the full-height glass-block stair overlooking the park.
  for(const [a,b,k] of [[5,6,1],[6,7,0]]){
    edge(m,p[a],p[b],w=>{
      m.wall(0x98624b,0,15.95,.071,w,25.871)
      const gap=w-1.126
      m.at(k?gap*.5:-gap*.5,0,.099,0,()=>panel(m,1.126,3.39,28.722,4,30,{trim:0xa3a39e,col:0x4b5961,bar:.038,sill:.046}))
      for(let i=0;i<8;i++){
        const y=2.919+pitch*i,x=k?-.539:.555
        m.reflect(()=>m.wall(m.shade(0x464951),x,y+1.347,.154,gap-.852,2.233))
        m.box(0xb8afa7,x,y+.332,.527,gap,.846,1.075,'b')
        m.box(steel,x,y+.89,1.027,gap,.081,.068)
        if(m.near){
          m.box(0x82766b,x+gap*.4,y+1.507,.199,.169,2.668,.283,'b')
          if(i%3===1)m.box(0xb3ada2,x,y+1.044,.754,.873,.437,.436)
        }
      }
    })
  }
  edge(m,p[7],p[8],w=>m.wall(0xa09085,0,23.59,.047,w,9.63))
  m.box(0x8c8275,496.282,height+.846,688.653,4.349,1.327,6.855)
  if(m.near)for(let j=0;j<6;j++){
    const x=491.133+j*1.328,z=688.537-j*.731
    m.drum(0x716b63,x,height+.613,z,.236,.71,7)
    m.drum(0x918e89,x,height+.981,z,.321,.082,7)
  }
}
function exchange(m) {
  m.plan(0x8f8175,outbuilding,-2.716,4.04,0x827b70)
  m.plan(0x655d53,outbuilding,4.041,4.27,0x756b64)
  const [a,b,c,d,e]=outbuilding
  edge(m,b,c,w=>shop(m,w,wallBase(m,original)-.146,3.813,'MENJAČNICA',{band:0x2f6362,font:0xf3d78c,letters:.584,fold:true}))
  edge(m,c,d,w=>shop(m,w,wallBase(m,original)-.224,3.857,'EXCHANGE',{band:0x215b57,font:0xe6e6d3,letters:.599,fold:true}))
  edge(m,d,e,w=>panel(m,w,.182,3.411,4,1))
  if(m.near){
    m.at(503.433,0,704.224,-.318,()=>{
      m.box(0x243737,0,1.687,.096,.941,1.662,.231)
      for(let i=0;i<3;i++){
        m.lit(()=>sign(m,0xeac45a,['EUR','USD','CHF'][i],0,1.996-i*.38,.241,.153,.16))
        m.wall(0x819c8c,0,1.928-i*.38,.225,.68,.025)
      }
    })
  }
}
function bakery(m){
  const shape=[p[8],p[7],[516.75,674.29],[505.09,663.92]]
  m.dressed(()=>m.plan(0xc3af90,shape,-1.17,15.56,0x756d66),9)
  m.plan(0x8a6854,shape,15.566,16.171,0x956e57)
  for(const [i,j] of [[1,2],[3,0]]){
    edge(m,shape[i],shape[j],w=>{
      for(let r=0;r<3;r++){
        const y=6.268+r*3.547
        m.box(0xc8bcab,0,y-1.52,.123,w,.161,.325,'b')
        for(let col=0;col<4;col++)windowBay(m,(col-1.5)*w*.246,y,1.629,m.random(),i===1&&col%2)
      }
      m.box(0xbdae98,0,15.584,.213,w+.111,.461,.467,'b')
      if(i===3){
        shop(m,w,wallBase(m,original)-.154,4.149,'LA BOULANGERIE',{band:0x302e2d,font:0xe8d7bc,fold:true,lit:true,letters:.491})
        if(m.near)for(const s of sides){
          m.box(0x333233,s*w*.426,3.51,.813,.111,1.48,1.266)
          for(let k=-1;k<=1;k++){
            const x=s*(3.814+k*.99),y=wallBase(m,original,x,1.076)
            m.drum(0x775643,x,y+.44,1.146,.253,.067,10)
            m.drum(0x33302c,x,y+.181,1.146,.036,.451,6)
          }
        }
      }else panel(m,w,.374,3.935,6,1)
    })
  }
}
export default function corner(m){
  m.at(-original[0],0,-original[1],0,()=>{tower(m);exchange(m);bakery(m)})
}

