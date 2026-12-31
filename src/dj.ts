/** The presenters. Clips and their script come from scripts/radio/dj.py and shows.py. */
export const hosts={narodna:'Raka i Goca',turbo:'Žaki i Sanja',rap:'Beton i Iskra'}
export type Hosted=keyof typeof hosts
export const hasHosts=(band:string):band is Hosted=>band in hosts
export const greetings=2,talks=13
/** The longer segments, show-1 and up, by the title on the radio display. */
export const shows:Record<Hosted,readonly string[]>={
  narodna:['Kafanski telefon','Kafanski telefon','Kafanski telefon','Mali oglasi','Narodni lek','Kafanski telefon'],
  turbo:['Ljubavna hitna','Ljubavna hitna','Ljubavna hitna','Splavski horoskop','Uživo sa terena','Ljubavna hitna'],
  rap:['Otvorena linija','Otvorena linija','Otvorena linija','Vesti iz kraja','Otvorena linija','Otvorena linija']
}
const clip=(band:Hosted,name:string)=>'./audio/radio/dj/'+band+'/'+name+'.mp3'

/** Chooses what the hosts say. Segments and banter are each dealt like a shuffled pack,
 * so nothing repeats until a station has used all of it. */
export class Presenter {
  private met=new Set<Hosted>()
  private introduced=new Set<string>()
  private packs=new Map<string,number[]>()
  private last=new Map<string,number>()
  private short=new Set<Hosted>()
  private jingles=0
  constructor(private random:()=>number=Math.random){}
  private deal(band:Hosted,kind:'talk'|'show',size:number){
    const name=band+kind
    let pack=this.packs.get(name)
    if(!pack?.length){
      pack=Array.from({length:size},(_,i)=>i+1)
      for(let i=pack.length-1;i>0;i--){
        const j=Math.floor(this.random()*(i+1));[pack[i],pack[j]]=[pack[j],pack[i]]
      }
      // Dealt from the end: keep the previous joke off the top of a new pack.
      if(pack[pack.length-1]===this.last.get(name))pack.unshift(pack.pop()!)
      this.packs.set(name,pack)
    }
    const n=pack.pop()!
    this.last.set(name,n)
    return clip(band,kind+'-'+n)
  }
  /** Between two songs: a segment, then a quick exchange after the next one, and so on.
   * In winter every other quick exchange is a Christmas jingle. */
  talk(band:Hosted,winter=false){
    if(!this.short.delete(band)){
      this.short.add(band)
      return this.deal(band,'show',shows[band].length)
    }
    if(winter&&++this.jingles%2)return './audio/winter/jingle-'+(1+(this.jingles>>1)%3)+'.mp3'
    return this.deal(band,'talk',talks)
  }
  /** What the display says while a clip is on the air. */
  title(band:Hosted,url:string){
    const show=/\/show-(\d+)\.mp3$/.exec(url)
    return show?shows[band][+show[1]-1]:hosts[band]
  }
  /** Over the opening bars. A station greets once, and a song picked by hand is only
   * introduced the first time, so skipping through stays quick. */
  opening(band:Hosted,song:string,follows:boolean){
    const known=this.introduced.has(song)
    if(!this.met.has(band)){
      this.met.add(band)
      return clip(band,'hello-'+(1+Math.floor(this.random()*greetings)))
    }
    this.introduced.add(song)
    if(known&&!follows)return
    return clip(band,'intro-'+song.slice(song.lastIndexOf('/')+1,-4))
  }
}
