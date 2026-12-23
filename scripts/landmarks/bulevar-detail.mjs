// Common Bulevar fittings, modelled in metres on the local +Z street plane.
import {cos, sin, pi, range, tint} from './kit.mjs'
import {sign} from './lettering.mjs'

export const directions=[-1,1]
export const glass=0x394754,frame=0xe3e3d8
export function pane(m, x, y, z, w, h, div=2, mullion=frame, col=glass, lintel=0, slat=false){
  const c=m.shade(col,.13)
  m.reflect(()=>m.wall(c,x,y,z+.02,w,h))
  if(!m.near)return
  m.wall(0x252628,x,y,z+.008,w+.126,h+.154)
  for(const d of directions){
    m.box(mullion,x+d*(w*.5+.005),y,z+.058,.081,h+.059,.096,'btd')
    m.box(mullion,x,y+d*(h*.5-.016),z+.058,w+.115,.084,.096,'b')
  }
  for(let i=1;i<div;i++)m.box(mullion,x+w*(i/div-.5),y,z+.057,.068,h,.082,'btd')
  if(lintel>0)m.box(mullion,x,y+h*(.5-lintel),z+.078,w,.082,.071,'btdlr')
  if(slat){
    const drop=.14+m.random()*(h-.23)
    m.wall(tint(frame,.82),x,y+h*.5-drop*.5,z+.037,w-.053,drop)
    m.wall(tint(frame,.54),x,y+h*.5-drop,z+.048,w-.057,.043)
    for(let i=.13;i<drop-.05;i+=.145)m.wall(tint(frame,.72),x,y+h*.5-i,z+.045,w-.065,.021)
  }
  m.box(tint(mullion,.73),x,y-h*.5-.077,z+.054,w+.184,.081,.209,'bd')
}
export function unit(m,x,y,z){
  if(!m.near)return
  const col=m.shade(0xd9d5cc,.06)
  m.box(0x7f807a,x,y-.335,z+.223,.935,.052,.447,'b')
  m.box(col,x,y,z+.214,.882,.603,.414,'b')
  m.rod(0x56595a,[x-.12,y,z+.42],[x-.12,y,z+.451],.245,12,.232,true)
  for(let k=-3;k<=3;k++)m.wall(0x9e9e96,x-.12,y+k*.065,z+.461,.456-k*k*.02,.022)
  m.rod(0xc1b8a8,[x+.419,y,z+.285],[x+.617,y+.232,z+.012],.029,5)
  m.wall(0x943d29,x+.289,y+.143,z+.434,.135,.06)
}
export function rail(m,x,y,z,w,h,paint=0x393935,spread=.16){
  for(const a of [0,h])m.box(paint,x,y+a,z,w,.049,.071,'d')
  if(!m.near)return
  range(Math.ceil(w/spread),x-w*.5+.017,x+w*.5-.017,p=>m.box(paint,p,y+h*.5,z,.027,h,.03,'dt'))
}
export function glazingBar(m,x,y,z,w,h,paint=0x3b3e42){
  m.reflect(()=>m.wall(0x303e45,x,y,z,w,h))
  if(!m.near)return
  for(const s of directions){
    m.box(paint,x+s*w*.48,y,z+.026,.059,h,.135,'b')
    m.box(paint,x,y+s*h*.483,z+.032,w,.081,.125,'b')
  }
  m.box(paint,x,y+h*.25,z+.06,w,.05,.074,'b')
  m.box(0xb19765,x+w*.389,y-h*.076,z+.142,.032,.725,.062,'b')
  m.box(0x595955,x,y-h*.496,z+.031,w+.151,.09,.28,'b')
}
export function plate(m,x,y,z,n){
  if(!m.near)return
  m.box(0x214d6a,x,y,z,.357,.276,.047,'b')
  for(const d of directions){
    m.wall(0xe9e9df,x+d*.164,y,z+.035,.008,.23)
    m.wall(0xe9e9df,x,y+.115*d,z+.035,.331,.008)
  }
  label(m,0xf9f9ed,n,x,y-.065,z+.04,.134,.107,0,.99)
}
export function valance(m,x,y,z,w,depth,col,fall=.53){
  const l=x-w/2,r=x+w/2
  const a=[l,y,z],b=[l,y-fall,z+depth],c=[r,y-fall,z+depth],d=[r,y,z]
  m.face(col,a,b,c,d)
  m.face(tint(col,.75),d,c,b,a)
  m.box(tint(col,.93),x,y-fall-.088,z+depth,w,.181,.049)
  if(!m.near)return
  for(const s of directions){
    const u=x+s*(w*.5-.109)
    m.rod(0x827f73,[u,y-.313,z],[u,y-fall-.067,z+depth],.027,5)
    m.rod(0xd4cfbf,[u,y-.029,z],[u,y-fall-.026,z+depth],.035,6)
  }
  m.box(0x989586,x,y+.024,z+.044,w+.04,.126,.181,'b')
}
export function terrace(m,x,y,z,w,n,paint=0x423831,cream=0xb2aca0){
  if(!m.near)return
  range(n,x-w*.5+w*.5/n,x+w*.5-w*.5/n,(u,i)=>{
    m.at(u,y,z,(m.random()-.5)*.48,()=>{
      m.drum(0x3a3431,0,.029,0,.212,.05,8)
      m.drum(0x302d2a,0,.36,0,.033,.714,6)
      m.drum(paint,0,.704,0,.32,.053,12)
      if(i%2===0){
        m.drum(0xf9f8e8,.032,.801,-.061,.045,.131,7,.056)
        m.drum(0xbebdb1,.032,.874,-.061,.061,.014,7)
      }
      for(const s of directions)m.at(s*.539,.003,.074,-s*1.26,()=>{
        m.box(cream,0,.481,0,.42,.067,.436)
        m.box(cream,0,.744,-.18,.427,.381,.058)
        for(const k of directions){
          for(const r of directions)m.rod(paint,[k*.196,0,.22*r],[k*.181,.46,.17*r],.018,4)
          m.rod(paint,[k*.198,.446,-.146],[k*.198,.928,-.214],.02,4)
        }
      })
    })
  })
}
export function rear(m,outline,edges,rows,base,step,col,frames=frame){
  if(!m.near)return
  for(const i of edges){
    const a=outline[i],b=outline[(i+1)%outline.length]
    const len=Math.hypot(a[0]-b[0],a[1]-b[1])
    const n=Math.floor(len/3.1)
    if(!n)continue
    m.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
      for(let j=0;j<rows;j++){
        const y=base+j*step
        range(n,-len/2+len/(2*n),len/2-len/(2*n),x=>{
          m.wall(frames,x,y,.038,1.53,1.75)
          m.reflect(()=>m.wall(m.shade(col,.11),x,y,.059,1.38,1.64))
          m.wall(frames,x,y,.069,.065,1.67)
          m.box(0x8b8a80,x,y-.9,.052,1.68,.072,.22,'b')
        })
      }
    })
  }
}
export function roofBox(m,x,y,z,w,d,h,skin){
  m.box(skin,x,y+h/2,z,w,h,d,'d')
  m.box(0x595855,x,y+h+.115,z,w+.342,.223,d+.317,'d')
  if(!m.near)return
  const count=Math.ceil(w/2)
  range(count,x-w*.5+w/(2*count),x+w*.5-w/(2*count),u=>{
    for(const s of directions)m.at(u,y+h/2,z+d/2*s,s>0?0:pi,()=>{
      m.wall(0x43484a,0,0,.029,w/count*.68,h*.61)
      range(7,-h*.26,h*.26,v=>m.wall(0x6b7072,0,v,.063,w/count*.69,.046))
    })
  })
}


