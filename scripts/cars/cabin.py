"""Interiors. Controls sit exactly where the Yugo's do, because the driver's
arms are animated to them. Everything around them belongs to each car: the
shared pieces are here, and the seven designs in interiors.py.
"""
from core import *

RAKE = ax(-.488)
HUB = Vector((-.344, .735, -.299))
AXIS = RAKE @ Z
CX = -.3465

DEFAULT = dict(top='26272a', mid='3a3b3e', low='1d1d20', cloth='3b3c40', stitch='77787c', card='2b2c2f', insert='45464a',
               carpet='151517', rim='1c1c1f', spokes='26272a', trimline='c4c6c8', inlay='c4c6c8', inlay_is=METAL, soft=LEATHER,
               seat=FABRIC, centre=None, cloth2=None, pattern='flutes', badge=None, seat_w=.50, flat=True, pedals='rubber', needle='ff561d', gears=5)


class Cabin:
    def __init__(self, sh, st):
        self.sh, self.c, self.st = sh, sh.car, {**DEFAULT, **st}
        self.dash = Part('Dials', .02, .6)
        self.glow = Part('Ambient', 0., .5) if self.st.get('ambient') else None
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
        self.w = self.wide+.045
        self.front = -.655
        c.anchors['screens'] = []
        c.anchors['ambient'] = self.st.get('ambient')

    def build(self):
        self.floor()
        self.doors()
        self.fascia()
        self.console()
        self.column()
        self.seats()
        self.mirror()
        self.handles()

    def fascia(self):
        raise NotImplementedError

    def floor(self):
        c, st, cab = self.c, self.st, self.sh.cabin
        w, end = self.wide, c.fa+c.wb-.42
        box(cab, (0, .278, (end-.62)/2), (2*w, .096, end+.62), st['carpet'], .019)
        box(cab, (0, .335, (end-.55)/2), (.27, .15, end+.55), st['low'], .04, .014)
        # Pedal wall and the bulkhead behind the dash.
        box(cab, (0, .47, -.66), (2*w, .40, .06), st['carpet'], .02)
        for i in range(3):
            box(cab, (-.456+.091*i, .405, -.507), (.058, .061, .011), '1a1a1c', .005, .003, ax(-.47))
            if st['pedals'] == 'steel':
                box(self.sh.chrome, (-.456+.091*i, .405, -.5005), (.050, .053, .003), 'c3c6c8', .006, .001, ax(-.47))
                for k in range(6):
                    cylinder(cab, Vector((-.456+.091*i, .405, -.5005))+ax(-.47)@Vector((-.014+.028*(k % 2), -.016+.016*(k//2), .002)), ax(-.47)@Z, .003, .0045, '141416', 8)
            else:
                for k in range(4):
                    box(cab, Vector((-.456+.091*i, .405, -.5005))+ax(-.47)@Vector((0, -.018+.012*k, .001)), (.046, .005, .003), '2b2b2e', rot=ax(-.47))
        # Mats with a bound edge.
        for x in (-.40, .40):
            for z0, z1 in ((-.52, -.12), (.52, .84)):
                if z1 > end-.05:
                    continue
                with cab.made_of(FABRIC):
                    box(cab, (x, .331, (z0+z1)/2), (.42, .012, z1-z0), shade(st['carpet'], 1.7), .04, .005)
                tube(cab, [Vector((x+u, .338, (z0+z1)/2+v)) for u, v in round_rect(.412, z1-z0-.008, .038, nc=4)], .004, st['stitch'], 5, True)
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

    # --- dash ---
    def bend(self, x):
        """How far the dash comes back towards the doors at its ends."""
        return .030*(abs(x)/self.w)**4

    def sweep(self, runs, x0=None, x1=None, n=36, part=None):
        """Bands of the dash across the car. A run is a colour, what it is made of and its section (y, z)."""
        part = part or self.sh.cabin
        a, b = (-self.w if x0 is None else x0), (self.w if x1 is None else x1)
        xs = steps(n, a, b)
        for col, made, section in runs:
            with part.made_of(made):
                part.grid([[Vector((x, y-(.008*(abs(x)/self.w)**3 if y > .75 else 0), z+self.bend(x))) for y, z in section] for x in xs], col, Y*.7+Z)

    def pad(self, tail, col=None, made=None):
        """Top of the dash, from the foot of the windscreen. The toys from Žika's shop stand on it."""
        c, st, cab = self.c, self.st, self.sh.cabin
        rows = []
        for x in steps(36, -self.w, self.w):
            base = c.crown(clamp(x/c.crown(c.half, .05).x, -.99, .99)*c.half, .03)
            drop = .008*(abs(x)/self.w)**3
            rows.append([Vector((x, base.y-.010, base.z+.004)), Vector((x, mix(base.y, .803, .72), mix(base.z, -.66, .45))),
                         Vector((x, .815-drop, -.66)), Vector((x, .813-drop, -.56))]+[Vector((x, y-drop, z+self.bend(x))) for y, z in tail])
        with cab.made_of(st['soft'] if made is None else made):
            cab.grid(rows, col or st['top'], Y*.7+Z)
        for x in (-.36, .36):
            box(cab, (x, .826, -.70), (.46, .004, .028), '0c0c0e', .003, .001)
            for i in range(-11, 12):
                box(cab, (x+i*.019, .8285, -.70), (.003, .003, .026), '3a3a3d')

    def stitches(self, y, z, x0=None, x1=None, col=None, gap=None):
        """One seam, or two either side of a join, sewn along the dash."""
        a, b = (-self.w+.01 if x0 is None else x0), (self.w-.01 if x1 is None else x1)
        for dy in ((-gap/2, gap/2) if gap else (0,)):
            n = round((b-a)/.0135)
            for i in range(n):
                p, q = mix(a, b, (i+.12)/n), mix(a, b, (i+.80)/n)
                drop = .008*(abs(p)/self.w)**3 if y > .75 else 0
                tube(self.sh.cabin, [Vector((p, y+dy-drop, z+self.bend(p))), Vector((q, y+dy-drop, z+self.bend(q)))], .0012, col or self.st['stitch'], 4)

    def inlay(self, x0, x1, lo, hi, col, made, out=.004, rim=None, part=None, ends=.012):
        """A separate panel let into the dash between two points (y, z) of its section."""
        part = part or self.sh.cabin
        a, b = Vector((0, *lo)), Vector((0, *hi))
        up = (b-a).normalized()
        n = up.cross(-X) if up.cross(-X).z > 0 else up.cross(X)
        e = .004
        section = [a-n*.004, a+n*(out-.0015)+up*.0008, a+up*e+n*out, b-up*e+n*out, b+n*(out-.0015)-up*.0008, b-n*.004]
        xs = [x0, x0+.0008, x0+e]+steps(max(4, round((x1-x0)/.05)), x0+ends, x1-ends)+[x1-e, x1-.0008, x1]
        rows = []
        for i, x in enumerate(xs):
            k = {0: 0., len(xs)-1: 0., 1: .7, len(xs)-2: .7}.get(i, 1.)
            rows.append([Vector((x, p.y, p.z+self.bend(x)))-n*(out+.004)*(1-k) for p in section])
        with part.made_of(made):
            part.grid(rows, col, n)
        if rim:
            loop = [(x, lo) for x in (x0, *steps(8, x0+.01, x1-.01), x1)]+[(x, hi) for x in (x1, *steps(8, x1-.01, x0+.01), x0)]
            tube(self.sh.chrome, [Vector((x, p[0], p[1]+self.bend(x)))+n*(out-.001) for x, p in loop], .0016, rim, 5, True)

    def light(self, y, z, x0=None, x1=None, r=.0022):
        """A line of ambient light along the dash."""
        if self.glow:
            xs = steps(24, -self.w+.02 if x0 is None else x0, self.w-.02 if x1 is None else x1)
            tube(self.glow, [Vector((x, y, z+self.bend(x))) for x in xs], r, WHITE, 5)

    def glovebox(self, x0, x1, y0, y1, z, handle='bar'):
        cab = self.sh.cabin
        for path in [[(x0, y1), (x1, y1)], [(x0, y0), (x1, y0)], [(x0, y0), (x0, y1)], [(x1, y0), (x1, y1)]]:
            tube(cab, [Vector((u, v, z(v)+self.bend(u)+.0004)) for u, v in densify(path, .04, False)], .0018, '0a0a0b', 4)
        m, y = (x0+x1)/2, y1-.016
        with cab.made_of(PIANO):
            box(cab, (m, y, z(y)+self.bend(m)+.003), (.090, .014, .008), '111113', .005, .002)
        if handle == 'metal':
            box(self.sh.chrome, (m, y, z(y)+self.bend(m)+.008), (.078, .0045, .003), self.st['trimline'], .002, .001)

    # --- vents ---
    def turbine(self, x, y, z, r, blades=12, col=None):
        """A round jet, like the intake of an engine."""
        sh, cab, col = self.sh, self.sh.cabin, col or self.st['trimline']
        z += self.bend(x)
        o = Vector((x, y, z))
        revolve(cab, o, Z, [(-.026, 0), (-.026, r*.92), (.0, r*.95)], ['08080a', '0b0b0d', '1a1a1c'], 28)
        revolve(sh.chrome, o, Z, [(-.004, r*.93), (.006, r*.96), (.010, r*1.03), (.007, r*1.12), (-.006, r*1.15)], [shade(col, .55), col, col, col, shade(col, .6)], 36)
        for i in range(blades):
            a = i*2*pi/blades
            d, t = Vector((cos(a), sin(a), 0)), Vector((-sin(a), cos(a), 0))
            sh.chrome.poly([o+d*r*.30+t*r*.04+Z*.003, o+d*r*.90+t*r*.10-Z*.001, o+d*r*.90-t*r*.10-Z*.010, o+d*r*.30-t*r*.04-Z*.006], shade(col, .55), Z)
        revolve(sh.chrome, o, Z, [(-.010, r*.34), (.006, r*.33), (.010, r*.26), (.010, r*.12)], [shade(col, .5), col, col, shade(col, .8)], 24)
        with cab.made_of(PIANO):
            cylinder(cab, o+Z*.0095, Z, .002, r*.13, '0b0b0d', 14)

    def slot(self, x0, x1, y, z, tall, slats=3, tab=True, frame=None):
        """Flat outlets behind slats."""
        cab, m, w = self.sh.cabin, (x0+x1)/2, x1-x0
        z += self.bend(m)
        turn = ay(-math.atan2(self.bend(x1)-self.bend(x0), w))
        at = lambda u, v, d: Vector((m, y, z))+turn@Vector((u, v, d))
        with cab.made_of(PIANO):
            box(cab, at(0, 0, 0), (w+.008, tall+.008, .012), '121214', .005, .003, turn)
        box(cab, at(0, 0, .003), (w, tall, .010), '050506', .004, .001, turn)
        for i in range(slats):
            v = (i-(slats-1)/2)*tall/slats
            box(cab, at(0, v, .0085), (w-.004, .0030, .010), '3c3d41', .001, .001, turn@ax(-.3))
        for i in range(-int(w/.026), int(w/.026)+1):
            box(cab, at(i*.0125, 0, .0045), (.0016, tall-.004, .004), '26262a', rot=turn)
        if tab:
            box(self.sh.chrome, at(0, 0, .0145), (.018, .007, .006), self.st['trimline'], .002, .001, turn)
        if frame:
            tube(self.sh.chrome, [at(u, v, .006) for u, v in round_rect(w+.010, tall+.010, .005, nc=3)], .0017, frame, 5, True)

    # --- displays. The game draws on them: src/cars/screens.ts and cluster.ts ---
    def slab(self, x, y, z, w, h, tilt=0., yaw=0., thick=.014, r=.008, rim=None, face=None, kind='map'):
        """A pane of black glass, and the part of it that lights up."""
        cab = self.sh.cabin
        rot, o = ax(-tilt)@ay(yaw), Vector((x, y, z))
        box(cab, o-rot@Z*thick*.5, (w, h, thick), '0a0b0d', r, .003, rot, 4)
        with cab.made_of(PIANO):
            cab.poly([o+rot@Vector((u, v, .0004)) for u, v in round_rect(w-.004, h-.004, r*.8, nc=4)], '08090b', rot@Z)
        if rim:
            tube(self.sh.chrome, [o+rot@Vector((u, v, -.001)) for u, v in round_rect(w, h, r, nc=4)], .0016, rim, 5, True)
        if face:
            u, v, fw, fh = face
            p = o+rot@Vector((u, v, .0012))
            self.c.anchors['screens'].append({'kind': kind, 'at': [round(k, 4) for k in p], 'size': [fw, fh], 'tilt': tilt, 'yaw': yaw})

    def gauges(self, look, y=.768, z=-.4215, w=.318, h=.136, apart=.092, r=.052, middle=(.066, .092), drop=0., needle=(.0, .92), bezel=None):
        """Two dials with the speed and the gear between them. The hands of the dials are real."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        self.c.anchors['cluster'] = {'look': look, 'at': [CX, y, z], 'size': [w, h], 'dials': [[-apart, drop, r], [apart, drop, r]],
                                     'middle': [0, middle[2] if len(middle) > 2 else 0, middle[0], middle[1]], 'needle': st['needle']}
        for rpm in (False, True):
            pivot = Vector((CX+(apart if rpm else -apart), y+drop, z+.0055))
            p = Part('Tach' if rpm else 'Speed', .01, .42, pivot=pivot)
            a, b = needle[0]*r, needle[1]*r
            p.poly([pivot+Vector((u, v, 0)) for u, v in [(-.0020, a-(.010 if not a else 0)), (.0020, a-(.010 if not a else 0)), (.0008, b), (-.0008, b)]], st['needle'], Z)
            if not a:
                cylinder(cab, pivot+Z*.0002, Z, .003, r*.15, '161618', 20, .001)
                ring(sh.chrome, pivot+Z*.0016, Z, r*.13, .0008, st['trimline'], 20, 4)
            if bezel:
                q = pivot-Z*.006
                revolve(sh.chrome, q, Z, [(.0, r*1.01), (.008, r*1.02), (.011, r*1.05), (.008, r*1.09), (-.002, r*1.10)], [shade(bezel, .4), bezel, bezel, bezel, shade(bezel, .5)], 44)
        for s in (-1, 1):
            a = self.warning[s]
            c = Vector((CX+s*.017, y+h/2-.012, z+.0014))
            a.poly([c+Vector((u*s, v, 0)) for u, v in [(.001, .0062), (.010, 0), (.001, -.0062)]], '14422c', Z)
            a.poly([c+Vector((u*s, v, 0)) for u, v in [(-.007, .0022), (.001, .0022), (.001, -.0022), (-.007, -.0022)]], '14422c', Z)

    def cowl(self, arc, depth=(-.60, -.418), col=None, made=None, lip=None, y0=.752):
        """The hood over the instruments: an outline from door to console, closed below."""
        cab, st = self.sh.cabin, self.st
        back, front = depth
        line = arc+[(max(p[0] for p in arc)-.004, .690), (min(p[0] for p in arc)+.004, .690)]

        def loop(k, z):
            return [Vector((CX+(x-CX)*k, y0+(y-y0)*k, z)) for x, y in line]
        with cab.made_of(st['soft'] if made is None else made):
            rows = [loop(1.05, back), loop(1.045, front-.050), loop(1.035, front-.010), loop(1.005, front), loop(.975, front-.006)]
            cab.grid(rows, col or st['top'], lambda i, j: (rows[0][j]-Vector((CX, y0, back)))*(1 if i < 3 else -.5)+Z*(1 if i > 1 else 0), wrap=True)
        rows = [loop(.975, front-.006), loop(.955, front-.034)]
        cab.grid(rows, '101012', lambda i, j: Vector((CX, y0, 0))-Vector((rows[0][j].x, rows[0][j].y, 0)), wrap=True)
        cab.poly(loop(.956, front-.033), '0a0b0d', Z)
        if lip:
            tube(self.sh.chrome, loop(1.004, front+.0006)[:len(arc)], .0016, lip, 5)

    # --- console ---
    def console(self):
        """Radio, lever, handbrake and switches: fixed points for the driver's hands."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        face = [(.150, .640, -.476), (.146, .600, -.440), (.134, .540, -.408), (.128, .478, -.386), (.124, .420, -.366), (.120, .395, -.300)]
        with cab.made_of(st.get('stack_is', PLAIN)):
            cab.grid([[Vector((x*s, y, z)) for s in (-1, 1)] for x, y, z in face], st.get('stack', shade(st['mid'], .9)), Z+Y*.4)
        for s in (-1, 1):
            with cab.made_of(st['soft']):
                cab.grid([[Vector((s*x, y, z)), Vector((s*(x+.012), y-.01, z-.05)), Vector((s*(x+.016), y-.02, -.60))] for x, y, z in face[:-1]+[(.120, .34, -.330)]],
                         st['mid'], X*s)
            tube(sh.chrome, [Vector((s*(x+.001), y, z+.001)) for x, y, z in face[:-1]], .0017, st['trimline'], 5)
        self.climate()
        # Radio: display window, scale and presets.
        with cab.made_of(PIANO):
            box(cab, (0, .451, -.383), (.212, .055, .026), '0e0f11', .005)
        box(cab, (0, .462, -.369), (.100, .014, .004), '0a0c0d')
        tube(sh.chrome, [Vector((p[0], .451+p[1], -.3695)) for p in round_rect(.210, .053, .005, nc=3)], .0013, st['trimline'], 5, True)
        for s in (-1, 1):
            ring(cab, (s*.079, .451, -.370), Z, .018, .0013, '6a6c70', 28, 5)
            k = self.knob[s]
            cylinder(k, (s*.079, .451, -.367), Z, .022, .016, st.get('knob', '2a2b2e'), 24, .002)
            ring(k, (s*.079, .451, -.3565), Z, .0152, .0011, st['trimline'], 24, 5)
            box(k, (s*.079, .461, -.355), (.002, .008, .002), 'f2ede0')
        for i, x in enumerate(steps(5, -.052, .052)):
            box(cab, (x, .438, -.366), (.018, .011, .008), '2e2f32', .002)
            lettering(cab, str(i+1), Vector((x, .438, -.3613)), X, Y, .0028, .0045, .00062, 'e3e0d6', 1)
        self.tunnel()
        self.stick()
        # Handbrake.
        with self.parking.made_of(PLAIN):
            tube(self.parking, [(0, .439, .201), (0, .463, .11), (0, .489, .044)], .013, '1e1f21', 10)
            axis = Vector((0, .107, -.994))
            cylinder(self.parking, (0, .493, .018), axis, .12, .0165, st.get('brake', '232326'), 16, .004)
            cylinder(self.parking, (0, .487, .078), axis, .006, .0172, st['trimline'], 16, .001)
            cylinder(self.parking, (0, .5, -.046), axis, .015, .007, st['trimline'], 10, .001)
        self.switches()

    def climate(self):
        """Keys, two dials and the temperature."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        with cab.made_of(PIANO):
            box(cab, (0, .583, -.4245), (.224, .034, .012), '0c0d0f', .006, .003, ax(-.50))
        for i in range(8):
            x = (i-3.5)*.027
            box(cab, (x, .5835, -.4165), (.0235, .024, .006), '2a2b2e', .003, .0015, ax(-.50))
            box(self.dash, (x, .589, -.4100), (.010, .0018, .001), 'c5cdd2' if i not in (0, 7) else ('5aa0d8' if i == 0 else 'd8604a'), rot=ax(-.50))
        self.rotaries(.0165)

    def rotaries(self, r, ribs=0, col='202124', ringcol=None):
        st, sh, cab = self.st, self.sh, self.sh.cabin
        lean = Vector((0, .32, 1)).normalized()
        for s in (-1, 1):
            o = Vector((s*.088, .537, -.394))
            cylinder(cab, o, lean, .032, r, col, 28, .003)
            for i in range(ribs):
                a = i*2*pi/ribs
                right, up = aligned(lean)
                tube(cab, [o+(right*cos(a)+up*sin(a))*r+lean*d for d in (-.008, .013)], .0016, shade(col, 1.5), 4)
            ring(sh.chrome, o+lean*.0145, lean, r*.96, .0018, ringcol or st['trimline'], 28, 5)
        with cab.made_of(PIANO):
            box(cab, (0, .536, -.400), (.112, .024, .012), '08090b', .004, .002, ax(-.32))
        for x in (-.026, .028):
            lettering(self.dash, '21.5', Vector((x, .538, -.3925)), X, Vector((0, .95, -.31)), .008, .012, .0016, 'c9d5db')

    def tunnel(self):
        """Top of the tunnel: plate, cup holders and the armrest."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        with cab.made_of(st['soft']):
            box(cab, (0, .398, -.12), (.240, .060, .46), st['mid'], .022, .014, nc=4)
        with cab.made_of(st['inlay_is']):
            box(cab, (0, .4295, -.155), (.190, .005, .25), st['inlay'], .014, .0015, nc=4)
        tube(sh.chrome, [Vector((p[0], .432, -.155-p[1])) for p in round_rect(.192, .252, .016, nc=4)], .0016, st['trimline'], 5, True)
        for s in (-1, 1):
            cylinder(cab, (s*.052, .4315, -.262), Y, .004, .034, '09090a', 24, .001)
            ring(sh.chrome, (s*.052, .4335, -.262), Y, .035, .0020, st['trimline'], 28, 5)
        with cab.made_of(st['seat']):
            box(cab, (0, .447, .33), (.170, .105, .34), st['mid'], .030, .018, nc=4)
            box(cab, (0, .502, .34), (.156, .022, .32), st['cloth'], .024, .010, nc=4)
        for s in (-1, 1):
            tube(cab, [Vector((s*.066, .5125, z)) for z in steps(8, .20, .48)], .0013, st['stitch'], 4)
        box(cab, (0, .420, .115), (.09, .045, .16), '161618', .012, .004)
        # Outlets for the back seat.
        for s in (-1, 1):
            box(cab, (s*.036, .470, .503), (.060, .036, .008), '0a0a0b', .004, .002)
            for i in range(3):
                box(cab, (s*.036, .460+.010*i, .508), (.054, .002, .006), '3a3b3e')

    def stick(self):
        """Gaiter and knob. The hand closes round the knob, so only its finish differs."""
        st, cab = self.st, self.sh.cabin
        with cab.made_of(LEATHER):
            for i in range(5):
                r = .046-.0065*i
                box(cab, (0, .434+i*.012, -.167+.003*i), (r*1.7, .016, r*1.9), shade(st.get('gaiter', '1f1f22'), 1-.06*i), r*.35, .005)
        tube(self.lever, [(0, .434, -.167), (0, .559, -.126)], .0075, '8e9092', 8)
        pod(self.lever, (0, .566, -.126), (.046, .054, .052), st.get('stick', '1b1b1e'), None, 18, 10, 2.5)
        ring(self.lever, (0, .545, -.130), Vector((0, .95, .31)), .0165, .0024, st['trimline'], 20, 6)
        cylinder(self.lever, (0, .5925, -.126), Y, .002, .015, st.get('cap', 'c4c6c8'), 20)
        if st['gears'] > 6:
            # An automatic: park, reverse, neutral and drive.
            for i, c in enumerate('PRND'):
                lettering(self.lever, c, Vector((0, .5938, -.1345+.0058*i)), X, -Z, .0038, .0046, .0009, 'c8281e' if c == 'D' else '17171a', 1.2)
        else:
            upper, lower = {5: ('135', '24R'), 6: ('R135', '246')}[st['gears']]
            wide = .0036 if len(upper) > 3 else .0045
            lettering(self.lever, upper, Vector((0, .5938, -.131)), X, -Z, wide, .006, .0011, '17171a', 1.5)
            lettering(self.lever, lower, Vector((.0025 if len(upper) > 3 else 0, .5938, -.121)), X, -Z, wide, .006, .0011, '17171a', 1.5)

    def switches(self):
        cab = self.sh.cabin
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
        with cab.made_of(PIANO):
            box(cab, (-.576, .721, -.456), (.118, .056, .02), '121214', .008, .003)
        tube(self.sh.chrome, [Vector((-.576+u, .721+v, -.4465)) for u, v in round_rect(.118, .056, .008, nc=3)], .0014, self.st['trimline'], 5, True)

    # --- steering ---
    def at(self, x, y, d=0.):
        return HUB+RAKE@Vector((x, y, d))

    def column(self):
        st, sh, cab, at = self.st, self.sh, self.sh.cabin, self.at
        self.wheel = steering = Part('Steering', .04, .64, pivot=HUB)
        self.horn = Part('HornPad', .048, .584, pivot=HUB)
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
        def rim_r(t):
            low = clamp((-sin(t)-.86)/.14)
            return .172-(.009*smooth(0, 1, low) if st['flat'] else 0)
        second = st.get('rim2')

        def grips(t):
            return abs(cos(t)) > .80
        rows = []
        for i in range(96):
            t = i*2*pi/96
            r = rim_r(t)
            grip = .0148+.0022*math.exp(-((abs(((t-pi/2+pi) % (2*pi))-pi)-1.02)/.26)**2)
            c, out = at(r*cos(t), r*sin(t)), RAKE@Vector((cos(t), sin(t), 0))
            rows.append([c+out*grip*cos(u)+AXIS*grip*sin(u) for u in steps(14, 0, 2*pi)[:-1]])

        def tone(i, j):
            if second and not grips(i*2*pi/96):
                return second
            return st['rim']
        with steering.made_of(st.get('rim_is', LEATHER)):
            steering.grid(rows, tone, lambda i, j: rows[i][j]-at(rim_r(i*2*pi/96)*cos(i*2*pi/96), rim_r(i*2*pi/96)*sin(i*2*pi/96)), wrap=True, loop=True)
        n = 150
        for i in range(n):
            a = [at((rim_r(t)-.0146)*cos(t), (rim_r(t)-.0146)*sin(t), .004+d) for t, d in ((i*2*pi/n, -.0022), ((i+.55)*2*pi/n, .0022))]
            tube(steering, a, .0008, st['stitch'], 3)
        self.spokes()
        with cab.made_of(st['soft']):
            box(cab, HUB-AXIS*.20-Y*.01, (.15, .10, .10), shade(st['mid'], .7), .03, .012, RAKE, 3)

    def spoke(self, points, w0, w1, col, d=.006, thick=.018, made=PLAIN):
        rows, n = [], len(points)
        for i, (x, y) in enumerate(points):
            a, b = points[max(0, i-1)], points[min(n-1, i+1)]
            t = Vector((b[0]-a[0], b[1]-a[1])).normalized()
            q = Vector((-t.y, t.x))
            w = mix(w0, w1, i/(n-1))
            rows.append([self.at(x+q.x*w*u, y+q.y*w*u, d-.010*i/(n-1)+v*thick) for u, v in [(-1, -.5), (-1, .2), (-.8, .5), (.8, .5), (1, .2), (1, -.5)]])
        with self.wheel.made_of(made):
            self.wheel.grid(rows, lambda i, j: shade(col, [.4, .7, 1, 1, .7, .4][j]), lambda i, j: AXIS*[0, .4, 1, 1, .4, 0][j]+
                            RAKE@Vector((0, 0, .1))+(rows[i][j]-self.at(*points[i], d))*.6)

    def buttons(self, xs=(.078, .100, .122), y=-.010, size=(.016, .022), marks='bfc6ca', plate=None):
        for s in (-1, 1):
            if plate:
                with self.wheel.made_of(PIANO):
                    box(self.wheel, self.at(s*(xs[0]+xs[-1])/2, y, .0150), (xs[-1]-xs[0]+size[0]+.008, size[1]+.006, .003), plate, .006, .001, RAKE, 3)
            for i, x in enumerate(xs):
                box(self.wheel, self.at(s*x, y, .0168), (*size, .003), '0f0f11', .004, .001, RAKE)
                box(self.wheel, self.at(s*x, y+(.004 if i % 2 else -.003), .0186), (.007, .0016, .0008), marks, rot=RAKE)

    def boss(self, shape, col=None, low=None, height=1., made=LEATHER, ring_=None):
        """Airbag cover. It moves with the horn."""
        st, at = self.st, self.at

        def dome(part, levels, color):
            rows = [[at(x*k, y*k, d*height) for x, y in shape] for k, d, _ in levels]
            part.grid(rows, lambda i, j: shade(color, levels[i][2]), lambda i, j: rows[i][j]-at(0, 0, -.02), wrap=True)
            part.poly(rows[-1], shade(color, levels[-1][2]), AXIS)
        dome(self.wheel, [(1.0, -.03, .5), (1.12, -.006, .7), (1.10, .016, .95), (1.03, .021, .8), (1.0, .018, .4)], low or st['spokes'])
        with self.horn.made_of(made):
            dome(self.horn, [(.985, .012, .5), (.985, .024, .85), (.95, .030, 1.), (.80, .034, 1.05), (.45, .0365, 1.08)], col or shade(st['spokes'], 1.25))
        if ring_:
            with self.wheel.made_of(METAL):
                tube(self.wheel, [at(x*1.07, y*1.07, .0185) for x, y in shape], .0018, ring_, 5, True)
        badge = st['badge']
        if badge:
            import details
            e = details.Ends.__new__(details.Ends)
            e.shell, e.car = _BadgeShell(self.horn), self.c
            flat = Surface(lambda a, b: at(a, b, .037*height), AXIS)
            kind, size = badge
            with self.horn.made_of(METAL if kind != 'alfa' else PLAIN):
                {'star': lambda: e.star(flat, 0, 0, size, .001, False), 'rings': lambda: e.rings(flat, 0, 0, size, .001),
                 'toyota': lambda: e.ellipses(flat, 0, 0, size, .001), 'alfa': lambda: e.biscione(flat, 0, 0, size, .002),
                 'peugeot': lambda: e.shield(flat, 0, 0, size, .001), 'citroen': lambda: e.chevrons(flat, 0, 0, size, -.001),
                 'skoda': lambda: e.arrow(flat, 0, 0, size, .002)}[kind]()

    def paddles(self, col, w=.020, h=.075):
        for s in (-1, 1):
            with self.wheel.made_of(METAL):
                box(self.wheel, self.at(s*.126, .026, -.020), (w, h, .004), col, .008, .0015, RAKE@az(-s*.10), 3)

    # --- doors ---
    def doors(self):
        c, sh, st = self.c, self.sh, self.st
        surf = Surface(lambda s, y: c.skin(s, y), c.outward, eps=.02)
        zr = c.spec['rear_door']
        for side in (-1, 1):
            for z0, z1, front in [(c.A+.012, c.B-.012, True), (c.B+.012, min(zr+.05, c.wb-.30), False)]:
                on = side > 0 and front
                sh.door(on)
                self.card(surf, side, z0, z1, front)
                if on:
                    a, b = c.S(z0), c.S(z1)
                    self.edges(surf, a, b, .36+c.lift, lambda s: c.top(s)-.004, .078)
            sh.door(False)
        self.apertures()

    def card(self, surf, side, z0, z1, front):
        c, sh, st = self.c, self.sh, self.st
        cab, thick = sh.cabin, .078
        a, b = c.S(z0), c.S(z1)
        top = lambda s: c.top(s)-.004
        foot, arm = .36+c.lift, .655+c.lift
        run = c.lattice(a, b, .07)
        mid = lambda k: mix(a, b, k)

        def layer(poly, col, made, off, r=.03, rim=.004, step=.06, part=None):
            with cab.made_of(made):
                patch(part or cab, surf, soften(poly, r, 4), (), step, col, -(thick+off), rim, shade(col, .55), side, back=True, rims='o')

        def line(path, off, r, col, part=None, n=5):
            pts = [flipped(c.skin(s, y)-c.side.normal(s, y)*(thick+off), side) for s, y in path]
            tube(part or cab, pts, r, col, n)
        whole = [(s, foot) for s in run]+[(s, top(s)) for s in reversed(run)]
        layer(whole, st['card'], PLAIN, 0, .02, .035, .08)
        # Kick panel: the pressed steel under the card stays out of sight.
        low = [[flipped(c.skin(s, y)-c.side.normal(s, y)*d, side) for y, d in ((foot+.03, thick+.005), (foot-.004, thick+.009), (sh.yd(s)+.022, thick+.007), (sh.yd(s)+.014, thick*.45))] for s in run]
        cab.grid(low, shade(st['card'], .62), X*-side+Y*.1)
        # Padded shoulder below the glass.
        high = [(s, arm+.178) for s in run]+[(s, top(s)) for s in reversed(run)]
        layer(high, st['top'], st['soft'], .007, .012, .010)
        # The decor, continued from the dash.
        strip = [(mid(.03), arm+.136), (mid(.97), arm+.128), (mid(.97), arm+.164), (mid(.03), arm+.176)]
        layer(strip, st['inlay'], st['inlay_is'], .010, .008, .006, .05)
        edge = [(mid(k), arm+.132-.008*k) for k in steps(14, .03, .97)]
        line(edge, .013, .0024, st['trimline'], sh.chrome)
        if self.glow and not (front and side > 0):
            line([(s, y-.007) for s, y in edge], .010, .0018, WHITE, self.glow)
        # Upholstered middle.
        insert = [(mid(.05), arm+.006), (mid(.95), arm+.006), (mid(.965), arm+.112), (mid(.05), arm+.118)]
        layer(insert, st['insert'], st['seat'], .008, .03, .006)
        if st['pattern'] == 'diamond':
            box_ = inset(soften(insert, .03, 4), .010)
            for i in range(-6, 16):
                for lean in (-1, 1):
                    x = mid(.05)+(b-a)*.075*i
                    for p, q in spans(box_, (x-.30*lean, arm-.24), (x+.30*lean, arm+.36)):
                        line(along(p, q, .06), .0082, .0012, st['stitch'], n=4)
        self.piping(surf, densify(inset(soften(insert, .03, 4), .009), .06), side, thick+.009, st['stitch'])
        # Armrest with the window switches, and something to pull the door shut by.
        p = flipped(c.skin(mid(.55), arm), side)
        zc, x, ln = p.z, abs(p.x)-thick-.040, (z1-z0)*.62
        y = arm-c.lift
        with cab.made_of(st['soft']):
            box(cab, (side*x, y-.004, zc), (.092, .058, ln), st['arm'] if 'arm' in st else st['mid'], .022, .014, nc=4)
        tube(cab, [Vector((side*(x-.030), y+.0245, z)) for z in steps(8, zc-ln*.46, zc+ln*.46)], .0012, st['stitch'], 4)
        with cab.made_of(PIANO):
            box(cab, (side*(x-.010), y+.027, zc-ln*.24), (.054, .010, .18), '101012', .008, .003, nc=3)
        for k in range(4 if front and side < 0 else 1):
            o = Vector((side*(x-.022+.024*(k % 2)), y+.034, zc-ln*.24-.03+.05*(k//2)))
            box(cab, o, (.018, .008, .034), '2e2f32', .003, .002)
            box(sh.chrome, o+Vector((0, .0045, -.012)), (.013, .0015, .004), st['trimline'])
        self.pull(side, x, y, zc, ln)
        self.speaker(surf, side, mid(.17), foot+.115, thick)
        # Pocket with a carpeted mouth.
        with cab.made_of(st['soft']):
            box(cab, (side*(x+.004), foot-c.lift+.085, zc+.10), (.060, .13, ln*.72), shade(st['card'], .9), .024, .014, nc=4)
        box(cab, (side*(x+.004), foot-c.lift+.150, zc+.10), (.040, .006, ln*.66), '0a0a0b', .010, .002)
        # Sill between card and glass.
        rows = []
        for s in run:
            z = c.road(c.rim(s))[2]
            q = c.skin(s, top(s))-c.side.normal(s, top(s))*thick
            g = c.glass_side(z, c.belt(z))
            rows.append([flipped(v, side) for v in (g+Y*.004-X*.012, mix(g, q, .5)+Y*.008, q+Y*.002, q-Y*.03)])
        with cab.made_of(st['soft']):
            cab.grid(rows, lambda i, j: ['0f0f11', shade(st['top'], 1.05), st['top'], st['top']][j], Y-X*side)
        cylinder(cab, flipped(c.rim(mid(.90))-X*.06, side)+Y*.012, Y, .03, .005, '1c1c1e', 10, .002)

    def pull(self, side, x, y, zc, ln):
        """Inner handle in its shell."""
        st, sh, cab = self.st, self.sh, self.sh.cabin
        with cab.made_of(PIANO):
            box(cab, (side*(x+.022), y+.082, zc-ln*.36), (.012, .048, .150), '0e0e10', .020, .004, nc=5)
        with sh.chrome.made_of(METAL):
            tube(sh.chrome, [Vector((side*(x+.018), y+.084, zc-ln*.36+d)) for d in (-.062, -.04)]+[Vector((side*(x+.004), y+.084, zc-ln*.36+d)) for d in (-.02, .02, .055)], .0085, st['trimline'], 8, flat=.55)

    def speaker(self, surf, side, s, y, thick, r=.078):
        c, st, cab = self.c, self.st, self.sh.cabin
        q, n = flipped(c.skin(s, y), side), flipped(c.side.normal(s, y), side)
        o = q-n*(thick+.004)
        right, up = aligned(-n, Y)
        metal = st.get('speaker') == 'metal'
        cylinder(cab, o, -n, .012, r, '1a1a1c' if not metal else '8f9294', 32, .004)
        ring(self.sh.chrome, o-n*.0062, n, r*.985, .0028, st['trimline'], 36, 5)
        for i in range(-6, 7):
            for j in range(-6, 7):
                u, v = i*.0118+(j % 2)*.0059, j*.0105
                if u*u+v*v < (r*.88)**2:
                    cab.poly([o-n*.0066+right*(u+.0036*cos(t))+up*(v+.0036*sin(t)) for t in (.5, 1.57, 2.64, 3.67, 4.71, 5.76)], '050506' if metal else '3d3e41', -n)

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
        sh.paint.grid([r[:3] for r in rows], lambda i, j: shade(WHITE, [.7, .62, .55][j]), Y)
        # Trim over the sill, from the paint down to the carpet.
        sh.cabin.grid([[r[1]+Y*.004-X*.012, r[2]+Y*.004-X*.004, r[3]+Y*.004, Vector((self.wide-.045, .322, r[3].z))] for r in rows], self.st['low'], Y-X*.4)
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

    # --- seats ---
    def cushion(self, o, rot, w, h, d, wings=.20, count=5, fine=1., pattern=None):
        """A pressed seat pad: a sculpted sheet with raised bolsters all round."""
        cl, st = self.cloth, self.st
        pattern = pattern or st['pattern']
        col, centre = st['cloth'], st['cloth2'] or st['cloth']
        inner = 1-2.1*wings
        us = sorted({round(v, 4) for v in steps(4, -1, -inner)+steps(round(14*fine), -inner, inner)+steps(4, inner, 1)})
        vs = steps(round(18*fine), -1, 1)

        def depth(u, v):
            a = abs(u)
            wing = smooth(inner, 1-1.0*wings, a)
            edge = (1-a**10)*(1-abs(v)**12)
            rib = 0.
            if a < inner:
                f = u/inner
                if pattern == 'flutes':
                    rib = .0050*abs(cos((v+1)*pi*count/2))**.6
                elif pattern == 'pleats':
                    rib = .0050*abs(cos((f+1)*pi*count/2))**.6
                elif pattern == 'diamond':
                    p, q = (f*w*inner+v*h)*.5/.052, (f*w*inner-v*h)*.5/.052
                    rib = .0075*(abs(sin(p*pi/1.4))*abs(sin(q*pi/1.4)))**.5
                elif pattern == 'sofa':
                    rib = .011*(1-abs(((v+1)*count/2) % 1*2-1)**6)
            groove = .006 if abs(a-inner) < .02 else 0
            return edge*(d*.42+d*.42*wing)+rib-groove

        def pt(u, v, z):
            q = 1-.10*abs(v)**4
            return o+rot@Vector((u*w*.5*q, v*h*.5*(1-.05*abs(u)**4), z))
        # Bolsters and centre are sewn from their own pieces.
        for lo, hi, color, made in [(-1, -inner, col, st['seat']), (-inner, inner, centre, st['centre'] if st['centre'] is not None else st['seat']), (inner, 1, col, st['seat'])]:
            part = [u for u in us if lo-1e-3 <= u <= hi+1e-3]
            with cl.made_of(made):
                cl.grid([[pt(u, v, depth(u, v)) for u in part] for v in vs], color, lambda i, j: rot@Z)
        rim = [(u, -1) for u in us]+[(1, v) for v in vs[1:]]+[(u, 1) for u in reversed(us[:-1])]+[(-1, v) for v in reversed(vs[1:-1])]
        ring_ = [pt(u, v, depth(u, v)) for u, v in rim]
        low = [pt(u*.99, v*.99, -d*.40) for u, v in rim]
        base = [pt(u*.86, v*.88, -d*.56) for u, v in rim]
        with cl.made_of(st['seat']):
            cl.grid([ring_, low, base], lambda i, j: shade(col, [.95, .72, .5][i]), lambda i, j: (low[j]-o)-rot@Z*(rot@Z).dot(low[j]-o), wrap=True)
            cl.poly(base, shade(col, .4), rot@-Z)
        for s in (-1, 1):
            tube(cl, [pt(s*inner, v, depth(s*inner, v)+.0045) for v in steps(16, -.92, .92)], .0019, st['stitch'], 4)
        if st.get('welt'):
            tube(cl, [p+(p-o).normalized()*.0028 for p in ring_], .0032, st['welt'], 5, True)

    def seats(self):
        st, c, cab = self.st, self.c, self.sh.cabin
        w = st['seat_w']
        for s in (-1, 1):
            x = s*.352
            self.cushion(Vector((x, .438, .045)), ax(-pi/2+.10), w, .50, .115, .19, st.get('ribs', 5), st.get('fine', 1.))
            self.cushion(Vector((x, .725, .325)), ax(pi-.19)@az(pi), w*.98, .60, .120, .20, st.get('ribs', 5)+1, st.get('fine', 1.))
            self.cushion(Vector((x, 1.092, .398)), ax(pi-.10)@az(pi), .272, .170, .085, .16, 1, .6, 'plain')
            for dx in (-.055, .055):
                cylinder(self.sh.chrome, (x+dx, 1.000, .388), Y, .09, .0055, 'aeb0b2', 8)
            box(cab, (x, .345, .06), (w*.86, .09, .44), '17171a', .02, .01)
            self.seat_back(x, w)
            # Levers on the sill side, buckle on the tunnel side.
            with cab.made_of(PIANO):
                box(cab, (x+s*(w*.5-.004), .392, .03), (.020, .050, .30), '141416', .016, .006, nc=3)
            for k, (z, ln) in enumerate(((-.04, .06), (.07, .05))):
                with self.sh.chrome.made_of(METAL):
                    box(self.sh.chrome, (x+s*(w*.5+.008), .397, z), (.008, .014, ln), st['trimline'], .004, .002)
            box(cab, (s*.098, .470, .150), (.024, .075, .036), '131315', .006)
            box(cab, (s*.098, .512, .150), (.020, .010, .028), 'a72214', .003)
        # Rear bench: two shaped places with a narrower middle one.
        zr = min(1.05, c.fa+c.wb-.46)
        bw = min(1.30, 2*self.wide-.14)
        for x, k in [(-bw*.31, .40), (bw*.31, .40), (0, .22)]:
            fine = st.get('fine', 1.)*(.8 if x else .6)
            self.cushion(Vector((x, .436, zr-.235)), ax(-pi/2+.12), bw*k, .49, .11, .16, st.get('ribs', 5), fine)
            self.cushion(Vector((x, .715, zr+.045)), ax(pi-.24)@az(pi), bw*k*.99, .58, .11, .17, st.get('ribs', 5)+1, fine)
            self.cushion(Vector((x, 1.035, zr+.135)), ax(pi-.10)@az(pi), .235, .115, .075, .16, 1, .5, 'plain')
        box(cab, (0, .345, zr-.20), (bw, .09, .44), '141416', .02, .01)

    def seat_back(self, x, w):
        """What the passengers look at: a shell with a pocket, and a screen in the dear ones."""
        st, cab = self.st, self.sh.cabin
        lean = ax(.19)
        with cab.made_of(st['soft']):
            box(cab, (x, .735, .405), (w*.86, .54, .035), st['card'], .05, .016, lean, 4)
        on = lambda y: .4225+(y-.735)*.192
        o = Vector((x, .60, on(.60)+.004))
        with cab.made_of(st['soft']):
            box(cab, o, (w*.66, .20, .014), shade(st['card'], .85), .03, .005, lean, 4)
        tube(cab, [o+lean@Vector((u, .098, .010)) for u in steps(8, -w*.31, w*.31)], .005, '111113', 6)
        if st.get('rear_screen'):
            s = Vector((x, .880, on(.880)+.004))
            box(cab, s, (.255, .160, .014), '0b0c0e', .010, .004, lean, 4)
            with cab.made_of(PIANO):
                box(cab, s+lean@Vector((0, 0, .0075)), (.247, .152, .001), '07080a', .008, .0003, lean, 4)
            tube(self.sh.chrome, [s+lean@Vector((u, v, .004)) for u, v in round_rect(.257, .162, .011, nc=4)], .0018, st['trimline'], 5, True)
            p = s+lean@Vector((0, 0, .0095))
            self.c.anchors['screens'].append({'kind': 'rear', 'at': [round(k, 4) for k in p], 'size': [.232, .137], 'tilt': -.19, 'yaw': 0.})
            with cab.made_of(st['inlay_is']):
                box(cab, Vector((x, .762, on(.762)+.001)), (w*.70, .030, .008), st['inlay'], .008, .002, lean, 3)

    def handles(self):
        """Grab handles over the doors."""
        c, cab = self.c, self.sh.cabin
        lining = c.spec.get('lining', 'a9a59c')
        for side in (-1, 1):
            for z in ((c.A+c.B)/2+.22, c.B+.52):
                def edge(d, off=.05, down=.035):
                    lo, hi = 0., c.arc[-1]
                    for _ in range(30):
                        m = (lo+hi)/2
                        if c._arc(m)[1][0] < z+d:
                            lo = m
                        else:
                            hi = m
                    p = c.crown(c.half*side, lo)
                    return Vector((p.x-side*off, p.y-down, p.z))
                tube(cab, [edge(-.09, .040, .030), edge(-.082, .058, .046), edge(-.05, .066, .054), edge(.05, .066, .054), edge(.082, .058, .046), edge(.09, .040, .030)], .0085, shade(lining, .8), 7)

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
