// The north end of Blok 31. The curved bank and the faculty are visible
// together where Bulevar umetnosti reaches Mihajla Pupina.
import {pi,tint} from './kit.mjs'
import {ink} from './inscriptions.mjs'
import {atSite,record,heightAt,edges,wall,roof,glass,doors,plant,label,shop,interior,diner,display,white,grey,bone,shell,red,slate,frame,black,cobalt,sides,ac} from './pupin-kit.mjs'

const ivory=0xd8d4c9,steel=0x848c91,blue=0x386185,navy=0x2f3950,stone=0xaaa49d

function officeBand(m,w,y,h,seed,colour=0x597883){
  const n=Math.ceil(w/1.602)
  glass(m,0,y,.121,w-.154,h,colour)
  if(!m.near)return
  for(let i=0;i<=n;i++){
    const x=(w-.208)*(i/n-.5)
    m.wall(slate,x,y,.154,.053,h)
    if((seed+i)%9===2&&i<n){
      const d=(w-.278)/n
      const a=[x+.075,y-.39*h,.276],b=[x+d-.073,y-.39*h,.276]
      m.reflect(()=>m.face(0x45676c,a,b,[x+d-.073,y+.4*h,.155],[x+.075,y+.4*h,.155]))
      m.wall(black,x+d*.5,y-.386*h,.303,d-.093,.084)
    }
  }
  m.wall(steel,0,y-h*.279,.165,w-.145,.055)
  m.box(grey,0,y-h*.5,.115,w,.113,.317,'b')
}

function balcony(m,x,y){
  m.box(steel,x,y,.935,3.986,.193,1.987,'b')
  if(!m.near)return
  m.reflect(()=>m.wall(0x638494,x,y+.458,1.918,3.766,.646))
  for(let k=0;k<5;k++){
    const h=y+.253+k*.186
    m.box(grey,x,h,1.949,3.958,.04,.041)
    for(const s of sides)m.box(steel,x+s*1.968,h,.994,.044,.046,1.881)
  }
  for(const s of [-1,0,1])m.box(frame,x+s*1.951,y+.513,1.937,.053,1.036,.053)
}
function atrium(m,b){
  const h=b.level+23.492
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.81,h-.068,ivory,0,2)
    if(i===2||i===0)return
    for(let j=0;j<5;j++){
      const y=b.level+5.781+j*3.513
      officeBand(m,w-.709,y,2.327,j*7+i)
      if(i===1)balcony(m,w*.312,y-1.125)
    }
    glass(m,0,b.level+1.951,.094,w-.667,3.787)
    if(i===1){
      shop(m,-w*.293,11.51,'AIK Banka',0x426356,white,'bank',1)
      m.at(2.792,heightAt(m,2.792),0,0,()=>doors(m,0,.184,.315,8.813,3.623))
      label(m,'ATRIUM',3.4,b.level+4.302,.418,8.599,.961,frame,white,true)
    }
    for(let j=0;j<=7;j++){
      const x=(w-1.524)*(j/7-.5),bottom=heightAt(m,x)-.245
      if(j<7&&(i!==1||x>7.251))interior(m,x+(w-1.524)/14,bottom+.245,.119,(w-1.524)/7-.459,j+i,'lobby')
      m.drum(white,x,(bottom+b.level+4.259)/2,.237,.211,b.level+4.259-bottom,m.near?9:5)
    }
    m.box(steel,0,h,.553,w,.261,2.716,'b')
    if(m.near){
      m.box(grey,0,h-.195,1.014,w,.075,1.772,'b')
      for(let j=0;j<38;j++)m.wall(0x565d61,(j-18.5)*w/38,h-.023,1.922,.351,.108)
    }
  })
  m.at(-3489.1,h,-1380.4,.57,()=>{
    m.box(steel,0,.41,0,19.625,.985,21.854,'d')
    m.reflect(()=>m.box(0x66828a,0,1.017,0,19.084,.375,21.121,'d'))
    if(m.near)for(let j=-4;j<=4;j++){
      m.box(steel,j*2.112,1.227,0,.065,.073,21.17,'d')
      m.box(steel,0,1.224,j*2.21,19.04,.073,.072,'d')
    }
  })
}

