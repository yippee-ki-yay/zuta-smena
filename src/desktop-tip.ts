import {handheld} from './device'
import {icon} from './icons'
import './desktop-tip.css'

const key='bg45.desktopTip'

/** On a phone or tablet, say once that the game plays best on a computer. The city
 * goes on loading behind it. Resolves when the player has read it, at once anywhere else. */
export function desktopTip():Promise<void>{
  let seen=false
  try{seen=!!localStorage.getItem(key)}catch{}
  if(!handheld||seen)return Promise.resolve()
  const root=document.createElement('div')
  root.id='desktopTip'
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','desktopTipTitle')
  root.innerHTML=`<div><h2 id="desktopTipTitle">${icon('computer',30,2)}Best on a computer</h2>
    <p>Žuta Smena is a big 3D city made for a keyboard and a large screen. For the full game, open this page on your computer.</p>
    <p>You can play here too, with touch controls and simpler graphics. Turn your phone sideways for a wider view.</p>
    <button type="button">Play here anyway</button></div>`
  document.body.append(root)
  const button=root.querySelector('button')!
  button.focus({preventScroll:true})
  return new Promise(done=>{
    button.onclick=()=>{
      try{localStorage.setItem(key,'1')}catch{}
      root.remove();done()
    }
  })
}
