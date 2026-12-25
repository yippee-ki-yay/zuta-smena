"""The radio hosts: script, voices and mix for the DJ clips in public/audio/radio/dj.

  OPENROUTER_API_KEY=... FFMPEG=/path/to/ffmpeg python3 scripts/radio/dj.py [station/clip ...]

With no names every missing clip is made, from cached takes where there are any. Naming
clips records them again; --mix only repeats the mix. Speech is Google
Gemini 3.8 Flash TTS through OpenRouter. The raw takes stay in .cache/radio-dj.

hello-N    the station greeting, spoken over the first song after tuning in
intro-X    introduces song X.mp3, spoken over its opening bars
talk-N     banter and fun facts between two songs, mixed here over a quiet bed
"""
import array, concurrent.futures as cf, os, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from speech import NATIVE, RATE, join, record, seconds

OUT, RAW = ROOT / 'public/audio/radio/dj', ROOT / '.cache/radio-dj'
AIR = NATIVE + ' Live on air, close to the microphone.'
HOSTS = {
    'raka': ('Algenib', 'A warm, gravelly folk-radio host in his sixties. Smiling, unhurried, a born kafana storyteller.'),
    'goca': ('Gacrux', 'A witty folk-radio hostess in her fifties. Warm, cheeky, quick with a punchline.'),
    'zaki': ('Puck', 'A hyped nightclub radio DJ in his thirties. Loud, fast, grinning, big energy.'),
    'sanja': ('Leda', 'A glamorous pop-folk radio hostess in her late twenties. Playful, teasing, energetic.'),
    'beton': ('Charon', 'A late-night hip hop radio host in his forties. Deep, laconic, deadpan, relaxed.'),
    'iskra': ('Kore', 'A dry, sharp hip hop radio hostess in her thirties. Cool, ironic, confident.'),
}
BEDS = {'narodna': ('narodna/do-zore-na-savi.mp3', 24), 'turbo': ('tape-1.mp3', 32), 'rap': ('tape-3.mp3', 40)}

