import {sin,cos,range,tint} from './kit.mjs'
import {mast} from './towers.mjs'
import {sign} from './lettering.mjs'
import {shop,display} from './storefront.mjs'

const stone=0xd8d4ca,shadow=0x746e65,sash=0x554f4b,iron=0x363536,black=0x252427
const trim=0xaca599,grey=0x8d8882,roof=0x676561,glazing=0x64737e
const signs=[-1,1]
const base=[[-16.22,-17.39],[.56,11.44],[3.79,16.98],[5.74,17.54],[8.32,17.77],[10.9,17.77],[13.59,17.54],[15.82,16.8],[17.34,15.41],[19.58,7.47],[20.88,2.87],[22.3,-2.14],[12.36,-4.93],[10.61,1.28],[4.4,1.99],[-8.02,-19.38],[-10.37,-18.02],[-11.57,-20.08]]
const facade=[[-15.854,-17.538],[-.938,8.159],[3.932,16.514],[5.245,16.901],[7.533,17.277],[9.867,17.32],[12.236,17.173],[14.504,16.785],[16.837,15.156],[19.325,6.241],[21.824,-2.194],[12.36,-4.93],[10.61,1.28],[4.4,1.99],[-8.02,-19.38],[-10.37,-18.02],[-11.57,-20.08]]
const crown=facade.slice(1,10).concat([[17.321,5.529],[11.042,3.988],[4.487,4.491]])

