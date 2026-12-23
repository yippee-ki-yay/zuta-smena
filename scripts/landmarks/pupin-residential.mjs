// Blok 30. Repeated precast sections use the floor and opening order of
// their own row. Window, roller shutter and balcony refits vary by flat.
import {pi,tint} from './kit.mjs'
import {glass,doors,heightAt,ac,bone,grey,shell,slate,white,black,sides,frame,label} from './pupin-kit.mjs'

const metalBell=0x484e4d
export const cast=0xd8d5cb,weather=0xb2afa2,brick=0x86594c

export function rib(m,x,y0,y1,w,d,col=cast){
  const h=y1-y0
  if(!m.near){
    m.wall(col,x,(y1+y0)*.5,.303,w,h)
    return
  }
  m.dressed(()=>m.box(col,x,(y1+y0)*.5,d*.5-.023,w,h,d+.046,'b'),9)
  if(w>.96)m.wall(tint(col,.765),x-w*.278,(y1+y0)*.5,d+.039,.031,h-.1)
}
export function eyebrow(m,w,y,h,d,col=weather){
  if(!m.near){m.wall(col,0,y,.361,w,h);return}
  m.dressed(()=>m.box(col,0,y,d*.5-.021,w,h,d+.042,'b'),9)
  m.wall(tint(col,.65),0,y+h*.457,d+.033,w,.056)
  if(h>.67)m.wall(tint(col,.904),0,y-h*.332,d+.038,w,.131)
}

// A stack between structural piers. Align all balcony aprons precisely with
// the corresponding open storey and allow glazed-in loggias on later refits.
export function apartments(m,x,w,y0,step,floors,style='rooms'){
  const loggia=style==='loggia',ribbon=style==='ribbon'
  const seam=style==='service'
  const paneH=step*(seam?.43:loggia?.673:ribbon?.477:.545)
  const span=step*floors
  if(!m.near){
    if(loggia)m.wall(0x93948c,x,y0+span*.5,.032,w,span)
    for(let j=0;j<floors;j++)glass(m,x,y0+(j+.89)*step-paneH*.5,.079,w-.134,paneH)
    return
  }
  const panes=seam?1:Math.max(2,Math.round(w/(ribbon?1.14:1.28)))
  if(loggia)m.wall(0x746f68,x,y0+span*.5,.044,w,span)
  else m.wall(tint(cast,.819),x,y0+span*.5,.037,w-.031,span)
  for(let j=0;j<floors;j++){
    const y=y0+j*step
    const h=y+step*.89
    const shutter=m.random(),hue=m.random()
    const col=hue<.08?0x3f515a:hue<.27?0x536a70:hue<.43?0x7a8888:hue<.63?0x475d65:0x6c787c
    const retro=loggia&&shutter>.431
    const z=retro?.862:.109
    const trim=shutter<.35?0xc5c4b9:hue<.14?0x866451:0xaea99b
    const ledge=loggia?.658:h-y-paneH
    // Vary opening heights on partially enclosed balconies.
    glass(m,x,h-.5*paneH,z,w-.083,paneH,col)
    for(let k=1;k<panes;k++)m.wall(trim,x+w*(k/panes-.5),h-.5*paneH,z+.033,.069,paneH)
    if(seam||hue>.831)m.wall(trim,x,h-.29*paneH,z+.051,w-.082,.063)
    if(shutter>.353||seam){
      const drop=paneH*(shutter>.916?.988:seam?.198:.12+(shutter-.353)*1.132)
      const pattern=hue>.4?0xcac6ba:hue>.2?0xb1b2ac:0x88796b
      const split=Math.floor(hue*panes)
      const half=hue>.38&&!seam&&shutter<.93
      const width=half?(split+1)*w/panes:w
      const l=x+.5*(w-width)*(shutter>.55?1:-1)
      m.wall(pattern,l,h-.5*drop,z+.061,width-.097,drop)
      m.wall(0x857f78,l,h-drop,z+.077,width-.102,.051)
    }
    if(loggia){
      m.box(m.shade(weather),x,y+.071,.47,w+.026,.18,1.051,'blrt')
      m.box(shutter>.83?0xb4aba2:weather,x,y+ledge*.5,.913,w-.031,ledge,.16,'bld')
      m.wall(hue<.3?0x643f35:frame,x,y+.922,1.026,w-.024,.054)
      if(!retro){
        for(const s of sides)m.wall(frame,x+s*w*.306,y+.797,1.01,.047,.285)
        if(hue>.63){
          m.wall(0x91573d,x+.079,y+.782,1.079,w*.568,.173)
          m.wall(0x536047,x+.088,y+.986,1.048,w*.532,.252)
        }
      }
    }else{
      m.wall(m.shade(cast,.095),x,y+ledge*.5,.156,w-.054,ledge-.056)
      m.wall(m.shade(cast,.062),x,h+.055*step,.143,w-.054,.11*step-.043)
      if(shutter<.118&&w>1.413&&ledge>.649)ac(m,x+w*.19,y+ledge*.45,.318)
      else if(!seam)m.wall(tint(trim,.846),x,y+ledge-.025,.175,w-.069,.08)
    }
  }
}