SCRIPT = {
    'narodna': {
        'hello-1': [('raka', 'Ćao svima, slušate Radio Narodna! Ovde Raka. Skuvajte kafu, pojačajte ton, i vozite polako.')],
        'hello-2': [('goca', 'Dobro veče, dobri ljudi, Radio Narodna je u etru! Ovde Goca. Ko peva, zlo ne misli, a ko vozi, neka gleda u put!')],
        'intro-gagarinovo-kolo': [('raka', 'Kreće Gagarinovo kolo! Ruke na volan, a noge neka igraju same.')],
        'intro-do-zore-na-savi': [('goca', 'Za sve koji noćas ne spavaju: Do zore na Savi.')],
        'intro-zuti-taksi': [('raka', 'Ovo ide za sve kolege u noćnoj smeni. Žuti taksi!')],
        'intro-drumovi': [('raka', 'Za one što voze noću, a ne pričaju šta voze: Drumovi bez tabli.')],
        'intro-kum': [('goca', 'Pravi kum sve čuje, a ništa ne zna. Kum na saslušanju!')],
        'intro-svadba': [('goca', 'Trista zvanica, a samo četvorica ne piju. Svadba pod istragom!')],
        'intro-limuzina': [('raka', 'Za sve koji još voze očev auto. Crna limuzina.')],
        'intro-povratak': [('raka', 'Jedna laganija, za one koji se vraćaju kući. Povratak u varoš.')],
        'intro-zlatni-zub': [('raka', 'Čovek je izgubio sve, a i dalje se smeje. Zlatni zub!')],
        'intro-harmonikas': [('goca', 'Svima je svirao, a nikome ništa nije rekao. Harmonikaš ćuti.')],
        'talk-1': [('raka', 'Jeste li znali da kolo ima svoje mesto na Uneskovoj listi? Od dve hiljade sedamnaeste!'), ('goca', 'A Raka ima svoje mesto za šankom. Od devedeset druge.')],
        'talk-2': [('goca', 'Najstarija kafana u Beogradu zove se Znak pitanja.'), ('raka', 'Isti taj znak vidim ženi na licu kad dođem kući u pet ujutru.')],
        'talk-3': [('raka', 'Harmonika je patentirana u Beču, hiljadu osamsto dvadeset devete.'), ('goca', 'U Beču patentirana, a kod nas naučila da plače.')],
        'talk-4': [('goca', 'Stigla poruka od slušaoca: Raka, vozim drugu smenu, pusti nešto da ne zaspim.'), ('raka', 'Evo, prijatelju! Prozor dole, radio gore, a burek tek kad parkiraš.')],
        'talk-5': [('raka', 'Šljivovica je od dve hiljade dvadeset druge na Uneskovoj listi!'), ('goca', 'Samo da podsetimo vozače: na listi, a ne za volanom.')],
        'talk-6': [('goca', 'Prve tramvaje u Beogradu vukli su konji, hiljadu osamsto devedeset druge.'), ('raka', 'I opet su stizali pre mene, kad krenem kroz Nemanjinu u pet popodne.')],
        'talk-7': [('raka', 'Sabor trubača u Guči održava se od hiljadu devetsto šezdeset prve.'), ('goca', 'A moj komšija misli da se održava svake večeri, kod mene u stanu.')],
        'talk-8': [('goca', 'Vremenska prognoza: možda kiša, a možda i ne.'), ('raka', 'A na putevima, kao i uvek: mestimično asfalt.')],
    },
    'turbo': {
        'hello-1': [('zaki', 'Ćao svima, slušate Turbo Radio! Ovde Žaki! Grad gori, a mi dolivamo!')],
        'hello-2': [('sanja', 'Ćao, lepi moji! Slušate Turbo Radio, Sanja je za mikrofonom. Karmin popravljen, ton pojačan, idemo!')],
        'intro-dzip': [('sanja', 'Devojke, ako ima četiri telefona, sve vam je jasno. Dok grad spava!')],
        'intro-nedostupan': [('zaki', 'Zvala si ga, pisala si mu, a on? Nedostupan!')],
        'intro-kraljica': [('zaki', 'Splav je njen, reka je njena, a račun je tvoj! Kraljica splava!')],
        'intro-lazno-ime': [('sanja', 'Prvo mu proverite ličnu kartu, pa onda slušajte. Lažno ime!')],
        'intro-razglednica': [('sanja', 'Ona je na moru, on je na klupi, a torba, zna se gde. Razglednica s mora!')],
        'intro-tetovaza': [('sanja', 'Devojke, ako kaže da je to ime njegove tetke, tražite tetkin broj. Tetovaža!')],
        'intro-crveno': [('zaki', 'Ponesi platu, a sat ostavi kod kuće! Sve na crveno!')],
        'talk-1': [('zaki', 'Jesi li znala da je reč turbo-folk smislio jedan muzičar, i to kao šalu?'), ('sanja', 'Znam! A ceo Balkan se nasmejao i nastavio da igra.')],
        'talk-2': [('sanja', 'Autotjun je izmislio inženjer koji je pre toga radio u naftnoj industriji.'), ('zaki', 'Tražio čovek naftu, a našao zlatnu žilu!')],
        'talk-3': [('sanja', 'Javlja nam se Mića sa Karaburme: Sanja, jesi li slobodna večeras?'), ('zaki', 'Mićo, brate, ona radi do zore, a ti si i prošle nedelje bio oženjen!')],
        'talk-4': [('zaki', 'Dunav protiče kroz deset država i četiri glavna grada!'), ('sanja', 'A samo u jednom mu ne daju da spava do pet ujutru.')],
        'talk-5': [('sanja', 'Informacije o saobraćaju: gužva na Gazeli.'), ('zaki', 'To nije informacija, Sanja, to je tradicija!')],
        'talk-6': [('zaki', 'Pravila oblačenja za večeras: crna košulja, dva dugmeta otkopčana!'), ('sanja', 'A za gospodu preko pedeset: jedno, molim vas.')],
        'talk-7': [('sanja', 'Lepi moji, ako ste bivšem pisali posle ponoći, odmah odložite telefon.'), ('zaki', 'A ako ti je odgovorio, pojačaj radio, trebaće ti!')],
        'talk-8': [('zaki', 'Aligator Muja stigao je u beogradski zoološki vrt još hiljadu devetsto trideset sedme!'), ('sanja', 'Eto, momci, može muškarac i da se skrasi na jednoj adresi.')],
    },
    'rap': {
        'hello-1': [('beton', 'Ćao svima, slušate Rap Radio. Ovde Beton. Bez žurbe, bez filtera, samo ritam.')],
        'hello-2': [('iskra', 'Slušate Rap Radio, Iskra je u etru. Ćao svima na klupi, na terasi i u noćnoj smeni.')],
        'intro-blokovi': [('beton', 'Za sve kojima lift ne radi od maja. Između blokova.')],
        'intro-poternica': [('iskra', 'Ako ga vidite, recite mu da je slika stvarno loša. Poternica.')],
        'intro-cist-posao': [('beton', 'Perionica bez vode, a para kao u priči. Čist posao.')],
        'intro-nocna-voznja': [('iskra', 'Za sve taksiste. Vi znate sve, a ne pričate ništa. Treća smena.')],
        'intro-dva-brata': [('beton', 'Jedna kuća, a dve strane zakona. Dva brata.')],
        'intro-baka': [('iskra', 'Najbolji nadzor u gradu ne ide na struju. Baka sa prozora.')],
        'intro-propisi': [('beton', 'Pojas vezan, žmigavac uključen, torba u gepeku. Po propisima.')],
        'talk-1': [('iskra', 'Hip-hop je rođen na jednoj žurci u Bronksu, u avgustu sedamdeset treće.'), ('beton', 'Kod nas bi komšija zvao policiju već u deset. I ništa od hip-hopa.')],
        'talk-2': [('beton', 'Prva hip-hop ploča u Jugoslaviji izašla je još osamdeset četvrte.'), ('iskra', 'Znači, starija je od pola ljudi koji ti kažu da je to samo moda.')],
        'talk-3': [('iskra', 'Čuvena ritam mašina osam nula osam u početku se slabo prodavala.'), ('beton', 'Eto. Ni bas ne uspe iz prve.')],
        'talk-4': [('beton', 'Novi Beograd je nikao na močvari i pesku.'), ('iskra', 'Zato nam je sve malo klimavo. Osim basa.')],
        'talk-5': [('iskra', 'Jugo se osamdesetih prodavao i u Americi. Za tri hiljade devetsto devedeset dolara.'), ('beton', 'I dan-danas ide. Nizbrdo sigurno.')],
        'talk-6': [('beton', 'Zapadna kapija Beograda: dve kule, spojene mostom.'), ('iskra', 'Dve zgrade koje su u kontaktu. Više nego moje komšije.')],
        'talk-7': [('iskra', 'Poruka iz Bloka četrdeset pet: Betone, pusti nešto za dušu.'), ('beton', 'Sve je to za dušu. Samo nekad dođe sa bubnjevima.')],
        'talk-8': [('beton', 'Savet noći: ako ti neko nudi lak posao, pitaj ga zašto ga ne radi on.'), ('iskra', 'A ako ti Beton nudi savet, pitaj koliko košta.')],
    },
}


