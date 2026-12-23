import {random} from '../geo'

// Four castings in one extra array layer. A small height stamp gives raised
// lettering, rolled edges and recessed slots real normals under headlamps.
export function ironwork(){
  const size=512
  const surface=new OffscreenCanvas(size,size)
  const c=surface.getContext('2d',{willReadFrequently:true})!
  const gray=(v:number)=>'rgb('+v+','+v+','+v+')'
  const rect=(x:number,y:number,w:number,h:number,v:number)=>{
    c.fillStyle=gray(v);c.fillRect(x,y,w,h)
  }
  const circle=(x:number,y:number,r:number,v:number)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=gray(v);c.fill()
  }
  const label=(text:string,x:number,y:number,sz:number)=>{
    c.textAlign='center';c.textBaseline='middle'
    c.font='900 '+sz+'px sans-serif'
    c.fillStyle=gray(173);c.fillText(text,x,y)
  }
  const stud=(x:number,y:number)=>{
    circle(x,y,7,29);circle(x,y,5,147)
    rect(x-3,y-.9,6,1.8,41)
  }
  rect(0,0,size,size,14)
  // Manhole. Concentric iron rings, dash pattern and key slots.
  for(const [r,v] of [[121,31],[118,109],[116,165],[113,128],[108,17],[104,153],[101,105],[95,69]])circle(128,128,r,v)
  for(let j=0;j<4;j++){
    const radius=88-13*j,count=36-j*4
    for(let i=0;i<count;i++){
      const a=(i+.5*(j%2))*2*Math.PI/count
      c.save();c.translate(128+radius*Math.cos(a),128+radius*Math.sin(a));c.rotate(a+.7*(1-2*(j%2)))
      rect(-2,-5,4.6,11,148)
      c.restore()
    }
  }
  circle(128,128,42,158);circle(128,128,39,102)
  label('БВК',128,128,28)
  for(const dir of [-1,1]){
    const x=128+dir*85
    rect(x-8,111,16,34,151);rect(x-4,114,8,28,17)
  }
  rect(70,52,116,22,107);label('БЕОГРАД',128,63,18)
  rect(84,179,88,20,103);label('D 400',128,189,17)
  // Rectangular drain with two cross braces.
  rect(261,5,246,246,111);rect(266,10,236,236,156)
  rect(271,15,226,226,10);rect(275,18,218,220,104)
  for(let i=0;i<10;i++){
    const x=286+20.6*i
    rect(x-2.3,22,16.1,212,144)
    for(let j=0;j<3;j++)rect(x,25+j*70,10.8,63,4)
  }
  for(const x of [278,489])for(const y of [53,200])stud(x,y)
  // Access panel on the pavement.
  rect(5,261,246,246,121);rect(10,266,236,236,22)
  rect(13,269,230,230,165);rect(17,273,222,222,93)
  for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
    const x=128+16*i,y=384+18*j+4*(i%2)
    c.save();c.translate(x,y);c.rotate((i%2?.68:-.68))
    rect(-2,-7,4,14,149);c.restore()
  }
  for(const x of [28,228])for(const y of [284,484])stud(x,y)
  rect(59,363,138,41,118);label('ТЕЛЕКОМ',128,384,21)
  // Circular water valve with a split crown.
  for(const [r,v] of [[122,42],[117,126],[113,168],[109,111],[95,15],[89,162],[84,93],[81,106]])circle(384,384,r,v)
  for(const dir of [-1,1]) {
    stud(384+dir*72,384)
    rect(363,384+dir*55-7,42,14,15)
  }
  label('В',384,384,74)
  const pixels=c.getImageData(0,0,size,size).data,rand=random(743)
  const out=new Uint8Array(size*size*4)
  const value=(i:number)=>pixels[i*4]??14
  for(let i=0;i<size*size;i++){
    const h=value(i),grit=rand()-.5
    const x=(value(i-1)-value(i+1))*.008+grit*.079
    const y=(value(i-size)-value(i+size))*.008+(rand()-.5)*.079
    const weight=127/Math.hypot(1,x,y)
    out[i*4]=128+weight*x
    out[i*4+1]=128+weight*y
    out[i*4+2]=214-h*.59+grit*25
    out[i*4+3]=Math.min(255,h*(.975+grit*.24))
  }
  return out
}
