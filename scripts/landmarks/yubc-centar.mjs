// Ductal's perforated white UHPC screen wraps the cut corner on Trešnjinog cveta.
// Grouped apertures evoke the ink landscape without storing a photographic map.
import {atSite,footprint,cap,edges,wall,glass,pane,canopy,doors,ink,heightAt,frame,slate} from './yubc-kit.mjs'
const white=0xe6e6e0,blue=0x425c70,edge=0xbfc4c4,steel=0x78808a

function field(m,w,y,h,phase,lower=false){
  const pitch=m.near?.858:2.38
  const n=Math.round(w/pitch),k=Math.round(h/pitch)
  const dx=w/n,dy=h/k
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const x=(i+.5)*dx-w*.5,v=(j+.5)*dy,a=x+phase
    const ridge=Math.abs(8.24+Math.sin(a*.158)*4.865+1.88*Math.cos(.3*a)-v)
    const brush=.44+.19*Math.sin(.277*a+v*.458)+.13*Math.sin(.345*a-v*.625)+.092*Math.sin(.235*a)
    const size=Math.min(.835,Math.max(.043,brush-.431*Math.exp(-ridge*ridge*.247)))
    if(size<.11||lower&&Math.abs(x)<3.7&&phase===0)continue
    const span=size*Math.min(dx,dy)
    const tint=size<.25?0x89959e:size<.47?0x718394:0x506880
    if(m.near&&size>.55&&m.random()>.798){
      m.wall(slate,x,y+v,.156,span,span)
      glass(m,x,y+v-.022,.174,span-.048,span-.065,tint)
    }else m.wall(tint,x,y+v,.154,span,span)
  }
}
// Each of the angular picture windows has its own splayed concrete return.
function cut(m,x,y,points){
  const p=(i,z,k=1)=>[x+k*points[i][0],y+k*points[i][1],z]
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length
    m.reflect(()=>m.tri(blue,[x,y,.231],p(i,.231),p(j,.231)))
    m.face(i<points.length/2?edge:steel,p(i,.231),p(i,.283,1.163),p(j,.283,1.163),p(j,.231))
    m.face(white,p(i,.283,1.163),p(i,.295,1.292),p(j,.295,1.292),p(j,.283,1.163))
  }
}
export default function build(m){
  atSite(m,-3287.1,-1655.5,()=>{
    const b=footprint(m,833523216),h=b.h,y=b.level
    cap(m,b,h,0xbfc2bf)
    edges(m,b,(i,w,x)=>{
      wall(m,w,b.low-.935,h-.058,white,0,2)
      pane(m,0,y+8.378,.084,w-.09,1.452,0x314959,2.331)
      m.box(edge,0,y+7.604,.125,w,.236,.43,'b')
      m.box(white,0,y+9.224,.115,w,.268,.562,'b')
      m.box(edge,0,h-.188,.142,w,.336,.42,'b')
      if(i===4||i===0){
        const n=Math.round(w/9.5)
        for(let j=0;j<n;j++){
          const x=(j+.5-.5*n)*w/n
          pane(m,x,y+18.342,.246,4.523,15.914,0x344960,2.285)
          pane(m,x,y+3.61,.185,2.151,7.118,0x273d49,1.218)
        }
      }
      field(m,w,y+9.42,h-y-9.836,i===2?0:14.384*i)
      if(m.near)field(m,w,y+.333,7.044,i===2?0:7.1*i,true)
      if(i===2){
        cut(m,-20.519,y+18.837,[[-5.83,-.82],[-4.444,-2.823],[-.441,-3.065],[3.761,-2.372],[6.514,.492],[5.716,2.355],[4.134,2.743],[-5.177,2.741],[-5.84,2.025]])
        cut(m,15.115,y+22.525,[[-7.941,2.582],[-7.084,1.428],[1.281,-2.907],[3.851,-2.996],[6.514,.381],[6.848,2.582]])
        cut(m,-13.695,y+14.292,[[-3.205,-.688],[2.098,-.726],[2.837,.67],[2.055,1.335],[-.172,1.208]])
        if(m.near){
          for(const [a,min,max] of [[-24.422,16.028,21.511],[-22.153,15.973,21.523],[-19.884,15.861,21.498],[-17.615,16.413,21.52],[-15.346,18.01,21.015],[10.797,22.685,25.101],[13.095,21.414,25.101],[15.394,20.206,25.101],[17.693,19.646,25.1],[19.99,20.85,25.1]])m.wall(frame,a,y+(min+max)/2,.267,.087,max-min)
          const a=heightAt(m,x)
          m.wall(edge,x,y+3.875,.242,11.714,7.19)
          pane(m,x,y+3.642,.287,9.423,6.816,0x283f52,1.872)
          doors(m,x,a+.085,.343,5.64,3.335)
          canopy(m,x,y+4.142,.245,9.749,1.677,white)
          ink(m,'КИНЕСКИ КУЛТУРНИ ЦЕНТАР',x,y+5.334,.419,8.267,.361,0xf2dcad,{lit:true})
        }
      }
      if(m.near){
        for(let j=0;j<w/3.468-1;j++){
          const x=(j+1)*3.468-w*.5
          m.wall(edge,x,y+18.436,.099,.022,18.15)
          m.wall(edge,x,y+3.935,.099,.022,7.117)
        }
        for(const [side,u,,num]of b.doors)if(side===i&&(i!==2||num!=='1')){
          const x=(.5-.001*u)*w
          doors(m,x,heightAt(m,x),.276,2.245,2.873)
        }
      }
    })
  })
}
