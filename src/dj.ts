/** The presenters. Clips and their script come from scripts/radio/dj.py. */
export const hosts={narodna:'Raka i Goca',turbo:'Žaki i Sanja',rap:'Beton i Iskra'}
export type Hosted=keyof typeof hosts
export const hasHosts=(band:string):band is Hosted=>band in hosts
export const greetings=2,talks=8
const clip=(band:Hosted,name:string)=>'./audio/radio/dj/'+band+'/'+name+'.mp3'

/** Chooses what the hosts say. Banter is dealt like a shuffled pack, so nothing
 * repeats until a station has used all of it. */
export class Presenter {
  private met=new Set<Hosted>()
  private introduced=new Set<string>()
  private pack:Record<Hosted,number[]>={narodna:[],turbo:[],rap:[]}
  private last:Partial<Record<Hosted,number>>={}
  constructor(private random:()=>number=Math.random){}
  /** Between two songs. */
  talk(band:Hosted){
    let pack=this.pack[band]
    if(!pack.length){
      pack=Array.from({length:talks},(_,i)=>i+1)
      for(let i=pack.length-1;i>0;i--){
        const j=Math.floor(this.random()*(i+1));[pack[i],pack[j]]=[pack[j],pack[i]]
      }
      // Dealt from the end: keep the previous joke off the top of a new pack.
      if(pack[pack.length-1]===this.last[band])pack.unshift(pack.pop()!)
      this.pack[band]=pack
    }
    return clip(band,'talk-'+(this.last[band]=pack.pop()!))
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
