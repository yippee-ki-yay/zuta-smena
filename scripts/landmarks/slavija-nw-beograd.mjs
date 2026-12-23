import {ShapeUtils, Vector2} from 'three'
import {pi,tau} from './kit.mjs'

// Real three-dimensional letterforms. The white half spells #БЕО, the red
// half ГРАД. The installation faces the viewing terrace, with the fountain
// behind it in portraits taken from the plaza.
const burgundy=0xaf1732,white=0xf4f1df
const arc=(x,y,rx,ry,n=20)=>Array.from({length:n},(_,i)=>[x+rx*Math.cos(tau*i/n),y+ry*Math.sin(tau*i/n)])
const round=(x,y,w,h,n=10)=>Array.from({length:n+1},(_,i)=>[x+w*Math.sin(pi*i/n),y+h*Math.cos(pi*i/n)])
function glyph(m,col,x,shape,holes=[]){
  const p=shape.map(([u,v])=>new Vector2(u,v))
  if(ShapeUtils.isClockWise(p))p.reverse()
  const q=holes.map(h=>h.map(([u,v])=>new Vector2(u,v)))
  for(const loop of q)if(!ShapeUtils.isClockWise(loop))loop.reverse()
  const front=vec=>[x+vec.x*1.54,.306+vec.y*1.66,.235]
  const back=vec=>[x+vec.x*1.54,.306+vec.y*1.66,-.235]
  const vertices=p.concat(...q)
  for(const [a,b,c] of ShapeUtils.triangulateShape(p,q)){
    const i=vertices[a],j=vertices[b],k=vertices[c]
    m.tri(col,front(i),front(j),front(k))
    m.tri(col,back(k),back(j),back(i))
  }
  for(const loop of [p,...q])for(let j=0;j<loop.length;j++){
    const a=loop[j],b=loop[(j+1)%loop.length]
    m.face(col,front(a),back(a),back(b),front(b))
  }
}
export function beograd(m){
  m.at(0,0,0,pi,()=>{
    m.box(0x514b47,0,-.19,0,12.46,.52,1.05)
    m.box(0xc3bbad,0,.163,0,13.03,.27,1.42)
    if(m.near){
      for(let n=0;n<4;n++)m.box(0x8c877b,0,.077+n*.061,0,13.063,.015,1.437)
      for(let n=0;n<5;n++)m.box(0x7f786e,-4.24+n*2.12,.295,0,.012,.011,1.39)
    }
    const simple=!m.near
    const n=simple?10:28
    m.at(-5.106,0,0,0,()=>{
      for(const d of [-1,1]){
        m.rod(white,[d*.298-.219,.312,0],[d*.298+.219,1.96,0],.224,4,.224,true)
        m.box(white,0,1.124+d*.314,0,1.577,.248,.448)
      }
    })
    glyph(m,white,-4.136,[[0,0],[0,1],[.763,1],[.763,.81],[.27,.81],[.27,.632],...round(.494,.316,.328,.316,n/2)],[[[.27,.45],[.27,.184],...round(.411,.317,.148,.133,n/2)]])
    glyph(m,white,-2.696,[[0,0],[.723,0],[.723,.202],[.26,.202],[.26,.404],[.636,.404],[.636,.603],[.26,.603],[.26,.797],[.704,.797],[.704,1],[0,1]])
    glyph(m,white,-1.432,arc(.49,.5,.478,.51,n),[arc(.49,.5,.206,.31,n)])
    glyph(m,burgundy,.241,[[0,0],[.271,0],[.271,.795],[.687,.795],[.687,1],[0,1]])
    glyph(m,burgundy,1.486,[[0,0],[.27,0],[.27,.352],...round(.482,.676,.325,.324,n/2).reverse(),[0,1]],[[[.27,.807],[.27,.553],...round(.405,.68,.149,.127,n/2)]])
    glyph(m,burgundy,2.771,[[0,0],[.332,1],[.641,1],[.967,0],[.668,0],[.605,.202],[.32,.202],[.259,0]],[[[.373,.4],[.568,.4],[.474,.747]]])
    glyph(m,burgundy,4.373,[[0,0],[0,.195],[.097,.195],[.213,.444],[.298,.746],[.312,1],[.927,1],[.927,.195],[1.035,.195],[1.035,0]],[[[.371,.195],[.664,.195],[.664,.806],[.531,.806],[.484,.486]]])
  })
}
