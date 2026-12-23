"""Noćna vožnja • A late ride in E minor, behind the beat."""
from numpy import sin, exp, maximum
from instruments import TAU, axis, noise
from studio import Score, midi

TITLE = 'Noćna vožnja'
STYLE = 'Downtempo'

CHORDS = {
    'C': ('C2','G2','E3 G3 B3 D4'),
    'B': ('B1','F#2','D3 F#3 A3 E4'),
    'E': ('E2','B2','G3 B3 D4 F#4'),
    'L': ('D2','A2','F#3 A3 B3 E4'),
    'A': ('A1','E2','C3 G3 B3 E4'),
    'D': ('D2','A2','F#3 C4 E4 B4'),
    'G': ('G1','D2','D3 F#3 A3 B3'),
    'F': ('F#1','C2','E3 A3 C4 F#4'),
    'H': ('B1','F#2','D#3 A3 C4 F#4'),
    'P': ('E2','B2','G#3 B3 D4 F4'),
    'M': ('Bb1','F2','D3 F3 A3 C4'),
    'N': ('Ab1','Eb2','C3 Eb3 G3 Bb3'),
    'S': ('B1','F#2','E3 A3 B3 F#4'),
    'R': ('E2','B2','G3 B3 E4 F#4'),
}
INTRO = 'CBER'
RIBBON = 'CBELCHER'
VERSE = 'ADGCFHEP'
BRIDGE = 'BMANGFSH'
OUTRO = 'CBELCHER'

NIGHT = [
    '-:2 E4:2 G4:3 A4 B4:6 D5:2',
    'A4:6:1:-.49 -:2 F#4:3 E4 D4:4',
    'B3:3 E4 G4:4 F#4:6 B3:2',
    'E4:5:1:.5 - D4:4 A3:2 D4:2 F#4:2',
    'G4:4:1:-1.06 B4:2 A4:2 G4:3 E4 D4:4',
    'F#4:7:1:-.45 - D#4:3 F#4 A4:4',
    'B4:4:1:-1.21 D5:3 B4 F#4:5:1:.7 - G4:2',
    'E4:10:1:.23:-.9 -:2 B3:2 D4:2',
]

WINDOW = [
    '-:3 E4 G4:3 B4 C5:4:1:-1 E5:2 D5:2',
    'B4:5 A4 F#4:2 E4:3 D4 C4:4',
    'B3:3 D4 A4:6:1:-.24 B4:2 D5:2 B4:2',
    'G4:6 -:2 E4:2 G4:2 A4 B4 D5:2',
    'C5:4 B4:2 A4:2 F#4:4 E4:2 D4:2',
    'D#4:3 F#4 A4:4:1:-.94 C5:2 B4:3 A4 F#4:2',
    'G4:3 B4 F#5:4:1:-1 D5:3 B4 A4:4',
    'G#4:7:1:.39 - E4:2 B3:3 D4 F4:2',
]

ROOFS = [
    '-:2 C4:3 E4 G4:2 B4:4:1:-.46 -:2 A4:2',
    'F#4:3 A4 C5:5:1:-.53 B4 A4:4 E4:2',
    'D4:3 F#4 B4:4 - A4:3 G4:2 D4:2',
    'E4:3 D4 C4:2 E4:2 G4:3 B4 D5:4',
    'A4:5 G4 F#4:2 E4:2 C4:2 A3:2 C4:2',
    'D#4:4:1:-1.3 - F#4:3 A4:3 B4 C5:2 F#4:2',
    'B4:8:1:.28:-.68 -:2 F#4:2 A4:2 G4:2',
    'E4:4 D4:4 G#3:3 B3 D4:4'
]

BRIDGE_A = [
    'D4:4 F#4:6 -:2 E4:2 A4:2',
    'F4:5:1:.73 - D4:2 A3:4 C4:4',
    'E4:5 G4 B4:6:1:-.28 C5:2 B4:2',
    'Bb4:4 G4:3 Eb4 C4:4 Eb4:4',
    'D4:4 F#4:2 G4:2 B4:6 A4:2',
    'A4:4 F#4:3 E4 C4:4 A3:4',
    'B3:4 E4:4 A4:4:1:-1.25 B4:2 C#5:2',
    'C5:4 B4:3 A4 F#4:4 D#4:4'
]

MOON = [
    'E4:2 G4:2 C5:5:1:-.72 B4 A4:3 G4 E4:2',
    'F#4:3 A4 D5:3 C5 B4:2 A4:2 F#4:2 E4:2',
    'G4:4:1:-1.52 B4:2 D5:2 F#5:4 - E5:3',
    'D5:3 B4 A4:4 F#4:4 E4:2 D4:2',
    'G4:4:1:-1 -:2 E4:2 B4:3 D5 E5:4',
    'D#5:4 F#5:5 E5 C5:2 A4:2 F#4:2',
    'B4:4:1:-.31 D5:2 F#5:2 B5:4:1:-1.14 A5:2 F#5:2',
    'E5:8:1:-.39:-1.54 -:2 B4:2 G4:2 F#4:2'
]


