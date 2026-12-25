"""The skin of a modern car from a handful of lines.

A spec gives the outline seen from above, the character lines that run round
the body (height and tuck at stations along that outline) and matching knots
of the side and centre silhouettes. All spec lengths are real road
measurements: z from the front axle, y from the ground. Surfaces return cabin
coordinates (see core.py).
"""
from core import *

BIG = .06


class Car:
    def __init__(self, spec):
        self.spec = spec
        g = spec.get
        self.lift, self.fa = spec['lift'], spec['front_axle']
        self.wb, self.r = spec['wheelbase'], spec['tyre'][0]
        self.track = spec['track']
        self.A, self.B = spec['door'][0]-self.fa, spec['door'][1]-self.fa
        self._plan(spec['plan'])
        self.lines = [self._line(l) for l in spec['lines']]
        self.sculpt = g('sculpt')
        self.strakes = [(Table(k['y']), k) for k in g('strakes', [])]
        self._cache = {}
        self.side = Surface(self.skin, self.outward)
        self.shelf, self.lean, self.bulge = Table(spec['shelf']), spec['lean'], spec['bulge']
        self.pane = Surface(self.glass_side, lambda z, y: X)
        self._silhouette(spec['knots'])
        self.upper = Surface(self.crown, self._crown_out)
        self.hood = Cap(self, True, spec['hood'], g('hood_shape'))
        self.deck = Cap(self, False, spec['deck'], g('deck_shape'))
        self.anchors = {}

    # Road to cabin.
    def cab(self, x, y, z):
        return Vector((x, y-self.lift, z+self.fa))

    def road(self, p):
        return p.x, p.y+self.lift, p.z-self.fa

    # --- outline from above ---
    def _plan(self, pts):
        pts = [Vector(p) for p in pts]
        ghost = [Vector((-pts[1].x, pts[1].y))]+pts+[Vector((-pts[-2].x, pts[-2].y))]
        n = 60
        fine = spline(ghost, n)[n:-n]
        s, dist = 0., [0.]
        for a, b in zip(fine, fine[1:]):
            s += math.dist(a, b)
            dist.append(s)
        self.L = s
        self.ds = .01
        count = int(s/self.ds)+2
        self.px, self.pz = [], []
        j = 0
        for i in range(count):
            u = min(s, i*self.ds)
            while j < len(dist)-2 and dist[j+1] < u:
                j += 1
            t = (u-dist[j])/max(1e-9, dist[j+1]-dist[j])
            self.px.append(mix(fine[j][0], fine[j+1][0], t))
            self.pz.append(mix(fine[j][1], fine[j+1][1], t))
        self.px[0] = self.px[-1] = 0.

    def _sample(self, table, s):
        i = clamp(s/self.ds, 0, len(table)-1.001)
        k = int(i)
        return mix(table[k], table[k+1], i-k)

    def plan(self, s):
        """Point and outward direction on the outline. Runs on past both centres."""
        sign = 1
        if s < 0:
            s, sign = -s, -1
        elif s > self.L:
            s, sign = 2*self.L-s, -1
        x, z = self._sample(self.px, s), self._sample(self.pz, s)
        e = .02
        def q(u):
            if u < 0:
                return -self._sample(self.px, -u), self._sample(self.pz, -u)
            if u > self.L:
                return -self._sample(self.px, 2*self.L-u), self._sample(self.pz, 2*self.L-u)
            return self._sample(self.px, u), self._sample(self.pz, u)
        a, b = q(s-e), q(s+e)
        tx, tz = b[0]-a[0], b[1]-a[1]
        l = math.hypot(tx, tz)
        return sign*x, z, sign*tz/l, -tx/l

    def S(self, z):
        """Station on the flank at this distance behind the front axle."""
        lo, hi = 0., self.L
        for _ in range(40):
            m = (lo+hi)/2
            if self._sample(self.pz, m) < z:
                lo = m
            else:
                hi = m
        return (lo+hi)/2

    def F(self, x):
        """Station on the nose at this half-width."""
        lo, hi = 0., self.L*.22
        for _ in range(40):
            m = (lo+hi)/2
            if self._sample(self.px, m) < x:
                lo = m
            else:
                hi = m
        return (lo+hi)/2

    def R(self, x):
        lo, hi = self.L*.78, self.L
        for _ in range(40):
            m = (lo+hi)/2
            if self._sample(self.px, m) > x:
                lo = m
            else:
                hi = m
        return (lo+hi)/2

    def station(self, k):
        if isinstance(k, tuple):
            return self.F(k[1]) if k[0] == 'f' else self.R(k[1])
        return self.S(k)

    # --- character lines ---
    def _line(self, line):
        rows = []
        for key in ('y', 'd'):
            keys = sorted((self.station(k), v) for k, v in line[key])
            t = Table(keys)
            rows.append([t(i*self.ds) for i in range(len(self.px))])
        return rows[0], rows[1], line.get('crease', False)

    def _knots(self, s):
        k = round(s*2000)
        if k in self._cache:
            return self._cache[k]
        ys = [self._sample(l[0], s) for l in self.lines]
        ds = [self._sample(l[1], s) for l in self.lines]
        for i in range(1, len(ys)):
            ys[i] = max(ys[i], ys[i-1]+.004)
        d = [(ds[i+1]-ds[i])/(ys[i+1]-ys[i]) for i in range(len(ys)-1)]
        m = slopes(ys, ds)
        left, right = m[:], m[:]
        for i, l in enumerate(self.lines):
            if l[2] and 0 < i < len(ys)-1:
                left[i], right[i] = d[i-1], d[i]
        self._cache[k] = ys, ds, left, right
        return self._cache[k]

    def tuck(self, s, y):
        s = abs(s)
        if s > self.L:
            s = 2*self.L-s
        ys, ds, left, right = self._knots(s)

        def f(v):
            if v <= ys[0]:
                return ds[0]+right[0]*(v-ys[0])
            if v >= ys[-1]:
                return ds[-1]+left[-1]*(v-ys[-1])
            i = next(i for i in range(len(ys)-1) if v <= ys[i+1])
            return hermite(ys[i], ys[i+1], ds[i], ds[i+1], right[i], left[i+1], v)
        d = .5*f(y)+.25*(f(y-.008)+f(y+.008))
        if self.sculpt:
            d += self.sculpt(self, s, y)
        if self.strakes:
            d -= self.pressed(s, y)
        return d

    def pressed(self, s, y):
        """Folds along the flank: sharp at the line, and gone again a hand further."""
        z, out = self._sample(self.pz, s), 0.
        for line, k in self.strakes:
            a, b, run = k['fade']
            if not a < z < b:
                continue
            q = y-line(z)
            width = k['up'] if q > 0 else k['down']
            if abs(q) < width*5:
                out += k['depth']*smooth(a, a+run, z)*smooth(b, b-run, z)*math.exp(-sqrt(q*q+6e-5)/width)
        return out

    def skin(self, s, y):
        x, z, nx, nz = self.plan(s)
        d = self.tuck(s, y)
        return self.cab(x-nx*d, y, z-nz*d)

    def outward(self, s, y):
        x, z, nx, nz = self.plan(s)
        return Vector((nx, 0, nz))

    def low(self, s):
        s = abs(s) if s <= self.L else 2*self.L-s
        return self._sample(self.lines[0][0], s)

    def top(self, s):
        s = abs(s) if s <= self.L else 2*self.L-s
        return self._sample(self.lines[-1][0], s)

    def rim(self, s):
        return self.skin(s, self.top(s))

    def flank(self, side, y, z, off=0.):
        """Point on the side at real height y and distance z behind the front axle."""
        s = self.S(z)
        p = self.skin(s, y)+self.side.normal(s, y)*off
        return flipped(p, side)

    def lattice(self, a, b, step=.05):
        """Stations at fixed places, so neighbouring panels share their edge."""
        out = [a]
        for i in range(math.floor(a/step)+1, math.ceil(b/step)):
            if a+.012 < i*step < b-.012:
                out.append(i*step)
        return out+[b]

    # --- greenhouse ---
    def belt(self, z):
        return self.top(self.S(z))

    def glass_side(self, z, y):
        s = self.S(z)
        t = self.rim(s)
        h = y-self.top(s)
        x = t.x-self.shelf(z)-self.lean*h-self.bulge*h*abs(h)
        return self.cab(x, y, z)

    def _silhouette(self, knots):
        centre, edge = [], []
        for e, c in knots:
            centre.append(Vector((c[0], c[1])))
            edge.append(Vector((e[0], e[1] if e[1] is not None else self.belt(e[0]))))
        n = 40
        c, e = self._pair(centre, edge, n)
        dist = [0.]
        for a, b in zip(c, c[1:]):
            dist.append(dist[-1]+math.dist(a, b))
        self.arc, self.centre, self.edge = dist, c, e
        self.knot = [dist[i*n] if i*n < len(dist) else dist[-1] for i in range(len(knots))]
        self.half = .62

    @staticmethod
    def _pair(centre, edge, n):
        """Sample two splines with common parameters."""
        both = [Vector((*c, *e)) for c, e in zip(centre, edge)]
        out = []
        m = len(both)
        ts = [0.]
        for a, b in zip(both, both[1:]):
            ts.append(ts[-1]+(b-a).length**.62)
        tang = []
        for i in range(m):
            if i == 0:
                tang.append((both[1]-both[0])/(ts[1]-ts[0]))
            elif i == m-1:
                tang.append((both[-1]-both[-2])/(ts[-1]-ts[-2]))
            else:
                a, b = ts[i]-ts[i-1], ts[i+1]-ts[i]
                tang.append(((both[i]-both[i-1])*(b/a)+(both[i+1]-both[i])*(a/b))/(a+b))
        for i in range(m-1):
            h = ts[i+1]-ts[i]
            for k in range(n if i < m-2 else n+1):
                t = k/n
                out.append(both[i]*((1+2*t)*(1-t)**2)+tang[i]*(h*t*(1-t)**2)
                           + both[i+1]*(t*t*(3-2*t))+tang[i+1]*(h*t*t*(t-1)))
        return [tuple(v[:2]) for v in out], [tuple(v[2:]) for v in out]

    def _arc(self, b):
        d = self.arc
        if b <= 0:
            i, t = 0, b/max(1e-9, d[1]-d[0])
        elif b >= d[-1]:
            i = len(d)-2
            t = 1+(b-d[-1])/max(1e-9, d[-1]-d[-2])
        else:
            lo, hi = 0, len(d)-1
            while hi-lo > 1:
                m = (lo+hi)//2
                if d[m] <= b:
                    lo = m
                else:
                    hi = m
            i, t = lo, (b-d[lo])/(d[lo+1]-d[lo])
        return ([mix(self.centre[i][k], self.centre[i+1][k], t) for k in (0, 1)],
                [mix(self.edge[i][k], self.edge[i+1][k], t) for k in (0, 1)])

    def crown(self, a, b):
        """Windscreen, roof and rear window as one sheet. a runs across, b along."""
        k = a/self.half
        c, e = self._arc(b)
        x = self.glass_side(e[0], e[1]).x
        h = abs(k)
        fy, fz = h**2.5, h**2
        return self.cab(k*x, mix(c[1], e[1], fy), mix(c[0], e[0], fz))

    def _crown_out(self, a, b):
        c0, _ = self._arc(b-.02)
        c1, _ = self._arc(b+.02)
        t = Vector((0, c1[1]-c0[1], c1[0]-c0[0])).normalized()
        n = Vector((0, t.z, -t.y))
        return n if n.y > 0 else n

    def arcs(self, b0, b1, step=.05):
        n = max(1, round((b1-b0)/step))
        return steps(n, b0, b1)

    def roof_at(self, z):
        """Height of the roof over the centre line, z in cabin coordinates."""
        lo, hi = 0., self.arc[-1]
        for _ in range(40):
            m = (lo+hi)/2
            if self._arc(m)[0][0]+self.fa < z:
                lo = m
            else:
                hi = m
        return self._arc(lo)[0][1]-self.lift