function segment(m,p,q,fn){
  const w=Math.hypot(q[0]-p[0],q[1]-p[1])
  m.at((p[0]+q[0])/2,0,(p[1]+q[1])/2,Math.atan2(q[1]-p[1],q[0]-p[0]),()=>fn(w))
}
function mechanical(m,x,y,z){
  m.box(0xa69e91,x,y-.361,z+.273,.864,.096,.513,'b')
  m.box(m.shade(0xc6c3ba),x,y,z+.244,.856,.612,.477,'b')
  m.rod(0x4c4848,[x-.121,y,z+.473],[x-.121,y,z+.503],.229,10,.226,true)
  for(const k of [-2,-1,0,1,2])m.wall(grey,x-.121,y+k*.076,z+.528,.439-.017*k*k,.019)
  m.wall(0x784a41,x+.262,y+.128,z+.51,.114,.071)
  m.rod(grey,[x+.427,y+.059,z+.331],[x+.624,y+.116,z],.033,5)
}
function vertical(m,w,columns,stories,broad=false,rear=false,first=0){
  const pitch=w/columns
  const h=3.664, floor=8.763
  const end=floor+h*(first+stories)
  const width=Math.min(pitch*.646,1.688)
  const reveal=broad?.191:.1
  m.dressed(()=>m.box(stone,0,end-h*stories/2,.011,w,h*stories,.078,'b'),9)
  range(columns,-w/2+pitch/2,w/2-pitch/2,(x,k)=>{
    for(let i=first;i<first+stories;i++){
      const y=floor+h*i+1.876
      const shut=m.random()
      const color=m.shade(glazing,.205)
      m.wall(sash,x,y,.071,width+.168,2.137)
      m.reflect(()=>m.wall(color,x,y,.096,width,1.964))
      if(m.near){
        if(shut<.68){
          const ht=shut<.21?1.855:.721
          m.wall(m.shade(0xbbbab5,.161),x,y+.984-ht/2,.119,width,ht)
        }
        m.box(rear?grey:sash,x,y+.296,.129,width+.063,.093,.134,'b')
        m.box(rear?trim:shadow,x,y-1.073,.111,width+.289,.095,.186,'b')
        if(m.random()<(rear?.386:broad?.203:.062)&&i>0)mechanical(m,x+.213,y-1.422,.112)
      }
    }
    if(rear)return
    for(const side of signs){
      const x0=x+pitch/2*side
      if(side>0&&k!==columns-1)continue
      const rib=Math.min(.419,pitch*.182)
      m.dressed(()=>m.box(m.shade(stone,.052),x0,end-.5*h*stories+.217,reveal*.293,rib,h*stories+.467,reveal*2,'b'),9)
      if(!m.near)continue
      m.box(tint(stone,.728),x0-rib*.419,end-.5*h*stories+.222,reveal*1.299,.051,h*stories+.471,.045,'b')
    }
  })
  m.box(shadow,0,end,.016,w,.174,.209,'b')
}
function gallery(m,w,n){
  m.box(black,0,4.707,.079,w,1.278,1.675,'b')
  m.box(iron,0,5.491,.201,w,.463,1.046,'b')
  m.box(black,0,8.589,.198,w,.567,.673,'b')
  const pitch=w/n
  range(n,-w/2+pitch/2,w/2-pitch/2,x=>{
    m.reflect(()=>m.wall(m.shade(0x43555e,.122),x,6.977,.121,pitch-.035,2.773))
    if(!m.near)return
    for(const s of signs){
      m.box(trim,x+s*.461*pitch,6.997,.151,.102,2.788,.154,'b')
      m.wall(tint(trim,.77),x+s*.223*pitch,6.965,.174,.037,2.765)
    }
    m.box(trim,x,7.461,.191,pitch,.091,.163,'b')
    m.box(sash,x,5.622,.18,pitch,.134,.285,'b')
  })
}
function storefront(m,w,j){
  m.at(0,0,-.731,0,()=>display(m,w,j,1.055))
  m.box(black,0,-1.164,-.04,w,2.545,.844,'b')
  m.box(black,0,3.585,.018,w,1.044,.771,'b')
  if(!m.near)return
  if(j%2){
    const h=w*.101
    sign(m,0xf3e9dd,'MaxMara',0,3.599-h/2,.451,h,.098,0,.852)
  }
  m.box(0x464446,0,4.248,.323,w,.042,1.381,'b')
  m.box(0x111215,0,4.382,.419,w,.041,1.457,'b')
  m.box(0x3b3836,0,4.531,.419,w,.074,1.421,'b')
}
function displayArc(m){
  // Physical LED display width is measured along its curve. A separate
  // MeshBook for its flat artwork keeps typography independent of the bend.
  const art=new m.constructor(m.near)
  const blue=0x1289c7,deep=0x18509f,red=0xf36845,white=0xfff9e3
  art.wall(blue,0,1.516,0,18,3.011,54)
  art.wall(deep,0,.332,.019,18,.636,54)
  for(const s of signs)art.archFill(0xffdf6e,4.382,1.54,.034,s*1.283,s*1.283,22)
  if(m.near){
    // Original travel artwork with a river skyline and the Temple of St Sava.
    range(26,.59,8.66,(x,i)=>{
      const h=.318+art.random()*.511
      art.wall(deep,x,.366+h/2,.071,.365,h)
      if(i%3===0)art.wall(blue,x,.477,.091,.066,.282)
    })
    for(const [x,r,y] of [[2.568,.384,1.02],[4.371,.776,1.129],[5.735,.291,1.123]]){
      art.archFill(white,x,y,.102,r,r,13,.612)
      art.wall(white,x,y+r+.177,.121,.044,.381)
      art.wall(white,x,y+r+.213,.122,.261,.05)
      art.archFill(deep,x,y-.029,.14,r*.624,r*.641,11,.55)
    }
    for(const s of signs)art.arch(white,5.641+s*1.471,.342,.183,1.424,.527,.078,0,14)
    art.wall(red,-6.13,.569,.081,4.301,.266,13)
    sign(art,white,'СРБИЈА',-1.604,.361,.097,.374,.128,0,1.21)
    sign(art,white,'БЕОГРАД',-3.996,1.096,.126,1.247,.142,0,1.064)
  }
  const point=([x,y,z])=>[9.846+(14.689+z)*sin(x/14.689),y+8.483,4.277+(14.689+z)*cos(x/14.689)]
  m.lit(()=>{
    for(const [color,a,b,c] of art.buckets[0])m.tri(color,point(a),point(b),point(c))
  })
  for(let i=0;i<36;i++){
    const p=point([-9+i*.5,0,-.279]),q=point([-8.5+i*.5,0,-.279])
    segment(m,[p[0],p[2]],[q[0],q[2]],w=>{
      m.box(black,0,9.988,0,w+.027,3.189,.422)
      if(i%5===2)m.box(sash,0,9.641,-1.126,.139,1.511,2.118)
    })
  }
}
export default function albanija(m){
  m.at(0,-.231,0,0,()=>{
    m.plan(black,base,-3.416,-.229)
    m.plan(black,base.map(([x,z])=>[10+(x-10)*.856,z-1.017]),-.261,4.529)
    m.plan(iron,base,4.565,8.744)
    m.dressed(()=>m.plan(stone,facade,8.739,37.962,roof),9)
    m.dressed(()=>m.plan(stone,crown,37.957,52.806,roof),9)
    for(let j=0;j<facade.length;j++){
      const a=facade[j],b=facade[(j+1)%facade.length]
      segment(m,a,b,w=>{
        const rear=j>9
        const broad=j===0||j===1||j===8||j===9
        const upper=j>=1&&j<=8
        if(j!==2&&j!==7){
          vertical(m,w,Math.max(1,Math.round(w/(rear?3.221:2.689))),upper?12:8,broad,rear)
        }else{
          m.dressed(()=>m.box(stone,0,30.977,.113,w,44.32,.243),9)
        }
      })
    }
    for(let j=8;j<crown.length;j++){
      segment(m,crown[j],crown[(j+1)%crown.length],w=>vertical(m,w,Math.max(1,Math.floor(w/2.516)),4,false,true,8))
    }
    for(let j=0;j<base.length;j++){
      const a=base[j],b=base[(j+1)%base.length]
      segment(m,a,b,w=>{
        if(j>=11){
          m.box(shadow,0,1.834,0,w,5.964,.582,'b')
          return
        }
        gallery(m,w,Math.max(1,Math.round(w/2.315)))
        if(j>=2&&j<=7)storefront(m,w,j)
        else if(j===0){
          for(const s of signs)m.at(s*w*.25,0,-.794,0,()=>shop(m,w/2,s>0?'MaxMara':'',s+2,black,0xf8efe6,1.12))
        }else{
          m.at(0,0,-.752,0,()=>shop(m,w,j===1||j===8?'MaxMara':j===10?'PLANET HAIR':'',j,black,0xf1e8dc,1.061,j===10?'beauty':'fashion'))
        }
      })
    }
    displayArc(m)
    m.box(sash,8.731,53.013,9.953,6.489,.634,6.721)
    mast(m,8.811,53.04,10.634,5.146)
    mast(m,12.474,52.716,9.289,5.968)
    mast(m,-6.129,37.63,-9.785,3.222)
    if(m.near){
      for(const s of signs){
        m.rod(iron,[7.082,52.929,11.559],[7.082+s*1.182,53.192,11.317],.049,5)
        m.ball(0xc5d0cc,7.321+s*3.254,53.298,10.192,.397,.483,.292,9,6,-.813)
      }
    }
  })
}
