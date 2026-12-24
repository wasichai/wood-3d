"""Comprueba la geometría real (la misma del visor): choques en el montaje final, choques durante
el recorrido de entrada de cada pieza, paredes, grabados y equilibrio.
Uso: python verificar.py   (necesita node y shapely)"""
import json, subprocess, sys, os, itertools, math
from shapely.geometry import Polygon, LineString, Point
from shapely import affinity
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
def construir(t, c, s):
    js = f"const G=require('{D}/geometria.js');console.log(JSON.stringify(G.construir({{t:{t},c:{c},s:{s}}})))"
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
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
def revisar(t, c, s, recorrido=True):
    g = construir(t, c, s); P = g['piezas']; mal = []
    for p in P:
        p['pol'] = Polygon(p['cont'], p['agujeros'])
        M = p['M']; g3 = [[M['o'][e]+u*M['U'][e]+v*M['V'][e]+h*M['W'][e] for e in range(3)] for u, v in p['cont'] for h in (-t/2, t/2)]
        p['caja'] = [[min(x[e] for x in g3) for e in range(3)], [max(x[e] for x in g3) for e in range(3)]]
        if not p['pol'].is_valid: mal.append(f"{p['cod']}: contorno cruzado")
        q = p['pol'].buffer(-min(1.2*s, 1.2))
        if q.geom_type != 'Polygon': mal.append(f"{p['cod']}: cuello menor de {2*min(1.2*s,1.2):.1f} mm")
        for l in p['grab']:
            if not p['pol'].buffer(-.3).contains(LineString(l)): mal.append(f"{p['cod']}: grabado se sale en {[round(v/s,1) for v in l[0]]}")
    for a, b in itertools.combinations(P, 2):
        if any(a['caja'][0][j] > b['caja'][1][j] or a['caja'][1][j] < b['caja'][0][j] for j in range(3)): continue
        v = choque(a, b, t)
        if v > .01: mal.append(f"choque final {a['cod']}-{b['cod']}: {v:.2f}")
    if recorrido:
        for i, a in enumerate(P[1:], 1):
            peor = {}; pts = a['ruta']+[[0, 0, 0]]
            for p, q in zip(pts, pts[1:]):
                n = max(2, int(math.dist(p, q)/1.5))
                for k in range(n):
                    e = [x+(y-x)*k/n for x, y in zip(p, q)]
                    for b in P[:i]:
                        if any(a['caja'][0][j]+e[j] > b['caja'][1][j] or a['caja'][1][j]+e[j] < b['caja'][0][j] for j in range(3)): continue
                        v = choque(a, b, t, e)
                        if v > .01 and v > peor.get(b['cod'], (0,))[0]: peor[b['cod']] = (v, [round(x) for x in e])
            for b, (v, k) in peor.items(): mal.append(f"entrada de {a['cod']} choca con {b}: {v:.2f} en {k}")
    if (t, c, s) == (3, .1, 1):
        ar = sum(p['pol'].area for p in P); cm = [0, 0, 0]
        for p in P:
            u, v = p['pol'].centroid.coords[0]
            for e in range(3): cm[e] += p['pol'].area*(p['M']['o'][e]+u*p['M']['U'][e]+v*p['M']['V'][e])/ar
        pts = [[p['M']['o'][e]+u*p['M']['U'][e]+v*p['M']['V'][e] for e in range(3)] for p in P for u, v in p['cont']]
        print(len(P), 'piezas; área', round(ar), 'mm²; peso aprox.', round(ar*3*6.5e-4), 'g; centro de masa', [round(x, 1) for x in cm])
        print('medidas', [round(max(q[e] for q in pts)-min(q[e] for q in pts)) for e in range(3)], 'min', [round(min(q[e] for q in pts), 1) for e in range(3)])
        print('paredes', g['paredes'])
    return mal
def caso(k): return k, revisar(*k)
if __name__ == '__main__':
    from multiprocessing import Pool
    casos = [(3, .1, 1)]+[(t, c, s) for t in (2, 3, 4) for c in (.02, .3) for s in (.8, 1, 1.4)]
    tot = 0
    with Pool() as pool:
        for k, m in pool.imap(caso, casos): tot += len(m); print('espesor, holgura, tamaño =', k, 'OK' if not m else m, flush=True)
    sys.exit(bool(tot))
