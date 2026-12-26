import {icon} from './icons'
import {profileName} from './menu'
import './graphics-offer.css'

/** Asks a driver whose game crawls whether to go down to Low graphics. Nothing changes until they answer,
 * and the taxi can be driven with the question on the screen. */
export class GraphicsOffer{
  private root=document.createElement('div')
  private shown=false
  constructor(hud:HTMLElement,private answer:(low:boolean)=>void){
    this.root.id='graphicsOffer'
    this.root.setAttribute('role','status')
    hud.append(this.root)
  }
  show(on:boolean,quality:number){
    if(this.shown===on)return
    this.shown=on
    this.root.innerHTML=on?`<p><b>${icon('settings',19,2.2)}The game is running slowly</b>
      <span>Low graphics look simpler and are much easier on your computer.</span></p>
      <div><button type="button" class="yes">Switch to Low</button><button type="button">Keep ${profileName(quality)}</button></div>`:''
    this.root.querySelectorAll('button').forEach((button,i)=>button.addEventListener('click',()=>this.answer(i===0)))
  }
}
