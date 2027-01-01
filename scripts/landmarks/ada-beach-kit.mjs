import {pi,cos,sin} from './kit.mjs'
const wood=0x755440,white=0xf2eee2
export function umbrella(m,col){
  m.drum(wood,0,-.19,0,.063,2.98,6)
  const p=a=>[1.72*cos(a),2.24,1.72*sin(a)]
  for(let i=0;i<8;i++){
    const a=p(i*pi/4),b=p((i+1)*pi/4),top=[0,2.85,0]
    m.finish('canvas',()=>{
      m.tri(i%2?col:m.shade(col,.06),top,b,a)
      m.tri(0x817665,top,a,b)
      m.face(col,b,a,[a[0],2.09,a[2]],[b[0],2.09,b[2]])
    })
    if(m.near)m.rod(white,a,top,.023,4)
  }
  m.drum(wood,0,2.79,0,.075,.18,6)
}
export function table(m){
  m.drum(wood,0,.71,0,.71,.095,10)
  m.drum(0x353332,0,-.12,0,.093,.84,6)
  for(const s of [-1,1]){
    m.box(wood,0,.22,s*.95,1.27,.53,.61)
    m.box(0xb6b9a6,0,.53,s*.95,1.26,.11,.61)
    m.box(wood,0,.74,s*1.23,1.24,.54,.097)
  }
}
export function lounger(m,x){
  m.box(wood,x,.23,0,.74,.24,1.94)
  m.box(white,x,.38,0,.76,.11,1.98)
  m.box(white,x,.59,-.86,.76,.44,.23)
}
