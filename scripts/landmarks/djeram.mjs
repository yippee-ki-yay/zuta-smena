import {setback} from '../../src/landmarks/setbacks.ts'
// Pijaca Smederevski đeram. Sources are listed in djeram.md.
import {readFileSync} from 'node:fs'
import {place} from './monument-kit.mjs'
import {block,stands,parasol,gate,yard} from './pijaca-kit.mjs'

const P=place(2142,975),{at,level}=P
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'))
const plan=read('pijace.json').djeram,rings=read('djeram-plan.json')
const ring=i=>rings[762869500+i].map(([x,z])=>setback(762869500+i,x,z))
const white=0xe2e0d8,green=0x2d7354,grey=0x858c89

// Fronts along the inner alleys: white cabins, short green awnings, few signs.
const alley=[
  {band:0xe8e6de,ink:0x2f6e45,name:'MESO',awning:green,stripe:0xe4e6de,plinth:0xa98a62,frame:0xdad8d0},{band:0xe8e6de,awning:green,frame:0xdad8d0},
  {band:0x2c5a93,name:'RIBA',awning:0x3566a0,stripe:0xe6e6e0,frame:0xdad8d0},{band:0xb12a31,name:'KLAS',awning:green,frame:0xdad8d0},
  {band:0xe8e6de,ink:0xa8232c,name:'MESARA',awning:0x9c2a30,plinth:0x6a5a55,frame:0xdad8d0},{band:0xe8e6de,awning:green,stripe:0xd9dcd4,frame:0xdad8d0},
  {band:0xd8b52e,ink:0x9c1f22,name:'HLEB',frame:0xdad8d0},{band:0xe8e6de,ink:0x2f6e45,name:'SIR',awning:green,stripe:0xe4e6de,plinth:0x55585a,frame:0xdad8d0}
]
export default function build(m){
  m.grain=.54
  yard(m,P,[[2111.5,1004],[2132,1016],[2160,968.5],[2136.5,955]])
  // Meat and dairy halls, then the cabins between them and the side street.
  for(const [k,i] of [42,43,44,45,46].entries())block(m,P,ring(i),{h:3.7,rise:2.1,clad:true,wall:0xf6f5ef,roof:grey,units:alley,seed:k*3})
  for(const [k,i] of [49,50,51,67,68].entries())block(m,P,ring(i),{h:3.3,clad:true,wall:0xf6f5ef,roof:0x9ba19e,units:alley,seed:k*3+1})
  block(m,P,ring(47),{h:3.5,wall:white,roof:0x7d8480,units:alley,seed:2,bay:3.7})

  // Pekara Škrbić on the corner, timber fascia above a dark canopy.
  const bakery={h:3.6,wall:0x3a3835,roof:0x4a4845,bay:9,units:[{top:2.5,band:0x7d5a3c,ink:0xf6efdf,name:'ПЕКАРА ШКРБИЋ',awning:0x4b4c4d,frame:0x2d2c2a,goods:'crates'}]}
  block(m,P,ring(48),bakery)

  // Cabins on Bulevar kralja Aleksandra. The yellow one stands by the gate.
  const kiosk=(i,u,o={})=>block(m,P,ring(i),{h:3,wall:o.wall??0x4b504d,roof:o.roof??0x555a57,bay:6,rise:o.rise,units:[u]})
  kiosk(52,{band:0xc9922f,ink:0x33261a,name:'HLEB SA PATOSA',awning:0x6f4a2c},{wall:0x7a5a3c})
  kiosk(53,{band:0x2456a0,name:'MOJ KIOSK',top:2.2},{wall:0xd8d9d5})
  kiosk(54,{band:0x3c4440,awning:0x3d6b55,top:2.2},{wall:0x3f4643})
  kiosk(55,{band:0xe0b81e,ink:0x22221e,name:'KLOPA',awning:0xe0b81e,stripe:0x2b2b28,frame:0x2b2b28,top:2.3},{wall:0xd9b21d,roof:0x2f2f2c})
  kiosk(56,{band:0x3c4440,goods:'flowers',awning:0x4f8a4a,top:2.2},{wall:0x3b4a42})
  kiosk(57,{band:0x2f7752,name:'CVEĆE',goods:'flowers',awning:green,top:2.2},{wall:0x3f5a4b,roof:0x3a7a5c,rise:1.2})
  kiosk(58,{band:0xb54f78,name:'FLORA VIOLA',goods:'flowers',awning:0xa94a74,top:2.2},{wall:0xd9d5cc})
  kiosk(59,{band:0x3c4440,awning:0x7a2f35,top:2.2},{wall:0x5a5f5c})
  // Cafés and shops along the west side.
  kiosk(60,{band:0xe8e6de,ink:0x2f6e45,name:'VOĆE',awning:green,goods:'crates'},{wall:white})
  kiosk(61,{band:0x9c2a30,name:'MESARA',awning:0x9c2a30},{wall:white})
  kiosk(62,{band:0x232826,name:'MIR',awning:0x2f3a36,frame:0xb08a58},{wall:0xd2cfc4})
  kiosk(63,{band:0x6a3d2a,awning:0x7f4a30},{wall:0xc8b79a,roof:0x8c4f38})
  kiosk(64,{band:0x2a5f8c,awning:0x3566a0,stripe:0xe6e6e0},{wall:white})
  kiosk(65,{band:0x1d211f,ink:0xeeeae0,name:'TEZGA 54',awning:0x24302b,frame:0x1d211f},{wall:0x202523,roof:0x2b302d})
  kiosk(66,{band:0x2f7752,awning:green,goods:'crates'},{wall:0xb9c0b4})
  kiosk(70,{band:0x3c4440,top:2.2},{wall:0x8c918d})

  // Plywood counters below grey sheeting, open on every side.
  const o={roof:[0x8f9693,0x868e8b,0x8f9693,0x5f86a8],trim:0x5f6663,table:0xb08753,panel:0xbd9560,width:2.45}
  for(const s of plan.stands)stands(m,P,s,o)
  gate(m,P,[2125.9,1018],[2129.3,1019.9],['ГРАДСКЕ ПИЈАЦЕ','СМЕДЕРЕВСКИ ЂЕРАМ'],3.9)
  // Timber pole behind the gate with the cables that feed the cabins.
  if(m.near){
    const [u,v]=at(2130.6,1016.6),b=level(2130.6,1016.6)
    m.rod(0x5b4a3b,[u,b-.4,v],[u,b+7.4,v],.13,7,.09);m.box(0x5b4a3b,u,b+6.9,v,1.5,.1,.1)
    for(const [i,[ex,ez,h]] of [[2117,1008.5,4],[2121,1011,3.8],[2138,1006,4.1],[2143,996,4],[2133.5,990,4.2],[2126,1002,3.9]].entries()){
      const [p,q]=at(ex,ez),e=level(ex,ez)+h,f=t=>[u+(p-u)*t,b+6.95+(e-b-6.95)*t-1.1*t*(1-t),v+(q-v)*t]
      for(let k=0;k<6;k++)m.rod(0x22262a,f(k/6),f((k+1)/6),i%2?.018:.026,3)
    }
  }
  // White tent and parasols beside the flower cabins.
  const [x,z]=at(2107,1000),y=level(2107,1000)
  m.finish('canvas',()=>m.lathe(0xe9e8e1,x,y,z,[[2.9,2.3],[2.4,2.75],[.9,3.7],[.1,4.7],[0,4.75]],m.near?8:5,.4,false))
  if(m.near)for(let i=0;i<8;i++){const a=i*Math.PI/4+.4,u=x+Math.sin(a)*2.8,v=z+Math.cos(a)*2.8;m.rod(0xd9d9d3,[u,y-.3,v],[u,y+2.35,v],.04,4)}
  for(const [u,v] of [[2117,1004.5],[2139,1000],[2127.5,963],[2151,975],[2112.5,994]])parasol(m,P,u,v,(u*7|0)%2?0x9c2a30:0xe9e7dd)
}
