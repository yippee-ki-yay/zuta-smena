"""Most na Savi • 116 BPM. Syncopated bass and two answering keyboards."""
from studio import Score, midi

TITLE = 'Most na Savi'
STYLE = 'Synthpop'

# Root, alternate bass, then chord voicing in playing order.
CHORDS = {
    'B': ('B1','F#2','D3 A3 C#4 F#4'),
    'A': ('A1','E2','C#3 G3 B3 F#4'),
    'S': ('A1','E2','D3 A3 B3 E4'),
    'D': ('D2','A2','F#3 A3 C#4 E4'),
    'G': ('G1','D2','D3 F#3 A3 B3'),
    'F': ('F#1','C#2','E3 A3 C#4 F#4'),
    'H': ('F#1','C#2','E3 A#3 C#4 F#4'),
    'P': ('F#1','A2','D3 F#3 A3 D4'),
    'E': ('E2','B2','G3 B3 D4 F#4'),
    'L': ('A1','E2','D3 F#3 A3 B3'),
}

INTRO = 'BLGS'
HOOK = 'GAFBGADB'
VERSE = 'BLGHBLEH'
LIFT = 'EFGS'
BREAK = 'EPGAEFBH'
TAG = 'GAFBGADD'

# An eighth-note pickup leads into each half of the refrain.
TUNE = [
    '-:2 B4:3:1:-1 A4 F#4:2 G4:3 A4 B4:2 D5:2',
    'C#5:4 B4:2 A4:3 - E5:2 C#5:2 A4:2',
    'F#4:3:1:-.6 A4 B4:3 A4 F#4:4 -:2 E4:2',
    'D4:2 F#4:2 A4:3 B4 C#5:2 B4:5:1:.24:-.7 -',
    '-:2 D5:3:1:-1 C#5 B4:2 A4:2 B4:2 F#4:2 G4:2',
    'E4:3 F#4 A4:3 B4 C#5:3:1:-.6 B4 A4:2 E5:2',
    'F#5:5:1:-.6 E5 D5:2 A4:4 -:2 B4:2',
    'C#5:2 D5:3 C#5 B4:6:1:.2:-1.3 -:2 F#4:2:.82'
]

ANSWER = [
    '-:8 B4:2 A4:2 F#4:2 A4:2',
    'C#5:5 B4 A4:2 E4:4 -:4',
    '-:5 A4 C#5:3 B4 A4:2 F#4:2 E4:2',
    'D4:5 F#4 B4:4 C#5:2 D5:4',
    'B4:3 A4 F#4:3 D4 E4:3 - -:2 F#4:2',
    'G4:2 F#4:2 E4:2 C#4:2 A4:5 B4 C#5:2',
    'A4:8 -:2 E4:2 F#4:2 A4:2',
    'B4:2 A4:3 F#4 D4:6 -:4',
]

LOW = [
    '-:3 F#4 A4:2 F#4:2 D4:3 C#4 D4:3 -',
    '-:2 C#4:2 D4:2 F#4:3 E4 C#4:4 -:2',
    'B3:2 D4:2 F#4:3 A4 B4:4 A4:2 G4:2',
    'F#4:5 - E4:2 C#4:2 A#3:2 -:2 C#4:2:.8',
    'D4:3 F#4 B4:3 A4 F#4:2 D4:2 C#4:2 D4:2',
    'E4:6 -:2 D4:2 F#4:2 A4:3 -',
    'G4:4 B4:2 A4:2 G4:2 F#4:2 E4:2 D4:2',
    'C#4:3 E4 F#4:4:1:-.95 -:3 G4 F#4:2 E4:2',
]

