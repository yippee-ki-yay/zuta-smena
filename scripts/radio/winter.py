"""Christmas station and jingles. Run: .venv/bin/python scripts/radio/winter.py

The melodies are out of copyright: the sleigh song by James Pierpont (1857),
"Stille Nacht" by Franz Xaver Gruber (1818) and the Welsh "Nos Galan" (before
1794). Arrangements and the three jingles were written for the game, and every
sound comes from the synthesizer in this folder.
"""
import subprocess
import sys

import numpy as np
from scipy.io import wavfile

from studio import OUT, SR, TMP, Score, amp, ffmpeg, limit, measure, midi, report

CHORDS = {
    'C': ('C2','G2','G3 C4 E4'), 'F': ('F1','C2','A3 C4 F4'), 'G': ('G1','D2','G3 B3 F4'),
    'D': ('D2','A1','F#3 C4 D4'), 'A': ('A1','E2','A3 C4 E4'), 'Bb': ('A#1','F2','A#3 D4 F4'),
    'Cs': ('C2','G2','G3 A#3 E4'),
}


def write(audio, name, title, genre, target=-14.6):
    """Level, limit and encode, as studio.encode does for the cassettes."""
    dest = OUT/'winter'/f'{name}.mp3'
    dest.parent.mkdir(exist_ok=True)
    wav = TMP/f'winter-{name}.wav'
    wavfile.write(wav,SR,audio.T)
    gain, ceiling = target-measure(wav)[0], -2.1
    for _ in range(5):
        wavfile.write(wav,SR,limit(audio*amp(gain),ceiling).T)
        subprocess.run([ffmpeg(),'-nostdin','-v','warning','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','128k',
                        '-id3v2_version','3','-metadata',f'title={title}','-metadata',f'genre={genre}',
                        '-metadata','artist=Žuta Smena','-metadata','comment=Synthesized for the game',str(dest)],check=True)
        loud, _, peak = measure(dest)
        if abs(loud-target)<=.25 and peak<=-1:
            break
        if peak>-1:
            ceiling -= peak+1.25
        gain += np.clip(target-loud,-1.5,1.5)
    if abs(loud-target)>.8 or peak>-.8:
        raise ValueError(f'{name}: {loud} LUFS, peak {peak}')
    report(dest)


def sleigh(b, level=1., width=16, step=2):
    for k in range(0,width,step):
        strong = k%4==0
        b.hit('tamb',k,(.19 if strong else .115)*level,p=.3,r=.22,speed=1.19)
        b.hit('shaker',k,(.09 if strong else .055)*level,p=-.3,r=.2,speed=1.28)


