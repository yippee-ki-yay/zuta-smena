// 10k and 10l share a party wall but face the boulevard with very different
// elevations. Pale, staggered hotel room cuts against a blue office curtain.
import {atSite,footprint,cap,edges,wall,glass,pane,canopy,curtain,count,doors,ink,heightAt,hedge,plant,localBlock,frame,slate,white} from './yubc-kit.mjs'
const pale=0xe2e3de,stone=0xb1b8ba,black=0x313b48,blue=0x395f80

function hotel(m,b){
  const y=b.level,h=b.h
  cap(m,b,h,0x92999a)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.965,h-.057,pale,0,2)
    if(i===0){
      const remaining=w-21.267
      m.at(-.5*(w-remaining),0,0,0,()=>strips(m,remaining,y,h))
      return
    }
    strips(m,w,y,h)
    count(m,w,y,slate,'lobby')
    m.box(frame,0,y+3.834,.163,w,.322,.498,'b')
    if(i===5){
      m.wall(black,x,y+2.096,.231,13.431,3.916)
      doors(m,x,heightAt(m,x),.387,6.456,3.174)
      canopy(m,x,y+3.854,.26,14.922,2.944,slate)
      ink(m,'ZIJIN HOTEL',x,h+.637,.084,18.855,1.413,0xe5ce8e,{lit:true,far:true})
      if(m.near){
        for(let j=-4;j<=4;j++)m.box(frame,j*2.11,h+.39,-.038,.067,1.248,.102,'btd')
        m.box(black,0,h+.139,.018,18.821,.122,.123,'b')
        ink(m,'ZIJIN HOTEL',x,y+3.52,3.225,4.545,.425,0xe2ca96,{lit:true})
        for(const s of [-1,1])hedge(m,s*10.569,.367,6.074,.543)
      }
    }else if(i===3){
      canopy(m,0,y+3.538,.15,w-.685,2.315,black)
      if(m.near){
        doors(m,0,heightAt(m),.299,3.027,2.835)
        for(const side of [-1,1]){
          const u=side*5.457
          // Folded canvas café shades directly over the terrace facade.
          m.drum(pale,u,y+2.603,.777,2.211,.545,8,.231,.384)
          m.drum(stone,u,y+2.282,.777,2.211,.141,8,2.211,.384)
          m.drum(frame,u,y+1.31,.479,.047,2.642,5)
          hedge(m,u,.352,3.901,.529)
        }
      }
    }
  })
  localBlock(m,-146.174,-333.152,0,()=>plant(m,0,h,0,.016,8.316))
}
function strips(m,w,y,h){
  const columns=Math.round(w/2.491),d=w/columns,dy=(h-y-5.155)/8
  m.wall(stone,0,h-.63,.079,w,1.151)
  for(let i=0;i<columns;i++){
    const x=(i+.5-.5*columns)*d,r=m.random(),base=r<.2?0xc6c8c9:r<.395?0xa0a6ac:pale
    m.wall(base,x,.5*(h+y)+1.514,.037,d-.046,h-y-5.13)
    for(let j=0;j<8;j++){
      const y0=y+4.23+j*dy,q=m.random(),u=x+(i%3===0?-.144:.098)*d
      if(q<.307)continue
      const a=d*(q<.499?.68:.471)
      m.wall(black,u,y0+dy*.475,.09,a+.087,dy+.05)
      glass(m,u,y0+dy*.58,.143,a-.028,dy*.786,q<.702?0x455b6f:0x374b5b)
      if(m.near){
        m.wall(stone,x,y0-.01,.049,d,.035)
        m.wall(frame,u,y0+.543,.163,a,.086)
        if(q>.894){
          m.face(slate,[u-.5*a,y0+.7,.194],[u+.5*a,y0+.7,.194],[u+.5*a,y0+2.081,.499],[u-.5*a,y0+2.081,.499])
          m.wall(black,u,y0+2.111,.505,a,.056)
        }
      }
    }
  }
}

function danube(m,b){
  const y=b.level,h=b.h
  cap(m,b,h,0x667d80)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.9,h-.046,0x303e4b)
    if(i===4){
      const step=y+33.25
      curtain(m,w,step,h,4,blue)
      return
    }
    count(m,w,y,slate)
    curtain(m,w,y+4.261,h-.346,12,blue,1.62,0x253f59)
    const d=(h-y-4.611)/12
    for(let j=0;j<12;j++){
      const a=y+4.325+d*j
      m.wall(0x314e68,0,a+.435,.205,w,.846)
      if(m.near){
        m.wall(0x486580,0,a+.755,.217,w,.082)
        m.wall(0x223647,0,a+.074,.217,w,.083)
      }
    }
    m.box(0x466073,0,h-.23,.114,w,.555,.396,'b')
    for(const s of [-1,1])m.box(slate,s*(w*.5-.089),(h+y)*.5+.045,.207,.237,h-y-.011,.293,'btd')
    if(i===5){
      doors(m,x,heightAt(m,x),.287,5.954,3.172)
      canopy(m,x,y+3.83,.213,9.327,1.833,0x527a84)
      m.wall(slate,x,y+4.487,.304,8.43,.881)
      ink(m,'danube',x-.643,y+4.473,.344,4.347,.521,white,{font:'book',lit:true})
      ink(m,'bc',x+2.409,y+4.473,.344,1.444,.531,0x53d4ee,{lit:true})
    }
  })
  localBlock(m,-164.499,-315.264,0,()=>plant(m,0,h,0,-.018,11.571))
}
export default function build(m){
  atSite(m,-3454.7,-1536,()=>{
    danube(m,footprint(m,509061412))
    hotel(m,footprint(m,307104124))
  })
}
