"""Everything small on the outside of a car that is not a lamp or a grille.

A spec lists what its car has under 'fit'.
"""
from core import *


def dress(e):
    c, fit = e.car, e.car.spec['fit']
    rear_cut(e, fit)
    bonnet_edge(e, fit)
    nozzles(e)
    plate_well(e)
    brake_light(e)
    for surf, spots in zip((e.nose, e.stern), fit.get('sensors', ((), ()))):
        for a, y in spots:
            sensor(e, surf, a, y)
    for surf, spot in zip((e.nose, e.stern), fit.get('tow', (None, None))):
        if spot:
            a, y = spot
            loop = soften([(a-.032, y-.026), (a+.032, y-.026), (a+.032, y+.026), (a-.032, y+.026)], .012, 4)
            e.shell.seam(loop+loop[:1], 1, surf, w=.0036)
    if fit.get('roof'):
        glass_roof(e, *fit['roof'])
    if fit.get('fin', True):
        fin(e)
    if fit.get('skirt'):
        skirt(e, fit['skirt'])
    if fit.get('flaps'):
        flaps(e)
    lock(e)
    arch_lips(e)


def rear_cut(e, fit):
    """The bumper joint right round the tail, and the lid that closes on it."""
    sh, c = e.shell, e.car
    y1 = fit['joint']
    (z0, h0), (z1, h1) = c.spec['bumper_seams'][1][-2:]
    # From the wheel arch, whose edge is a circle.
    r = c.spec['arch']+.024
    za = c.wb+sqrt(max(0., r*r-(h0-c.r)**2))
    path = [(c.station(za), h0-.004)] if za < z0-.03 else []
    path += [(c.station(z0), h0), (c.station(z1), h1), (c.R(.74), mix(h1, y1, .55)), (c.R(.50), y1), (c.L, y1)]
    path = densify(spline(path, 8), .03, False)
    # Where the lid comes down.
    lid = c.spec.get('lid')
    z_end = max(p[1] for p in sh.deck_outline)
    x = fit.get('lid', c.deck.edge(z_end-.10)[1]-(lid['in'] if lid else .05))
    s = c.R(x)
    a = c.L-s
    top = c.top(s)
    for side in (-1, 1):
        sh.seam(path, side)
        if lid:
            z_rim = c.road(c.rim(s))[2]
            sh.seam(densify([(x, z_end-.101), (x, z_rim-.002)], .02, False), side, c.deck)
        down = [(a, top-.002), (a, mix(top, y1, .5)), (a-.004, y1+.10), (a-.03, y1+.03), (a-.09, y1+.002)]
        sh.seam(densify(spline(down, 8), .025, False), side, e.stern)
        # The joint goes on across the lamp.
        for band in fit.get('split', ()):
            lo, hi, lift = band
            sh.seam(densify([(a, lo), (a, hi)], .02, False), side, e.stern, w=.0055, lift=lift, lip=False)


def bonnet_edge(e, fit):
    """Front edge of the bonnet over the grille and the lamps."""
    sh, c = e.shell, e.car
    start = c.spec.get('bonnet', {}).get('from', c.road(c.rim(0))[2]+.10)
    drop = fit.get('bonnet', .012)
    if drop is None:
        return
    s1 = c.S(start)
    path = [(s, c.top(s)-drop*smooth(s1, s1-.12, s)-.001) for s in c.lattice(0, s1, .03)]
    for side in (-1, 1):
        sh.seam(path, side)


def nozzles(e):
    c, sh = e.car, e.shell
    z = c.road(c.crown(0, 0))[2]-.15
    for x in (-.31, .31):
        p, n = c.hood.at(x, z), c.hood.normal(x, z)
        rot = axes(X, -n.cross(X).normalized(), n)
        box(sh.trim, p+n*.004, (.034, .022, .012), '141417', .008, .005, rot)
        for d in (-.008, .008):
            box(sh.chrome, p+n*.0085+X*d-Z*.004, (.003, .003, .003), '8f9294', rot=rot)


def plate_well(e):
    """The pressed frame round the rear plate, and the handle and camera above it."""
    c, sh = e.car, e.shell
    y = c.spec['plate_rear'][0]
    loop = densify(soften([(-.315, y-.088), (.315, y-.088), (.325, y+.105), (-.325, y+.105)], .028, 5), .03)
    if not e.car.spec['fit'].get('flush'):
        bead(sh.paint, e.stern, loop, .024, .0055, shade(WHITE, .97), closed=True, lift=-.0005)
    e.panel(sh.trim, e.stern, soften([(-.135, y+.083), (.135, y+.083), (.135, y+.099), (-.135, y+.099)], .006), '101114', .004, .006, False)
    p, n = e.stern.at(.165, y+.091), e.stern.normal(.165, y+.091)
    cylinder(sh.trim, p+n*.006, n, .012, .0105, '0a0a0c', 16, .003)
    cylinder(sh.chrome, p+n*.0125, n, .002, .0045, '3a3f46', 12)


