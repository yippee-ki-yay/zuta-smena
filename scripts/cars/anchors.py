"""Measurements the game needs to fit lamps, shadows, wipers and shop parts."""
import json
from core import *


def collect(sh, path):
    c, spec, a = sh.car, sh.car.spec, sh.car.anchors
    r4 = lambda v: round(v, 4)
    p3 = lambda p: [r4(v) for v in p]
    a.setdefault('exhaust', None)
    tyre = spec['tyre']
    end = c.arc[-1]
    a.update({
        'id': spec['id'], 'lift': c.lift, 'shift': r4(c.fa+c.wb/2), 'wheelbase': c.wb, 'track': spec['track']*2,
        'radius': c.r, 'rim': tyre[2], 'tyreWidth': tyre[1],
        'nose': r4(c.skin(0, .45).z), 'stern': r4(c.skin(c.L, .45).z), 'half': r4(max(c.skin(c.S(z), .6).x for z in steps(20, 0, c.wb))),
        'height': r4(max(y for y, in [(v[1],) for v in c.centre])), 'hinge': p3(sh.hinge),
        'wide': r4(c.skin(c.S(c.A+.35), .62+c.lift).x-.085),
        'belt': r4(c.belt(c.A+.5)-c.lift), 'bonnet': r4(c.hood.at(0, .1).y),
        # Curves the shop's bumper plates and stickers are laid on.
        'front': [[r4(x), r4(min(c.skin(c.F(x) if x < .7 else c.S(-.45), y+c.lift).z for y in (.36, .42, .46)))] for x in (0, .2, .4, .6, .74)],
        'back': [[r4(x), r4(max(c.skin(c.R(x), y+c.lift).z for y in (.40, .46)))] for x in (0, .2, .4, .6, .74)],
        'tail': tail(sh), 'crown': [p3(c.crown(0, b)) for b in steps(16, 0, end)],
        'rails': [p3(c.crown(c.half, b)) for b in steps(16, 0, end)],
        'screenTop': p3(c.crown(0, c.knot[spec['screen'][1]])), 'backTop': p3(c.crown(0, c.knot[spec['back'][0]])),
        'backBase': p3(c.crown(0, end)),
        'plate': [p3(Vector((0, spec['plate_rear'][0]-c.lift, c.skin(c.L, spec['plate_rear'][0]).z)))][0],
        'boot': not spec.get('hatch', False),
    })
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(a, separators=(',', ':'))+'\n')
    # One table for the game.
    every = {f.stem: json.loads(f.read_text()) for f in sorted(path.parent.glob('*.json'))}
    out = path.parents[3]/'src'/'cars'/'anchors.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text('{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v, separators=(',', ':')) for k, v in every.items())+'\n}\n')


def tail(sh):
    """Rearmost surface at a few heights and widths, body, lid and window."""
    c = sh.car
    xs = [0, .15, .3, .45, .6]
    rows = []
    top = c.top(c.L)
    for y in steps(5, .58, top-.02):
        rows.append([round(y-c.lift, 4), [round(c.skin(c.R(x), y).z, 4) for x in xs]])
    b0, b1 = c.knot[c.spec['back'][0]], c.arc[-1]
    for b in steps(7, b1, b0):
        line = []
        for x in xs:
            a = x/c.crown(c.half, b).x*c.half
            line.append(c.crown(min(a, c.half), b))
        rows.append([round(line[0].y, 4), [round(p.z, 4) for p in line]])
    out = []
    for r in rows:
        if not out or r[0] > out[-1][0]+.004:
            out.append(r)
    return out
