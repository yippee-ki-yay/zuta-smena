"""Period taxi conversion for the original Belgrade Yugo. Dimensions in metres.

Call build_taxi(globals()) from yugo.py after the shell is complete. Only the
ivory diffuser belongs to TaxiLamp, so changing emission leaves the ink black.
"""


def build_taxi(g):
    globals().update(g)
    lamp = Part('TaxiLamp', .035, .33)
    _taxi_topper(lamp)
    _taxi_wing()
    for s in (-1, 1):
        _taxi_vinyl(s, g['door_parts'][1] if s == 1 else trim)


def _taxi_topper(lamp):
    zc, base = .262, 1.427
    ink, enamel, edge = '0c1014', 'fff3d4', '333339'

    def loft(part, sections, colors):
        rings = [[Vector((x, base+y, zc-z)) for x,z in
                  round_rect(w,d,r,nc=4,horizontal=6,vertical=1)] for y,w,d,r in sections]
        part.grid(rings,lambda i,j:colors[i],wrap=True)
        part.poly(rings[0],colors[0],-Y)
        part.poly(rings[-1],colors[-1],Y)

    # Two magnetic shoes with black rubber soles on the curved sheet metal.
    for side in (-1,1):
        x = .199*side
        v = (zc+.232)/1.456
        y = rooftop(.5+x/(2*upper(v,1).x),v).y
        cylinder(trim,(x,y+.002,zc),Y,.013,.054,'19191c',16,.003)
        cylinder(chrome,(x,y+.010,zc),Y,.006,.047,'999693',16,.002)
        box(trim,(x,(y+base)/2,zc),(.068,base-y,.065),RUBBER,.011,.006)
        for s in (-1,1):
            cylinder(chrome,(x,(y+base)/2,zc+s*.033),s*Z,.003,.0058,STEEL,8,.0005)
    # Black plinth with a narrow stainless dividing strip and a moulded lens.
    loft(trim,[(-.011,.601,.159,.032),(-.006,.623,.176,.034),
               (.003,.627,.177,.034),(.012,.621,.173,.034)],
         ['121216',RUBBER,edge,'17191c'])
    loft(chrome,[(.005,.628,.179,.035),(.008,.628,.179,.035)],['adada6']*2)
    # Front and rear ink follow the linear draft of the polycarbonate.
    # From 22 to 145 mm above the plinth the half-depth is 87 mm - 0.17 y.
    loft(lamp,[(.010,.608,.165,.027),(.015,.613,.167,.028),
               (.022,.611,.16652,.028),(.112,.555,.13592,.025),
               (.145,.506,.1247,.023),(.158,.478,.117,.022),
               (.168,.442,.103,.023),(.175,.401,.077,.024),
               (.179,.348,.045,.018)],
         ['e7c373','f8dea4','ffedc4',enamel,'fff4cf','fff6df','fff5d7','fce9c8','fff1cc'])

    for s in (-1,1):
        right = X*s
        up = Y-Z*(s*.17)
        outward = right.cross(up).normalized()

        def point(x,y,d=.00175):
            return Vector((s*x,base+y,zc+s*(.087-.17*y)))+outward*d

        # Bold drawn capitals. Individual polygons leave the A counter open
        # and retain their weight when the whole sign is only 40 pixels wide.
        def fill(poly, col=ink):
            trim.poly([point(x,y) for x,y in poly],col,outward)

        def rect(x1,y1,x2,y2,col=ink):
            fill([(x1,y1),(x2,y1),(x2,y2),(x1,y2)],col)

        def letter(x0,w,points):
            fill([(x0+w*x,.031+.110*y) for x,y in points])

        letter(-.173,.090,[(0,1),(1,1),(1,.783),(.646,.783),(.646,0),
                           (.354,0),(.354,.783),(0,.783)])
        letter(-.081,.101,[(0,0),(.35,1),(.65,1),(1,0),(.733,0),(.50,.717),(.267,0)])
        letter(-.081,.101,[(.27,.182),(.729,.182),(.685,.37),(.315,.37)])
        letter(.025,.092,[(0,1),(.313,1),(.506,.671),(.704,1),(1,1),
                          (.668,.514),(1,0),(.69,0),(.49,.337),(.291,0),
                          (-.012,0),(.335,.502)])
        rect(.132,.031,.160,.141)
        # Checker flags at the shoulders and a small local registration.
        for side in (-1,1):
            x0 = side*.218
            for i in range(4):
                for j in range(3):
                    if (i+j)%2:
                        x = x0+(i-2)*.0175
                        y = .063+j*.0175
                        rect(x,y,x+.0175,y+.0175)
            label = 'BG' if side<0 else '045'
            lettering(trim,label,point(x0,.040),right,up,.0128,.0188,.0046,ink,1.449)
        for x in (-.268,.268):
            cylinder(chrome,point(x,.029,.00068),outward,.0038,.0048,'9b9c9b',8,.0007)
    # Cable from the box to the roof gasket. The line ends on the roof.
    tube(trim,[(-.251,base-.007,zc-.047),(-.262,base-.027,zc-.041),
               (-.287,1.389,zc),(-.319,1.382,zc+.032),(-.332,1.373,zc+.044)],
         .0035,'232327',5)
    cylinder(trim,(-.332,1.377,zc+.044),Y,.007,.010,BLACK,10,.002)


