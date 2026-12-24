"""Comprueba la nave mecánica: choques con las alas en todo el giro, engrane, juego, torreta, recorrido de montaje,
grabados, paredes y equilibrio, con la misma geometría del visor. Uso: python verificar.py   (necesita node y shapely)"""
import json, subprocess, sys, os, math
from shapely.geometry import Polygon, LineString
from shapely import affinity
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQ, '..', 'escorpion'))
from verificar_base import choque
D = os.path.join(AQ, 'src')
def construir(t, c, s):
    js = f"global.Comun=require('{D}/comun.js');const G=require('{D}/geometria.js');console.log(JSON.stringify(G.construir({{t:{t},c:{c},s:{s}}})))"
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
def girar(p, g, flecha=0, tor=0):
    a = math.radians(p['ala']*flecha if p.get('ala') else tor if p.get('torre') else 0)
    if not a: return p
    cx, cy = (g['XP'], p['ala']*g['RP']) if p.get('ala') else (g['XT'], 0); C, S = math.cos(a), math.sin(a); r = lambda v: [C*v[0]-S*v[1], S*v[0]+C*v[1], v[2]]
    M = p['M']; o = r([M['o'][0]-cx, M['o'][1]-cy, M['o'][2]]); q = dict(p); q['M'] = {'o': [o[0]+cx, o[1]+cy, o[2]], 'U': r(M['U']), 'V': r(M['V']), 'W': r(M['W'])}
    caja(q); return q
def caja(p):
    M = p['M']; h = p['te']/2; g3 = [[M['o'][e]+u*M['U'][e]+v*M['V'][e]+k*M['W'][e] for e in range(3)] for u, v in p['cont'] for k in (-h, h)]
    p['g3'] = g3; p['caja'] = [[f(x[e] for x in g3) for e in range(3)] for f in (min, max)]
def enxy(p):
    M = p['M']; return affinity.affine_transform(p['pol'], [M['U'][0], M['V'][0], M['U'][1], M['V'][1], M['o'][0], M['o'][1]])
