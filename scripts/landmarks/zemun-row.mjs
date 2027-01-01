import {setback} from '../../src/landmarks/setbacks.ts'
import {pi,sin,cos,range,tint,mix} from './kit.mjs'
import {clay,sides,edge,site,iron,cream,sign,brass,archWindow} from './zemun-kit.mjs'

const carpentry=[0x573834,0x614a36,0x36564a,0x55362c,0x323e40]
const tiles=[0xc7a699,0xac9181,0xb58965,0x9e8072,0xccac85,0xa4765b]

function shutters(m,x,y,h,w,c,trim,closed){
  const glass=m.shade(0x475057,.16)
  m.wall(0x352f2b,x,y,.032,w+.12,h+.12)
  if(!m.near)return
  m.reflect(()=>m.wall(glass,x,y,.056,w,h))
  for(const s of sides){
    m.box(trim,x+s*(w/2+.095),y,.036,.139,h+.288,.141,'bd')
    m.wall(c,x+s*(w/2-.039),y,.087,.076,h)
    m.wall(c,x,y+s*(h/2-.06),.087,w,.107)
  }
  m.wall(c,x,y,.089,.057,h)
  m.wall(c,x,y+h*.187,.093,w,.074)
  m.box(trim,x,y-h*.5-.098,.085,w+.365,.145,.327,'b')
  m.box(trim,x,y+h*.5+.132,.026,w+.37,.18,.224,'b')
  if(closed)for(const s of sides){
    const a=x+s*w*.247
    m.box(c,a,y,.127,w*.476,h,.113,'b')
    range(10,y-h*.417,y+h*.413,p=>m.wall(tint(c,.689),a,p,.201,w*.412,.044))
    m.wall(iron,a,y,.211,w*.421,.053)
  }
}

function street(m,way,wall,no,brand,width,top,levels,ground,main){
  const low=top-(levels-1)*3.379
  const c=carpentry[way%5],trim=way%4?mix(cream,wall,.273):tint(wall,.76)
  const sx=way%2?1:-1
  m.box(tint(wall,.61),0,low-4.712,.023,width,2.719,.062,'bdlr')
  m.box(trim,0,top-.222,.063,width+.073,.249,.224,'bd')
  if(m.near){
    m.box(tint(trim,.863),0,top-.435,.054,width,.077,.146,'b')
    m.rod(0x554a43,[-width/2,top,.208],[width/2,top,.208],.083,6)
    const q=sx*(width/2-.231)
    m.rod(0x6f6459,[q,ground(q)-.113,.147],[q,top,.199],.068,6)
    if(way%3===0)range(Math.ceil(width/.574),-.46*width,.46*width,x=>m.box(trim,x,top-.52,.044,.218,.18,.147,'bd'))
  }
  const n=Math.max(1,Math.floor(width/2.291)),p=width/n
  if(way===403224775&&m.near){
    m.box(0x456b52,-width*.374,low-1.826,.258,.061,.106,.411,'b')
    m.box(0x456b52,-width*.374,low-1.742,.391,.618,.392,.286,'b')
    m.wall(0x1a3825,-width*.374,low-1.755,.553,.516,.282)
    sign(m,cream,'ART',-width*.374,low-1.828,.576,.142,.197)
  }
  const door=main&&n>1?(brand?Math.floor(n/2):sx>0?0:n-1):-1
  for(let floor=0;floor<levels;floor++)range(n,-width/2+p/2,width/2-p/2,(x,j)=>{
    if(j===door&&!floor){
      const y=ground(x)
      const h=Math.max(2.07,low-y-(brand?1.273:.938)),w=Math.min(1.732,p*.611)
      m.wall(tint(c,.646),x,y+h*.5,.044,w,h+.213)
      if(m.near){
        for(const s of sides){
          for(const t of [.25,.653])m.wall(c,x+s*w*.236,y+h*t,.071,w*.407,h*.302)
          m.wall(trim,x+s*(w*.5+.078),y+h*.5,.082,.153,h+.157)
          m.wall(0x302d2c,x+s*w*.243,y+h*.891,.1,w*.434,h*.163)
        }
        m.box(trim,x,y+h+.102,.057,w+.346,.19,.198,'b')
        m.box(brass,x+.092,y+1.114,.109,.16,.058,.081)
        if(no){
          const a=x+sx*(w/2+.424)
          m.wall(0x173867,a,y+1.972,.084,.404,.259)
          if(!no.includes('5'))sign(m,cream,no,a,y+1.907,.112,.129,.161,0,.985)
        }
      }
    }else{
      const h=brand&&floor===0?1.91:1.44+(way%4)*.094
      const y=low+floor*3.379-1.229-h*.5
      const w=Math.min(p*.566,brand?1.759:1.269)
      if(brand&&way%2)archWindow(m,x,y-h/2,.047,w,h,.275,c,0x474748,3)
      else shutters(m,x,y,h,w,c,trim,(way+j+floor)%4===0)
    }
  })
  if(!m.near)return
  if(brand){
    const a=width>13?(way===403118326?1:sx)*width*.291:0
    const w=Math.min(width*.814,Math.max(2.955,brand.length*.407))
    m.box(way===403224775?0x275149:c,a,low-.831,.121,w,.646,.195,'b')
    for(const s of sides)m.wall(brass,a,low-.831+s*.267,.239,w-.143,.027)
    sign(m,cream,brand,a,low-.986,.252,Math.min(.323,w/(brand.length*1.192)),.135)
    if(width>5){
      const p=t=>[a+t*w/2,low-1.153,.116],q=t=>[a+t*w/2,low-1.456,.888]
      m.face(c,p(-1),q(-1),q(1),p(1))
      m.face(c,p(1),q(1),q(-1),p(-1))
      m.box(c,a,low-1.553,.874,w,.211,.078,'b')
      m.wall(cream,a,low-1.599,.925,w-.069,.039)
      if(way===403118326){
        range(7,a-w*.45,a+w*.45,(x,i)=>{
          if(i%2===0)m.wall(cream,x,low-1.512,.931,w*.116,.134)
        })
        m.box(iron,a,low-1.173,.397,w+.108,.084,.714,'b')
      }
    }
  }else if(width>5&&way%3===1){
    m.box(0xb4afa2,width*.262,top-.978,.219,.747,.472,.396,'b')
    range(5,top-1.145,top-.856,y=>m.wall(0x454a49,width*.263,y,.427,.529,.022))
  }
}

