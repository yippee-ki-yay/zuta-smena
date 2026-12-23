// A lighter blue cantilever above two high lobby levels. The dark piers
// below continue the measured perimeter and stay out of the access drive.
import {atSite,footprint,cap,edges,wall,pane,canopy,curtain,count,doors,ink,heightAt,plant,localBlock,frame,slate,white,red,interior} from './yubc-kit.mjs'
const zinc=0x8a9699,clad=0xb7bcb8,black=0x34414b,glass=0x5d818e

function plaza(m,b){
  const y=b.level,h=b.h,top=h-4.385
  // A taller strip along the road and a smaller plant room above.
  cap(m,b,top,0x748187)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.94,top-.044,black)
    if(i===0)return
    pane(m,0,y+4.322,.091,w-.144,8.478,0x374b59,1.987)
    m.wall(slate,0,y+4.071,.157,w,.386)
    const n=Math.max(1,Math.round(w/7.912))
    if(m.near)for(let j=0;j<n*2;j++){
      const u=(j+.5-n)*w*.5/n
      if(i===4&&Math.abs(x-u)<5.06||i===3&&Math.abs(u+w*.105)<4.3)continue
      interior(m,u,y,.173,w*.5/n-.634,i+j,'lobby')
    }
    for(let j=0;j<=n;j++){
      const x=(j/n-.5)*(w-1.177)
      if(i===4&&Math.abs(x)<3.892)continue
      m.box(black,x,y+4.364,.359,1.134,9.161,.943,'btd')
      m.wall(frame,x,y+4.243,.85,.922,8.406)
      if(m.near)m.wall(0x697479,x-.432,y+4.249,.861,.047,8.431)
    }
    const z=1.037,dy=(top-y-8.758)/9
    m.at(0,0,z,0,()=>{
      curtain(m,w,y+8.621,top-.229,9,glass,1.438,0x42616e)
      for(let j=0;j<9;j++){
        const a=y+8.624+dy*j
        m.wall(0x577883,0,a+.392,.228,w,.841)
        m.wall(0x405c6d,0,a+.061,.271,w,.181)
        if(m.near){
          m.wall(zinc,0,a+.828,.295,w,.095)
          m.wall(0x648996,0,a+.359,.274,w,.094)
        }
      }
    })
    m.box(black,0,y+8.492,.612,w+2.514,.425,1.525,'b')
    m.box(0x687d83,0,top-.206,.579,w+2.437,.454,1.449,'b')
    // Return the offset front around the corners.
    for(const s of [-1,1])m.box(0x446778,s*(w+.986)*.5,y+23.789,.6,1.103,30.212,1.183,'btd')
    if(i===4){
      // Entry between the pilotis, beneath three slim vermilion blades.
      const a=heightAt(m,x)
      m.wall(0x212931,x,y+4.241,.206,6.413,8.434)
      doors(m,x,a+.146,.433,5.351,3.872)
      for(let j=0;j<3;j++){
        canopy(m,x,y+4.239+j*1.664,.219,6.326,1.223,slate)
        m.lit(()=>m.wall(0xfa4931,x,y+4.332+j*1.664,1.519,6.361,.091))
      }
      ink(m,'V.I.G. PLAZA',x,y+3.611,.584,3.335,.367,white,{lit:true})
    }
    if(i===3){
      const x=-w*.105
      doors(m,x,heightAt(m,x),.399,3.637,3.023)
      m.wall(0x174472,x,y+3.832,.429,6.771,.886)
      ink(m,'ERSTE Bank',x,y+3.846,.478,4.514,.462,0xd0e5ed,{lit:true})
    }
  })
  localBlock(m,-58.677,-384.004,.007,()=>{
    m.box(clad,0,top+1.921,0,21.914,4.444,33.466,'d')
    m.wall(zinc,0,top+.616,16.748,21.925,.878)
    m.at(10.984,top,0,-Math.PI*.5,()=>{
      m.wall(slate,0,.641,0,33.321,1.098)
      ink(m,'WIENER STÄDTISCHE',-1.313,2.49,.097,19.542,1.194,0xb84745,{lit:true,far:true})
      m.wall(red,9.346,2.509,.11,1.765,1.715)
      ink(m,'W',9.349,2.513,.156,1.41,.912,white,{lit:true})
      if(m.near)for(let j=-9;j<=9;j++)m.wall(zinc,j*1.7,.664,.086,.089,1.142)
    })
    ink(m,'VIENNA INSURANCE GROUP',0,top+2.553,16.792,16.156,.863,0xa93e3b,{lit:true,far:true})
    if(m.near)plant(m,0,h,0,0,11.934)
  })
}

function wing(m,b){
  const y=b.level,h=b.h
  cap(m,b,h,0x989998)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.875,h-.035,0xc8c6bf)
    if(i===6||w<3.112)return
    const n=Math.max(1,Math.round(w/8.365)),d=w/n
    count(m,w,y)
    for(let j=0;j<n;j++){
      const u=d*(j+.5-.5*n)
      const strip=(j===0||j%4===3)&&w>20
      if(strip)m.wall(black,u,y+19.313,.049,d-.552,30.305)
      for(let floor=0;floor<9;floor++){
        const a=y+4.191+3.364*floor
        pane(m,u,a+1.668,.078,d-(strip?.826:1.212),strip?2.726:1.944,strip?0x475c68:0x556d79,1.523)
        if(strip){
          m.box(0xb4b6b3,u,a+.329,.088,d-.563,.348,1.209,'b')
          if(m.near){
            m.wall(0x555d60,u,a+.881,.692,d-.653,.675)
            m.wall(zinc,u,a+1.232,.714,d-.545,.071)
          }
        }
      }
      m.box(clad,u-d*.5+.186,y+19.968,.045,.373,31.521,.337,'btd')
      if(m.near&&j%3===2)doors(m,u,heightAt(m,u),.286,2.698,2.894)
    }
    m.box(0x655658,0,h-.665,.079,w,1.178,.495,'b')
    m.box(0xebe7d8,0,h-.129,.288,w,.189,.839,'b')
  })
  localBlock(m,-138.613,-390.028,.002,()=>plant(m,0,h,0,0,13.663))
}
export default function build(m){
  atSite(m,-3384.6,-1572.6,()=>{
    wing(m,footprint(m,726863257))
    plaza(m,footprint(m,307104125))
  })
}
