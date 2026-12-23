// The two red-crowned courtyard buildings bookend the shop square.
// Roof trellises, drum columns and paired red bow ribs are separate geometry.
import {pi,sin,cos} from './kit.mjs'
import {atSite,footprint,cap,edges,wall,glass,pane,heightAt,count,canopy,doors,address,ink,shop,diner,label,display,hedge,ac,white,grey,bone,shell,red,slate,frame,sides} from './yubc-kit.mjs'
const paint=0xad2940,trim=0x8f3543,light=0xd4d1c5,eggshell=0xe5e1d9,pink=0xbe7576,smoke=0x35474f
const business={
  'Simple Day Bar':['Simple Day',0x353336,0xefd4ab,'cafe',12.943],
  'TOTO Healthy Food':['TOTO',0x137884,0xffb674,'retail',12.676],
  'Eliscaffe':['Elis caffè',0x704f36,white,'cafe',14.269],
  'Kamino':['KAMINO',0x803a30,white,'retail',9.494],
  'Aroma':['aroma',0x972c32,white,'retail',15.346],
  'Meridianbet':['meridian',0x2f4765,white,'retail',5.024],
  'Poštanska štedionica':['Поштанска штедионица',0x214479,0xf6d578,'bank',5.733],
  'Benu':['BENU',0x29645c,white,'retail',6.137],
  'Maxi Go':['MAXI GO',0xb92f3e,white,'retail',11.683]
}
function arcade(m,b,i,w,x,y){
  count(m,w,y,0x605950,'retail')
  const tenants=b.shops.filter(s=>s[0]===i)
  const occupied=[]
  for(const [,p,,name]of tenants){
    const [text,colour,letter,kind,width]=business[name]
    const size=Math.min(width,w-.204)
    const q=name==='Kamino'?0:Math.min((w-size)*.5,Math.max(-(w-size)*.5,w*(.5-.001*p)))
    // Kamino confirms unit 33 is in the atrium. The street-facing marker
    // indicates its address, with the merchandise on the inner return.
    if(name==='Kamino'){
      m.at(q,heightAt(m,q),.206,0,()=>{
        doors(m,0,.07,.235,5.838,2.836)
        label(m,'KAMINO  ·  ATRIJUM 33',0,3.217,.212,5.657,.748,colour,white)
        canopy(m,0,2.91,.291,7.839,1.446,trim)
      })
    }else m.at(q,0,.186,0,()=>shop(m,0,size,text,colour,letter,kind,i+3))
    occupied.push([q,size])
    if(kind==='cafe'&&m.near)m.at(q-size*.215,0,.199,0,()=>diner(m,0,size*.456,2.715,i+1))
  }
  const open=(x,d)=>occupied.every(([p,s])=>Math.abs(x-p)>(d+s)*.5)
  if(b.doors.some(d=>d[0]===i)&&open(x,3.567)){
    address(m,b,x)
    occupied.push([x,4.124])
  }
  if(w<10)return
  pane(m,0,y+5.122,.122,w-.183,2.681,0x516369,1.472,trim)
  const n=Math.max(1,Math.round((w-8.151)/6.953)),step=(w-8.151)/n
  for(let j=0;j<=n;j++){
    const a=(j-n*.5)*step,g=heightAt(m,a)
    const h=y+6.612-g
    m.drum(light,a,g+h*.5,.326,.544,h,m.near?10:6)
    if(!m.near)continue
    for(const s of [.201,.392,.577,.769,.914])m.wall(0x91887f,a,g+h*s,.879,.891,.053)
    if(j===n)continue
    const u=a+.5*step
    // Pale spandrel, louvered blind and one raised pane per bay.
    m.wall(j%2?0x9c8783:0xbab5aa,u,y+4.007,.171,step-.771,.497)
    const blind=(j+2*i+1)%3
    if(blind){
      const cover=step*(blind===1?.38:.22),x=u+(blind===1?-.192:.274)*step
      m.wall(blind===1?0x9e9e98:0x908b86,x,y+5.641,.192,cover,1.591)
      for(let k=0;k<5;k++)m.wall(grey,x,y+5.017+k*.286,.215,cover,.055)
    }
    if((i+j)%2===0)m.lit(()=>m.wall(0xeec88e,u,y+6.213,.232,step*.449,.049))
    if(open(u,4.717)){
      if((j+i)%2===0)display(m,u,3.466,.265,j+3)
      else hedge(m,u,.479,3.117,.388)
    }
  }
  if(!m.near||i!==3)return
  // Terraced low approach against the podium, short of the sidewalk.
  for(let j=0;j<3;j++)m.box(0x908579,0,y-.141+.048*j,.346,w-.272,.271-.056*j,1.218-.342*j,'bd')
}
function crown(m,x,y){
  for(const [u,z]of [[x,1.05],[x+2.126,-1.076]]){
    m.drum(paint,u,y+1.452,z,.236,4.184,m.near?8:5)
    m.drum(trim,u,y+3.482,z,.371,.341,m.near?8:5,.331)
    m.drum(paint,u,y+3.948,z,.283,.637,m.near?8:5,.022)
  }
  const a=x+1.022
  if(!m.near){
    m.box(trim,a,y+2.342,0,5.933,.137,5.816)
    return
  }
  for(let j=-4;j<=4;j++){
    const r=2.997-.171*Math.abs(j)
    m.box(paint,a+.656*j,y+2.284,0,.079,.128,r*2)
    m.box(paint,a,y+2.259,.656*j,r*2,.111,.081)
  }
  for(const s of sides)m.rod(trim,[a+s*2.711,y+2.249,.052],[a,y+.597,-1.383],.047,4)
}
function cage(m,w,y,h){
  // Tangent quarter-cylinder screen. A radius larger than the diagonal
  // clearance keeps the measured square plan safely behind the corner.
  const offset=w*.5-3.695,z=-3.694,r=5.496,n=m.near?9:4
  const pos=(a,b,d=0)=>[offset+(r+d)*sin(a*pi*.5),b,z+(r+d)*cos(a*pi*.5)]
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    m.reflect(()=>m.face(i%2?0x687681:0x646f79,pos(a,y),pos(b,y),pos(b,h),pos(a,h)))
    m.tri(frame,pos(b,h),pos(a,h),[offset,h,z])
    const u=pos(a,(y+h)*.5,.088)
    m.box(i%2?trim:pink,u[0],u[1],u[2],.106,h-y,.137,'btd')
    for(let k=0;k<=(m.near?24:6);k++){
      const f=(k/(m.near?24:6)),t=y+(h-y)*f
      const thick=k%4===0?.176:.049
      m.face(k%4===0?trim:pink,pos(a,t,.072),pos(b,t,.072),pos(b,t+thick,.072),pos(a,t+thick,.072))
    }
  }
  crown(m,offset+1.966,h)
}
function brace(m,x,y,h){
  const t=(y+h)*.5,ry=(h-y)*.5,n=m.near?13:6
  const pt=(a,b=0)=>[x+b,t+ry*sin(a),.984+3.169*cos(a)]
  for(let j=0;j<n;j++){
    const a=(j/n-.5)*pi,c=((j+1)/n-.5)*pi
    if(!m.near)m.rod(paint,pt(a),pt(c),.191,4)
    else{
      for(const s of sides)m.rod(paint,pt(a,s*.143),pt(c,s*.143),.123,4)
      if(j%2===0)m.rod(trim,pt(a,-.14),pt(c,.14),.059,4)
    }
  }
  if(m.near){
    for(const a of [-.703,.061,.821]){
      const q=pt(a)
      m.rod(trim,[x,q[1],.138],q,.086,4)
    }
    m.box(trim,x,h,.738,.418,.384,1.524)
  }
}
function front(m,b,i,w,x){
  const y=b.level,h=b.h
  wall(m,w,b.low-1,h-.066,eggshell)
  arcade(m,b,i,w,x,y)
  const n=i%2===1?7:6,width=w-8.151,step=width/n,low=y+6.736
  const height=(h-low-1.462)/6
  const bows=i===3
  for(let j=0;j<n;j++){
    const u=(j+.5-n*.5)*step
    const open=bows&&j>=1&&j<=3
    for(let k=0;k<6;k++){
      const a=low+(k+.602)*height
      pane(m,u,a,.083,step-.851,1.731,0x78909c,1.236,light)
      if(!m.near)continue
      m.box(open?trim:paint,u,a+.774,.449,step*.369,.361,.829,'b')
      m.wall(0x862f38,u,a+.563,.868,step*.348,.101)
      if(open&&k>=2&&k<=4){
        m.box(trim,u,a-.958,.954,step-.077,.163,1.977,'b')
        m.wall(pink,u,a-.481,1.943,step-.089,.746)
        m.wall(blackRail,u,a-.174,1.982,step-.089,.051)
        for(let q=-4;q<5;q++)m.wall(0xe7cac2,u+.528*q,a-.506,1.983,.033,.54)
      }
    }
    if(open&&m.near)for(const s of sides)m.box(trim,u+step*.304*s,h-6.187,.152,.144,12.388,.289,'btd')
  }
  m.box(trim,0,low,.332,width+.777,.328,.761,'b')
  for(let j=0;j<=n;j++){
    const u=(j-n*.5)*step
    m.box(paint,u,(low+h)*.5,.165,.212,h-low,.457,'btd')
    if(bows&&j>0&&j<5)brace(m,u,low+4.438,h+.361)
    if(j>0&&j<n){
      m.drum(trim,u,h+.685,.107,.181,2.11,m.near?7:4)
      m.drum(paint,u,h+1.892,.107,.281,.466,6,.036)
    }
  }
  if(m.near){
    m.wall(grey,0,h-.395,.219,width-.09,.079)
    for(const s of sides){
      const u=(w*.5-2.063)*s
      pane(m,u,(low+h)*.5,.281,3.307,h-low-.088,0x5f7283,.798,trim)
      for(let k=0;k<17;k++)m.wall(pink,u,low+k*1.188,.339,3.408,.059)
    }
  }
  cage(m,w,y+3.599,h)
}
const blackRail=0x5d3334
function middle(m,b){
  const y=b.level,h=y+28.768
  cap(m,b,h)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.89,h-.058,light)
    arcade(m,b,i,w,x,y)
    if(w<7){
      if(i===0||i===6)for(let j=0;j<7;j++)glass(m,0,y+5.828+j*3.343,.097,w-.99,1.853)
      else m.wall(0xa97169,0,y+15.837,.043,w-.113,24.57)
      return
    }
    const n=Math.round(w/4.075)
    for(let j=0;j<6;j++){
      const a=y+8.833+j*3.242
      for(let k=0;k<n;k++){
        const u=(k+.5-n*.5)*w/n
        pane(m,u,a,.114,w/n-.822,1.89,0x698390,1.22,shell)
        if(m.near&&m.random()<.106)ac(m,u+.623,a-1.352,.27)
      }
      m.box(j%2?0xad8982:0xc39c92,0,a-1.083,.183,w,.264,.448,'b')
    }
    for(const s of sides)m.box(trim,(w*.5-.387)*s,y+17.833,.157,.227,21.94,.354,'b')
    m.box(shell,0,h-.148,.284,w+.663,.431,.636,'b')
  })
}
export default function build(m){
  atSite(m,-3208.2,-1352.3,()=>{
    for(const id of [-2658664,-446146]){
      const b=footprint(m,id)
      cap(m,b,b.h,0x949795,light,true)
      if(id===-446146)edges(m,{p:b.holes[0],doors:[]},(i,w)=>{
        if(i===0)m.at(-.98,0,.159,0,()=>shop(m,0,10.177,'KAMINO',0x803a30,white,'retail',3))
      })
      edges(m,b,(i,w,x)=>front(m,b,i,w,x))
    }
    middle(m,footprint(m,87359853))
  })
}
