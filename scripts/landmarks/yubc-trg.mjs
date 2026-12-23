// North of Crvenkapa. Two pairs of U-shaped residential wings wrap around
// the shops and the shorter office / hotel blocks in the central square.
import {footprint,atSite,cap,edges,heightAt,wall,glass,pane,shop,address,canopy,count,hedge,display,diner,ac,plant,ink,white,grey,frame,bone,red,shell,sides} from './yubc-kit.mjs'
const plaster=0xd6cebb,render=0xc6b9a4,roofEdge=0xb3ae9e,brown=0x694c42,sepia=0x936963
const establishments={
  'Stav':['STAV',0x5b3632,white,'cafe',9.813],
  'Dobro mesto':['Dobro mesto',0x254d41,0xf0d18c,'retail',12.237],
  'Dr Marković':['dr Marković',0x416b79,white,'retail',7.463],
  'Via Tours Petrović':['VIA TOURS',0x307386,white,'retail',5.556],
  'DHL Service point':['DHL',0xeacf52,red,'retail',3.891],
  'Pet Clinic Dr Maja Ilic':['Pet Clinic',0x32695f,white,'retail',11.736],
  'Drop Kafeterija':['DROP',0x3b302a,0xf9dc9e,'cafe',11.243],
  'PetVetCare':['PetVetCare',0x386455,white,'retail',9.736],
  'Adresa':['ADRESA HOTEL',0x323438,0xefd099,'bank',12.468],
  'Pekara i ketering Utočište':['Пекара Уточиште',0x774336,0xffdd99,'retail',9.669],
  '11252 Beograd 93':['ПОШТА 11252',0xf5cf47,0x2b4155,'bank',9.342],
  'Aleksandria':['Aleksandria',0x6b4235,0xf9dfb4,'cafe',13.591],
  'D2':['D2',0x46332d,white,'cafe',10.966],
  'Kaktus':['CACTUS',0x315b43,white,'cafe',13.751],
  'MobiliArt':['MobiliArt',0x293642,white,'retail',14.726]
}
function shopRow(m,b,i,w,x){
  const row=b.shops.filter(t=>t[0]===i).map(([,p,,name])=>({
    x:w*(.5-p*.001),info:establishments[name]
  })).sort((a,b)=>b.x-a.x)
  count(m,w,b.level,0x605950,'retail')
  let right=w*.5-.292
  // Three neighbouring offices at 10g are tagged at nearly the same point.
  // Retain their order on the same side with separate doors and boards.
  for(const unit of row){
    const [name,paint,letter,kind,width]=unit.info
    const a=Math.max((width-w)*.5+.197,Math.min(unit.x,right-width*.5))
    unit.pos=a
    right=a-width*.5-.289
    m.at(a,0,.192,0,()=>{
      shop(m,0,width,name,paint,letter,kind,i+1)
      if(kind==='cafe')diner(m,-width*.237,width*.442,2.761,3)
      if(name==='MobiliArt'&&m.near){
        for(let j=-4;j<=4;j++){
          const y=heightAt(m)+2.136+.175*(Math.abs(j)%3)
          m.wall(frame,j*1.499,y+.237,.546,.031,.521)
          m.lit(()=>m.drum(0xffd28f,j*1.499,y,.493,.237,.266,7,.094))
        }
      }
    })
  }
  const free=(t,r)=>row.every(({pos,info})=>Math.abs(pos-t)>info[4]*.5+r)
  if(b.doors.some(t=>t[0]===i)&&free(x,2.465))address(m,b,x)
  if(m.near&&w>25)for(const s of sides){
    const u=s*w*.282
    if(free(u,2.42)&&Math.abs(x-u)>4.739)hedge(m,u,.443,4.086,.461)
  }
  canopy(m,0,b.level+3.817,.109,w,.747,roofEdge)
}
function flats(m,b){
  const y=b.level+4.096,h=b.level+27.651,deck=h-2.688
  cap(m,b,h)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.98,h-.058,plaster)
    shopRow(m,b,i,w,x)
    const n=Math.max(2,Math.round((w-1.039)/5.342)),step=(w-1.066)/n
    const front=w>32,d=(deck-y)/7
    pane(m,0,h-1.384,.089,w-.742,1.427,0x64787b,1.848)
    m.box(roofEdge,0,h-.063,.434,w+.866,.323,1.097,'b')
    if(!m.near){
      for(let j=0;j<7;j++)glass(m,0,y+(j+.61)*d,.066,w-.857,1.386,0x626f72)
      for(let k=0;k<n;k++)m.wall(plaster,step*(k-n*.5),.5*(y+deck),.119,1.948,deck-y)
      return
    }
    for(let k=0;k<n;k++){
      const v=(k+.5-n*.5)*step,balcony=front&&(k%4===0||k===n-1),stack=front&&k%6===2
      const width=step*(stack?.407:balcony?.908:.614)
      if(stack)m.wall(sepia,v,(y+deck)*.5,.042,width+.729,deck-y)
      if(balcony)m.wall(0x777872,v,.5*(deck+y),.048,width+.152,deck-y)
      for(let j=0;j<7;j++){
        const a=y+j*d
        const q=m.random()
        const depth=balcony&&q>.552?.813:.116
        glass(m,v,a+d*.615,depth,width,balcony?1.925:1.406,q>.736?0x526571:0x63757e)
        m.wall(shell,v,a+d*.615,depth+.032,.082,balcony?1.913:1.405)
        if(q<.246)m.wall(q>.145?0xb9b6a7:0x898374,v,a+d*.744,depth+.058,width-.122,.524)
        if(balcony){
          m.box(render,v,a+.52,.767,width+.041,1.089,.316,'blrt')
          m.wall(frame,v,a+1.184,1.01,width,.058)
        }else{
          m.wall(grey,v,a+1.082,.172,width+.157,.097)
          if(q>.91)ac(m,v+.534,a+.533,.318)
        }
      }
      if(balcony)for(const s of sides)m.box(render,v+s*(width*.5+.087),.5*(y+deck),.468,.196,deck-y,1.023,'btd')
      else if(!stack)m.wall(0xb6aa96,v-step*.5,.5*(y+deck),.028,.046,deck-y)
    }
    m.box(0xc0b5a7,0,deck,.331,w,.143,.848,'b')
    if(front)for(let j=1;j<7;j++)m.wall(0xb9ac97,0,y+d*j,.087,w,.057)
  })
}
function market(m,b){
  const y=b.level+3.937,h=b.level+22.439
  cap(m,b,h)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.954,h-.052,0xcebfb5)
    if(w>8)shopRow(m,b,i,w,x)
    else if(w>4)pane(m,0,b.level+2.13,.128,w-.436,2.713)
    const n=Math.max(1,Math.round(w/5.89))
    for(let j=0;j<5;j++){
      const a=y+1.963+j*3.494
      pane(m,0,a,.087,w-.342,1.934,0x536976,1.396)
      if(m.near)m.box(j===4?brown:sepia,0,a-1.102,.245,w-.04,.246,.511,'b')
    }
    for(let k=0;k<n;k++){
      const u=(k/n-.5)*(w-.803)+.107
      if(m.near)m.box(render,u,(y+h)*.5,.154,.751,h-y,.385,'btd')
      else m.wall(roofEdge,u,(y+h)*.5,.124,.778,h-y)
    }
    m.box(brown,0,h-.257,.292,w+.258,.284,.633,'b')
    if(b.address==='10z'&&i===1)ink(m,'ADRESA',-w*.29,h-1.382,.479,10.676,1.442,0xedc47e,{far:true,depth:.085})
  })
  const [x,z]=b.p[0],[u,v]=b.p[Math.floor(b.p.length*.5)]
  plant(m,(x+u)*.5,h,(z+v)*.5,.578,11.281)
}
export default function build(m){
  atSite(m,-3155,-1434.2,()=>{
    const pastry=footprint(m,38967755),hotel=footprint(m,38967750)
    // Utočište confirms unit 81 at 10E on its contact page. Its POI is on
    // the nearby 10Z hotel outline. Keep the nearest return of 10E.
    const bakery=hotel.shops.find(s=>s[3]==='Pekara i ketering Utočište')
    if(bakery){
      hotel.shops=hotel.shops.filter(s=>s!==bakery)
      pastry.shops=[...pastry.shops,[6,164,...bakery.slice(2)]]
    }
    flats(m,pastry)
    for(const id of [38967749,38967756,38967752])flats(m,footprint(m,id))
    market(m,hotel)
    market(m,footprint(m,745978743))
  })
}
