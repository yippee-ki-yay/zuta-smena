"""Render one cassette or all of them. See scripts/radio/README.md."""
import argparse
from importlib import import_module

from studio import OUT, TMP, encode
from verify import verify

TRACKS = ['pop', 'brass', 'night']


def run():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('tracks', nargs='*', type=int, default=[1,2,3], metavar='NUMBER')
    ap.add_argument('--preview',type=int, help='Render this many bars to the cache')
    ap.add_argument('--check',action='store_true', help='Verify the finished, encoded cassettes')
    opt = ap.parse_args()
    if opt.preview is not None and (opt.preview<1 or opt.check):
        ap.error('Use a positive preview bar count or --check separately')
    for number in opt.tracks:
        if number not in (1,2,3):
            ap.error('Choose a track from 1 to 3')
        dest = (TMP if opt.preview else OUT)/f'tape-{number}.mp3'
        song = import_module(TRACKS[number-1])
        if opt.check:
            verify(dest,number,song.TITLE)
            continue
        print(f'{number}. {song.TITLE}',flush=True)
        master = song.build(opt.preview)
        encode(master,number,song.TITLE,song.STYLE,-14.6,dest)
        del master


if __name__ == '__main__':
    run()

