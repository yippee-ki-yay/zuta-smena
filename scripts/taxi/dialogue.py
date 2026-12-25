"""Record the cab conversations: passengers and the driver, once, offline.

  OPENROUTER_API_KEY=... FFMPEG=/path/to/ffmpeg python3 scripts/taxi/dialogue.py [clip ...]

With no names every missing clip is made; naming clips (f2-hurry, d-idiot, or a line such as
hurry for all four passengers) records them again; --mix only repeats the mix. Words are in
src/taxi/dialogue.json, destinations in stops-voice.json, and src/taxi/topics.json lists the
subjects that belong to one passenger only. Raw takes stay in .cache/cab-voices.
"""
import concurrent.futures as cf, json, os, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from speech import NATIVE, RATE, join, record, seconds

OUT, RAW = ROOT / 'public/audio/dialogue', ROOT / '.cache/cab-voices'
CAST = {
    'f': ('Aoede', 'A lively Belgrade woman in her late twenties, a taxi passenger.'),
    'f2': ('Sulafat', 'A warm, chatty Belgrade woman in her fifties, a taxi passenger.'),
    'm': ('Achird', 'A friendly Belgrade man in his thirties, a taxi passenger.'),
    'm2': ('Rasalgethi', 'A grumbling but likeable Belgrade man in his sixties, a taxi passenger.'),
    'd': ('Alnilam', 'A gruff Belgrade taxi driver in his fifties, a heavy smoker with a gravelly voice, tired of traffic.'),
}
CALM = ' Speaking casually inside a car, the way people really talk, not reading aloud.'
MOOD = {
    'angry': ' Suddenly annoyed and loud, snapping at the driver.',
    'scared': ' Startled and frightened, raising the voice.',
    'hurried': ' Impatient, in a hurry.',
    'moan': ' Complaining, world-weary small talk.',
    'happy': ' Cheerful and amused.',
    'sleepy': ' Drowsy, half asleep.',
    'curse': ' Swearing under the breath at the traffic, exasperated, spontaneous, comic timing.',
    'shout': ' Shouting out of the window at another driver, furious, comic timing.',
    'dry': ' Dry, shrugging, seen it all.',
    'warm': ' Good-humoured and warm, a grin in the voice.',
    'tale': ' Holding forth to a passenger with a grin, something he has told a hundred times, unhurried, natural pauses, comic timing.',
    'gossip': ' Chatting to the taxi driver like an old friend, opinionated and animated, natural pauses, comic timing.',
}
MOODS = {
    'angry': 'watch careful turn tank jam killus watch2 watch3 watch6 killus3 killus4 bump3 turn3 slower4 slower9', 'scared': 'slower2 slower3 slower5 slower6 slower8 mama2 mama3 mama4 mama5 mama6 watch4 watch5 killus2 bump2 bump5 alive slower mama awake frosting bump teeth living', 'hurried': 'late hurry deadline missed keys hurry2 hurry3 hurry6 late2 late3',
    'moan': 'prices roadworks kafana youth neighbour pension rough gone later rain weather hurry4 hurry5 jam2 jam3 jam4 rough2 rough3 rough4 turn2',
    'happy': 'thanks2 thanks3 thanks4 thanks5 greeting2 greeting3 greeting4 turn4 turn5 bump4 slower7 hello wave smile tune made tiers thanks slept wow laugh',
    'sleepy': 'snooze', 'curse': 'd-damn d-hole d-axle d-spoon d-paint d-where d-bumper d-parked',
    'shout': 'd-idiot d-faster d-horn d-licence d-blow d-late d-over d-carpet',
    'dry': 'd-work d-traffic d-fastest d-order d-garage d-oldhole d-who d-chopper d-shortcut d-card d-agree d-no d-heard d-mine d-god '
           'd-horoscope d-burek d-dream d-draught d-cup d-bag d-goal d-tattoo d-catfish d-knee',
    'warm': 'd-stroll d-tyres d-eyes d-slowing d-fallapart d-scenic d-awake d-piston d-earlier d-notrain d-buff d-tough d-relax d-proud d-buckle d-notime d-fuckit d-bravo d-bangs d-viral d-ajvar d-biscuit d-married d-cousin d-baby d-lap d-plum',
    'tale': 'd-money d-germany d-francuska d-yugo d-doctor d-wedding d-wisdom d-son d-lottery d-city d-gps d-famous d-parking d-diet d-bus '
            'd-goodday d-tram d-scooter d-zika d-singer d-climate d-rain d-night',
}
TOPICS = json.loads((ROOT / 'src/taxi/topics.json').read_text())
owner = {talk[0]: who for who, talks in TOPICS.items() for talk in talks}
mood = {line: MOOD['gossip'] for line in owner} | {line: MOOD[m] for m, lines in MOODS.items() for line in lines.split()}


def script():
    lines = json.loads((ROOT / 'src/taxi/dialogue.json').read_text())
    places = json.loads((ROOT / 'scripts/taxi/stops-voice.json').read_text())
    clips = {}
    for key, (_, female, *male) in lines.items():
        if key.startswith('d-'):
            clips[key] = ('d', key, female)
            continue
        for who in [owner[key]] if key in owner else ('f', 'f2', 'm', 'm2'):
            clips[f'{who}-{key}'] = (who, key, male[0] if male and who[0] == 'm' else female)
    for place, text in places.items():
        for who in ('f', 'f2', 'm', 'm2'):
            clips[f'{who}-to-{place}'] = (who, 'to-' + place, text)
    return clips


def make(name, who, key, text, fresh):
    voice, style = CAST[who]
    take, dry, draft = RAW / (name + '.pcm'), RAW / (name + '.dry'), RAW / (name + '.mp3')
    if fresh or not take.exists():
        record(voice, style + mood.get(key, CALM) + NATIVE, text, take)
    speech = join([take], gap=.02)
    dry.write_bytes(speech.tobytes())
    subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'), '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', str(dry),
                    '-af', 'highpass=f=90,acompressor=threshold=-21dB:ratio=2.6:attack=6:release=120:makeup=1.5,alimiter=limit=0.89',
                    '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '48k', str(draft)], check=True)
    length = seconds(draft)
    # A runaway take rambles on after the line. Serbian runs at about 14 letters a second.
    if abs(length - len(speech) / RATE) > .25 or not .3 < length < 3.6 + len(text) / 8:
        take.unlink()
        raise RuntimeError(f'{length:.1f} s for "{text}"')
    draft.replace(OUT / (name + '.mp3'))
    return f'{name:24}{length:5.1f} s'


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    every = script()
    remix = '--mix' in sys.argv
    asked = [a for a in sys.argv[1:] if a != '--mix']
    todo = [n for n, (_, key, _t) in every.items() if (n in asked or key in asked if asked else remix or not (RAW / (n + '.pcm')).exists())]
    failed = 0
    with cf.ThreadPoolExecutor(int(os.environ.get('JOBS', 6))) as pool:
        jobs = {pool.submit(make, n, *every[n], bool(asked) and not remix): n for n in todo}
        for job in cf.as_completed(jobs):
            try:
                print(job.result(), flush=True)
            except Exception as e:
                failed += 1
                print('FAILED', jobs[job], e, flush=True)
    print(len(todo) - failed, 'made,', failed, 'failed')