class Cap(Surface):
    """Bonnet or boot lid: a crowned sheet inside the top edge of the body."""
    def __init__(self, car, front, crown, shape):
        self.car, self.front, self.shape = car, front, shape
        s0, s1 = (0., car.S(car.spec['knots'][0][0][0])+.02) if front else (car.S(car.spec['knots'][-1][0][0])-.02, car.L)
        rows = []
        n = 160
        for s in steps(n, s0, s1):
            p = car.rim(s)
            _, y, z = car.road(p)
            rows.append((z, max(0., p.x), y, s))
        self.rows = rows
        self.eps = .008
        # The keys run from bumper to glass. The lid itself ends a little earlier.
        a, b = crown[0][0], crown[-1][0]
        k0, k1 = (rows[0][0], b) if front else (a, rows[-1][0])
        self.crown_at = Table([(mix(k0, k1, (z-a)/(b-a)), v) for z, v in crown])

    def edge(self, z):
        r = self.rows
        lo, hi = 0, len(r)-1
        if z <= r[0][0]:
            return r[0]
        if z >= r[-1][0]:
            return r[-1]
        while hi-lo > 1:
            m = (lo+hi)//2
            if r[m][0] <= z:
                lo = m
            else:
                hi = m
        t = (z-r[lo][0])/max(1e-9, r[hi][0]-r[lo][0])
        return tuple(mix(a, b, t) for a, b in zip(r[lo], r[hi]))

    def height(self, x, z):
        _, w, y, _ = self.edge(z)
        k = min(1., abs(x)/max(w, 1e-4))
        h = y+self.crown_at(z)*(1-k**2.3)
        if self.shape:
            # Pressed shapes die out before the open edge.
            end = z-self.rows[0][0] if self.front else self.rows[-1][0]-z
            h += self.shape(self.car, x, z, k)*smooth(.004, .06, end)*smooth(1., .93, k)
        return h

    def at(self, x, z):
        return self.car.cab(x, self.height(x, z), z)

    def normal(self, x, z):
        e = self.eps
        dx = (self.height(x+e, z)-self.height(x-e, z))/(2*e)
        dz = (self.height(x, z+e)-self.height(x, z-e))/(2*e)
        dx, dz = clamp(dx, -1.2, 1.2), clamp(dz, -1.6, 1.6)
        n = Vector((-dx, 1, -dz)).normalized()
        # Roll over into the panel below along the open edge.
        _, w, y, s = self.edge(z)
        gap = self.gap(x, z)
        if gap < .05:
            q = self.car.side.normal(s if x >= 0 else (-s if self.front else 2*self.car.L-s), self.car.top(s)-.012)
            n = q.lerp(n, .35+.65*smooth(0, .05, gap)).normalized()
        return n

    def gap(self, x, z):
        best = 9.
        for r in self.rows[::4]:
            best = min(best, (r[0]-z)**2+(r[1]-abs(x))**2)
        return sqrt(best)
