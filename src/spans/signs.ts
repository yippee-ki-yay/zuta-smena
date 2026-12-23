import * as T from 'three'
import {Builder} from '../mesh'
import {addBatch,type Palette} from '../materials'
import {enamel} from '../city-surfaces'
import type {SpanModel} from './model'

// Hand-lettered in Serbian Cyrillic and Latin script, at a readable roadside
// scale. These are location identifiers, not turn instructions or legal limits.
const boards:Record<string,[string,number,number]>={
  'Brankov most':['Бранков мост',11.5,11.6],
  'Most na Adi':['Мост на Ади',19.3,17.24],
  'Most Gazela':['Мост Газела',14.77,14.77],
  'Pančevački most':['Панчевачки мост',14.82,14.35],
  'Pupinov most':['Пупинов мост',12.86,12.86],
  'Most kod Ostružnice':['Мост код Остружнице',13.51,13.52],
}
export class BridgeBoards{
  readonly sheet=document.createElement('canvas')
  readonly faces=new Builder()
  constructor(){this.sheet.width=512;this.sheet.height=1024}
  add(m:SpanModel){
    const value=boards[m.name]
    if(!value)return
    const [name,right,left]=value
    const ctx=this.sheet.getContext('2d')!,row=Object.keys(boards).indexOf(m.name),y=row*168
    ctx.save();ctx.translate(0,y)
    ctx.fillStyle='#153f76';ctx.fillRect(0,0,512,168)
    ctx.strokeStyle='#fffdf5';ctx.fillStyle='#fffdf5';ctx.lineWidth=5
    ctx.beginPath();ctx.roundRect(8,8,496,152,10);ctx.stroke()
    for(let i=0;i<3;i++) {
      ctx.beginPath()
      for(let j=0;j<=64;j++){
        const y=88+i*16+Math.cos(j/5)*4
        ctx.lineTo(22+j,y)
      }
      ctx.stroke()
    }
    ctx.fillRect(22,50,64,7);ctx.fillRect(35,55,7,18);ctx.fillRect(65,55,7,18)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold 46px Arial, sans-serif';ctx.fillText(name,289,55,398)
    ctx.font='bold 39px Arial, sans-serif';ctx.fillText(m.name,289,114,396)
    ctx.restore()
    for(const k of [-1,1]){
      const d=k>0?25:m.length-25,r=k*(k>0?right:left)
      const p=m.point,hw=1.52,h=2.84
      m.box(m.detail,d,r,1.64,.098,3.22,.098,0x747e7e)
      m.box(m.detail,d,r,h,hw*2+.037,1.035,.061,0x626a6c)
      for(const v of [-1,1])m.box(m.detail,d+k*.059,r,h+v*.284,2.62,.057,.075,0x89918e)
      this.faces.quad(p(d-k*.047,r-k*hw,h-.5),p(d-k*.047,r-k*hw,h+.5),p(d-k*.047,r+k*hw,h+.5),p(d-k*.047,r+k*hw,h-.5),
        0xffffff,0,[0,1-(y+167)/1024,1,1-(y+1)/1024])
    }
  }
  mount(scene:T.Scene,palette:Palette){
    const map=new T.CanvasTexture(this.sheet)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const material=enamel(palette,map,true)
    const mesh=addBatch(scene,this.faces.finish(),material)
    if(mesh)mesh.name='Rečne oznake'
  }
}
