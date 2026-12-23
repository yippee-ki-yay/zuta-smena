import type Hls from 'hls.js'
import { $, set } from './hud'
import { icon } from './icons'
import './radio.css'

const tape=['Most na Savi','Dorćol 7','Noćna vožnja'].map((name,i)=>({name,url:'./audio/tape-'+(i+1)+'.mp3'}))
const narodna=[
  {name:'Gagarinovo kolo',url:'./audio/narodna/gagarinovo-kolo.mp3'},
  {name:'Do zore na Savi',url:'./audio/narodna/do-zore-na-savi.mp3'},
  {name:'Žuti taksi',url:'./audio/narodna/zuti-taksi.mp3'}
]
type Track=typeof tape[number]
const rts=(id:number)=>'https://rtsradio-live.morescreens.com/RTS_2_00'+id+'/playlist.m3u8'
const hosted=import.meta.env.MODE==='patch'
const stations=hosted?[]:[
  {freq:'92.5',name:'Play Radio',url:'https://stream.playradio.rs:8443/play.mp3'},
  {freq:'95.3',name:'Radio Beograd 1',url:rts(1)},
  {freq:'97.6',name:'Beograd 2/3',url:rts(2)},
  {freq:'104.0',name:'Beograd 202',url:rts(4)}
]
const pad=(n:number)=>String(Math.floor(n)).padStart(2,'0')
const clock=(n:number)=>pad(n/60)+':'+pad(n%60)
const bind=(id:string,fn:()=>void)=>$(id).addEventListener('click',()=>{fn();$(id).blur()})
const volumeKey='beograd.stereo.level'

/** Narodna, tapes and FM have independent channel memory. The first power-up is local.
 * Live streams are only requested after selecting an FM preset. */