UP = [
    '-:2 D5:2 B4:3 A4 F#4:3 D4 C#4:2 D4:2',
    'F#4:2 A4:2 B4:6:1:-.5 -:2 A4:2 F#4:2',
    '-:2 B4:4 F#4:2 G4:3 F#4 D4:2 B3:2',
    'A#3:4 C#4:2 E4:2 F#4:4 -:2 A#4:2',
    'B4:4:1:-1.6 A4:2 F#4:2 D4:3 E4 F#4:4',
    'E4:3 - F#4:2 A4:2 B4:4 -:2 A4:2',
    'G4:4 F#4:2 E4:2 B4:3 A4 G4:2 F#4:2',
    'E4:4 C#4:4 A#3:4 -:2 F#4:2',
]

RISE = [
    'G4:3 A4 B4:4 -:2 A4:2 B4:2 D5:2',
    'C#5:2 A4:3 F#4 E4:4 F#4:2 A4:4',
    'B4:3:1:-1 A4 B4:2 D5:2 F#5:4 E5:2 D5:2',
    'E5:7:1:-.5:-.8 -:5 E4:2 F#4:2'
]

GUITAR = [
    '-:2 B3:3 D4 E4:4 G4:2 F#4:2 E4:2',
    'D4:2 F#4:2 A4:5 - -:2 D5:2 C#5:2',
    'B4:4 A4:2 G4:3 F#4 D4:4 -:2',
    '-:2 C#4:2 E4:2 G4:2 A4:4:1:-.5 -:2 C#5:2',
    'D5:3 B4 G4:2 E4:2 F#4:2 G4:2 B4:3 A4',
    'A4:3:1:-.5 C#5 F#5:4 E5:2 C#5:4 A4:2',
    'B4:4:1:-1.9 D5:3 C#5 B4:3 A4 F#4:4',
    'E4:3 C#4 A#3:4 C#4:4 -:2 F#4:2',
]


def machine(b, i, level, fill=False, cymbal=False, spare=False):
    if cymbal:
        b.hit('crash',0,.129,p=.43,r=.29)
    if fill:
        kicks = [0,4,8,14]
    elif spare:
        kicks = [0,6,10] if i%2 else [0,8,11]
    else:
        kicks = [0,4,8,12]+([15] if i%8==2 else [])
    for k in kicks:
        b.hit('kick',k,(.61 if k in (0,8) else .52)*level,r=.032)
    for k in ([4] if fill else [4,12]):
        if 12<=i<20:
            b.hit('rim',k,.289*level,r=.245,speed=1.029,late=.013,d=.053)
            b.hit('snap',k,.171*level,r=.155,speed=.881,late=.009)
        else:
            b.hit('snare',k,.355*level,r=.19,late=.008)
        if not spare:
            b.hit('clap',k,.157*level,p=-.13,r=.26,late=-.009)
    if not fill and i%4 in (1,3):
        b.hit('snap',15,.081*level,p=.18,r=.22,speed=.89)
    for k in range(0,11 if fill else 16,2):
        if k%4==2 and not spare and k in ([6,14] if i%2 else [2,10,14]):
            b.hit('open',k,.119*level,p=.17,r=.165,speed=1.12)
        else:
            vol = .115 if k%4==2 else .073
            b.hit('hat',k,vol*level,p=.23,r=.14,speed=.99+.026*(k%3))
    if not spare:
        for k in (1,3,5,7,9,11,13,15):
            if k>=10 and fill:
                continue
            b.hit('shaker',k,(.069 if k%4==3 else .041)*level,p=-.43,r=.17,
                  speed=.92+.04*(k%3),late=-.008)
        if i%4==2:
            b.hit('tamb',11,.106*level,p=-.34)
    if fill:
        for t,k,power in [(10,1.48,.22),(11,1.41,.15),(12,1.19,.24),
                          (13.5,.92,.23),(14.5,.82,.16),(15,.748,.24)]:
            b.hit('tom',t,power*level,p=.33-(t-10)*.129,r=.24,speed=k)


