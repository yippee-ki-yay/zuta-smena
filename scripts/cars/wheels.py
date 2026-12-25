"""Road wheels. Each is modelled once, for the right side, about its own hub."""
from core import *


def wheel(car, spec):
    """Tyre, barrel, brake and the chosen rim face."""
    r, width, rr = spec['tyre']
    hub = Vector((spec['track'], r-car.lift, car.fa))
    part = Part('WheelFR', .18, .46, pivot=hub)
    w = width/2
    side = r-rr
    tyre = [(-w*.90, rr-.002), (-w*.97, rr+side*.22), (-w, rr+side*.48), (-w*.96, rr+side*.76), (-w*.84, r-.007),
            (-w*.66, r), (-w*.33, r), (-w*.31, r-.007), (-w*.25, r-.007), (-w*.23, r),
            (w*.23, r), (w*.25, r-.007), (w*.31, r-.007), (w*.33, r), (w*.66, r), (w*.84, r-.007),
            (w*.96, rr+side*.76), (w, rr+side*.48), (w*.97, rr+side*.22), (w*.90, rr-.002)]
    revolve(part, hub, X, tyre, ['101012', '1c1c1e', '242426', '28292b', '2c2b2d', '303132', '333232', '131315', '131315',
                                 '313133', '313133', '131315', '131315', '333232', '343436', '302f2f', '262628', '222225',
                                 '1b1b1e', '101012'], 44)
    for f in (.34, .62):
        ring(part, hub+X*(w*.985), X, rr+side*f, .0016, '343437', 44, 4)
    for i in range(52):
        a0 = i*2*pi/52

        def tread(a, x, q=r+.0004):
            return hub+X*x+q*(Y*cos(a0+a)+Z*sin(a0+a))
        for s in (-1, 1):
            part.poly([tread(0, s*w*.42), tread(.012, s*w*.42), tread(.040, s*w*.70), tread(.027, s*w*.70)],
                      BLACK, Y*cos(a0)+Z*sin(a0))
    look = spec['rim']
    face = w*look.get('face', .82)
    light = look.get('metal', 'd4d5d6')
    dark = look.get('well', '1a1b1d')
    # Barrel with a polished flange.
    revolve(part, hub, X, [(-w*.86, rr-.02), (-w*.88, rr+.002), (w*.88, rr+.003), (w*.93, rr+.001), (w*.93, rr-.005),
                           (w*.86, rr-.012), (w*.70, rr-.017), (-w*.5, rr-.030), (-w*.86, rr-.034)],
            [dark, dark, light, light, light, shade(light, .8), shade(light, .42), dark, dark], 44)
    # Brake disc, bell and calliper in the gap behind the spokes.
    disc = rr*.70
    revolve(part, hub, X, [(-.012, disc), (.012, disc), (.012, disc*.55), (.034, disc*.50), (.034, .02), (.034, 0)],
            ['4a4a4c', '7e7e80', '77777a', '39393b', '2f2f31', '2a2a2c'], 32)
    revolve(part, hub, X, [(-.02, 0), (-.02, rr-.03)], ['111113', '0c0c0e'], 24)
    a = 2.5
    for t in steps(4, a-.32, a+.32):
        box(part, hub+X*.006+disc*.86*(Y*sin(t)+Z*cos(t)), (.062, .058, .05), look.get('calliper', '4c4d50'), .008, .004, ax(pi/2-t))
    RIMS[look['style']](part, hub, rr-.007, face, light, look)
    n = look.get('bolts', 5)
    for i in range(n):
        a = (i+.5)*2*pi/n
        q = hub+look.get('circle', .056)*(Y*cos(a)+Z*sin(a))
        cylinder(part, q+(face-.026)*X, X, .008, .0125, '141416', 10)
        cylinder(part, q+(face-.022)*X, X, .012, .0088, '8f8f91', 6, .002)
    cap = look.get('cap', '17181b')
    h = face-.010
    revolve(part, hub, X, [(h-.02, .034), (h, .034), (h+.004, .030), (h+.005, .026), (h+.005, 0)],
            [light, light, light, cap, cap], 24)
    look.get('badge', lambda *a: None)(part, hub+X*(h+.0058))
    cylinder(part, hub+X*(w*.80)+Y*(rr-.022), X, .03, .0045, '101012', 6)
    return part


