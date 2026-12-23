"""Dorćol 7 • Brass and reed dance, grouped 2+2+3 in seven eighths."""
from studio import Score, midi

TITLE = 'Dorćol 7'
STYLE = 'Balkan funk'

CHORDS = {
    'D': ('D2','A2','F3 A3 D4 F4'),
    'G': ('G1','D2','Bb3 D4 F4 G4'),
    'A': ('A1','E2','G3 Bb3 C#4 E4'),
    'B': ('Bb1','F2','F3 Bb3 D4 G4'),
    'C': ('C2','G2','E3 Bb3 C4 G4'),
    'F': ('F1','C2','A3 C4 E4 F4'),
    'E': ('E2','Bb2','G3 Bb3 D4 E4'),
    'L': ('A1','D2','F3 A3 D4 E4'),
    'H': ('A1','E2','G3 A3 C#4 F#4'),
}
HEAD = 'DDGADBAD'
VERSE = 'FCGDBEAD'
SOLO = 'DGADEAGH'
STOP = 'DDGADDGA'

# Lead trumpet, clarinet replies and a lower, harmonized trumpet part.
HEAD_A = [
    'C#5:.43:.72 D5:2.57:1.12 E5 F5:2 D5:2 A4:2 C#5 D5 E5:2',
    'F5:2 E5 D5 A4:2 F4:2 D4:3:1:-.3 A4 F4:2',
    'G4:2 Bb4:2 D5:3 C5 Bb4:2 A4 G4 F4:2',
    'E4:2 A4:2 C#5 E5 C#5:2 Bb4 A4 G4 F4 E4:2',
    'D4:2 F4:2 A4:4:1:-1.1 D5:3 C#5 D5:2',
    'F5:3:1:-.6 E5 D5 Bb4 G4:2 F4:2 G4:2 Bb4:2',
    'A4:2:1:-.65 C#5:2 E5:2 G5:2 F5 E5 D5 C#5 Bb4 A4',
    'D5:4:1:-1.1 -:2 D5:.65 A4:1.35 F4:2 D4:2:1:.2:-.8 -:2'
]
HEAD_B = [
    'A4:3 C#5 D5:2 A4:2 F4:2 A4 F4 G4:2',
    'A4:2 G4 F4 D4:2 A3:2 F3:3 D4 A3:2',
    'D4:2 G4:2 Bb4:3 A4 G4:2 F4 D4 Bb3:2',
    'C#4:2 E4:2 A4 C#5 A4:2 G4 E4 E4 D4 C#4:2',
    'A3:2 D4:2 F4:4 A4:3 G4 A4:2',
    'D5:3 C5 Bb4 G4 D4:2 D4:2 D4:2 G4:2',
    'E4:2 A4:2 C#5:2 E5:2 D5 C#5 Bb4 A4 G4 E4',
    'A4:4 -:2 A4 F4 D4:2 A3:2 -:2',
]
REED = [
    '-:2 A4 C5 E5:2 D5 C5 A4:2 C5:2 F5:2',
    'E5:3 D5 C5:2 Bb4:2 G4:3 A4 Bb4:2',
    'A4:.44 Bb4:1.56 D5:2 G5:2 F5:2 D5 C5 Bb4 A4 G4:2',
    'F4:4:1:-1 -:2 A4 D5 F5:2 E5 D5 A4:2',
    'Bb4:3 D5 F5 E5 D5:2 G4:3 F4 G4:2',
    'E4 G4 Bb4 D5 E5:3 D5 Bb4:2 G4 F4 E4:2',
    'C#4:2 E4:2 A4:3 Bb4 C#5:3 E5 C#5:2',
    'D5:2 C#5 D5 F5:4 D5:2 A4:2 F4:2'
]
TALK = [
    'F4:2 A4:2 C5:3:1:-.5 D5 C5:2 F5:3 E5',
    'E5:4 C5 Bb4 G4:2 C5:3 Bb4 A4:2',
    'G4:2 Bb4 D5 F5:2 D5:2 Bb4:2 D5:2 G5:2',
    'F5:4:1:-.45 E5:2 D5:2 A4 G4 F4 E4 D4:2',
    '-:2 D4:2 F4:2 G4:2 Bb4:2 D5:2 F5:2',
    'E5:3 D5 E5 D5 Bb4:2 G4:4 -:2',
    'A4 Bb4 C#5 D5 E5:3 G5 F5:2 E5 D5 C#5:2',
    'D5:5:1:-1:-.35 - A4:2 D5 A4 F4:2 D4:2'
]
IMPROV = [
    '-:2 D4 F4 A4:3 G4 F4 E4 D4 F4 A4 C5',
    'Bb4:2 D5:3 Bb4 G4:2 D4:3 - F4:2',
    'E4 A4 Bb4 C#5 E5:2 G5:2 E5 C#5 Bb4 A4 G4 E4',
    'F4:2 A4:2 D5:2:1:-.85 A4 D5 F5:2 E5 D5 C#5 D5',
    'E5:3 D5 Bb4:2 G4:2 E4 G4 Bb4 D5 E5 D5',
    'C#5 E5 A5:2 G5 F5 E5:2 C#5:3 Bb4 A4:2',
    'G4:3 Bb4 D5 C5 Bb4:2 G4 D4 F4 G4 A4 Bb4',
    'C#5:4 E5:2 F#5:2 G5:3:1:.5:-1 E5 C#5:2'
]
SHOUT = [
    'D5:2 -:2 F5:2 -:2 A4:2 D5:2 F5:2',
    '-:4 D5 A4 F4 D4 -:2 A4:2 F4:2',
    'G4:2 Bb4:2 D5:4:1:-.7 -:4 D5:2',
    'C#5:3 E5 G5:2 E5:2 C#5 Bb4 A4:2 -:2',
    'A4:4:1:-1.1 -:2 A4 F4 D4:2 -:4',
    '-:2 F4 A4 D5:2 C#5 D5 F5:2 E5:2 D5:2',
    'G5:2:1:-.7 D5:2 Bb4:2 G4:2 D5:2 -:2 G4:2',
    'A4:2 Bb4 A4 C#5:3 E5 G5 F5 E5 D5 C#5:2'
]