def low_end(b,i,root,fifth,next_root,level,spare=False):
    root, fifth = midi(root), midi(fifth)
    up = root+12
    pickup = midi(next_root)
    pickup += (1 if pickup<=root else -1)
    if spare:
        seq = [(0,root,5),(6,fifth,1.65),(8,up,2),(11,root,4.4)]
    elif i%4==3:
        seq = [(0,root,1.82),(2,up,1.48),(4,root,1.33),(5.75,fifth,1.85),
               (8,up,1.4),(10,root,1.3),(11,fifth,.76),(12,root,1.7),(14,pickup,1.65)]
    elif i%2:
        seq = [(0,root,2.76),(3,root,.72),(4,up,1.72),(6,fifth,1.5),(8,root,1.84),
               (10,up,1.41),(12,root,1.7),(14,up,1.79)]
    else:
        seq = [(0,root,1.84),(2,up,1.5),(4,root,1.73),(6,up,1.72),(8,root,2.64),
               (11,fifth,.71),(12,root,1.62),(14,up,1.38)]
    for pos,n,length in seq:
        v = .355 if n==root else .276
        b.play('pulse',pos,n,length,v*level,r=.016,late=.007)


def backing(b,i,key,full,arp,level):
    root,fifth,voicing = CHORDS[key]
    ns = [midi(n) for n in voicing.split()]
    b.chord('silk',0,ns,14.5,.091*level,width=.63,r=.27,rise=.065)
    # Left/right counterstrokes leave room on beat one.
    for t,gate,vel in [(0,3.4,1),(6,1.53,.86),(11,1.45,.76),(14,1.38,.63)][:4 if full else 2]:
        b.chord('keys',t,ns[1:],gate,.117*level*vel,p=-.245,width=.26,
                strum=.043,r=.23,d=.061)
    if full:
        for t in ((3,7,10,14) if i%2 else (2,6,9,15)):
            b.chord('chop',t,[ns[1]+12,ns[2]+12,ns[3]+12],.56,.113*level,p=.40,
                    width=.18,strum=.028 if t%2 else -.041,r=.135)
    if arp:
        seq = [0,1,2,3,2,1,3,2] if i%2 else [0,2,1,3,2,1,3,1]
        for s,n in enumerate(seq):
            b.play('fizz',s*2+.01,ns[n]+12,1.11,(.062 if full else .091)*
                   level * (.81 if s%2 else 1),p=-.48+.16*n,r=.22,d=.16)


