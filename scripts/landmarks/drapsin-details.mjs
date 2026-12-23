import {display} from './petar-shop.mjs'
import {ink,ledge,stock,metal,milk} from './dusan-kit.mjs'

// A sign box with painted returns. Widths are bounded by the shop's bay.
export function shop(m,x,b,w,name,body,art,opts={}){
  const {frame=metal,text=0xfff1d9,paneColor=0x544c43,bays=Math.max(2,Math.round(w/1.36)),
    door=Math.floor(bays/2),h=2.721,z=.068,transom=.435,sign=.542,letters=.286,font='book',space=.054}=opts
  display(m,x,b,z,w,h,{frame,paneColor,bays,door,transom,art})
  ledge(m,body,x,b+h+sign*.5,z,w+.078,sign,.431)
  if(m.near&&name)ink(m,name,x,b+h+sign*.512,z+.457,w*.89,letters,text,{font,space})
}

export function bakes(m,w){
  return stock(m,[0xbe8a54,0xd19d56,0xb57141,0xd7b479],Math.floor(w*2.438),3,.391,0x906045,'bread')
}

export function boxes(m,w){
  return stock(m,[0x6c8a75,0x5f6f81,0xc19754,0xb25846,0xa5b48e,0xddcfaa],Math.ceil(w*2.53),4,.365,0x755840)
}

// The upper floors and doors still follow the exact OSM wall. These rolled
// shutters occupy short, unassigned shop bays without inventing tenants.
export function shutter(m,x,b,w,h=2.732,trim=0x777267){
  ledge(m,trim,x,b+h/2,.044,w,h,.161)
  if(!m.near)return
  m.wall(0x928f83,x,b+h/2,.224,w-.218,h-.159)
  for(let i=1;i<20;i++)m.wall(i%3===1?0x716d64:0x817d72,x,b+h*i/20,.236,w-.214,.022)
  ledge(m,0xa8a294,x,b+h-.128,.157,w+.057,.267,.199)
  ledge(m,0x89847a,x,b-.113,.057,w,.278,.275)
  m.wall(milk,x,b+1.411,.259,.24,.306)
  m.wall(metal,x,b+1.448,.267,.206,.047)
}