// Small architectural lettering with the accented Latin forms used here.
export function label(m,col,word,x,y,z,scale,weight=.14,slant=0,pitch=1.135){
  const ext={'Ć':'C','Č':'C','Š':'S','Ž':'Z','Á':'A','5':' ','.':' ',"'":' '}
  sign(m,col,[...word].map(c=>ext[c]??c).join(''),x,y,z,scale,weight,slant,pitch)
  for(let i=0;i<word.length;i++){
    const c=word[i]
    if(!ext[c])continue
    const u=x+(i-(word.length-1)/2)*pitch*scale
    function path(points){
      for(let k=1;k<points.length;k++){
        const pt=([a,b])=>[u+scale*(a+b*slant),y+scale*b,z]
        m.rod(col,pt(points[k-1]),pt(points[k]),scale*weight*.43,4)
      }
    }
    if(c==='5')path([[.329,.97],[-.28,.97],[-.3,.47],[.063,.542],[.291,.452],[.361,.238],[.184,.031],[-.068,.031],[-.342,.143]])
    else if(c==='.')m.wall(col,u,y+.067*scale,z,.119*scale,.119*scale)
    else if(c==="'")path([[0,.747],[.069,1.035]])
    else if(c==='Ć'||c==='Á')path([[-.061,1.157],[.191,1.349]])
    else path([[-.229,1.332],[0,1.142],[.23,1.332]])
  }
}

