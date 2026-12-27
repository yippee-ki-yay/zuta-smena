// Footways and stone streets in the control map of a tile east of the Sava.
// On paving the blue channel picks the finish. On the carriageway it holds
// the wheel tracks, which never reach the two levels of the stones above
// them, and red then carries the direction of the street over half a turn.
export const ROW=7
/** Rough open ground: too little red for paving, more than any lawn has. */
export const WILD='#26f000'
export const PLAIN=0,SETTS=1,COBBLES=2,SLABS=3,GRANITE=4,BLOCKS=5,WALK=6
const blue=(n:number)=>'#0000'+n.toString(16).padStart(2,'0')
const finish:Record<number,number>={[SETTS]:0x78,[COBBLES]:0x74,[GRANITE]:0x1e,[BLOCKS]:0x3c,[WALK]:0x5c}
/** Stari grad, Savamala and the upper part of Vračar keep their slabs. */
export const centre=[-1000,-1250,-560,-1420,-60,-1560,330,-1330,560,-960,960,-560,1160,0,1130,560,700,960,470,1010,180,560,-330,560,-860,0]
/** Beograd na vodi, next to it, is paved with slabs as well. */
const modern=[-860,0,-330,560,-480,760,-620,900,-820,1010,-1030,1010,-1030,0]

// Dorćol, the centre, Savski venac and Vračar, where houses stand on the footway.
const inner=[-1000,-1250,-560,-1420,-430,-1860,60,-1720,640,-1240,960,-800,1500,-560,1900,500,1900,1250,1100,1560,560,1340,240,1040,-260,960,-520,620,-860,0]
/** Limits drawing to the inner city in the tiles it reaches. The caller restores. */
export function inTown(ctx:OffscreenCanvasRenderingContext2D,ox:number,oz:number){
  if(ox< -1024||ox>1024||oz< -2048||oz>1536)return false
  ctx.save();ctx.beginPath()
  for(let i=0;i<inner.length;i+=2)ctx.lineTo(inner[i]-ox,inner[i+1]-oz)
  ctx.clip()
  return true
}

export function streetGround(ctx:OffscreenCanvasRenderingContext2D,rows:Float32Array,ox:number,oz:number){
  const pass=(mode:GlobalCompositeOperation,color:string,draw:()=>void)=>{
    ctx.globalCompositeOperation=mode
    if(ctx.globalCompositeOperation!==mode)return
    ctx.fillStyle=ctx.strokeStyle=color;draw()
  }
  const line=(i:number)=>{ctx.beginPath();ctx.moveTo(rows[i],rows[i+1]);ctx.lineTo(rows[i+2],rows[i+3]);ctx.lineWidth=rows[i+4];ctx.stroke()}
  ctx.save()
  // Sajmište, in the first tile, uses the same channel for its gravel.
  if(ox>=-1024)pass('lighten',blue(finish[WALK]),()=>{
    ctx.beginPath();ctx.rect(0,0,512,512)
    ctx.moveTo(centre[0]-ox,centre[1]-oz)
    for(let i=2;i<centre.length;i+=2)ctx.lineTo(centre[i]-ox,centre[i+1]-oz)
    ctx.closePath();ctx.moveTo(modern[0]-ox,modern[1]-oz)
    for(let i=2;i<modern.length;i+=2)ctx.lineTo(modern[i]-ox,modern[i+1]-oz)
    ctx.closePath();ctx.fill('evenodd')
  })
  for(const stone of [false,true])for(let i=0;i<rows.length;i+=ROW){
    const kind=rows[i+5]
    if((kind===SETTS||kind===COBBLES)!==stone)continue
    ctx.lineCap=stone?'butt':'round'
    // The strip of a street is plain by now. Keep blue where two of them meet.
    pass('multiply',stone?'#00ffff':'#ffff00',()=>line(i))
    if(!finish[kind])continue
    const turn=Math.round(((rows[i+6]/Math.PI%1+1)%1)*255)
    pass('lighten',stone?'#'+turn.toString(16).padStart(2,'0')+blue(finish[kind]).slice(3):blue(finish[kind]),()=>line(i))
  }
  ctx.restore()
}
