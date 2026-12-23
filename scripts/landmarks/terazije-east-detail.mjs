import {range,pi,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
export const sides=[-1,1], brown=0x5a4437,glass=0x677d90, rail=0x454445, steel=0x8e9192,black=0x29292a,grey=0xa29485, silver=0xb1b0ab,ivory=0xece8dc,amber=0xffdfaf
export function edge(m,a,b,fn,base=0,off=0){
  const x=b[0]-a[0],z=b[1]-a[1],w=Math.hypot(x,z)
  const angle=Math.atan2(z,x)
  m.at((a[0]+b[0])*.5-off*z/w,base,(a[1]+b[1])*.5+off*x/w,angle,()=>fn(w))
}
export function inset([x,z],w,angle){
  return [x+w*Math.sin(angle),z-w*Math.cos(angle)]
}
export function letters(m,text,x,y,z,h,width,col=ivory,weight=.139,slant=0){
  if(!m.near)return
  const k=Math.min(h,width/Math.max(1,1.045*text.length-.16))
  sign(m,col,text.replaceAll('5',' '),x,y-k/2,z,k,weight,slant,1.045)
  for(let i=0;i<text.length;i++)if(text[i]==='5'){
    const u=x+(i-(text.length-1)*.5)*k*1.045
    for(const dy of [-.5,0,.5])m.wall(col,u,y+dy*k,z,k*.79,k*weight)
    for(const s of sides)m.wall(col,u-s*k*.318,y+s*k*.25,z,k*weight,k*.563)
  }
}
export function plant(m,x,y,z,r=.29){
  if(!m.near)return
  m.drum(m.shade(0x7a5840,.125),x,y+.65*r,z,.69*r,1.3*r,7,.97*r)
  m.drum(0x604339,x,y+1.23*r,z,r,.19*r,7,r)
  for(let j=0;j<5;j++){
    const d=j?.639*r:0
    m.ball(m.shade(0x486b34,.168),x+d*Math.sin(j*1.58),y+(j?2.2:2.76)*r,z+d*Math.cos(j*1.58),.67*r,.92*r,.638*r,6,3)
  }
}
export function doorway(m,x,y,z,w,h=3,trim=rail){
  m.reflect(()=>m.wall(m.shade(0x394753,.11),x,y+h*.5,z,w,h))
  if(m.near){
    for(const a of [-.48,0,.48])m.box(trim,x+a*w,y+h*.5,z+.041,.087,h,.098,'b')
    for(const v of [.082,h*.864,h-.032])m.box(trim,x,y+v,z+.04,w,.093,.109,'b')
    for(const s of sides){
      m.box(silver,x+s*.138,y+1.154,z+.188,.043,.684,.057)
      for(const k of sides)m.box(steel,x+s*.138,y+1.154+k*.261,z+.11,.041,.036,.185)
      m.wall(0xc3beb1,x+s*.25*w,y+.766,z+.026,w*.434,.045)
    }
    m.box(grey,x,y+.061,z+.098,w,.142,.294,'b')
  }
}
export function cooler(m,x,y,z,w=.782){
  if(!m.near)return
  const h=.634*w
  m.box(m.shade(0xd8d4c9,.095),x,y,z+.193,w,h,.369,'b')
  m.wall(0x777871,x+.135*w,y,z+.39,w*.462,h*.748)
  for(let i=-2;i<=2;i++)m.wall(silver,x+.135*w,y+i*h*.14,z+.411,w*(Math.abs(i)===2?.351:.454),.024)
  m.wall(m.random()<.64?0x5e768c:0x963732,x-.305*w,y+h*.244,z+.39,w*.18,h*.102)
  m.wall(0x9a948c,x-.17*w,y,z+.393,.018,h*.834)
  m.box(rail,x,y-h*.54,z+.184,w*.694,.033,.324,'b')
}
export function sash(m,x,y,z,w,h,opts={}){
  const trim=opts.frame??brown,blinds=opts.blinds??.48
  const bg=opts.color??glass
  const c=m.shade(bg,.19)
  if(!m.near){m.reflect(()=>m.wall(c,x,y,z+.093,w,h));return}
  m.wall(trim,x,y,z+.018,w,h)
  m.reflect(()=>m.wall(c,x,y,z+.041,w-.103,h-.113))
  const parts=opts.parts??2
  for(let k=1;k<parts;k++)m.wall(trim,x+w*(k/parts-.5),y,z+.062,.065,h-.055)
  if(opts.cross!==false)m.wall(trim,x,y+.222*h,z+.067,w-.043,.063)
  if(m.random()<blinds){
    const drop=h*(.077+m.random()*.849)
    const blindCol=m.shade(opts.blindCol??0xd4c3a6,.217)
    const half=m.random()<.289&&parts>1
    const center=half?x+w*(m.random()<.5?-.248:.248):x
    const width=half?w*.479:w-.097
    const bottom=y+h*.474-drop
    m.wall(blindCol,center,bottom+drop*.5,z+.075,width,drop)
    m.wall(tint(blindCol,.69),center,bottom+.021,z+.085,width,.055)
    if(drop>h*.567)for(let i=1;i<=3;i++)m.wall(tint(blindCol,.906),center,bottom+.187*i,z+.083,width,.023)
  }
  if(opts.sill!==false)m.box(opts.sill??silver,x,y-h*.5-.055,z+.056,w+.118,.116,.326,'b')
}
export function balcony(m,x,y,z,w,h=.916,trim=rail,depth=.88){
  m.box(0x918d85,x,y,z+depth*.42,w,.182,depth*1.19,'b')
  if(!m.near)return
  for(const k of [.186,h])m.box(trim,x,y+k,z+depth*.97,w,.057,.059)
  range(Math.ceil(w/.187),-w*.477,w*.477,u=>m.box(trim,x+u,y+h*.558,z+depth*.971,.024,h-.097,.031,'btd'))
  for(const s of sides){
    m.box(trim,x+s*w*.475,y+h,z+.509*depth,.052,.051,.923*depth)
    for(const k of [.173,.65])m.box(trim,x+s*w*.475,y+h*.5,z+depth*k,.039,h,.033,'btd')
  }
}
export function billboard(m,w,h,signage){
  const c=0xa6a9af
  m.box(0x858282,0,.171,-.16,w+.16,.231,1.61,'d')
  if(!m.near)return
  for(const y of [.411,h-.031])m.box(c,0,y,-.08,w,.081,.098)
  const count=Math.ceil(w/2.227)
  for(let i=0;i<=count;i++){
    const v=w/count,x=i*v-w/2
    m.box(c,x,h*.5,0,.083,h,.092)
    m.rod(steel,[x,.141,-1.662],[x,h*.879,-.062],.055,5)
    if(i<count){
      const p=i%2?h-.024:.356,q=i%2?.356:h-.024
      m.rod(silver,[x,p,.049],[x+v,q,.045],.036,4)
    }
  }
  signage()
}
export function rear(m,poly,ranges,floors,height,base=5){
  if(!m.near)return
  for(const [a,b] of ranges){
    edge(m,poly[a],poly[b],w=>{
      const n=Math.max(1,Math.floor(w/3.58))
      range(n,-w/2+w/(2*n),w/2-w/(2*n),x=>{
        for(let i=0;i<floors;i++){
          const y=base+i*height
          m.wall(m.shade(0x676763,.131),x,y,.053,1.544,1.612)
          m.reflect(()=>m.wall(m.shade(glass,.174),x,y,.074,1.449,1.509))
          m.wall(0xded9ce,x,y,.092,.058,1.493)
          if(m.random()<.13)cooler(m,x+.33,y-1.12,.094,.667)
        }
      })
    })
  }
}
export function storefrontStrip(m,w,y,height,panes=4){
  const pitch=w/panes
  for(let i=0;i<panes;i++){
    const x=(i+.5)*pitch-w*.5
    m.reflect(()=>m.wall(m.shade(0x445461,.094),x,y,.064,pitch,height))
    if(m.near){
      m.wall(black,x-pitch*.48,y,.083,.079,height)
      m.wall(steel,x,y-.314*height,.087,pitch,.055)
      if(m.random()<.26)m.lit(()=>m.wall(amber,x,y+.34*height,.087,pitch*.663,.039))
    }
  }
}


// Folded canvas, simple cafe tables and timber chairs used by outdoor terraces.
export function terrace(m,x,y,z,r=1.815,canvas=0x8c2927){
  if(!m.near)return
  m.at(x,y,z,0,()=>{
    if(r>0){
      m.drum(rail,0,1.433,0,.047,3.147,7)
      m.drum(canvas,0,2.846,0,r,.533,12,.204)
      m.drum(tint(canvas,.868),0,2.514,0,r,.156,12)
      m.drum(canvas,0,3.159,0,.295,.129,12,.087)
      for(let k=0;k<6;k++){
        const a=k*pi/3
        m.rod(tint(canvas,.722),[0,3.111,0],[Math.cos(a)*r,2.597,Math.sin(a)*r],.021,4)
      }
    }
    m.drum(rail,0,.387,0,.069,.817,7)
    m.drum(black,0,.035,0,.31,.073,7)
    m.drum(0x89603e,0,.79,0,.546,.077,10)
    for(const s of sides){
      m.at(s*.811,0,0,s*1.571,()=>{
        m.box(brown,0,.443,0,.421,.084,.446)
        m.box(0x825539,0,.814,-.206,.423,.271,.045)
        for(const j of sides)for(const k of sides)m.box(rail,j*.168,k>0?.223:.457,k*.192,.034,k>0?.46:.927,.046)
      })
      m.drum(0xece6d9,s*.276,.869,.106,.053,.096,5)
    }
  })
}

// Rounded strokes for the shopfront lettering and freestanding roof signs.
const ellipse=(x,y,rx,ry,n=14,a=0,b=2*pi)=>Array.from({length:n+1},(_,i)=>[x+rx*Math.cos(a+i*(b-a)/n),y+ry*Math.sin(a+i*(b-a)/n)])
const ring=ellipse(.328,.313,.294,.304)
const low={
  a:[ring,[[.622,0],[.622,.63]]],
  b:[ring,[[.026,0],[.026,.988]]],
  c:[ellipse(.335,.313,.294,.304,12,.661,2*pi-.661)],
  d:[ring,[[.619,0],[.619,.974]]],
  e:[ellipse(.329,.304,.294,.317,14,0,2*pi-.69),[[.61,.304],[.046,.304]]],
  g:[ring,[[.62,.634],[.62,-.104],[.537,-.227],[.356,-.301],[.193,-.296],[.04,-.216]]],
  i:[[[.075,0],[.075,.631]],[[.075,.812],[.075,.95]]],
  k:[[[.031,0],[.031,.987]],[[.563,.628],[.044,.205]],[[.264,.381],[.591,0]]],
  l:[[[.055,.989],[.055,.046],[.198,.016]]],
  m:[[[.04,.011],[.04,.621]],[[.042,.416],[.119,.547],[.214,.607],[.336,.615],[.453,.568],[.51,.454],[.51,0]],[[.51,.415],[.584,.553],[.674,.61],[.788,.617],[.909,.565],[.962,.451],[.962,.011]]],
  n:[[[.03,.011],[.03,.622]],[[.031,.421],[.128,.579],[.294,.622],[.44,.597],[.548,.504],[.581,.389],[.581,.011]]],
  o:[ring],p:[ring,[[.032,-.271],[.032,.621]]],
  r:[[[.037,0],[.037,.633]],[[.037,.335],[.134,.533],[.235,.603],[.413,.622]]],
  s:[[[.508,.519],[.381,.609],[.233,.617],[.103,.576],[.043,.484],[.064,.395],[.145,.353],[.403,.271],[.482,.214],[.502,.128],[.44,.045],[.299,.007],[.148,.023],[.034,.101]]],
  t:[[[.183,.835],[.183,.154],[.231,.044],[.318,.011],[.431,.023]],[[.011,.607],[.414,.607]]],
  v:[[[.021,.613],[.284,.01],[.323,.01],[.608,.613]]],
  M:[[[.028,.015],[.028,.931],[.093,.931],[.443,.251],[.794,.931],[.854,.931],[.854,.011]]],
  D:[[[.023,.013],[.023,.937],[.423,.937],[.58,.893],[.704,.772],[.753,.54],[.722,.294],[.638,.125],[.472,.019],[.023,.013]]],
  "'":[[[.05,.936],[.028,.746]]]
}
export function rounded(m,text,x,y,z,h,col=ivory,weight=.115,slant=0,spacing=.136){
  if(!m.near)return
  const glyphs=Array.from(text,c=>low[c])
  const widths=glyphs.map(strokes=>strokes?Math.max(...strokes.flat().map(p=>p[0]))+spacing:.258)
  let cursor=-.5*(widths.reduce((a,b)=>a+b,0)-spacing)
  for(const [i,glyph] of glyphs.entries()){
    for(const stroke of glyph??[])for(let j=1;j<stroke.length;j++){
      const [u,v]=stroke[j-1],[r,s]=stroke[j]
      const dx=r-u+slant*(s-v),dy=s-v,half=weight*h*.5/Math.hypot(dx,dy)
      function p(a,b,d,e){return [x+h*(cursor+a+b*slant)+half*(dx*d+dy*e),y+b*h+half*(dy*d-dx*e),z]}
      m.face(col,p(u,v,-.54,1),p(r,s,.54,1),p(r,s,.54,-1),p(u,v,-.54,-1))
    }
    cursor+=widths[i]
  }
}