export function row(m,anchor,records,installed=false){
  const place=site(m,anchor)
  for(const [way,col,levels,no,brand,a,index,plan] of records){
    const ring=installed?plan:plan.map(([x,z])=>setback(way,x,z))
    // Retain party walls, gates and setback changes on narrow streets.
    const pts=ring.map(([x,z])=>[x-anchor[0],z-anchor[1]])
    const c=cos(a),s=sin(a),us=[],vs=[]
    for(const [x,z] of pts){us.push(x*c+z*s);vs.push(z*c-x*s)}
    const u=(Math.max(...us)+Math.min(...us))*.5,v=(Math.max(...vs)+Math.min(...vs))*.5
    const w=Math.max(...us)-Math.min(...us),d=Math.max(...vs)-Math.min(...vs)
    const x=u*c-v*s,z=u*s+v*c
    const g=ring.map(p=>place.height(...p))
    const front=way===403186090?[2,3]:way===403186086?[0,1]:index
    const start=front.length?front[0]:0
    const road=(g[start]+g[(start+1)%g.length])/2
    const y=Math.max(road,Math.max(...g)-.57)+4.081+(way%7)*.096+(levels-1)*3.379
    m.plan(col,pts,Math.min(...g)-1.052,y,tint(col,.791))
    const rect=pts.length===4&&Math.abs(w-d)>.8
    const gable=rect&&way%3!==1
    m.at(x,y,z,a,()=>{
      const h=d*(.282+(way%6)*.026),color=tiles[way%tiles.length]
      if(gable)for(const f of sides)m.at(f*w/2,0,0,-f*pi/2,()=>{
        m.tri(col,[-d/2,0,0],[d/2,0,0],[0,h,0])
        if(m.near){
          for(const j of sides){
            m.rod(tint(col,.781),[0,h,.014],[j*d/2,0,.014],.111,4)
            if(h>1.733){
              m.wall(0x472e25,j*.596,.783,.032,.659,.781)
              range(5,.473,1.071,y=>m.wall(0x785443,j*.596,y,.057,.585,.055))
            }
          }
        }
      })
      if(installed)m.box(0x694734,0,-.066,0,w+.26,.138,d+.351)
      clay(m,w+.262,d+.355,h+.039,color,gable?0:1,way%2?.529:.857)
      if(m.near){
        const q=w*.26,t=h*(gable?.93:.598)+.866
        m.dressed(()=>m.box(0xab9678,q,t*.5,0,.588,t,.618,'dt'),6)
        m.box(0x6c6056,q,t,0,.738,.173,.76)
        m.drum(iron,q,t+.218,0,.132,.389,7)
      }
    })
    for(const k of front){
      const j=(k+1)%pts.length
      edge(m,pts[k],pts[j],(w,to)=>{
        const ground=(u=0)=>{const [x,z]=to(u,0);return place.height(x+anchor[0],z+anchor[1])}
        if(w>2.5)street(m,way,col,no,k===start||way===403118326?brand:'',w,y,levels,ground,k===start)
      })
    }
  }
}