def brake_light(e):
    """High-level lamp at the head of the rear window, behind the glass."""
    c, sh = e.car, e.shell
    if c.spec['id'] == 'rav4':
        return
    b = c.knot[c.spec['back'][0]]+.085
    p, n = c.crown(0, b), c.upper.normal(0, b)
    rot = axes(X, -n.cross(X).normalized(), n)
    box(sh.trim, p-n*.030, (.34, .030, .034), '121214', .010, .006, rot)
    box(sh.stop, p-n*.0125, (.30, .016, .004), 'a01412', .004, .001, rot)


def sensor(e, surf, a, y):
    r = .0115
    loop = [(a+r*cos(t), y+r*sin(t)) for t in steps(16, 0, 2*pi)[:-1]]
    for s in (-1, 1):
        patch(e.shell.trim, surf, [(a+(p-a)*1.16, y+(q-y)*1.16) for p, q in loop], (), .02, '141416', .0022, .003, side=s)
        patch(e.shell.paint, surf, loop, (), .02, WHITE, .0034, .001, side=s)


def glass_roof(e, a, start, end, bar=True):
    """Dark glass let into the roof, in two panes."""
    c, sh = e.car, e.shell
    h = c.half
    b0, b1 = c.knot[c.spec['screen'][1]]+start, c.knot[c.spec['back'][0]]-end
    m = b0+(b1-b0)*.46
    for lo, hi in ((b0, m-.012), (m+.012, b1)) if bar else ((b0, b1),):
        poly = soften([(-a*h, lo), (a*h, lo), (a*h, hi), (-a*h, hi)], .045, 6)
        patch(sh.trim, c.upper, inset(poly, -.006), (), .05, '101113', .0016, .002)
        with sh.trim.made_of(PIANO):
            patch(sh.trim, c.upper, poly, (), .05, '0a0b0e', .0030, .002)


def fin(e):
    """Aerial fin at the back of the roof."""
    c, sh = e.car, e.shell
    b = c.knot[c.spec['back'][0]]-.045
    rows = []
    for t, w, h in [(0, .004, .002), (.12, .018, .010), (.35, .026, .024), (.62, .028, .043), (.84, .023, .058), (.95, .016, .060), (1.0, .010, .040), (1.0, .008, .002)]:
        o = c.crown(0, b-.21+.21*t)
        rows.append([o+Vector((1.25*w*cos(q), 1.3*h*sin(q)**.8 if sin(q) > 0 else 0, 0)) for q in steps(12, 0, pi)])
    mid = c.crown(0, b-.07)
    sh.paint.grid(rows, WHITE, lambda i, j: rows[i][j]-mid)


def skirt(e, look):
    """A strip along the foot of the doors."""
    sh, c = e.shell, e.car
    r = c.spec['arch']
    chrome = look == 'chrome'
    for side in (-1, 1):
        for a, b, on in [(r+.055, c.A-.006, False), (c.A+.006, c.B-.006, side > 0), (c.B+.006, c.wb-r-.055, False)]:
            sh.door(on)
            run = [(s, sh.yd(s)+.045) for s in c.lattice(c.S(a), c.S(b), .04)]
            bead(sh.trim, c.side, run, .034, .007, '17181a', side, lift=-.001)
            bead(sh.chrome if chrome else sh.trim, c.side, [(s, y+.006) for s, y in run], .010, .0045, 'd3d5d7' if chrome else '2a2b2e', side, lift=.0055)
        sh.door(False)


def flaps(e):
    c, sh = e.car, e.shell
    r = c.spec['arch']
    for side in (-1, 1):
        for axle in (0, c.wb):
            z = axle+r*.965
            y = c.low(c.S(axle+r+.01))
            w = c.spec['tyre'][1]*.98
            x = c.skin(c.S(z), y+.05).x-w/2-.004
            box(sh.trim, Vector((side*x, y-.045-c.lift, z+c.fa)), (w, .20, .009), '17171a', .02, .003, ax(-.10))


def lock(e):
    """Key barrel in the driver's door."""
    c = e.car
    z, y = c.spec['handles'][0]
    s = c.S(z)+.122
    p, n = flipped(c.skin(s, y+.002), -1), flipped(c.side.normal(s, y+.002), -1)
    cylinder(e.shell.trim, p+n*.001, n, .004, .0115, '141416', 16, .001)
    cylinder(e.shell.chrome, p+n*.003, n, .002, .0085, '9b9d9f', 14, .0006)


def arch_lips(e):
    """The rolled edge of the wings over the wheels."""
    c, sh = e.car, e.shell
    if c.spec.get('clad'):
        return
    r = c.spec['arch']
    for side in (-1, 1):
        for axle in (0, c.wb):
            path = [p for p in sh.on_skin(sh.arch(axle, r+.013, 34, False)) if p[1] > c.low(p[0])+.02]
            bead(sh.paint, c.side, path, .026, .0042, WHITE, side, lift=-.0006)


def folds(c_lines, shoulder=(.010, .055, .024), sill=(.008, .030, .045), z=(.15, 3.2), lift=0.):
    """A shoulder and a sill crease that follow two of the car's own lines."""
    out = []
    for i, (depth, up, down) in ((4, shoulder), (2, sill)):
        keys = [(k, v+(lift if i == 4 else 0.)) for k, v in c_lines[i]['y'] if not isinstance(k, tuple)]
        out.append({'y': keys, 'depth': depth, 'up': up, 'down': down, 'fade': (*z, .40)})
    return out
