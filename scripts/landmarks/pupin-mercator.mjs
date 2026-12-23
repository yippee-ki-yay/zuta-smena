// Bulevar umetnosti 4. The east wall faces the Novi Merkator taxi stand.
import {pi} from './kit.mjs'
import {sign} from './lettering.mjs'
import {ink} from './inscriptions.mjs'
import {atSite,record,heightAt,edges,wall,roof,glass,doors,plant,label,diner,display,interior,white,red,grey,slate,frame,sides} from './pupin-kit.mjs'

const pearl=0xc9cdd0,charcoal=0x444957,chrome=0xa3a7ae,crimson=0xc52946
function mark(m,x,y,z,size){
  m.box(crimson,x,y,z,size,size,.156)
  m.at(x,y,z+.116,0,()=>{
    m.lit(()=>{
      for(let i=-1;i<2;i++){
        const u=i*.257
        const p=(a,b)=>[size*(a+u),size*(b+u),0]
        m.face(white,p(-.208,-.044),p(.026,-.267),p(.151,-.109),p(-.071,.115))
        m.tri(white,p(-.208,-.044),p(-.071,.115),p(-.209,.084))
      }
    })
  })
}
function title(m,x,y,z,width){
  const h=width*.069
  for(let i=-5;i<=5;i++){
    const t=x+i*width*.095
    m.box(frame,t,y-h*.383,z-.244,.096,h*1.41,.111)
    if(m.near)m.rod(grey,[t,y+.081,z-.253],[t,y-h*1.082,z-1.319],.047,4)
  }
  m.box(slate,x,y-h*.568,z-.086,width,.094,.267)
  mark(m,x-width*.447,y,z,h*1.18)
  ink(m,'Mercator Centar',x+width*.058,y,z+.132,width*.864,h,0xded9c7,{space:.025,depth:.212,far:true})
}
function bay(m,x,h,rise=1){
  m.at(x,0,0,0,()=>{
    const n=m.near?14:6
    const p=(u,y,d=0)=>[u*10.83,y,.462+rise*(1-u*u)*2.612+d]
    const c=0x356483
    for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1
      m.reflect(()=>m.face(m.shade(c,.079),p(a,4.083),p(b,4.083),p(b,h+.388),p(a,h+.388)))
      m.face(chrome,p(a,h+.388),p(b,h+.388),[b*10.83,h+.388,-.81],[a*10.83,h+.388,-.81])
      m.face(charcoal,p(a,3.705,.098),p(b,3.705,.098),p(b,4.801,.098),p(a,4.801,.098))
      m.face(frame,[a*10.83,3.705,-.133],[b*10.83,3.705,-.133],p(b,3.705,.098),p(a,3.705,.098))
      if(!m.near)continue
      for(let k=1;k<=5;k++){
        const y=4.692+(h-4.439)*k/5
        m.face(slate,p(a,y,.025),p(b,y,.025),p(b,y+.068,.025),p(a,y+.068,.025))
      }
      m.wall(slate,a*10.83,(4.84+h+.379)*.5,p(a,0,.041)[2],.046,h-4.461)
      m.lit(()=>m.face(0xebd1a8,p(a,3.83,.113),p(b,3.83,.113),p(b,3.9,.113),p(a,3.9,.113)))
    }
  })
}

