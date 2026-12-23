"""Small seeded score renderer, mixer and cassette master.

Bars are addressed by sixteenth notes. For the monophonic notation, e.g.
'G4:3 -:1 A4:4' gives a dotted eighth, a rest and a quarter. Subsequent
fields after a duration optionally supply accent, scoop and release bend.
"""
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
from collections import defaultdict

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

from instruments import SR, TAU, axis, drums, filt, noise, note

ROOT = Path(__file__).resolve().parents[2]
TMP = ROOT / '.cache' / 'radio-music'
OUT = ROOT / 'public' / 'audio'
TMP.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)


def midi(value):
    if isinstance(value, str):
        letter, accidental, octave = re.fullmatch('([A-G])([#b]?)([0-9])',value).groups()
        return 12*(int(octave)+1) + 'C D EF G A B'.index(letter) + {'':0,'#':1,'b':-1}[accidental]
    return value


def amp(db):
    return 10**(db/20)


def db(level):
    return 20*np.log10(np.abs(level)+1.e-9)


def ffmpeg():
    if os.getenv('FFMPEG'):
        return os.environ['FFMPEG']
    if shutil.which('ffmpeg'):
        return shutil.which('ffmpeg')
    for file in ROOT.glob('.cache/yugo-audio/runtime/imageio_ffmpeg/binaries/ffmpeg-*'):
        if file.is_file() and os.access(file, os.X_OK):
            return str(file)
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def measure(path):
    output = subprocess.run([
        ffmpeg(),'-nostdin','-hide_banner','-i',str(path),'-af',
        'ebur128=peak=true:framelog=verbose','-f','null','-'
    ], capture_output=True, check=True, encoding='utf-8').stderr.split('Summary:')[-1]
    return tuple(float(re.search(key+r':\s+([-.\d]+)',output).group(1))
                 for key in ['I','LRA','Peak'])


def report(path):
    lufs, span, peak = measure(path)
    size = path.stat().st_size/1_000_000
    print(f'{path.name}   {size:.2f} MB   {lufs:.1f} LUFS   range {span:.1f} LU   true peak {peak:.1f} dB')


def reverb(source, rng, seconds, channel):
    # First reflections and a tail whose HF energy decays more rapidly.
    t = axis(seconds + .055)
    a = np.maximum(0,t-.024)
    envelope = np.minimum(1,a/.028)
    impulse = envelope*(noise(rng,t,190,5100)*np.exp(-a*6.92/seconds)
                        + .27*noise(rng,t,3800,11400)*np.exp(-a*13/seconds))
    impulse /= np.linalg.norm(impulse)
    for at, level in zip([.014,.021,.030,.043,.055],[.27,-.19,.14,.12,-.16]):
        impulse[round((at+rng.uniform(0,.006)+channel*.001)*SR)] += level
    return signal.oaconvolve(source, impulse)[:len(source)]


def master(audio, rng, fade, presence):
    # Stereo-linked tape compression followed by lookahead limiting.
    n = audio.shape[1]
    for i in range(2):
        y = filt(audio[i],lo=29)
        y = filt(y,hi=15900)
        y -= .132*filt(y,lo=139,hi=356,order=1)
        y += .14*filt(y,lo=3810,hi=10500,order=1)
        if presence:
            y += presence*(filt(y,lo=1310,hi=4210) - .63*filt(y,lo=262,hi=466))
        audio[i] = y
    audio *= .203/np.sqrt(np.mean(audio**2))
    window = 2205
    lsq = (audio[0]**2+audio[1]**2)*.5
    level = np.sqrt(np.maximum(1e-8,ndimage.uniform_filter1d(lsq,window)))
    control = np.maximum(0,db(level)+15.0)
    reduction = ndimage.uniform_filter1d(control,7803) * .51
    audio *= np.exp(-reduction*.115129)
    # Simulate the gentle nonlinear transfer of a cassette input stage.
    audio[:] = np.tanh(1.12*audio)/1.12
    # Independent hiss sits low even on the quiet passages.
    for ch in range(2):
        audio[ch] += filt(rng.standard_normal(n,dtype='f'),lo=2710,hi=13400)*.00029
    audio[:,:256] *= np.linspace(0,1,256)
    fade_samples = round(fade*SR)
    audio[:,-fade_samples:] *= np.cos(np.linspace(0,math.pi/2,fade_samples))**2
    return audio