def rain(b,level,motion):
    # Synthetic wet glass and passing tyres stay behind the band.
    rng = b.s.rng
    t = axis(b.s.seconds*17)
    body = 1-exp(-t/.16)
    body *= exp(-maximum(0,t-b.s.seconds*14)/.16)
    for pan in (-.84,.84):
        y = (.62*noise(rng,t,240,1760) + .33*noise(rng,t,2700,7600))*body
        b.s.place('rain',b.pos,y,.015*level,p=pan,r=.21)
    if motion:
        y = (.32*noise(rng,t,92,550)+.83*noise(rng,t,870,3900))*body
        y *= exp(-((t-1.41)**2)/.381)
        b.s.place('passing',b.pos,y*(1-.3*t),.053*level,p=-.83,r=.38)
        b.s.place('passing',b.pos,y*t*.4,.062*level,p=.77,r=.34,late=.02)
    for _ in range(21):
        at = rng.uniform(.0,15.97)
        local = axis(.048)
        freq = rng.uniform(2170,4790)
        tap = sin(TAU*freq*(local+3.7*local**2))*exp(-local/.0078)
        b.s.place('rain',b.pos+at,tap,.016*level,p=rng.uniform(-.83,.83),r=.168)


def drums(b,i,weight,light=False,fill=False):
    if i%4==0:
        b.hit('ride',0,.092*weight,p=.42,r=.29,speed=.78)
    if not light:
        kicks = (0,3,8,10.5) if i%2 else (0,6,9,10)
    else:
        kicks = (0,7,10)
    for k in kicks:
        b.hit('soft',k,(.587 if k==0 else .47)*weight,r=.07)
    for k in [4,12]:
        b.hit('rim',k,.333*weight,p=.027,r=.258,speed=.78,late=.024,d=.047)
        b.hit('brush',k-.17,.213*weight,p=-.27,r=.21,speed=.8)
        if not light:
            b.hit('snap',k,.183*weight,p=-.1,r=.18,speed=.793,late=.017)
    if i%2:
        b.hit('rim',15,.076*weight,p=.21,r=.29,speed=.86,late=.011,d=.23)
    for t in range(0,16,2):
        hat = 'open' if not light and t in [6,14] else 'hat'
        level = .091 if t%4 else .069
        b.hit(hat,t,level*weight,p=.31,speed=.875 if hat=='hat' else .921,
              late=.017,r=.156)
    if not light:
        for t in [1,5,7,9,11,13,15]:
            b.hit('shaker',t,weight*(.046 if t%4==1 else .08),p=-.31,
                  speed=.82+(t%3)*.061,r=.17,late=-.014)
    if fill:
        for t in [10,11,13.5,14,15]:
            b.hit('tom',t,weight*(.143 if t%2 else .22),
                  p=-.138+(t-10)*.06,speed=1.13-.052*(t-10),r=.266)


def backing(b,i,key,next_key,level,light=False,arp=False):
    root,fifth,voicing = CHORDS[key]
    root, fifth = midi(root),midi(fifth)
    change = midi(CHORDS[next_key][0])
    ns = [midi(n) for n in voicing.split()]
    b.chord('cloud',-.07,ns,14.6,.108*level,width=.68,strum=.089,r=.297,rise=.098)
    b.chord('tine',.013,ns,5.52,.174*level,p=-.21,width=.31,strum=.082,r=.26,d=.133)
    if not light:
        b.chord('tine',7.19,ns[1:],3.3,.122*level,p=.24,width=.22,strum=-.053,r=.2,d=.22)
        b.chord('tine',14.1,ns[:3],1.45,.103*level,p=.12,width=.28,strum=.09,r=.3)
    if arp:
        for k,n in enumerate((1,2,0,3,2,1) if i%2 else (0,1,2,1,3,0)):
            b.play('bell',k*2+3,ns[n]+12,1.39,.063*level,p=.39-k*.19,
                   r=.34,d=.293)
    if light:
        low = [(0,root,6.42),(7,fifth,1.58),(9,root,5.63)]
    elif i%2:
        low = [(0,root,5.3),(6,fifth,1.45),(8,root+12,2.81),(11,root,3),(14,change+2,1.69)]
    else:
        low = [(0,root,5.56),(6,root+12,2.11),(9,fifth,2.4),(12,root,3.54)]
    for t,n,duration in low:
        b.play('slide',t,n,duration,(.326 if root==n else .239)*level,
               r=.067,bend=-1.94 if n==root+12 else -.21,late=.012)