export function planter(m,x,y,z,color=0x32584a,h=.851,r=.197){
  if(!m.near)return
  m.drum(color,x,y+h/2,z,r*.79,h,7,r)
  m.drum(tint(color,1.17),x,y+h-.053,z,r+.011,.069,7)
  m.drum(0x432f23,x,y+h,z,r*.915,.02,7)
  for(let i=0;i<5;i++){
    const a=i*pi*.4
    const c=m.shade(0x648344,.22)
    m.ball(c,x+.58*r*cos(a),y+h+.137,z+.65*r*sin(a),r*.786,r*1.08,r*.852,5,3)
  }
}

export function jewelry(m,w,totalH=3.117,showcase=0){
  const black=0x282832,gold=0xe3ba6e
  m.box(black,0,1.457,-.893,w,3.267,.183,'b')
  m.lit(()=>m.wall(0x80634d,0,totalH/2,-.774,w,totalH))
  if(!m.near)return
  const n=Math.max(3,Math.round(w/.644))
  for(let i=0;i<n;i++)m.wall(0xceb597,(i-(n-1)*.5)*w/n,totalH*.5,-.734,.051,totalH-.15)
  for(const s of directions){
    m.box(black,s*w*.49,totalH/2,-.032,.067,totalH,.109,'b')
    m.box(0xd7c6ac,s*w*.475,totalH/2,-.449,.068,totalH,.638,'b')
    m.lit(()=>m.wall(0xffead1,s*w*.44,totalH/2,-.631,.035,totalH*.894))
  }
  for(let i=0;i<2;i++){
    const y=.424+i*.791
    m.box(black,0,y,-.315,w-.04,.068,.638,'b')
    m.lit(()=>m.wall(0xf3ddb0,0,y+.059,-.012,w-.131,.037))
    range(n,-w*.5+w/(n*2),w*.5-w/(2*n),(x,j)=>{
      const c=i===0&&j===showcase?0x4b4858:0xf3e8d5
      const h=i===1?.47:.232
      m.drum(c,x,y+.104+h*.5,-.342,.214,h,7,.111)
      m.drum(tint(c,.897),x,y+.132+h,-.342,.108,.126,7,.101)
      const upper=y+h+.055
      const a=[x-.097,upper,-.276],p=[x,upper-h*.51,-.161],b=[x+.097,upper,-.276]
      m.rod(gold,a,p,.014,4)
      m.rod(gold,p,b,.014,4)
      m.lit(()=>m.ball(gold,x,p[1]-.038,-.147,.041,.063,.027,5,3))
      m.wall(0xf1eee4,x+.079,y+.128,-.058,.099,.06)
    })
  }
  range(n,-w*.5+w/(n*2),w*.5-w/(2*n),x=>{
    m.box(black,x,totalH-.063,-.389,.229,.119,.391,'b')
    m.lit(()=>m.drum(0xffefce,x,totalH-.143,-.301,.097,.031,6))
  })
  m.box(black,0,.119,-.217,w,.222,.455,'b')
  m.box(black,0,.906,-.003,w,.044,.06,'b')
}

