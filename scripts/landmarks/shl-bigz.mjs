// BIGZ, the printing house of 1940 beside Mostar, as renovated by 2024: five
// ribbons of windows round two curved corners, a roof storey under a thin
// slab, the louvred tower with its glazed stair, and the old brick chimney.
import {lerp,sin,cos,tau} from './kit.mjs'
import {site,rounded,run,seg,strip,ledge,panes,bars,windows,roof,slab,cap,patch,plant} from './shl-kit.mjs'
import {ink} from './inscriptions.mjs'

const X=-1088.7,Z=1408.1,yaw=Math.atan2(.3508,-.9364),{y:level}=site(X,Z)
const c=cos(yaw),s=sin(yaw),lv=(x,z)=>level(X+c*x-s*z,Z+s*x+c*z)
// x runs along the street from the northeast corner to the west one, z out
// towards the street, in metres from the middle of the front.
const E=-40.5,W=40.5,white=0xeeeade,shade=0xd9d6cb,frame=0x39434f,light=0x9aa7b3,glass=0x44607f,salmon=0xb98f83
const G=6.4,floor=4.7,band=2,LOW=27,HIGH=31,TOP=41,TW=56

function ribbon(m,segs,n){
  const y=G+n*floor,o=-.22
  strip(m,white,segs,y,y+band)
  panes(m,segs,y+band,y+floor,o,{glass,w:2.4,vary:.1})
  if(!m.near)return
  ledge(m,shade,segs,y+band,o,0);ledge(m,shade,segs,y+floor,o,0,false)
  bars(m,light,segs,y+band,y+floor,o+.04,1.2,.09)
  for(const h of [band+.06,band+.95,floor-.06])strip(m,frame,segs,y+h-.05,y+h+.05,o+.05)
}
// Openings of the roof storey and the return walls: a low, a tall and a low
// window in every bay, set back between white piers.
function grid(m,s,y0,y1,bays,split=[[.6,2.1],[2.75,6.95],[7.6,9.4]],pier=.95,open=false){
  const k=(y1-y0)/10,w=s.l/bays,o=-.3
  // The loggias at the side are open, dark behind instead of glazed.
  m.kind=open?0:1
  for(let i=0;i<bays;i++)for(const [a,b] of split){
    const l=(i*w+pier/2)/s.l,r=((i+1)*w-pier/2)/s.l
    patch(m,m.shade(open?0x56534e:glass,.14),s,l,r,y0+a*k,y0+b*k,m.near?o:.03)
  }
  m.kind=0
  if(!m.near){patch(m,white,s,0,1,y0,y1);return}
  // Piers and spandrels stand proud of the panes.
  for(let i=0;i<=bays;i++)patch(m,white,s,Math.max(0,(i*w-pier/2)/s.l),Math.min(1,(i*w+pier/2)/s.l),y0,y1)
  const cuts=[0,...split.flat(),10]
  for(let j=0;j<cuts.length;j+=2)if(cuts[j+1]>cuts[j])for(let i=0;i<bays;i++)patch(m,white,s,(i*w+pier/2)/s.l,((i+1)*w-pier/2)/s.l,y0+cuts[j]*k,y0+cuts[j+1]*k)
  for(let i=0;i<bays;i++)for(const [a,b] of split){
    const l=(i*w+pier/2)/s.l,r=((i+1)*w-pier/2)/s.l
    if(!open)for(let q=1;q<4;q++){const u=lerp(l,r,q/4);patch(m,frame,s,u-.035/s.l,u+.035/s.l,y0+a*k,y0+b*k,o+.03)}
    if(b-a>3)patch(m,frame,s,l,r,y0+(b-1.2)*k,y0+(b-1.1)*k,o+.035)
    // The sunlit reveal at the foot of each opening gives it depth.
    ledge(m,shade,[seg(mid(s,l),mid(s,r))],y0+a*k,o,0)
    const j=mid(s,r),n=s.na
    m.face(shade,[j[0]+n[0]*o,y0+a*k,j[1]+n[1]*o],[j[0]+n[0]*o,y0+b*k,j[1]+n[1]*o],[j[0],y0+b*k,j[1]],[j[0],y0+a*k,j[1]])
    const f=mid(s,l)
    m.face(shade,[f[0],y0+a*k,f[1]],[f[0],y0+b*k,f[1]],[f[0]+n[0]*o,y0+b*k,f[1]+n[1]*o],[f[0]+n[0]*o,y0+a*k,f[1]+n[1]*o])
  }
}
const mid=(s,t)=>[lerp(s.a[0],s.b[0],t),lerp(s.a[1],s.b[1],t)]
function louvres(m,s,y0,cols,rows,pitch){
  const w=s.l/cols
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=(i*w+.65)/s.l,b=((i+1)*w-.65)/s.l,y=y0+j*pitch+.7,h=pitch-1.25
    patch(m,m.near?0x3c3f43:0x7f7f7b,s,a,b,y,y+h,.03)
    if(!m.near)continue
    for(let k=0;k<7;k++)patch(m,shade,s,a,b,y+(k+.42)*h/7,y+(k+.86)*h/7,.07)
    patch(m,white,s,(a+b)/2-.13/s.l,(a+b)/2+.13/s.l,y,y+h,.1)
  }
}
function tower(m){
  const x0=27,x1=39.2,z0=-6.6,z1=-23.6
  const [f,w,b,e]=[run([[x0,z0],[x1,z0]])[0],run([[x1,z0],[x1,z1]])[0],run([[x1,z1],[x0,z1]])[0],run([[x0,z1],[x0,z0]])[0]]
  strip(m,white,[f,w,b,e],25,TW)
  louvres(m,f,28.3,3,6,4.55);louvres(m,w,28.3,4,6,4.55)
  roof(m,0x9c9a93,[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],TW,white,.5)
  // A plain red ring stands in for the emblem on the blank northeast wall.
  const n=m.near?28:12,R=3.4,r=2.85
  for(let i=0;i<n;i++){
    const at=(q,a)=>[x0-.12,48.6+sin(a)*q,(z0+z1)/2-1+cos(a)*q],a=tau*i/n,d=tau*(i+1)/n
    m.face(0x9c2f2c,at(r,a),at(R,a),at(R,d),at(r,d))
  }
  // Glazed stair in the angle between the tower and the roof storey.
  const cx=x0-1.6,cz=z0-2.7,q=3,k=m.near?20:10
  m.reflect(()=>m.lathe(0x5a6a78,cx,0,cz,[[q,HIGH],[q,TW-.5]],k))
  for(let y=TOP+.4;y<TW-.4;y+=m.near?1.05:3)m.lathe(0xe2dfd3,cx,0,cz,[[q+.05,y],[q+.05,y+(m.near?.34:.9)]],k)
  if(m.near)m.at(cx,(HIGH+TW)/2,cz,0,()=>m.radial(k,q+.09,0,()=>m.box(0xe2dfd3,0,0,0,.24,TW-HIGH,.06,'btd')))
  m.lathe(white,cx,0,cz,[[q+.12,TW-.6],[q+.12,TW+.5],[q-.4,TW+.7],[0,TW+.8]],k)
}
function ground(m){
  // The street floor steps back behind round pink columns.
  const back=run([[E+3,-20.5],[E+3,-3],[W-3,-3],[W-3,-20]]),low=-3
  strip(m,0xc9c6bd,back,low,G)
  cap(m,0xbfbcb2,[[E,-20.5],[E,-3],[E+3,0],[W-3,0],[W,-3],[W,-20],[W-3,-20],[W-3,-3],[E+3,-3],[E+3,-20.5]],G,false)
  const front=back[1],n=13
  for(let i=0;i<n;i++){
    const x=lerp(E+3.4,W-3.4,i/(n-1)),y=lv(x,-.8)
    m.drum(salmon,x,(G+y)/2-.3,-.95,.52,G-y+.6,m.near?14:7)
    if(i===n-1)continue
    const t0=(x+1.3-E-3)/front.l,t1=(x+4.9-E-3)/front.l
    for(const [a,b] of [[.7,2.7],[3.6,5.5]]){
      m.reflect(()=>patch(m,0x46505a,front,t0,t1,a,b,.04))
      if(m.near)for(let k=0;k<=8;k++)patch(m,0x23282d,front,lerp(t0,t1,k/8)-.0007,lerp(t0,t1,k/8)+.0007,a,b,.07)
    }
  }
  // Tall windows between flat piers round the west corner.
  for(let i=0;i<5;i++){
    const a=.06+i*.19
    m.reflect(()=>patch(m,0x3c4854,back[2],a,a+.11,.9,G-.4,.04))
    m.box(white,W-.75,G/2-1,-4.4-i*3.7,.9,G+2,1.1,'td')
  }
  // Entrance canopy with the red letters on its edge.
  const y=lv(4,3)
  m.box(white,4,y+4.15,2.6,20,.42,5.6);m.box(shade,4,y+3.9,2.6,19.2,.12,4.8,'t')
  for(const x of [-4.6,12.6])m.box(white,x,y+1.9,4.4,.9,4.1,.5,'td')
  m.reflect(()=>m.wall(0x4c5a66,4,y+1.7,-2.9,8,3.2));if(m.near)for(let i=0;i<=6;i++)m.box(0x23282d,lerp(0,8,i/6),y+1.7,-2.86,.1,3.2,.08,'btd')
  ink(m,'BIGZ',2,y+5.25,4.6,7.4,1.65,0xb0262a,{far:true,depth:.25})
}
function chimney(m){
  // Way 1422986400, east of the building.
  const wx=-1012.8-X,wz=1472.8-Z,x=c*wx+s*wz,z=-s*wx+c*wz,y=lv(x,z),n=m.near?16:8,r=h=>lerp(1.45,.95,h/32)
  m.lathe(0xa6846f,x,y,z,[[1.45,-.8],[r(30.4),30.4],[r(30.4)+.22,30.8],[r(32)+.2,32],[.6,32],[.6,31]],n)
  if(m.near)for(let h=2.6;h<30;h+=2.7)m.lathe(0x7c6a5c,x,y,z,[[r(h)+.05,h],[r(h)+.05,h+.16]],n)
}