export class Radio {
  private audio?:HTMLAudioElement
  private hls?:Hls
  private playlist:Track[]=[]
  private band:'narodna'|'tape'|'fm'|'file'='narodna'
  private index={narodna:0,tape:0,fm:3,file:0}
  private active=false
  private paused=false
  private muted=false
  private attenuation=1
  private connecting=false
  private message=''
  private level=66
  private watchdog=0
  private position=0
  private previousDial=''
  private presets:HTMLButtonElement[]
  private get channels(){return this.band==='fm'?stations:this.band==='file'?this.playlist:this.band==='narodna'?narodna:tape}
  private get current(){return this.channels[this.index[this.band]]}
  private get live(){return this.band==='fm'}
  get powered(){return this.active}
  get mixLevel(){
    if(!this.active||this.paused||this.muted||this.connecting)return 0
    return this.audio?.volume??0
  }
  get open(){return !$('receiver').hidden}
  constructor(root:HTMLElement,private dial:(text:string,freq:number)=>void,
    private operate:(kind:'power'|'volume'|'tune',value:number)=>void=()=>{}){
    const player=document.createElement('section')
    player.id='receiver';player.hidden=true
    player.setAttribute('aria-label','Yugo car radio')
    player.innerHTML=`
      <div class="rx-strip">
        <div><b>YUGO</b> STEREO</div>
        <button id="rx-close" title="Close radio (V)" aria-label="Close radio">${icon('close',17)}</button>
      </div>
      <div class="rx-deck">
        <button id="rx-power" aria-label="Radio power" title="Power (K)">${icon('power',22,2.3)}</button>
        <div class="rx-display">
          <div><b id="rx-band"></b><span id="rx-status" role="status"></span><span id="rx-elapsed"></span></div>
          <strong id="rx-title"></strong>
          <div id="rx-dial"></div>
        </div>
      </div>
      <div class="rx-tune">
        <button id="rx-prev" title="Previous ([)" aria-label="Previous station or song">${icon('arrow',17,2.4)}</button>
        <button id="rx-next" title="Next (])" aria-label="Next station or song">${icon('arrow',17,2.4)}</button>
        <label for="rx-volume">VOL</label>
        <input id="rx-volume" type="range" min="0" max="100" step="1" aria-label="Radio volume"/>
        <output id="rx-level" for="rx-volume"></output>
      </div>
      <div class="rx-keys">
        <button id="rx-narodna" title="Serbian folk music">Narodna</button>
        <button id="rx-tape" title="Play original cassette">${icon('tape',17)} Tape</button>
        <button id="rx-file" title="Play audio files from this device">Load music</button>
        <input type="file" id="rx-load" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" multiple hidden>
      </div>
      <div class="rx-bandlabel">${hosted?'<b id="rx-list">Narodna</b> <span>Belgrade sessions</span>':'FM <span>Live from Belgrade</span>'}</div>
      <div class="rx-keys rx-presets">${hosted?narodna.map((s,i)=>`<button id="rx-local-${i}" title="${s.name}">${s.name}</button>`).join(''):stations.map((s,i)=>`<button id="rx-fm-${i}" title="${s.name} · ${s.freq} FM" aria-label="${s.name}, ${s.freq} FM">${s.freq}</button>`).join('')}</div>
    `
    root.append(player)
    const playing=document.createElement('button')
    playing.id='playing';playing.hidden=true
    playing.title='Car radio (V)'
    playing.innerHTML=`<span id="rx-symbol"></span><span id="rx-label"></span>`
    root.append(playing)
    $('radio').setAttribute('aria-controls','receiver')
    $('radio').setAttribute('aria-expanded','false')
    bind('playing',()=>this.togglePanel())
    bind('rx-close',()=>this.close())
    bind('rx-power',()=>this.power())
    bind('rx-prev',()=>this.tune(-1))
    bind('rx-next',()=>this.tune(1))
    bind('rx-narodna',()=>this.choose('narodna',this.index.narodna))
    bind('rx-tape',()=>this.choose('tape',this.index.tape))
    const file=$<HTMLInputElement>('rx-load')
    bind('rx-file',()=>{
      if(this.playlist.length&&this.band!=='file')this.choose('file',this.index.file)
      else file.click()
    })
    file.addEventListener('change',()=>{
      if(!file.files?.length)return
      const list=Array.from(file.files).map(f=>({name:f.name.replace(/\.[a-z0-9]+$/i,''),url:URL.createObjectURL(f)}))
      this.playlist.forEach(f=>URL.revokeObjectURL(f.url))
      this.playlist=list
      file.value=''
      this.choose('file',0)
    })
    this.presets=hosted?narodna.map((_s,i)=>{
      const id='rx-local-'+i
      bind(id,()=>this.choose(this.band==='tape'?'tape':'narodna',i))
      return $<HTMLButtonElement>(id)
    }):stations.map((_s,i)=>{
      const id='rx-fm-'+i
      bind(id,()=>this.choose('fm',i))
      return $<HTMLButtonElement>(id)
    })
    const volume=$<HTMLInputElement>('rx-volume')
    try{
      const saved=localStorage.getItem(volumeKey)
      if(saved&&+saved>=0&&+saved<=100)this.level=+saved
    }catch{/* storage may be disabled */}
    volume.value=String(this.level)
    volume.addEventListener('input',()=>{
      this.level=Number(volume.value)
      this.operate('volume',this.level/100)
      this.gain()
    })
    volume.addEventListener('change',()=>{
      try{localStorage.setItem(volumeKey,volume.value)}catch{/* optional */}
      volume.blur()
    })
    volume.addEventListener('pointerup',()=>volume.blur())
    document.addEventListener('pointerdown',e=>{
      if(this.open&&e.target instanceof Node&&!player.contains(e.target)&&!$('radio').contains(e.target))this.close()
    })
    this.gain()
    this.paint()
  }
  close(){
    $('receiver').hidden=true
    $('radio').setAttribute('aria-expanded','false')
    this.paint()
  }
  togglePanel(){
    if(this.open)this.close()
    else{
      $('receiver').hidden=false
      $('radio').setAttribute('aria-expanded','true')
      this.paint()
    }
  }
  setMuted(value:boolean){
    this.muted=value
    this.gain()
    this.paint()
  }
  speech(speaking:boolean,dt:number){
    const target=speaking?.31:1
    if(!this.audio||!this.active){this.attenuation=target;return}
    if(this.attenuation===target)return
    this.attenuation+=(target-this.attenuation)*(1-Math.exp(-dt*(speaking?19:4)))
    if(Math.abs(this.attenuation-target)<.003)this.attenuation=target
    this.audio.volume=this.attenuation*(this.level/100)**1.55
  }
  private gain(){
    if(this.audio){
      this.audio.muted=this.muted
      this.audio.volume=this.attenuation*(this.level/100)**1.55
    }
    set('rx-level',String(this.level))
    $('rx-volume').style.setProperty('--vol',this.level+'%')
  }
  adjust(step:number){
    this.level=Math.min(100,Math.max(0,this.level+step*4))
    this.operate('volume',this.level*.01)
    this.gain()
    const control=$<HTMLInputElement>('rx-volume')
    control.value=String(this.level)
    try{localStorage.setItem(volumeKey,control.value)}catch{/* optional */}
    this.paint()
  }
  power(){
    this.operate('power',this.active?0:Math.max(.01,this.level/100))
    if(!this.active){this.choose(this.band,this.index[this.band],false);return}
    this.active=false;this.message=''
    this.disconnect()
    this.paint()
  }
  tune(step:number,gesture=true){
    if(gesture)this.operate('tune',step)
    const n=this.channels.length
    this.choose(this.band,(this.index[this.band]+step+n)%n,false)
  }
  pause(value:boolean){
    if(value===this.paused)return
    this.paused=value
    if(value)this.close()
    if(!this.active)return
    if(value)this.disconnect()
    else this.play()
    this.paint()
  }
  private choose(band:typeof this.band,index:number,gesture=true){
    if(gesture)this.operate('tune',index<this.index[band]?-1:1)
    const changed=band!==this.band||index!==this.index[band]
    this.disconnect()
    if(changed)this.position=0
    this.band=band;this.index[band]=index
    this.message='';this.active=true
    if(!this.paused)this.play()
    this.paint()
  }
  private disconnect(){
    const m=this.audio
    this.audio=undefined
    clearTimeout(this.watchdog)
    this.connecting=false
    this.hls?.destroy()
    this.hls=undefined
    if(!m)return
    if(!this.live&&!m.ended&&m.currentTime>0)this.position=m.currentTime
    m.pause()
    m.removeAttribute('src')
    m.load()
    m.remove()
  }
  private watch(m:HTMLAudioElement) {
    if(this.audio!==m)return
    this.connecting=true
    clearTimeout(this.watchdog)
    this.watchdog=window.setTimeout(()=>this.fail(m),this.live?17500:8500)
    this.paint()
  }
  private fail(m:HTMLAudioElement,blocked=false){
    if(this.audio!==m)return
    this.active=false
    this.message=blocked?'Tap power':this.live?'No signal':this.band==='file'?'File error':this.band==='narodna'?'Track error':'Tape error'
    this.disconnect()
    this.paint()
  }
  private play(){
    const m=this.audio=new Audio()
    m.id='rx-stream'
    m.preload='auto'
    $('receiver').append(m)
    this.gain()
    const start=()=>{if(this.audio===m)m.play().catch(e=>this.fail(m,e.name==='NotAllowedError'))}
    this.watch(m)
    m.addEventListener('error',()=>this.fail(m))
    m.addEventListener('waiting',()=>this.watch(m))
    m.addEventListener('playing',()=>{
      if(this.audio!==m)return
      this.connecting=false;clearTimeout(this.watchdog);this.paint()
    })
    m.addEventListener('ended',()=>{
      if(this.audio!==m)return
      this.position=0
      if(this.live)this.fail(m)
      else this.tune(1,false)
    })
    m.addEventListener('timeupdate',()=>{if(this.audio===m&&this.open)this.time()})
    const url=this.current.url
    if(!hosted&&url.endsWith('.m3u8')&&!m.canPlayType('application/vnd.apple.mpegurl')){
      import('hls.js/light').then(({default:Hls})=>{
        if(this.audio!==m)return
        if(!Hls.isSupported()){this.fail(m);return}
        const hls=this.hls=new Hls({maxBufferLength:19,backBufferLength:0,enableWorker:false})
        hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)this.fail(m)})
        hls.on(Hls.Events.MANIFEST_PARSED,start)
        hls.loadSource(url)
        hls.attachMedia(m)
      }).catch(()=>this.fail(m))
    }else{
      m.src=url
      if(!this.live&&this.position>0)m.currentTime=this.position
      start()
    }
  }
  private time(){
    const m=this.audio
    const v=(m?.currentTime||this.position)
    const freq=this.live?stations[this.index.fm].freq:'0'
    set('rx-elapsed',this.live?freq+' MHz':clock(v))
    const fraction=this.live?(Number(freq)-87.5)/20.5:v/(m?.duration||1)
    $('rx-dial').style.setProperty('--tune',Math.min(100,fraction*100)+'%')
  }
  private paint(){
    const n=this.index[this.band]
    const label=this.current.name
    const band=this.live?'FM':(this.band==='file'?'AUX ':this.band==='narodna'?'NARODNA ':'TAPE ')+pad(n+1)
    const note=this.message||(!this.active?'Off':this.muted?'Muted':this.paused?'Paused':this.connecting?'Tuning…':this.live?'Live':'Playing')
    const dial=this.active?(this.live?'FM '+stations[n].freq:this.band==='narodna'?'NAR '+pad(n+1)+' '+label:band+' '+label.slice(0,11)):''
    if(dial!==this.previousDial){
      this.dial(dial,this.live?(+stations[n].freq-87.5)/20.5:(n+1)/(this.channels.length+1))
      this.previousDial=dial
    }
    $('playing').hidden=this.open||(!this.active&&!this.message)
    $('rx-symbol').innerHTML=icon(this.live||this.band==='narodna'?'radio':'tape',17)
    set('rx-label',this.message||this.connecting||this.muted?note+' · '+label:label)
    $('receiver').classList.toggle('on',this.active)
    $('radio').classList.toggle('on',this.active)
    $('rx-power').setAttribute('aria-pressed',String(this.active))
    $('rx-narodna').setAttribute('aria-pressed',String(this.band==='narodna'))
    $('rx-tape').setAttribute('aria-pressed',String(this.band==='tape'))
    $('rx-file').setAttribute('aria-pressed',String(this.band==='file'))
    set('rx-file',this.band==='file'?'Change music':this.playlist.length?'My music':'Load music')
    if(hosted)set('rx-list',this.band==='tape'?'Cassettes':'Narodna')
    this.presets.forEach((el,i)=>{
      if(hosted){
        const name=(this.band==='tape'?tape:narodna)[i].name
        if(el.title!==name)el.textContent=el.title=name
      }
      el.setAttribute('aria-pressed',String((hosted?this.band!=='file':this.live)&&n===i))
    })
    set('rx-band',band);set('rx-title',label);set('rx-status',note)
    this.time()
  }
}