def mix(station, clip, takes, out):
    """Compress the voices like a broadcast chain and put talk over a bed."""
    out.parent.mkdir(parents=True, exist_ok=True)
    speech = join(takes)
    dry, draft = RAW / station / (clip + '.pcm'), RAW / station / (clip + '.mp3')
    talk = clip.startswith('talk')
    if talk:
        speech = array.array('h', [0] * int(RATE * .9)) + speech + array.array('h', [0] * int(RATE * .9))
    dry.write_bytes(speech.tobytes())
    length = len(speech) / RATE
    args = [os.environ.get('FFMPEG', 'ffmpeg'), '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', str(dry)]
    voice = ('highpass=f=95,acompressor=threshold=-20dB:ratio=3.2:attack=6:release=110:makeup=1.6,'
             'equalizer=f=3400:t=q:w=1.1:g=2.2,loudnorm=I=-14.5:TP=-1.5,aresample=48000')
    if talk:
        bed, at = BEDS[station]
        args += ['-ss', str(at), '-t', f'{length:.2f}', '-i', str(ROOT / 'public/audio' / bed), '-filter_complex',
                 f'[0]{voice},aformat=channel_layouts=stereo,asplit[dry][key];'
                 f'[1]aresample=48000,aformat=channel_layouts=stereo,volume=0.5,afade=t=in:d=0.35,afade=t=out:st={length - .8:.2f}:d=0.8[bed];'
                 '[bed][key]sidechaincompress=threshold=0.02:ratio=7:attack=30:release=420[under];'
                 '[dry][under]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.89[out]', '-map', '[out]', '-b:a', '112k']
    else:
        args += ['-af', voice, '-b:a', '80k']
    subprocess.run(args + [str(draft)], check=True)
    if abs(seconds(draft) - length) > .25:
        raise RuntimeError(f'mixed {seconds(draft)} s of {length:.1f} s')
    draft.replace(out)


def make(name, fresh):
    station, clip = name.split('/')
    out = OUT / station / (clip + '.mp3')
    takes = []
    for i, (host, text) in enumerate(SCRIPT[station][clip]):
        take = RAW / station / f'{clip}-{i}-{host}.pcm'
        take.parent.mkdir(parents=True, exist_ok=True)
        if fresh or not take.exists():
            voice, style = HOSTS[host]
            record(voice, style + AIR, text, take)
        takes.append(take)
    mix(station, clip, takes, out)
    return f'{name:32}{seconds(out):5.1f} s'


if __name__ == '__main__':
    every = [f'{s}/{c}' for s in SCRIPT for c in SCRIPT[s]]
    remix = '--mix' in sys.argv
    named = [a for a in sys.argv[1:] if a != '--mix']
    todo = named or [n for n in every if remix or not (OUT / (n + '.mp3')).exists()]
    with cf.ThreadPoolExecutor(3) as pool:
        jobs = {pool.submit(make, n, bool(named) and not remix): n for n in todo}
        for j in cf.as_completed(jobs):
            try:
                print(j.result())
            except Exception as e:
                print('FAILED', jobs[j], e)
