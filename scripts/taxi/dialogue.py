"""Render the fictional passengers' Serbian lines once, offline.

Local inputs in .cache/voices: config.json and model.pth from
https://huggingface.co/daremc86/sr-cv-vits (83dc1e1). See public/audio/voices.txt.
Tested with Python 3.13, coqui-tts 0.29, torch and torchaudio 2.8.0,
praat-parselmouth 0.4.7 and FFmpeg 7.1. No synthesis runs in the game.
"""
import json, os, shutil, subprocess, sys, zlib
from pathlib import Path

import numpy as np
import parselmouth as praat
from scipy import signal
import torch
from TTS.tts.configs.vits_config import VitsConfig
from TTS.tts.models.vits import Vits

torch.set_num_threads(int(os.environ.get('OMP_NUM_THREADS',3)))
home=Path('.cache/voices')
dest=Path('public/audio/dialogue')
dest.mkdir(parents=True,exist_ok=True)
ffmpeg=os.environ.get('FFMPEG') or shutil.which('ffmpeg') or next(Path('.cache/yugo-audio/runtime/imageio_ffmpeg/binaries').glob('ffmpeg-*'))
weights=torch.load(home/'model.pth',map_location='cpu',weights_only=True)['model']
config=VitsConfig()
config.load_json(home/'config.json')
config.model_args.init_discriminator=False
config.model_args.inference_noise_scale_dp=.55
config.model_args.inference_noise_scale=.59
for name,db in [('speakers_file',{'rider':0}),('language_ids_file',{'sr':0})]:
    fn=home/(name+'.json')
    fn.write_text(json.dumps(db))
    setattr(config,name,str(fn))
    setattr(config.model_args,name,str(fn))
config.num_speakers=1
model=Vits.init_from_config(config)
missing,extra=model.load_state_dict({k:v for k,v in weights.items() if not k.startswith('disc.')},strict=False)
assert not missing, (missing,extra)
model.eval()
sr=config.audio.sample_rate
zeros=torch.tensor([0])
aux={'speaker_ids':zeros,'language_ids':zeros}
bpf=signal.butter(2,83,'highpass',fs=sr,output='sos')

def speak(text,key):
    torch.manual_seed(zlib.crc32((key+text).encode()))
    tokens=torch.tensor([model.tokenizer.text_to_ids(text)])
    y=model.inference(tokens,aux_input=aux)['model_outputs'].view(-1).cpu().numpy()
    return np.pad(y,(882,2646))

def bake(y,key,male):
    if male:
        sound=praat.Sound(y,sr)
        snd=praat.praat.call(sound,'Change gender',85,475,.839,123,1.014,1.018)
        y=snd.values[0]
    y=signal.sosfilt(bpf,y)
    # Remove quiet lead-in, keeping enough air around fricatives.
    hits=np.flatnonzero(np.abs(y)>0.009)
    assert len(hits)>80,key
    y=y[max(0,hits[0]-1500):hits[-1]+2590]
    n=min(480,len(y)//2)
    fade=np.sin(np.linspace(0,np.pi*.5,n))**2
    y[:n]*=fade
    y[-n:]*=fade[::-1]
    rms=np.sqrt(np.mean(y**2))
    y=.93*np.tanh(y*(.162/rms))
    assert np.isfinite(y).all() and .28*sr<len(y)<8*sr,key
    prefix='m-' if male else 'f-'
    output=dest/(prefix+key+'.mp3')
    subprocess.run([str(ffmpeg),'-y','-v','error','-f','f32le','-ar',str(sr),'-ac','1',
        '-i','pipe:0','-map_metadata','-1','-c:a','libmp3lame','-b:a','56k',str(output)],
        input=y.astype('<f4').tobytes(),check=True)
    print(output.name,round(len(y)/sr,2),round(rms,3),output.stat().st_size)

lines=json.loads(Path('src/taxi/dialogue.json').read_text())
places=json.loads(Path('scripts/taxi/stops-voice.json').read_text())
lines.update({'to-'+k:['',v] for k,v in places.items()})
with torch.inference_mode():
    for key,(_,female,*variants) in lines.items():
        if sys.argv[1:] and key not in sys.argv[1:]:continue
        sample=speak(female,key)
        bake(sample,key,False)
        bake(speak(variants[0],key) if variants else sample,key,True)