def revisar(t, c, s, fino=False):
    g = construir(t, c, s); P = {p['cod']: p for p in g['piezas']}; mal = []; te = t - 1e-6; L = g['LEJOS']
    for p in P.values():
        p['te'] = p.get('esp', t) - 1e-6; p['pol'] = Polygon(p['cont'], p['agujeros']); caja(p)
        if not p['pol'].is_valid: mal.append(p['cod']+': contorno o huecos cruzados'); p['pol'] = p['pol'].buffer(0)
        if p['pol'].buffer(-.95*s).geom_type != 'Polygon': mal.append(f"{p['cod']}: cuello menor de {1.9*s:.1f} mm")
        for l in p['grab']:
            if not p['pol'].buffer(-.25).contains(LineString(l)): mal.append(f"{p['cod']}: grabado se sale {[round(v/s) for v in l[0]]}")
    papel = lambda x: x.get('papel')
    def toca(a, b, e=(0, 0, 0)):
        if papel(a) and papel(b): return 0
        if any(a['caja'][0][j]+e[j] >= b['caja'][1][j]-1e-6 or a['caja'][1][j]+e[j] <= b['caja'][0][j]+1e-6 for j in range(3)): return 0
        return choque(a, b, .29 if papel(a) or papel(b) else te, e)
    # 1. giro completo de las alas y de la torreta con todo montado
    fijas = [p for p in P.values() if not p.get('guia')]; alas = [p for p in fijas if p.get('ala')]; quietas = [p for p in fijas if not p.get('ala')]
    N = 220 if fino else 55; libre = 9; engr = 0
    for i in range(N+1):
        f = -g['ADEL'] + (g['ADEL']+g['ATRAS'])*i/N; m = [girar(p, g, f) for p in alas]
        for a in m:
            for b in quietas:
                r = toca(a, b)
                if r > .01: mal.append(f"giro: {a['cod']} choca con {b['cod']}")
            if fino and i % 4 == 0:
                for b in quietas:
                    if abs(a['M']['o'][2]-b['M']['o'][2]) < t*.6 and abs(b['M']['W'][2]) > .9: libre = min(libre, enxy(a).distance(enxy(b)))
        for a in m:
            for b in m:
                if a['ala'] > 0 > b['ala'] and abs(a['M']['o'][2]-b['M']['o'][2]) < .5:
                    x = enxy(a).intersection(enxy(b)).area
                    if x > 1e-4: mal.append(f"engrane: {a['cod']}-{b['cod']} se pisan {x:.3f} mm2 a {f:.1f} grados")
    for k in range(0, 360, 10):
        for a in [girar(p, g, 0, k) for p in fijas if p.get('torre')]:
            for b in quietas:
                if not b.get('torre') and toca(a, b) > .01: mal.append(f"torreta: {a['cod']} choca con {b['cod']}")
    # 2. montaje
    vivas = []; baja = lambda x: -L if x.get('base') else 0
    for n, ps in enumerate(g['pasos'], 1):
        vivas = [k for k in vivas if k not in ps.get('quita', [])]
        for k in ps['p']:
            a = P[k]; r0 = a['ruta'][0]; M = int(math.dist(r0, (0, 0, 0))/2)+1
            for i in range(M+1):
                e = [x*(1-i/M) for x in r0]
                for b in vivas:
                    r = toca(a, P[b], [e[0], e[1], e[2]+baja(a)-baja(P[b])])
                    if r > .01: mal.append(f"paso {n}: {k} choca con {b}")
            vivas.append(k)
        if ps.get('une'):
            for i in range(31):
                for a in vivas:
                    for b in vivas:
                        if P[a].get('base') and not P[b].get('base') and toca(P[a], P[b], [0, 0, -L*(1-i/30)]) > .01: mal.append(f"unión: {a} choca con {b}")
    if sorted(k for k in vivas if not P[k].get('guia')) != sorted(p['cod'] for p in fijas): mal.append('faltan piezas en los pasos')
    if fino:
        a1, a2 = enxy(P['A1']), P['A2']; rot = lambda d: affinity.rotate(enxy(a2), d, origin=(g['XP'], -g['RP']))
        j = [next(d/200 for d in range(400) if a1.intersection(rot(sg*d/200)).area > 1e-4) for sg in (1, -1)]
        print('juego angular del engrane ±', j, 'grados =', round(math.radians(sum(j))*26, 3), 'mm en el radio primitivo; separación mínima ala-casco', round(libre, 2), 'mm')
        # contacto: siempre hay un diente que empuja en ambos sentidos
        for f in range(-20, 36, 5):
            x, y = enxy(girar(P['A1'], g, f)), girar(P['A2'], g, f)
            for sg in (1, -1):
                if x.intersection(affinity.rotate(enxy(y), sg*.8, origin=(g['XP'], -g['RP']))).area < 1e-3: mal.append(f'engrane sin contacto a {f} grados')
        for nom, fl in (('adelante', -20), ('rectas', 0), ('atrás', 35)):
            ps = [girar(p, g, fl) for p in fijas if not p.get('base')]; A = sum(p['pol'].area for p in ps); cx = 0
            for p in ps: u, v = p['pol'].centroid.coords[0]; cx += p['pol'].area*(p['M']['o'][0]+u*p['M']['U'][0]+v*p['M']['V'][0])/A
            q = [x for p in ps for x in p['g3']]; print('alas', nom, '-> centro de masa x', round(cx, 1), 'ancho', round(max(x[1] for x in q)-min(x[1] for x in q)), 'largo', round(max(x[0] for x in q)-min(x[0] for x in q)), 'peso', round(A*t*6.5e-4), 'g')
        q = [x for p in fijas for x in p['g3']]; print(len(fijas), 'piezas; alto', round(max(x[2] for x in q)-min(x[2] for x in q)), 'peso total', round(sum(p['pol'].area for p in fijas)*t*6.5e-4), g['paredes'][:3])
    return sorted(set(mal))
def caso(k): return k, revisar(*k[:3], fino=k[3])
if __name__ == '__main__':
    from multiprocessing import Pool
    todos = [(t, c, s, False) for t in (2, 3, 4) for c in (.02, .3) for s in (.8, 1, 1.2)]
    casos = [(3, .1, 1, True)]+([] if '--rapido' in sys.argv else todos if '--todo' in sys.argv else todos); tot = 0
    with Pool() as pool:
        for k, m in pool.imap(caso, casos): tot += len(m); print('espesor, holgura, tamaño =', k[:3], 'OK' if not m else m[:40], flush=True)
    sys.exit(bool(tot))
