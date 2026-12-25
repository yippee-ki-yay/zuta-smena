// Beograd Centar, the station hall at Prokop opened in 2023: a rust-red screen
// of fins hangs over the whole street front and is cut away in a long bow over
// the glass, between two office wings with sea-green walls.
import {lerp,sin,cos,pi} from './kit.mjs'
import {site,seg,run,strip,ledge,patch,cap} from './shl-kit.mjs'
import {platform,offices,fins,track,slope,deck,datum} from './shl-prokop-kit.mjs'
import {ink} from './inscriptions.mjs'

const X=-545,Z=1825,place=site(X,Z),{p,zero}=place,D=datum-zero
const hall=[[-585.3,1823.6],[-515.6,1855],[-483.3,1796],[-561.7,1760.1]].map(p)
const east=[[-512.6,1853.9],[-505.4,1841.6],[-496.3,1846.8],[-494.1,1843.1],[-503.7,1837.6],[-496,1824.5],[-486.3,1830.1],[-484.2,1826.4],[-494.2,1820.6],[-487.2,1808.5],[-477.1,1814.4],[-474.8,1810.6],[-485.3,1804.5],[-475,1786.8],[-456.2,1797.7],[-497.2,1867.9],[-506.1,1862.8],[-503.9,1859]].map(p)
const west=[[-605.9,1818.2],[-579.2,1740.6],[-558.8,1747.6],[-565.7,1767.7],[-577.2,1763.7],[-578.6,1767.8],[-567.5,1771.6],[-572,1784.8],[-583.2,1781],[-584.6,1785.1],[-573.8,1788.8],[-578.8,1803.2],[-589.3,1799.6],[-590.6,1803.4],[-580.6,1806.9],[-585.2,1820.4],[-595,1817.1],[-596.6,1821.4]].map(p)
const front=track([[-607.1,1821.5],[-586.6,1826.9],[-559.4,1837.8],[-540.8,1846.4],[-517.2,1858.2],[-498.9,1870.9]].map(p))
const glass=0x35505a,steel=0xd8d9d4,dark=0x1f292b,apex=.63
// Lower edge of the screen: a bow with its crown east of the middle.
const bow=t=>D+6.6+11*(.5-.5*cos(pi*(t<apex?t/apex:(1-t)/(1-apex))))**1.12
const crest=t=>D+26.6-2.1*sin(pi*t)
const back=(t,o)=>{const [x,z,nx,nz]=front(t);return [x-nx*o,z-nz*o]}