def rhythm(b,i,weight,thin=False,breaks=False):
    for t in ([0,8] if thin else ([0,6,8,12] if i%2 else [0,3,8])):
        b.hit('boot',t,weight*(.625 if t in (0,8) else .348),r=.046,speed=.974)
    if not thin:
        b.hit('snug',4,.347*weight,r=.17,late=.008)
        if not breaks:
            b.hit('rim',10,.225*weight,p=-.17,r=.22,speed=.889)
            b.hit('snap',13 if i%2 else 7,.128*weight,p=-.11,r=.19)
    else:
        b.hit('rim',4,.201*weight,p=-.19,r=.13)
    # Group the last three eighths with alternating hands on the drum.
    for t in ([0,4,8,11] if i%2 else [0,4,7,8,12]):
        vol = .199 if t in (0,4,8) else .131
        b.hit('doum',t,vol*weight,p=.25,r=.174,speed=.96 if t%2 else .891)
    for t in ([2,5,6,9,10,12,13] if i%2 else [3,6,10,11,13]):
        b.hit('tak',t,(.14 if t%2==0 else .091)*weight,p=.36,r=.19,speed=1.11 if t%2 else .94)
    for t in range(0,14,2):
        sound = 'open' if not thin and t==(6 if i%2 else 12) else 'hat'
        b.hit(sound,t,(.105 if t in (0,4,8) else .082)*weight,p=-.31,
              speed=1.17 if sound=='open' else 1.06,r=.138)
    if not thin:
        for t in range(1,14,2):
            b.hit('shaker',t,(.074 if t%4==3 else .055)*weight,p=-.49,
                  speed=.94+(t%3)*.073,r=.168,late=-.009)
        b.hit('tamb',4,.105*weight,p=-.19,r=.14)
    if breaks:
        for t in (9,10,11,12,12.5,13):
            b.hit('tom' if t in (9,11) else 'snug',t,
                  weight*(.136 if t%2 else .233),speed=.93+(t%3)*.09,
                  p=.08-(t-9)*.091,r=.197)