def limit(audio, goal_db=-2.15):
    # A 3 ms rise window entirely contained in a 7 ms lookahead interval.
    env = np.max(np.abs(audio),axis=0)
    x = ndimage.maximum_filter1d(env,625)
    trim = np.maximum(0,db(x)-(goal_db-1.7))
    trim = np.where(trim>3.4,trim-1.7,trim**2/6.8)
    smoothed = ndimage.uniform_filter1d(trim,219)
    return (audio*np.exp(-smoothed*.115129)).astype('f')


def encode(audio, number, title, genre, target, path):
    wav = TMP / f'tape-{number}.wav'
    wavfile.write(wav,SR,audio.T)
    loud, span, maximum = measure(wav)
    gain = target-loud
    tmp_mp3 = TMP / f'tape-{number}.mp3'
    ceiling = -2.1
    for _ in range(4):
        data = limit(audio*amp(gain), ceiling)
        wavfile.write(wav,SR,data.T)
        del data
        subprocess.run([
            ffmpeg(),'-nostdin','-v','warning','-y','-i',str(wav),'-c:a','libmp3lame',
            '-b:a','128k','-joint_stereo','1','-id3v2_version','3',
            '-metadata','album=Beograd Drive • Yugo 45','-metadata',f'track={number}/3',
            '-metadata',f'title={title}','-metadata',f'genre={genre}',
            '-metadata','artist=Beograd Drive','-metadata','comment=Original in-game cassette',
            str(tmp_mp3)
        ],check=True)
        loud, span, maximum = measure(tmp_mp3)
        if abs(loud-target)<=.2 and maximum<=-1:
            break
        if maximum > -1:
            ceiling -= maximum+1.28
        gain += np.clip(target-loud,-.75,.75)
    if abs(loud-target)>.5 or maximum>-.8:
        raise ValueError(f'Check output levels, integrated {loud}, peak {maximum}')
    report(tmp_mp3)
    # Replace only the finished, decoded and measured version in the game.
    if tmp_mp3 != path:
        staging = path.with_suffix('.mp3.tmp')
        shutil.copyfile(tmp_mp3,staging)
        staging.replace(path)


