import {sites,plot} from './drapsin-plots.mjs'
import {slabs,entry,stripe,display} from './petar-shop.mjs'
import {shutter} from './drapsin-details.mjs'
import {ink,pane,range,ac,balcony,ledge,number,streetPlate,cornice,sides,metal} from './dusan-kit.mjs'
const site=sites.san

function sweets(m){
  return (x,b,z,w)=>{
    const icing=[0xd5b698,0x996341,0x5c3f30,0x90452f]
    for(let j=0;j<3;j++){
      const y=b+.623+j*.361
      ledge(m,0xbd8950,x,y,z,w-.112,.054,.084)
      m.lit(()=>m.wall(0xe7c088,x,y-.035,z+.067,w-.174,.017))
      const n=16
      for(let i=0;i<n;i++){
        const u=x+(i+.5-n/2)*w/n
        const c=icing[(j*3+i)%icing.length]
        if(j===2){
          m.wall(i%2?0x8f4338:0xbe9766,u,y+.149,z+.025,.341,.219)
          m.wall(0xf8d797,u,y+.149,z+.042,.234,.103)
          m.wall(0x774135,u,y+.149,z+.065,.181,.044)
          continue
        }
        for(const s of sides){
          m.archFill(c,u+s*.083,y+.099,z+.039,.078,.094,6)
          m.wall(0xe6cda7,u+s*.083,y+.074,z+.071,.149,.051)
        }
      }
    }
  }
}

function confectioner(m){
  const a=plot(m,site,'san',2,28.635,0xbbb9af,0x6b6b65)
  a.face(2,(w,at)=>{
    const brown=0x623428
    ledge(m,0x887e71,0,1.965,.021,w,4.729,.057)
    for(let j=0;j<7;j++){
      const y=5.904+3.399*j
      ledge(m,0x98948a,0,y-1.579,.025,w,.241,.242)
      range(5,-7.017,7.017,(x,k)=>{
        pane(m,x,y,2.659,1.935,{z:.089,frame:0x726c63,count:3,top:j===0,blind:[.036,.243,.671,0,.089][(j+k)%5],blindColor:0xbdb7aa})
        if((k===0||k===4)&&j>0)balcony(m,x,y-1.241,3.241,{panel:0xb4ada0,glass:j%3===2,d:1.011,rail:0x574f46})
        if(k===2&&j%2===1)ac(m,x-1.389,y-1.148)
      })
    }
    cornice(m,w,28.635,0xbfbdb2)
    const x=.61,b=at(x)
    display(m,x,b,.129,7.889,2.874,{frame:brown,door:3,bays:6,transom:.329,art:sweets(m)})
    stripe(m,x,b+3.107,.292,8.157,1.284,0x7f3227,0x6c3029)
    ledge(m,brown,x,b+3.52,.111,8.113,.768,.433)
    if(m.near){
      ink(m,'SAN MARINA',x,b+3.587,.571,5.635,.364,0xffe6aa,{font:'serif',space:.092})
      ink(m,'ČOKOLATERIJA',x,b+3.295,.571,2.637,.132,0xffe4ab,{font:'narrow',space:.111})
    }
    entry(m,6.177,at(6.177),2.213,3.344,0x474845,.143)
    number(m,7.516,at(7.516)+2.135,.169,'79')
    for(const u of [-4.715,-7.107])shutter(m,u,at(u),2.182,3.199)
  })
  a.back(0,7,5,3.399,5.904)
  a.back(3,5,4,3.399,12.701)
}

function jovan(m){
  const a=plot(m,site,'jovan',1,24.181,0xd1beab,0x716354)
  for(const edge of [1,2])a.face(edge,(w,at)=>{
    const front=edge===2,n=front?4:5
    ledge(m,0x9e8c75,0,1.602,.039,w,4.101,.064)
    cornice(m,w,24.181,0xc6bdaa)
    for(let j=0;j<7;j++){
      const y=5.084+j*2.934
      range(n,-w/2+1.671,w/2-1.671,(x,k)=>{
        pane(m,x,y,1.912,1.723,{top:false,count:2,blind:((j*3+k)%5===0)?.675:.169,frame:0xe6ded0,blindColor:0x9d8670})
        if(k===0&&front||k===n-1&&!front)balcony(m,x,y-1.233,3.141,{rail:metal,d:.918,glass:j===1||j===6})
        if(k===2&&j%3===1)ac(m,x+.984,y-1.134)
      })
    }
    ledge(m,0x9c8c7c,0,3.644,.021,w,.31,.217)
    if(!front){
      entry(m,-.04,at(-.04),2.253,3.132,0x504d44,.179)
      number(m,1.461,at(1.461)+2.173,.162,'20')
      for(const x of [-7.054,-3.482,3.498,7.031])pane(m,x,1.852,2.083,1.994,{z:.133,top:true,frame:0x5b5249})
      streetPlate(m,-7.686,3.097,.136,'ГОСПОДАР ЈОВАНОВА')
    }else{
      for(const x of [-4.384,-1.494,1.495,4.376])display(m,x,at(x)+.199,.128,2.579,2.644,{bays:2,frame:0x695c4e,paneColor:0x545b5a,light:0})
      streetPlate(m,5.833,3.262,.151,'КРАЉА ПЕТРА')
    }
  })
  a.back(0,7,2,2.934,5.084)
}
export default function confectionery(m){
  confectioner(m)
  jovan(m)
  slabs(m,site,63.209,94.269,-7.514,-7.47,-3.239,-3.207)
}
