"""Panels, glass, seams and running gear laid on the skin of a car."""
from core import *


class Shell:
    def __init__(self, car):
        self.car = c = car
        spec = c.spec
        hinge = c.flank(1, c.belt(c.A)*.62, c.A)
        self.hinge = hinge
        c.side.eps, c.pane.eps, c.upper.eps = .012, .012, .01

        def pair(name, *args):
            return Part(name, *args), Part('Door'+name, *args, pivot=hinge)
        self.paint_, self.trim_ = pair('Lacquer', .14, .255, 'ffbd16'), pair('Rubber', .04, .53)
        self.cabin_, self.chrome_ = pair('Cabin', .01, .79), pair('Chrome', .68, .25)
        self.glass_, self.mirror_ = pair('Glass', .18, .12, '7997a5'), pair('Mirrors', .93, .08)
        self.lens = Part('Lens', .02, .05, 'c9d6dc')
        self.stop, self.reverse = Part('Stop', .16, .28), Part('Reverse', .19, .27)
        self.head = Part('Headlamps', .23, .2)
        self.signal = {s: Part('SignalL' if s < 0 else 'SignalR', .13, .29) for s in (-1, 1)}
        self.door(False)
        self.bright = 'c4c6c6' if spec.get('chrome', True) else '15161a'

    def door(self, on):
        """Send the next panels to the hinged passenger door, or to the body."""
        i = 1 if on else 0
        self.paint, self.trim, self.cabin = self.paint_[i], self.trim_[i], self.cabin_[i]
        self.chrome, self.glass, self.mirror = self.chrome_[i], self.glass_[i], self.mirror_[i]

    # --- lower body ---
    def arch(self, axle, r=None, n=30, foot=True):
        """Opening around a wheel in (z, y), from the front foot over to the rear."""
        c = self.car
        q = c.spec.get('arch_square', 2.)
        r = r or c.spec['arch']
        yc = c.r

        def p(t):
            x, y = cos(t), sin(t)
            return (axle-r*math.copysign(abs(x)**(2/q), x), yc+r*abs(y)**(2/q)*c.spec.get('arch_high', 1.))
        pts = [p(t) for t in steps(n, 0, pi)]
        if foot:
            a, b = pts[0][0], pts[-1][0]
            pts = [(a, c.low(c.S(a)))]+pts+[(b, c.low(c.S(b)))]
        return pts

    def on_skin(self, pts):
        """(z, y) to stations."""
        return [(self.car.S(z), y) for z, y in pts]

    def edge_top(self, s0, s1):
        return [(s, self.car.top(s)) for s in self.car.lattice(s0, s1)]

    def edge_low(self, s0, s1):
        return [(s, self.car.low(s)) for s in self.car.lattice(s0, s1)]

    def side_tone(self, s, y):
        c = self.car
        return shade(WHITE, mix(.62, 1., smooth(c.low(s), c.low(s)+.16, y)))

    def lower(self):
        c, spec = self.car, self.car.spec
        r = spec['arch']
        z0, z1 = -r-.004, c.wb+r+.004
        creases = spec.get('creases', [])
        def lines(s0, s1):
            out = []
            for i in creases:
                for off in (-.016, 0, .016):
                    out.append([(s, c._sample(c.lines[i][0], s)+off) for s in c.lattice(s0, s1)])
            for line, k in c.strakes:
                a, b, _ = k['fade']
                for off in (-1.6*k['down'], -.5*k['down'], 0, .5*k['up'], 1.6*k['up']):
                    out.append([(s, line(c._sample(c.pz, s))+off) for s in c.lattice(s0, s1, .04) if a < c._sample(c.pz, s) < b])
            out = [run for run in out if len(run) > 1]
            return out
        def bends(q):
            """Corners a fold makes in the upright edge between two pieces, so that both have the same."""
            z, ys = c._sample(c.pz, q), []
            for line, k in c.strakes:
                if k['fade'][0] < z < k['fade'][1]:
                    ys += [line(z)+off for off in (-1.6*k['down'], -.5*k['down'], 0, .5*k['up'], 1.6*k['up'])]
            return [y for y in sorted(ys) if c.low(q)+.02 < y < c.top(q)-.02]
        # Nose, from arch to arch, with the holes for lamps and grilles.
        self.nose = c.S(z0)
        n = self.nose
        front = [(-s, y) for s, y in reversed(self.edge_top(0, n))]+self.edge_top(0, n)[1:]
        low = [(-s, y) for s, y in reversed(self.edge_low(0, n))]+self.edge_low(0, n)[1:]
        self.front_holes, self.rear_holes = self.holes(spec['front']), self.holes(spec['rear'], True)
        patch(self.paint, c.side, low+[(n, y) for y in bends(n)]+front[::-1]+[(-n, y) for y in reversed(bends(n))], self.front_holes, .055, self.side_tone, rim=.035,
              rims='h', rimcolor='1a1a1c')
        t0, t1 = c.S(z1), 2*c.L-c.S(z1)
        def tail(edge):
            half = edge(t0, c.L)
            return half+[(2*c.L-s, y) for s, y in reversed(half[:-1])]
        self.tail = t0
        patch(self.paint, c.side, tail(self.edge_low)+[(2*c.L-t0, y) for y in bends(t0)]+tail(self.edge_top)[::-1]+[(t0, y) for y in reversed(bends(t0))], self.rear_holes, .055,
              self.side_tone, rim=.03, rims='h', rimcolor='1a1a1c')
        yd = self.yd = lambda s: c.low(s)+spec.get('rocker', .085)
        sa, sb = c.S(c.A), c.S(c.B)
        for side in (-1, 1):
            fa = self.arch(0)
            fender = self.on_skin(fa[1:])
            fender += self.edge_low(c.S(fa[-1][0]), sa)[1:]
            fender += [(sa, c.top(sa))]+self.edge_top(n, sa)[::-1][1:]
            fender += [(n, y) for y in reversed(bends(n))]+[(n, c.low(n)), (c.S(fa[0][0]), c.low(n))]
            patch(self.paint, c.side, tidy(fender), (), .06, self.side_tone, side=side, lines=lines(n, sa))
            low = self.edge_low(sa, sb)
            shelf = [(s, yd(s)) for s, _ in low]
            patch(self.paint, c.side, low+shelf[::-1], (), .06, self.side_tone, side=side)
            self.door(side > 0)
            patch(self.paint, c.side, shelf+self.edge_top(sa, sb)[::-1], (), .06, self.side_tone, side=side,
                  lines=lines(sa, sb))
            self.door(False)
            ra = self.arch(c.wb)
            quarter = self.edge_low(sb, c.S(ra[0][0]))+self.on_skin(ra[1:])
            quarter += [(t0, c.low(t0))]+[(t0, y) for y in bends(t0)]+self.edge_top(sb, t0)[::-1]+[(sb, c.low(sb))]
            patch(self.paint, c.side, tidy(quarter), (), .06, self.side_tone, side=side, lines=lines(sb, t0))
            self.wheel_house(side, 0)
            self.wheel_house(side, c.wb)
            self.under(side)
            self.shuts(side)
        self.belly()

    def holes(self, face, rear=False):
        out = []
        for item in face:
            if not item.get('hole'):
                continue
            poly = item['poly']
            if rear:
                poly = [(self.car.L-a, b) for a, b in poly]
            out.append(poly)
            if not item.get('centre'):
                out.append([(2*self.car.L-a, b) if rear else (-a, b) for a, b in poly])
        return out

    def wheel_house(self, side, axle):
        c = self.car
        r = c.spec['arch']

        def row(dr, off):
            pts = []
            for z, y in self.arch(axle, r-dr, 24):
                s = c.S(z)
                p = c.skin(s, y)
                pts.append(flipped(p+Vector((off, 0, 0)), side))
            return pts
        rings = [(0., 0.), (.004, .0035), (.011, .0035), (.016, -.002), (.018, -.03)]
        rows = [row(*k) for k in rings]
        clad = c.spec.get('clad')
        (self.trim if clad else self.paint).grid(rows, lambda i, j: shade('1b1c1e' if clad else WHITE, [1., 1., .93, .7, .34][i]), X*side)
        deep = [Vector((side*.50, p.y, p.z)) for p in row(-.03, 0)]
        mid = [Vector((side*(abs(p.x)-.05), p.y, p.z)) for p in row(.006, -.03)]
        m = len(deep)
        self.trim.grid([rows[-1], mid, deep], lambda i, j: ['17171a', '0e0e10', '060607'][i],
                       lambda i, j: Vector((0, -sin(pi*j/m), cos(pi*j/m)))*1.)
        self.trim.poly(deep, '08080a', X*side)

    def under(self, side):
        c = self.car
        r = c.spec['arch']
        for a, b in [(r+.002, c.wb-r-.002)]:
            rows = []
            for s in c.lattice(c.S(a), c.S(b), .12):
                p = flipped(c.skin(s, c.low(s)), side)
                rows.append([p, Vector((p.x-side*.03, p.y-.012, p.z)), Vector((p.x-side*.12, p.y-.018, p.z)),
                             Vector((side*.45, p.y-.01, p.z))])
            self.trim.grid(rows, lambda i, j: ['242427', '17171a', '111114', '0b0b0d'][j], X*side*.6-Y)

    def belly(self):
        c = self.car
        for a, b in [(0., self.nose), (self.tail, c.L)]:
            half = [c.skin(s, c.low(s)) for s in c.lattice(a, b, .07)]
            if a > 0:
                half = half[::-1]
            full = [flipped(p, -1) for p in reversed(half[1:])]+half
            deep = [Vector((p.x*.93, p.y-.012, mix(p.z, c.fa+(0 if a == 0 else c.wb), .16))) for p in full]
            back = [Vector((clamp(p.x, -.62, .62), p.y-.004, c.fa+(-.30 if a == 0 else c.wb+.30))) for p in full]
            self.trim.grid([full, deep, back], lambda i, j: ['1c1c1f', '141416', SHADOW][i], -Y)
        y = c.low(c.S(c.wb/2))-c.lift
        mid = c.fa+c.wb/2
        box(self.trim, (0, y+.035, mid), (1.02, .06, c.wb+.9), SHADOW, .02)
        for axle in (0, c.wb):
            z = c.fa+axle
            cylinder(self.trim, (0, c.r-c.lift-.02, z), X, c.track*2-.14, .034, '1c1c1e', 10)
            for s in (-1, 1):
                tube(self.trim, [(s*.30, c.r-c.lift-.05, z-.12), (s*(c.track-.1), c.r-c.lift-.07, z),
                                 (s*.30, c.r-c.lift-.05, z+.14)], .022, '262628')
                tube(self.trim, [(s*(c.track-.14), c.r-c.lift, z+.03), (s*.52, c.r-c.lift+.33, z+.03)], .034, '151517')

    def seam(self, path, side=1, surf=None, w=.0046, col=GAP, lift=.0003, lip=False):
        """A gap between two panels. It stands far enough off the skin to clear the flats of the mesh."""
        surf = surf or self.car.side
        if lip:
            bead(self.paint, surf, path, w*3.1, .0014, shade(WHITE, .96), side, lift=lift, profile=[(-1, 0), (-.36, 1), (.36, 1), (1, 0)])
        bead(self.trim, surf, path, w, .0005, col, side, lift=lift+.0024, profile=[(-1, 0), (0, 1), (1, 0)])

    def shuts(self, side):
        """Gaps round both doors, the bumpers and the fuel flap."""
        c, spec = self.car, self.car.spec
        sa, sb = c.S(c.A), c.S(c.B)
        self.door(side > 0)
        for s in (sa+.003, sb-.003):
            self.seam(densify([(s, self.yd(s)), (s, c.top(s))], .02, False), side)
        self.seam([(s, self.yd(s)+.002) for s in c.lattice(sa+.003, sb-.003)], side)
        self.door(False)
        # The rear door follows the wheel arch down to the sill.
        zc = spec['rear_door']
        r = spec['arch']+.045
        sc = c.S(zc)
        path = [(zc, c.belt(zc)), (zc+.006, mix(c.belt(zc), c.r+r*.85, .5))]
        t0 = math.acos(clamp((c.wb-zc-.004)/r, -1, 1))
        yt = c.r+r*sin(t0)
        path = [(zc, y) for y in steps(6, c.belt(zc), yt+.03)]
        path += [(c.wb-r*cos(t), c.r+r*sin(t)) for t in steps(10, t0-.05, .32)]
        ze, ye = path[-1]
        path += [(ze-.02, mix(ye, self.yd(c.S(ze)), .5)), (ze-.045, self.yd(c.S(ze))+.012), (ze-.075, self.yd(c.S(ze))+.002)]
        self.seam(densify(self.on_skin(spline(path, 3)), .025, False), side)
        self.seam([(s, self.yd(s)+.002) for s in c.lattice(sb, c.S(ze-.075))], side)
        # Wing to bumper joints.
        for line in spec.get('bumper_seams', []):
            self.seam(densify([(c.station(a), y) for a, y in line], .05, False), side)
        if side > 0 and spec.get('flap'):
            z, y, w, h = spec['flap']
            loop = densify(soften([(z-w, y-h), (z+w, y-h), (z+w, y+h), (z-w, y+h)], .035, 5), .04)
            loop.append(loop[0])
            self.seam(self.on_skin(loop), side, w=.004)
        for (z, y) in spec['handles']:
            self.door(side > 0 and z < c.B)
            self.handle(side, z, y)
        self.door(False)

    def handle(self, side, z, y):
        c = self.car
        s = c.S(z)
        look = c.spec.get('handle', 'body')
        well = soften([(s-.085, y-.026), (s+.085, y-.026), (s+.085, y+.022), (s-.085, y+.022)], .022, 4)
        patch(self.trim, c.side, well, (), .05, lambda a, b: shade('2b2620' if look == 'body' else '1b1b1d',
              1.-.55*smooth(y-.02, y+.02, b)), .0009, side=side)
        path = [(s+t*.098, y+.006-.004*t*t) for t in steps(10, -1, 1)]
        out = [.004+.031*(1-abs(t)**6) for t in steps(10, -1, 1)]
        pts = [flipped(c.skin(*p)+c.side.normal(*p)*o, side) for p, o in zip(path, out)]
        tube(self.paint if look != 'black' else self.trim, pts, [.011+.0025*(1-t*t) for t in steps(10, -1, 1)],
             WHITE if look != 'black' else '1b1b1e', 8)
        if look == 'chrome':
            pts = [p+flipped(c.side.normal(s, y), side)*.0115 for p in pts[1:-1]]
            tube(self.chrome, pts, .0035, self.bright, 5)

    # --- lids ---
    def lids(self):
        c, spec = self.car, self.car.spec
        knots = spec['knots']
        base, foot = 0., c.arc[-1]
        w = .985

        def across(b, off):
            return [(c.crown(a*c.half, b).x, c.road(c.crown(a*c.half, b))[2]+off) for a in steps(24, -1, 1)]
        s1 = c.S(knots[0][0][0])
        nose = self.edge_top(0., s1)
        pts = [c.road(c.rim(s)) for s, _ in nose]
        right = [(p[0], p[2]) for p in pts]
        back = across(base, -.012)
        outline = [(-x, z) for x, z in reversed(right)]+right[1:]
        rear = [(x, min(z, right[-1][1])) for x, z in back if abs(x) < right[-1][0]-.01]
        sheet = tidy(outline+rear[::-1])
        patch(self.paint, c.hood, sheet, (), .06, WHITE, lines=[inset(sheet, d) for d in (.022, .052, .092)])
        # Cowl panel under the wipers.
        rows = []
        for a in steps(20, -1, 1):
            p = c.crown(a*c.half, .035)
            q = Vector((p.x, p.y, p.z))
            x, _, z = c.road(c.crown(a*c.half, 0))
            f = c.hood.at(x, z-.075)
            rows.append([f+Y*.0006, f+Vector((0, -.012, .012)), Vector((q.x, min(q.y-.016, f.y-.004), q.z-.012)), q+Y*.002])
        self.trim.grid(rows, lambda i, j: ['0d0d0f', '08080a', '1a1a1d', '141417'][j], Y-Z*.3)
        # Shut lines of the bonnet, a little inside the wings.
        cut = spec.get('bonnet', {})
        inset_ = cut.get('in', .045)
        zs = steps(24, cut.get('from', right[0][1]+.10), right[-1][1]-.03)
        for side in (-1, 1):
            line = [(c.hood.edge(z)[1]-inset_*smooth(zs[0]-.02, zs[0]+.2, z)-cut.get('taper', 0.)*smooth(zs[0]+.4, zs[-1], z), z) for z in zs]
            self.seam(line, side, c.hood)
        # Boot lid, or the narrow deck of a hatchback.
        s0 = c.S(knots[-1][0][0])
        rimline = [c.road(c.rim(s)) for s, _ in self.edge_top(s0, c.L)]
        right = [(p[0], p[2]) for p in rimline]
        glass = [(x, max(z, right[0][1])) for x, z in across(foot, -.03) if abs(x) < right[0][0]-.01]
        outline = right+[(-x, z) for x, z in reversed(right[:-1])]
        self.deck_outline = outline
        if right[-1][1]-min(z for _, z in glass) > .02:
            sheet = tidy(outline+glass)
            patch(self.paint, c.deck, sheet, (), .05, WHITE, lines=[inset(sheet, d) for d in (.02, .045)])
        # Rubber foot of the rear window.
        z_end = right[-1][1]-.004
        foot_ = []
        for a in steps(24, -1, 1):
            p = c.crown(a*c.half, foot)
            x, _, z = c.road(p)
            q, r_ = c.deck.at(x, clamp(z+.014, right[0][1], z_end)), c.deck.at(x, clamp(z-.03, right[0][1], z_end))
            foot_.append([p+Y*.0012, q+Y*.0012, r_-Y*.012])
        self.trim.grid(foot_, lambda i, j: ['151517', '1a1a1c', '0a0a0b'][j], Y+Z*.4)
        lid = spec.get('lid')
        if lid:
            zs = steps(12, right[0][1]+.02, right[-1][1]-.10)
            for side in (-1, 1):
                line = [(c.deck.edge(z)[1]-lid['in'], z) for z in zs]
                self.seam(line, side, c.deck)

    # --- glasshouse ---
    def dlo(self):
        """The dark window line down the side, (z, y), counterclockwise."""
        c, d = self.car, self.car.spec['dlo']
        low = [(z, c.belt(z)+e) for z, e in densify(d['low'], .06, False)]
        top = spline(d['top'], 8)
        return soften(tidy(low+top[::-1]), d.get('round', .03), 5, .5)

    def greenhouse(self):
        c, spec = self.car, self.car.spec
        k = c.knot
        z0, z1 = spec['knots'][0][0][0], spec['knots'][-1][0][0]
        head = k[spec['screen'][1]]
        arcs = c.arcs(0, head)+c.arcs(head, c.arc[-1])[1:]
        self.rails = arcs
        edge = [c._arc(b)[1] for b in arcs]
        base = [(z, c.belt(z)) for z in self.levels(z0, z1)]
        frame = tidy(base+[tuple(p) for p in reversed(edge)])
        dlo = self.dlo()
        door = inset(dlo, -.020)
        A, B = c.A, c.B
        self.dlo_poly = dlo
        outer = [(z, max(y, c.belt(z)+.0005)) for z, y in door]
        front = clip(outer, 1, 0, B)
        rear = clip(outer, -1, 0, -B)
        lines = spec.get('pillar_lines', [])
        d = spec['dlo']
        gap = d.get('pillar', .034)
        lean = d.get('raked', 0.)
        # Pillars rake a little towards the roof.
        pane = {2: clip(dlo, 1, -lean, B-gap-lean*c.belt(B)), 4: clip(dlo, -1, lean, -(B+gap-lean*c.belt(B)))}
        cut = d.get('quarter')
        if cut:
            pane[5] = clip(pane[4], -1, .0, -(cut+.018))
            pane[4] = clip(pane[4], 1, 0., cut-.018)
        nib = d.get('nib')
        if nib:
            pane[6] = clip(pane[2], 1, 0, nib-.008)
            pane[2] = clip(pane[2], -1, 0, -(nib+.008))
        m = d.get('edge', .016)
        pane = {i: soften(inset(p, m), .03 if i != 6 else .012, 4) for i, p in pane.items()}
        self.panes = pane
        for side in (-1, 1):
            patch(self.paint, c.pane, frame, [inset(outer, -.0005)], .07, WHITE, side=side)
            # Frames, black surrounds and glass, front half on the door.
            for poly, own, on in [(front, (2, 6), side > 0), (rear, (4, 5), False)]:
                self.door(on)
                hole = [pane[i] for i in own if i in pane]
                dark = clip(dlo, 1, 0, B) if own[0] == 2 else clip(dlo, -1, 0, -B)
                patch(self.paint, c.pane, poly, [inset(dark, .0006)], .07, WHITE, side=side)
                with self.trim.made_of(PIANO):
                    patch(self.trim, c.pane, dark, hole, .07, GLOSS, .0008, .02, BLACK, side)
                for i in own:
                    if i in pane:
                        self.window(i, pane[i], side)
                # Inner frame seen from the seats.
                patch(self.cabin, c.pane, poly, [inset(h, .002) for h in hole], .09, spec.get('frame', '26262a'), -.03,
                      side=side, back=True)
                rim = [densify(h, .05) for h in hole]
                for loop in rim:
                    rows = [[flipped(c.pane.at(*p)+c.pane.normal(*p)*o, side) for p in loop+loop[:1]] for o in (-.006, -.031)]
                    mid = sum((Vector(q) for q in rows[0]), Vector())/len(rows[0])
                    self.cabin.grid(rows, '1b1b1e', lambda i, j: mid-rows[0][j])
                if own[0] == 2:
                    z = B-.002
                    self.seam(densify([(z, c.belt(z)), (z, max(q[1] for q in poly if abs(q[0]-B) < .03))], .06, False),
                              side, c.pane)
            self.door(False)
            seal = d.get('line')
            if seal:
                loop = densify(inset(dlo, -.004), .05)
                if seal == 'top':
                    loop = [p for p in loop if p[1] > c.belt(p[0])+.03]
                # Fixed and hinged halves separately, so none hangs in the air.
                for a, b, on in [(-9, B, side > 0), (B, 99, False)]:
                    self.door(on)
                    run = [p for p in _ordered(loop, a, b)]
                    if len(run) > 2:
                        bead(self.chrome, c.pane, run, d.get('width', .011), .004, self.bright, side, lift=.001)
                self.door(False)
            # Shoulder between the panels and the glass.
            zs = self.levels(z0, z1)
            for a, b, on in [(z0, A, False), (A, B, side > 0), (B, z1, False)]:
                run = [z for z in self.levels(a, b)]
                if len(run) < 2:
                    continue
                self.door(on)
                rows = [[flipped(c.rim(c.S(z)), side), flipped(c.glass_side(z, c.belt(z)), side)] for z in run]
                ns = [flipped(c.side.normal(c.S(z), c.belt(z)-.01), side) for z in run]
                ids = [[self.paint.vertex(r[0], WHITE, n), self.paint.vertex(r[1], shade(WHITE, .9), (n+Y*2).normalized())]
                       for r, n in zip(rows, ns)]
                for i in range(len(ids)-1):
                    self.paint.face([ids[i][0], ids[i][1], ids[i+1][1], ids[i+1][0]], Y+X*side*.5)
            self.door(False)
            # Gutter strip along the roof.
            n0, n1 = c.knot[spec['screen'][1]], c.knot[spec['back'][0]]
            tube(self.trim, [c.crown(side*c.half*.992, b)+Y*.0005 for b in c.arcs(n0-.02, n1+.02)], .0042, '19191c', 5)
        self.top()

    def levels(self, a, b, step=.05):
        """z values that coincide with the stations used by the flank below."""
        c = self.car
        out = [a]
        for s in c.lattice(c.S(a), c.S(b))[1:-1]:
            out.append(c._sample(c.pz, s))
        return out+[b]

    def window(self, i, poly, side):
        c = self.car
        loop = tidy(poly)
        xs = [p[0] for p in loop]
        lo, hi = min(xs), max(xs)

        def roof(z):
            best = -9
            for p, q in zip(loop, loop[1:]+loop[:1]):
                if (p[0]-z)*(q[0]-z) <= 0 and abs(p[0]-q[0]) > 1e-9:
                    best = max(best, mix(p[1], q[1], (z-p[0])/(q[0]-p[0])))
            return best if best > 0 else max(p[1] for p in loop if abs(p[0]-z) < .03)

        def uv(z, y):
            # Which pane, how far along it, and metres below its upper edge.
            u = .02+.96*clamp((z-lo)/(hi-lo))
            return ((i if side < 0 else i+8)+u, clamp(roof(clamp(z, lo+1e-5, hi-1e-5))-y, 0, .95))
        patch(self.glass, c.pane, loop, (), .055, lambda z, y: WHITE, -.006, side=side, uv=uv)

    def top(self):
        """Roof skin with the two screens let into it."""
        c, spec = self.car, self.car.spec
        k0, k1 = c.knot[spec['screen'][1]], c.knot[spec['back'][0]]
        end = c.arc[-1]
        h = c.half
        arcs = self.rails

        def quad(b0, b1, w0, w1, r):
            """Rounded window outline, half-widths as a share of the sheet."""
            low = [(a*h*w0, b0+spec.get('bow', .0)*(1-a*a)) for a in steps(8, -1, 1)]
            up = [(a*h*w1, b1) for a in steps(8, 1, -1)]
            return soften(low+up, r, 6, .5)
        rails = [b for b in arcs if b > k0-1e-6]
        sheet = [(h, b) for b in rails]+[(a*h, end) for a in steps(12, 1, -1)[1:-1]]
        sheet += [(-h, b) for b in reversed(rails)]+[(a*h, k0) for a in steps(12, -1, 1)[1:-1]]
        r = spec['back_cut']
        wide = [(h, b) for b in arcs if b < k0+1e-6]
        wide = tidy(wide+[(a*h, k0) for a in steps(12, 1, -1)[1:-1]]+[(-a, b) for a, b in reversed(wide)]+[(a*h, 0) for a in steps(12, -1, 1)[1:-1]])
        rear = quad(k1+r.get('start', .02), end-r.get('end', .035), r['top'], r['base'], r.get('round', .06))
        patch(self.paint, c.upper, sheet, [rear], .06, WHITE, rim=.012, rims='h', rimcolor='202022')
        for name, hole, pad, uvid in [('front', wide, (.045, .055), 0), ('rear', rear, (.03, .03), 1)]:
            clear = soften(inset(hole, pad[0]), .05, 6, .5)
            if name == 'front':
                clear = soften(quad(.07, k0-.05, .90, .885, .05), .05, 5, .5)
            with self.trim.made_of(PIANO):
                patch(self.trim, c.upper, hole, [clear], .06, GLOSS, -.0015)
            patch(self.trim, c.upper, hole, [clear], .07, '141416', -.008, back=True)
            xs, ys = [p[0] for p in clear], [p[1] for p in clear]
            x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)

            def uv(a, b, i=uvid, x0=x0, x1=x1, y0=y0, y1=y1):
                v = clamp((b-y0)/(y1-y0))
                return i+.02+.96*clamp((a-x0)/(x1-x0)), v if i == 0 else 1-v
            patch(self.glass, c.upper, clear, (), .06, WHITE, -.003, uv=uv)
            if name == 'rear':
                self.rear_clear = clear
            else:
                self.front_clear = clear
        # Headlining and the inside of the pillars.
        lining = spec.get('lining', 'a9a59c')
        z_in = c.arcs(k0-.02, k1+.03, .1)
        rows = [[c.crown(a*h*.985, b)-c.upper.normal(a*h*.985, b)*.034 for a in steps(18, -1, 1)] for b in z_in]
        self.cabin.grid(rows, lambda i, j: shade(lining, .92), -Y)
        for side in (-1, 1):
            for b0, b1, col in [(.02, k0, shade(lining, .75)), (k1, end-.03, shade(lining, .75))]:
                rows = [[c.crown(side*h*w, b)-c.upper.normal(side*h*w, b)*d for w, d in [(.90, .014), (.93, .035), (.985, .045)]]
                        for b in c.arcs(b0, b1, .09)]
                self.cabin.grid(rows, col, lambda i, j: -c.upper.normal(side*h*.95, c.arcs(b0, b1, .09)[i])-X*side)
            # Pillar and quarter lining around the side windows.
            zs = self.levels(spec['knots'][0][0][0], spec['knots'][-1][0][0])
            edge = [c._arc(b)[1] for b in arcs]
            frame = tidy([(z, c.belt(z)) for z in zs]+[tuple(p) for p in reversed(edge)])
            patch(self.cabin, c.pane, frame, [inset(self.dlo_poly, -.018)], .1, shade(lining, .8), -.036, side=side, back=True)

    # --- fittings ---
    def mirrors(self):
        c, spec = self.car, self.car.spec
        m = spec['mirror']
        look = m.get('style', 'body')
        x, y, z = m['at']
        w, h, d = m.get('size', (.21, .135, .115))
        for side in (-1, 1):
            self.door(side > 0)
            centre = Vector((side*x, y, z))
            rot = ay(-side*.20)
            foot = flipped(c.pane.at(z+.05-c.fa, c.belt(z+.05-c.fa)+.045), side) if m.get('sail', True) else \
                flipped(c.rim(c.S(z+.06-c.fa)), side)-Y*.02
            tube(self.trim, [foot-X*side*.01, mix(foot, centre, .45)-Y*.012, centre-Y*h*.34], [.030, .024, .026], '1a1a1d', 10, flat=.62)
            pod(self.paint if look == 'body' else self.trim, centre, (w, h, d), WHITE if look == 'body' else '17171a',
                rot, 26, 14, 2.9, .30)
            box(self.trim, centre+rot@Vector((0, -h*.43, .004)), (w*.80, h*.13, d*.66), '141417', .012, .006, rot, 3)
            box(self.trim, centre+rot@Vector((0, 0, d*.135)), (w*.93, h*.86, .012), '101013', .028, .004, rot, 5)
            box(self.mirror, centre+rot@Vector((0, 0, d*.135+.0065)), (w*.86, h*.76, .003), 'a1b1b8', .024, .001, rot, 5)
            # Repeater along the outer edge.
            box(self.signal[side], centre+rot@Vector((side*w*.33, -h*.05, -d*.40)), (w*.26, .010, .02), 'd8801c', .004, .002, rot)
            self.door(False)
        panel = rot@Vector((0, 0, d*.135+.0092))
        c.anchors['mirror'] = {'x': x, 'y': y, 'z': z, 'yaw': .20, 'out': d*.135+.0095, 'w': w*.86/2-.003, 'h': h*.76/2-.003}

    def wipers(self):
        c, spec = self.car, self.car.spec
        import numpy as np
        out = []
        sets = [(0, u, tip, reach, 1) for u, tip, reach in spec.get('wipers', [(.40, .15, .30), (.86, .62, .28)])]
        if spec.get('rear_wiper'):
            sets.append((1, *spec['rear_wiper'], -1))
        for index, (pane, u, tip, reach, sense) in enumerate(sets):
            clear = self.rear_clear if pane else self.front_clear
            ys = [p[1] for p in clear]
            low, high = (max(ys), min(ys)) if pane else (min(ys), max(ys))
            up = 1 if not pane else -1
            h = c.half
            a0 = (2*u-1)*h
            b0 = low-up*(.055 if not pane else .02)
            anchor = c.upper.at(a0, b0)
            # A plane through the pivot and the middle of the glass.
            p1, p2 = c.upper.at(0, low), c.upper.at(0, high)
            t = (p2-p1).normalized()
            n = Vector((0, t.z, -t.y))
            if n.y < 0:
                n = -n
            anchor = anchor+n*.010
            arm = Part('Wiper'+str(index), .15, .49, pivot=anchor)
            cylinder(self.trim, anchor-n*.004, n, .022, .017, '161618', 12, .002)
            cylinder(arm, anchor+n*.010, n, .014, .014, '1b1b1e', 12, .003)

            def glass(a, b, lift):
                return c.upper.at(a, b)+c.upper.normal(a, b)*(lift-.003)
            am = (2*tip-1)*h
            bm = low+up*.052
            mid = glass(am, bm, .024)
            tube(arm, [anchor+n*.012, anchor.lerp(mid, .3)+n*.012, mid], [.010, .009, .006], '1a1a1d', 6, flat=.6)
            k = h/c.crown(h, bm).x
            path = [(am+v*reach*k, bm-up*.05*v*reach*(1 if sense > 0 else -1)) for v in steps(16, -1, 1)]
            tube(arm, [glass(a, b, .0055) for a, b in path], .0042, '0f0f11', 4)
            tube(arm, [glass(a, b, .0125) for a, b in path], [.004+.006*(1-abs(v)**2) for v in steps(16, -1, 1)], '19191c', 5, flat=.7)
            box(arm, mid, (.05, .018, .02), '1c1c1f', .006)
            # How far the glass stands off that plane, as a quadratic in the
            # plane's own axes measured from the pivot.
            rows, values = [], []
            for a in steps(16, -.93, .93):
                for b in steps(10, low, high):
                    q = c.upper.at(a*h, b)-anchor
                    x, v = q.x, q.dot(t)
                    X_ = x+anchor.x
                    rows.append([1, v, v*v, X_*X_, X_*X_*v, X_**4])
                    values.append(q.dot(n))
            fit = np.linalg.lstsq(np.array(rows), np.array(values), rcond=None)[0]
            far = max((glass(a, b, 0)-anchor).length for a, b in path)
            out.append({'rear': bool(pane), 'along': [round(v, 5) for v in t], 'normal': [round(v, 5) for v in n],
                        'fit': [round(float(v), 6) for v in fit], 'reach': [.10, round(far, 4)],
                        'turn': 1.62 if not pane else 2.4, 'pivot': [round(v, 5) for v in anchor]})
        c.anchors['wipers'] = out

    def plates(self):
        c, spec = self.car, self.car.spec
        for s, key in [(1, 'plate_rear'), (-1, 'plate_front')]:
            y, lean = spec[key]
            st = c.L if s > 0 else spec.get('plate_x', 0.)
            base = c.skin(st, y)
            reach = max((c.skin(st+u, y+v)-base).z*s for u in (-.2, 0, .2) for v in (-.05, .05))
            o = base+Z*s*(max(reach, 0)+.012)
            up = (Y-Z*s*lean).normalized()
            right = X*s
            if s < 0 and st:
                right = -c.side.normal(st, y).cross(Y).normalized()
                right = right if right.x < 0 else -right
                up = (up-right*up.dot(right)).normalized()
            out = right.cross(up)

            def at(dx, dy, dz):
                return o+right*dx+up*dy+out*dz
            rot = axes(right, up, out)
            box(self.trim, o, (.536, .126, .016), BLACK, .010, .003, rot)
            box(self.trim, at(0, 0, .010), (.522, .113, .006), 'f5f5ef', .007, .002, rot)
            box(self.trim, at(-.240, 0, .0135), (.040, .107, .0013), '13419e', .002, .0003, rot)
            lettering(self.trim, 'SRB', at(-.240, -.029, .0146), right, up, .0073, .012, .0023, WHITE, 1.52)
            lettering(self.trim, 'BG', at(-.162, 0, .0146), right, up, .035, .065, .010, '0e1012', 1.47)
            lettering(self.trim, spec['registration'], at(.094, 0, .0146), right, up, .037, .066, .009, '0e1012', 1.39)
            crest = [(-.104, .033), (-.071, .033), (-.071, .005), (-.076, -.005), (-.087, -.012), (-.099, -.005), (-.104, .005)]
            self.trim.poly([at(px, py, .0146) for px, py in crest], 'd4171b', out)
            for w, h in [(.032, .005), (.005, .042)]:
                box(self.trim, at(-.0875, .011, .0150), (w, h, .0005), WHITE, rot=rot)
            for px in (-.207, .246):
                cylinder(self.chrome, at(px, .011, .0135), out, .004, .0048, STEEL, 8)
            if s > 0:
                screw = at(.246, .011, .016)
                c.anchors['mask'] = [round(v, 4) for v in screw]
                for x in (-.13, .13):
                    box(self.trim, at(x, .083, .012), (.05, .016, .03), '161618', .004, .002, rot)
                    box(self.chrome, at(x, .0745, .016), (.036, .002, .016), 'e8e6dc', rot=rot)

    def sign(self):
        """The same lit roof box as on the Yugo, on magnets."""
        c = self.car
        zc = .262
        roof = c.roof_at(zc)
        base = roof+.052
        lamp = Part('TaxiLamp', .035, .33)
        trim, chrome = self.trim, self.chrome
        ink = '0c1014'

        def loft(part, sections, colors):
            rings = [[Vector((x, base+y, zc-z)) for x, z in round_rect(w, d, r, nc=4, horizontal=6, vertical=1)]
                     for y, w, d, r in sections]
            part.grid(rings, lambda i, j: colors[i], wrap=True)
            part.poly(rings[0], colors[0], -Y)
            part.poly(rings[-1], colors[-1], Y)
        for side in (-1, 1):
            x = .199*side
            lo, hi = 0., c.half
            for _ in range(24):
                m = (lo+hi)/2
                if c.crown(m, c.arc[-1]*.5).x < abs(x):
                    lo = m
                else:
                    hi = m
            y = c.crown(lo, self._arc_at(zc)).y
            cylinder(trim, (x, y+.003, zc), Y, .013, .054, '19191c', 16, .003)
            cylinder(chrome, (x, y+.011, zc), Y, .006, .047, '999693', 16, .002)
            box(trim, (x, (y+base)/2, zc), (.068, base-y, .065), RUBBER, .011, .006)
        loft(trim, [(-.011, .601, .159, .032), (-.006, .623, .176, .034), (.003, .627, .177, .034), (.012, .621, .173, .034)],
             ['121216', RUBBER, '333339', '17191c'])
        loft(chrome, [(.005, .628, .179, .035), (.008, .628, .179, .035)], ['adada6']*2)
        loft(lamp, [(.010, .608, .165, .027), (.015, .613, .167, .028), (.022, .611, .16652, .028), (.112, .555, .13592, .025),
                    (.145, .506, .1247, .023), (.158, .478, .117, .022), (.168, .442, .103, .023), (.175, .401, .077, .024),
                    (.179, .348, .045, .018)],
             ['e7c373', 'f8dea4', 'ffedc4', 'fff3d4', 'fff4cf', 'fff6df', 'fff5d7', 'fce9c8', 'fff1cc'])
        for s in (-1, 1):
            right, up = X*s, Y-Z*(s*.17)
            outward = right.cross(up).normalized()

            def point(x, y, d=.00175):
                return Vector((s*x, base+y, zc+s*(.087-.17*y)))+outward*d

            def fill(poly, col=ink):
                trim.poly([point(x, y) for x, y in poly], col, outward)

            def rect(x1, y1, x2, y2):
                fill([(x1, y1), (x2, y1), (x2, y2), (x1, y2)])

            def letter(x0, w, points):
                fill([(x0+w*x, .031+.110*y) for x, y in points])
            letter(-.173, .090, [(0, 1), (1, 1), (1, .783), (.646, .783), (.646, 0), (.354, 0), (.354, .783), (0, .783)])
            letter(-.081, .101, [(0, 0), (.35, 1), (.65, 1), (1, 0), (.733, 0), (.50, .717), (.267, 0)])
            letter(-.081, .101, [(.27, .182), (.729, .182), (.685, .37), (.315, .37)])
            letter(.025, .092, [(0, 1), (.313, 1), (.506, .671), (.704, 1), (1, 1), (.668, .514), (1, 0), (.69, 0),
                                (.49, .337), (.291, 0), (-.012, 0), (.335, .502)])
            rect(.132, .031, .160, .141)
            for side in (-1, 1):
                x0 = side*.218
                for i in range(4):
                    for j in range(3):
                        if (i+j) % 2:
                            x, y = x0+(i-2)*.0175, .063+j*.0175
                            rect(x, y, x+.0175, y+.0175)
                lettering(trim, 'BG' if side < 0 else '045', point(x0, .040), right, up, .0128, .0188, .0046, ink, 1.449)
        c.anchors['sign'] = [0, round(base+.083, 4), zc]
        c.anchors['roof'] = round(roof, 4)

    def _arc_at(self, z):
        c = self.car
        lo, hi = 0., c.arc[-1]
        for _ in range(40):
            m = (lo+hi)/2
            if c._arc(m)[0][0]+c.fa < z:
                lo = m
            else:
                hi = m
        return lo

    def vinyl(self):
        """Checker belt and the fleet plaque on the front doors."""
        c, spec = self.car, self.car.spec
        ink = '1c1d20'
        y0 = Table([(k, v) for k, v in spec['checker']['y']])
        r = spec['arch']

        def cell(side, z0, z1, lo, hi, owner):
            pts = []
            for z, v in ((z0, lo), (z1, lo), (z1, hi), (z0, hi)):
                s = c.S(z)
                pts.append((c.skin(s, y0(z)+v)+c.side.normal(s, y0(z)+v)*.0016, c.side.normal(s, y0(z)+v)))
            ids = [owner.vertex(flipped(p, side), ink, flipped(n, side)) for p, n in pts]
            owner.face(ids, X*side)
        runs = spec['checker'].get('runs') or [(r*.62, c.A-.008), (c.A+.008, c.B-.008), (c.B+.008, spec['rear_door']-.008),
                                               (spec['rear_door']+.008, c.wb+r*.55)]
        for side in (-1, 1):
            for a, b in runs:
                owner = self.trim_[1] if side > 0 and a >= c.A and b <= c.B else self.trim_[0]
                n = round((b-a)/.036)
                for i in range(n):
                    z0, z1 = mix(a, b, i/n), mix(a, b, (i+1)/n)
                    cell(side, z0, z1, 0, .0035, owner)
                    cell(side, z0, z1, .0605, .064, owner)
                    lo = .006 if i % 2 else .032
                    cell(side, z0, z1, lo, lo+.026, owner)
            owner = self.trim_[1] if side > 0 else self.trim_[0]
            z, y = spec['checker']['plaque']
            s = c.S(z)
            n = flipped(c.side.normal(s, y), side)
            o = flipped(c.skin(s, y), side)+n*.0022
            right = -Z*side
            up = n.cross(right).normalized()
            right = up.cross(n).normalized()
            for dist, rad, col in [(0, .083, ink), (.00065, .076, 'f4e9d2'), (.0013, .071, '24262b')]:
                pts = [o+n*dist+right*(cos(a)*rad)+up*(sin(a)*rad) for a in steps(32, 0, 2*pi)[:-1]]
                owner.poly(pts, col, n)
            lettering(owner, 'BG', o+up*.017+n*.0022, right, up, .032, .044, .0083, 'fff3d7', 1.47)
            lettering(owner, '045', o-up*.032+n*.0022, right, up, .015, .023, .0049, 'ffcc41', 1.43)


def _ordered(loop, a, b):
    """The run of a closed loop with a<=z<=b, starting where it enters."""
    ok = [a <= p[0] <= b for p in loop]
    n = len(loop)
    if all(ok):
        return loop+loop[:1]
    start = next((i for i in range(n) if ok[i] and not ok[i-1]), None)
    if start is None:
        return []
    out = []
    for k in range(n):
        p = loop[(start+k) % n]
        if not ok[(start+k) % n]:
            break
        out.append(p)
    return out

