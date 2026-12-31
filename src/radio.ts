import type Hls from 'hls.js'
import { $, set } from './hud'
import { icon } from './icons'
import { Presenter, hasHosts } from './dj'
import {season} from './winter/season'
import './radio.css'

const tape=['Most na Savi','Dorćol 7','Noćna vožnja'].map((name,i)=>({name,url:'./audio/tape-'+(i+1)+'.mp3'}))
// The newest songs open each station.
const narodna=[
  {name:'Majstor Žika',url:'./audio/radio/folk/zika.mp3'},
  {name:'Inspektorov bećarac',url:'./audio/radio/folk/becarac.mp3'},
  {name:'Pismo iz Beča',url:'./audio/radio/folk/pismo.mp3'},
  {name:'Poslednja tura',url:'./audio/radio/folk/tura.mp3'},
  {name:'Gagarinovo kolo',url:'./audio/narodna/gagarinovo-kolo.mp3'},
  {name:'Do zore na Savi',url:'./audio/narodna/do-zore-na-savi.mp3'},
  {name:'Žuti taksi',url:'./audio/narodna/zuti-taksi.mp3'},
  {name:'Drumovi bez tabli',url:'./audio/radio/folk/drumovi.mp3'},
  {name:'Kum na saslušanju',url:'./audio/radio/folk/kum.mp3'},
  {name:'Svadba pod istragom',url:'./audio/radio/folk/svadba.mp3'},
  {name:'Crna limuzina',url:'./audio/radio/folk/limuzina.mp3'},
  {name:'Povratak u varoš',url:'./audio/radio/folk/povratak.mp3'},
  {name:'Zlatni zub',url:'./audio/radio/folk/zlatni-zub.mp3'},
  {name:'Harmonikaš ćuti',url:'./audio/radio/folk/harmonikas.mp3'}
]
const turbo=[
  {name:'Prati onaj auto',url:'./audio/radio/turbo/prati.mp3'},
  {name:'Svrha uplate',url:'./audio/radio/turbo/uplata.mp3'},
  {name:'Odbijena',url:'./audio/radio/turbo/odbijena.mp3'},
  {name:'Nisi na spisku',url:'./audio/radio/turbo/spisak.mp3'},
  {name:'Dok grad spava',url:'./audio/radio/turbo/dzip.mp3'},
  {name:'Nedostupan',url:'./audio/radio/turbo/nedostupan.mp3'},
  {name:'Kraljica splava',url:'./audio/radio/turbo/kraljica.mp3'},
  {name:'Lažno ime',url:'./audio/radio/turbo/lazno-ime.mp3'},
  {name:'Razglednica s mora',url:'./audio/radio/turbo/razglednica.mp3'},
  {name:'Tetovaža',url:'./audio/radio/turbo/tetovaza.mp3'},
  {name:'Sve na crveno',url:'./audio/radio/turbo/crveno.mp3'}
]
const rap=[
  {name:'Žuti jugo',url:'./audio/radio/rap/jugo.mp3'},
  {name:'Kućni savet',url:'./audio/radio/rap/savet.mp3'},
  {name:'Dostava',url:'./audio/radio/rap/dostava.mp3'},
  {name:'Ništa nisam video',url:'./audio/radio/rap/svedok.mp3'},
  {name:'Između blokova',url:'./audio/radio/rap/blokovi.mp3'},
  {name:'Poternica',url:'./audio/radio/rap/poternica.mp3'},
  {name:'Čist posao',url:'./audio/radio/rap/cist-posao.mp3'},
  // Its own title, Noćna vožnja, is already on the cassette.
  {name:'Treća smena',url:'./audio/radio/rap/nocna-voznja.mp3'},
  {name:'Dva brata',url:'./audio/radio/rap/dva-brata.mp3'},
  {name:'Baka sa prozora',url:'./audio/radio/rap/baka.mp3'},
  {name:'Po propisima',url:'./audio/radio/rap/propisi.mp3'}
]
// Songs older than any copyright, arranged and synthesized for the game.
const praznik=[
  {name:'Zvončići',url:'./audio/winter/zvoncici.mp3'},
  {name:'Tiha noć',url:'./audio/winter/tiha-noc.mp3'},
  {name:'Okitimo dvor',url:'./audio/winter/okitimo-dvor.mp3'}
]
type Track=typeof tape[number]
/** Bands served with the game, and how each reads in the panel and on the dashboard. */
const local={
  narodna:{tracks:narodna,name:'Narodna',dial:'NAR'},
  turbo:{tracks:turbo,name:'Turbo',dial:'TUR'},
  rap:{tracks:rap,name:'Rap',dial:'RAP'},
  tape:{tracks:tape,name:'Tape',dial:'TAPE'},
  praznik:{tracks:praznik,name:'Božić',dial:'BOŽ'}
}
type Local=keyof typeof local
const isLocal=(band:string):band is Local=>band in local
const rts=(id:number)=>'https://rtsradio-live.morescreens.com/RTS_2_00'+id+'/playlist.m3u8'
const hosted=import.meta.env.MODE==='patch'
const stations=hosted?[]:[
  {freq:'92.5',name:'Play Radio',url:'https://stream.playradio.rs:8443/play.mp3'},
  {freq:'95.3',name:'Radio Beograd 1',url:rts(1)},
  {freq:'97.6',name:'Beograd 2/3',url:rts(2)},
  {freq:'104.0',name:'Beograd 202',url:rts(4)}
]
const pad=(n:number)=>String(n).padStart(2,'0')
const bind=(id:string,fn:()=>void)=>$(id).addEventListener('click',()=>{fn();$(id).blur()})
const volumeKey='beograd.stereo.level'

