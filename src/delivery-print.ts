// Hand-drawn mark shared by the handlebar-height road view and the
// parked scooter signs. Source coordinates occupy 436 × 198 units.
export function woltPrint(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){
  g.save()
  g.translate(x,y)
  g.scale(w/436,h/198)
  g.strokeStyle='#fff'
  g.lineCap=g.lineJoin='round'
  const draw=(path:string,weight:number)=>{
    g.lineWidth=weight
    g.stroke(new Path2D(path))
  }
  g.transform(1,-.065,-.045,1,0,0)
  draw('M25 45 C8 105 23 186 42 186 C60 186 83 99 94 67 C89 128 91 185 106 185 C134 185 189 56 163 26 C148 12 127 26 119 41',30)
  draw('M243 100 C211 74 165 134 180 170 C191 196 233 181 244 132 C248 108 242 94 231 98 C227 121 258 120 278 105',26)
  draw('M274 146 C321 98 337 18 314 23 C285 29 257 181 292 180 C321 179 354 103 372 59 M355 84 L407 84 M373 55 C354 112 335 191 380 179 C395 175 406 155 416 139',26)
  g.restore()
}