def build(preview=None):
    seq = INTRO + HOOK + VERSE*2 + LIFT + HOOK + BREAK + HOOK*2 + TAG
    song = Score(len(seq),116,seed=1987,swing=.022,human=.0022,room=1.31,
                 feedback=.28,preview=preview,adjustments={
                     'snare':-2.65,'crash':3.3,'shaker':2.1,'kick':-.85,'hat':2.1,
                     'clap':1.,'chop':1.1,'pulse':-.6,'tom':1.25,'brass':2.15})
    for i in range(song.nbars):
        b = song.bar(i)
        key = seq[i]
        root,fifth,voicing = CHORDS[key]
        next_root = CHORDS[seq[(i+1)%len(seq)]][0]
        hook = 4<=i<12 or 32<=i<40 or 48<=i<68
        thin = 12<=i<20 or 40<=i<44 or i==68
        if i<4:
            backing(b,i,key,False,True,.83+.07*i)
            b.chord('bell',0,voicing.split()[1:],6,.075,p=.19,d=.19)
            if i in [1,2,3]:
                low_end(b,i,root,fifth,next_root,.77,True)
            if i==0:
                b.line('solo','-:2 F#4:3 A4 B4:5 D5 C#5:2 B4:2',.219,d=.275)
            if i==1:
                b.line('solo','A4:6 F#4:4 E4:4 -:2',.207,d=.24)
            if i==2:
                b.line('solo','-:2 D4:2 G4:2 F#4:2 A4:4 B4:4',.245,d=.24)
                machine(b,i,.69,spare=True)
            if i==3:
                b.hit('wash',7,.152,p=-.21)
                b.line('solo','A4:8 -:4 E4:2 F#4:2',.243,d=.22)
                machine(b,i,.83,fill=True)
            continue
        if i>=70:
            if i==70:
                b.hit('crash',0,.154,p=-.26,r=.31)
                b.hit('kick',0,.57,r=.055)
                b.play('pulse',0,'D2',9,.359,r=.067)
                b.chord('silk',0,voicing,18,.095,width=.61,r=.38)
                b.chord('keys',0,voicing,14,.165,strum=.19,r=.35,d=.26)
                b.play('solo',0,'D5',6,.234,r=.36,d=.29,bend=-.86)
                b.line('bell','-:5 A4:2 C#5:2 E5:2 F#5:5',.119,p=.26,r=.43,d=.28)
            continue
        if i==69:
            b.hit('wash',7,.136,p=-.3)
        fill = i in [11,19,27,31,39,47,55,63,69]
        machine(b,i,.91 if thin else 1,fill,i in [4,20,32,40,48,56,64],spare=thin)
        low_end(b,i,root,fifth,next_root,.91 if thin else 1,thin)
        backing(b,i,key,hook or 20<=i<28,
                (i<12 or 26<=i<40 or i>=48),.83 if thin else 1.)
        if hook:
            j = i-4 if i<12 else i%8
            answer = 56<=i<64
            if i<64:
                b.line('solo',ANSWER[j] if answer else TUNE[j],
                       .269 if answer else .304,d=.204,r=.227,gate=.95)
            if 32<=i<40 or 48<=i<68:
                b.line('pluck',ANSWER[j] if answer else TUNE[j],
                       .153 if answer or i>=64 else .104,
                       shift=0 if answer or i>=64 else -12,p=.24,r=.24,d=.16)
            if j%4==3:
                b.chord('brass',10,voicing.split()[1:],1.8,.096,p=-.31,r=.16)
                b.chord('brass',13,voicing.split()[1:],1.21,.072,p=-.2,r=.22)
            if 56<=i<64:
                b.line('bell',ANSWER[j],.084,p=-.41,d=.21,r=.36,gate=.54,shift=12)
                if j==0:
                    b.line('pluck','B4:2 A4:2 F#4:2 G4:2',.237,p=.29,d=.25)
                if j==2:
                    b.line('pluck','F#4:2 A4:2 B4',.237,p=.26,d=.203)
                if j==7:
                    b.line('pluck','-:12 E4:2 F#4:2',.232,p=.25,d=.224)
            if i>=64:
                b.line('solo',TUNE[j],.237,d=.305,r=.34)
        elif i<28:
            j = (i-12)%8
            b.line('velvet' if i<20 else 'solo',LOW[j] if i<20 else UP[j],
                   .31 if i<20 else .274,d=.179 if i<20 else .221,gate=.938)
            if i%2:
                b.line('bell','-:10 '+voicing.split()[2]+':2 '+voicing.split()[3]+':4',
                       .112,shift=12,p=.41,r=.32,d=.32)
        elif i<32:
            b.line('cry',RISE[i-28],.296,r=.286,d=.21)
            if i==31:
                b.hit('wash',7,.158,p=.1)
        elif i<48:
            j = i-40
            b.line('pluck' if j<4 else 'cry',GUITAR[j],.36 if j<4 else .281,
                   r=.249,d=.244,gate=.96)
            if j<4:
                b.line('bell',GUITAR[j],.076,r=.37,p=-.33,gate=.66)
            if j==7:
                b.hit('wash',7,.147)
        else:
            b.line('solo','B4:3 A4 G4:2 F#4:2 D4:4 -:2 G4:2' if i==68 else
                   'A4:4:1:-.9 C#5:4 E5:6:1:.4:-.5 -:2',.286,r=.27,d=.189)
    return song.mix(fade=4.5,presence=.137,automation=[
        (0,-2.22),(2,-1.92),(4,0),(11.75,0),(12.28,-1.42),(19,-1.05),
        (20,-.28),(28,-.5),(31.8,.21),(39.82,.22),(40.3,-1.61),
        (43.7,-1.32),(47.5,.13),(48,.35),(55.89,.32),(56.4,-.41),
        (63.85,-.21),(64.31,.42),(69,.37),(71,-1.97)])

