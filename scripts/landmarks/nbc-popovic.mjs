// Two office houses on Milentija Popovića. A white grid with round corners of
// blue glass under a steel pergola, and teal glass below stepped black decks.
import {building,walls,curtain,lobby,cornice,pane,tint,plant,roof} from './nbc-kit.mjs'
const X=-1950,Z=-95,white=0xe9eaea,teal=0x5fb3b8,black=0x2b2e33
export default m=>{
  building(m,X,Z,203354720,p=>{
    const top=33.6,y=3.9,H=(top-y)/9
    m.plan(0x34424c,p,-1.5,top,roof)
    walls(m,p,w=>{
      lobby(m,w,3.6)
      if(w<20){curtain(m,-w/2,w/2,y,9,H,{glass:0x74a9cc,band:0x2f5a78,sill:.6,bay:2.2,split:1});cornice(m,white,w,top-.3,.6,.25);return}
      const n=Math.round(w/4.6),k=w/n
      for(let f=0;f<9;f++)for(let j=0;j<n;j++){
        const x=-w/2+k*(j+.5),b=y+f*H
        pane(m,tint(0x71899a,.75+.5*m.random()),x,b+H*.64,.06,k-.3,H*.6)
        m.wall(0x59656d,x,b+.62,.07,k-.3,.75)
        if(m.near)for(const e of [-.25,0,.25])m.wall(white,x+k*e,b+H*.64,.09,.1,H*.6)
      }
      for(let j=0;j<=n;j++)m.box(white,-w/2+j*k,(top+y)/2,.2,.42,top-y,.4,'btd')
      for(let f=0;f<=9;f++)m.box(white,0,y+f*H,.2,w,f%3?.24:.5,.42,'b')
      // Pergola leaning back over the edge of the roof.
      for(let j=0;j<=n;j++)m.rod(0xc9ced0,[-w/2+j*k,top,-3],[-w/2+j*k,top+3.4,.8],.09,5)
      for(const t of [.25,.5,.75,1])m.box(0xc9ced0,0,top+3.4*t,-3+3.8*t,w,.1,.12,'')
    })
    plant(m,-79,top,-14,9,16,2.8)
  })
  building(m,X,Z,203354719,p=>{
    const top=29.2,y=4.2,n=7,H=(top-y)/n
    m.plan(0x23494d,p,-1.5,top,roof)
    walls(m,p,(w,i)=>{
      lobby(m,w,4)
      const decks=i>3&&i<9
      curtain(m,-w/2,w/2,y,n,H,{glass:decks?0x586f7a:teal,band:decks?0x1d2327:0x23605f,sill:decks?.9:.4,bay:2.1,split:1,frame:decks?0x40484c:0x9cc7c6})
      if(!decks){for(const u of [-1,1])m.box(0xc9cecd,u*(w/2-.3),(top+y)/2,.15,.6,top-y,.3,'b');cornice(m,0xc9cecd,w,top-.2,.6,.3);return}
      for(let f=1;f<=n;f++){
        const b=y+f*H,o=[0,.8,1.3,1.7,1.7,1.3,.9,.5][f]
        m.box(black,0,b-.1,o/2,w+o*1.2,.9,o,'b')
        if(m.near)m.box(0x8b9296,0,b+.75,o-.08,w+o*1.1,.06,.06,'')
      }
    })
    m.box(white,84,top+1.7,49,10,3.4,8,'d')
  })
}
