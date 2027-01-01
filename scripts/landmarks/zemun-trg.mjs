import {angle,arms,cross,lamps,civicTrees,square,benches} from '../../src/landmarks/zemun-centre.ts'
import {up} from './monument-kit.mjs'
import {pi,range} from './kit.mjs'
import {site,iron,sides} from './zemun-kit.mjs'
import {streetRow} from './zemun-centre-kit.mjs'
const anchor=[-3691,-3864],stone=0xd5c7ad
function lantern(m){
  m.lathe(iron,0,0,0,[[.192,-.347],[.149,.68],[.074,1.1],[.054,3.74],[.16,3.85],[.15,3.94]],7)
  m.lit(()=>m.lathe(0xffe1a4,0,0,0,[[.148,3.94],[.289,4.63]],4,pi/4,false))
  m.lathe(iron,0,0,0,[[.366,4.638],[.124,4.91],[.032,5.112]],4,pi/4,false)
  if(m.near)for(const a of sides)for(const b of sides)m.rod(iron,[a*.114,3.91,b*.114],[a*.217,4.67,b*.217],.022,4)
}
function krst(m){
  for(const [w,y,h] of [[1.92,.126,.624],[1.66,.526,.234],[1.413,1.49,1.832],[1.689,2.39,.327],[1.29,2.683,.277]])
    m.box(stone,0,y,0,w,h,w)
  m.box(0xe6ded0,0,4.11,0,.321,3.15,.28)
  m.box(0xe6ded0,0,5.04,0,1.842,.319,.282)
  for(const s of sides)m.ball(stone,s*.852,5.04,0,.197,.228,.17,7,5)
  if(!m.near)return
  m.archFill(0x524a37,0,1.718,.715,.419,.417,10,.87)
  m.arch(stone,0,1.719,.786,.433,.443,.075,.074,9,.924)
  m.ball(0xcc9956,0,1.666,.742,.203,.205,.053,9,5)
  for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
    const w=i%2?4.331:5.103,d=i%2?2.55:2.165
    m.box(0x9a9287,0,.097,d,w,.322,.257)
    for(const y of [.363,1.233])m.box(iron,0,y,d,w,.062,.061)
    range(25,-w/2,w/2,x=>m.drum(iron,x,.881,d,.027,1.241,4))
    m.finish('foliage',()=>m.box(0x455439,0,.438,d-.413,w-.422,.691,.601))
  })
}
export default function trg(m){
  const {pose,vertex}=site(m,anchor)
  // Continue the square's paving across the approaches to both entrances.
  const pt=(u,v)=>vertex(...square(u,v),.047)
  for(let i=0;i<50;i++)for(let j=0;j<(i>40?13:6);j++){
    const u=i*3-50,v=j*2.49+.39
    up(m,m.shade(j===4?0x96867e:0xb9afa5,.038),pt(u,v),pt(u+3,v),pt(u+3,v+2.49),pt(u,v+2.49))
  }
  for(const [x,z] of benches)pose(x,z,1.114,()=>{
    for(const s of sides)m.box(iron,s*.884,.213,0,.103,.553,.523)
    for(let i=0;i<4;i++)m.box(0x835139,0,.475,.18-i*.129,2.18,.089,.109)
    for(let i=0;i<3;i++)m.box(0x895639,0,.62+i*.137,.25,2.18,.112,.079)
  })
  pose(...cross,angle+pi/2,()=>krst(m))
  pose(...arms,angle+pi,()=>{
    m.box(0x9c968a,0,.472,0,1.81,1.364,1.213)
    m.box(0x777169,0,1.171,0,2.016,.19,1.33)
    m.ball(0x53706a,0,1.872,0,.752,.768,.198,11,7)
    for(const s of sides){
      m.box(0x728878,s*.36,1.953,.184,.203,.436,.118)
      m.box(0x829584,s*.36,2.173,.186,.273,.126,.14)
      m.box(0x69786a,s*.25,1.894,.167,.254,.244,.131)
    }
    m.box(0x968a62,0,1.631,.195,1.017,.066,.103)
    m.box(0x596455,0,2.597,0,1.07,.261,.38)
    for(let i=-2;i<=2;i++)m.box(0x596455,i*.232,2.775,0,.167,.151,.331)
  })
  for(const [x,z] of lamps)pose(x,z,angle,()=>lantern(m))
  if(m.near)for(const [x,z] of civicTrees)pose(x,z,angle,()=>{
    m.box(0x61513d,0,.037,0,1.52,.094,1.52)
    range(13,-.683,.683,u=>m.box(iron,u,.092,0,.054,.024,1.51))
  })
  streetRow(m,anchor,[
    [951242104,2,9.42,8.42,0xe8d19a,7,''],
    [380571718,2,12.16,9.01,0xe7c1ae,6,''],
    [378467099,0,12,4.62,0xe5ad89,4,'',1],
    [402349219,0,11.26,4.29,0xd3c4a4,3,'FUKA'],
    [401033993,0,10.44,8.52,0xf6d6a7,6,'NAJA'],
    [951242103,0,10.32,8.34,0xe9c3a8,5,''],
    [401033995,0,12.19,8.17,0xf2d9c4,5,''],
    [401033997,0,9.05,4.79,0xe2d6bd,4,''],
    [401268483,0,8.35,4.39,0xe3c79d,3,''],
    [401268484,0,9.16,8.21,0xdc9b84,4,''],
    [401268485,0,10,4.396,0xf1e0b7,3,''],
    [401268486,0,7.99,4.22,0xd1b18e,2,'']
  ])
}