def dish(face, r, rr, deep=.030, cup=.018):
    """How far the spoke face sits out along the axle at this radius."""
    t = clamp(r/rr)
    return face-cup*math.exp(-(t/.23)**2)*0-deep*(1-t)**1.5*.6-.010*smooth(.86, 1, t)


def bar(part, hub, outline, angle, face, rr, color, depth=.034, bevel=.004, edge=None, deep=.030, lift=0.):
    """One spoke: an outline of (radius, sideways) pairs, bevelled and thick."""
    outline = tidy(outline)
    if area(outline) < 0:
        outline = outline[::-1]
    small = inset(outline, bevel)
    ca, sa = cos(angle), sin(angle)

    def at(p, back):
        r, t = p
        q = hub+X*(dish(face, math.hypot(r, t), rr, deep)+lift-back)
        return q+Y*(r*ca-t*sa)+Z*(r*sa+t*ca)
    rows = [[at(p, 0) for p in small], [at(p, bevel*.9) for p in outline], [at(p, depth) for p in outline]]
    side = edge or shade(color, .42)
    mid = sum((at(p, depth*.5) for p in outline), Vector())/len(outline)
    part.grid(rows[:2], shade(color, .80), lambda i, j: (rows[1][j]-mid).normalized()+X, wrap=True)
    part.grid(rows[1:], lambda i, j: side if i == 0 else shade(side, .35), lambda i, j: rows[1][j]-mid, wrap=True)
    top = [part.vertex(p, color, None) for p in rows[0]]
    pts = [Vector(p) for p in small]
    verts, _, faces, *_ = delaunay_2d_cdt(pts, [(i, (i+1) % len(pts)) for i in range(len(pts))], [], 1, 1e-7)
    for f in faces:
        cx, cy = sum(verts[i].x for i in f)/3, sum(verts[i].y for i in f)/3
        if inside(small, cx, cy) and all(i < len(top) for i in f):
            part.face([top[i] for i in f], X)


def both(half):
    """Mirror half an outline of (radius, half-width)."""
    return [(r, w) for r, w in half]+[(r, -w) for r, w in reversed(half)]


def twin5(part, hub, rr, face, col, look):
    """Five twin spokes, the E-Class pattern."""
    for i in range(5):
        a = i*2*pi/5
        for s in (-1, 1):
            bar(part, hub, [(.030, s*.004), (.075, s*.010), (rr*.80, s*rr*.115), (rr, s*rr*.135), (rr, s*rr*.30),
                            (rr*.82, s*rr*.245), (.085, s*.036), (.030, s*.026)], a, face, rr, col)
        bar(part, hub, both([(.02, .030), (.082, .034), (.10, .008)]), a, face-.004, rr, shade(col, .9))


def ten(part, hub, rr, face, col, look):
    """Ten slim spokes in Y pairs, for the Audi."""
    for i in range(10):
        bar(part, hub, both([(.03, .010), (rr*.45, .0085), (rr*.80, .0105), (rr*.93, .017), (rr, .028)]),
            i*2*pi/10, face, rr, col, .03, .003)
    revolve(part, hub, X, [(face-.050, .060), (face-.021, .058), (face-.017, .050), (face-.017, .03)],
            [shade(col, .4), col, col, col], 30)


