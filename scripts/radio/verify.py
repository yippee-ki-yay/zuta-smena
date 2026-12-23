"""Regression checks on the encoded cassettes, using an actual MP3 decode."""
import re
import subprocess

import numpy as np

from studio import SR, db, ffmpeg, measure


def verify(path, number, title):
    result = subprocess.run([
        ffmpeg(),'-nostdin','-hide_banner','-xerror','-i',str(path),
        '-f','f32le','-acodec','pcm_f32le','-'
    ],check=True,capture_output=True)
    meta = result.stderr.decode('utf-8')
    x = np.frombuffer(result.stdout,dtype='<f4').reshape((-1,2))
    seconds = len(x)/SR
    size = path.stat().st_size/1_000_000
    loudness, dynamic, peak = measure(path)
    corr = np.corrcoef(x.T)[0,1]
    l, r = db(x.std(axis=0))
    mono = x.mean(axis=1)
    # Allow the stereo reverb tail to die away at the very end.
    inside = mono[:(int(seconds)-5)*SR].reshape((-1,SR))
    checks = {
        'audio format': bool(re.search(rf'Audio: mp3(?: \([^)]+\))?, {SR} Hz, stereo',meta)),
        'title': bool(re.search(r'title\s+: '+re.escape(title)+r'\s*\n',meta)),
        'index': bool(re.search(r'track\s+: '+str(number)+'/3',meta)),
        'duration': 120<=seconds<=180,
        'download size': size<3.,
        'finite samples': np.isfinite(x).all(),
        'DC offset': np.abs(x.mean(axis=0)).max()<.001,
        'channel balance': abs(l-r)<1.25,
        'stereo width': .35<corr<.97,
        'mono fold-down': db(mono.std())>min(l,r)-2.0,
        'clean entry and exit': np.abs(x[[0,-1]]).max()<.004,
        'interior gaps': db(inside.std(axis=1)).min()>-45.,
        'integrated loudness': abs(loudness+14.6)<=.5,
        'dynamic range': 1.8<=dynamic<=8.,
        'true peak margin': peak<=-1.0
    }
    print(f'{number}  {title}  {seconds:.2f}s  {size:.2f} MB  {loudness:.1f} LUFS  '
          f'{dynamic:.1f} LU range  {peak:.1f} dBTP  L/R correlation {corr:.3f}')
    failed = [k for k,v in checks.items() if not v]
    if failed:
        raise ValueError(f'{path.name} failed {", ".join(failed)}')

