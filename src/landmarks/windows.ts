// Find whole pieces of glass using the existing triangle indices. A room's
// lights should never change partway across a pane, even on a sloping street.
// The four normalized bytes are u, v, occupancy and colour temperature.
// Large connected curtain walls have no single room. Leave them at zero to
// request the continuous wall treatment in the fragment shader instead.
export function windowLayout(p:Float32Array,n:Int8Array,tri:Uint16Array|Uint32Array){
  const count=p.length/3,link=new Int32Array(count)
  const out=new Uint8Array(count*4)
  for(let i=0;i<count;i++)link[i]=i
  function root(i:number){
    while(link[i]!==i){
      link[i]=link[link[i]]
      i=link[i]
    }
    return i
  }
  for(let j=0;j<tri.length;j+=3){
    const a=root(tri[j]),b=root(tri[j+1]),c=root(tri[j+2])
    link[b]=a
    link[c]=a
  }
  const box=new Float32Array(count*5)
  const project=(i:number)=>p[i]*n[i+2]-p[i+2]*n[i]
  for(let i=0;i<count;i++){
    link[i]=root(i)
    const k=3*i,b=5*link[i]
    const u=project(k),v=p[k+1],d=p[k]*n[k]+p[k+2]*n[k+2]
    if(!box[b+4]){
      box[b]=box[b+1]=u
      box[b+2]=box[b+3]=v
      box[b+4]=d||.00001
    }else{
      if(u<box[b])box[b]=u
      if(u>box[b+1])box[b+1]=u
      if(v<box[b+2])box[b+2]=v
      if(v>box[b+3])box[b+3]=v
    }
  }
  for(let i=0;i<count;i++){
    const k=3*i,b=5*link[i]
    const w=box[b+1]-box[b],h=box[b+3]-box[b+2]
    if(w<127*.24||w>127*7.45||h<.31||h>4.78||Math.abs(n[k+1])>38)continue
    const j=i*4
    out[j]=Math.round(255*(project(k)-box[b])/w)
    out[j+1]=Math.round(255*(p[k+1]-box[b+2])/h)
    // A half-metre quantization keeps a slightly simplified far pane in
    // sync with the interior of its detailed counterpart.
    let q=Math.imul(Math.round((box[b]+box[b+1])/127),0x1f123bb5)
    q^=Math.imul(Math.round(box[b+2]+box[b+3]),0x5f356495)
    q^=Math.imul(Math.round(box[b+4]/127),0x3d2895cb)
    q=Math.imul(q^(q>>>16),0x7feb352d)
    q=Math.imul(q^(q>>>15),0x846ca68b)
    q^=q>>>16
    out[j+2]=1+((q>>>8)%255)
    out[j+3]=1+((q>>>16)%255)
  }
  return out
}