def section(b,i,key,level,sparse=False):
    root,fifth,notes = CHORDS[key]
    root, fifth = midi(root),midi(fifth)
    ns = [midi(n) for n in notes.split()]
    if i%2:
        bass = [(0,root,2.7),(3,root,.6),(4,fifth,2.3),(7,root+12,.8),
                (8,root,2.41),(11,fifth,.71),(12,root+12,1.43)]
    else:
        bass = [(0,root,3.17),(4,fifth,1.6),(6,root,1.41),(8,root+12,1.68),
                (10,fifth,1.68),(12,root,1.51)]
    for pos,n,length in bass:
        if sparse and pos%4:
            continue
        b.play('pick',pos,n,length,level*(.369 if n==root else .328),r=.051,
               bend=-.57 if pos==8 else 0,late=.006)
    for t in (2,6,10):
        b.chord('chop',t,[n+12 for n in ns[:3]],.82,.169*level,p=-.32,
                width=.16,r=.193,strum=-.036 if t==6 else .044)
        b.chord('box',t,ns,.91 if t==10 else 1.37,.132*level,p=.41,
                width=.24,r=.175,strum=.011,late=.005)
    if not sparse:
        b.chord('keys',.07,ns,3.42,.117*level,p=-.13,width=.25,
                r=.127,strum=.035)
        if i%2:
            b.chord('keys',8.05,ns,2.7,.093*level,p=-.23,width=.29,
                    r=.146,strum=.024)
        b.chord('chop',11.97,ns[1:],.77,.132*level,p=-.375,r=.16,strum=-.049)


def horns(b,text,v,lower='',answer=False):
    b.line('brass',text,v,p=-.13,r=.253,d=.059,gate=.892,loose=.072)
    # A small timing and pitch difference keeps the close mics separate.
    b.line('brass',text,v*.49,p=.235,r=.24,late=.011,detune=.108,gate=.81,loose=.07)
    if lower:
        b.line('wire',lower,v*.61,p=-.38,r=.226,late=.018,gate=.837)
    if answer:
        b.line('box',text,v*.21,p=.32,r=.21,late=.007,gate=.859)


def stabs(b,key,times,v):
    ns = [midi(n) for n in CHORDS[key][2].split()]
    for pos,length in times:
        b.play('wire',pos,ns[0],length,v,p=-.25,r=.21,fall=-.45)
        b.play('brass',pos,ns[1],length,v*.92,p=.19,r=.22,bend=-.41)
        b.play('brass',pos,ns[2],length,v*.98,p=.34,r=.23,bend=-.21)


