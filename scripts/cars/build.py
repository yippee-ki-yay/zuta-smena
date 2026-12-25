"""Build one of Žika's taxis with Blender. Run from the project root.

blender -b --factory-startup --python-exit-code 1 -P scripts/cars/build.py -- eclass

Writes public/cars/<id>.glb and scripts/cars/anchors/<id>.json, which
src/cars/anchors.json collects. `--look DIR` renders stills instead of baking.
"""
import json
import sys
from pathlib import Path

import bpy
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent))
bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *
from body import Car
from shell import Shell
from details import Ends, star
from trim import dress
from wheels import wheel
from models import MODELS

args = sys.argv[sys.argv.index('--')+1:]
spec = MODELS[args[0]]
look = args[args.index('--look')+1] if '--look' in args else None
bare = '--bare' in args

car = Car(spec)
shell = Shell(car)
shell.lower()
shell.lids()
shell.greenhouse()
shell.mirrors()
shell.wipers()
ends = Ends(shell)
spec['nose'](ends)
spec['stern'](ends)
shell.plates()
shell.sign()
shell.vinyl()
if 'extra' in spec:
    spec['extra'](ends)
dress(ends)
badge = spec['rim'].get('badge')
if badge:
    from models import rim_badge
    spec['rim']['badge'] = rim_badge(badge)
road = wheel(car, spec)
if not bare:
    from interiors import furnish
    furnish(shell, spec['cabin'])

for name, part in pieces.items():
    if name in ('Cabin', 'DoorCabin', 'Seatcloth'):
        part.refine(((0, .10), (2, .10), (1, .10)))
    elif name in ('Rubber', 'DoorRubber', 'Chrome', 'DoorChrome'):
        part.refine(((0, .09), (2, .12), (1, .12)))

if not look:
    from bake import occlude
    occlude(list(pieces.values()))
objects = {name: part.build() for name, part in pieces.items()}
for label, x, z in [('FL', -1, 0), ('RL', -1, car.wb), ('RR', 1, car.wb)]:
    obj = objects['WheelFR'].copy()
    obj.name = 'Wheel'+label
    obj.location = xyz((x*spec['track'], car.r-car.lift, car.fa+z))
    obj.rotation_euler.z = pi if x < 0 else 0
    bpy.context.scene.collection.objects.link(obj)

count = sum(sum(len(f)-2 for f in p.faces) for p in pieces.values())
print('TRIANGLES', spec['id'], count, {n: sum(len(f)-2 for f in p.faces) for n, p in pieces.items() if len(p.faces) > 2500})

if look:
    from look import stills
    stills(car, spec['id'], look, args[args.index('--views')+1].split(',') if '--views' in args else None)
else:
    from anchors import collect
    collect(shell, HERE/'anchors'/(spec['id']+'.json'))
    out = HERE.parent.parent/'public'/'cars'
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(out/(spec['id']+'.glb')), export_format='GLB', export_yup=True, export_texcoords=True,
        export_normals=True, export_vertex_color='ACTIVE', export_animations=False, export_skins=False,
        export_morph=False, export_lights=False, export_cameras=False, export_tangents=False,
        export_meshopt_compression_enable=True, export_meshopt_extension='EXT_meshopt_compression')
