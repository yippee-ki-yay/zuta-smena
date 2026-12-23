"""Bake sign shapes from the project's OFL Manrope and Barlow Condensed fonts.

Run with .venv/bin/python scripts/landmarks/inscriptions.py. Only triangulated
painted lettering on the building meshes is needed by the browser.
"""
import json
from pathlib import Path
from string import ascii_letters, digits
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient

alphabet = (ascii_letters + digits + ' &./:,-+’\'!?()•·%°#№'
            + 'ĐđČčĆćŠšŽžéÉÖöÜüÅåÄäàñÑÈèÍíôêÆàáÀ™Đ'
            + 'АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШЪ'
            + 'абвгдђежзијклљмнњопрстћуфхцчџш')
class Pen(BasePen):
    def __init__(self, gs):
        super().__init__(gs)
        self.paths = []
    def _moveTo(self, p):
        self.paths.append([p])
    def _lineTo(self, p):
        self.paths[-1].append(p)
    def _qCurveToOne(self, a, b):
        src = self.paths[-1][-1]
        for t in (.2,.4,.6,.8,1):
            s = 1-t
            self._lineTo(tuple(s*s*x+2*s*t*y+t*t*z for x,y,z in zip(src,a,b)))
    def _curveToOne(self, a, b, c):
        src = self.paths[-1][-1]
        for t in (.167,.333,.5,.667,.833,1):
            s = 1-t
            self._lineTo(tuple(s**3*x+3*s*s*t*y+3*s*t*t*z+t**3*r for x,y,z,r in zip(src,a,b,c)))
def signs(masks, weight=0):
    out = {}
    for file in masks:
        ft = TTFont(file)
        if weight:ft=instantiateVariableFont(ft,{'wght':weight})
        gs, cm = ft.getGlyphSet(), ft.getBestCmap()
        cap = ft['OS/2'].sCapHeight
        def loop(s):
            return [[round(x*1000/cap),round(y*1000/cap)] for x,y in list(s.coords)[:-1]]
        for char in alphabet:
            name=cm.get(ord(char))
            if not name or char in out:continue
            glyph=gs[name]
            pen=Pen(gs)
            glyph.draw(pen)
            poly=Polygon()
            for ring in pen.paths:
                if len(ring)>=3:
                    poly=poly.symmetric_difference(Polygon(ring).buffer(0))
            polys=poly.geoms if poly.geom_type=='MultiPolygon' else [poly]
            forms=[]
            for p in polys:
                if p.area<cap*cap*.00021:continue
                p=orient(p.simplify(cap*.012, preserve_topology=True))
                forms.append([loop(p.exterior),*[loop(h) for h in p.interiors]])
            out[char]=[round(1000*glyph.width/cap),forms]
    return out
if __name__=='__main__':
    manrope=sorted(Path('node_modules/@fontsource-variable/manrope/files').glob('manrope-*-wght-normal.woff2'))
    barlow=sorted(Path('node_modules/@fontsource/barlow-condensed/files').glob('barlow-condensed-latin*-700-normal.woff'))
    assert manrope and barlow
    styles={'bold':signs(manrope,790),'book':signs(manrope,465),'narrow':signs(barlow)}
    for face,chars in styles.items():
        print(face,len(chars))
        assert 'A' in chars and 'Č' in chars and '5' in chars
    Path(__file__).with_suffix('.json').write_text(json.dumps(styles,ensure_ascii=False,separators=(',',':'))+'\n')

