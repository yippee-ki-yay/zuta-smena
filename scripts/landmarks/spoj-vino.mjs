import {sites,plot} from './spoj-plots.mjs'
import {ledge,range,sides,ink,milk,pane,number,streetPlate,stock,pavement,ac,balcony} from './dusan-kit.mjs'
import {display,entry} from './petar-shop.mjs'
import {shop,bakes,shutter} from './drapsin-details.mjs'
import {recess} from './spoj-details.mjs'

const site=sites.vino,grey=0x918981,black=0x35363a,brown=0x7f6b61
function wine(m,x,b){
  // Paired crimson prints divide the narrow door and bottle window.
  const y=b+3.24
  display(m,x,b,.069,4.735,3.206,{frame:black,door:0,bays:3,transom:.918,
    art:stock(m,[0x4a372d,0x504533,0x652621,0x304336],19,5,.331,0x7b5841,'bar')})
  ledge(m,black,x+.468,y+.243,.352,3.98,.604,.394)
  if(!m.near)return
  ink(m,'VINO I TAKO TO ...',x+.478,y+.26,.771,3.567,.318,0xfffeee)
  for(const [w,h,z,c] of [[1.488,2.086,1.184,0xb52e35],[1.471,.741,2.748,0x942331]])m.wall(c,x,b+z,.519,w,h)
  for(const [dx,h,w,c] of [[-.463,1.538,.397,0xae3154],[.437,1.466,.359,0x8e2c44],[0,1.95,.439,0x632638]]){
    m.wall(c,x+dx,b+.138+h*.329,.532,w,h*.661)
    m.wall(c,x+dx,b+.111+h*.797,.533,w*.337,h*.387)
    m.archFill(c,x+dx,b+.138+h*.648,.541,w/2,.227,8)
  }
  m.wall(0x58222d,x,b+2.749,.541,.99,.248)
  ink(m,'VINO I TAKO TO',x,b+2.742,.552,.923,.087,0xedd49d,{lit:false})
  m.wall(0xd78158,x,b+.415,.554,1.449,.241)
}

function listings(m,x,b){
  shop(m,x,b,3.916,'BELI GRAD',0xe4d8bf,null,{door:0,bays:3,h:2.908,sign:.614,frame:black,text:0x353c46})
  if(m.near)for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const u=x-.037+i*.398,y=b+.593+j*.44
    m.wall(0xc5c1aa,u,y,.497,.325,.373)
    m.wall(m.shade(0x646754,.264),u,y+.052,.509,.272,.192)
    m.wall(black,u,y-.105,.511,.174,.022)
  }
}

export default function vino(m){
  const h=plot(m,site,'wine',3,21.623,grey)
  h.face(3,(w,at)=>{
    ledge(m,black,0,3.913,.047,w,.421,.646)
    ledge(m,0x914436,0,3.804,.141,w,.161,.559)
    ledge(m,0x726c64,0,21.534,.036,w,.29,.478)
    const p=w/7
    for(let i=0;i<7;i++){
      const x=(i-3)*p
      for(let j=0;j<6;j++){
        const b=4.096+j*2.865,y=b+1.368,blind=[.04,.155,.56,.11,.92,.217,.28][(i+j*5)%7]
        if(i===0||i===6)recess(m,x,b,p-.047,2.774,0x958e87,{blind,z:.05,d:.447,bars:j===0})
        else if(i===3){
          pane(m,x,y,2.338,2.594,{frame:brown,blind,count:3})
          balcony(m,x,b,2.527,{d:.879,rail:0x464442,glass:j===3,panel:j===3?0x87766b:0,sill:0x82776e})
        }else for(const s of sides)pane(m,x+s*.854,y,1.339,1.786,{count:2,blind:s<0?blind:blind*.698})
        if(m.near){
          ledge(m,0xbaafa0,x,b+.136,.009,p,.085,.101)
          if(i<6)ledge(m,0xb9afa2,x+.5*p,y,.011,.098,2.829,.144)
        }
      }
    }
    // Currency counter at the mapped 25 position. The exchange face and
    // neighbourhood agency share an uninterrupted concrete canopy.
    const red=0x8d3128
    ledge(m,red,-9.283,.928,.016,4.581,5.461,.084)
    shop(m,-9.549,at(-9.549),3.334,'RAČIĆ',red,null,{frame:milk,door:2,h:2.764})
    if(m.near){
      m.wall(0xe1decd,-10.233,1.61,.559,1.641,1.534)
      ink(m,'MENJAČNICA',-10.225,2.061,.571,1.411,.169,red,{lit:false})
      for(let i=0;i<4;i++)m.wall(0x645748,-10.23,1.697-i*.184,.572,1.312,.04)
    }
    entry(m,-6.619,at(-6.619),1.754,3.568)
    number(m,-7.681,2.751,.286,'25')
    wine(m,-3.194,at(-3.194))
    shop(m,1.118,at(1.118),3.455,'ŠTRUDLA',0x3d3733,bakes(m,3.455),{frame:0x584939,h:2.877,letters:.346})
    listings(m,5.153,at(5.153))
    entry(m,8.242,at(8.242),1.684,3.462,0x453b30)
    number(m,9.291,2.457,.26,'25A')
    shutter(m,10.496,at(10.496),1.897,3.274)
    streetPlate(m,-11.037,3.575,.217,'ЦАРА ДУШАНА')
    for(const [x,y] of [[-1.49,8.416],[5.219,6.447],[-1.449,16.09],[1.711,11.011]])ac(m,x,y,.278)
  })
  h.face(0,(w,at)=>{
    ledge(m,0x923e33,0,3.81,.035,w,.251,.565)
    // The Dubrovačka return has an uninterrupted blind gable.
    ledge(m,0xb88e78,0,12.713,.035,w,17.503,.041)
    for(const s of sides){
      ledge(m,0x934941,s*3.237,1.277,.049,5.247,4.787,.211)
      ledge(m,0xcac2ad,s*3.211,1.217,.076,4.582,4.816,.213)
    }
    entry(m,0,at(0),1.865,3.492,black,.28)
    streetPlate(m,w/2-1.187,3.471,.528,'ДУБРОВАЧКА')
  })
  h.back(1,6,7,2.868,5.431)
  const b=plot(m,site,'duo',3,21.493,0x9e9584)
  b.face(3,(w,at)=>{
    ledge(m,0x544c43,0,3.733,.021,w,.323,.379)
    ledge(m,0xaeaa9e,0,21.389,.022,w,.314,.327)
    for(let j=0;j<6;j++){
      const y=5.306+j*2.868
      recess(m,.052,y-1.331,4.587,2.883,0x8d8173,{d:.748,frame:brown,blind:j===2?.84:.314,bars:j===1})
      for(const s of sides)pane(m,3.839*s,y,2.134,1.564,{count:3,blind:(j+s)%2===1?.189:.839,frame:brown})
      if(j===1||j===4)ac(m,3.279,y-.988)
    }
    entry(m,-1.328,at(-1.328),1.637,3.212)
    number(m,-2.363,2.641,.314,'27')
    display(m,-3.778,at(-3.778),.062,2.604,2.874,{bays:2,door:1})
    shutter(m,2.578,at(2.578),5.018,3.118)
  })
  b.back(1,6,3,2.868,5.306)
  pavement(m,site,-369.167,-334.632,-14.728,-14.882,-11.963,-11.723)
}