class Score:
    def __init__(self, bars, bpm, width=16, seed=13, swing=0., human=.003,
                 room=1.28, feedback=.23, repeats=3, echo=3, tail=2.75,
                 preview=None, adjustments=None):
        self.width = width
        self.rng = np.random.default_rng(seed)
        self.swing = swing
        self.human = human
        self.seconds = 15/bpm
        self.nbars = min(bars, preview or bars)
        self.frames = round((self.nbars*width*self.seconds+tail)*SR)
        self.output = np.zeros((2,self.frames),dtype='f')
        self.music = np.zeros_like(self.output)
        self.fx = np.zeros_like(self.output)
        self.room = np.zeros(self.frames,dtype='f')
        self.duck = np.ones(self.frames,dtype='f')
        self.rt60 = room
        self.echo = echo*self.seconds
        self.feedback = feedback
        self.repeats = repeats
        self.energy = defaultdict(float)
        self.adjustments = adjustments or {}
        self.count = 0

    def bar(self, idx):
        return Bar(self,idx*self.width)

    def place(self, voice, where, y, gain, p=0, r=.15, d=0, late=0, perc=False):
        if where%2 == 1:
            where += self.swing
        if self.human:
            late += self.rng.normal(0,self.human)
        start = round((.055 + where*self.seconds + late)*SR)
        end = min(self.frames,start+len(y))
        if end<=max(start,0):
            return
        y = y[max(0,-start):end-start]
        start = max(start,0)
        sl = slice(start,end)
        y *= gain*amp(self.adjustments.get(voice,0))
        self.energy[voice] += float(np.sum(y*y))
        self.count += 1
        phi = (p+1)*math.pi*.25
        bus = self.output if perc else self.music
        if voice in ('kick','boot','soft'):
            t = axis(len(y)/SR)
            pump = {'kick':.17,'boot':.089,'soft':.21}[voice]
            self.duck[sl] = np.minimum(self.duck[sl],1-pump*np.exp(-t/.102))
        self.room[sl] += y*r
        for ch, k in enumerate([math.cos(phi),math.sin(phi)]):
            bus[ch,sl] += y*k
            if d:
                self.fx[ch,sl] += y*d*k

    def mix(self, fade=2.1, automation=None, presence=0.):
        print(f'{self.count} events, {self.frames/SR:.2f}s')
        print('Stem estimates in dBFS')
        print('  '.join(f'{voice} {db((power/self.frames/2)**.5):.1f}' for voice,power in
                        sorted(self.energy.items(),key=lambda kv:-kv[1])))
        self.output += self.music*self.duck
        del self.duck, self.music
        for ch in range(2):
            y = filt(self.fx[ch],lo=246,hi=5450)
            for step in range(1,self.repeats+1):
                # Offset delay taps for a wide yet mono-compatible return.
                delay = round((step*self.echo+.0067*ch)*SR)
                if delay>=self.frames:
                    break
                z = y[:-delay]*(self.feedback**(step-1))
                self.output[(ch+step)%2,delay:] += z
                self.room[delay:] += z*.23
        del y, self.fx
        for ch in range(2):
            self.output[ch] += reverb(self.room,self.rng,self.rt60,ch)*.75
        del self.room
        final = master(self.output,self.rng,fade,presence)
        if automation:
            # Draw the two-track fader curve in bar numbers and decibels.
            bars, levels = zip(*automation)
            where = np.arange(self.frames,dtype='f')/(self.seconds*self.width*SR)
            final *= amp(np.interp(where,bars,levels).astype('f'))
        return final


class Bar:
    def __init__(self,score,position):
        self.s = score
        self.pos = position

    def hit(self, voice, at, vol, p=0, r=.135, d=0, speed=1, late=0):
        y = drums(self.s.rng,voice,speed)
        self.s.place(voice,self.pos+at,y,vol,p,r,d,late,perc=True)

    def play(self, voice, at, nn, length, vol, p=0, r=.22, d=0, bend=0, fall=0,
             late=0, detune=0):
        y = note(self.s.rng,voice,midi(nn)+detune,length*self.s.seconds,vol*4,bend,fall)
        self.s.place(voice,self.pos+at,y,vol,p,r,d,late)

    def chord(self, voice, at, notes, length, vol, p=0, width=.36, strum=.012,
              rise=0., **kw):
        ns = notes.split() if isinstance(notes,str) else notes
        for i, nn in enumerate(ns):
            spread = 2*i/max(1,len(ns)-1)-1
            pos = np.clip(p+width*spread,-.95,.95)
            start = (i if strum>0 else len(ns)-i-1)*abs(strum)
            self.play(voice,at+start,nn,length,vol*(1+rise*spread),pos,**kw)

    def line(self, voice, text, vol, off=0, gate=.89, shift=0, loose=.032,
             **kw):
        t = off
        for token in text.split():
            n, *fields = token.split(':')
            items = [float(value) for value in fields]
            length,accent,bend,fall = items+[1.,1.,0.,0.][len(items):]
            if n!='-':
                self.play(voice,t,midi(n)+shift,gate*length,vol*accent*
                          self.s.rng.uniform(1-loose,1+loose),bend=bend,fall=fall,**kw)
            t += length
        if t > self.s.width+.001:
            raise ValueError(f'Long phrase at bar {self.pos/self.s.width:.0f} ({t} steps) {text}')
        return t

