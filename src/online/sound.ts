import {recordings} from './speech'
import {sharedTracks} from '../radio'
import {F,L} from './protocol'

// Share the listener's exterior bus, including cabin insulation, pause and mute.
export class PassingTaxi{
  private pan:StereoPannerNode
  private engine:OscillatorNode
  private motor:GainNode
  private horn:OscillatorNode
  private level:GainNode
  private music:GainNode
  private radio?:HTMLAudioElement
  private voice?:HTMLAudioElement
  private speech:GainNode
  private speaking=0
  private song=0
  private check=0
  constructor(bus:AudioNode){
    const c=bus.context
    this.pan=c.createStereoPanner();this.pan.connect(bus)
    this.motor=c.createGain();this.motor.gain.value=0
    const exhaust=c.createBiquadFilter();exhaust.frequency.value=245
    this.engine=c.createOscillator();this.engine.type='sawtooth'
    this.engine.connect(exhaust).connect(this.motor).connect(this.pan);this.engine.start()
    this.horn=c.createOscillator();this.horn.type='triangle';this.horn.frequency.value=357
    this.level=c.createGain();this.level.gain.value=0
    this.horn.connect(this.level).connect(this.pan);this.horn.start()
    const door=c.createBiquadFilter();door.frequency.value=580;door.Q.value=.55
    this.music=c.createGain();this.music.gain.value=0
    this.music.connect(door).connect(this.pan)
    // Keep consonants audible through the glass. Music stays behind the voice.
    const window=c.createBiquadFilter();window.frequency.value=3500;window.Q.value=.55
    this.speech=c.createGain();this.speech.gain.value=0
    this.speech.connect(window).connect(this.pan)
  }
  update(a:Float32Array,d:number,pan:number,doppler:number,age:number,radioSlot:boolean,voices:boolean){
    const c=this.pan.context as AudioContext,t=c.currentTime
    this.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan)),t,.025)
    this.engine.frequency.setTargetAtTime(Math.max(24,a[F.rpm]/30)*doppler,t,.04)
    this.motor.gain.setTargetAtTime(a[F.rpm]?(.045+a[F.rpm]*.000009)/(1+(d/10)**2):0,t,.05)
    this.level.gain.setTargetAtTime(a[F.flags]&L.horn?.19/(1+(d/21)**2):0,t,.01)
    const song=radioSlot&&d<25?a[F.track]:0,track=sharedTracks[song-1]
    if(this.song!==song){
      this.song=song
      if(track){
        if(!this.radio){
          this.radio=new Audio()
          c.createMediaElementSource(this.radio).connect(this.music)
        }
        this.radio.src=track.url
        this.radio.currentTime=a[F.seconds]+age
        void this.radio.play().catch(()=>{})
      }else this.stopRadio()
    }
    if(song&&this.radio&&t>this.check){
      this.check=t+1
      if(Math.abs(this.radio.currentTime-a[F.seconds]-age)>.45)this.radio.currentTime=a[F.seconds]+age
    }
    const id=voices&&radioSlot&&d<25?a[F.speech]:0,url=recordings[id-1]
    if(this.speaking!==id){
      this.speaking=id
      if(url){
        if(!this.voice){
          this.voice=new Audio()
          c.createMediaElementSource(this.voice).connect(this.speech)
        }
        this.voice.src=url
        this.voice.playbackRate=a[F.rate]
        this.voice.currentTime=a[F.offset]+age*a[F.rate]
        void this.voice.play().catch(()=>{})
      }else this.stopVoice()
    }
    const distance=(1-d/25)**2
    const volume=url?.startsWith('./audio/dialogue/')?1:a[F.volume]
    this.speech.gain.setTargetAtTime(url?volume*1.25*distance:0,t,.015)
    this.music.gain.setTargetAtTime(song?a[F.volume]*(url?.18:.58)*distance:0,t,.045)
  }
  private stopVoice(){
    if(this.voice){this.voice.pause();this.voice.removeAttribute('src');this.voice.load()}
  }
  private stopRadio(){
    if(this.radio){this.radio.pause();this.radio.removeAttribute('src');this.radio.load()}
  }
  dispose(){
    this.stopVoice();this.stopRadio();this.engine.stop();this.horn.stop();this.pan.disconnect()
  }
}
