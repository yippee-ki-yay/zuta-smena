/** Lays the mown strips along the boulevards, and a footpath behind each one.
 * Runs in the map worker, so it must not reach for the road graph. */
export function mow(ctx:OffscreenCanvasRenderingContext2D,rows:Float32Array,stops:number[][]){
  if(!rows.length)return
  const pass=(color:string,wide:(i:number)=>number,shift:(i:number)=>number)=>{
    ctx.strokeStyle=color
    for(let i=0;i<rows.length;i+=6){
      const [x,z,u,v]=rows.subarray(i,i+4),l=Math.hypot(u-x,v-z),d=shift(i)/l,w=wide(i)
      if(!w)continue
      ctx.beginPath();ctx.moveTo(x-(v-z)*d,z+(u-x)*d);ctx.lineTo(u-(v-z)*d,v+(u-x)*d)
      ctx.lineWidth=w;ctx.stroke()
    }
  }
  ctx.save()
  ctx.lineCap='butt'
  pass('#fff300',i=>rows[i+5]?2.1:0,i=>rows[i+5]*(rows[i+4]*.5+1))
  pass('#0cec00',i=>rows[i+4],()=>0)
  // A stop keeps its paved platform.
  ctx.fillStyle='#fff300'
  for(const [x,z] of stops){ctx.beginPath();ctx.arc(x,z,4.6,0,7);ctx.fill()}
  ctx.restore()
}
