"""Lamps, grilles and badges for the two ends of a car.

`nose` and `stern` are the body skin measured from the middle of each end, so
a is close to x and positive on the right. Pairs are drawn on both sides.
"""
from core import *


class Ends:
    def __init__(self, shell):
        self.shell, self.car = shell, shell.car
        c = self.car
        self.nose = Surface(lambda a, y: c.skin(a, y), lambda a, y: c.outward(a, y), eps=.012)
        self.stern = Surface(lambda a, y: c.skin(c.L-a, y), lambda a, y: c.outward(c.L-a, y), eps=.012)

    def sides(self, pair):
        return (1, -1) if pair else (1,)

    def panel(self, part, surf, poly, color, lift=.002, rim=.004, pair=True, holes=(), step=.05, back=False, rimcolor=None):
        for s in self.sides(pair):
            patch(part, surf, poly, holes, step, color, lift, rim, rimcolor, s, back=back, rims='o')

    def well(self, surf, poly, depth=.045, color='060607', pair=True):
        """Dark floor behind a hole in the bodywork."""
        self.panel(self.shell.trim, surf, inset(poly, -.006), color, -depth, 0, pair, step=.07)

    def rails(self, part, surf, poly, ys, width, height, color, lift=-.014, pair=False, profile=None, tilt=0.):
        """Horizontal bars inside an outline."""
        for y in ys:
            for p, q in spans(poly, (-1.2, y-1.2*tilt), (1.2, y+1.2*tilt)):
                for s in self.sides(pair):
                    bead(part, surf, along(p, q), width, height, color, s, lift=lift, profile=profile)

    def posts(self, part, surf, poly, xs, width, height, color, lift=-.014, pair=False, lean=0.):
        for x in xs:
            for p, q in spans(poly, (x-lean, 0.), (x+lean, 1.4)):
                for s in self.sides(pair):
                    bead(part, surf, along(p, q), width, height, color, s, lift=lift)

    def lattice(self, part, surf, poly, pitch, width, height, color, lift=-.012, pair=False, slope=.62):
        """Two sets of leaning bars: a diamond mesh."""
        x0, x1 = min(p[0] for p in poly), max(p[0] for p in poly)
        y0, y1 = min(p[1] for p in poly), max(p[1] for p in poly)
        run = (y1-y0)/slope
        n = math.ceil((x1-x0+run)/pitch)
        for i in range(n+1):
            x = x0-run+i*pitch
            for a, b in [((x, y0), (x+run, y1)), ((x, y1), (x+run, y0))]:
                for p, q in spans(poly, a, b):
                    for s in self.sides(pair):
                        bead(part, surf, along(p, q, .08), width, height, color, s, lift=lift, profile=[(-1, 0), (0, 1), (1, 0)])

    def studs(self, part, surf, poly, px, py, w, h, color, lift=-.010, pair=False, fade=None, stagger=True):
        """Rows of little diamonds hung in a grille."""
        xs, ys = [p[0] for p in poly], [p[1] for p in poly]
        small = inset(poly, max(w, h)*.6)
        j = 0
        y = min(ys)+py*.5
        while y < max(ys):
            n = math.ceil(max(map(abs, xs))/px)+1
            for i in range(-n, n+1):
                x = (i+(.5 if j % 2 and stagger else 0))*px
                if not inside(small, x, y):
                    continue
                k = fade(x, y) if fade else 1.
                for s in self.sides(pair):
                    q = [surf.at(x+dx*w*k, y+dy*h*k)+surf.normal(x, y)*(lift+up) for dx, dy, up in
                         [(-.5, 0, 0), (0, -.5, 0), (.5, 0, 0), (0, .5, 0), (0, 0, .005)]]
                    q = [flipped(v, s) for v in q]
                    n0 = flipped(surf.normal(x, y), s)
                    ids = [part.vertex(v, color) for v in q]
                    for a in range(4):
                        part.face([ids[a], ids[(a+1) % 4], ids[4]], n0, False)
            y += py
            j += 1

    def surround(self, part, surf, poly, width, height, color, pair=False, lift=.001, off=-.002):
        loop = densify(inset(poly, off), .04)
        for s in self.sides(pair):
            bead(part, surf, loop, width, height, color, s, closed=True, lift=lift)

    def stroke(self, part, surf, path, width, color, lift=-.008, height=None, pair=True, smooth_=True, closed=False):
        """A light guide or a trim strip along a path."""
        pts = spline(path, 6, closed) if smooth_ and len(path) > 2 else densify(path, .04, closed)
        for s in self.sides(pair):
            bead(part, surf, pts, width, height or width*.6, color, s, closed=closed, lift=lift)

    def projector(self, surf, a, y, r, lift=-.03, pair=True, ringcol='8f9194', lens='eef2f4'):
        sh = self.shell
        for s in self.sides(pair):
            n = flipped(surf.normal(a, y), s)
            n = (n*.35-Z*.65*(1 if surf is self.nose else -1)).normalized()
            p = flipped(surf.at(a, y), s)+n*lift
            revolve(sh.trim, p, n, [(-.02, r*1.35), (.006, r*1.32), (.010, r*1.22), (.004, r*1.08)],
                    ['101012', '3a3b3e', '2a2b2d', '141416'], 24)
            revolve(sh.chrome, p, n, [(.004, r*1.10), (.009, r*1.05), (.004, r*.98)], ringcol, 24)
            revolve(sh.head, p, n, [(.000, r), (r*.22, r*.86), (r*.38, r*.55), (r*.44, r*.2), (r*.45, 0)],
                    ['6f767c', 'aab4ba', 'd9e2e6', lens, lens], 20)

    def cubes(self, surf, spots, w, h, lift=-.02, pair=True, color='f2f6f8'):
        """LED modules: bright squares in dark frames."""
        for a, y in spots:
            for s in self.sides(pair):
                n = flipped(surf.normal(a, y), s)
                n = (n*.5-Z*.5).normalized()
                right = Y.cross(n).normalized()
                rot = axes(right, n.cross(right), n)
                p = flipped(surf.at(a, y), s)+flipped(surf.normal(a, y), s)*lift
                box(self.shell.chrome, p, (w*1.2, h*1.25, .012), '5a5c60', .004, .002, rot)
                box(self.shell.head, p+n*.007, (w, h, .006), color, .003, .0015, rot)

    def cover(self, surf, poly, lift=-.001, pair=True):
        self.panel(self.shell.lens, surf, poly, 'dfe8ec', lift, 0, pair)

    def lampshell(self, poly, depth=.045, color='0b0c0e', surf=None):
        surf = surf or self.nose
        self.well(surf, poly, depth, color)
        self.cover(surf, inset(poly, -.001))

    def anchor_head(self, a, y, w=.09, h=.05):
        p = self.nose.at(a, y)
        self.car.anchors['head'] = {'x': round(p.x, 4), 'y': round(p.y, 4), 'z': round(p.z, 4), 'w': w, 'h': h}

    def anchor_tail(self, a, y):
        p = self.stern.at(a, y)
        self.car.anchors['lamp'] = {'x': round(p.x, 4), 'y': round(p.y, 4), 'z': round(p.z, 4)}

    def tail_lens(self, poly, color='6d0a0d', lift=.0035, part=None, rim=.007, dark=True, pair=True):
        """Red cover standing a little proud, with a black gasket round it."""
        sh = self.shell
        if dark:
            with sh.trim.made_of(PIANO):
                self.panel(sh.trim, self.stern, inset(poly, -.006), '0b0b0d', .0022, .006, pair, step=.03)
        self.panel(part or sh.stop, self.stern, poly, color, lift, rim, pair, rimcolor=shade(color, .5), step=.03)
        # The clear cover stands over the guides and catches the sky.
        self.panel(sh.lens, self.stern, inset(poly, .003), 'dfe8ec', lift+.0072, .006, pair, step=.035)

    def exhaust(self, x, y, w, h, z=None, look='c9cacb', pair=True, side=None):
        """A trim tip let into the lower edge of the bumper."""
        c = self.car
        for s in ([side] if side else self.sides(pair)):
            p = flipped(self.stern.at(x, y), s)
            zc = p.z if z is None else z
            pts = round_rect(w, h, min(w, h)*.48, nc=5)
            rows = [[Vector((p.x+u*k, p.y+v*k, zc+d)) for u, v in pts] for d, k in
                    [(-.09, .96), (.010, 1.), (.014, .97), (.012, .88), (-.07, .84)]]
            self.shell.chrome.grid(rows, lambda i, j: [shade(look, .5), look, look, shade(look, .6), '0a0a0b'][i],
                                   lambda i, j: (rows[1][j]-Vector((p.x, p.y, zc)))*(1 if i < 2 else -1)+Z*(1 if i in (1, 2) else 0), wrap=True)
            self.shell.trim.poly([Vector((p.x+u*.86, p.y+v*.86, zc-.065)) for u, v in pts], '050505', Z)
        c.anchors.setdefault('exhaust', [round(v, 4) for v in (flipped(self.stern.at(x, y), side or -1)+Z*.012)])

    # --- badges ---
    def frame(self, surf, a, y):
        n = surf.normal(a, y)
        right = Y.cross(n).normalized()
        return surf.at(a, y), right, n.cross(right).normalized(), n

    def script(self, surf, msg, a, y, w, h, stroke, color=SILVER, lift=.0045, advance=1.36, part=None):
        p, right, up, n = self.frame(surf, a, y)
        lettering(part or self.shell.chrome, msg, p+n*lift, right, up, w, h, stroke, color, advance)

    def star(self, surf, a, y, r, lift=.004, plate=True):
        p, right, up, n = self.frame(surf, a, y)
        p = p+n*lift
        ch = self.shell.chrome
        if plate:
            cylinder(self.shell.trim, p-n*.002, n, .006, r*1.02, '0d0e11', 36, .002)
        ring(ch, p+n*.004, n, r, r*.075, 'e4e5e6', 40, 6)
        star(ch, p+n*.004, right, up, n, r*.96, 'ecedee')

    def rings(self, surf, a, y, r, lift=.004, tube_=.10):
        p, right, up, n = self.frame(surf, a, y)
        for i in range(4):
            ring(self.shell.chrome, p+right*((i-1.5)*r*1.42)+n*(lift+.002*(i % 2)), n, r, r*tube_, 'e6e7e8', 32, 6)

    def ellipses(self, surf, a, y, w, lift=.004):
        p, right, up, n = self.frame(surf, a, y)
        p = p+n*lift
        ch = self.shell.chrome

        def oval(cy, rx, ry, t):
            tube(ch, [p+right*(rx*cos(q))+up*(cy+ry*sin(q)) for q in steps(36, 0, 2*pi)[:-1]], t, 'e8e9ea', 6, True)
        oval(0, w*.5, w*.335, w*.034)
        oval(w*.115, w*.29, w*.105, w*.026)
        oval(w*.02, w*.105, w*.255, w*.026)

    def biscione(self, surf, a, y, r, lift=.004):
        """Round badge: red cross on white, green serpent on blue."""
        p, right, up, n = self.frame(surf, a, y)
        t = self.shell.trim

        def disc(cx, cy, rad, col, d, k0=0., k1=2*pi):
            pts = [p+right*(cx+rad*cos(q))+up*(cy+rad*sin(q))+n*(lift+d) for q in steps(28, k0, k1)]
            t.poly(pts if k1-k0 < 6 else pts[:-1], col, n)
        cylinder(t, p+n*(lift-.002), n, .006, r, '1b2c55', 36, .001)
        ring(self.shell.chrome, p+n*(lift+.001), n, r, r*.07, 'd9dadb', 36, 6)
        ring(self.shell.chrome, p+n*(lift+.001), n, r*.70, r*.04, 'd9dadb', 32, 5)
        disc(0, 0, r*.67, 'f1f1ec', .0014, pi/2, 3*pi/2)
        disc(0, 0, r*.67, '7fb2d6', .0014, -pi/2, pi/2)

        def bar_(x0, x1, y0, y1, col, d=.0020):
            t.poly([p+right*x*r+up*v*r+n*(lift+d) for x, v in [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]], col, n)
        bar_(-.42, -.26, -.50, .50, 'b3141c')
        bar_(-.63, -.05, -.08, .08, 'b3141c')
        tube(t, [p+right*(r*(.30+.12*sin(q*7)))+up*(r*(.52-1.0*q))+n*(lift+.003) for q in steps(22)], r*.055, '2c7a3d', 5)

    def shield(self, surf, a, y, h, lift=.004):
        """The lion's-head shield."""
        p, right, up, n = self.frame(surf, a, y)
        out = [(-.40, .5), (.40, .5), (.42, .05), (.30, -.28), (0, -.52), (-.30, -.28), (-.42, .05)]
        tr, ch = self.shell.trim, self.shell.chrome
        q = [p+right*u*h+up*v*h+n*lift for u, v in out]
        tr.poly([v+n*.001 for v in q], '08090b', n)
        tube(ch, q, h*.028, 'd4d6d8', 5, True)
        # Mane, brow and muzzle in a few strokes.
        for path in [[(-.05, .36), (.18, .30), (.27, .08), (.16, -.06), (.24, -.16), (.10, -.30)],
                     [(-.05, .36), (-.22, .22), (-.27, -.02), (-.14, -.30), (.00, -.38), (.10, -.30)],
                     [(-.02, .20), (.08, .16), (.05, .04)], [(-.12, .10), (-.08, -.10), (.02, -.18)]]:
            tube(ch, [p+right*u*h+up*v*h+n*(lift+.003) for u, v in spline(path, 4)], h*.022, 'e8eaec', 5)

    def chevrons(self, surf, a, y, w, lift=.004, color='e2e4e5', part=None, thick=.13):
        p, right, up, n = self.frame(surf, a, y)
        part = part or self.shell.chrome
        for k in (0, 1):
            base = -.33+.42*k
            q = [(-.5, base), (0, base+.42), (.5, base), (.5, base-thick-.05), (0, base+.42-thick-.10), (-.5, base-thick-.05)]
            pts = [p+right*u*w+up*v*w+n*(lift+.004) for u, v in q]
            low = [v-n*.006 for v in pts]
            for tri in [(0, 1, 4, 5), (1, 2, 3, 4)]:
                part.poly([pts[i] for i in tri], color, n)
            mid = sum(pts, Vector())/6
            part.grid([pts, low], shade(color, .6), lambda i, j: pts[j]-mid, smooth=False, wrap=True)

    def arrow(self, surf, a, y, r, lift=.004):
        """The winged arrow in its ring."""
        p, right, up, n = self.frame(surf, a, y)
        ch, t = self.shell.chrome, self.shell.trim
        cylinder(t, p+n*(lift-.002), n, .006, r, '0e100f', 32, .001)
        ring(ch, p+n*(lift+.002), n, r, r*.10, 'd6d8d8', 36, 6)
        cylinder(t, p+n*(lift+.0014), n, .001, r*.80, '1f6b35', 28)

        def f(q, col='dfe2e1'):
            t.poly([p+right*u*r+up*v*r+n*(lift+.0030) for u, v in q], col, n)
        f([(-.62, -.16), (-.30, -.16), (-.30, .02), (-.62, .02)])
        f([(-.30, -.12), (.34, -.12), (.34, .0), (-.30, .0)])
        f([(.28, -.30), (.70, -.06), (.28, .18)])
        for k in range(3):
            f([(-.24+.13*k, .02), (-.14+.13*k, .02), (.02+.13*k, .42-.06*k), (-.13+.13*k, .46-.06*k)])


def star(part, p, right, up, n, r, color):
    """Three tapering, ridged points."""
    for i in range(3):
        a = pi/2+i*2*pi/3
        d, s = right*cos(a)+up*sin(a), right*-sin(a)+up*cos(a)
        tip, ridge = p+d*r, p+n*r*.13
        for k in (-1, 1):
            root = p+d*r*.06+s*k*r*.13
            back = p+(right*cos(a+k*pi/3)+up*sin(a+k*pi/3))*r*.14
            part.poly([ridge, tip, root], shade(color, .95 if k > 0 else .78), n)
            part.poly([ridge, root, back], shade(color, .9 if k > 0 else .75), n)
