// Encode the real loading art and uninterrupted first-fare capture.
// Run with node scripts/taxi/film.mjs [inputDirectory] [outputFile].
import {readFileSync,readdirSync,existsSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const root=process.argv[2]||'.cache/ride'
const fallback='.cache/yugo-audio/runtime/imageio_ffmpeg/binaries'
const cmd=process.env.FFMPEG||(existsSync(fallback)&&fallback+'/'+readdirSync(fallback).find(x=>x.startsWith('ffmpeg-')))||'ffmpeg'
const data=JSON.parse(readFileSync(root+'/meta.json'))
const {hz,width,height,proof,frames,frameRate,seconds}=data
const output=process.argv[3]||(proof?root+'/proof.mp4':'artifacts/Zuta-Smena.mp4')
const files=readdirSync(root).filter(n=>n.startsWith('frame-')&&n.endsWith('.jpg')).sort().slice(0,Math.ceil(frames/frameRate))
for(let i=0;i<files.length;i++)if(files[i]!=='frame-'+String(i*frameRate).padStart(5,'0')+'.jpg')throw Error('Missing capture frame '+i)
if(files.length!==Math.ceil(frames/frameRate))throw Error('Incomplete capture')
mkdirSync('artifacts',{recursive:true})
const rate=hz/frameRate
const title=2,fade=.38
const params=[
  '-v','warning','-y','-hide_banner','-nostdin',
  '-framerate',String(rate),'-loop','1','-t',String(title),'-i',root+'/title.jpg',
  '-framerate',String(rate),'-pattern_type','glob','-i',root+'/frame-*.jpg',
  '-f','s16le','-ar','48000','-ac','2','-i',root+'/drive.s16le',
  '-filter_complex',
    '[0:v]scale='+width+':'+height+':in_range=full:out_range=tv,setsar=1,format=yuv420p[title];'+
    '[1:v]scale='+width+':'+height+':in_range=full:out_range=tv,setsar=1,format=yuv420p[frame];'+
    '[title][frame]concat=n=2:v=1:a=0,fade=t=out:st='+(title+seconds-fade)+':d='+fade+'[v];'+
    '[2:a]afade=t=out:st='+(seconds-.8)+':d=0.77,adelay='+(title*1000)+':all=1[a]',
  '-map','[v]','-map','[a]','-t',String(seconds+title),
  '-metadata','title=Žuta Smena · Mila to the National Assembly',
  '-pix_fmt','yuv420p','-c:v','libx264','-preset',proof?'veryfast':'medium','-threads','5','-crf',proof?'21':'18',
  '-c:a','aac','-b:a','192k','-movflags','+faststart',output
]
const res=spawnSync(cmd,params,{stdio:'inherit'})
if(res.status!==0)throw res.error||Error('FFmpeg stopped with code '+res.status)
console.log(output,seconds+title+'s',width+'×'+height,rate+' fps')

