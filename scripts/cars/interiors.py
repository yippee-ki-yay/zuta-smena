"""Seven cabins. Each class is one car's dash, instruments and steering wheel;
the colours and materials are in the car's own spec.
"""
from cabin import *


def furnish(sh, spec):
    CABINS[sh.car.spec['id']](sh, spec).build()


def rounded(w, top, foot, r=.03, n=5):
    """Outline of a hood over the instruments, left foot to right foot."""
    pts = [(CX-w, foot)]
    pts += [(CX-w+r-r*cos(t), top-r+r*sin(t)) for t in steps(n, 0, pi/2)]
    pts += [(CX+w-r+r*sin(t), top-r+r*cos(t)) for t in steps(n, 0, pi/2)]
    return pts+[(CX+w, foot)]


class Octavia(Cabin):
    """Honest and upright: two round clocks, a light lower half and big keys."""
    def fascia(self):
        st, cab = self.st, self.sh.cabin
        self.pad([(.808, -.512), (.796, -.488), (.778, -.477), (.752, -.475), (.732, -.480)], made=PLAIN)
        self.sweep([(shade(st['top'], .5), PLAIN, [(.732, -.480), (.728, -.488), (.724, -.482)]),
                    (st['mid'], PLAIN, [(.724, -.482), (.712, -.474), (.660, -.472), (.600, -.482), (.545, -.505), (.500, -.565)])])
        w = self.w
        z = lambda y: mix(-.474, -.484, clamp((.70-y)/.12))
        self.glovebox(.205, w-.09, .580, .700, z)
        # A shelf over the glovebox, with a rubber mat.
        box(cab, ((.205+w-.09)/2, .7605, -.480+self.bend(.45)), (w-.30, .024, .020), '101012', .008, .004)
        for x0, x1 in ((-.118, -.012), (.012, .118)):
            self.slot(x0, x1, .700, -.462, .048, 5)
        self.slot(-w+.030, -w+.115, .748, -.470, .046, 5)
        self.slot(w-.115, w-.030, .748, -.470, .046, 5)
        # Centre panel with a trip computer above the radio.
        with cab.made_of(PLAIN):
            box(cab, (0, .765, -.480), (.262, .070, .030), shade(st['top'], .9), .012, .006, nc=4)
        self.slab(0, .768, -.4635, .150, .046, 0, 0, .006, .006, face=(0, 0, .142, .038), kind='lcd')
        for s in (-1, 1):
            for i in range(2):
                box(cab, (s*(.094+.022*i), .768, -.4645), (.018, .034, .008), '333437', .004, .002)
        self.cowl(rounded(.166, .862, .712, .075, 8), made=PLAIN)
        self.gauges('classic', apart=.090, r=.0525, w=.312, h=.138, middle=(.062, .090), bezel=st['trimline'])

    def spokes(self):
        st, at = self.st, self.at
        for s in (-1, 1):
            self.spoke([(s*.05, .006), (s*.10, .012), (s*.163, .022)], .030, .021, st['spokes'])
            self.spoke([(s*.040, -.040), (s*.072, -.085), (s*.098, -.128)], .023, .018, st['spokes'])
        pad = soften([(-.078, .036), (-.046, .052), (.046, .052), (.078, .036), (.074, -.030), (.040, -.056), (-.040, -.056), (-.074, -.030)], .024, 5)
        self.boss(pad, made=PLAIN, height=1.12)