function lukoil(m,b){
  const h=b.level+22.688
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-1,h-.055,steel)
    if(i===2)return
    glass(m,0,(h+b.level)*.5,.097,w-.511,h-b.level-.269,blue)
    if(m.near){
      const n=Math.floor(w/1.765)
      for(let j=0;j<=n;j++)m.wall(frame,(j/n-.5)*(w-.382),b.level+11.452,.125,.046,22.486)
      for(let j=1;j<13;j++)m.wall(navy,0,b.level+j*1.736,.134,w,.097)
    }
    if(i===1){
      for(const x of [-w*.468,-w*.162,w*.25,w*.472]){
        m.dressed(()=>m.box(ivory,x,b.level+11.674,.3,2.061,23.626,.894,'b'),9)
      }
      m.box(frame,0,b.level+4.722,.379,w,.263,1.621,'b')
      m.at(-.036,heightAt(m),0,0,()=>doors(m,0,0,.253,7.918,4.427))
      label(m,'LUKOIL',1.072,h-1.957,.28,10.934,2.418,0x9e2729,white,true)
      for(const x of [-9.746,5.015,11.14]){
        m.rod(chrome,[x,4.752,.923],[x,15.981,1.744],.063,6)
        m.box(x>10?white:red,x+.565,13.995,1.758,1.094,3.678,.072)
        if(m.near)m.wall(x>10?red:white,x+.571,14.233,1.831,.923,.504)
      }
    }else{
      for(let j=0;j<6;j++)m.box(j%2?frame:slate,0,b.level+3.448*j+.49,.13,w,.754,.429,'b')
    }
  })
}
const chrome=0xbabdba

function faculty(m,b){
  // The U has a high blue glass centre and shallow stone perimeter wings.
  const h=b.level+16.998
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.931,h-.057,stone)
    const n=Math.max(2,Math.round(w/5.427))
    for(let j=0;j<3;j++){
      const y=b.level+6.986+j*3.696
      for(let k=0;k<n;k++){
        const x=(k+.5-n/2)*w/n
        glass(m,x,y,.079,w/n*.834,2.365,0x495b68)
        if(!m.near)continue
        m.box(frame,x,y-1.191,.098,w/n*.843,.125,.236,'b')
        for(const s of sides)m.wall(frame,x+s*w/n*.136,y,.121,.066,2.369)
      }
    }
    const y=heightAt(m)
    glass(m,0,y+2.193,.14,w-.167,4.318)
    for(let k=0;k<=n;k++){
      const x=(k/n-.5)*(w-.631)
      m.dressed(()=>m.box(0x979490,x,y+2.193,.242,.648,5.199,.71,'b'),9)
    }
    if(m.near&&(i===6||i===7))for(let k=1;k<n;k+=3)display(m,(k/n-.5)*w+1.987,2.366,.215,k)
    if(i===6){
      m.at(0,y,0,0,()=>doors(m,0,.025,.387,5.806,3.446))
      m.box(stone,0,b.level+5.089,.767,22.728,1.081,1.936,'b')
      ink(m,'FAKULTET DRUŠTVENIH NAUKA',0,b.level+5.118,1.794,21.936,.774,0x212c42,{space:.082,lit:false,depth:.059})
      if(m.near){
        m.box(0x594b70,-13.134,6.4,.732,2.535,7.882,.11)
        ink(m,'FDN',-13.134,7.059,.818,2.182,1.053,white)
      }
    }
  })
  m.at(-3473.4,h,-1303.4,.561,()=>{
    m.box(frame,0,1.83,0,35.645,4.267,10.12,'d')
    for(const a of [0,pi])m.at(0,1.659,5.126*Math.cos(a),a,()=>{
      glass(m,0,0,0,35.517,4.188,0x3987ac)
      if(m.near)for(let i=-10;i<=10;i++)m.wall(frame,i*1.693,0,.033,.061,4.255)
      m.wall(slate,0,.653,.069,35.564,.09)
    })
    plant(m,-9.603,4.034,0,0,6.364)
  })
}

