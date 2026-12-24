"""Comprueba choques finales, recorrido de cada pieza, grabados, paredes y equilibrio con la geometría del visor.
Uso: python verificar.py   (necesita node y shapely)"""
import json, subprocess, sys, os, itertools, math
from shapely.geometry import Polygon, LineString
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'escorpion'))
from verificar_base import choque
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
def construir(t, c, s):
    js = f"global.Comun=require('{D}/comun.js');const G=require('{D}/geometria.js');console.log(JSON.stringify(G.construir({{t:{t},c:{c},s:{s}}})))"
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
def revisar(t, c, s):
    g = construir(t, c, s); P = {p['cod']: p for p in g['piezas']}; mal = []; te = t - 1e-6
    for p in P.values():
        p['pol'] = Polygon(p['cont'], p['agujeros']); M = p['M']
        g3 = [[M['o'][e]+u*M['U'][e]+v*M['V'][e]+h*M['W'][e] for e in range(3)] for u, v in p['cont'] for h in (-te/2, te/2)]
        p['g3'] = g3; p['caja'] = [[f(x[e] for x in g3) for e in range(3)] for f in (min, max)]
        if not p['pol'].is_valid: mal.append(p['cod']+': contorno o huecos cruzados'); p['pol'] = p['pol'].buffer(0)
        if p['pol'].buffer(-1.0*s).geom_type != 'Polygon': mal.append(f"{p['cod']}: cuello menor de {2*s:.1f} mm")
        for l in p['grab']:
            if not p['pol'].buffer(-.3).contains(LineString(l)): mal.append(f"{p['cod']}: grabado se sale {[round(v/s) for v in l[0]]}")
    def toca(a, b, e=(0, 0, 0)):
        if any(a['caja'][0][j]+e[j] >= b['caja'][1][j] or a['caja'][1][j]+e[j] <= b['caja'][0][j] for j in range(3)): return 0
        return choque(a, b, te, e)
    L = g['LEJOS']; vivas = []
    baja = lambda x: [0, 0, -L] if x.get('base') else [0, 0, 0]
    for n, ps in enumerate(g['pasos'], 1):
        vivas = [k for k in vivas if k not in ps.get('quita', [])]
        for k in ps['p']:
            a = P[k]; pts = a['ruta']+[[0, 0, 0]]; ba = baja(a)
            for p, q in zip(pts, pts[1:]):
                N = int(math.dist(p, q)/1.5)+1
                for i in range(N+1):
                    e = [x+(y-x)*i/N for x, y in zip(p, q)]
                    for b in vivas:
                        r = toca(a, P[b], [e[j]+ba[j]-baja(P[b])[j] for j in range(3)])
                        if r > .01: mal.append(f"paso {n}: {k} choca con {b}: {r:.1f} a {[round(x) for x in e]}")
            vivas.append(k)
        if ps.get('une'):
            for i in range(41):
                e = [0, 0, -L*(1-i/40)]
                for a in vivas:
                    if P[a].get('base'):
                        for b in vivas:
                            if not P[b].get('base'):
                                r = toca(P[a], P[b], e)
                                if r > .01: mal.append(f"unión: {a} choca con {b}: {r:.1f}")
    if sorted(vivas) != sorted(k for k in P if not P[k].get('guia')): mal.append('faltan piezas en los pasos')
    if (t, c, s) == (3, .1, 1):
        ar = {k: p['pol'].area for k, p in P.items() if not p.get('guia')}
        def cm(ks):
            A = sum(ar[k] for k in ks); r = [0, 0, 0]
            for k in ks:
                u, v = P[k]['pol'].centroid.coords[0]
                for e in range(3): r[e] += ar[k]*(P[k]['M']['o'][e]+u*P[k]['M']['U'][e]+v*P[k]['M']['V'][e])/A
            return A, [round(x, 1) for x in r]
        A, nave = cm([k for k in ar if not P[k].get('base')]); T, todo = cm(list(ar))
        q = [x for p in P.values() if not p.get('guia') for x in p['g3']]
        print(len(ar), 'piezas +', len(P)-len(ar), 'guías; nave', round(A*3*6.5e-4), 'g; con base', round(T*3*6.5e-4), 'g; centro de masa nave', nave, 'total', todo)
        print('medidas', [round(max(x[e] for x in q)-min(x[e] for x in q)) for e in range(3)], 'paredes', g['paredes'][:3])
    return sorted(set(mal))
def caso(k): return k, revisar(*k)
if __name__ == '__main__':
    from multiprocessing import Pool
    casos = [(3, .1, 1)]+([] if '--rapido' in sys.argv else [(t, c, s) for t in (2, 3, 4) for c in (.02, .3) for s in (.8, 1, 1.2)])
    tot = 0
    with Pool() as pool:
        for k, m in pool.imap(caso, casos): tot += len(m); print('espesor, holgura, tamaño =', k, 'OK' if not m else m[:25], flush=True)
    sys.exit(bool(tot))