function curtain(m,w,h,main=false){
  const n=Math.floor(w/2.42)
  m.box(charcoal,0,4.265,.23,w,1.677,.692,'b')
  if(!m.near)return
  for(let i=0;i<=n;i++){
    const u=(i/n-.5)*(w-.066)
    m.wall(chrome,u,(h+5.138)*.5,.019,.037,h-5.138)
    if(i<n){
      const x=u+w/(2*n)
      // Narrow air slots in the silver sheets above the retail gallery.
      m.wall(0x444950,x,h-4.71,.028,w/n-.227,.481)
      m.wall(pearl,x,h-4.71,.051,w/n-.193,.078)
      if(main)for(let s=-1;s<=1;s++)m.wall(pearl,x+s*.59,h-4.71,.054,.104,.499)
    }
  }
  for(let y=5.19;y<h;y+=1.496)m.wall(0x969ca7,0,y,.021,w,.031)
  m.box(0x9eabb5,0,h,.019,w+.114,.144,.192,'b')
}
function entrance(m,x,w,parking){
  m.at(x,0,0,0,()=>{
    const floor=heightAt(m)
    const h=3.525-floor
    m.wall(0x192125,0,floor+h*.5,.108,w,h)
    if(parking){
      m.wall(0x11181c,0,floor+h*.5,.168,w-.788,h*.849)
      m.box(grey,0,floor+h*.869,.317,w-.546,.211,.314,'b')
      if(m.near)for(const s of sides){
        const u=s*w*.411
        m.box(chrome,u,floor+h*.408,.319,.236,h*.885,.354,'b')
        // Lowered barriers match the existing solid wall collider.
        for(let j=0;j<8;j++)m.wall(j%2?red:white,(j+.5-4)*w*.1,floor+.851,.531,w*.101,.145)
        m.lit(()=>m.wall(0xecdaa2,s*w*.251,floor+h*.708,.272,w*.218,.106))
      }
      label(m,'P',0,4.323,.779,1.12,1.103,0x284989,white)
    }else{
      m.at(0,floor,0,0,()=>doors(m,0,.07,.268,w-.245,h-.155))
      label(m,'ULAZ',0,4.257,.742,3.808,.676,slate,white)
    }
  })
}
function corner(m,x,h,w){
  // The sculptural cobalt corner has a broken grid of silver highlights,
  // visible from the traffic lights on Bulevar Zorana Đinđića.
  m.wall(0x293970,x,h*.5,.663,w,h)
  if(!m.near)return
  const n=Math.round(w/2.255)
  for(let i=0;i<n;i++){
    const u=x+(i+.5-n/2)*w/n
    m.wall(0x354a84,u,h*.5,.692,w/n-.094,h-.124)
    for(let j=1;j<11;j++){
      if((i*11+j*7+j*i)%13<6)m.wall(j%3?0xa9b2bd:0x909aab,u,(j+.37)*h/11,.711,w/n-.144,h/25)
    }
  }
}
function directory(m,x,y){
  const listings=[
    [-11.76,1.23,'INTERSPORT',7.78,0xd7d5cb,0x243c69],
    [-1.84,1.23,'MOVEM',8.26,0x242329,white],
    [9.14,1.23,'HIPERMARKET',10.451,0xbfc1c1,0x834148],
    [-11.52,-1.166,'PEPCO',6.27,0x263758,white],
    [-2.873,-1.166,'LINDEX',7.562,0xb6b6b2,0x333538],
    [7.217,-1.166,'LILLY',6.43,0x284d7d,white],
    [-12.125,-3.927,'Samsonite',7.112,0x354966,white],
    [-4.522,-3.927,'dm',4.782,0xd6c4a3,0x323e72],
    [6.294,-3.927,'comma',7.514,0x32343b,white],
    [-12.911,-6.118,'JYSK',4.328,0x303e68,white]
  ]
  for(let i=0;i<4;i++)m.box(grey,x,y+1.245-2.391*i,.135,32.36,.122,.229,'b')
  for(const [dx,dy,name,w,c,letter] of listings)label(m,name,x+dx,y+dy,.367,w,1.609,c,letter)
}
function main(m,w,h){
  curtain(m,w,h,true)
  if(m.near){
    for(let i=0;i<37;i++){
      const x=(i-18)*4.306,floor=heightAt(m,x)
      glass(m,x,(3.568+floor)*.5,.081,4.229,3.569-floor,0x334957)
      m.box(frame,x-2.094,(3.619+floor)*.5,.168,.155,3.62-floor,.216,'btd')
      m.wall(slate,x,2.483,.177,4.246,.088)
      // Keep the ramp and both restaurant fronts clear of the retail cases.
      if((x>18.912||x< -56.695)&&Math.abs(x-49.641)>5.473)interior(m,x,floor,.117,3.956,i+3,'retail')
      m.lit(()=>m.wall(0xc4a37c,x,3.061,.18,3.517,.056))
    }
  }else glass(m,0,1.491,.139,w-.191,3.717)
  corner(m,-w*.5+7.641,h,15.269)
  bay(m,-53.15,h,.93)
  bay(m,7.48,h)
  title(m,-22.69,h+2.548,.103,37.528)
  // Road stubs 417009634 and 417009635 meet the glazing at +15.45
  // and +11.75 metres. The opening covers both 4 m lanes.
  entrance(m,13.6,8.941,true)
  entrance(m,-52.69,8.754,false)
  entrance(m,49.641,7.363,false)
  ink(m,'Burrito Madre',-18.796,4.342,.749,14.971,1.004,0xe7613f,{slant:.142,space:.014,far:true})
  label(m,'Pivo i kobaja',-39.96,4.254,.684,9.658,.958,0x672827,0xecd081)
  if(!m.near)return
  // The two restaurant fronts lie at chainage .617 and .749 on edge 4.
  diner(m,-18.92,17.311,2.819,9)
  diner(m,-39.56,12.709,2.819,5)
  for(const x of [-29.153,-6.64]){
    const floor=heightAt(m,x)
    m.at(x,floor,.19,0,()=>doors(m,0,.023,.109,3.939,2.911))
  }
  for(const n of [-13,-8,-1,5,10,14,16,17])display(m,4.306*n,3.956,.324,n+17)
  // The matte aluminium return, slatted gate and posts sit to the left
  // of the vehicle entrance below the glass cylinder.
  m.wall(0x31383c,4.313,1.443,.347,8.313,2.818)
  for(let j=0;j<=31;j++)m.wall(chrome,.213+.261*j,1.389,.385,j%8?.054:.121,2.663)
  for(const x of [.119,4.222,8.413])m.box(chrome,x,1.423,.443,.127,2.878,.149,'btd')
  for(const y of [.129,2.699])m.box(chrome,4.26,y,.418,8.518,.123,.147,'b')
  label(m,'ПОШТА',-8.728,4.287,.731,4.331,.855,0xefd468,0x244174)
  directory(m,37.6,h-2.697)
  // Red standards over the approach, mounted above the pedestrian space.
  for(let i=0;i<6;i++){
    const x=48.9+i*5.185
    m.rod(chrome,[x,4.736,.683],[x,14.81,.876],.071,5)
    m.box(crimson,x+.77,10.185,.866,1.54,7.084,.066)
    sign(m,white,'MERCATOR',x+1.055,10.197,.956,.639,.132,0,1.144,pi*.5)
  }
}
export default function build(m){
  atSite(m,-3619.7,-1183.3,()=>{
    const b=record(m,203986611),h=b.high+14.544
    roof(m,b,h)
    edges(m,b,(i,w)=>{
      wall(m,w,b.low-1.246,h-.066,pearl,0,0)
      if(i===4)main(m,w,h)
      else{
        curtain(m,w,h)
        if(i===5){
          corner(m,w*.5-7.609,h,15.206)
          title(m,-6.287,h+2.756,.183,45.48)
          m.box(slate,w*.5-29.232,9.526,.608,10.648,6.498,.781,'b')
          m.wall(0x252932,w*.5-29.232,9.526,1.043,10.213,6.045)
          if(m.near){
            for(let j=0;j<7;j++){
              m.wall(j%2?0xd3d3d3:crimson,-w*.37+j*4.478,9.734,.152,4.318,10.492)
            }
            ink(m,'Mercator',-w*.37+13.44,9.734,.184,22.012,2.354,white)
          }
        }
        if(w>26){
          glass(m,0,1.384,.145,w-.18,3.886,0x334952)
          if(m.near)for(let j=-w*.5+1.341;j<w*.5;j+=3.654){
            m.box(frame,j,1.64,.158,.209,4.129,.381,'b')
            if(j+3.651<w*.5&&i===5&&Math.abs(j+1.827)<w*.31)
              interior(m,j+1.827,heightAt(m,j+1.827),.17,3.205,Math.round(j+w),'retail')
          }
        }
        if(m.near&&i===5){
          diner(m,w*.382,9.807,2.936,5)
          label(m,'Brunch',w*.382,4.25,.716,6.357,.911,0x483839,0xffcc97)
          for(let j=-5;j<=5;j++){
            const x=j*10.33
            m.at(x,heightAt(m,x),.392,0,()=>{
              if(j%3===0)doors(m,0,.064,.083,3.287,2.836)
              else display(m,0,3.496,.034,6+j)
            })
          }
        }
        if(i===3){
          mark(m,-w*.5+2.21,h-2.272,.208,3.829)
          ink(m,'Mercator',-w*.5+16.9,h-2.302,.216,23.409,2.987,slate,{lit:false,depth:.151})
        }
      }
    })
    m.at(-3619.7,h,-1183.3,.576,()=>{
      for(const x of [-42,-16,16,42])for(const z of [-37,35])plant(m,x,0,z,0,8.21)
      for(let i=-2;i<=2;i++){
        m.box(grey,i*14,.37,0,8.417,.749,31.381,'d')
        m.reflect(()=>m.box(0x6d8c9a,i*14,.747,0,7.857,.13,30.772,'d'))
        if(m.near)for(let j=-5;j<=5;j++)m.box(chrome,i*14,.83,j*2.652,7.91,.083,.124,'d')
      }
    })
  })
}
