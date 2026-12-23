"""Package only the validated Patch browser files and verify their contents."""
import argparse
import hashlib
import json
import zipfile
from pathlib import Path

def archive(validation, project):
    release = json.loads(validation.read_text())
    recipe = json.loads((project / 'patch.json').read_text())
    if (not release['ok'] or release['project'] != recipe['project']
            or release['version'] != recipe['version'] or recipe['channel'] != 'unlisted'):
        raise ValueError('Expected a validated unlisted release of the same version')
    game = project / recipe['files']
    files = {r['path']: r for r in release['files']}
    actual = {p.relative_to(game).as_posix() for p in game.rglob('*') if p.is_file()}
    if actual != set(files) or len(actual) != len(release['files']):
        raise ValueError('Validation and compiled directory disagree')
    version = release['version']
    path = project.parent / ('Zuta-Smena-web-' + version + '.zip')
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=7) as out:
        for name in sorted(files):
            out.write(game / name, name)
    with zipfile.ZipFile(path) as package:
        for name, entry in files.items():
            blob = package.read(name)
            if len(blob) != entry['size'] or hashlib.sha256(blob).hexdigest() != entry['sha256']:
                raise ValueError('File changed since validation ' + name)
    print(path, len(files), 'files verified,', path.stat().st_size, 'bytes')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('validation', type=Path, help='JSON output from pch validate')
    parser.add_argument('--project', type=Path, default=Path('artifacts/patch'))
    args = parser.parse_args()
    archive(args.validation, args.project)
