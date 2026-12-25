"""Make the sounds that go with the five riders: public/audio/dialogue/fx-*.mp3, once, offline.

  OPENROUTER_API_KEY=... FFMPEG=/path/to/ffmpeg python3 scripts/taxi/effects.py [name ...]

The meter, the phone and the horns are synthesized here. Voices are cached takes from the same
speech model as the dialogue; naming a sound records its voice again. The wedding band is a
clip generated with Google Lyria 4, kept as .cache/cab-voices/brass-band.mp3.
"""
import array, math, os, pathlib, random, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from speech import RATE, join, record

OUT, RAW = ROOT / 'public/audio/dialogue', ROOT / '.cache/cab-voices'
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
VOICES = {
    'fx-gane-hiccup': ('Algenib', 'A very drunk man. Not words but sounds: one loud sudden drunken hiccup and right after it a small burp. Comic, very quick, no pause.', 'Hic! Brrp.'),
    'fx-gane-retch': ('Algenib', 'A cartoonish sound effect, no words: a drunk man is suddenly sick into a bag. One short, sudden, comic retch, over in a second.', 'Bleeugh!'),
    'fx-jovana-ring': ('Gacrux', 'A furious Serbian mother-in-law in her sixties, screaming down the phone, fast, outraged.' , 'Јована! Где си бре ти?! Врати се одмах!'),
    'fx-marija-breathing': ('Kore', 'A woman in labour doing fast breathing exercises. Not words: short, sharp, breathy puffs of air, very fast rhythm, strained, no pauses.', 'Hoo-hoo-hee! Hoo-hoo-hee!'),
}
fresh = set(sys.argv[1:])
rnd = random.Random(7)


def voice(name, squeeze=1.0, tone=''):
    """The take as floats, trimmed. Squeeze plays it faster without changing the pitch."""
    who, style, text = VOICES[name]
    take = RAW / (name + '.pcm')
    if name in fresh or not take.exists():
        record(who, style, text, take)
    return tool(join([take], gap=0).tobytes(), (tone + ',' if tone else '') + f'atempo={squeeze}')


def tool(pcm, chain, *source):
    source = source or ('-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-')
    run = subprocess.run([FFMPEG, '-loglevel', 'error', *source, '-af', chain, '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-'], input=pcm, capture_output=True, check=True)
    return [x / 32768 for x in array.array('h', run.stdout)]


def silence(length):
    return [0.0] * int(length * RATE)


def add(track, sound, at=0.0, level=1.0):
    start = int(at * RATE)
    track.extend([0.0] * (start + len(sound) - len(track)))
    for i, x in enumerate(sound):
        track[start + i] += x * level
    return track


def tone(hz, length, decay, partials=((1, 1.0),), slide=0.0, attack=400):
    """A struck note: its partials die away, the higher ones sooner."""
    out, phase = [], 0.0
    for i in range(int(length * RATE)):
        t = i / RATE
        phase += 2 * math.pi * hz * (1 + slide * t) / RATE
        out.append(min(1, t * attack) * min(1, (length - t) * 200) * sum(a * math.sin(phase * n) * math.exp(-t * decay * n ** .5) for n, a in partials))
    return out


def click(length=.02, decay=260, dull=.5):
    out, last = [], 0.0
    for i in range(int(length * RATE)):
        last += (rnd.uniform(-1, 1) - last) * dull
        out.append(last * math.exp(-i / RATE * decay))
    return out


def horn(low, length):
    """Two diaphragms a third apart, like the horns in src/audio/rush.ts."""
    out = []
    for i in range(int((length + .12) * RATE)):
        t = i / RATE
        a = 2 * math.pi * (low * t + low * .03 * math.exp(-t * 80) / 80)
        shape = (1 - math.exp(-t * 150)) * math.exp(-max(0, t - length) * 34)
        out.append(shape * (.28 * math.sin(a) + .2 * math.sin(a * 2) + .1 * math.sin(a * 3) + .13 * math.sin(a * 4)
                            + .18 * math.sin(a * 1.26) + .11 * math.sin(a * 3.78) + .05 * math.sin(a * 6.3)))
    return out


def meter():
    track = silence(1.05)
    for at in (0, .17, .34):
        add(track, click(.03, 190, .8), at, .9)
        add(track, tone(170, .05, 70), at + .004, .5)
        add(track, click(.02, 330, .9), at + .055, .5)
    return add(track, tone(1865, .55, 6, ((1, 1), (2.76, .45), (5.4, .2))), .5, .5)