// Concrete arcade. Most of the undercroft is occupied by garages or retail,
// so keep the structure against the mapped wall and avoid phantom driveways.
export function plinth(m,x,w,y0,y1,col=brick){
  const n=Math.max(1,Math.round(w/3.109)),d=w/n
  m.wall(col,x,(y1+y0)*.5,.034,w,y1-y0)
  if(!m.near){glass(m,x,y1-1.611,.064,w-.326,1.815);return}
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*w
    const ground=heightAt(m,u)
    const h=y1-ground-.583
    const door=m.random()<.203
    if(door){
      m.wall(0x4b5250,u,ground+h*.5,.084,d*.785,h)
      for(let k=0;k<5;k++)m.wall(0x7a817d,u,ground+(.25+.17*k)*h,.12,d*.785,.063)
    }else{
      glass(m,u,y1-1.69,.085,d*.847,1.866,0x455a5c)
      m.wall(shell,u,y1-1.69,.125,.075,1.87)
      m.wall(grey,u,y1-1.238,.142,d*.85,.056)
      // Roll-down shades, planters and blinds behind the original transom.
      const t=Math.abs(Math.round(m.pos[0]*2.477+m.pos[2]*5.725+u*4.37))%11
      if(t===2||t===7||t===8){
        const drop=t===8?1.249:t===7?.894:.632
        m.wall(t===2?0x819697:0xaaa89b,u,y1-.765-drop*.5,.111,d*.791,drop)
        for(let j=1;j<drop/.133;j++)m.wall(0x737d7e,u,y1-.774-j*.133,.122,d*.782,.027)
      }else if(t===4||t===6||t===10){
        m.box(t===4?0x714f41:0x60564b,u,y1-2.566,.233,d*.634,.211,.302,'bd')
        for(let k=-3;k<=3;k++){
          const a=u+.081*d*k,h=.396+.056*((k+t)%3)
          m.tri(k%2?0x596843:0x668450,[a-.127,y1-2.506,.276],[a+.13,y1-2.51,.275],[a+.068*k,y1-2.498+h,.199])
        }
      }
      m.box(weather,u,y1-2.651,.14,d*.877,.082,.314,'bd')
    }
    m.box(weather,u-d*.5+.119,(y1+y0)*.5,.092,.263,y1-y0,.297,'btd')
  }
}
export function lobby(m,x,width,address){
  const floor=heightAt(m,x)
  m.at(x,floor,0,0,()=>{
    m.box(slate,0,1.448,.181,width,2.916,.393,'b')
    doors(m,0,.141,.395,width-.496,2.513)
    if(!m.near)return
    m.box(weather,0,.073,.454,width+.224,.181,.837,'bd')
    m.box(shell,0,2.966,.564,width+.291,.289,1.268,'b')
    m.lit(()=>m.wall(0xf3d19b,0,2.703,.471,width*.725,.078))
    const bell=.5*width-.477
    m.box(metalBell,bell,1.494,.559,.208,.512,.112,'b')
    for(let j=0;j<4;j++)m.wall(j===0?grey:bone,bell,1.353+j*.082,.624,.125,.029)
    label(m,String(address),width*.399,2.205,.541,.496,.347,0x214170,white)
    for(const s of sides)m.box(weather,s*(width*.5-.109),1.432,.265,.18,2.788,.501,'btd')
  })
}

export function services(m,x,y,z,w,yaw,seed){
  m.at(x,y,z,yaw,()=>{
    const h=1.317+seed%4*.172
    m.box(shell,0,h*.5,0,w,h,3.8,'d')
    m.box(grey,0,h+.032,0,w+.175,.248,4.022,'d')
    if(!m.near)return
    for(const s of sides){
      m.at(0,h*.532,s*1.937,s===1?0:pi,()=>{
        for(let i=0;i<3;i++)m.wall(frame,w*(i-1)*.265,0,0,w*.143,h*.517)
      })
      m.box(weather,w*.23*s,h+.256,0,.638,.537,.722,'d')
      m.box(slate,w*.23*s,h+.573,0,.721,.105,.815,'d')
    }
    if(seed%2){
      const top=h+2.537
      m.box(frame,0,top-1.12,.52,.064,2.517,.071)
      m.box(black,0,top,.52,1.796,.044,.07)
      for(const i of [-2,-1,0,1,2])m.box(grey,.337*i,top,.52,.046,.045,.624)
    }
  })
}
