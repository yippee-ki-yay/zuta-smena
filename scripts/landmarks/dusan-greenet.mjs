import {sites} from './dusan-plots.mjs'
import {house, ink, milk, metal, tar, range, pi, sides, tint, cornice, ledge,
  number, streetPlate, stone, pane, balcony, ac, display, stock, projecting, pavement} from './dusan-kit.mjs'
const site=sites.greenet
const cafe=0x1f5350, taupe=0x8a7b71, warm=0xffeac2, iron=0x535859
const books=[0xe8cf98,0xad4d30,0xbdbdb5,0x5e9aa7,0xede5c9,0xd19839,0x7e2e2d,0x445e76,0x8c9369]
const mugs=[0x965b34,0xe4b97a,0xad6335,0xe6ddd0,0x8f4720,0xc5ab77]

function bookshop(m,w){
  // Tall clean shopfront with a bright white shelving wall visible in the windows.
  const x=w/2-5.41
  ledge(m,0xe9eceb,x,2.151,.01,10.79,4.44,.084)
  display(m,x,.1,.104,9.84,3.11,{frame:0x212932,bays:5,door:0,paneColor:0x5c6f77,
    art:stock(m,books,47,4,.398,0xe5e4d7,'book'),light:0xffeac5})
  ledge(m,0x242827,x,3.774,.113,3.531,.574,.092)
  ink(m,'booka',x-.613,3.847,.226,1.58,.32,0xf4eecf,{stretch:true})
  ink(m,'store',x+.764,3.847,.232,1.177,.32,0xf7f4e7,{font:'book',stretch:true})
  if(m.near){
    ink(m,'КЊИЖАРА',x+3.83,2.781,.352,1.27,.197,warm,{font:'narrow'})
    // Low island of standing book covers closer to the glass.
    ledge(m,0xd7c6a6,x+.445,.722,.332,3.15,.175,.096)
    range(8,x-.89,x+1.791,(u,i)=>{
      const y=m.random()*.08
      m.wall(books[i],u,1.016+y,.422,.314,.415)
      m.wall(0xe9e1cb,u,1.112+y,.436,.196,.071)
    })
  }
}

function cafeFront(m,x,w,d=0){
  ledge(m,0xf0ebdd,x,1.973,.016,w,4.428,.075)
  ledge(m,cafe,x,.062,.082,w,.882,.089)
  display(m,x,d+.101,.145,w-.6,3.15-d,{door:2,frame:cafe,bays:4,light:warm,
    art:stock(m,mugs,17,2,.373,0xaa8258,'cafe'),paneColor:0x3c5152})
  ledge(m,cafe,x,3.39,.086,w,.559,.541)
  ledge(m,0x45736b,x,3.685,.075,w+.033,.061,.604)
  ink(m,'GREENET CAFFE',x,3.393,.652,w-.55,.278,warm,{space:.071})
  if(!m.near)return
  m.lit(()=>m.wall(0xffcb8e,x,3.075,.385,w-.311,.036))
  range(3,x-w*.326,x+w*.32,u=>{
    m.wall(0x412e1d,u,2.36,.428,.018,.598)
    m.wall(0xb99a68,u,2.064,.429,.244,.138)
    m.lit(()=>m.wall(0xffc981,u,2,.44,.176,.057))
  })
}

// The old green and cream street corner wraps onto Kneginje Ljubice.
function seating(m,at){
  if(!m.near)return
  for(const x of [-3.91,-1.94,.17,2.27]){
    const z=1.905,y=at(x,z)
    m.drum(metal,x,y+.34,z,.051,.684,6)
    m.drum(0x61665d,x,y+.057,z,.218,.061,7,.197)
    m.drum(0x805e43,x,y+.763,z,.391,.077,10)
    m.drum(0x244c47,x,y+.897,z,.072,.204,5)
    for(const s of sides){
      const bx=x+s*.689,b=at(bx,z)
      m.box(0x9a7147,bx,b+.475,z,.412,.078,.411)
      m.box(0x906243,bx+s*.183,b+.781,z,.055,.18,.417)
      for(const q of sides)m.box(metal,bx+s*.177,b+.425,z+q*.175,.042,.878,.038,'td')
      m.box(metal,bx-s*.168,b+.241,z,.047,.474,.354,'td')
    }
  }
}