function street(m){
  fins(m,front,front.total,bow,crest)
  const n=m.near?42:14,deep=3.3
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,A=back(a,deep),B=back(b,deep),s=seg(A,B),ya=bow(a)+.7,yb=bow(b)+.7,F=back(a,.1),G=back(b,.1)
    // Dark soffit between the screen and the glass.
    m.face(dark,[F[0],bow(a),F[1]],[A[0],ya,A[1]],[B[0],yb,B[1]],[G[0],bow(b),G[1]])
    const low=D-.9,rows=m.near?Math.ceil((Math.min(ya,yb)-D-3.7)/1.8):1
    m.reflect(()=>slope(m,m.shade(0x2c3a40,.12),A,B,low,low,D+3.4,D+3.4))
    for(let j=0;j<rows;j++){
      const l=D+3.7+j*1.8,top=j===rows-1,h=top?0:l+1.8
      m.reflect(()=>slope(m,m.shade(glass,.13),A,B,l,l,top?ya:h,top?yb:h))
      if(m.near)patch(m,dark,s,0,1,l-.05,l+.05,.05)
    }
    if(m.near)patch(m,dark,s,0,.03,low,ya-.4,.07)
  }
  if(m.near)for(const t of [.26,.38,.5,.62,.74,.85]){
    // The branching columns of the hall show pale through the glass.
    const h=bow(t)-.8
    for(const d of [-1,1])for(const [w,o] of [[.0034,.03]]){
      const u=t+d*.004,v=t+d*.024,q=k=>back(k,deep-o)
      const [a,b,c,e]=[q(u-w),q(u+w),q(v+w),q(v-w)]
      m.face(0x6f958c,[a[0],D+3.8,a[1]],[b[0],D+3.8,b[1]],[c[0],h,c[1]],[e[0],h,e[1]])
    }
  }
  // One flat canopy along the whole front carries the name.
  const k=m.near?20:6
  for(let i=0;i<k;i++){
    const [a,b]=[i/k,(i+1)/k],A=back(a,-.2),B=back(b,-.2),C=back(b,deep),E=back(a,deep),y=D+3.45
    slope(m,0x2d3639,A,B,y,y,y+.4,y+.4)
    m.face(0x3f494c,[A[0],y+.4,A[1]],[B[0],y+.4,B[1]],[C[0],y+.4,C[1]],[E[0],y+.4,E[1]])
    m.face(0x3f494c,[E[0],y,E[1]],[C[0],y,C[1]],[B[0],y,B[1]],[A[0],y,A[1]])
  }
  const [x,z,nx,nz]=front(.485)
  m.at(x+nx*.05,0,z+nz*.05,Math.atan2(-nx,nz),()=>ink(m,'БЕОГРАД ЦЕНТАР',0,D+4.75,0,14.5,1.4,0xf4f5f2,{far:true,depth:.2}))
  // White lattice between the screen and the wings, open at both ends.
  for(const t of [.004,.996]){
    const a=back(t,.3),b=back(t,deep-.2),y0=bow(t)+.4,y1=crest(t)-.5,c=m.near?8:0
    for(const q of [a,b])m.box(steel,q[0],(y0+y1)/2,q[1],.22,y1-y0,.22,'td')
    for(let i=0;i<c;i++){
      const l=lerp(y0,y1,i/c),h=lerp(y0,y1,(i+1)/c),[u,v]=i%2?[a,b]:[b,a]
      m.rod(steel,[u[0],l,u[1]],[v[0],h,v[1]],.09,4);m.rod(steel,[a[0],h,a[1]],[b[0],h,b[1]],.07,4)
    }
  }
}
// Shallow vault over the hall, with bands of rooflight along it.
function vault(m){
  const [A,B,C,E]=hall,rise=u=>D+10.8+7.6*(1-(2*u-1)**2),U=m.near?14:7,V=m.near?13:4
  const at=(u,v)=>[lerp(lerp(A[0],B[0],u),lerp(E[0],C[0],u),v),rise(u),lerp(lerp(A[1],B[1],u),lerp(E[1],C[1],u),v)]
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){
    const q=[at(i/U,j/V),at((i+1)/U,j/V),at((i+1)/U,(j+1)/V),at(i/U,(j+1)/V)],light=j%3===1&&i>0&&i<U-1
    if(light&&m.near)m.reflect(()=>m.face(0x62727a,...q));else m.face(0xadaeaa,...q)
  }
  // Glass wall and second, plainer screen above the northern forecourt.
  for(let i=0;i<U;i++){
    const a=1-i/U,b=1-(i+1)/U,P=at(a,1),Q=at(b,1)
    m.reflect(()=>slope(m,m.shade(glass,.1),[P[0],P[2]],[Q[0],Q[2]],D-1,D-1,P[1],Q[1]))
  }
  const north=track([[-475,1786.8],[-558.8,1747.6]].map(p))
  fins(m,north,north.total,t=>D+6.6+10.5*sin(pi*t)**1.3,t=>D+26.3-1.6*sin(pi*t),{pitch:1.1,step:5})
  if(m.near)for(const t of [.2,.4,.6,.8]){
    const [x,z,nx,nz]=north(t),q=[x-nx*1.4,z-nz*1.4],h=D+6.6+10.5*sin(pi*t)**1.3+2
    m.box(0xb9b7b0,q[0],D+.6,q[1],1.5,4,1.5,'d')
    for(const d of [-2.2,2.2])m.rod(steel,[q[0],D+2.4,q[1]],[q[0]+nz*d,h,q[1]-nx*d],.28,7)
  }
}
// Glazed way down to the platforms under a curved light roof.
function kiosk(m,t){
  const [x,z,nx,nz]=back(t,-9).concat(front(t).slice(2)),y=deck([x+X,z+Z])-zero
  m.at(x,y,z,Math.atan2(-nx,nz),()=>{
    const n=m.near?10:5,L=16,w=2.7,H=u=>.35+3.5*sin(pi*Math.min(1,u*1.04+.02))**.8
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,xa=(a-.5)*L,xb=(b-.5)*L,ha=H(a),hb=H(b)
      m.face(0xc9cac6,[xa,ha+.3,w+.4],[xb,hb+.3,w+.4],[xb,hb+.3,-w-.4],[xa,ha+.3,-w-.4])
      for(const [d,A,B,p0,p1] of [[w,xa,xb,ha,hb],[-w,xb,xa,hb,ha]]){
        m.reflect(()=>m.face(m.shade(0x33464c,.1),[A,-.2,d],[B,-.2,d],[B,p1,d],[A,p0,d]))
        const o=d*(1+.4/w);m.face(0x353d40,[A,p0-.1,o],[B,p1-.1,o],[B,p1+.3,o],[A,p0+.3,o])
        if(m.near)m.box(0x353d40,A,p0/2-.1,d*1.01,.1,p0+.2,.08,'td')
      }
    }
  })
}
export default function prokop(m){
  platform(m,place,'middle','slabs')
  offices(m,west,D);offices(m,east,D)
  street(m);vault(m);kiosk(m,.72);kiosk(m,.07)
  if(!m.near)return
  // Row of bollards on the kerb side of the forecourt.
  const kerb=track([[-616,1833.2],[-598.9,1838.4],[-582.2,1844.5],[-561,1853.4],[-540.3,1863.5],[-501.8,1886],[-489,1894]].map(p)),n=Math.round(kerb.total/2.6)
  for(let i=1;i<n;i++){const [x,z,nx,nz]=kerb(i/n),q=[x-nx*.5,z-nz*.5];m.box(0x4b5256,q[0],deck([q[0]+X,q[1]+Z])-zero+.42,q[1],.16,.84,.16,'d')}
}
