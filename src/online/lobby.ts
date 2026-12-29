import './online.css'

export class Lobby{
  private dialog=document.createElement('dialog')
  constructor(private play:(room:string,name:string)=>void){
    const box=this.dialog
    box.id='lobby'
    box.innerHTML=`<form>
      <h2>Drive together</h2>
      <label>Driver name<input name="driver" required maxlength="18" autocomplete="nickname"></label>
      <label>Room code<input name="room" required maxlength="24" autocapitalize="off" spellcheck="false"></label>
      <p>Use the same code to meet on the city map. An empty room opens automatically. Your shift and earnings stay yours.</p>
      <output role="alert"></output>
      <div><button type="button">Cancel</button><button type="submit">Join shift</button></div>
    </form>`
    document.body.append(box)
    const form=box.querySelector('form')!,[driver,room]=box.querySelectorAll('input')
    driver.value='Taxi '+Math.floor(1000+Math.random()*9000)
    try{driver.value=localStorage.getItem('bg45.driver')||driver.value}catch{}
    room.value='beograd'
    box.onkeydown=e=>e.stopPropagation()
    box.querySelector('button')!.onclick=()=>box.close()
    form.onsubmit=e=>{
      e.preventDefault()
      const name=driver.value.trim(),code=room.value.trim().toLowerCase()
      if(!/^[-\p{L}\p{N} _]{1,18}$/u.test(name)||!/^[a-z0-9_-]{1,24}$/.test(code)){
        box.querySelector('output')!.textContent='Use letters, numbers, - or _. Room codes use A–Z without spaces.'
        return
      }
      try{localStorage.setItem('bg45.driver',name)}catch{}
      box.close();this.play(code,name)
    }
  }
  open(){this.dialog.showModal()}
}
