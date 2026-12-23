// The street canopy uses deep metal letters with pale faces. Coordinates
// are normalized to capital height. The rooftop skeleton sign stays thin.
const word='HOTEL SRBIJA'
const widths={H:1.01,O:.97,T:.94,E:.85,L:.82,' ':.27,S:.74,R:.938,B:.85,I:.434,J:.615,A:.95}
export function canopyLetters(m) {
  const size=.856,spacing=.063,depth=.155
  const width=[...word].reduce((sum,c,i)=>sum+widths[c]+(i?spacing:0),0)
  let left=-width/2
  const ink=0xfff9ed,edge=0x73767b
  // Join the front and back along each stroke edge, keeping aperture holes.
  const segment=(a,b,c,d)=>{
    const pt=([u,v],z)=>[(left+u)*size,5.105+v*size,z]
    const face=(col,a,b,c,d)=>m.face(col,a,b,c,d)
    const A=pt(a,5.04),B=pt(b,5.04),C=pt(c,5.04),D=pt(d,5.04)
    const E=pt(a,5.04-depth),F=pt(b,5.04-depth),G=pt(c,5.04-depth),H=pt(d,5.04-depth)
    let dot=(B[0]-A[0])*(C[1]-B[1])-(B[1]-A[1])*(C[0]-B[0])
    if(dot<0)return segment(d,c,b,a)
    m.lit(()=>face(ink,A,B,C,D))
    face(edge,E,F,B,A)
    face(edge,H,D,C,G)
    face(edge,H,G,F,E)
  }
  const bar=(a,b,x,y)=>segment([a,b],[x,b],[x,y],[a,y])
  const arc=(cx,cy,rx,ry,t,u,n,taper=1)=>{
    const pair=angle=>{
      const c=Math.cos(angle),s=Math.sin(angle)
      return [[cx+rx*c,cy+ry*s],[cx+(rx-.178*taper)*c,cy+(ry-.095)*s]]
    }
    for(let i=0;i<n;i++){
      const [a,b]=pair(t+(u-t)*i/n),[c,d]=pair(t+(u-t)*(i+1)/n)
      segment(a,c,d,b)
    }
  }
  const pi=Math.PI
  const stem=(u,top=true,base=true)=>{
    bar(u-.093,.018,u+.093,.981)
    if(top)segment([u-.114,.924],[u+.114,.924],[u+.191,1],[u-.191,1])
    if(base)segment([u-.196,0],[u+.196,0],[u+.118,.078],[u-.118,.078])
  }
  const slab=(x,y,w=.36)=>bar(x,y,x+w,y+.078)
  for(const c of word){
    const w=widths[c]
    if(c==='H'){
      stem(.197);stem(w-.197)
      slab(.204,.453,w-.408)
    }else if(c==='O'){
      arc(w*.5,.5,w*.49,.518,0,pi*2,28)
    }else if(c==='T'){
      stem(w/2,false)
      slab(0,.922,w)
      for(const a of [0,w-.095])bar(a,.736,a+.095,.95)
    }else if(c==='L'||c==='E'){
      stem(.195)
      slab(.195,0,w-.195)
      segment([w-.173,.054],[w,.054],[w,.247],[w-.065,.247])
      if(c==='E'){
        slab(.195,.922,w-.204)
        slab(.228,.476,w-.383)
        bar(w-.097,.774,w-.009,.969);bar(w-.211,.38,w-.144,.666)
      }
    }else if(c==='R'||c==='B'){
      stem(.196)
      slab(.197,.922,.268);slab(.197,.467,.268)
      arc(.465,.732,.328,.268,-pi*.5,pi*.5,13,.87)
      if(c==='R'){
        segment([.706,0],[.915,0],[.558,.515],[.37,.515])
        slab(.717,0,.209)
      }else{
        arc(.465,.266,.37,.266,-pi*.5,pi*.5,13,.91)
        slab(.194,0,.277)
      }
    }else if(c==='I')stem(w/2)
    else if(c==='J'){
      bar(.326,.189,.511,.98)
      slab(.22,.922,.388)
      arc(.264,.19,.247,.224,pi,2*pi,14,.91)
    }else if(c==='A'){
      segment([.037,.03],[.159,.03],[.504,1.008],[.418,1.008])
      segment([.701,.03],[.91,.03],[.509,1.008],[.401,.964])
      slab(.169,.313,.497)
      slab(.008,0,.298);slab(.568,0,.381)
    }else if(c==='S'){
      // Two lobes taper into the diagonal waist.
      arc(.362,.743,.323,.27,.014,pi+.867,18,.904)
      segment([.197,.542],[.555,.353],[.626,.496],[.25,.68])
      arc(.363,.271,.347,.288,pi+.045,2*pi+.9,20,.927)
      bar(.594,.752,.682,.983);bar(.017,.028,.132,.269)
    }
    left+=w+spacing
  }
}