def tap():
    track = silence(1.0)
    for at in (0, .11, .19, .34):
        add(track, click(.018, 300, .35), at, 1.1)
        add(track, tone(240, .035, 110), at, .4)
    add(track, tone(1175, .35, 9, ((1, 1), (2, .25))), .5, .4)
    return add(track, tone(1760, .45, 7, ((1, 1), (2, .25))), .62, .4)


def convoy():
    band = tool(b'', 'highpass=f=160,lowpass=f=4200,volume=1.3', '-ss', '0.4', '-t', '3.8', '-i', str(RAW / 'brass-band.mp3'))
    track = silence(3.8)
    add(track, band)
    # A wedding does not honk in time.
    for at, low, length, level in ((0, 392, .3, .3), (.42, 392, .3, .32), (.3, 330, .75, .3), (.95, 440, .16, .42), (1.18, 440, .16, .42), (1.4, 440, .5, .45),
                                   (1.3, 349, .9, .4), (2.0, 415, .2, .5), (2.28, 415, .2, .5), (2.1, 311, 1.2, .45), (2.6, 370, .2, .6), (2.85, 370, .75, .6)):
        add(track, horn(low, length), at, level)
    for i in range(len(track)):
        t = i / RATE
        track[i] *= (.22 + .78 * min(1, t / 3.1) ** 1.6) * min(1, t * 12) * min(1, (3.8 - t) / .3)
    return track


def ring():
    track = silence(.1)
    # Two bursts of a phone's marimba, the button, and then her.
    for at in (0, .5):
        for i, hz in enumerate((1319, 1047, 1319, 1568)):
            add(track, tone(hz, .16, 16, ((1, 1), (3.9, .25))), at + i * .1, .4)
    add(track, click(.02, 300, .5), 1.05, .7)
    shout = voice('fx-jovana-ring', 1.15, 'highpass=f=650,highpass=f=650,lowpass=f=2900,acompressor=threshold=-24dB:ratio=8:makeup=3')
    fade = shout[:int(1.75 * RATE)]
    for i in range(1, min(len(fade), 2400)):
        fade[-i] *= i / 2400
    return add(track, fade, 1.15, .75)


def hearts():
    track = silence(.9)
    at = 0.0
    for i in range(11):
        hz = 620 * 2 ** (rnd.choice((0, 2, 4, 7, 9, 12, 14)) / 12) * (1 + i * .03)
        add(track, tone(hz, .11, 26, ((1, 1), (2, .18)), slide=5.5), at, .34 + .02 * i)
        at += rnd.uniform(.04, .085)
    return add(track, tone(2093, .3, 11, ((1, 1), (2, .3))), at, .4)


def leaving():
    track = silence(.9)
    for i, hz in enumerate((784, 659, 523, 370)):
        add(track, tone(hz, .3 if i == 3 else .17, 9 if i == 3 else 13, ((1, 1), (3, .16)), slide=-1.1 if i == 3 else -.5), i * .19, .55)
    return track


def hiccup():
    return voice('fx-gane-hiccup', 1.0)


def retch():
    track = voice('fx-gane-retch', 1.1)
    # The bag.
    at = .1
    while at < len(track) / RATE - .08:
        add(track, click(rnd.uniform(.01, .04), rnd.uniform(90, 260), .95), at, rnd.uniform(.05, .2))
        at += rnd.uniform(.012, .06)
    return track


def breathing():
    return voice('fx-marija-breathing', 1.0)


# How loud each is next to the dialogue, as the level of its louder half.
SOUNDS = {'fx-gane-hiccup': (hiccup, .1), 'fx-gane-retch': (retch, .1), 'fx-nigel-meter': (meter, .06), 'fx-nigel-tap': (tap, .05), 'fx-jovana-convoy': (convoy, .1),
          'fx-jovana-ring': (ring, .07), 'fx-lana-hearts': (hearts, .06), 'fx-lana-leaving': (leaving, .07), 'fx-marija-breathing': (breathing, .08)}

if __name__ == '__main__':
    for name, (build, loud) in SOUNDS.items():
        if fresh and name not in fresh:
            continue
        track = build()
        step = RATE // 100
        level = sorted(math.sqrt(sum(x * x for x in track[i:i + step]) / step) for i in range(0, len(track) - step, step))
        level = level[len(level) // 2:]
        gain = min(loud / (sum(level) / len(level)), .89 / max(map(abs, track)))
        pcm = array.array('h', (int(32767 * max(-1, min(1, x * gain))) for x in track)).tobytes()
        subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '48k',
                        str(OUT / (name + '.mp3'))], input=pcm, check=True)
        print(f'{name:22}{len(track) / RATE:5.1f} s  gain {gain:.2f}')
