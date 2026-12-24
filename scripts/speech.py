"""Serbian speech for the radio hosts and the cab. Used by radio/dj.py and taxi/dialogue.py.

Google Gemini 3.8 Flash TTS through OpenRouter: set OPENROUTER_API_KEY, and FFMPEG
when ffmpeg is not on the PATH. Nothing here runs in the game.
"""
import array, json, math, os, subprocess, time, urllib.error, urllib.request

RATE = 24000
MODEL = 'google/gemini-3.8-flash-tts'
NATIVE = ' Native Serbian speaker from Belgrade, natural ekavian Serbian pronunciation and stress, clear č, ć, š, ž, đ and rolled r.'


def record(voice, style, text, path):
    """One take as raw 24 kHz mono samples."""
    body = json.dumps({'model': MODEL, 'voice': voice, 'response_format': 'pcm', 'input': text, 'instructions': style}).encode()
    req = urllib.request.Request('https://openrouter.ai/api/v1/audio/speech', body,
                                 {'Authorization': 'Bearer ' + os.environ['OPENROUTER_API_KEY'], 'Content-Type': 'application/json'})
    reason = 'empty audio'
    for attempt in range(8):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            if len(data) > 12000:
                path.write_bytes(data)
                return
        except urllib.error.HTTPError as e:
            reason = f'{e.code} ' + e.read().decode(errors='replace')[:300]
            # 402 with this reason only means other requests are still holding the credit
            if e.code not in (429, 500, 502, 503) and 'in_flight' not in reason:
                break
        except OSError as e:
            reason = repr(e)
        time.sleep(1.5 + 2 * attempt)
    raise RuntimeError(f'no speech for {text}: {reason}')


def join(takes, gap=.13):
    """Cut the silence around each take, match their loudness and leave a breath between them."""
    joined = array.array('h')
    for take in takes:
        pcm = array.array('h', take.read_bytes())
        step = RATE // 100
        level = [math.sqrt(sum(x * x for x in pcm[i:i + step]) / step) for i in range(0, len(pcm) - step, step)]
        speech = [i for i, v in enumerate(level) if v > 60]
        loud = sorted(level[i] for i in speech)[len(speech) // 2:]
        # Soft first consonants sit well below the threshold: keep a little either side.
        pcm = pcm[max(0, speech[0] - 8) * step:(speech[-1] + 14) * step]
        gain = min(3400 / (sum(loud) / len(loud)), 32000 / max(map(abs, pcm)))
        joined.extend(int(x * gain) for x in pcm)
        joined.extend([0] * int(RATE * gap))
    return joined


def seconds(path):
    text = subprocess.run([os.environ.get('FFMPEG', 'ffmpeg'), '-hide_banner', '-i', str(path)], capture_output=True, text=True).stderr
    h, m, s = text.split('Duration: ')[1].split(',')[0].split(':')
    return int(h) * 3600 + int(m) * 60 + float(s)