def rugged(part, hub, rr, face, col, look):
    """Five broad split spokes with black pockets, for the RAV4."""
    for i in range(5):
        a = i*2*pi/5
        bar(part, hub, both([(.02, .031), (.09, .034), (rr*.72, .036), (rr*.93, .058), (rr, .062)]), a, face, rr, col, .04)
        bar(part, hub, both([(.095, .010), (rr*.66, .016), (rr*.86, .030)]), a, face+.001, rr, '101113', .012, .002)
        bar(part, hub, both([(.10, .003), (rr*.70, .006), (rr*.95, .010)]), a+pi/5, face-.012, rr, shade(col, .55), .02, .002)


def dial(part, hub, rr, face, col, look):
    """Five round openings: the telephone dial of an Alfa."""
    n = 5
    rc, rh = rr*.625, rr*.30
    holes = []
    for i in range(n):
        a = (i+.5)*2*pi/n
        holes.append([(rc*cos(a)+rh*cos(t)*1., rc*sin(a)+rh*sin(t)) for t in steps(26, 0, 2*pi)[:-1]])
    outer = [((rr+.002)*cos(t), (rr+.002)*sin(t)) for t in steps(60, 0, 2*pi)[:-1]]
    surf = Surface(lambda y, z: hub+X*(dish(face, math.hypot(y, z), rr, .022))+Y*y+Z*z, X)
    patch(part, surf, outer, holes, .03, col, rim=.034, rims='h', rimcolor=shade(col, .7))
    for h in holes:
        loop = h+h[:1]
        bead(part, surf, loop, .006, .0016, shade(col, 1.12))


def facets(part, hub, rr, face, col, look):
    """Cut diamond faces between black blades, for the 408 and the C4."""
    n = look.get('count', 5)
    for i in range(n):
        a = i*2*pi/n
        turn = look.get('turn', .11)
        bar(part, hub, [(.03, -.020), (rr*.55, -.026), (rr, -.075+turn*rr), (rr, .015+turn*rr), (rr*.60, .024), (.03, .020)],
            a, face, rr, '141518', .036)
        bar(part, hub, [(.045, -.010), (rr*.56, -.017), (rr*.985, -.058+turn*rr), (rr*.985, -.020+turn*rr), (rr*.60, .002), (.045, .004)],
            a, face+.0012, rr, col, .008, .002)
        bar(part, hub, [(rr*.42, .013), (rr*.60, .017), (rr*.97, .004+turn*rr), (rr*.97, .013+turn*rr), (rr*.60, .024), (rr*.42, .018)],
            a, face+.0008, rr, shade(col, .8), .006, .0012)


def cover(part, hub, rr, face, col, look):
    """Eight pressed vents in a silver trim, as on a fleet Octavia."""
    n = 9
    holes = []
    for i in range(n):
        a = (i+.5)*2*pi/n
        shape = [(rr*.60, -.012), (rr*.86, -.027), (rr*.90, 0), (rr*.86, .027), (rr*.60, .012), (rr*.57, 0)]
        shape = soften(shape, .012, 3)
        holes.append([(r*cos(a)-t*sin(a), r*sin(a)+t*cos(a)) for r, t in shape])
    outer = [((rr+.002)*cos(t), (rr+.002)*sin(t)) for t in steps(60, 0, 2*pi)[:-1]]

    def out(y, z):
        q = math.hypot(y, z)/rr
        return face-.004-.012*smooth(.55, .2, q)*0+.006*math.exp(-((q-.5)/.2)**2)-.014*smooth(.8, 1, q)
    surf = Surface(lambda y, z: hub+X*out(y, z)+Y*y+Z*z, X)
    patch(part, surf, outer, holes, .03, col, rim=.018, rims='h', rimcolor=shade(col, .55))
    for i in range(n):
        a = i*2*pi/n
        bead(part, surf, [(r*cos(a), r*sin(a)) for r in steps(8, .05, rr*.94)], .009, .0018, shade(col, 1.08))


RIMS = {'twin5': twin5, 'ten': ten, 'rugged': rugged, 'dial': dial, 'facets': facets, 'cover': cover}
