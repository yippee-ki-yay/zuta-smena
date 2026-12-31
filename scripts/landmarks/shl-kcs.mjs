import {setback} from '../../src/landmarks/setbacks.ts'
// University Clinical Centre of Serbia as renovated by 2022: a slab of twelve
// ward storeys on a wide podium, and the visitors' garage beside it. The
// mapped outline is the podium; the slab stands on about a sixth of it.
import {lerp} from './kit.mjs'
import {site,rounded,run,seg,strip,ledge,panes,patch,cap,roof,plant} from './shl-kit.mjs'
import {ink} from './inscriptions.mjs'

const X=-262,Z=1292,{p,y:level}=site(X,Z)
const white=0xf0efe8,grey=0xd2d3cb,slate=0x7389a0,glass=0x3b4a58
const outline=[[-349.4,1288.1],[-320.9,1255.2],[-308,1267],[-298,1254.6],[-308.3,1245.8],[-299,1235.1],[-289.2,1243.6],[-267.8,1218.9],[-243.3,1240],[-249.3,1246.9],[-233.8,1260.7],[-220.9,1245.7],[-209.7,1255.3],[-222.8,1270.4],[-185.2,1303.7],[-180.5,1298.3],[-161.4,1314.8],[-195.2,1353.8],[-199.3,1350.2],[-234.4,1390.6],[-229.9,1394.5],[-243.1,1409.6],[-304.9,1356.3],[-290.1,1339.3]].map(([x,z])=>p(setback(-13104412,x,z)))
const courts=[[[-277.7,1293.1],[-269.7,1283.8],[-259.1,1292.8],[-251.6,1284],[-270,1268.5],[-285.3,1286.5]],[[-277.5,1362.2],[-250,1385.5],[-238.1,1371.6],[-265.6,1348.3]],[[-239.6,1309.6],[-206.9,1337.6],[-199.1,1328.5],[-232,1300.7]]].map(q=>q.map(p))
const [TW,TN,TE,TS]=[[-335,1283],[-314.5,1258],[-249,1311.5],[-269.5,1336.5]].map(p)
const at=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
const mid=s=>[(s.a[0]+s.b[0])/2+X,(s.a[1]+s.b[1])/2+Z]

