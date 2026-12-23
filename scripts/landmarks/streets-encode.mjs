// Render only the frames recorded by the latest complete take, including
// the game engine's sound effects and the original Dorćol 7 cassette.
import {readFileSync,statSync,existsSync,readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const fallback='.cache/yugo-audio/runtime/imageio_ffmpeg/binaries'
const binary=process.env.FFMPEG||(existsSync(fallback)&&fallback+'/'+readdirSync(fallback).find(x=>x.startsWith('ffmpeg-')))||'ffmpeg'
const dir='.cache/streets/film'
const output='artifacts/Zuta-Smena-streets.mp4'
const {hz,width,height,n,report,errors}=JSON.parse(readFileSync(dir+'/results.json'))
assert.equal(report.length,7)
assert.deepEqual(errors,[])
assert.ok(report.every(r=>!r.events.length&&r.distance>8))
const seconds=n/hz
assert.equal(statSync(dir+'/drive.s16le').size,Math.round(seconds*48000)*4)
for(let i=0;i<n;i++)assert.ok(statSync(dir+'/f'+String(i).padStart(5,'0')+'.jpg').size>16000)
// A very short ramp on either side of a cut keeps the engines from
// clicking. The cassette continues across the changes of street.
const cuts=[]
let prev=0
for(const r of report.slice(0,-1)){
  prev+=r.frames/hz
  cuts.push('if(lt(abs(t-'+prev.toFixed(4)+'),0.062),abs(t-'+prev.toFixed(4)+')/0.062,1)')
}
const filter=[
  '[0:v]scale='+width+':'+height+':in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1,fade=t=in:d=0.2,fade=t=out:st='+(seconds-.67)+':d=0.65[v]',
  "[1:a]volume='"+cuts.join('*')+"':eval=frame,highpass=f=39,volume=1.26[sound]",
  '[2:a]aresample=48000,volume=0.51[music]',
  "[sound][music]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.93:level=0,afade=t=in:d=0.16,afade=t=out:st="+(seconds-.99)+":d=0.96[a]"
].join(';')
const result=spawnSync(binary,['-v','error','-y','-nostdin','-framerate',String(hz),'-i',dir+'/f%05d.jpg',
  '-f','s16le','-ar','48000','-ac','2','-i',dir+'/drive.s16le','-i','public/audio/tape-2.mp3','-filter_complex',filter,
  '-map','[v]','-map','[a]','-t',String(seconds),'-c:v','libx264','-threads','6','-preset','medium','-crf','17',
  '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
  '-c:a','aac','-b:a','192k','-movflags','+faststart','-metadata','title=Žuta Smena · Belgrade by Yugo',
  '-metadata','comment=Seven in-game drives in central Belgrade, Dorćol and Novi Beograd. Map © OpenStreetMap contributors. Music: Dorćol 7.',output],{stdio:'inherit'})
if(result.status)throw Error('Video encoding failed')
if(result.error)throw result.error
console.log(output,n,'frames',seconds+' s',width+' × '+height,(statSync(output).size/1048576).toFixed(1)+' MiB')