function book(m){
  const top=21.77
  const a=house(m,site,'book',1,top,0x9b8780)
  a.face(1,w=>{
    cornice(m,w,top,taupe)
    ledge(m,tar,0,4.372,.012,w,.199,.247)
    bookshop(m,w)
    cafeFront(m,-w/2+3.927,7.814)
    display(m,-1.526,.074,.011,2.413,3.357,{door:0,bays:2,frame:0x414846,light:0xfbd79b})
    number(m,-.136,2.713,.06,'68')
    for(let i=0;i<6;i++){
      const y=5.839+2.819*i
      pane(m,-9.002,y,2.374,1.941,{blind:i===3?.31:0,frame:i===1?iron:milk})
      balcony(m,-9.003,y-.908,3.168,{rail:iron,glass:i===0||i===4,panel:i===0?0x9e9390:0})
      for(const [k,x] of [-5.621,-1.824,1.762,5.525,9.145].entries()){
        pane(m,x,y,k===3?1.928:1.682,1.615,{top:k===1,blind:(i+k)%6===1?.41:0,frame:k===4&&i===2?iron:milk})
        if((i*3+k)%8===0)ac(m,x+1.286,y-.608)
      }
      if(i%2===0)balcony(m,9.101,y-.888,2.631,{rail:iron})
    }
    if(m.near)for(const x of [-7.197,3.74]){
      m.wall(0x847168,x,12.79,.057,.056,16.467)
      m.wall(0xb0a093,x+.084,12.79,.058,.04,16.467)
    }
  })
  a.face(2,(w,at)=>{
    cornice(m,w,top,taupe)
    cafeFront(m,1.166,w-2.375,.482)
    number(m,-5.61,2.737,.162,'68')
    for(const s of sides)for(let i=0;i<4;i++)m.wall(cafe,s*4.816+1.166,.941+i*.601,.141,.47,.189)
    projecting(m,4.51,3.076,.831,.817,0x1d514e,()=>{
      m.wall(0x325e57,0,0,.015,.8,.8)
      ink(m,'G',0,0,.03,.588,.632,warm,{font:'serif'})
    })
    for(let j=0;j<6;j++){
      const y=5.839+2.819*j
      pane(m,-3.475,y,2.647,1.664,{count:3,blind:j%3===0?.31:0})
      pane(m,.209,y,1.426,1.719,{frame:milk})
      pane(m,4.091,y,2.137,1.873,{count:3})
      balcony(m,4.22,y-.908,3.521,{rail:iron,glass:j===1||j===3,panel:j===1?0xb3a594:0})
      if(j%3)ac(m,-1.083,y-.457)
    }
    seating(m,at)
  })
  a.back(3,6,6,2.82,5.8)
}

function pharmacy(m){
  const top=18.731
  const a=house(m,site,'max',3,top,0x988778)
  a.face(3,w=>{
    cornice(m,w,top,0xb4aa9b,.238)
    ledge(m,0x534943,0,1.543,.012,w,3.995,.063)
    ledge(m,0xa9a396,0,3.596,.07,w,.212,.26)
    // Raised shop threshold, green fascia and a projecting two-sided cross.
    const x=1.059
    display(m,x,.072,.102,w-2.54,2.692,{door:3,bays:6,frame:milk,art:stock(m,
      [0xc1e5ce,0xe6ddcf,0x94b9c3,0xd8aa8a,0xdeecaf],31,3,.42,0xd9d3c0)})
    ledge(m,0x167042,x,3.021,.09,w-2.232,.68,.324)
    ink(m,'АПОТЕКА',x+2.36,3.02,.432,4.088,.418,0xe1ebc3)
    ink(m,'Dr.Max',x-2.65,3.076,.438,2.93,.478,0xedf4d5,{slant:.113})
    m.lit(()=>m.wall(0xe13128,x-2.672,2.789,.447,2.443,.067))
    projecting(m,-3.093,3.255,.956,.961,0x27483f,()=>{
      m.lit(()=>{
        m.wall(0x31e887,0,0,.032,.895,.304)
        m.wall(0x32e785,0,0,.044,.302,.889)
      })
    })
    display(m,-5.647,.094,.061,1.911,2.843,{bays:2,door:1,light:0xffe7b0})
    number(m,1.936,2.402,.501,'70')
    streetPlate(m,5.964,3.943,.051,'ЦАРА ДУШАНА')
    // Dark bronze blind banks broken by ochre roller shutters.
    for(let j=0;j<5;j++){
      const y=5.194+j*2.953
      for(let k=0;k<3;k++){
        const u=(k-1)*4.251
        ledge(m,j===0?0x796758:0x866b5b,u,y,.006,3.86,2.932,.032)
        pane(m,u,y,3.438,1.72,{z:.06,count:4,blind:(2*j+k)%4===1?.769:k===0?.236:.115,blindColor:0xbda481})
        if(k===0&&j%2)ac(m,u+.876,y-1.116,.143)
      }
      if(m.near)m.wall(0x524b46,0,y+1.38,.082,w,.106)
    }
  })
  a.face(0,(w,at)=>{
    cornice(m,w,top,0xbcad9a)
    ledge(m,0x524d49,0,1.845,.014,w,4.603,.112)
    const entry=w*(.5-.379)
    display(m,entry,at(entry),.13,2.455,2.932,{bays:2,door:1,frame:0x94a1a0})
    number(m,entry+1.445,3.004,.167,'30')
    for(let j=0;j<5;j++){
      const y=5.194+j*2.953
      range(8,-w/2+1.641,w/2-1.59,(u,k)=>{
        pane(m,u,y,k===2||k===5?2.472:1.89,1.657,{count:k%2+2,blind:(k*2+j)%7===1?.617:0})
        if([2,5].includes(k))balcony(m,u,y-.859,2.976,{panel:j%2?0x988573:0,rail:iron})
      })
    }
    for(let j=0;j<9;j++){
      const u=11.773-2.892*j
      if(Math.abs(u-entry)<2.461)continue
      pane(m,u,2.719,1.85,1.17,{z:.139,frame:0x918478,glass:0x35383b,sill:false})
    }
  })
  a.back(6,5,6,2.947,5.314)
}

export default function greenet(m){
  book(m)
  pharmacy(m)
  pavement(m,site,-35.43,-13.9,16.66,16.54,8.786,8.955)
  pavement(m,site,7.08,20.705,16.81,16.81,9.165,9.344)
}