// One long side of the slab: tall narrow windows beside pale panels.
function wards(m,s,y0,y1,rows,cols){
  strip(m,white,[s],y0,y1)
  const h=(y1-y0)/rows,n=m.near?cols:cols/2,w=1/n
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const a=(i+.5)*w+(m.random()-.5)*w*.24,y=y0+j*h+.75,q=.58/s.l*(m.near?1:2)
    m.reflect(()=>patch(m,m.shade(glass,.2),s,a-q,a+q,y,y+h-1.15,.05))
    if(!m.near)continue
    patch(m,m.shade(0xbfc4c2,.05),s,a+q,a+q*2.7,y,y+h-1.15,.04)
    patch(m,0xdadcd8,s,i*w-.12/s.l,i*w+.12/s.l,y0+j*h,y0+(j+1)*h,.07)
  }
  if(m.near)for(let j=1;j<=rows;j++)patch(m,0xffffff,s,0,1,y0+j*h-.16,y0+j*h+.16,.12)
}
function slab(m,base,y1){
  const rows=12,h=(y1-base)/rows,raised=.63
  const faces=run([TW,TS,TE,TN,TW]),[sw,se,ne,nw]=faces
  wards(m,sw,base,y1,rows,24);wards(m,ne,base,y1,rows,24)
  // Southeast end: a white blind wall with one column of windows.
  strip(m,white,[se],base,y1)
  for(let j=0;j<rows;j++){m.reflect(()=>patch(m,glass,se,.46,.54,base+j*h+.8,base+(j+1)*h-.5,.05));if(m.near)patch(m,grey,se,0,1,base+j*h-.08,base+j*h+.08,.05)}
  // Northwest end: slate courses on both sides of a recess with windows.
  const cut=[.35,.62],deep=1.6
  strip(m,slate,[seg(nw.a,at(nw.a,nw.b,cut[0])),seg(at(nw.a,nw.b,cut[1]),nw.b)],base,y1)
  const inner=seg(at(nw.a,nw.b,cut[0]),at(nw.a,nw.b,cut[1]))
  strip(m,0xb9bfc2,[inner],base,y1,-deep)
  for(const [q,flip] of [[inner.a,0],[inner.b,1]]){
    const i=[q[0]-nw.na[0]*deep,q[1]-nw.na[1]*deep],f=[[q[0],base,q[1]],[i[0],base,i[1]],[i[0],y1,i[1]],[q[0],y1,q[1]]]
    m.face(0x8495a5,...(flip?f.reverse():f))
  }
  for(let j=0;j<rows;j++){
    const y=base+j*h
    for(const s of [seg(nw.a,at(nw.a,nw.b,cut[0])),seg(at(nw.a,nw.b,cut[1]),nw.b)]){
      if(m.near)for(let i=0;i<6;i++)patch(m,m.shade(slate,.07),s,i/6,(i+1)/6,y+.14,y+h-.14,.03)
      patch(m,0xdde1e3,s,0,1,y+h-.18,y+h+.16,.07)
    }
    for(let i=0;i<3;i++){
      const a=(i+.2+.25*(j%2))/3
      m.reflect(()=>patch(m,m.shade(0x2f3b46,.2),inner,a,a+.13,y+.7,y+h-.6,-deep+.05))
      if(m.near){patch(m,i%2?slate:0x9aa4ab,inner,a+.13,Math.min(1,a+.26),y+.5,y+h-.4,-deep+.04);patch(m,white,inner,i/3,i/3+.035,y,y+h,-deep+.08)}
    }
    patch(m,0xe5e7e6,inner,0,1,y+h-.16,y+h+.14,-deep+.1)
  }
  // The southeast part of the roof is one storey higher.
  const a=at(TW,TS,raised),b=at(TN,TE,raised)
  roof(m,0x8f9190,[TW,TN,b,a],y1,white,.9)
  strip(m,white,run([a,TS,TE,b,a]),y1-.1,y1+3.2);roof(m,0x6f7372,[a,TS,TE,b],y1+3.2,white,.6)
  const c=at(at(TW,TN,.5),at(a,b,.5),.62);plant(m,c[0],y1,c[1],26,20,m.near?16:6)
  // Red neon lettering above the northwest edge and the long side.
  const word=(s,t0,t1,text,y,hgt)=>{
    const q=seg(at(s.a,s.b,t0),at(s.a,s.b,t1)),M=[(q.a[0]+q.b[0])/2-q.na[0]*1.4,(q.a[1]+q.b[1])/2-q.na[1]*1.4]
    m.at(M[0],0,M[1],Math.atan2(q.b[1]-q.a[1],q.b[0]-q.a[0]),()=>{
      ink(m,text,0,y+hgt/2+.9,0,q.l,hgt,0xd8202c,{far:true})
      if(m.near)for(const e of [.5,hgt+1.1])m.box(0x5d6266,0,y+e,-.25,q.l,.12,.12,'b')
      if(m.near)for(let i=0;i<=6;i++)m.box(0x5d6266,lerp(-q.l/2,q.l/2,i/6),y+hgt/2,-.3,.1,hgt+1.4,.1,'td')
    })
  }
  word(nw,.06,.4,'ЖИВЕЛА',y1+.7,2.1);word(nw,.62,.96,'СРБИЈА',y1+.7,2.1)
  word(sw,.66,.96,'ЖИВЕЛА СРБИЈА',y1+3.6,2.5)
}
// Rows of podium storeys under a common cornice. Rows below the pavement of
// the sloping street are left out.
function storeys(m,segs,yTop,rows,tone){
  const H=3.9
  segs.forEach(s=>{
    const [wx,wz]=mid(s),g=level(wx,wz),slateSide=tone(s)
    strip(m,slateSide?0x7e8d9b:white,[s],g-4.5,yTop)
    if(s.l<3)return
    for(let j=0;j<rows;j++){
      const y=yTop-(j+1)*H+.2
      if(y<g+.2)break
      patch(m,slateSide?0xe4e6e4:0xffffff,s,0,1,y+H-.75,y+H-.1,m.near?.22:.1)
      if(m.near)ledge(m,0xb9bcb8,[s],y+H-.75,0,.22,false)
      const n=Math.max(1,Math.round(s.l/(m.near?3.4:7)))
      for(let i=0;i<n;i++){
        const a=(i+.18+.1*((i*7+j*3)%3))/n,w=(m.near?1.5:2.6)/s.l
        m.reflect(()=>patch(m,m.shade(glass,.2),s,a,Math.min(.99,a+w),y+.75,y+H-1,.05))
        if(m.near){patch(m,slateSide?0x5e7287:grey,s,Math.min(.98,a+w),Math.min(.995,a+w*1.6),y+.75,y+H-1,.04)
          if(slateSide)patch(m,0xe4e6e4,s,i/n,i/n+.3/s.l,y-.1,y+H-.75,.12)}
      }
    }
  })
}
function podium(m,low){
  const flat=0x6e716f,facesNorth=s=>s.na[1]<-.55
  const segs=rounded(outline)
  storeys(m,segs,low,4,facesNorth)
  m.plan(flat,outline,low-.3,low-.3,flat,courts)
  segs.forEach(s=>{patch(m,white,s,0,1,low-.1,low+.75);ledge(m,white,[s],low+.75,-.4,0)})
  for(const q of courts){
    // Walls that look into the courtyards.
    const inward=rounded(q).map(s=>seg(s.b,s.a));storeys(m,inward,low,3,()=>false)
  }
  const block=(pts,h,col=flat)=>{const q=pts.map(p),s=rounded(q);strip(m,white,s,low-.5,low+h);if(m.near||h>4)s.forEach(e=>{if(e.l>8)panes(m,[seg(at(e.a,e.b,.08),at(e.a,e.b,.92))],low+h-2.7,low+h-1,.05,{w:3.4,glass})});roof(m,col,q,low+h,white,.5)}
  block([[-297,1240],[-268,1222],[-247,1240],[-277,1275],[-300,1257]],3.6)
  block([[-262,1318],[-243,1296],[-208,1326],[-228,1349]],7.4,0xa8a59a)
  block([[-288,1342],[-300,1356],[-245,1403],[-233,1389],[-240,1383],[-250,1390],[-284,1361],[-276,1352]],3.4)
  block([[-219,1249],[-212,1255],[-222,1267],[-229,1261]],2.2)
  // Skylight roofs over the outpatient halls slope towards the street.
  for(const [a,b,c,d] of [[[-262,1262],[-250,1249],[-228,1269],[-240,1283]],[[-235,1286],[-223,1273],[-196,1297],[-210,1311]]].map(q=>q.map(p))){
    const A=[a[0],low+3.6,a[1]],D=[d[0],low+3.6,d[1]],B=[b[0],low+.4,b[1]],C=[c[0],low+.4,c[1]]
    m.face(0x5a5c5c,D,C,B,A);m.tri(white,[a[0],low,a[1]],A,B);m.tri(white,[d[0],low,d[1]],C,D);m.face(grey,[d[0],low-.3,d[1]],D,A,[a[0],low-.3,a[1]])
  }
  for(const [x,z,n] of [[-255,1392,5],[-200,1330,5],[-268,1240,4],[-190,1318,3]]){const [u,v]=p([x,z]);plant(m,u,low+(z>1380||z<1245?3.5:0),v,14,10,m.near?n:2)}
  // Stepped terraces with white parapets below the northwest end.
  const w=rounded([[-347.5,1287],[-321.5,1257],[-313,1265],[-338.5,1295]].map(p))
  strip(m,white,w,low-.3,low+1.6);cap(m,flat,w.map(s=>s.a),low+1.6)
}
function garage(m){
  const pts=[[-357.7,1212.6],[-347.3,1200.6],[-350.6,1197.7],[-321.8,1164.5],[-318.4,1167.5],[-315.1,1163.7],[-276,1197.6],[-297.3,1222.2],[-299.5,1220.3],[-317.1,1240.6],[-318.6,1239.4],[-322.1,1243.4]].map(([x,z])=>p(setback(436421134,x,z)))
  const y=level(-318,1203),H=17,segs=rounded(pts),mesh=0xa3a39c
  strip(m,0x6f716e,segs,y-3.5,y+H)
  for(let j=0;j<5;j++){
    const a=y+3.4*j+(j?0:.9),b=y+3.4*(j+1)-.35
    for(const s of segs){
      const n=Math.max(1,Math.round(s.l/(m.near?2.9:14)))
      for(let i=0;i<n;i++)patch(m,m.shade(mesh,.06),s,i/n+(m.near?.03/s.l:0),(i+1)/n-(m.near?.03/s.l:0),a,b,.14)
    }
    if(m.near)ledge(m,0x4d4f4e,segs,a,0,.14,false)
  }
  roof(m,0x8d8c86,pts,y+H,0xb5b4ac,.9)
  for(const [x,z] of [[-338,1201],[-318,1183],[-317,1220],[-296,1202]].map(p))m.box(0xf1f0ea,x,y+H+1.6,z,9,3.2,5,'d')
  const long=segs.filter(s=>s.l>20)
  // Flag cloth along the northwest side and the red board at the west corner.
  const nw=long.reduce((q,s)=>s.na[0]*-.75+s.na[1]*-.66>q.na[0]*-.75+q.na[1]*-.66?s:q)
  for(const [c,a,b] of [[0xb3323a,11.2,14.4],[0x2f4a86,8,11.2],[0xe9e8e2,4.8,8]])patch(m,c,nw,.12,.9,y+a,y+b,.24)
  const sw=long.reduce((q,s)=>s.na[1]-s.na[0]>q.na[1]-q.na[0]?s:q)
  const e=seg(at(sw.a,sw.b,.03),at(sw.a,sw.b,.42))
  patch(m,0xb8232c,e,0,1,y+12.4,y+16,.3)
  m.at((e.a[0]+e.b[0])/2+e.na[0]*.36,0,(e.a[1]+e.b[1])/2+e.na[1]*.36,Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]),()=>ink(m,'ГАРАЖА УКЦС',0,y+14.2,0,e.l*.9,1.9,0xf5f2ea))
}
export default function kcs(m){
  const low=16.2
  podium(m,low);slab(m,low-.2,low+42.4);garage(m)
}