def harmony(b, names, level=1., width=16, arp=True):
    """One or two chords in a bar."""
    span = width/len(names)
    for i,name in enumerate(names):
        root,fifth,voicing = CHORDS[name]
        ns = [midi(n) for n in voicing.split()]
        b.chord('silk',i*span,ns,span*.95,.088*level,width=.6,r=.34)
        if arp:
            for k in range(0,int(span),2):
                b.play('pluck',i*span+k,ns[(k//2)%3]+12,1.6,.075*level,p=.45-.3*((k//2)%3),r=.3,d=.12)


def zvoncici():
    """Sleigh song with an oompah brass band under it."""
    verse = ['G4:4 E5:4 D5:4 C5:4','G4:12 G4:2 G4:2','G4:4 E5:4 D5:4 C5:4','A4:14 -:2',
             'A4:4 F5:4 E5:4 D5:4','B4:14 -:2','G5:4 G5:4 F5:4 D5:4','E5:14 -:2',
             'G4:4 E5:4 D5:4 C5:4','G4:14 -:2','G4:4 E5:4 D5:4 C5:4','A4:12 A4:4',
             'A4:4 F5:4 E5:4 D5:4','G5:4 G5:4 G5:4 G5:4','A5:4 G5:4 F5:4 D5:4','C5:8 G5:8']
    vc = 'C C C F F G G C C C C F F G G C'.split()
    hook = ['E5:4 E5:4 E5:8','E5:4 E5:4 E5:8','E5:4 G5:4 C5:6 D5:2','E5:14 -:2',
            'F5:4 F5:4 F5:6 F5:2','F5:4 E5:4 E5:4 E5:2 E5:2','E5:4 D5:4 D5:4 E5:4','D5:8 G5:8',
            'E5:4 E5:4 E5:8','E5:4 E5:4 E5:8','E5:4 G5:4 C5:6 D5:2','E5:14 -:2',
            'F5:4 F5:4 F5:6 F5:2','F5:4 E5:4 E5:4 E5:2 E5:2','G5:4 G5:4 F5:4 D5:4','C5:14 -:2']
    hc = 'C C C C F C D G C C C C F C G C'.split()
    plan = [('-',c) for c in 'CGCG']+list(zip(verse,vc))+list(zip(hook,hc))+list(zip(hook,hc))+[('C5:4 -:12','C')]
    song = Score(len(plan),196,seed=1857,human=.003,room=1.4,feedback=.2)
    for i,(line,c) in enumerate(plan):
        b = song.bar(i)
        root,fifth,voicing = CHORDS[c]
        second,end = i>=36,i==len(plan)-1
        sleigh(b,1.1 if i>=4 else .8)
        if end:
            b.hit('kick',0,.5);b.hit('crash',0,.14)
            b.chord('brass',0,voicing,3,.13);b.play('pulse',0,root,3,.34)
            b.play('bell',0,'C6',9,.2,r=.4)
            break
        harmony(b,[c],.8,arp=i<4 or second)
        for k in (0,8):
            b.play('pulse',k,root if k==0 else fifth,3.4,.31)
            b.hit('kick',k,.42)
        if i>=4:
            for k in (4,12):
                b.chord('brass',k,voicing,1.5,.075,p=-.35,r=.16)
                b.hit('snap',k,.13,r=.2)
        if line!='-':
            b.line('bell',line,.21,shift=0,p=.08,r=.32,d=.12)
            b.line('reed' if second else 'flute',line,.115 if second else .09,shift=-12 if second else 0,p=-.25,r=.25)
        if i==20 or i==36:
            b.hit('crash',0,.12,p=.3,r=.3)
        if i%8==3:
            b.line('brass','-:6 G4:2 A4:2 B4:2 C5:4',.075,p=.4,r=.25)
    return song.mix(fade=1.6,presence=.12)


def tiha():
    """Slow, in six, for a night drive."""
    tune = ['G4:3 A4 G4:2 E4:6','G4:3 A4 G4:2 E4:6','D5:4 D5:2 B4:6','C5:4 C5:2 G4:6',
            'A4:4 A4:2 C5:3 B4 A4:2','G4:3 A4 G4:2 E4:6','A4:4 A4:2 C5:3 B4 A4:2','G4:3 A4 G4:2 E4:6',
            'D5:4 D5:2 F5:3 D5 B4:2','C5:6 E5:6','C5:3 G4 E4:2 G4:3 F4 D4:2','C4:11 -']
    chords = [['C'],['C'],['G'],['C'],['F'],['C'],['F'],['C'],['G'],['C'],['C','G'],['C']]
    n = len(tune)
    song = Score(2+2*n+2,62,width=12,seed=1818,human=.006,room=2.1,feedback=.3,echo=4)
    for i in range(song.nbars):
        b = song.bar(i)
        j = i-2
        c = chords[j%n] if 0<=j<2*n else ['C']
        second = j>=n
        harmony(b,c,1.05,width=12,arp=True)
        root = CHORDS[c[0]][0]
        b.play('velvet',0,midi(root)+12,10.5,.17,r=.3)
        if 0<=j<2*n:
            b.line('bell',tune[j%n],.2,shift=12 if second else 0,p=.12,r=.42,d=.18)
            b.line('velvet' if not second else 'flute',tune[j%n],.16 if not second else .13,p=-.2,r=.36,d=.1)
            if second:
                sleigh(b,.36,12,3)
        elif i>=2+2*n and i==song.nbars-2:
            b.line('bell','C5:2 E5:2 G5:2 C6:6',.17,r=.5,d=.25)
        if i%4==0:
            b.hit('chime',0,.05,p=.4,r=.5)
    return song.mix(fade=4.5,presence=.05)


def dvor():
    """The Welsh carol as synth pop."""
    a = ['C5:6 Bb4:2 A4:4 G4:4','F4:4 G4:4 A4:4 F4:4','G4:2 A4:2 Bb4:2 G4:2 A4:6 G4:2','F4:4 E4:4 F4:8']
    mid = ['G4:6 A4:2 Bb4:4 G4:4','A4:6 Bb4:2 C5:4 G4:4','A4:2 B4:2 C5:4 D5:2 E5:2 F5:4','E5:4 D5:4 C5:8']
    last = a[:2]+['D5:2 D5:2 D5:2 D5:2 C5:6 Bb4:2','A4:4 G4:4 F4:8']
    ac = [['F'],['F'],['Cs','F'],['Cs','F']]
    mc = [['Cs'],['F','Cs'],['F','D'],['G','C']]
    lc = [['F'],['F'],['Bb','F'],['Cs','F']]
    verse,vc = a+a+mid+last, ac+ac+mc+lc
    plan = [('-',c) for c in ac]+list(zip(verse,vc))+list(zip(verse,vc))+[('F4:4 -:12',['F'])]
    song = Score(len(plan),126,seed=1794,swing=.02,human=.0025,room=1.35,feedback=.27)
    for i,(line,c) in enumerate(plan):
        b = song.bar(i)
        second,end = i>=20,i==len(plan)-1
        if end:
            b.hit('kick',0,.55);b.hit('crash',0,.14);b.play('pulse',0,'F1',5,.35)
            b.chord('keys',0,'A3 C4 F4 C5',9,.16,strum=.1,r=.3);b.play('bell',0,'F6',10,.16,r=.45)
            break
        sleigh(b,.75)
        harmony(b,c,.95)
        for k in ((0,4,8,12) if second else (0,8)):
            b.hit('kick',k,.52)
        for k in (4,12):
            b.hit('clap' if second else 'snap',k,.17,r=.25)
        for q,name in enumerate(c):
            root,fifth,voicing = CHORDS[name]
            at,span = q*16//len(c),16//len(c)
            for k in range(0,span,4):
                b.play('pulse',at+k,root if k%8==0 else fifth,2.6,.3)
                b.chord('chop',at+k+2,[midi(n)+12 for n in voicing.split()],.8,.085,p=.35,r=.15)
        if line!='-':
            b.line('solo' if second else 'pluck',line,.25 if second else .29,shift=12,r=.25,d=.17)
            b.line('bell',line,.12,shift=12,p=.25,r=.35)
        elif i==3:
            b.hit('wash',7,.12)
    return song.mix(fade=1.8,presence=.13)


JINGLES = [
    ('Sleigh', 176, ['C','F','G','C'], ['G5:2 G5:2 E5:4 G5:4 C6:4','A5:2 A5:2 F5:4 A5:4 C6:4','B5:2 D6:2 B5:4 G5:4 B5:4','C6:8 -:8'],'brass'),
    ('Bells', 152, ['F','Bb','Cs','F'], ['C6:4 A5:4 F5:4 A5:4','D6:4 Bb5:4 F5:4 Bb5:4','E6:2 E6:2 D6:4 C6:4 G5:4','F6:8 -:8'],'reed'),
    ('Night', 132, ['A','F','G','C'], ['E5:6 A5:2 C6:8','C6:6 A5:2 F5:8','D6:4 B5:4 G5:4 D5:4','E6:8 -:8'],'velvet'),
]


def jingle(number):
    _,bpm,chords,tune,second = JINGLES[number]
    song = Score(len(tune),bpm,seed=2027+number,human=.002,room=1.5,feedback=.2,tail=2.2)
    for i,line in enumerate(tune):
        b = song.bar(i)
        root,fifth,voicing = CHORDS[chords[i]]
        last = i==len(tune)-1
        sleigh(b,.5 if last else 1.2)
        b.line('bell',line,.24,r=.4,d=.14)
        b.line(second,line,.11,shift=-12,p=-.2,r=.25)
        b.chord('silk',0,voicing,8 if last else 15,.1,width=.6,r=.35)
        b.play('pulse',0,root,6 if last else 3.4,.33)
        b.hit('kick',0,.5)
        if last:
            b.hit('crash',0,.13);b.hit('chime',0,.09)
        else:
            b.play('pulse',8,fifth,3.4,.28);b.hit('kick',8,.42)
            b.hit('snap',4,.14);b.hit('snap',12,.14)
    return song.mix(fade=1.2,presence=.12)


if __name__ == '__main__':
    pick = set(sys.argv[1:])
    for name,title,genre,make in [('zvoncici','Zvončići','Brass',zvoncici),('tiha-noc','Tiha noć','Carol',tiha),('okitimo-dvor','Okitimo dvor','Synthpop',dvor)]:
        if not pick or name in pick:
            write(make(),name,title,genre)
    for i in range(3):
        if not pick or 'jingles' in pick:
            write(jingle(i),f'jingle-{i+1}','Srećni praznici','Jingle')