// Each mapped corner chord is part of the same outward-flaring curtain.
// Weld the offsets at the ends so a highlight can run around all six bends.
function bank(m,b){
  const h=b.level+25.681
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    if(i===0)return
    wall(m,w,b.low-.931,h-.048,navy,0,0)
    if(i>=1&&i<=8){
      glass(m,0,b.level+2.591,.106,w-.045,5.062,0x344154)
      if(i===1){
        m.at(-6.502,heightAt(m,-6.502),0,0,()=>doors(m,0,.019,.419,8.451,4.322))
        m.at(-6.502,heightAt(m,-6.502),0,0,()=>{
          m.box(steel,0,4.248,1.863,8.195,.224,4.138,'b')
          if(m.near)for(const s of sides)m.rod(white,[s*3.068,.018,.194],[s*4.034,4.209,3.768],.091,7)
        })
        label(m,'NLB Komercijalna banka',-6.487,4.471,4.071,9.057,.754,0x303357,white)
        shop(m,6.944,11.548,'NLB',0x303357,white,'bank',4)
      }
      if(i>=2&&i<=7){
        if(m.near){
          // Pizza Bar's mapped point lies on the rounded corner. Lit
          // counter and screens turn back to the large east opening.
          diner(m,0,w-.212,3.052,i)
          m.box(slate,0,b.level+3.89,.721,w-.065,.317,1.551,'b')
          m.lit(()=>m.wall(0xf4c791,0,b.level+3.695,1.484,w-.465,.073))
          m.drum(steel,-w*.465,b.level+2.194,.329,.133,4.996,7)
        }
        if(i===6)ink(m,'PIZZA BAR',0,b.level+3.459,.575,w-.675,.477,0xffd59e,{depth:.078})
      }
      if(i===8){
        shop(m,-3.828,16.941,'PIZZA BAR',0x382f2e,white,'cafe',6)
        if(m.near){
          diner(m,8.918,8.474,2.968,1)
          m.box(0x4a4040,-3.828,3.823,.798,17.218,.207,2.352,'b')
          for(let j=-3;j<=3;j++)m.lit(()=>m.wall(0xeaac66,-3.828+j*2.225,3.646,1.892,1.788,.094))
        }
      }
      return
    }
    for(let j=0;j<6;j++)officeBand(m,w,b.level+2.396+3.762*j,2.346,j+i,0x465a76)
  })
  const normals=b.p.map(([x,z],i)=>{
    const [u,v]=b.p[(i+1)%b.p.length],w=Math.hypot(x-u,z-v)
    return [(v-z)/w,(x-u)/w]
  })
  const at=(i,y,dep=0)=>{
    const [x,z]=b.p[i]
    const [a,c]=normals[Math.max(1,i-1)],[d,e]=normals[Math.min(8,i)]
    const k=.5*(.137+dep+(y-4.628)*.094)
    return [x+(a+d)*k,b.level+y,z+(c+e)*k]
  }
  for(let i=1;i<=8;i++){
    const [x,z]=b.p[i],[u,v]=b.p[i+1],n=Math.max(3,Math.round(Math.hypot(u-x,v-z)/1.551))
    const p=(t,h,d=0)=>{
      const a=at(i,h,d),c=at(i+1,h,d)
      return a.map((x,j)=>x+(c[j]-x)*t)
    }
    function skin(col,a,c,d=0){
      m.face(col,p(1,a,d),p(0,a,d),p(0,c,d),p(1,c,d))
    }
    m.reflect(()=>skin(i%2?0x3e5877:0x4c6482,4.664,25.031))
    skin(navy,24.574,25.756,.051)
    skin(slate,4.58,5.092,.047)
    const r=b.p[i],q=b.p[i+1]
    m.face(navy,p(1,25.756),p(0,25.756),[r[0],h-.03,r[1]],[q[0],h-.03,q[1]])
    if(!m.near)continue
    for(let j=0;j<12;j++)skin(j%2?navy:black,5.554+j*1.65,5.656+j*1.65,.06)
    for(let j=0;j<n;j++){
      const t=(j+.15)/n
      m.face(navy,p(t+.042/n,5,.026),p(t,5,.026),p(t,24.579,.026),p(t+.042/n,24.579,.026))
    }
  }
  m.at(-3426.8,b.level,-1350.84,-pi*.5,()=>{
    m.box(navy,0,25.099,1.935,11.686,1.073,.812,'b')
    ink(m,'NLB Komercijalna banka',0,25.122,2.396,11.228,.645,white,{depth:.061})
  })
  plant(m,-3461.52,h,-1358.48,.567,7.843)
}

function annex(m,b){
  const restaurant=b.id===204171735,bank=b.id===204171734
  const h=b.level+(b.id===204171739?14.67:15.42)
  roof(m,b,h)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.908,h-.056,b.id===204171739?0xbcb5a5:0xccc2ad)
    if(w<4.68)return
    for(let j=0;j<3;j++){
      const y=b.level+5.533+j*3.338
      m.at(0,0,0,0,()=>officeBand(m,w-.58,y,1.972,i+j))
      if(m.near&&w>10&&(i+j)%3===0)ac(m,w*.308,y-.882,.29)
    }
    if(restaurant&&i===9)shop(m,1.13,20.589,'Dolly Bell',0x283438,0xf9d7a4,'cafe',7)
    else if(bank&&i===9)shop(m,0,w,'NLB',0x30306a,white,'bank')
    else if(w>8.604){
      glass(m,0,b.level+1.823,.098,w-.624,2.417)
      if(m.near)for(let j=0,n=Math.floor(w/3.211);j<=n;j++)m.box(shell,(j/n-.5)*(w-.632),b.level+1.842,.183,.322,3.667,.42,'b')
      if(i===0||i===7)m.at(0,heightAt(m),0,0,()=>doors(m,0,.031,.174,3.255,2.742))
    }
    if(m.near)m.box(grey,0,h-.071,.047,w+.087,.209,.298,'b')
  })
}
export default function build(m){
  atSite(m,-3495.9,-1353.5,()=>{
    atrium(m,record(m,204171769))
    lukoil(m,record(m,204171782))
    bank(m,record(m,204171727))
    faculty(m,record(m,1395006393))
    for(const id of [204171734,204171735,204171739])annex(m,record(m,id))
  })
}