def build(preview=None):
    seq = 'DDGA' + HEAD*2 + VERSE*2 + HEAD + SOLO*2 + STOP + HEAD*2 + 'DBAD'
    song = Score(len(seq),128,width=14,seed=633,swing=.078,human=.0038,
                 room=1.02,echo=2,feedback=.22,tail=2.1,preview=preview,
                 adjustments={'snug':-1.25,'boot':-1.2,'shaker':3.8,'tamb':2.7,
                              'pick':-1.5, 'brass':-.69,'reed':-.77,'hat':1.4,
                              'crash':2.2,'box':-.8,'tak':-.2,'chop':.6,
                              'tom':1.5,'wire':1.})
    for i in range(song.nbars):
        b = song.bar(i)
        key = seq[i]
        j = (i-4)%8
        if i<4:
            if i==0:
                b.line('reed','-:2 F4 A4 D5:3 C#5 D5:2 F5:2 E5:2',.28,r=.235,d=.097)
                stabs(b,key,[(0,1.57),(4,1.5),(8,1.45)],.155)
            if i==1:
                b.line('reed','D5:2 A4:2 D5:2 C#5 D5 F5:2 E5 D5 A4 F4',.27,r=.225)
            if i==2:
                stabs(b,key,[(0,2.4),(4,2.12),(8,3.4)],.179)
                b.line('reed','G4:2 Bb4:2 D5:4 G5:3 F5 D5:2',.235,r=.22)
            if i==3:
                horns(b,HEAD_A[6],.264)
            rhythm(b,i,.63+.11*i,thin=i<2,breaks=i==3)
            if i>0:
                section(b,i,key,.94,True)
            continue
        if i==len(seq)-1:
            b.hit('boot',0,.64,r=.061)
            b.hit('crash',0,.194,r=.26,p=-.41,speed=.87)
            b.play('pick',0,'D2',5,.424,r=.077)
            b.chord('box',0,CHORDS['D'][2],8,.154,r=.29)
            horns(b,'D5:8:1:-1.9:-1.8 -:6',.336,'A4:8 -:6',True)
            b.play('wire',0,'D3',7.6,.229,p=-.34,r=.24)
            continue
        sparse = i in range(20,28) or i in range(44,52) or i in range(60,68)
        if i in [4,12,20,28,36,44,52,60,68,76,84]:
            b.hit('crash',0,.156,p=-.47,r=.26,speed=.97+(.115 if i%3 else 0))
        if i in range(60,68):
            horns(b,SHOUT[j],.338)
            if j%2==0:
                stabs(b,key,[(0,1.56),(4,1.55)],.14)
            if j>=4:
                section(b,i,key,.97,True)
            rhythm(b,i,.921,thin=j<6,breaks=j==7)
            if j%2:
                b.hit('clap',4,.209,p=.23)
                b.hit('clap',8,.15,p=.18)
            continue
        rhythm(b,i,.91 if sparse else 1,thin=sparse,breaks=j==7 or i==86)
        section(b,i,key,.948 if sparse else 1.,sparse=sparse)
        if i<20 or 36<=i<44 or 68<=i<84 or i>=84:
            if i>=84:
                j = i-80
            horns(b,HEAD_A[j],.319,
                  HEAD_B[j] if (i>=12 or j%2) else '',i in range(36,44))
            if i>=76 or 12<=i<20:
                b.line('reed',HEAD_A[j],.083 if i<76 else .111,r=.2,
                       p=.38,shift=-12,gate=.84,detune=-.075)
            if i in range(68,84):
                b.hit('clap',4,.175,p=-.09,r=.19)
                if j%2==0:
                    b.hit('ride',8,.121,p=.41,r=.22)
            if j==7:
                stabs(b,key,[(12,1.3)],.176)
        elif 20<=i<36:
            if i<28:
                b.line('reed',REED[j],.294,r=.253,d=.079,gate=.912,p=.063)
                if j%2:
                    stabs(b,key,[(0,1.45),(4,1.42),(8,1.38)],.116)
            else:
                if j in (0,1,4,5):
                    horns(b,TALK[j],.309)
                else:
                    b.line('reed',TALK[j],.305,r=.236,d=.066,gate=.916,p=.101)
                    stabs(b,key,[(0,1.63),(8,1.36)],.136)
        elif 44<=i<60:
            if i<52:
                b.line('pluck',IMPROV[j],.368,r=.23,d=.113,p=-.04,gate=.934)
                b.line('box',IMPROV[j],.117,r=.194,p=.263,gate=.771)
                if j%2:
                    stabs(b,key,[(4,1.72),(8,2.45)],.13)
            else:
                b.line('reed',IMPROV[j],.287,r=.224,d=.083,p=.09,gate=.92)
                stabs(b,key,[(0,1.28),(4,1.44),(8,1.31)] if j%2 else [(2,1.54),(10,1.3)],.15)
    return song.mix(fade=1.81,automation=[
        (0,-1.26),(3.17,-.48),(4,.12),(12,-.26),(19.72,.31),(20.3,-1.64),
        (27,-1.55),(28,-.18),(35.6,-.09),(36,.38),(43.66,.39),(44.36,-1.52),
        (51.5,-1.14),(52,.1),(59.74,-.02),(60.5,-1.14),(63.6,-1.24),
        (68,.39),(74.9,.11),(76.25,.58),(86.76,.73),(87.77,-.27)])

