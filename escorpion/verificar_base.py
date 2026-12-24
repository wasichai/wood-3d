"""Prueba de choque entre dos placas planas de espesor t."""
import math
from shapely.geometry import LineString
from shapely import affinity
dot = lambda a, b: sum(x*y for x, y in zip(a, b))
def cruz(a, b): return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
def tramos(pol, p, d):
    L = 900; g = pol.intersection(LineString([(p[0]-d[0]*L, p[1]-d[1]*L), (p[0]+d[0]*L, p[1]+d[1]*L)]))
    return [sorted(((x-p[0])*d[0]+(y-p[1])*d[1]) for x, y in (h.coords[0], h.coords[-1]))
            for h in getattr(g, 'geoms', [g]) if h.geom_type == 'LineString' and not h.is_empty]
def choque(a, b, t, desp=(0, 0, 0)):
    """Mayor longitud común de dos placas, probando 5x5 capas de su espesor (0 = no se tocan)."""
    A, B = a['M'], b['M']; oa = [x+y for x, y in zip(A['o'], desp)]; ob = B['o']
    d = cruz(A['W'], B['W']); n2 = dot(d, d); capas = [k*t/4 for k in (-2, -1, 0, 1, 2)]
    if n2 < 1e-9:
        if abs(dot([x-y for x, y in zip(oa, ob)], A['W'])) >= t: return 0
        dif = [x-y for x, y in zip(oa, ob)]
        T = [dot(A['U'], B['U']), dot(A['V'], B['U']), dot(A['U'], B['V']), dot(A['V'], B['V']), dot(dif, B['U']), dot(dif, B['V'])]
        return math.sqrt(affinity.affine_transform(a['pol'], T).intersection(b['pol']).area)
    l = math.sqrt(n2); d = [x/l for x in d]; peor = 0
    for i in capas:
        for k in capas:
            ha, hb = dot(oa, A['W'])+i, dot(ob, B['W'])+k
            c1, c2 = cruz(B['W'], cruz(A['W'], B['W'])), cruz(cruz(A['W'], B['W']), A['W'])
            p = [(ha*x+hb*y)/n2 for x, y in zip(c1, c2)]
            loc = lambda M, o: ([dot([x-y for x, y in zip(p, o)], M[e]) for e in 'UV'], [dot(d, M[e]) for e in 'UV'])
            ta, tb = tramos(a['pol'], *loc(A, oa)), tramos(b['pol'], *loc(B, ob))
            for x in ta:
                for y in tb: peor = max(peor, min(x[1], y[1])-max(x[0], y[0]))
    return peor
