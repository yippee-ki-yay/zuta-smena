"""Record what people shout when the taxi knocks them down: public/audio/street, once, offline.

  OPENROUTER_API_KEY=... FFMPEG=/path/to/ffmpeg python3 scripts/people/shouts.py [clip ...]

With no names every missing clip is made; naming clips (f2-nista, or nista for everyone who says
it) records them again. Words are in src/people/shouts.json. All four voices have every cry and
the first four remarks. They share out the rest, so each remark has one woman and one man.
Raw takes stay in .cache/street-voices.
"""
import concurrent.futures as cf, json, os, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/taxi'))
import dialogue

dialogue.OUT, dialogue.RAW = ROOT / 'public/audio/street', ROOT / '.cache/street-voices'
dialogue.CAST = {
    'f': ('Laomedeia', 'A Belgrade woman of about thirty on the street, just knocked over by a taxi. Comic, over the top, not badly hurt.'),
    'f2': ('Gacrux', 'A tough Belgrade woman of about fifty on the street, just knocked over by a taxi. Comic, indignant, not badly hurt.'),
    'm': ('Fenrir', 'An excitable Belgrade man of about thirty on the street, just knocked over by a taxi. Comic, over the top, not badly hurt.'),
    'm2': ('Umbriel', 'A grumpy Belgrade man of about fifty on the street, just knocked over by a taxi. Comic, resigned, not badly hurt.'),
}
CRY = ' One short, sudden, loud cartoonish cry of pain as the car hits, nothing else.'
HOW = {
    'nista': 'Obviously lying, winded, far too cheerful.', 'osiguranje': 'Shouted triumphantly from the ground.', 'opet': 'Utterly fed up, disbelieving.',
    'uvek': 'Wailing at the sky, sorry for themselves.', 'kafa': 'Heartbroken, as if nothing else mattered.', 'burek': 'Dazed, then really worried.',
    'patike': 'Outraged.', 'slep': 'Furious, yelling after the car.', 'tablice': 'Threatening, yelling after the car.', 'horoskop': 'Bitter, betrayed.',
    'letim': 'Flying through the air, half terrified and half thrilled.', 'ziv': 'Amazed and relieved, then not so sure.', 'telefon': 'Praying, anxious.',
    'taksisti': 'Cursing after the car.', 'noga': 'Brave, defiant, in pain.', 'posao': 'Delighted.', 'lekar': 'Groaning, looking on the bright side.',
    'treci': 'Weary, counting.', 'svedok': 'Shouting to the whole street.', 'kosta': 'Groaning, already counting the money.', 'hvala': 'Bitterly sarcastic.',
    'kicma': 'Surprised and truly grateful.', 'hleb': 'Plaintive, in disbelief.', 'polako': 'Sarcastic, groaning.', 'mama': 'Whimpering like a child.',
    'snimio': 'Hopeful, to the bystanders.', 'zvezdica': 'Vindictive, yelling after the taxi.', 'trubni': 'Reproachful, exasperated.',
    'autobus': 'Told you so, groaning.', 'prvi': 'Amazed, flying through the air.', 'kolena': 'Moaning.', 'kosa': 'Moaning dramatically.',
}
words = json.loads((ROOT / 'src/people/shouts.json').read_text())
dialogue.mood = {key: CRY for key in words['cries']} | {key: ' ' + how + ' Shouted outdoors, quick.' for key, how in HOW.items()}


def script():
    clips = {}
    for kind in ('cries', 'remarks'):
        for i, (key, (_, female, *male)) in enumerate(words[kind].items()):
            for who in dialogue.CAST:
                if kind == 'cries' or i < 4 or i % 2 == who.endswith('2'):
                    clips[f'{who}-{key}'] = (who, key, male[0] if male and who[0] == 'm' else female)
    return clips


if __name__ == '__main__':
    dialogue.OUT.mkdir(parents=True, exist_ok=True)
    dialogue.RAW.mkdir(parents=True, exist_ok=True)
    asked, every = sys.argv[1:], script()
    todo = [n for n, (_, key, _t) in every.items() if (n in asked or key in asked if asked else not (dialogue.OUT / (n + '.mp3')).exists())]
    failed = 0
    with cf.ThreadPoolExecutor(int(os.environ.get('JOBS', 6))) as pool:
        jobs = {pool.submit(dialogue.make, n, *every[n], bool(asked)): n for n in todo}
        for job in cf.as_completed(jobs):
            try:
                print(job.result(), flush=True)
            except Exception as e:
                failed += 1
                print('FAILED', jobs[job], e, flush=True)
    print(len(todo) - failed, 'made,', failed, 'failed')