def build(preview=None):
    seq = INTRO + RIBBON + VERSE*2 + BRIDGE + RIBBON*2 + OUTRO
    song = Score(len(seq),86,seed=4150,swing=.126,human=.0038,room=2.17,feedback=.365,
                 echo=3,repeats=4,tail=3.97,preview=preview,adjustments={
                     'rim':.23,'brush':1.1,'snap':-1.2,'soft':-1.05,
                     'shaker':3.4,'hat':2.1,'cloud':-.4,'slide':.2})
    for i in range(song.nbars):
        j = (i-4)%8
        b = song.bar(i)
        key = seq[i]
        nxt = seq[(i+1)%len(seq)]
        ns = CHORDS[key][2]
        if i<4:
            rain(b,1.1-i*.187,i==0)
            b.chord('cloud',0,ns,15,.125,width=.78,r=.34,rise=.123)
            b.chord('tine',0,ns,11,.161,p=-.17,width=.43,strum=.203,r=.33,d=.24)
            b.line('bell',NIGHT[i],.213,p=.18,r=.41,d=.29,gate=.733)
            if i>=2:
                b.play('slide',0,'E2',12,.266,r=.08,bend=-1.23)
                drums(b,i,.71,light=True,fill=i==3)
            if i==3:
                b.hit('wash',9,.141,p=-.3,speed=.916)
            continue
        if i in (4,12,20,28,36,44,52):
            b.hit('crash',0,.135,p=.37,r=.35,speed=.83)
        if i==59:
            rain(b,.99,False)
            b.chord('tine',0,ns,13,.153,width=.49,strum=.24,r=.394,d=.24)
            b.chord('cloud',0,ns,12,.093,width=.62,r=.42)
            b.play('slide',0,'E2',8,.254,r=.114,bend=-.423)
            b.line('bell','E5:7:1:.19 -:2 B4:2 F#5:2 E5:3',.132,r=.46,d=.306)
            continue
        light = 12<=i<20 or 28<=i<32 or 52<=i
        backing(b,i,key,nxt,.936 if light else 1.,light,
                arp=(i in range(20,28) or 44<=i<52))
        if i<56:
            drums(b,i,.903 if light else 1,light=light,fill=i in (11,19,27,35,43,51,55))
        if i in range(28,32) or i>=56:
            rain(b,.71,i in (28,57))
        if i<12 or i>=44:
            if i<52:
                b.line('velvet',NIGHT[j],.326,r=.337,d=.274,gate=.961)
                b.line('bell',NIGHT[j],.096,p=.281,r=.369,d=.19,gate=.61,
                       shift=12 if i>=44 else 0,detune=.033)
            else:
                b.line('bell',NIGHT[j],.213,p=.19,r=.374,d=.28,gate=.734)
                if j<4:
                    b.line('velvet',NIGHT[j],.168,p=-.213,r=.32,d=.229,gate=.883)
        elif i<20:
            b.line('flute',WINDOW[j],.29,p=-.079,r=.309,d=.271,gate=.926)
            if j%2==0:
                b.chord('pluck',10,ns.split()[1:],4,.112,width=.27,p=.225,
                        r=.326,d=.194,strum=.16)
        elif i<28:
            b.line('cry',ROOFS[j],.243,p=-.083,r=.363,d=.248,gate=.931)
            b.line('flute',ROOFS[j],.107,p=.176,r=.326,d=.237,gate=.887,
                   shift=-12)
        elif i<36:
            b.line('pluck',BRIDGE_A[j],.349,r=.326,d=.261,p=.118,gate=.954)
            b.line('bell',BRIDGE_A[j],.092,p=-.28,r=.39,d=.285,
                   shift=12,gate=.596)
            if j>=4:
                b.chord('silk',0,ns,12,.078,r=.357,width=.68)
            if j==7:
                b.hit('wash',9,.156,p=.327,speed=.933)
        else:
            b.line('cry' if j<4 else 'velvet',MOON[j],.261 if j<4 else .313,
                   r=.329,d=.257,gate=.954)
            if j>=4:
                b.line('bell',MOON[j],.113,p=.291,r=.363,d=.218,gate=.719)
    return song.mix(fade=3.86,presence=.21,automation=[
        (0,-1.87),(2,-1.39),(4,-.1),(11.5,.08),(12.53,-1.4),
        (19,-1.12),(20,.25),(27.65,.21),(28.55,-1.72),(31.75,-1.38),
        (35,-.16),(36,.17),(43.65,.11),(44,.55),(51.77,.52),
        (52.45,-1.08),(56,-1.65),(58.9,-2.23),(59.57,-2.87)])

