// The three west-side frontage buildings between the big intersection
// and the first side street. Preserve the bank's 45° entrance bevel.
import {ink} from './inscriptions.mjs'
import {atSite,record,edges,wall,roof,glass,pane,doors,shop,interior,canopy,label,flag,heightAt,hedge,plant,frame,grey,white,bone,shell,slate,red,sides} from './blok30-kit.mjs'
const silver=0xb9c3c7,night=0x2e3845,blue=0x486980,bankRed=0x9d2341

function curtain(m,w,y,h,rows,col,pitch){
  const d=(h-y)/rows
  pane(m,0,(y+h)*.5,.086,w-.097,h-y,col,pitch,0x383e44)
  if(!m.near)return
  const n=Math.max(1,Math.round(w/pitch))
  for(let j=0;j<rows;j++){
    const a=y+j*d
    m.wall(slate,0,a+.03,.146,w-.083,.113)
    m.wall(frame,0,a+d*.631,.144,w-.084,.058)
    for(let k=0;k<n;k++){
      const u=(k+.5-.5*n)*w/n
      const r=m.random()
      if(r<.18)m.wall(0x7897a4,u,a+d*.76,.114,w/n-.12,d*.371)
      if(r>.88)glass(m,u,a+d*.432,.162,w/n-.162,d*.267,0x6b94aa)
    }
  }
}

function alta(m,b){
  const h=b.h,y=b.level
  roof(m,b,h)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.858,h-.065,0x536577,0,0)
    curtain(m,w,y-.18,h-.687,5,i===3?0x315567:0x648599,1.63)
    if(m.near&&i!==6){
      const n=Math.max(1,Math.round(w/3.841))
      for(let j=0;j<n;j++){
        const u=w*((j+.5)/n-.5)
        if(i!==3||Math.abs(x-u)>5.537)interior(m,u,heightAt(m,u),.177,w/n-.334,i*5+j,'lobby')
      }
    }
    for(let j=0;j<2;j++)m.box(j?silver:frame,0,h-.403*j,.127,w,.381,.367,'b')
    if(i===3){
      const g=heightAt(m)
      m.at(x,g,0,0,()=>doors(m,0,.082,.311,5.955,3.657))
      canopy(m,0,g+3.855,.197,w,2.244,silver)
      m.box(bone,0,h-.957,.416,w-.063,2.479,.971,'b')
      ink(m,'ALTA',0,h-.66,.955,6.533,1.13,bankRed,{lit:false,space:.116,depth:.076,far:true})
      ink(m,'banka',0,h-1.703,.955,4.731,.53,night,{space:.107,lit:false,far:true})
      if(m.near)for(const s of sides){
        const x=s*w*.412
        m.drum(0xd7dbe0,x,g+1.886,1.514,.167,3.774,8)
      }
    }
    if(i===1&&m.near){
      // Abstract campaign poster. No bitmap or current rates.
      m.box(0x363b43,0,y+9.054,.243,w-.598,6.923,.401,'b')
      m.wall(0x789ab8,0,y+9.054,.478,w-.978,6.52)
      m.wall(0xe3dbd7,-w*.199,y+9.054,.504,w*.423,6.42)
      ink(m,'ALTA',-w*.21,y+9.996,.577,4.783,1.148,bankRed,{lit:false})
      ink(m,'banka',-w*.21,y+8.886,.577,2.637,.586,night,{lit:false})
      for(let j=0;j<5;j++)m.wall(j<2?0xe1c6ad:0x863840,w*.188,y+7.665+.672*j,.514,3.832-.657*j,.629)
    }
    if(i===4){
      m.box(shell,0,y+14.953,.166,w-.257,.355,.387,'b')
      if(m.near)for(let j=0;j<4;j++){
        const a=4.248*j-6.628
        m.wall(0xd8dbe1,a,y+10.077,.172,4.183,7.113)
        m.wall(bankRed,a,y+7.432,.195,4.112,1.362)
        ink(m,'ALTA',a,y+11.388,.216,2.812,.682,bankRed,{lit:false})
        flag(m,a,heightAt(m,a),.47,j%2?0xe4dfdc:0x923448,j%2?bankRed:white)
      }
      hedge(m,-w*.362,.512,5.322)
    }
    if(i===6)shop(m,0,12.818,'ALTA banka',bankRed,white,'bank',2)
    if(i===2||i===5)canopy(m,0,h-.391,.025,w+.486,1.318,0x9ba9b0)
  })
  plant(m,b.p[0][0]+11.522,h,b.p[0][1]-8.181,.589,7.827)
}

function pio(m,b){
  const y=b.level,h=b.h
  roof(m,b,h)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.896,h-.079,night,0,0)
    for(let k=0;k<=4;k++){
      const a=y+3.746*k
      pane(m,0,a+1.982,.081,w-.146,2.314,0x303946,1.635,night)
      const bar=k===4?night:k%2?0x8b8790:0xb0adb4
      m.box(bar,0,a+.078,.275,w+.087,1.568,.612,'b')
      if(!m.near)continue
      m.wall(frame,0,a+.565,.628,w-.065,.057)
      const n=Math.ceil(w/1.856)
      for(let j=1;j<n;j++)m.wall(0x66626a,(j/n-.5)*w,a+.056,.625,.031,1.531)
    }
    m.box(night,0,h-.906,.181,w+.166,1.809,.49,'b')
    if(i===3){
      m.at(x,heightAt(m,x),.565,0,()=>{
        canopy(m,0,3.451,.091,10.787,1.871)
        doors(m,0,.088,.215,5.487,3.26)
        label(m,'ФОНД ПИО',0,3.818,1.893,6.277,.832,0x263a55,white)
        if(m.near)for(const s of sides)m.drum(0x87898b,4.623*s,1.699,1.614,.141,3.429,7)
      })
    }
  })
  const [x,z]=b.p[0],[u,v]=b.p[2]
  plant(m,(x+u)*.5,h,(z+v)*.5,.574,8.122)
}
function eps(m,b){
  const y=b.level,h=b.h
  roof(m,b,h)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.914,h-.062,i===4?night:0x6c7684,0,0)
    if(w<5)return
    curtain(m,w,y-.23,h-.122,5,i===4?0x3b5169:blue,1.658)
    m.box(grey,0,h-.074,.069,w+.128,.213,.211,'b')
    if(i===4){
      const g=heightAt(m,x)
      m.at(x,g,0,0,()=>doors(m,0,.092,.371,4.858,2.813))
      canopy(m,x,g+3.059,0,6.724,1.877,0xc7c8c8)
      label(m,'Електродистрибуција',x,g+3.372,1.812,6.561,.579,0x263e63,white)
      if(m.near)for(const s of sides){
        m.drum(grey,x+3.026*s,g+1.501,1.622,.082,3.069,8)
        m.box(0x748287,x+s*3.363,g+.127,.381,.719,.387,.73,'bd')
      }
    }
  })
}
export default function build(m){
  atSite(m,-3716.9,-958.7,()=>{
    alta(m,record(m,391760203))
    pio(m,record(m,204414071))
    eps(m,record(m,411122134))
  })
}
