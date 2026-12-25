// Ineks tower at 27. marta 37: a slab only 15 m deep on the west strip of a
// 48 m plot, and a five-storey block with thin steel tubes beside it.
import {lerp} from './kit.mjs'
import {site,rounded,run,seg,strip,ledge,panes,bars,patch,roof,cap,plant} from './shl-kit.mjs'

const X=1316,Z=32,{p,y:level}=site(X,Z)
const [W,N,E,S]=[[1281.7,25.5],[1325.3,-1.9],[1351.2,39],[1307.6,66.4]].map(p)
const at=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],cut=15/51.5
const Tn=at(W,N,cut),Ts=at(S,E,cut)
const pale=0xc9c7be,panel=0xb9b8ae,dark=0x3f3d42,brown=0x7a6150,white=0xdad8d0,TOP=95,LOW=18

// Rows of windows behind pale ledges, a storey of blind panels on top and a
// solid rib with two narrow strips of windows up the middle.
function longSide(m,s,from){
  const rows=22,y0=9.4,h=(TOP-6.2-y0)/rows,rib=[.39,.63]
  strip(m,dark,[s],-3,TOP-6.2,-.45);patch(m,panel,s,0,1,TOP-6.2,TOP)
  if(m.near){bars(m,0x8f8e86,[s],TOP-6.2,TOP,.02,2.4,.09);ledge(m,0x77756f,[s],TOP-6.2,-.45,0,false)}
  for(const [a,b,n] of [[.02,rib[0],8],[rib[1],.98,7]])for(let j=0;j<rows;j++){
    const y=y0+j*h
    if(y+h<from)continue
    patch(m,m.shade(pale,.09),s,a,b,y-.55,y+.5,0)
    if(m.near)ledge(m,0xa5a39a,[s].map(q=>seg(at(q.a,q.b,a),at(q.a,q.b,b))),y+.5,-.45,0)
    const c=m.near?n:2
    for(let i=0;i<c;i++)m.reflect(()=>patch(m,m.shade(0x4b535a,.22),s,lerp(a,b,(i+.06)/c),lerp(a,b,(i+.94)/c),y+.62,y+h-.6,m.near?-.36:.01))
  }
  if(m.near)for(const [a,b,n] of [[.02,rib[0],8],[rib[1],.98,7]])for(let i=0;i<=n;i++)patch(m,0x6e6a64,s,lerp(a,b,i/n)-.0016,lerp(a,b,i/n)+.0016,Math.max(from,y0),TOP-6.2,.03)
  patch(m,panel,s,...rib,from,TOP,.3)
  for(const e of [0,1])patch(m,0x9b9990,s,rib[e]-(e?0:.004),rib[e]+(e?.004:0),from,TOP,.16)
  for(const [a,b] of [[.485,.525],[.585,.61]])for(let j=0;j<rows;j++){
    const y=y0+j*h
    if(y+h<from)continue
    patch(m,m.shade(0x7d5a49,.12),s,a,b,y-.9,y+.7,.33)
    m.reflect(()=>patch(m,m.shade(0x5b6a72,.16),s,a,b,y+.7,y+h-.9,.33))
  }
  for(const [a,b] of [[0,.02],[.98,1]])patch(m,white,s,a,b,from,TOP,.35)
}
function narrow(m,s){
  strip(m,white,[s],-3,TOP)
  if(m.near)bars(m,0xb7b5ac,[s],6,TOP,.02,3.75,.07)
  for(let j=0;j<22;j++){const y=9.4+j*3.6;m.reflect(()=>patch(m,m.shade(0x3b434a,.15),s,.45,.55,y,y+2.5,.04));if(m.near)patch(m,0xb7b5ac,s,0,1,y-.62,y-.52,.03)}
}
function low(m){
  const pts=[Tn,N,E,Ts],faces=run([Ts,E,N,Tn]),H=(LOW-4.4)/4,y=level(1330,15)
  strip(m,0x4a4a4b,faces,-3.5,LOW)
  // The shops step back behind the storeys above.
  cap(m,0x8d8b84,pts,4.35,false)
  for(const s of faces){
    m.reflect(()=>{const n=Math.round(s.l/(m.near?3.6:9));for(let i=0;i<n;i++)patch(m,m.shade(0x47525a,.12),s,(i+.05)/n,(i+.95)/n,y+1.1,y+3.9,.04)})
    patch(m,0x9f9d96,s,0,1,y-1.2,y+1.05,.5);ledge(m,0xb4b2aa,[s],y+1.05,0,.5)
    if(m.near)bars(m,0x85837c,[s],y-1,y+1,.53,.55,.16)
    for(let j=0;j<4;j++){
      const a=4.4+j*H
      patch(m,white,s,0,1,a-.1,a+1.35,.6);patch(m,white,s,0,1,a+H-.45,a+H-.1,.6)
      if(m.near){ledge(m,0xa9a79e,[s],a+1.35,.1,.6);if(!j)ledge(m,0x8f8d86,[s],a-.1,0,.6,false)}
      panes(m,[s],a+1.35,a+H-.45,.1,{w:1.5,glass:0x4b565e,vary:.2})
      if(m.near)bars(m,0xd5d3ca,[s],a+1.35,a+H-.45,.14,1.5,.09)
    }
    // Thin steel tubes stand free of the wall, one to every four metres.
    const n=Math.round(s.l/4)
    for(let i=0;i<=n;i++){
      const q=at(s.a,s.b,i/n),x=q[0]+s.na[0]*1.05,z=q[1]+s.na[1]*1.05
      if(m.near)m.rod(0x6b4f49,[x,y+.4,z],[x,LOW+1.2,z],.2,6)
      else if(i%2)m.box(0x6b4f49,x,(LOW+1.6+y)/2,z,.4,LOW+.8-y,.4,'td')
    }
  }
  roof(m,0x86857e,pts,LOW,white,.8)
  const a=(u,v)=>at(at(Tn,N,u),at(Ts,E,u),v),box=[a(.38,.1),a(.86,.1),a(.86,.84),a(.38,.84)]
  strip(m,brown,rounded(box),LOW,LOW+5.4);cap(m,0x8c7a66,box,LOW+5.4)
  if(m.near)bars(m,0x5f4b3e,rounded(box),LOW,LOW+5.4,.03,1.8,.12)
  const e=at(a(.62,.1),a(.62,.84),.5);plant(m,e[0],LOW+5.4,e[1],5,20,5)
  // Billboard at the north corner, with an original pattern of blue fields.
  const f=faces[1],b=seg(at(f.a,f.b,.8),at(f.a,f.b,.99))
  patch(m,0x2f4a78,b,0,1,6.4,LOW-.6,1.35);patch(m,0x6f93b5,b,.08,.55,7.4,11,1.4);patch(m,0xd9dfe2,b,.08,.8,13.2,14.2,1.4)
  for(const [u,v] of [[0,1],[1,0]]){const q=at(b.a,b.b,u),n=b.na,g=[[q[0]+n[0]*1.35,6.4,q[1]+n[1]*1.35],[q[0]+n[0]*.6,6.4,q[1]+n[1]*.6],[q[0]+n[0]*.6,LOW-.6,q[1]+n[1]*.6],[q[0]+n[0]*1.35,LOW-.6,q[1]+n[1]*1.35]];m.face(0x24344f,...(v?g:g.reverse()))}
}
export default function ineks(m){
  const [sw,se,ne,nw]=run([W,S,Ts,Tn,W])
  longSide(m,sw,8);longSide(m,ne,LOW);narrow(m,se);narrow(m,nw)
  roof(m,0x7d7a72,[W,Tn,Ts,S],TOP,panel,.5)
  const a=(u,v)=>at(at(W,Tn,u),at(S,Ts,u),v),q=[a(.25,.3),a(.75,.3),a(.75,.72),a(.25,.72)]
  strip(m,0x9f9d95,rounded(q),TOP,TOP+3);cap(m,0x6f6d66,q,TOP+3)
  const c=a(.5,.15);if(m.near)m.rod(0x8f9294,[c[0],TOP,c[1]],[c[0],TOP+9,c[1]],.12,5,.04)
  // Below the slab the rib stands on an open floor of dark glass and piers.
  const y=level(1290,45)
  m.reflect(()=>{for(let i=0;i<12;i++)patch(m,m.shade(0x3d484f,.14),sw,(i+.04)/12,(i+.96)/12,y+.5,y+4.1,-.4)})
  panes(m,[sw],y+5,y+7.6,-.4,{w:2,glass:0x4b565e,vary:.2})
  patch(m,panel,sw,0,1,y+4.1,y+5,-.1)
  for(let i=0;i<=6;i++)patch(m,panel,sw,Math.max(0,i/6-.012),Math.min(1,i/6+.012),y-1,y+7.8,.02)
  low(m)
}
