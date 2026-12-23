// Development only. Synchronize the normal game mixer to the camera during
// a fixed-step capture. No external streams, replacement sounds or music.
export async function soundtrack(game,hz){
  const {DriveMix}=await import('/src/audio/mix.ts')
  const rate=48000
  const ctx=new OfflineAudioContext(2,rate*215,rate)
  const mix=game.audio.mix=new DriveMix(ctx)
  // A take can include tuning. Use the very same local files and band
  // as the receiver. Live streams and imported user files stay out.
  const recordings=new Map()
  for(const track of game.radio.channels){
    if(!track.url.startsWith('./audio/'))continue
    const bytes=await fetch(track.url).then(r=>r.arrayBuffer())
    recordings.set(track.url,await ctx.decodeAudioData(bytes))
  }
  const gain=ctx.createGain()
  gain.connect(ctx.destination)
  gain.gain.value=0
  mix.silence(false)
  await mix.load(new AbortController().signal)
  mix.voices.prepare(game.taxi.fare,['intro','hello','smile','thanks'])
  let active,rendered,frames=0
  window.audioFrame=async()=>{
    const time=ctx.currentTime
    const on=game.radio.powered
    const track=on?recordings.get(game.radio.current.url):undefined
    if(track!==active?.buffer){
      if(active){
        active.level.gain.setTargetAtTime(0,time,.008)
        active.source.stop(time+.07)
        active=undefined
      }
      if(track){
        const source=ctx.createBufferSource(),level=ctx.createGain()
        source.buffer=track
        source.connect(level);level.connect(gain)
        level.gain.setValueAtTime(0,time)
        level.gain.setTargetAtTime(1,time,.012)
        source.start(time)
        active={source,buffer:track,level}
      }
    }
    const level=on?(game.radio.audio?.volume??.24):0
    gain.gain.setTargetAtTime(level,time,.012)
    const pending=ctx.suspend(++frames/hz)
    if(!rendered)rendered=ctx.startRendering()
    else await ctx.resume()
    await pending
  }
  window.finishAudio=async()=>{
    await ctx.resume()
    const buf=await rendered,samples=Math.floor(frames*rate/hz)
    const data=[buf.getChannelData(0),buf.getChannelData(1)]
    const output=new Int16Array(samples*2)
    for(let i=0;i<samples;i++)for(let ch=0;ch<2;ch++){
      output[2*i+ch]=Math.round(Math.max(-1,Math.min(1,data[ch][i]))*32767)
    }
    const bytes=new Uint8Array(output.buffer)
    window.pcm=(offset,size)=>{
      let raw=''
      const section=bytes.subarray(offset,offset+size)
      for(let i=0;i<section.length;i+=8192)raw+=String.fromCharCode(...section.subarray(i,i+8192))
      return btoa(raw)
    }
    return bytes.byteLength
  }
}

// The pilot follows the curb and only uses the normal in-cabin mouse,
// camera, radio and honk actions for the demonstration.
export function passengerRide(game,hz){
  const {taxi,view,command}=game
  let boarding=false,started=false,firstHello=-1,exterior=false,leaving=false,returned=false
  let horn=-1
  let breakAway=false
  return function animate(i){
    const t=i/hz
    if(i===Math.round(.46*hz))command('power')
    if(taxi.stage==='boarding'){
      if(!boarding){
        view.look(.879,.321)
        boarding=true
      }else if(taxi.elapsed>.68)view.look(.957,.286)
    }
    if(taxi.stage==='riding'){
      const elapsed=taxi.elapsed
      if(elapsed>1.58&&!started){command('center');started=true}
      if(firstHello<0&&taxi.story.active)firstHello=elapsed
      if(firstHello>=0&&elapsed-firstHello>=2.75&&horn<0)horn=t
      if(horn>0&&t-horn>.67&&t-horn<1.48)view.look(.676,.429)
      if(horn>0&&t-horn>1.5&&!breakAway){command('center');breakAway=true}
      if(elapsed>17&&!exterior){command('camera');exterior=true}
      if(exterior&&!returned){
        if(elapsed>25){command('camera');returned=true}
        else if(elapsed>17.9&&elapsed<24.5){
          const u=Math.max(0,Math.min(1,(elapsed-17.9)/6.6))
          view.look(.5+.157*Math.sin(u*Math.PI),.5+.106*Math.sin(u*Math.PI))
        }
      }
    }
    if(taxi.stage==='leaving'){
      if(!leaving){view.look(.944,.295);leaving=true}
      else if(taxi.elapsed>2.58)view.look(.867,.329)
    }
    if(leaving&&taxi.stage==='receipt'&&taxi.elapsed>.15)command('center')
    return {horn:horn>=0&&t-horn<.39,waiting:taxi.stage==='riding'&&taxi.elapsed<2.13||t<1.65}
  }
}