class Cactus(Cabin):
    """A travel trunk: a flat dash, leather straps, and two tablets instead of clocks."""
    def fascia(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        w = self.w
        self.pad([(.812, -.505), (.806, -.488), (.792, -.480)], made=PLAIN)
        self.sweep([(st['mid'], st['soft'], [(.792, -.480), (.775, -.470), (.735, -.468), (.716, -.474)]),
                    (shade(st['top'], .5), PLAIN, [(.716, -.474), (.712, -.484), (.708, -.478)]),
                    (st['top'], PLAIN, [(.708, -.478), (.640, -.476), (.580, -.492), (.520, -.530), (.500, -.570)])])
        self.stitches(.786, -.4745)
        # The trunk lid, held down by two straps.
        x0, x1 = .185, w-.055
        m = (x0+x1)/2
        with cab.made_of(LEATHER):
            box(cab, (m, .761, -.468+self.bend(m)), (x1-x0, .094, .034), st['cloth2'], .020, .012, ay(-.028), 5)
        tube(cab, [Vector((m, .761, -.4505+self.bend(m)))+ay(-.028)@Vector((u, v, 0)) for u, v in round_rect(x1-x0-.020, .076, .014, nc=4)], .0013, st['stitch'], 4, True)
        for x in (x0+.085, x1-.085):
            z = -.4495+self.bend(x)*.9
            with cab.made_of(LEATHER):
                box(cab, (x, .761, z), (.030, .104, .006), st['strap'], .004, .0025, nc=3)
                box(cab, (x, .812, z-.018), (.030, .006, .040), st['strap'], .002, .0025)
            for d in (-.0115, .0115):
                for k in range(8):
                    tube(cab, [Vector((x+d, .716+.012*k, z+.0034)), Vector((x+d, .723+.012*k, z+.0034))], .0009, st['stitch'], 4)
            with sh.chrome.made_of(METAL):
                tube(sh.chrome, [Vector((x+u, .742+v, z+.0055)) for u, v in round_rect(.040, .026, .004, nc=3)], .0026, 'c9c6c0', 6, True)
                cylinder(sh.chrome, (x, .742, z+.007), Y, .024, .0018, 'c9c6c0', 6)
                cylinder(sh.chrome, (x, .775, z+.004), Z, .003, .0045, 'c9c6c0', 14, .001)
        for a, b in ((-.122, -.012), (.012, .122)):
            self.slot(a, b, .684, -.468, .040, 2, frame=st['trimline'])
        self.slot(-w+.030, -w+.115, .756, -.462, .050, 2, frame=st['trimline'])
        self.slab(.026, .846, -.482, .222, .132, .10, -.05, .014, .014, st['trimline'], (0, 0, .206, .116))
        box(cab, (.026, .800, -.505), (.10, .06, .02), '141414', .01)
        # The instruments are a tablet on a foot.
        self.slab(CX, .770, -.4215, .300, .128, 0, 0, .016, .020, st['trimline'])
        with cab.made_of(st['soft']):
            box(cab, (CX, .748, -.468), (.330, .110, .070), st['top'], .030, .016, nc=5)
        self.gauges('tablet', y=.770, w=.284, h=.112, apart=.098, r=.040, middle=(.104, .092), needle=(.70, 1.0))

    def pull(self, side, x, y, zc, ln):
        """A leather loop, as on a suitcase."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        z = zc-ln*.10
        pts = [Vector((side*(x+.030), y+.078, z-.115)), Vector((side*(x+.004), y+.084, z-.07)), Vector((side*(x-.004), y+.086, z)), Vector((side*(x+.004), y+.084, z+.07)), Vector((side*(x+.030), y+.078, z+.115))]
        rows = [[p+Y*d+Vector((-side*o, 0, 0)) for d, o in ((-.017, 0), (-.015, .003), (.015, .003), (.017, 0), (.015, -.003), (-.015, -.003))] for p in map(Vector, spline(pts, 4))]
        with cab.made_of(LEATHER):
            cab.grid(rows, st['strap'], lambda i, j: Vector((-side*(1 if j in (1, 2) else -1 if j in (4, 5) else 0), (-1 if j in (0, 5) else .3), 0)), wrap=True)
        with sh.chrome.made_of(METAL):
            for q in (pts[0], pts[-1]):
                box(sh.chrome, q+Vector((-side*.006, 0, 0)), (.010, .044, .022), 'c9c6c0', .006, .003)
        with cab.made_of(PIANO):
            box(cab, (side*(x+.026), y+.098, zc-ln*.44), (.010, .034, .080), '0e0e10', .012, .003, nc=4)
        box(sh.chrome, (side*(x+.018), y+.098, zc-ln*.44), (.006, .012, .060), st['trimline'], .005, .002)

    def spokes(self):
        st = self.st
        for s in (-1, 1):
            self.spoke([(s*.045, -.004), (s*.10, -.008), (s*.163, -.010)], .027, .022, st['spokes'])
            self.spoke([(s*.060, .020), (s*.10, .012), (s*.158, .008)], .004, .003, st['trimline'], .013, .008, METAL)
        self.spoke([(0, -.035), (0, -.09), (0, -.160)], .034, .030, st['spokes'])
        with self.wheel.made_of(METAL):
            tube(self.wheel, [self.at(x, y, .012) for x, y in [(-.026, -.068), (-.022, -.148), (.022, -.148), (.026, -.068)]], .0032, st['trimline'], 6, True)
        self.buttons(plate='101012')
        self.boss(soften([(-.062, .036), (.062, .036), (.062, -.036), (-.062, -.036)], .024, 5))


class P408(Cabin):
    """The i-Cockpit: instruments up over a small wheel, a shelf of suede and a row of keys."""
    def fascia(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        w = self.w
        self.pad([(.810, -.520), (.800, -.496), (.786, -.484)], made=PLAIN)
        self.sweep([(shade(st['top'], .5), PLAIN, [(.786, -.484), (.780, -.494), (.776, -.497)]),
                    (st['cloth2'], SUEDE, [(.776, -.497), (.752, -.496), (.732, -.478), (.720, -.462)]),
                    (st['top'], PLAIN, [(.720, -.462), (.712, -.459), (.704, -.466)]),
                    (st['mid'], PLAIN, [(.704, -.466), (.640, -.474), (.580, -.494), (.530, -.526), (.500, -.575)])])
        self.stitches(.7265, -.4665, gap=.006)
        self.light(.7795, -.4925)
        self.inlay(-w+.02, CX-.17, (.704, -.465), (.688, -.467), st['inlay'], METAL, .004)
        self.inlay(.17, w-.02, (.704, -.465), (.688, -.467), st['inlay'], METAL, .004)
        self.slot(-w+.030, -w+.125, .752, -.470, .030, 2)
        self.slot(w-.125, w-.030, .752, -.470, .030, 2)
        self.slot(-.125, .125, .756, -.474, .022, 2)
        self.glovebox(.22, w-.08, .575, .672, lambda y: mix(-.470, -.494, clamp((.672-y)/.10)), 'metal')
        # Tablet, angled to the driver, over a second strip of touch keys.
        self.slab(.028, .846, -.474, .258, .122, .10, -.10, .014, .007, None, (0, 0, .246, .110))
        self.slab(0, .676, -.450, .238, .040, .42, 0, .010, .005, None, (0, 0, .230, .034), kind='keys')
        self.slab(CX, .790, -.4215, .312, .118, 0, 0, .016, .010, None)
        self.cowl([(CX-.186, .742), (CX-.180, .838), (CX-.150, .864), (CX+.150, .864), (CX+.180, .838), (CX+.186, .742)], (-.60, -.424), made=PLAIN, y0=.775)
        self.gauges('holo', y=.790, w=.304, h=.108, apart=.099, r=.044, middle=(.092, .086), needle=(.66, .99))

    def climate(self):
        """Seven metal toggles, like a piano."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        rot = ax(-.62)
        with cab.made_of(PIANO):
            box(cab, (0, .598, -.4400), (.236, .036, .016), '0b0c0e', .005, .003, rot)
        for i in range(7):
            x = (i-3)*.0325
            o = Vector((x, .600, -.4270))
            with sh.chrome.made_of(METAL):
                box(sh.chrome, o, (.0285, .013, .026), '8f3428' if i == 3 else st['trimline'], .003, .002, rot)
                box(sh.chrome, o+rot@Vector((0, -.003, .013)), (.0285, .006, .008), '8f3428' if i == 3 else shade(st['trimline'], .8), .002, .002, rot)
            box(self.dash, o+rot@Vector((0, .012, -.004)), (.009, .0020, .001), 'd9e2e4', rot=rot)
        self.rotaries(.0150, 0, '1c1d20')

    def tunnel(self):
        super().tunnel()
        # The rail between driver and passenger.
        st, cab = self.st, self.sh.cabin
        with cab.made_of(SUEDE):
            tube(cab, [(.128, .395, -.375), (.146, .476, -.31), (.150, .508, -.20), (.148, .506, -.02), (.138, .455, .11), (.130, .40, .16)], .0135, st['cloth2'], 8)
        with self.sh.chrome.made_of(METAL):
            tube(self.sh.chrome, [(.156, .500, -.26), (.163, .511, -.18), (.161, .509, -.02), (.151, .470, .08)], .0026, st['trimline'], 5)

    def spokes(self):
        st = self.st
        for s in (-1, 1):
            self.spoke([(s*.040, -.006), (s*.10, -.010), (s*.163, -.006)], .034, .026, st['spokes'])
            self.spoke([(s*.060, -.040), (s*.10, -.036), (s*.156, -.030)], .0030, .0030, st['trimline'], .010, .008, METAL)
        self.buttons((.076, .100, .124), -.008, (.018, .026), plate='0c0d0f')
        with self.wheel.made_of(METAL):
            box(self.wheel, self.at(0, -.160, .010), (.050, .012, .010), st['trimline'], .004, .002, RAKE)
        self.boss(soften([(-.064, .012), (-.044, .040), (.044, .040), (.064, .012), (.052, -.040), (-.052, -.040)], .010, 4))


class Rav4(Cabin):
    """Square and tough: a padded beam, open trays, rubber grips and orange thread."""
    def fascia(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        w = self.w
        self.pad([(.810, -.515), (.800, -.492), (.788, -.482)], made=PLAIN)
        self.sweep([(st['mid'], LEATHER, [(.788, -.482), (.778, -.462), (.760, -.453), (.742, -.455), (.730, -.466)]),
                    ('0f0f11', PLAIN, [(.730, -.470), (.722, -.500), (.704, -.502), (.700, -.470)]),
                    (st['inlay'], METAL, [(.700, -.466), (.694, -.460), (.684, -.460), (.678, -.466)]),
                    (st['top'], PLAIN, [(.678, -.468), (.620, -.474), (.570, -.496), (.520, -.530), (.500, -.570)])])
        self.stitches(.7695, -.4555, gap=.007)
        self.light(.7275, -.4840, x0=.16)
        # Ribbed rubber along the tray.
        for i in range(40):
            x = mix(.17, w-.05, i/39)
            box(cab, (x, .7055, -.486+self.bend(x)), (.0045, .0035, .026), '2b2c2f')
        # Grab handle at the passenger's end of the beam.
        with cab.made_of(LEATHER):
            tube(cab, [Vector((x, y, z+self.bend(x))) for x, y, z in [(w-.30, .752, -.460), (w-.285, .752, -.432), (w-.24, .752, -.424), (w-.14, .752, -.424), (w-.095, .752, -.432), (w-.08, .752, -.460)]], .0125, st['low'], 8)
        with sh.chrome.made_of(METAL):
            for x in (w-.292, w-.088):
                ring(sh.chrome, (x, .752, -.446+self.bend(x)), Z, .0135, .0030, st['trimline'], 18, 6)
        for a, b in ((-.128, -.012), (.012, .128)):
            self.slot(a, b, .664, -.466, .040, 3, frame=st['inlay'])
        self.slot(-w+.030, -w+.120, .752, -.452, .058, 4, frame=st['inlay'])
        self.slot(w-.075, w-.030, .752, -.452, .058, 4, tab=False)
        self.glovebox(.20, w-.08, .560, .662, lambda y: mix(-.470, -.498, clamp((.662-y)/.10)))
        # An upright tablet with real keys down both sides.
        self.slab(.026, .846, -.470, .262, .134, .08, -.05, .020, .012, None, (0, 0, .200, .118))
        for s in (-1, 1):
            for i in range(4):
                p = Vector((.026, .846, -.470))+ax(-.08)@ay(-.05)@Vector((s*.1150, .042-.028*i, .001))
                box(cab, p, (.020, .022, .006), '2c2e31', .004, .002, ax(-.08)@ay(-.05))
                box(self.dash, p+Z*.0042, (.008, .0016, .0008), 'd8dee0')
        self.cowl(rounded(.176, .862, .710, .030, 4), made=PLAIN)
        self.gauges('trail', apart=.096, r=.050, w=.326, h=.136, middle=(.078, .104), bezel='7d8185')

    def climate(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        with cab.made_of(PIANO):
            box(cab, (0, .586, -.4270), (.236, .030, .012), '0c0d0f', .005, .003, ax(-.50))
        for i in range(7):
            x = (i-3)*.032
            box(cab, (x, .5865, -.4190), (.028, .020, .008), '303235', .004, .002, ax(-.50))
            box(self.dash, (x, .591, -.4115), (.010, .0018, .001), 'd8dee0' if i != 3 else 'e2632d', rot=ax(-.50))
        self.rotaries(.0245, 22, '1a1b1d', st['inlay'])

    def spokes(self):
        st = self.st
        for s in (-1, 1):
            self.spoke([(s*.045, 0), (s*.10, -.006), (s*.163, -.010)], .030, .024, st['spokes'])
            with self.wheel.made_of(METAL):
                tube(self.wheel, [self.at(s*x, y, .0145) for x, y in [(.066, .022), (.134, .012), (.146, -.010), (.134, -.030), (.066, -.032)]], .0030, st['trimline'], 6)
        for s in (-1, 1):
            self.spoke([(s*.020, -.040), (s*.026, -.09), (s*.034, -.158)], .010, .009, st['trimline'], .008, .012, METAL)
        self.buttons((.078, .102, .126), -.004, (.018, .026))
        self.boss(soften([(-.062, .030), (-.034, .048), (.034, .048), (.062, .030), (.056, -.034), (.026, -.052), (-.026, -.052), (-.056, -.034)], .014, 4))


class Giulia(Cabin):
    """Two deep tubes for the driver, red hide and brushed metal."""
    def fascia(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        w = self.w
        self.pad([(.808, -.515), (.798, -.494), (.782, -.483), (.768, -.481)])
        self.sweep([(st['mid'], LEATHER, [(.740, -.478), (.722, -.466), (.690, -.460), (.655, -.466), (.600, -.488), (.545, -.518), (.500, -.575)]),
                    (st['top'], PLAIN, [(.768, -.481), (.764, -.486), (.744, -.484), (.740, -.478)])])
        self.stitches(.7785, -.4805, col=st['thread'])
        self.stitches(.7265, -.4660, gap=.007)
        self.inlay(-w+.015, CX-.165, (.766, -.483), (.742, -.480), st['inlay'], METAL, .005)
        self.inlay(CX+.165, w-.015, (.766, -.483), (.742, -.480), st['inlay'], METAL, .005)
        self.light(.7385, -.4730)
        for x in (-.058, .058):
            self.turbine(x, .700, -.448, .037, 7, 'a9adb0')
        for s in (-1, 1):
            self.turbine(s*(w-.078), .754, -.462, .036, 7, 'a9adb0')
        self.glovebox(.20, w-.08, .570, .668, lambda y: mix(-.463, -.506, clamp((.668-y)/.10)), 'metal')
        # The screen grows out of the hood.
        self.slab(.030, .842, -.500, .262, .098, .06, -.08, .012, .030, None, (.004, 0, .226, .084))
        brow = [Vector((x, y, z)) for x, y, z in [(-.125, .846, -.505), (-.11, .886, -.512), (-.04, .901, -.515), (.08, .900, -.512), (.150, .888, -.506), (.172, .850, -.498), (.180, .812, -.495)]]
        with cab.made_of(LEATHER):
            tube(cab, spline(brow, 5), .0120, st['top'], 8, flat=1.8)
        arc = [(CX+s*.0885+.081*cos(t), .768+.093*sin(t)) for s, ts in [(-1, steps(12, pi+.1, .50)), (1, steps(12, pi-.50, -.1))] for t in ts]
        self.cowl(arc, (-.60, -.402), lip=None)
        self.gauges('tubes', y=.766, z=-.432, apart=.0885, r=.0575, w=.330, h=.146, middle=(.052, .086, -.006), bezel='b9bcbf')
        for s in (-1, 1):
            # Depth inside each tube.
            o = Vector((CX+s*.0885, .766, -.432))
            revolve(cab, o, Z, [(.001, .0635), (.026, .072)], ['0a0a0b', '1d1d1f'], 40)

    def tunnel(self):
        super().tunnel()
        cab, sh = self.sh.cabin, self.sh
        # Drive selector: a knurled ring.
        o = Vector((.066, .434, -.045))
        cylinder(cab, o+Y*.006, Y, .018, .0230, '18181a', 32, .003)
        with sh.chrome.made_of(METAL):
            for i in range(24):
                a = i*2*pi/24
                d = Vector((cos(a), 0, sin(a)))
                tube(sh.chrome, [o+d*.0235+Y*h for h in (.001, .013)], .0011, 'c4c7c9', 4)
            ring(sh.chrome, o+Y*.0152, Y, .0195, .0018, 'd0d3d5', 28, 5)
        cylinder(self.dash, o+Y*.0156, Y, .001, .0035, 'd8402e', 12)

    def spokes(self):
        st, at = self.st, self.at
        for s in (-1, 1):
            self.spoke([(s*.040, .002), (s*.10, -.002), (s*.163, -.004)], .019, .015, st['spokes'])
            self.spoke([(s*.058, -.010), (s*.10, -.014), (s*.160, -.014)], .0055, .0045, st['trimline'], .012, .010, METAL)
        self.spoke([(0, -.040), (0, -.09), (0, -.160)], .017, .012, st['spokes'])
        self.spoke([(0, -.060), (0, -.10), (0, -.158)], .0095, .007, st['trimline'], .012, .009, METAL)
        self.buttons((.074, .096), .004, (.017, .020), plate='0d0d0f')
        # The start button is on the wheel.
        with self.wheel.made_of(METAL):
            revolve(self.wheel, at(-.105, -.030, .010), AXIS, [(-.012, .0150), (.004, .0150), (.006, .0135), (.003, .0120)], ['6d6f72', 'c9ccce', 'c9ccce', '8c8f92'], 24)
        cylinder(self.wheel, at(-.105, -.030, .012), AXIS, .006, .0115, 'a3161b', 22, .002)
        self.paddles('b4b7ba', .024, .110)
        self.boss([(cos(t)*.050, sin(t)*.050) for t in steps(32, 0, 2*pi)[:-1]], ring_=st['trimline'])


class A6(Cabin):
    """Calm, level layers: black glass, thin metal and grey oak, and two touch screens."""
    def fascia(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        w = self.w
        self.pad([(.810, -.520), (.802, -.500), (.790, -.488)])
        self.sweep([('0a0b0d', PIANO, [(.790, -.488), (.786, -.482), (.744, -.478), (.740, -.482)]),
                    (st['trimline'], METAL, [(.740, -.480), (.738, -.4745), (.734, -.4735), (.731, -.478)]),
                    (st['inlay'], WOOD, [(.731, -.480), (.728, -.476), (.690, -.468), (.676, -.468), (.674, -.474)]),
                    (st['mid'], LEATHER, [(.672, -.474), (.660, -.462), (.630, -.462), (.590, -.478), (.545, -.510), (.500, -.575)])])
        self.stitches(.7965, -.4925)
        self.stitches(.655, -.4605)
        self.light(.6735, -.4660)
        # One outlet runs behind the glass from door to door.
        for x0, x1 in ((-w+.022, CX-.182), (.185, w-.022)):
            self.slot(x0, x1, .765, -.4775, .024, 2, tab=False)
            x = (x0+x1)/2
            with sh.chrome.made_of(METAL):
                box(sh.chrome, (x, .765, -.4640+self.bend(x)), (.030, .008, .006), st['trimline'], .003, .001)
        self.glovebox(.20, w-.08, .560, .642, lambda y: mix(-.464, -.502, clamp((.642-y)/.08)), 'metal')
        lettering(sh.chrome, 'A6', Vector((w-.20, .704, -.4660+self.bend(w-.2))), X, Vector((0, .96, .22)), .014, .014, .0022, 'd6d8da')
        # Upper display in the glass, lower one leaning back under it.
        self.slab(.024, .808, -.470, .292, .112, .16, -.04, .016, .006, st['trimline'], (0, .001, .276, .098))
        self.slot(-.120, .120, .738, -.468, .020, 2, tab=True)
        self.slab(0, .668, -.4440, .252, .072, .50, 0, .012, .006, st['trimline'], (0, 0, .240, .062), kind='climate')
        # Everything the driver reads is one display.
        self.slab(CX, .768, -.4215, .322, .140, 0, 0, .014, .012, None)
        self.cowl([(CX-.190, .706), (CX-.184, .836), (CX-.164, .856), (CX+.164, .856), (CX+.184, .836), (CX+.190, .706)], (-.60, -.414), lip=st['trimline'])
        self.gauges('virtual', w=.314, h=.132, apart=.094, r=.053, middle=(.074, .100), needle=(.72, 1.0))

    def climate(self):
        """The glass does it all: only the two volume and drive dials are left."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        rot = ax(-.50)
        with cab.made_of(PIANO):
            box(cab, (0, .585, -.4275), (.248, .048, .010), '08090b', .005, .002, rot)
        for i in range(6):
            x = (i-2.5)*.038
            box(self.dash, (x, .586, -.4212), (.014, .0016, .001), 'e2e6e8' if i not in (0, 5) else 'e0402f', rot=rot)
        with sh.chrome.made_of(METAL):
            for y, z in ((.610, -.4405), (.561, -.4135)):
                tube(sh.chrome, [(-.124, y, z), (.124, y, z)], .0016, st['trimline'], 5)
        self.rotaries(.0160, 20, '1b1c1e')

    def spokes(self):
        st = self.st
        for s in (-1, 1):
            self.spoke([(s*.045, .000), (s*.10, -.004), (s*.163, -.006)], .025, .021, st['spokes'])
            self.spoke([(s*.030, -.040), (s*.048, -.09), (s*.072, -.144)], .0110, .0095, st['spokes'])
            self.spoke([(s*.030, -.044), (s*.048, -.09), (s*.071, -.142)], .0048, .0042, st['trimline'], .012, .009, METAL)
            with self.wheel.made_of(METAL):
                tube(self.wheel, [self.at(s*x, y, .0150) for x, y in [(.068, .020), (.144, .014)]]+[self.at(s*x, y, .0150) for x, y in [(.150, -.004), (.144, -.024), (.068, -.026)]], .0016, st['trimline'], 5)
        self.buttons((.080, .104, .128), -.003, (.019, .030), plate='0a0b0d')
        self.paddles('8f9295', .018, .070)
        self.boss(soften([(-.058, .026), (-.040, .042), (.040, .042), (.058, .026), (.048, -.038), (-.048, -.038)], .012, 4), ring_=st['trimline'])


class EClass(Cabin):
    """One sheet of glass over a wave of walnut, with jets, a clock and quilted hide."""
    def fascia(self):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        w = self.w
        self.pad([(.811, -.525), (.803, -.506), (.794, -.499)])
        self.sweep([(st['trimline'], METAL, [(.794, -.498), (.791, -.494), (.788, -.494), (.786, -.498)]),
                    (st['inlay'], WOOD, [(.786, -.497), (.770, -.489), (.735, -.475), (.705, -.464), (.694, -.462), (.690, -.467)]),
                    (st['trimline'], METAL, [(.690, -.465), (.688, -.459), (.683, -.458), (.680, -.464)]),
                    (st['mid'], LEATHER, [(.678, -.466), (.668, -.455), (.640, -.454), (.600, -.470), (.550, -.505), (.500, -.575)])])
        self.stitches(.808, -.5120)
        self.stitches(.6605, -.4525, gap=.006)
        self.light(.6805, -.4600)
        for x in (-.108, -.036, .036, .108):
            self.turbine(x, .671, -.4385, .0285, 13)
        for s in (-1, 1):
            self.turbine(s*(w-.074), .742, -.462, .0400, 15)
        self.glovebox(.20, w-.08, .555, .640, lambda y: mix(-.455, -.500, clamp((.640-y)/.085)), 'metal')
        # Analogue clock on the walnut.
        o = Vector((.245, .738, -.4700+self.bend(.245)))
        tilt = Vector((0, .36, 1)).normalized()
        revolve(sh.chrome, o, tilt, [(-.006, .0245), (.006, .0245), (.008, .0220), (.004, .0200)], ['8c8f91', 'dadcdd', 'dadcdd', '8c8f91'], 32)
        cylinder(cab, o+tilt*.002, tilt, .003, .0205, '0c0c0e', 28)
        right, up = aligned(tilt, Y)
        for i in range(12):
            a = i*pi/6
            d = right*sin(a)+up*cos(a)
            tube(sh.chrome, [o+tilt*.0040+d*r for r in ((.0145 if i % 3 == 0 else .0165), .0188)], .0006, 'eceeef', 4)
        for a, r, t in ((5.2, .0105, .0009), (1.2, .0160, .0007)):
            tube(sh.chrome, [o+tilt*.0050, o+tilt*.0050+(right*sin(a)+up*cos(a))*r], t, 'f4f5f5', 4)
        # The widescreen: from the door side of the wheel to the middle of the car.
        x0, x1 = CX-.172, .190
        with cab.made_of(st['soft']):
            box(cab, ((x0+x1)/2, .776, -.462), (x1-x0-.05, .085, .050), st['top'], .030, .016, nc=5)
        self.slab((x0+x1)/2, .782, -.4215, x1-x0, .142, 0, 0, .012, .012, st['trimline'], (x1-.016-.150-(x0+x1)/2, 0, .300, .124))
        self.gauges('wide', y=.782, w=.330, h=.128, apart=.096, r=.052, middle=(.080, .098), needle=(.70, 1.0))

    def climate(self):
        """A row of metal rockers below the jets."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        rot = ax(-.50)
        with cab.made_of(PIANO):
            box(cab, (0, .588, -.4290), (.246, .042, .012), '0a0a0c', .005, .003, rot)
        for i in range(8):
            x = (i-3.5)*.0290
            with sh.chrome.made_of(METAL):
                box(sh.chrome, (x, .5890, -.4205), (.0262, .024, .007), 'c9cccd', .004, .002, rot)
            box(self.dash, (x, .5925, -.4155), (.009, .0016, .001), '2c3034' if i not in (0, 7) else ('2f7fc8' if i == 0 else 'd8503a'), rot=rot)
        self.rotaries(.0165, 0, 'c2c5c7')

    def tunnel(self):
        super().tunnel()
        st, sh, cab = self.st, self.sh, self.sh.cabin
        # Touchpad under a bridge of metal.
        with cab.made_of(PIANO):
            box(cab, (.062, .437, -.050), (.050, .010, .072), '0b0b0d', .012, .003, nc=4)
        with sh.chrome.made_of(METAL):
            tube(sh.chrome, [Vector((.062+u, .4425, -.050+v)) for u, v in round_rect(.050, .072, .012, nc=4)], .0018, st['trimline'], 5, True)

    def spokes(self):
        st = self.st
        for s in (-1, 1):
            self.spoke([(s*.045, .010), (s*.10, .006), (s*.163, .004)], .0125, .011, st['trimline'], .010, .012, METAL)
            self.spoke([(s*.045, -.020), (s*.10, -.022), (s*.161, -.024)], .0125, .011, st['trimline'], .010, .012, METAL)
            with self.wheel.made_of(PIANO):
                box(self.wheel, self.at(s*.106, -.008, .0135), (.080, .010, .004), '0a0a0c', .003, .001, RAKE)
        self.buttons((.078, .103, .128), .008, (.020, .015), 'c8cdd0')
        self.buttons((.078, .103, .128), -.022, (.020, .015), 'c8cdd0')
        self.spoke([(0, -.040), (0, -.09), (0, -.160)], .020, .013, st['trimline'], .006, .016, METAL)
        self.spoke([(0, -.070), (0, -.10), (0, -.150)], .010, .006, '101012', .010, .012, PIANO)
        self.paddles('aeb1b4')
        self.boss([(cos(t)*.053, sin(t)*.050) for t in steps(36, 0, 2*pi)[:-1]], ring_=st['trimline'])


CABINS = {'octavia': Octavia, 'cactus': Cactus, 'p408': P408, 'rav4': Rav4, 'giulia': Giulia, 'a6': A6, 'eclass': EClass}
