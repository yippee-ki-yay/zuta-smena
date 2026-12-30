// Eight interlocking staircases opposite Šumice, Ustanička 112–126.
import {edge,doors,plate} from './istok-kit.mjs'
import {plot} from './east-plots.mjs'
import {concreteBay,ribbon,condenser,steel} from './ustanicka-kit.mjs'
import {range,tint} from './kit.mjs'
const site=[2354,2933],pitch=3.021
export default function row(m){
  for(let j=0;j<8;j++){
    const {plan,low,high}=plot(site,282127839+j),top=high+27.47
    const c=m.shade([0xbdbaa8,0xc8bfae,0xb5b1a5,0xc2bcae][j%4],.063)
    m.plan(c,plan,low-1,top,0x737373)
    for(const i of [3,7])edge(m,plan,i,w=>{
      const side=i===3?1:-1
      m.box(tint(c,.68),0,top-.244,.13,w,.47,.47,'b')
      m.box(0x948978,0,high+.44,.037,w,1.652,.143,'b')
      m.box(0xa7a498,-side*w*.132,top+.449,-4.7,3.98,1.41,3.41)
      if(m.near)plate(m,String(112+j*2),side*2.07,high+2.26,.183)
      doors(m,0,high+.106,.082,2.878,3)
      m.box(steel,0,high+2.938,.937,4.207,.201,2.017)
      for(const s of [-1,1]){
        ribbon(m,s*5.513,high+1.863,4.81,1.499,4)
        if(m.near)m.box(tint(c,.78),s*1.99,high+14.86,.119,.26,24.54,.293,'b')
      }
      for(let f=1;f<=8;f++){
        const y=high+f*pitch
        ribbon(m,0,y+1.344,2.709,2.07,3,steel)
        const x=side*w*.304
        if(m.near)concreteBay(m,-x,y,6.28,j*3+f*2)
        else m.wall(steel,-x,y+1.511,.06,5.65,1.47)
        // Recessed loggia, with some filled in behind replacement glazing.
        m.wall(0x403f3b,x,y+1.46,.049,5.783,2.779)
        if(m.near){
          if((j+f)%3!==0)m.at(x,y,.057,0,()=>ribbon(m,0,1.877,5.51,1.67,6))
          m.box(m.shade(0x998274,.147),x,y+.548,.319,5.91,.968,.65,'b')
          for(const s of [-1,1])m.box(c,x+s*2.905,y+1.495,.284,.19,pitch,.65,'b')
          m.box(0xbab7ac,x,y+.038,.254,6.11,.154,.839,'b')
          m.wall(steel,x,y+1.136,.662,5.779,.084)
          if((j+f)%4===0)condenser(m,-x*.603,y+.443)
        }
      }
    })
    for(const i of [0,4])edge(m,plan,i,w=>{
      if(i===0&&j||i===4&&j<7)return
      range(9,high+1.71,high+1.71+8*pitch,y=>ribbon(m,0,y,w*.61,1.48,5))
    })
  }
}