def _taxi_wing():
    # The leading seam follows the existing crown rather than a flat box.
    # A shallow undercut opens above the tailgate, with returns at both ends.
    samples = steps(32,-1,1)

    def section(t):
        q = abs(t)
        p = rooftop(.5+.486*t,.943+.016*q**6)
        sweep = .257-.042*q**5
        rise = .072-.052*q**6
        drop = .022*q**5
        lip = .012*q**6

        def at(z,h,dx=0):
            return p+Vector((t*dx,h,z))

        return [at(.0,-.003), at(.003,.004), at(.013,.009),
                at(sweep*.29,.012+rise*.085,.003),
                at(sweep*.57,.017+rise*.385,.007),
                at(sweep-.039,.021+rise*.875,.011),
                at(sweep-.018,.022+rise,.011),
                at(sweep-.006,.021+rise,.009),
                at(sweep,.015+rise,.007),
                at(sweep-.002,-.009+rise-lip,.005),
                at(sweep-.011,-.016+rise-lip,.003),
                at(sweep-.032,-.017+rise-lip,.002),
                at(sweep*.615,-.014+rise*.312-drop),
                at(sweep*.381,-.016-drop),
                at(.071,-.022-drop),
                at(.028,-.014)]

    rows = [section(t) for t in samples]
    def normal(i,j):
        tangent = rows[i][(j+1)%len(rows[i])]-rows[i][j]
        return tangent.cross(X)
    shades = [.54,.86,.994,1.,1.,1.,1.,1.,.967,.875,.736,.69,.63,.56,.47,.46]
    paint.grid(rows,lambda i,j:shade(WHITE,shades[j]),normal,wrap=True)
    for s in (-1,1):
        end = rows[0 if s<0 else -1]
        paint.poly(end,shade(WHITE,.87),X*s)
        # Short triangular buttress between the painted tip and the window frame.
        left = screen(.5+s*.472,.878,1)
        front = screen(.5+s*.469,.982,1)
        anchors = [end[14],end[12],left,front]
        outer = [v+s*X*.007 for v in anchors]
        inner = [v-s*X*.034 for v in anchors]
        paint.grid([outer,inner],shade(WHITE,.72),wrap=True,smooth=False)
        paint.poly(outer,shade(WHITE,.914),X*s)
        paint.poly(inner,shade(WHITE,.59),-X*s)
        tube(trim,[front,left],.003,RUBBER,5)
        cylinder(trim,end[13]+X*s*.003,X*s,.003,.0051,'302c2b',8)
    tube(trim,[r[0]+Y*.003 for r in rows],.0027,RUBBER,5)
    tube(trim,[r[10]-Y*.001 for r in rows],.0026,'292727',5)
    # Tucked-in central stop light uses the existing brake circuit.
    p = rows[len(rows)//2][11]+Y*(-.009)+Z*.014
    box(trim,p,(.343,.032,.031),BLACK,.007,.004)
    box(stop,p+Z*.016,(.316,.019,.006),'a01816',.005,.002)
    for x in steps(17,-.145,.145):
        box(stop,p+Z*.0193+X*x,(.010,.013,.0017),'dd3629')


def _taxi_vinyl(s, door_trim):
    # Die-cut charcoal belt. Gaps follow both door shuts; the fuel filler and
    # painted wheel return are clear. The yellow checks are the paint itself.
    ink = '1c1d20'
    def patch(z0,z1,y0,y1,c,stand=.00245):
        owner = door_trim if z0 > A and z1 < B else trim
        owner.poly([flank(s,y,z,stand) for y,z in
                   ((y0,z0),(y0,z1),(y1,z1),(y1,z0))],c,X*s)

    for begin,end in [(-1.281,A-.007),(A+.007,B-.007),(B+.007,1.418)]:
        count = round((end-begin)/.032)
        for i in range(count):
            lo,hi = [mix(begin,end,j/count) for j in (i,i+1)]
            patch(lo,hi,.680,.6835,ink)
            patch(lo,hi,.737,.7405,ink)
            if i%2:
                patch(lo,hi,.686,.710,ink)
            else:
                patch(lo,hi,.710,.734,ink)

    # Small round fleet plaque, in the style of an independent Belgrade cab.
    # On the nearly vertical section of the door between the pressed folds.
    right = -Z*s
    normal = X*s
    c = flank(s,.554,-.122,.0024)
    for dist,r,col in [(0,.083,ink),(.00065,.076,'f4e9d2'),(.0013,.071,'24262b')]:
        pts = [c+normal*dist+right*(cos(a)*r)+Y*(sin(a)*r) for a in steps(32,0,2*pi)[:-1]]
        door_trim.poly(pts,col,normal)
    lettering(door_trim,'BG',c+Y*.017+normal*.0022,right,Y,.032,.044,.0083,'fff3d7',1.47)
    lettering(door_trim,'045',c-Y*.032+normal*.0022,right,Y,.015,.023,.0049,'ffcc41',1.43)

