"""Interiors. Controls sit exactly where the Yugo's do, because the driver's
arms are animated to them. Everything around them belongs to each car.
"""
from core import *

RAKE = ax(-.488)
HUB = Vector((-.344, .735, -.299))
AXIS = RAKE @ Z


def furnish(sh, st):
    Cabin(sh, {**DEFAULT, **st}).build()


DEFAULT = dict(top='26272a', mid='3a3b3e', low='1d1d20', accent='b9bbbd', cloth='3b3c40', stitch='77787c', card='2b2c2f',
               insert='45464a', carpet='151517', rim='1c1c1f', spokes='26272a', trimline='c4c6c8', screen='wide', vents='slim',
               wheel='three', badge=None, glow='ffb060', bolster=.155, seat_w=.50, lining=None, wood=None)


class Cabin:
    def __init__(self, sh, st):
        self.sh, self.c, self.st = sh, sh.car, st
        self.dash = Part('Dials', .02, .6)
        self.lever = Part('Gearstick', .25, .43, pivot=(0, .434, -.167))
        self.knob = {1: Part('Tuning', .09, .29, pivot=(.079, .451, -.367)), -1: Part('Volume', .09, .29, pivot=(-.079, .451, -.367))}
        self.warning = {s: Part('ArrowL' if s < 0 else 'ArrowR', .05, .51) for s in (-1, 1)}
        self.dipper = Part('Dipper', .11, .57, pivot=(-.615, .721, -.436))
        self.hazards = Part('Hazard', .08, .47, pivot=(-.563, .721, -.436))
        self.parking = Part('Handbrake', .02, .56, pivot=(0, .44, .197))
        self.cloth = Part('Seatcloth', 0., .92)
        c = self.c
        # Half-width between the door cards, and of the glass at eye level.
        self.wide = c.skin(c.S(c.A+.35), .62+c.lift).x-.085
        self.front = -.655

    def build(self):
        self.floor()
        self.doors()
        self.fascia()
        self.console()
        self.cluster()
        self.column()
        self.seats()
        self.mirror()

    def floor(self):
        c, st, cab = self.c, self.st, self.sh.cabin
        w, end = self.wide, c.fa+c.wb-.42
        box(cab, (0, .278, (end-.62)/2), (2*w, .096, end+.62), st['carpet'], .019)
        box(cab, (0, .335, (end-.55)/2), (.27, .15, end+.55), st['low'], .04, .014)
        # Pedal wall and the bulkhead behind the dash.
        box(cab, (0, .47, -.66), (2*w, .40, .06), st['carpet'], .02)
        for i in range(3):
            box(cab, (-.456+.091*i, .405, -.507), (.058, .061, .011), '1a1a1c', .005, .003, ax(-.47))
            box(self.sh.chrome, (-.456+.091*i, .405, -.5005), (.040, .044, .001), '6d6f72', rot=ax(-.47))
        # Boot wall, wheel boxes and rear shelf.
        rear = 1.30 if c.spec.get('hatch') else 1.34
        yb = c.belt(rear-c.fa)-c.lift
        box(cab, (0, (.33+yb)/2, rear+.10), (2*w*.96, yb-.36, .05), st['low'], .02)
        zs = c.spec['knots'][-1][1][0]+c.fa
        shelf = min(zs-.02, rear+.75)
        if shelf > rear:
            box(cab, (0, yb-.035, (rear+shelf)/2), (2*w*.95, .022, shelf-rear+.1), shade(st['low'], 1.15), .01)
            for x in (-.42, .42):
                cylinder(cab, (x, yb-.022, rear+.14), Y, .008, .075, '19191b', 24, .003)
        for s in (-1, 1):
            box(cab, (s*(w-.05), .50, c.fa+c.wb-.08), (.12, .46, .74), st['low'], .05, .02)

    # --- doors ---
    def doors(self):
        c, sh, st = self.c, self.sh, self.st
        surf = Surface(lambda s, y: c.skin(s, y), c.outward, eps=.02)
        zr = c.spec['rear_door']
        for side in (-1, 1):
            for z0, z1, front in [(c.A+.012, c.B-.012, True), (c.B+.012, min(zr+.05, c.wb-.30), False)]:
                sh.door(side > 0 and front)
                a, b = c.S(z0), c.S(z1)
                top = lambda s: c.top(s)-.004
                foot = .36+c.lift
                run = c.lattice(a, b, .07)
                outer = [(a, foot), (b, foot)]+[(s, top(s)) for s in reversed(run)]
                arm = .655+c.lift
                thick = .078
                # Upper roll, cloth panel and pocket, each on the curve of the door.
                def band(lo, hi, off, col, r=.02):
                    poly = [(s, lo) for s in run]+[(s, min(hi, top(s))) for s in reversed(run)]
                    patch(sh.cabin, surf, soften(poly, r, 3), (), .08, col, -(thick+off), .035, shade(col, .5), side, back=True, rims='')
                band(foot, 9, 0, st['card'])
                mid = lambda k: mix(a, b, k)
                insert = soften([(mid(.10), arm+.03), (mid(.94), arm+.03), (mid(.97), arm+.135), (mid(.22), arm+.150)], .04, 4)
                patch(sh.cabin, surf, insert, (), .08, st['insert'], -(thick+.006), 0, None, side, back=True)
                loop = densify(insert, .06)
                self.piping(surf, loop, side, thick+.007, st['stitch'])
                if st['wood']:
                    strip = soften([(mid(.05), arm+.158), (mid(.97), arm+.145), (mid(.97), arm+.172), (mid(.05), arm+.194)], .008, 3)
                    patch(sh.cabin, surf, strip, (), .08, st['wood'], -(thick+.009), 0, None, side, back=True)
                chrome = [(mid(k), arm+.152+.014*(1-k)) for k in steps(12, .06, .96)]
                pts = [flipped(c.skin(s, y)-c.side.normal(s, y)*(thick+.010), side) for s, y in chrome]
                tube(sh.chrome, pts, .003, st['trimline'], 5)
                # Armrest with switches, a pull and the release.
                p = flipped(c.skin(mid(.55), arm), side)
                zc = p.z
                x = abs(p.x)-thick-.040
                ln = (z1-z0)*.60
                box(sh.cabin, (side*x, arm-c.lift, zc), (.085, .052, ln), shade(st['mid'], .95), .018, .012)
                box(sh.cabin, (side*(x-.012), arm-c.lift+.029, zc-ln*.24), (.05, .012, .17), '131315', .006, .003)
                for k in range(4 if front and side < 0 else 1):
                    box(sh.cabin, (side*(x-.024+.024*(k % 2)), arm-c.lift+.037, zc-ln*.24-.03+.05*(k//2)), (.018, .008, .034), '2e2f32', .003, .002)
                box(sh.chrome, (side*(x+.014), arm-c.lift+.105, zc-ln*.40), (.012, .028, .10), st['trimline'], .006, .003)
                box(sh.cabin, (side*(x+.020), arm-c.lift+.105, zc-ln*.40), (.01, .046, .125), '101012', .012, .003)
                # Speaker with a pressed grille, and the map pocket.
                q = flipped(c.skin(mid(.16), foot+.12), side)
                n = flipped(c.side.normal(mid(.16), foot+.12), side)
                o = q-n*(thick+.004)
                cylinder(sh.cabin, o, -n, .012, .082, '1a1a1c', 28, .004)
                right, up = aligned(-n, Y)
                for i in range(-5, 6):
                    for j in range(-5, 6):
                        if i*i+j*j < 24:
                            box(sh.cabin, o-n*.0065+right*(i*.0145+(j % 2)*.007)+up*j*.0135, (.006, .006, .0012), '3d3e41', rot=axes(right, up, -n))
                box(sh.cabin, (side*(x+.004), foot-c.lift+.095, zc+.10), (.055, .13, ln*.72), shade(st['card'], .85), .02, .012)
                # Sill between card and glass.
                rows = []
                for s in run:
                    t = c.rim(s)
                    q = c.skin(s, top(s))-c.side.normal(s, top(s))*thick
                    z = c.road(t)[2]
                    g = c.glass_side(z, c.belt(z))
                    rows.append([flipped(v, side) for v in (g+Y*.004-X*.012, mix(g, q, .5)+Y*.008, q+Y*.002, q-Y*.03)])
                sh.cabin.grid(rows, lambda i, j: ['0f0f11', shade(st['top'], 1.05), st['top'], st['card']][j], Y-X*side)
                cylinder(sh.cabin, flipped(c.rim(mid(.90))-X*.06, side)+Y*.012, Y, .03, .005, '1c1c1e', 10, .002)
                if front and side > 0:
                    self.edges(surf, a, b, foot, top, thick)
            sh.door(False)
        self.apertures()

    def piping(self, surf, loop, side, depth, col):
        pts = [flipped(surf.at(*p)-surf.normal(*p)*depth, side) for p in loop]
        tube(self.sh.cabin, pts, .0016, col, 4, True)

    def edges(self, surf, a, b, foot, top, thick):
        """The painted returns of the passenger door, seen when it is open."""
        c, sh = self.c, self.sh
        lo = sh.yd
        loop = [(a, y) for y in steps(8, top(a), lo(a)+.01)]+[(s, lo(s)+.01) for s in c.lattice(a, b, .1)[1:-1]]+[(b, y) for y in steps(8, lo(b)+.01, top(b))]
        out = [c.skin(*p)-surf.normal(*p)*.004 for p in loop]
        back = [c.skin(s, max(y, foot))-surf.normal(s, y)*(thick+.002) for s, y in loop]
        mid = sum(out, Vector())/len(out)
        sh.paint.grid([out, back], lambda i, j: shade(WHITE, [.62, .5][i]), lambda i, j: out[j]-mid)
        seal = [p.lerp(q, .72)+(p-mid).normalized()*.004 for p, q in zip(out, back)]
        tube(sh.trim, seal, .007, '141416', 6)
        # Latch on the trailing edge.
        s = b
        p = c.skin(s, .60+c.lift)-surf.normal(s, .60+c.lift)*.045
        box(sh.chrome, p+Z*.004, (.028, .07, .008), STEEL, .006, .002)
        box(sh.trim, p+Z*.008, (.010, .035, .004), BLACK, .002)

    def apertures(self):
        """Pillars and sill around the hole the passenger door leaves."""
        c, sh = self.c, self.sh
        for z, d in [(c.A, 1), (c.B, -1)]:
            s = c.S(z)
            ys = steps(8, sh.yd(s), c.top(s))
            out = [c.skin(s, y)-X*.004 for y in ys]
            rows = [out, [p-X*.055+Z*.004*d for p in out], [p-X*.06+Z*.03*d for p in out], [Vector((self.wide+.01, p.y, p.z+.034*d)) for p in out]]
            sh.paint.grid(rows[:3], lambda i, j: shade(WHITE, [.66, .55, .5][i]), Z*d)
            sh.cabin.grid([rows[2], rows[3], [q+Vector((0, 0, .10*d)) for q in rows[3]]], shade(self.st['low'], .9), lambda i, j: (Z*d-X))
            tube(sh.trim, [p+Z*.006*d-X*.004 for p in rows[1]], .008, '121214', 6)
        zs = steps(8, c.A, c.B)
        rows = []
        for z in zs:
            s = c.S(z)
            p = c.skin(s, sh.yd(s))
            rows.append([p-X*.003, p-X*.05+Y*.004, p-X*.055+Y*.03, Vector((self.wide-.02, p.y+.034, p.z))])
        sh.paint.grid(rows, lambda i, j: shade(WHITE, [.7, .62, .55, .45][j]), Y)
        box(sh.chrome, (self.c.skin(c.S((c.A+c.B)/2), sh.yd(c.S((c.A+c.B)/2))).x-.10, sh.yd(c.S(0.7))-c.lift+.037, c.fa+(c.A+c.B)/2), (.05, .004, .62), 'a9abad', .01, .001)
        # Belts on the central pillars.
        for side in (-1, 1):
            z = c.B+.02
            x = c.skin(c.S(z), .8+c.lift).x-.085
            g = c.glass_side(z, c.belt(z)+.30)
            top = Vector((side*(g.x-.055), g.y, g.z))
            hb = c.belt(z)-c.lift-.02
            box(sh.cabin, (side*(x-.006), (.35+hb)/2, z+c.fa), (.03, hb-.35, .13), self.st['mid'], .012, .008)
            tube(sh.cabin, [Vector((side*(x-.022), .42, z+c.fa)), Vector((side*(x-.028), .85, z+c.fa)), top], .017, '18181a', 6, flat=.18)
            box(sh.cabin, top, (.03, .06, .045), '121214', .008)

    # --- dash ---
    def fascia(self):
        """A padded roll, a trim band and a knee panel swept across the car."""
        c, st, sh, cab = self.c, self.st, self.sh, self.sh.cabin
        w = self.wide+.045
        xs = [k*w for k in steps(36, -1, 1)]
        # Depth and height sweep back into the doors at both ends.
        def row(x):
            k = abs(x)/w
            sweep = .030*k**4
            hump = .012*math.exp(-((x+.346)/.20)**2)
            z1 = -.470+sweep
            top = .803+hump-.008*k**3
            base = c.crown(clamp(x/c.crown(c.half, .05).x, -.99, .99)*c.half, .03)
            return [Vector((x, base.y-.010, base.z+.004)), Vector((x, mix(base.y, top, .72), mix(base.z, -.66, .45))), Vector((x, top+.012, -.66)), Vector((x, top+.010, -.56)),
                    Vector((x, top, z1-.022)), Vector((x, top-.008, z1-.004)), Vector((x, top-.026, z1)),
                    Vector((x, top-.048, z1-.010)), Vector((x, .745, z1-.016)),
                    Vector((x, .742, z1-.006)), Vector((x, .716, z1-.004)), Vector((x, .712, z1-.016)),
                    Vector((x, .640, z1-.014)), Vector((x, .560, z1-.036)), Vector((x, .500, z1-.10))]
        cols = [st['top']]*8+[shade(st['top'], .6)]+[st['wood'] or st['accent']]*2+[shade(st['low'], .7)]+[st['mid'], st['mid'], st['low']]
        cab.grid([row(x) for x in xs], lambda i, j: cols[j], Y*.7+Z)
        for y, z in [(.7425, -.4735), (.7155, -.4715)]:
            tube(sh.chrome, [Vector((x, y, z+.030*(abs(x)/w)**4)) for x in xs], .0018, st['trimline'], 5)
        # Defroster slot, seams and the glove box.
        for x in (-.36, .36):
            box(cab, (x, .826, -.70), (.46, .004, .028), '0c0c0e', .003, .001)
            for i in range(-11, 12):
                box(cab, (x+i*.019, .8285, -.70), (.003, .003, .026), '3a3a3d')
        tube(cab, [Vector((x, row(x)[5].y+.001, row(x)[5].z+.0015)) for x in xs], .0011, st['stitch'], 4)
        x0, x1 = .20, w-.10
        for path in [[(x0, .700), (x1, .700)], [(x0, .572), (x1, .572)], [(x0, .572), (x0, .700)], [(x1, .572), (x1, .700)]]:
            tube(cab, [Vector((u, v, -.4835-.022*max(0, (.64-v)/.08))) for u, v in densify(path, .05, False)], .0016, '0a0a0b', 4)
        box(cab, ((x0+x1)/2, .688, -.480), (.085, .013, .008), '151517', .004, .002)
        self.vents(w)
        self.screen()

    def vents(self, w):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        style = st['vents']
        outer = w-.075
        if style == 'round':
            for x, y in [(-.055, .728), (.055, .728), (-outer, .728), (outer, .728)]:
                z = -.462+.024*(abs(x)/w)**4
                cylinder(cab, (x, y, z-.004), Z, .024, .043, '101012', 28, .003)
                ring(sh.chrome, (x, y, z+.009), Z, .041, .0032, st['trimline'], 32, 6)
                for i in range(6):
                    a = i*pi/3
                    d = Vector((cos(a), sin(a), 0))
                    tube(cab, [Vector((x, y, z+.009))+d*.010, Vector((x, y, z+.005))+d*.038], .0028, '4a4b4e', 5, flat=.5)
                cylinder(sh.chrome, (x, y, z+.012), Z, .010, .0095, st['trimline'], 18, .002)
        else:
            wide = .098 if style == 'slim' else .080
            tall = .036 if style == 'slim' else .050
            for x in (-.052, .052, -outer, outer):
                z = -.4695+.026*(abs(x)/w)**4
                box(cab, (x, .728, z), (wide+.006, tall+.008, .014), '161618', .008, .003)
                box(cab, (x, .728, z+.004), (wide, tall, .010), '070708', .006, .002)
                n = 3 if style == 'slim' else 4
                for i in range(n):
                    box(cab, (x, .728+(i-(n-1)/2)*tall/n, z+.009), (wide-.006, .0028, .010), '3a3b3e', .001, .001, ax(-.3))
                for i in range(-3, 4):
                    box(cab, (x+i*wide*.13, .728, z+.0055), (.0018, tall-.004, .005), '232326')
                box(sh.chrome, (x, .728, z+.014), (.016, .008, .006), st['trimline'], .003, .001)
        box(sh.chrome, (0, .728, -.4635), (.012, .012, .004), st['trimline'], .003, .001)

    def screen(self):
        """The big display: a dark slab with a drawn map and a clock."""
        st, sh, cab, dial = self.st, self.sh, self.sh.cabin, self.dash
        kind = st['screen']
        w, h, y, z, tilt = {'wide': (.300, .112, .858, -.480, .06), 'float': (.232, .134, .862, -.468, .10), 'dash': (.236, .090, .846, -.512, .16),
                            'haptic': (.250, .100, .846, -.486, .14), 'icockpit': (.246, .112, .852, -.476, .10),
                            'small': (.176, .108, .838, -.500, .05), 'none': (0, 0, 0, 0, 0)}[kind]
        if not w:
            return
        rot = ax(-tilt)@ay(-.05)
        o = Vector((.026 if kind != 'small' else 0, y, z))
        box(cab, o, (w, h, .016), '0a0b0d', .010, .004, rot, 4)
        tube(sh.chrome, [o+rot@Vector((u, v, .005)) for u, v in round_rect(w, h, .010, nc=4)], .0016, st['trimline'], 5, True)
        box(cab, o-rot@Vector((0, h*.45, .03)), (w*.4, .03, .05), '121214', .008)
        face = lambda u, v, d=.0086: o+rot@Vector((u*w, v*h, d))

        def quad(u0, v0, u1, v1, col, d=.0086, part=None):
            (part or dial).poly([face(u0, v0, d), face(u1, v0, d), face(u1, v1, d), face(u0, v1, d)], col, rot@Z)
        glow = st['glow']
        quad(-.47, -.45, .47, .45, '05070a', .0082)
        quad(-.46, -.43, .10, .43, '0d1c26', .0084)
        for a, b, t in [((-.44, -.30), (.09, .10), .010), ((-.30, -.42), (-.12, .42), .007), ((-.02, -.42), (.06, .42), .006), ((-.44, .24), (.09, .30), .005)]:
            d = Vector((b[0]-a[0], b[1]-a[1])).normalized()
            n = Vector((-d.y, d.x))*t
            dial.poly([face(a[0]+n.x, a[1]+n.y*2), face(a[0]-n.x, a[1]-n.y*2), face(b[0]-n.x, b[1]-n.y*2), face(b[0]+n.x, b[1]+n.y*2)], '34586a', rot@Z)
        dial.poly([face(-.17, -.10, .0089), face(-.14, .06, .0089), face(-.11, -.10, .0089), face(-.14, -.05, .0089)], glow, rot@Z)
        for i in range(4):
            quad(.15, .24-.20*i, .19, .32-.20*i, glow)
            quad(.215, .262-.20*i, .215+[.20, .16, .23, .13][i], .30-.20*i, '8b98a0')
        lettering(dial, '045', face(.36, .36, .0088), rot@X, rot@Y, .006, .010, .0013, 'c8d4da')

    def console(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        accent = st['wood'] or st['accent']
        # Centre stack: the radio and its two knobs are fixed points.
        cab.grid([[Vector((x*s, y, z)) for s in (-1, 1)][::1] for x, y, z in
                  [(.150, .640, -.476), (.146, .600, -.440), (.134, .540, -.408), (.128, .478, -.386), (.124, .420, -.366), (.120, .395, -.300)]],
                 shade(st['mid'], .9), Z+Y*.4)
        for s in (-1, 1):
            cab.grid([[Vector((s*x, y, z)), Vector((s*(x+.012), y-.01, z-.05)), Vector((s*(x+.016), y-.02, -.60))] for x, y, z in
                      [(.150, .640, -.476), (.146, .600, -.440), (.134, .540, -.408), (.128, .478, -.386), (.124, .420, -.366), (.120, .34, -.330)]],
                     st['low'], X*s)
        # Climate keys with a small display.
        box(cab, (0, .583, -.4245), (.224, .034, .012), '0c0d0f', .006, .003, ax(-.50))
        for i in range(8):
            x = (i-3.5)*.027
            box(cab, (x, .5835, -.4165), (.0235, .024, .006), '2a2b2e', .003, .0015, ax(-.50))
            box(self.dash, (x, .589, -.4100), (.010, .0018, .001), 'c5cdd2' if i not in (0, 7) else ('5aa0d8' if i == 0 else 'd8604a'), rot=ax(-.50))
        for s in (-1, 1):
            cylinder(cab, (s*.088, .537, -.394), Vector((0, .32, 1)), .030, .0165, '202124', 24, .003)
            ring(sh.chrome, (s*.088, .5405, -.3815), Vector((0, .32, 1)), .0165, .0016, st['trimline'], 24, 5)
        box(cab, (0, .536, -.400), (.112, .024, .012), '08090b', .004, .002, ax(-.32))
        lettering(self.dash, '21.5', Vector((-.026, .538, -.3925)), X, Vector((0, .95, -.31)), .008, .012, .0016, 'c9d5db')
        lettering(self.dash, '21.5', Vector((.028, .538, -.3925)), X, Vector((0, .95, -.31)), .008, .012, .0016, 'c9d5db')
        # Radio, as in the Yugo: display window, scale and presets.
        box(cab, (0, .451, -.383), (.212, .055, .026), '111214', .005)
        box(cab, (0, .462, -.369), (.100, .014, .004), '0a0c0d')
        tube(sh.chrome, [Vector((x, y, -.3695)) for x, y in [(p[0], .451+p[1]) for p in round_rect(.210, .053, .005, nc=3)]], .0013, st['trimline'], 5, True)
        for s in (-1, 1):
            ring(cab, (s*.079, .451, -.370), Z, .018, .0013, '6a6c70', 28, 5)
            k = self.knob[s]
            cylinder(k, (s*.079, .451, -.367), Z, .022, .016, '2a2b2e', 24, .002)
            ring(k, (s*.079, .451, -.3565), Z, .0152, .0011, st['trimline'], 24, 5)
            box(k, (s*.079, .461, -.355), (.002, .008, .002), 'f2ede0')
        for i, x in enumerate(steps(5, -.052, .052)):
            box(cab, (x, .438, -.366), (.018, .011, .008), '2e2f32', .002)
            lettering(cab, str(i+1), Vector((x, .438, -.3613)), X, Y, .0028, .0045, .00062, 'e3e0d6', 1)
        # Tunnel top around the lever, cup holders, armrest.
        box(cab, (0, .398, -.12), (.236, .060, .46), shade(st['mid'], .8), .022, .012)
        box(cab, (0, .4295, -.155), (.190, .004, .25), accent, .014, .0015)
        tube(sh.chrome, [Vector((x, .432, z)) for x, z in [(p[0], -.155-p[1]) for p in round_rect(.192, .252, .016, nc=4)]], .0014, st['trimline'], 5, True)
        for s in (-1, 1):
            cylinder(cab, (s*.052, .4315, -.262), Y, .004, .034, '09090a', 24, .001)
            ring(sh.chrome, (s*.052, .4335, -.262), Y, .035, .0017, st['trimline'], 28, 5)
        for i in range(5):
            r = .046-.0065*i
            box(cab, (0, .434+i*.012, -.167+.003*i), (r*1.7, .016, r*1.9), shade('1f1f22', 1-.06*i), r*.35, .005)
        tube(self.lever, [(0, .434, -.167), (0, .559, -.126)], .0075, '8e9092', 8)
        pod(self.lever, (0, .566, -.126), (.046, .054, .052), '1b1b1e', None, 18, 10, 2.5)
        ring(self.lever, (0, .545, -.130), Vector((0, .95, .31)), .0165, .0024, st['trimline'], 20, 6)
        cylinder(self.lever, (0, .5925, -.126), Y, .002, .015, st['accent'], 20)
        lettering(self.lever, '135', Vector((0, .5938, -.131)), X, -Z, .0045, .006, .0011, '17171a', 1.7)
        lettering(self.lever, '24R', Vector((0, .5938, -.121)), X, -Z, .0045, .006, .0011, '17171a', 1.7)
        box(cab, (0, .447, .33), (.170, .105, .34), st['mid'], .030, .018)
        box(cab, (0, .502, .34), (.150, .018, .31), st['cloth'], .024, .008)
        box(cab, (0, .420, .115), (.09, .045, .16), '161618', .012, .004)
        tube(self.parking, [(0, .439, .201), (0, .463, .11), (0, .489, .044)], .013, '1e1f21', 10)
        ax_ = Vector((0, .107, -.994))
        cylinder(self.parking, (0, .493, .018), ax_, .12, .0165, '232326', 16, .004)
        cylinder(self.parking, (0, .487, .078), ax_, .006, .0172, st['trimline'], 16, .001)
        cylinder(self.parking, (0, .5, -.046), ax_, .015, .007, st['trimline'], 10, .001)
        # Switches the driver's hand goes to.
        for i in range(4):
            x = -.615+.026*i
            box(cab, (x, .721, -.446), (.025, .044, .013), '0f0f11', .004, .002)
            switch = self.dipper if i == 0 else self.hazards if i == 2 else cab
            box(switch, (x, .721, -.436), (.021, .038, .013), 'a43026' if i == 2 else '2b2c2f', .004, .002, ax(-.15))
            if i == 2:
                tube(switch, [(x+a, .728+b, -.4274) for a, b in [(0, .006), (.006, -.004), (-.006, -.004)]], .00091, 'ffefce', 5, True)
            elif i == 0:
                tube(switch, [(x+a, .728+b, -.4274) for a, b in [(.001, .005), (.005, .004), (.007, 0), (.005, -.004), (.001, -.005)]], .00072, 'dedfd4', 5, True)
                for y in (.724, .728, .732):
                    tube(switch, [(x-.006, y, -.4274), (x-.001, y, -.4274)], .00076, 'dedfd4', 5)
            else:
                cylinder(self.dash, (x, .729, -.428), Z, .002, .0032, 'cac4ab', 8)
        box(cab, (-.576, .721, -.456), (.118, .056, .02), '161618', .008, .003)

    def cluster(self):
        """Two dials under a cowl. The runtime draws their faces."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        shape = st.get('cowl', 'hood')
        cx = -.3465
        w, top = .172, .853
        if shape == 'twin':
            arc = [(cx+s*.0735+.079*cos(t), .762+.092*sin(t)) for s, ts in [(-1, steps(9, pi, .42)), (1, steps(9, pi-.42, 0))] for t in ts]
        elif shape == 'wide':
            arc = [(cx-w, .700), (cx-w, .835), (cx-w+.012, .850), (cx+w-.012, .850), (cx+w, .835), (cx+w, .700)]
        else:
            arc = [(cx+w*math.copysign(abs(cos(t))**.55, cos(t)), .742+(top-.742)*abs(sin(t))**.55) for t in steps(18, pi, 0)]
        base = [(cx+w*.98, .688), (cx-w*.98, .688)]
        ring_ = arc+base
        mid = Vector((cx, .755, 0))

        def loop(k, z, dy=0.):
            return [Vector((cx+(x-cx)*k, .752+(y-.752)*k+dy, z)) for x, y in ring_]
        rows = [loop(1.05, -.60), loop(1.045, -.47), loop(1.04, -.425), loop(1.0, -.418), loop(.97, -.426), loop(.955, -.452)]
        cab.grid(rows, lambda i, j: [st['top'], st['top'], st['top'], shade(st['top'], 1.1), '141416', '0c0c0e'][i],
                 lambda i, j: (rows[0][j]-Vector((cx, .752, -.60)))*(1 if i < 3 else -1)+Z*(1 if i in (2, 3) else 0), wrap=True)
        cab.poly(loop(.956, -.451), '101114', Z)
        accent = st['trimline']
        # Smoked add-on display for speed and gear on top of the cowl.
        box(cab, (cx+.0005, .834, -.434), (.174, .045, .032), '111113', .006, .003)
        box(cab, (cx+.0005, .834, -.418), (.169, .041, .005), '0b0c0d', .004, .001)
        box(cab, (cx+.0005, .834, -.416), (.161, .037, .002), '120c08', .003, .0007)
        for s in (-1, 1):
            c = Vector((cx+s*.011, .781, -.419))
            box(cab, c, (.022, .014, .006), '101112', .003, .001)
            a = self.warning[s]
            box(a, c+Z*.004, (.014, .0038, .002), '14422c')
            a.poly([c+Vector((u*s, v, .0055)) for u, v in [(.001, .0057), (.010, 0), (.001, -.0057)]], '14422c', Z)
        for rpm in (False, True):
            c = Vector((-.273 if rpm else -.420, .754, -.442))
            cylinder(cab, c+Z*.008, Z, .011, .066, '2f3033', 40, .002)
            cylinder(cab, c+Z*.012, Z, .009, .062, '0c0c0e', 40)
            ring(sh.chrome, c+Z*.018, Z, .0612, .0024, accent, 40, 6)
            pivot = c+Z*.021
            p = Part('Tach' if rpm else 'Speed', .01, .42, pivot=pivot)
            p.poly([pivot+Vector((x, y, 0)) for x, y in [(-.0022, -.009), (.0022, -.009), (.0009, .052), (-.0009, .052)]], 'ff561d', Z)
            cylinder(cab, pivot+Z*.0003, Z, .003, .008, '1a1a1c', 18, .001)
            cylinder(sh.chrome, pivot+Z*.0021, Z, .001, .0046, accent, 16)

    def column(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        at = lambda x, y, d=0.: HUB+RAKE@Vector((x, y, d))
        steering = Part('Steering', .04, .64, pivot=HUB)
        horn = Part('HornPad', .048, .584, pivot=HUB)
        box(cab, HUB-AXIS*.125, (.105, .092, .19), '19191b', .032, .015, RAKE, 4)
        p = HUB-AXIS*.088
        stalk = Part('Stalk', .04, .67, pivot=p)
        for s in (-1, 1):
            arm = stalk if s < 0 else cab
            tube(arm, [p, p+X*s*.074, p+X*s*.154+Y*.013], .0065, '1a1a1c', 8)
            cylinder(arm, p+X*s*.163+Y*.013, X, .060, .0115, '202123', 14, .004)
            cylinder(arm, p+X*s*.192+Y*.013, X, .004, .0095, st['trimline'], 14, .001)
            ring(arm, p+X*s*.170+Y*.013, X, .0117, .0011, st['trimline'], 14, 4)
        ign = HUB+X*.073-AXIS*.061
        cylinder(cab, ign-X*.016, X, .064, .022, '17171a', 18, .003)
        cylinder(sh.chrome, ign+X*.014, X, .006, .016, '989291', 20, .002)
        key = Part('Key', .255, .45, pivot=ign+X*.017)
        box(key, ign+X*.028, (.023, .005, .007), 'babbbd', .001)
        box(key, ign+X*.053, (.045, .027, .011), '19191b', .009, .003)
        box(key, ign+X*.053+Z*.006, (.030, .016, .002), '3f3f44', .003, .001)
        ring(key, ign+X*.079, Z, .008, .0012, 'b6b7bb', 16, 5)
        # The rim keeps the radius the hands hold.
        flat_ = st.get('flat', True)

        def rim_r(t):
            low = clamp((-sin(t)-.86)/.14)
            return .172-(.009*smooth(0, 1, low) if flat_ else 0)
        rows, cols = [], []
        for i in range(96):
            t = i*2*pi/96
            r = rim_r(t)
            grip = .0148+.0022*math.exp(-((abs(((t-pi/2+pi) % (2*pi))-pi)-1.02)/.26)**2)
            c, out = at(r*cos(t), r*sin(t)), RAKE@Vector((cos(t), sin(t), 0))
            rows.append([c+out*grip*cos(u)+AXIS*grip*sin(u) for u in steps(14, 0, 2*pi)[:-1]])
        steering.grid(rows, lambda i, j: shade(st['rim'], .9 if 0 < i % 24 < 3 else 1.), lambda i, j: rows[i][j]-at(rim_r(i*2*pi/96)*cos(i*2*pi/96), rim_r(i*2*pi/96)*sin(i*2*pi/96)),
                      wrap=True, loop=True)
        tube(steering, [at(rim_r(t)*cos(t)-.0142*cos(t), rim_r(t)*sin(t)-.0142*sin(t), .004) for t in steps(80, 0, 2*pi)[:-1]], .0008, st['stitch'], 4, True)
        light = st['trimline']

        def spoke(points, w0, w1, col, d=.006, thick=.018):
            rows = []
            n = len(points)
            for i, (x, y) in enumerate(points):
                a, b = points[max(0, i-1)], points[min(n-1, i+1)]
                t = Vector((b[0]-a[0], b[1]-a[1])).normalized()
                q = Vector((-t.y, t.x))
                w = mix(w0, w1, i/(n-1))
                rows.append([at(x+q.x*w*u, y+q.y*w*u, d-.010*i/(n-1)+v*thick) for u, v in
                             [(-1, -.5), (-1, .2), (-.8, .5), (.8, .5), (1, .2), (1, -.5)]])
            steering.grid(rows, lambda i, j: shade(col, [.4, .7, 1, 1, .7, .4][j]), lambda i, j: AXIS*[0, .4, 1, 1, .4, 0][j]+
                          RAKE@Vector((0, 0, .1))+(rows[i][j]-at(*points[i], d))*.6)
        for s in (-1, 1):
            spoke([(s*.045, -.002), (s*.10, -.008), (s*.163, -.010)], .024, .020, st['spokes'])
            spoke([(s*.055, .008), (s*.10, .004), (s*.160, .003)], .0035, .0025, light, .012, .010)
            for i, x in enumerate((.078, .100, .122)):
                box(steering, at(s*x, -.010, .0165), (.016, .022, .003), '0f0f11', .004, .001, RAKE)
                box(steering, at(s*x, -.010+(.004 if i % 2 else -.003), .0184), (.007, .0016, .0008), 'bfc6ca', rot=RAKE)
        if st['wheel'] == 'three':
            spoke([(0, -.035), (0, -.09), (0, -.160)], .026, .020, st['spokes'])
            spoke([(0, -.060), (0, -.10), (0, -.158)], .013, .010, light, .012, .009)
        else:
            for s in (-1, 1):
                spoke([(s*.024, -.040), (s*.042, -.09), (s*.066, -.146)], .011, .010, st['spokes'])
                spoke([(s*.024, -.045), (s*.042, -.09), (s*.066, -.144)], .0045, .004, light, .012, .009)
        # Airbag boss: the pad moves with the horn.
        shape = {'round': [(cos(t)*.050, sin(t)*.050) for t in steps(28, 0, 2*pi)[:-1]]}.get(st.get('boss'))
        if not shape:
            shape = soften([(-.058, .030), (-.030, .044), (.030, .044), (.058, .030), (.060, -.018), (.032, -.046), (-.032, -.046), (-.060, -.018)], .022, 4)

        def dome(part, levels, col):
            rows = [[at(x*k, y*k, d) for x, y in shape] for k, d, _ in levels]
            part.grid(rows, lambda i, j: shade(col, levels[i][2]), lambda i, j: rows[i][j]-at(0, 0, -.02), wrap=True)
            part.poly(rows[-1], shade(col, levels[-1][2]), AXIS)
        dome(steering, [(1.0, -.03, .5), (1.12, -.006, .7), (1.10, .016, .95), (1.03, .021, .8), (1.0, .018, .4)], st['spokes'])
        dome(horn, [(.985, .012, .5), (.985, .024, .85), (.95, .030, 1.), (.80, .034, 1.05), (.45, .0365, 1.08)], shade(st['spokes'], 1.25))
        badge = st['badge']
        if badge:
            import details
            sh2 = _BadgeShell(horn)
            e = details.Ends.__new__(details.Ends)
            e.shell, e.car = sh2, self.c
            flat = Surface(lambda a, b: at(a, b, .037), AXIS)
            kind, size = badge
            {'star': lambda: e.star(flat, 0, 0, size, .001, False), 'rings': lambda: e.rings(flat, 0, 0, size, .001),
             'toyota': lambda: e.ellipses(flat, 0, 0, size, .001), 'alfa': lambda: e.biscione(flat, 0, 0, size, .002),
             'peugeot': lambda: e.shield(flat, 0, 0, size, .001), 'citroen': lambda: e.chevrons(flat, 0, 0, size, -.001),
             'skoda': lambda: e.arrow(flat, 0, 0, size, .002)}[kind]()
        # Bridge between the column and the dash.
        box(cab, HUB-AXIS*.20-Y*.01, (.15, .10, .10), shade(st['mid'], .7), .03, .012, RAKE, 3)

    # --- seats ---
    def cushion(self, o, rot, w, h, d, col, wings=.20, pleats=5, accent=None):
        """A pressed seat pad: a sculpted sheet with raised bolsters all round."""
        cl = self.cloth
        nx, ny = 22, 16

        def depth(u, v):
            a = abs(u)
            wing = smooth(1-2.1*wings, 1-1.0*wings, a)
            edge = (1-abs(u)**10)*(1-abs(v)**12)
            rib = 0.
            if a < 1-2.1*wings:
                rib = .0035*abs(cos((v+1)*pi*pleats/2))**.6
            return edge*(d*.42+d*.42*wing)+rib-.004*(1 if abs(a-(1-2.0*wings)) < .035 else 0)

        def pt(u, v, z):
            q = 1-.10*max(0, abs(v))**4
            return o+rot@Vector((u*w*.5*q, v*h*.5*(1-.05*abs(u)**4), z))
        us, vs = steps(nx, -1, 1), steps(ny, -1, 1)
        rows = [[pt(u, v, depth(u, v)) for u in us] for v in vs]
        mid = shade(accent or col, 1.10)

        def tone(i, j):
            a = abs(us[j])
            c = mid if a < 1-2.1*wings else rgb(col)
            if abs(a-(1-2.0*wings)) < .05:
                c = shade(c, .72)
            return c
        cl.grid(rows, tone, lambda i, j: rot@Z)
        # Sides and back.
        rim = [(u, -1) for u in us]+[(1, v) for v in vs[1:]]+[(u, 1) for u in reversed(us[:-1])]+[(-1, v) for v in reversed(vs[1:-1])]
        ring_ = [pt(u, v, depth(u, v)) for u, v in rim]
        low = [pt(u*.99, v*.99, -d*.40) for u, v in rim]
        base = [pt(u*.86, v*.88, -d*.56) for u, v in rim]
        cl.grid([ring_, low, base], lambda i, j: shade(col, [.92, .62, .45][i]), lambda i, j: (low[j]-o)-rot@Z*(rot@Z).dot(low[j]-o), wrap=True)
        cl.poly(base, shade(col, .4), rot@-Z)
        for s in (-1, 1):
            u = s*(1-2.0*wings)
            tube(cl, [pt(u, v, depth(u, v)+.0045) for v in steps(14, -.90, .90)], .0016, self.st['stitch'], 4)

    def seats(self):
        st, c = self.st, self.c
        col, acc = st['cloth'], st.get('cloth2')
        w = st['seat_w']
        for s in (-1, 1):
            x = s*.352
            self.cushion(Vector((x, .438, .045)), ax(-pi/2+.10), w, .50, .115, col, .19, 4, acc)
            self.cushion(Vector((x, .725, .325)), ax(pi-.19)@az(pi), w*.98, .60, .120, col, .20, 6, acc)
            self.cushion(Vector((x, 1.092, .398)), ax(pi-.10)@az(pi), .262, .165, .085, col, .16, 1, None)
            for dx in (-.055, .055):
                cylinder(self.sh.chrome, (x+dx, 1.000, .388), Y, .09, .0055, 'aeb0b2', 8)
            box(self.sh.cabin, (x, .345, .06), (w*.86, .09, .44), '17171a', .02, .01)
            box(self.sh.cabin, (x, .735, .405), (w*.84, .54, .035), shade(st['card'], .9), .04, .015, ax(.19))
            box(self.sh.cabin, (x, .62, .432), (w*.62, .20, .012), shade(st['card'], .7), .03, .004, ax(.19))
            box(self.sh.cabin, (s*.098, .470, .150), (.024, .075, .036), '131315', .006)
            box(self.sh.cabin, (s*.098, .512, .150), (.020, .010, .028), 'a72214', .003)
        # Rear bench: two shaped places with a narrower middle one.
        zr = min(1.05, c.fa+c.wb-.46)
        bw = min(1.30, 2*self.wide-.14)
        for x, k in [(-bw*.31, .40), (bw*.31, .40), (0, .22)]:
            self.cushion(Vector((x, .436, zr-.235)), ax(-pi/2+.12), bw*k, .49, .11, col, .16, 4, acc)
            self.cushion(Vector((x, .715, zr+.045)), ax(pi-.24)@az(pi), bw*k*.99, .58, .11, col, .17, 6, acc)
            self.cushion(Vector((x, 1.035, zr+.135)), ax(pi-.10)@az(pi), .235, .115, .075, col, .16, 1, None)
        box(self.sh.cabin, (0, .345, zr-.20), (bw, .09, .44), '141416', .02, .01)

    def mirror(self):
        sh, c, st = self.sh, self.c, self.st
        cab = sh.cabin
        p = Vector((0, 1.205, -.308))
        # Hang the stem from the glass above it.
        lo, hi = 0., c.arc[-1]*.5
        for _ in range(30):
            m = (lo+hi)/2
            if c.crown(0, m).z < p.z-.055:
                lo = m
            else:
                hi = m
        foot = c.crown(0, lo)-c.upper.normal(0, lo)*.014
        box(cab, foot, (.07, .05, .02), '121214', .012, .004, ax(-1.0))
        tube(cab, [foot, mix(foot, p, .6)+Z*.004, p], .009, '121214', 8)
        rot = ay(-.214)@ax(.105)
        box(cab, p, (.212, .072, .026), '121214', .020, .008, rot, 5)
        box(sh.mirror, p+rot@Z*.013, (.196, .058, .005), 'a0adb2', .014, .002, rot, 5)
        # Visors against the roof and the light by the mirror.
        for s in (-1, 1):
            b = c.knot[c.spec['screen'][1]]+.085
            a = s*.29
            q, n = c.crown(a, b), c.upper.normal(a, b)
            rot = axes(X, -n.cross(X).normalized(), n)
            box(cab, q-n*.050, (.40, .145, .016), shade(c.spec.get('lining', 'a9a59c'), .82), .018, .006, rot, 4)
        b = c.knot[c.spec['screen'][1]]+.06
        q, n = c.crown(0, b), c.upper.normal(0, b)
        box(cab, q-n*.046, (.16, .10, .022), shade(c.spec.get('lining', 'a9a59c'), .7), .02, .008, axes(X, -n.cross(X).normalized(), n), 4)


class _BadgeShell:
    def __init__(self, part):
        self.chrome = self.trim = part
