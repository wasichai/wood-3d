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
from verificar_base import choque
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