export default function bigz(m){
  m.at(0,0,0,yaw,()=>{
    const E1=-20.5,n=m.near?6:2
    // Ribbon floors: four round the west corner, a fifth over the front only.
    const low=rounded([[W-.3,-20],[E,E1],[E,0],[W,0],[W,-20]],k=>k===2||k===3?3:0,n).filter(s=>s.curved||s.a[1]>=-20.6&&s.corner!==0&&s.corner!==4)
    for(let i=0;i<4;i++)ribbon(m,low,i)
    const X5=33
    strip(m,white,low,G+4*floor,LOW)
    const fifth=rounded([[X5,E1],[E,E1],[E,0],[X5,0]],k=>k===2?3:0,n).filter(s=>s.curved||s.corner!==0)
    const top=fifth.filter(s=>s.a[0]<X5-.1||s.b[0]<X5-.1),end=run([[X5,0],[X5,-6.7]])[0]
    ribbon(m,top,4);strip(m,white,top,G+5*floor,HIGH+.7)
    strip(m,white,[end],LOW-.4,HIGH+.7)
    cap(m,0xa9a69c,[[X5,0],[W-3,0],[W-.9,-.9],[W,-3],[W,-20],[X5,-20]],LOW)
    // Roof storey under its overhanging slab.
    const a=E+.7,b=X5-.4
    grid(m,run([[a,-.7],[b,-.7]])[0],HIGH,TOP,15)
    grid(m,run([[a,E1],[a,-.7]])[0],HIGH,TOP,4)
    grid(m,run([[b,-.7],[b,-6.7]])[0],HIGH,TOP,2)
    strip(m,white,run([[X5-6,E1],[a,E1]]),HIGH-6,TOP)
    const over=rounded([[a-1.8,E1-1],[a-1.8,1.1],[b+1.8,1.1],[b+1.8,-6.6],[27,-6.6],[27,E1-1]],k=>k===1||k===2?2.6:0,n).map(s=>s.a)
    slab(m,0xb9b5a8,over,TOP,TOP+.38,0xa99f8c)
    plant(m,-10,TOP+.38,-11,44,7,7)
    tower(m);ground(m);chimney(m)
    // Side and court walls down to the sloping ground.
    const depth=-65.6,base=-1.5
    const glassBlock=run([[W,-20],[W,-24.2]])[0],plain=run([[W,-24.2],[W,depth]])[0]
    strip(m,shade,[glassBlock],base,HIGH);patch(m,0x8d9aa0,glassBlock,.08,.92,3,29,.06)
    if(m.near){bars(m,white,[glassBlock],3,29,.09,.62,.13);for(let y=3;y<29;y+=.85)patch(m,white,glassBlock,.08,.92,y,y+.14,.1)}
    const rest=run([[W,depth],[19.5,depth],[19.5,-32.5],[13.3,-32.5],[13.3,-22.6],[-7.3,-22.6],[-7.3,-32.1],[-14.3,-32.1],[-14.3,-65.3],[-35.1,-65.3],[-35.1,E1],[E,E1]])
    strip(m,white,[plain],base,HIGH);strip(m,shade,rest,base,HIGH)
    for(let i=0;i<5;i++){
      const y=G+band+i*floor-(i===4?.4:0)
      windows(m,plain,y-.2,y+2.6,{pitch:4.9,w:2,glass:0x3b4654})
      if(i)for(const k of [1,4,7,8,9])windows(m,rest[k],y,y+2.2,{pitch:4.6,w:2.2,glass})
    }
    // Loggias of the set-back storey above the west side.
    const upper=run([[W-1.2,-24.2],[W-1.2,depth+4]])[0]
    grid(m,upper,HIGH,HIGH+5.6,8,[[1.2,4.1],[5,8.8]],1.3,true)
    roof(m,0x9c9a93,[[X5,-20.5],[W,-20.5],[W,depth],[19.5,depth],[19.5,-32.5],[13.3,-32.5],[13.3,-22.6],[-7.3,-22.6],[-7.3,-32.1],[-14.3,-32.1],[-14.3,-65.3],[-35.1,-65.3],[-35.1,E1],[-20,E1]],HIGH,white,.3)
    strip(m,shade,run([[W-1.2,depth+4],[22,depth+4],[22,-24.2]]),HIGH,HIGH+5.6);cap(m,0x9c9a93,[[W-1.2,-23.6],[W-1.2,depth+4],[22,depth+4],[22,-23.6]],HIGH+5.6)
    plant(m,30,HIGH+5.6,-46,8,24,6);plant(m,-25,HIGH,-45,9,28,6)
  })
}
