import {ground,sides,edge} from './slavija-nw-common.mjs'
import {pi,lerp,mix,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
export {ground,sides,edge}

export function wallBase(m,origin,x=0,z=0){
  const [X,,Z]=m.here([x,0,z])
  return ground(origin[0]+X,origin[1]+Z)-ground(...origin)
}
export function panel(m,w,b,t,n,rows,{z=.064,col=0x7e939c,trim=0x36414b,bar=.066,blinds=false,sill=.067,seam=false}={}){
  const dx=w/n,h=(t-b)/rows
  m.reflect(()=>{
    for(let j=0;j<rows;j++){
      const y=b+h*(j+.5),shade=mix(0x273646,col,.516+.457*(j+1)/rows)
      if(!m.near){
        m.wall(shade,0,y,z,w,h)
        continue
      }
      for(let k=0;k<n;k++){
        const x=(k-(n-1)*.5)*dx
        const blind=blinds&&m.random()<.147
        m.wall(m.shade(shade,.102),x,y,z,dx,h)
        if(blind){
          const len=h*(.117+m.random()*.807)
          m.wall(m.shade(0xb3aba1,.137),x,y+(h-len)*.5,z+.029,dx-.095,len)
          m.wall(0x79776e,x,y+h*.5-len,z+.053,dx-.087,.053)
        }
      }
    }
  })
  for(let i=0;i<=n;i+=m.near?1:3)m.wall(trim,(i-n*.5)*dx,(b+t)/2,z+.091,bar,t-b)
  for(let i=0;i<=rows;i++){
    const y=b+h*i
    m.wall(trim,0,y,z+.113,w,sill)
    if(m.near&&seam&&i<rows)m.wall(trim,0,y+h*.731,z+.121,w,.055)
  }
}
export function billboard(m,w,h,x,y,z,variant=0){
  const edge=0x292b2e,cream=0xf3f1e9
  m.box(edge,x,y,z,w+.195,h+.179,.235)
  m.at(x,y-h*.5,z+.159,0,()=>{
    if(variant===0){
      // A1's summer campaign. Venice is redrawn as a small skyline of
      // window rows, domes, mooring poles and the silhouette of a gondola.
      m.wall(0x9daaba,0,h*.5,0,w,h)
      m.wall(0xd5d5cf,0,h*.388,.027,w,h*.292)
      m.wall(0x292931,0,h*.122,.033,w,h*.246)
      m.wall(0x984645,-w*.075,h*.708,.061,w*.738,h*.301)
      sign(m,0xbf312e,'A',w*.354,h*.878,.087,w*.143,.192)
      sign(m,0x261c22,'1',w*.442,h*.902,.089,w*.112,.208)
      sign(m,cream,'DUPLO',-w*.079,h*.747,.076,w*.119,.136)
      sign(m,cream,'VISE NETA',-w*.079,h*.679,.077,w*.063,.119)
      sign(m,cream,'U EVROPI',-w*.079,h*.619,.078,w*.069,.123)
      if(m.near){
        const sx=-w*.079-w*.14299
        m.tri(cream,[sx-.197,h*.717,.116],[sx+.219,h*.717,.116],[sx,h*.71,.116])
        for(let i=0;i<8;i++){
          const x=-w*.44+i*w*.124,b=h*.251,k=h*(.104+m.random()*.085)
          m.wall(m.shade(0xb9af9e,.178),x,b+k*.5,.093,w*.128,k)
          m.wall(0x766e6b,x,b+k,.124,w*.135,.116)
          for(let j=0;j<3;j++)for(let u=0;u<3;u++)
            m.wall(0x565761,x+(u-1)*.374,b+k*(.217+j*.261),.141,.164,k*.126)
        }
        m.archFill(0x716f74,w*.326,h*.417,.131,w*.139,w*.137,15)
        m.wall(0x827e7b,w*.326,h*.491,.134,w*.042,h*.073)
        m.wall(0x736c67,-w*.374,h*.383,.158,w*.074,h*.225)
        m.tri(0x694648,[-w*.422,h*.495,.163],[-w*.326,h*.495,.163],[-w*.375,h*.537,.163])
        for(let j=0;j<4;j++)m.wall(0x938c89,0,h*.054+j*.013,.185,w*(.744-.019*j),.082)
        m.wall(0x555661,0,h*.177,.066,w,h*.127)
        for(let i=0;i<29;i++)m.wall(m.shade(0x868083,.2),w*(m.random()*.866-.433),h*(.127+m.random()*.105),.099,.316+m.random()*.706,.047)
        m.arch(0x1e2027,0,h*.191,.166,w*.263,h*.03,.213,0,18,0,pi,2*pi)
        m.face(0x222328,[-w*.233,h*.187,.179],[w*.219,h*.187,.179],[w*.175,h*.153,.179],[-w*.137,h*.14,.179])
        for(let j=-4;j<=4;j++)m.wall(0x707077,j*.843,h*.204,.114,.073,.538)
      }
    }else{
      m.lit(()=>{
        m.wall(0x20345e,0,h*.5,0,w,h)
        m.wall(0x7d335b,-w*.31,h*.5,.021,w*.38,h)
        m.archFill(0xe3aa8d,-w*.31,h*.49,.074,w*.127,h*.254,14)
        m.archFill(0x433465,-w*.295,h*.488,.104,w*.11,h*.169,14)
        m.wall(0x593872,-w*.31,h*.325,.113,w*.249,h*.098)
        sign(m,cream,'JAZZ',w*.18,h*.492,.087,w*.104,.154)
        sign(m,0xe0d4bf,'FESTIVAL',w*.18,h*.343,.086,w*.041,.132,0,1.358)
        sign(m,0xecbd88,'BEOGRAD',w*.18,h*.213,.086,w*.025,.132,0,1.733)
        m.arch(0xe6b384,-w*.318,h*.425,.137,w*.065,h*.07,w*.028,0,11,0,pi,pi*2)
        m.wall(0xe6b384,-w*.239,h*.599,.142,w*.028,h*.369)
        m.wall(0xe6b384,-w*.213,h*.807,.147,w*.077,h*.044)
        m.tri(0xe6b384,[-w*.422,h*.518,.145],[-w*.347,h*.518,.145],[-w*.388,h*.333,.145])
      })
    }
  })
}
function latinSign(m,col,name,x,y,z,h){
  sign(m,col,name.normalize('NFD').replace(/[\u0300-\u036f]/g,''),x,y,z,h,.126)
  for(let j=0;j<name.length;j++){
    if(!'ČĆŠŽ'.includes(name[j]))continue
    const u=x+(j-(name.length-1)*.5)*h*1.135
    for(const s of name[j]==='Ć'?[1]:sides)
      m.rod(col,[u,y+h*1.131,z],[u+s*.239*h,y+h*1.333,z],.048*h,4)
  }
}
// Distinct displays sit just behind the jambs. The glass uses the city's
// reflection shader, while the small signs and fittings retain their color.
function display(m,word,i,w){
  const tag=word.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const width=w*.89
  const frame=0x252629
  if(tag==='MENJACNICA'||tag==='EXCHANGE'){
    m.wall(frame,0,1.554,.013,width,1.277)
    m.wall(0x222f36,0,1.563,.024,w*.791,1.128)
    if(i%2===0){
      for(let j=0;j<3;j++){
        const y=1.877-.344*j
        sign(m,0xf2e6bb,['EUR','USD','CHF'][j],-w*.203,y-.059,.041,w*.087,.144)
        for(const s of [-1,1])m.lit(()=>m.wall(s===-1?0xc25f49:0x82b661,(.147+s*.094)*w,y,.042,.13*w,.09))
      }
    }else{
      m.wall(0x4f695c,0,1.718,.043,width*.73,.469)
      m.wall(0x273634,0,1.167,.043,width*.634,.113)
      m.wall(0xbcaa85,0,1.55,.056,width*.644,.039)
    }
    m.wall(0x29605b,0,.497,.022,width,.896)
    return
  }
  if(tag.startsWith('MOZZART')){
    m.wall(frame,0,1.52,.023,width,2.19)
    if(i%3===0){
      const y=1.403
      m.wall(0x294756,0,y,.036,width*.834,1.454)
      m.rod(0xdaa938,[-width*.332,y+.362,.054],[0,y-.197,.054],.081,5)
      m.rod(0xdaa938,[width*.332,y+.362,.054],[0,y-.197,.054],.081,5)
      m.lit(()=>sign(m,0xe1b35b,'M',0,y-.366,.081,.315,.152))
    }else{
      for(const k of [1.212,1.959]){
        m.wall(0x1f3548,0,k,.036,width*.831,.567)
        for(let j=-2;j<=2;j++){
          const c=j===2?0xe2ad46:j%2?0x7c948d:0x44728b
          m.lit(()=>m.wall(c,-.17*w,k+j*.077,.048,width*.333,.032))
          m.lit(()=>m.wall(c,.24*w,k+j*.077,.048,width*.154,.032))
        }
      }
    }
    m.lit(()=>m.wall(0xdba843,0,.392,.056,width,.048))
    return
  }
  if(tag==='LA BOULANGERIE'||tag==='SAVCIC'||tag==='DVA KRALJA'){
    const bread=tag==='LA BOULANGERIE'
    m.wall(0x372e28,0,.556,.016,width,.847)
    m.wall(0x8c7055,0,.945,.032,width,.063)
    m.wall(0x2e2422,0,2.295,.033,.031,.609)
    m.archFill(0x6a553b,0,2.071,.045,.171,.137,7)
    m.lit(()=>m.wall(0xf5b967,0,2.067,.064,.276,.058))
    if(bread&&i%2===0){
      for(let k=0;k<3;k++){
        const y=1.08+k*.239
        for(let j=-1;j<=1;j++)m.archFill(m.shade(0xdaa155,.178),j*width*.254,y,.064,width*.116,.103,7)
        m.wall(0x9c7957,0,y,.052,width*.837,.043)
      }
    }else{
      m.wall(0x211e1c,0,1.521,.034,width*.562,.803)
      for(let k=-2;k<=2;k++)m.wall(0xcfb69c,0,1.517+k*.096,.047,width*(k===2?.401:.27+.16*m.random()),.029)
    }
    return
  }
  if(tag==='MIKRO PRINC'){
    m.wall(0x1f2836,0,.62,.034,width,.942)
    m.box(0x2d3039,0,1.347,.067,width*.692,.523,.084)
    m.lit(()=>m.wall(i%2?0x4a6fac:0x6494a7,0,1.361,.118,width*.586,.391))
    m.wall(0x94a2c2,0,1.064,.089,width*.806,.079)
    return
  }
  // Stationery and cosmetics shelves.
  for(let row=0;row<3;row++){
    const y=.69+row*.476
    m.wall(0x8c795e,0,y,.024,width,.058)
    for(let j=-2;j<=2;j++){
      const h=.218+m.random()*.178
      const c=m.shade([0xb07c62,0x65839d,0xf6e7be,0x92514a,0xa8a46f][(j+2+row+i)%5],.137)
      m.wall(c,j*.166*w,y+h*.5+.029,.046,w*.129,h)
      m.wall(0xded0b9,j*.166*w,y+.137,.052,w*.094,.046)
    }
  }
}
export function shop(m,w,base,top,word,{band=0x483935,font=0xe7d4ad,tone=0x674a32,depth=.12,shade=0x33434f,fold=false,lit=true,letters=.454,lamp=0xf7c98a}={}){
  const t=top-.926,ht=t-base
  const bays=Math.max(Math.round(w/1.377),2),dx=w/bays
  m.box(tone,0,(base+top)*.5-.336,depth*.5,w,top-base+.672,depth,'btd')
  m.box(band,0,(t+top)*.5,depth+.155,w,.926,.388,'b')
  m.box(tint(band,.71),0,t,depth+.18,w,.074,.437,'b')
  m.wall(0xc8b69d,0,top-.058,depth+.361,w,.031)
  m.reflect(()=>m.wall(shade,0,(t+base)*.5,depth+.081,w-.12,ht))
  if(!m.near){
    m.wall(font,0,t+.421,depth+.433,w*.581,.063)
    return
  }
  const light=fn=>lit?m.lit(fn):fn()
  light(()=>latinSign(m,font,word,0,t+.451-.5*fontSize(),depth+.397,fontSize()))
  function fontSize(){return Math.min(letters,(w-.668)/(word.length*1.134))}
  for(let i=0;i<bays;i++){
    const x=(i-(bays-1)*.5)*dx
    m.box(tint(band,.714),x-dx*.5,(base+t)*.5,depth+.153,.087,ht,.16,'btd')
    m.wall(tone,x,t-.624,depth+.188,dx,.078)
    m.wall(tone,x,base+.148,depth+.187,dx,.178)
    light(()=>m.wall(lamp,x,t-.224,depth+.165,dx*.586,.049))
    if(i===1){
      m.box(tone,x+dx*.274,base+1.077,depth+.239,.061,.586,.092)
      m.wall(0xbda576,x-dx*.171,base+1.582,depth+.173,.375,.143)
    }else{
      m.at(x,base,depth+.095,0,()=>display(m,word,i,dx))
    }
  }
  if(fold){
    const c=tint(band,1.097)
    m.face(c,[-w*.5,t-.281,1.422],[w*.5,t-.281,1.422],[w*.5,t,.31],[-w*.5,t,.31])
    m.wall(band,0,t-.351,1.422,w,.147)
    for(let i=0;i<=bays;i++)m.rod(0x968876,[(i-bays/2)*dx,t,.31],[(i-bays/2)*dx,t-.281,1.422],.03,4)
  }
}
export function bench(m,x,y,z,a,w=1.861){
  m.at(x,y,z,a,()=>{
    if(!m.near){m.box(0x765544,0,.453,0,w,.138,.506);return}
    for(const side of sides){
      m.box(0x313337,side*w*.389,.231,0,.082,.493,.378)
      m.rod(0x323437,[side*w*.389,.364,-.132],[side*w*.389,.914,-.317],.037,5)
    }
    for(let i=0;i<4;i++)m.box(m.shade(0x8b5a37),0,.46,(i-1.5)*.134,w,.061,.121)
    for(let i=0;i<3;i++)m.box(m.shade(0x835338),0,.602+i*.123,-.16-i*.045,w,.104,.055)
  })
}
export function post(m,x,y,z,h=3.6){
  m.rod(0x393d43,[x,y-.173,z],[x,y+h,z],.064,7,.046)
  m.drum(0x454340,x,y+h,z,.184,.117,8,.247)
  m.lit(()=>m.drum(0xe8ded1,x,y+h+.183,z,.179,.25,9,.238))
  m.drum(0x474b4e,x,y+h+.346,z,.282,.102,9,.136)
}

