// The lit figures of the taximeter and the dashboard clock. Unlit segments
// stay faintly visible, as they do behind real smoked plastic.
const lying=(y:number)=>`M1.3 ${y}l1.1-1.1h5.2l1.1 1.1-1.1 1.1H2.4z`
const upright=(x:number,y:number)=>`M${x} ${y}l1.1 1.1v4.9l-1.1 1.1-1.1-1.1v-4.9z`
const bars=[lying(1.1),upright(9,1.45),upright(9,9.45),lying(16.9),upright(1,9.45),upright(1,1.45),lying(9)]
/** One bit for each bar, clockwise from the top, with the middle one last. */
const lit=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f]
export function segments(text:string){
  let x=0,on='',off=''
  for(const c of text){
    if(c===':'){on+=`<path d="M1 5h2v2H1zM1 11h2v2H1z" transform="translate(${x} 0)"/>`;x+=5;continue}
    const mask=c===' '?0:lit[+c]
    const part=(want:boolean)=>`<path d="${bars.filter((_,i)=>!!(mask>>i&1)===want).join('')}" transform="translate(${x} 0)"/>`
    if(mask)on+=part(true)
    off+=part(false)
    x+=12.4
  }
  return `<svg class="figures" aria-hidden="true" viewBox="-1 0 ${(x+.4).toFixed(1)} 18" fill="currentColor"><g transform="skewX(-5)" transform-origin="0 9"><g class="unlit">${off}</g>${on}</g></svg>`
}

const at=(deg:number,r:number)=>{
  const a=deg*Math.PI/180
  return (28+Math.sin(a)*r).toFixed(2)+' '+(28-Math.cos(a)*r).toFixed(2)
}
/** Degrees either side of upright that a dial's needle travels. */
export const sweep=125
/** A small gauge in the style of the Yugo's cluster. The needle follows --life, 0 to 100. */
export function dial(){
  let ticks=''
  for(let i=0;i<=8;i++){
    const a=-sweep+i*sweep/4
    ticks+=`M${at(a,i%4?20.5:18)}L${at(a,24)}`
  }
  return `<svg class="dial" aria-hidden="true" viewBox="0 0 56 56" fill="none"><circle class="face" cx="28" cy="28" r="27"/><path class="danger" d="M${at(-sweep,22.3)}A22.3 22.3 0 0 1 ${at(-sweep/2,22.3)}"/><path class="ticks" d="${ticks}"/><path class="needle" d="M26.7 32.5 27.3 8.5h1.4l.6 24z"/><circle class="hub" cx="28" cy="28" r="4"/></svg>`
}
