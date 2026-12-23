import {level} from './istok-kit.mjs'
import {display as vitrine,range,ledge,metal,milk,tint,ink} from './dusan-kit.mjs'

// Pavement on a falling grade. Independently sample all four corner heights
// on both sides of the street. The road mesh provides the original kerbs.
export function slabs(m,site,start,end,faceA,faceB,edgeA,edgeB){
  if(!m.near)return
  const along=Math.ceil((end-start)/.88),deep=Math.ceil(Math.abs(faceA-edgeA)/.75)
  const s=Math.sign(faceA)
  const p=(u,t)=>{
    const f=(u-start)/(end-start),e=edgeA+f*(edgeB-edgeA)+s*.139
    const v=e+(faceA+(faceB-faceA)*f-e)*t
    return [u,level(m,site,u,v)+.045,v]
  }
  m.at(-194.6-site[0],0,-1299.1-site[1],-.8114,()=>{
    for(let i=0;i<along;i++)for(let j=0;j<deep;j++){
      const x=start+i*(end-start)/along+.009,r=start+(i+1)*(end-start)/along-.009
      const l=(j+.013)/deep,b=(j+.987)/deep
      const q=[p(x,l),p(x,b),p(r,b),p(r,l)]
      m.face(m.shade(j===0?0x999992:j===deep-1?0xa9a59e:0xb9b6b0,.06),...(s<0?q.reverse():q))
    }
  })
}

// Each vitrine is level while the road falls 9 m across this strip.
// Return the plinth and the recessed door step down to the lower pavement.
export function display(m,x,b,z,w,h,opts={}){
  if(m.near){
    ledge(m,0x928c7e,x,b-.354,z+.052,w+.029,.716,.329)
    const {door=-1,bays=3}=opts
    if(door!==-1)ledge(m,0x77756b,x+w*((door+.5)/bays-.5),b-.219,z+.052,w/bays+.087,.421,.435)
  }
  vitrine(m,x,b,z,w,h,opts)
}

// Timber doors, posted hours, old transom, stone sill.
export function entry(m,x,b,w,h,wood=0x504037,z=.047){
  ledge(m,wood,x,b+h/2,z,w,h,.126)
  if(!m.near)return
  const y=b+h-.32
  m.reflect(()=>m.wall(0x49575b,x,y,z+.144,w-.156,.456))
  for(const s of [-1,1]){
    const u=x+w*.231*s,glass=h-1.482
    m.wall(tint(wood,1.32),u,b+(h-.625)/2,z+.148,w*.433,h-.734)
    m.reflect(()=>m.wall(0x414a4d,u,b+.739+glass/2,z+.157,w*.346,glass))
    m.wall(tint(wood,.86),u,b+.433,z+.161,w*.312,.434)
    m.box(0xb79a61,x+s*w*.049,b+1.133,z+.192,.036,.35,.059,'b')
  }
  ledge(m,0x9d9b8f,x,b-.162,z,w+.136,.526,.379)
}

export function stripe(m,x,y,z,w,d,c,border,words='',shade=milk){
  const h=d*.318,f=z+d
  if(!m.near){
    m.wall(c,x,y-h*.5,f,w,h+.239)
    return
  }
  const n=border?Math.ceil(w/.258):1
  for(let i=0;i<n;i++){
    const l=x-w/2+i*w/n,r=l+w/n,co=i%2===0?c:border
    m.face(co,[l,y,z],[l,y-h,f],[r,y-h,f],[r,y,z])
    m.wall(co,(l+r)/2,y-h-.119,f,w/n,.238)
  }
  for(const s of [-1,1]){
    const u=x+s*(w/2-.056)
    m.rod(metal,[u,y,z],[u,y-h,f-.028],.038,4)
    m.rod(metal,[u,y-h-.27,z],[u,y-h,f-.028],.036,4)
  }
  m.box(tint(c,.75),x,y-h-.22,f-.039,w,.048,.061)
  if(words)ink(m,words,x,y-h-.105,f+.022,w*.89,.134,shade,{lit:false})
}

// Stepped rows of cut-glass perfume flacons with oxide-gold caps.
export function scents(m,colors,columns=11,rows=4,frame=0x966536){
  return (x,b,z,w,h)=>{
    const span=w-.173,p=span/columns,s=Math.min(h/(rows+1),.34)
    for(let j=0;j<rows;j++){
      const y=b+.342+s*j,d=z+.021
      m.wall(frame,x,y,d,span,.052)
      m.lit(()=>m.wall(0xd8b374,x,y-.034,d,span,.015))
      range(columns,x-(span-p)/2,x+(span-p)/2,(u,i)=>{
        const h=s*(.429+.266*m.random()),w=Math.min(.126,p*.731)
        const color=colors[(i+3*j)%colors.length]
        m.wall(color,u,y+h/2+.026,d+.009,w,h)
        m.wall(0xeee9d8,u,y+h*.475+.013,d+.018,w*.784,h*.33)
        m.wall(0xd3d6cb,u-w*.392,y+h*.687,d+.02,.012,h*.491)
        m.wall(i%2===0?0xc6ab6d:0x2e2b26,u,y+h+.049,d+.011,w*.485,.049)
      })
    }
  }
}

// Tall sculptural displays of evening dresses behind the glass.
export function gowns(m,colors){
  return (x,b,z,w,h)=>{
    const n=colors.length
    for(let i=0;i<n;i++){
      const u=x+((i+.5)/n-.5)*w,y=b+h*.329,c=colors[i]
      const form=0xd8c8b0
      m.wall(0x8c7557,u,(y+b)*.5,z+.012,.029,y-b)
      m.wall(0xb09a71,u,b+.049,z+.023,.336,.045)
      m.wall(form,u,y+.936,z+.018,.103,.198)
      m.wall(0xb2956c,u,y+1.026,z+.033,.138,.045)
      const p=(v,k,d=.049)=>[u+v,y+k,z+d]
      const hem=i%3===1?-.113:-.393
      m.face(c,p(-.158,.473),p(.158,.473),p(.231,.877),p(-.231,.877))
      m.tri(form,p(-.122,.877,.061),p(.001,.673,.061),p(.118,.877,.061))
      m.face(c,p(-.338,hem),p(.338,hem),p(.159,.493),p(-.159,.493))
      for(const s of [-1,1]){
        if(i%3!==2){
          const k=p(.174*s,.858),v=p(.249*s,.819),r=p(.337*s,.493),f=p(.273*s,.463)
          m.face(tint(c,.842),...(s<0?[k,v,r,f]:[f,r,v,k]))
        }
        const k=p(.039*s,hem,.061),v=p(.193*s,hem,.061),r=p(.107*s,.465,.061),f=p(.082*s,.465,.061)
        m.face(tint(c,.714),...(s>0?[k,v,r,f]:[f,r,v,k]))
      }
      m.wall(0xbe955d,u,y+.486,z+.071,.324,.039)
    }
  }
}