/** Every station, the tapes and FM have independent channel memory. The radio is on from the start,
 * tuned to Turbo, and the first song loads when the driver takes the wheel.
 * Live streams are only requested after selecting an FM preset. */
export class Radio {
  private audio?:HTMLAudioElement
  private hls?:Hls
  private playlist:Track[]=[]
  private band:Local|'fm'|'file'='turbo'
  private index={narodna:0,turbo:0,rap:0,tape:0,praznik:0,fm:3,file:0}
  private active=true
  private paused=true
  private muted=false
  private attenuation=1
  /** The song sits under a host who talks over it. */
  private duck=1
  private presenter=new Presenter()
  private host?:HTMLAudioElement
  /** Banter playing in place of a song. The song it leads into is already selected. */
  private banter?:string
  private follows=false
  /** The song the radio came on with. It starts at full level, with no host over it. */
  private first?:HTMLAudioElement
  private connecting=false
  private message=''
  private level=66
  private watchdog=0
  private position=0
  private previousDial=''
  private get channels(){return this.band==='fm'?stations:this.band==='file'?this.playlist:local[this.band].tracks}
  private get current(){return this.channels[this.index[this.band]]}
  private get live(){return this.band==='fm'}
  get powered(){return this.active}
  get mixLevel(){
    if(!this.active||this.paused||this.muted||this.connecting)return 0
    return Math.max(this.audio?.volume??0,this.host?.volume??0)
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
        <button id="rx-close" title="Close (V)" aria-label="Close radio">${icon('close',17)}</button>
      </div>
      <div class="rx-display">
        <div><b id="rx-band"></b><span id="rx-status" role="status"></span></div>
        <strong id="rx-title"></strong>
        <div id="rx-dial"></div>
      </div>
      <div class="rx-tune">
        <button id="rx-prev" title="Previous ([)" aria-label="Previous station or song">${icon('arrow',21,2.4)}</button>
        <button id="rx-power" aria-label="Radio power" title="On or off (K)">${icon('power',24,2.3)}</button>
        <button id="rx-next" title="Next (])" aria-label="Next station or song">${icon('arrow',21,2.4)}</button>
      </div>
      <div class="rx-keys" role="group" aria-label="Stations">
        ${Object.entries(local).map(([band,b])=>`<button id="rx-${band}">${b.name}</button>`).join('')}
      </div>
      <label class="rx-level">${icon('sound',18)}<input id="rx-volume" type="range" min="0" max="100" step="1" aria-label="Radio volume"/></label>
      <details class="rx-more"><summary>${hosted?'Your music':'Your music &amp; live FM'}</summary>
        <div class="rx-keys">
          <button id="rx-file" title="Play audio files from this device">Load music</button>
          <input type="file" id="rx-load" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" multiple hidden>
          ${stations.map((s,i)=>`<button id="rx-fm-${i}" title="${s.name}, live over the internet" aria-label="${s.name}, ${s.freq} FM">${s.freq}</button>`).join('')}
        </div>
      </details>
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
    for(const band of Object.keys(local) as Local[])bind('rx-'+band,()=>this.choose(band,this.index[band]))
    stations.forEach((_,i)=>bind('rx-fm-'+i,()=>this.choose('fm',i)))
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
    const more=player.querySelector('summary')!
    more.addEventListener('click',()=>more.blur())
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
  /** Reaching for the radio switches it on, so opening the panel is enough to hear music. */
  togglePanel(){
    if(this.open)this.close()
    else{
      if(!this.active)this.power()
      $('receiver').hidden=false
      $('radio').setAttribute('aria-expanded','true')
      this.paint()
    }
  }
  /** The Christmas station is on the air for the season only. */
  season(){
    if(!season.on&&this.band==='praznik'){
      this.band='turbo';this.position=0
      if(this.active&&!this.paused){this.disconnect();this.play()}
    }
    this.paint()
  }
  setMuted(value:boolean){
    this.muted=value
    this.gain()
    this.paint()
  }
  speech(speaking:boolean,dt:number){
    const target=speaking?.31:1,under=this.host?.3:1
    if(!this.audio||!this.active){this.attenuation=target;return}
    if(this.attenuation===target&&this.duck===under)return
    const ease=(from:number,to:number)=>{
      const next=from+(to-from)*(1-Math.exp(-dt*(to<from?19:4)))
      return Math.abs(next-to)<.003?to:next
    }
    this.attenuation=ease(this.attenuation,target)
    this.duck=ease(this.duck,under)
    this.mix()
  }
  private mix(){
    const volume=this.attenuation*(this.level/100)**1.55
    if(this.audio){this.audio.muted=this.muted;this.audio.volume=volume*this.duck}
    if(this.host){this.host.muted=this.muted;this.host.volume=volume}
  }
  private gain(){
    this.mix()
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
    if(!this.active){this.choose(this.band,this.index[this.band],false);this.first=this.audio;return}
    this.active=false;this.message=''
    this.disconnect()
    this.paint()
  }
  tune(step:number,gesture=true){
    if(gesture)this.operate('tune',step)
    // Forward during banter goes to the song it was leading into.
    if(this.banter&&step>0)step=0
    const n=this.channels.length
    this.choose(this.band,(this.index[this.band]+step+n)%n,false)
  }
  pause(value:boolean){
    if(value===this.paused)return
    this.paused=value
    if(value)this.close()
    if(!this.active)return
    if(value)this.disconnect()
    else{this.play();this.first??=this.audio}
    this.paint()
  }
  private choose(band:typeof this.band,index:number,gesture=true){
    if(gesture)this.operate('tune',index<this.index[band]?-1:1)
    const changed=band!==this.band||index!==this.index[band]
    this.disconnect()
    if(changed||this.banter)this.position=0
    this.banter=undefined;this.follows=false
    this.band=band;this.index[band]=index
    this.message='';this.active=true
    if(!this.paused)this.play()
    this.paint()
  }
  /** A song ran out: hand over to the hosts, then to the next one. */
  private advance(){
    if(!hasHosts(this.band)){this.tune(1,false);return}
    const band=this.band
    this.disconnect()
    if(this.banter){this.banter=undefined;this.follows=true}
    else{
      this.index[band]=(this.index[band]+1)%this.channels.length
      this.banter=this.presenter.talk(band,season.on)
    }
    this.position=0
    this.play()
    this.paint()
  }
  private introduce(song:HTMLAudioElement){
    if(song===this.first||this.banter||this.host||!hasHosts(this.band)||song.currentTime>1.5)return
    const url=this.presenter.opening(this.band,this.current.url,this.follows)
    this.follows=false
    if(!url)return
    const voice=this.host=new Audio(url)
    const done=()=>{if(this.host===voice)this.host=undefined}
    voice.addEventListener('ended',done)
    voice.addEventListener('error',done)
    // Down before the first word. speech() brings the song back up afterwards.
    this.duck=.3
    this.mix()
    voice.play().catch(done)
  }
  private disconnect(){
    this.host?.pause()
    this.host=undefined
    this.duck=1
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
    // A missing clip should never take the station off the air.
    if(this.banter&&!blocked){this.advance();return}
    this.active=false
    this.message=blocked?'Press power':this.live?'No signal':this.band==='file'?'File error':this.band==='tape'?'Tape error':'Track error'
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
      this.introduce(m)
    })
    m.addEventListener('ended',()=>{
      if(this.audio!==m)return
      this.position=0
      if(this.live)this.fail(m)
      else this.advance()
    })
    m.addEventListener('timeupdate',()=>{if(this.audio===m&&this.open)this.time()})
    const url=this.banter??this.current.url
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
    const fraction=this.live?(+stations[this.index.fm].freq-87.5)/20.5:(m?.currentTime||this.position)/(m?.duration||1)
    $('rx-dial').style.setProperty('--tune',Math.min(100,fraction*100)+'%')
  }
  private paint(){
    const n=this.index[this.band]
    const label=this.banter?.includes('/winter/')?'Srećni praznici':this.banter&&hasHosts(this.band)?this.presenter.title(this.band,this.banter):this.current.name
    $('rx-praznik').hidden=!season.on
    const band=this.live?'FM '+stations[n].freq:isLocal(this.band)?local[this.band].name:'My music'
    const note=this.message||(!this.active?'Off':this.muted?'Muted':this.paused?'Paused':this.connecting?'Tuning…':this.live?'Live':this.banter?'On air':'Playing')
    const dial=this.active?(this.live?'FM '+stations[n].freq:isLocal(this.band)&&this.band!=='tape'?local[this.band].dial+' '+pad(n+1)+' '+label:(this.band==='tape'?'TAPE ':'AUX ')+pad(n+1)+' '+label.slice(0,11)):''
    if(dial!==this.previousDial){
      this.dial(dial,this.live?(+stations[n].freq-87.5)/20.5:(n+1)/(this.channels.length+1))
      this.previousDial=dial
    }
    $('playing').hidden=this.open||(!this.active&&!this.message)
    $('rx-symbol').innerHTML=icon(this.band==='tape'||this.band==='file'?'tape':'radio',17)
    set('rx-label',this.message||this.connecting||this.muted?note+' · '+label:label)
    $('receiver').classList.toggle('on',this.active)
    $('radio').classList.toggle('on',this.active)
    $('rx-power').setAttribute('aria-pressed',String(this.active))
    for(const band of Object.keys(local))$('rx-'+band).setAttribute('aria-pressed',String(this.band===band))
    $('rx-file').setAttribute('aria-pressed',String(this.band==='file'))
    set('rx-file',this.band==='file'?'Change music':this.playlist.length?'My music':'Load music')
    stations.forEach((_,i)=>$('rx-fm-'+i).setAttribute('aria-pressed',String(this.live&&n===i)))
    set('rx-band',band);set('rx-title',label);set('rx-status',note)
    this.time()
  }
}
