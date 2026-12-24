/* Nave en capas: geometría paramétrica en mm.
   X hacia la proa, Y hacia babor (izquierda), Z arriba; z = 0 es la cara inferior de L1.
   Las siluetas escalan con s. Las alturas salen de contar capas, así que dependen solo del espesor t. */
const Nave = (() => {
  const {circulo, espejo, rect, mas, suave, paralela, texto, cruz} = Comun;
  const HOJA = [600, 400];
  const PLANO = {L1:[1, 490, 242, 270], L2:[0, 370, 228, 90], L3:[1, 374, 148, 90], L4:[0, 196, 312, 150], L5:[1, 158, 178, 0], L6:[0, 158, 166, 0], L7:[1, 188, 332, 150], L8:[0, 236, 54, 180], L9:[1, 524, 128, 90], L10:[0, 30, 260, 270], K1:[0, 322, 376, 0], K2:[0, 424, 232, 90], V1:[1, 572, 98, 90], V2:[1, 380, 368, 135], V3:[0, 454, 270, 90], V4:[0, 526, 92, 90], V5:[0, 346, 344, 180], V6:[0, 496, 100, 90], V7:[1, 20, 94, 90], V8:[1, 328, 272, 90], F1:[1, 472, 326, 240], F2:[1, 430, 326, 0], F3:[1, 414, 410, 315], F4:[1, 588, 196, 315], T1:[0, 314, 128, 90], T2:[0, 462, 158, 90], T3:[1, 538, 328, 0], T4:[1, 568, 156, 90], B1:[1, 268, 94, 30], B2:[0, 448, 102, 60], M1:[1, 460, 116, 180], M2:[1, 40, 376, 180], G1:[0, 28, 8, 0], G2:[0, 292, 116, 90]}/*__PLANO__*/;                   // cod: [hoja, x, y, giro] a 100 %

  // ---------- medidas de diseño a 100 % ----------
  const XF = [-92, -52], YF = 15;                  // ranura de las aletas del casco
  const XG = [-72, -32], YV = 112;                 // ranura de las aletas de las vainas y eje de la vaina
  const XM = -38, MA = 18, MB = 12;                // mástil: centro y medias lengüetas en X e Y
  const XR = -140, YT = 26;                        // plano de popa y eje de las toberas
  const ALTO = 92;                                 // mástil visible
  const CAPAS = [                                  // medias siluetas de proa a popa
    [[70,0],[58,14],[-20,22],[-100,22],[-112,10],[-112,0]],
    [[98,0],[84,16],[20,30],[-30,34],[-112,34],[-124,20],[-124,0]],
    [[124,0],[110,13],[50,24],[10,44],[-58,50],[-96,50],[-108,58],[-128,56],[-140,47],[-140,0]],
    [[150,0],[138,10],[84,20],[40,40],[6,56],[-86,60],[-98,70],[-124,66],[-140,49],[-140,0]],
    [[170,0],[152,9],[96,20],[52,38],[20,64],[-12,97],[-12,127],[-40,162],[-96,170],[-86,127],[-94,97],[-112,74],[-128,62],[-140,49],[-140,0]],
    [[142,0],[126,9],[80,18],[44,34],[12,58],[-20,97],[-20,127],[-46,152],[-84,157],[-80,127],[-86,97],[-106,68],[-126,58],[-140,48],[-140,0]],
    [[116,0],[103,9],[62,18],[30,34],[-8,50],[-68,55],[-80,63],[-118,61],[-140,47],[-140,0]],
    [[94,0],[81,10],[40,20],[4,34],[-60,38],[-76,46],[-122,46],[-140,42],[-140,0]],
    [[74,0],[62,10],[26,19],[-6,28],[-92,30],[-114,22],[-120,12],[-120,0]],
    [[30,0],[18,12],[-14,22],[-98,22],[-108,12],[-108,0]],
  ];
  const VAINA = {                                  // medias siluetas alrededor del eje de la vaina
    inf1: [[24,0],[14,9],[-30,14.5],[-78,14.5],[-92,7],[-92,0]],
    inf2: [[4,0],[-6,7],[-26,10.5],[-78,10.5],[-86,5],[-86,0]],
    canon: [[18,0],[18,4],[72,4],[72,10.6],[59,10.6],[59,9.4],[13,9.4],[7,15.5],[-76,15.5],[-98,9],[-98,0]],
    sup1: [[32,0],[21,8],[-22,13],[-76,13],[-90,6],[-90,0]],
    sup2: [[8,0],[-2,6],[-24,9.5],[-77,9.5],[-84,5],[-84,0]],
  };

  function construir({t = 3, c = .1, s = 1} = {}) {
    const w = t + c, P = {}, orden = [];
    const E = l => l.map(p => [p[0]*s, p[1]*s]), EE = l => l.map(E);
    const cod = (x, u, v, h = 4.5) => texto(x, u*s, v*s, h*s);
    const add = (cd, o) => { P[cd] = {cod: cd, agujeros: [], grab: [], ...o}; P[cd].M.W = cruz(P[cd].M.U, P[cd].M.V); orden.push(cd); };
    const PLANA = z => ({o: [0,0,z], U: [1,0,0], V: [0,1,0]});
    const ran = (xs, y) => rect(xs[0]*s - c/2, y*s - w/2, xs[1]*s + c/2, y*s + w/2);
    const cm = XM*s;

    // ---------- casco: L1 a L10 ----------
    CAPAS.forEach((h, i) => {
      const n = i + 1, alas = n === 5 || n === 6; let m = E(h);
      if (n >= 4 && n <= 7) {                      // popa con el hueco cuadrado de las toberas (4 capas x 4 espesores)
        const y0 = YT*s - 2*t, y1 = YT*s + 2*t, xr = XR*s, L = xr - 2*t; m = m.slice(0, -1);
        const esp = (yc) => [[xr, yc + 2.5*s], [L, yc + 2.5*s], [L, yc - 2.5*s], [xr, yc - 2.5*s]];   // espiga que sostiene los marcos
        if (alas) m = m.concat(esp(y1 + 5.5*s));
        m = m.concat([[xr, y1], [xr + 34*s, y1], [xr + 34*s, y0], [xr, y0]]);
        if (alas) m = m.concat(esp(y0 - 5.5*s));
        m.push([xr, 0]);
      }
      const ag = [ran(XF, YF), ran(XF, -YF)], g = [];
      if (n <= 3) ag.push(mas(cm, 0, MA*s + c/2, MB*s + c/2, w));
      if (alas) ag.push(ran(XG, YV), ran(XG, -YV));
      const par = l => { ag.push(E(l), E(l.map(p => [p[0], -p[1]]).reverse())); };
      if (n === 6) for (let k = 0; k < 4; k++) par([[-38-8*k,70],[-34.5-8*k,70],[-41.5-8*k+4,90],[-45-8*k+4,90]]);  // rejillas del ala
      if (n === 7) for (let k = 0; k < 5; k++) par([[-14-9*k,41.5],[-10.5-9*k,41.5],[-14.5-9*k,46.8],[-18-9*k,46.8]]); // rejillas del lomo
      if (n === 9) par([[34,2.5],[60,2.5],[56,5.6],[34,11.6]]);                                                    // parabrisas
      if (n === 10) par([[3,3],[-6,12.5],[-34,14],[-40,3]]);                                                       // claraboya
      const inset = (a, b, d = 3.6) => { const l = paralela(h, -d).slice(a, b); g.push(l, l.map(p => [p[0], -p[1]])); };
      if (n > 1) inset(1, h.length - (n >= 3 && n <= 8 ? 2 : 1), n === 7 ? 2 : 3.6);
      if (alas) for (const m2 of [1,-1]) g.push([[-32,m2*131],[-50,m2*143]], [[-52,m2*131],[-72,m2*143]]);
      if (n === 5) for (const m2 of [1,-1]) g.push([[150,m2*3],[120,m2*6]]);
      const cx = n === 10 ? -101 : n === 9 ? 18 : 30;
      add('L'+n, {nombre: `Capa ${n} del casco` + (alas ? ', con alas' : ''), tono: n % 2 ? 'oscuro' : 'claro', cont: espejo(m), agujeros: ag,
        grab: EE(g).concat(cod('L'+n, cx, 0, n === 10 ? 4 : 5)), M: PLANA((n-.5)*t), ruta: [[0,0,70*s]], sep: [0,0,(n-5.5)*13]});
    });

    // ---------- vainas de las alas, cañones dobles ----------
    const vaina = (cs, h, idx, tono, nombre, abajo) => cs.forEach((cd, j) => {
      const m = j ? -1 : 1;
      add(cd, {nombre: `${nombre} ${j ? 'derecha' : 'izquierda'}`, tono, cont: espejo(E(h)), agujeros: [ran(XG, 0)],
        grab: (h === VAINA.canon ? [] : EE([1,-1].map(k => [[-28,k*(h[3][1]-2.6)],[-76,k*(h[3][1]-2.6)]]))).concat(cod(cd, -20, 0, 4)),
        M: {o: [0, m*YV*s, (idx+.5)*t], U: [1,0,0], V: [0,1,0]}, ruta: [[0,0,(abajo ? -50 : 50)*s]], sep: [0,0,(idx-4.5)*13]});
    });
    vaina(['K1','K2'], VAINA.canon, 6, 'claro', 'Cañón doble, vaina');
    vaina(['V1','V2'], VAINA.sup1, 7, 'oscuro', 'Tapa de vaina');
    vaina(['V3','V4'], VAINA.sup2, 8, 'claro', 'Cresta de vaina');
    vaina(['V5','V6'], VAINA.inf1, 3, 'claro', 'Vientre de vaina', 1);
    vaina(['V7','V8'], VAINA.inf2, 2, 'oscuro', 'Quilla de vaina', 1);

    // ---------- aletas de guadaña: hoja arriba, llave abajo. v = 0 es el hombro ----------
    const aleta = (cs, xs, y, zh, n, hoja, linea, tono, nombre) => cs.forEach((cd, j) => {
      const m = j ? -1 : 1, U = m > 0 ? [-1,0,0] : [1,0,0], f = p => [m > 0 ? -p[0] : p[0], p[1]];   // el grabado queda hacia fuera
      const pts = E(hoja).concat([[xs[0]*s, 0], [xs[0]*s, -n*t+.2], [xs[1]*s, -n*t+.2], [xs[1]*s, 0]]);
      add(cd, {nombre: `${nombre} ${j ? 'derecha' : 'izquierda'}`, tono, cont: pts.map(f),
        grab: [E(linea).map(f)].concat(texto(cd, f([(xs[0]+xs[1])/2*s,0])[0], -n*t*.5, 4.5*s)),
        M: {o: [0, m*y*s, zh], U, V: [0,0,1]}, ruta: [[0,0,(n*t + 25*s)]], sep: [0,0,(n > 8 ? 9 : 8)*13]});
    });
    const hojaG = suave([[-34,0],[-58,17],[-88,44],[-124,64],[-172,58]]).concat(suave([[-172,58],[-134,50],[-112,35],[-103,17],[-102,0]]).slice(1));
    aleta(['F1','F2'], XF, YF, 10*t, 10, hojaG, suave([[-58,11],[-86,34],[-118,53],[-148,56]], 6), 'oscuro', 'Aleta guadaña');
    const hojaP = suave([[-26,0],[-44,12],[-64,30],[-88,42],[-120,38]]).concat(suave([[-120,38],[-96,33],[-84,22],[-79,10],[-78,0]]).slice(1));
    aleta(['F3','F4'], XG, YV, 9*t, 7, hojaP, suave([[-44,7],[-64,23],[-84,34],[-102,37]], 6), 'oscuro', 'Aleta de vaina');

    // ---------- toberas: marcos cuadrados huecos en el plano YZ ----------
    const marco = (cs, a, b, x, tono, nombre) => cs.forEach((cd, j) => {
      const m = j ? -1 : 1, A = 2*t + a*s, B = 2*t + b*s, k = 4.5*s, q = 2*t + 5.5*s, r = 2.5*s + c/2, z = t + c/2;
      add(cd, {nombre: `${nombre} ${j ? 'derecho' : 'izquierdo'}`, tono, cont: [[A-k,-B],[A,-B+k],[A,B-k],[A-k,B],[-A+k,B],[-A,B-k],[-A,-B+k],[-A+k,-B]],
        agujeros: [rect(-2*t,-2*t,2*t,2*t), rect(q-r,-z,q+r,z), rect(-q-r,-z,-q+r,z)], grab: texto(cd, 0, 2*t + b*s/2, 3*s),
        M: {o: [x, m*YT*s, 5*t], U: [0,-1,0], V: [0,0,1]}, ruta: [[-45*s,0,0]], sep: [-24 - (cs[0] === 'T3' ? 20 : 0),0,0]});
    });
    marco(['T1','T2'], 13.4, 7.5, XR*s - t/2, 'claro', 'Marco interior de tobera');
    marco(['T3','T4'], 11.8, 5.6, XR*s - t*1.5, 'oscuro', 'Marco exterior de tobera');

    // ---------- base y mástil en cruz ----------
    const H = ALTO*s, zb = -H;                     // cara superior de B2
    const base = (cd, h, z, tono, nombre) => add(cd, {nombre, tono, cont: espejo(E(h)).map(p => [p[0]+cm, p[1]]), agujeros: [mas(cm, 0, MA*s + c/2, MA*s + c/2, w)],
      grab: [1,-1].map(m => paralela(h, -4).slice(1,-1).map(p => [p[0]*s+cm, m*p[1]*s])).concat(texto(cd, cm + 30*s, 0, 4.5*s)),
      M: PLANA(z), ruta: [[0,0,45*s]], sep: [0,0,z < zb - t ? -112 : -100], base: 1});
    base('B1', [[96,0],[80,30],[44,52],[-44,52],[-80,30],[-96,0]], zb - 1.5*t, 'oscuro', 'Base inferior');
    base('B2', [[70,0],[58,22],[32,36],[-32,36],[-58,22],[-70,0]], zb - .5*t, 'claro', 'Base superior');
    const mastil = (cd, l, sube, U, nombre) => {   // u horizontal, v desde la cara de B2
      const med = [[l*s, H+3*t-.2],[l*s,H],[(l+6)*s,H],[12*s,H*.72],[11*s,H*.36],[32*s,0],[MA*s,0],[MA*s,-2*t]], h = w/2, zc = H*.5;
      const d = med.concat(sube ? [[-MA*s,-2*t]] : [[h,-2*t],[h,zc+c/2],[-h,zc+c/2],[-h,-2*t]]);
      const iz = med.slice().reverse().map(p => [-p[0],p[1]]).slice(sube ? 1 : 0);
      const cont = d.concat(iz).concat(sube ? [[-h,H+3*t-.2],[-h,zc-c/2],[h,zc-c/2],[h,H+3*t-.2]] : []);
      add(cd, {nombre, tono: 'oscuro', cont, grab: [[[-16*s,8*s],[-8.5*s,22*s]],[[16*s,8*s],[8.5*s,22*s]]].concat(texto(cd, 0, H*(sube ? .3 : .7), 4.5*s)),
        M: {o: [cm,0,zb], U, V: [0,0,1]}, ruta: [[0,0,(sube ? 40 : 70)*s]], sep: [0,0,-70], base: 1});
    };
    mastil('M1', MA, 1, [1,0,0], 'Mástil a lo largo');
    mastil('M2', MB, 0, [0,1,0], 'Mástil a lo ancho');

    // ---------- guías de montaje: herramienta reutilizable, no quedan en la nave ----------
    ['G1','G2'].forEach((cd, j) => add(cd, {nombre: `Guía de montaje ${j+1}`, tono: 'claro', guia: 1,
      cont: [[-20*s,0],[20*s,0],[20*s,10*t+18*s],[14*s,10*t+24*s],[-14*s,10*t+24*s],[-20*s,10*t+18*s]], grab: texto(cd, 0, 10*t + 13*s, 5*s),
      M: {o: [(XF[0]+XF[1])/2*s, (j ? -1 : 1)*YF*s, 0], U: [1,0,0], V: [0,0,1]}, ruta: [[0,0,60*s]], sep: [0,0,0]}));

    // ---------- pasos ----------
    const L = i => ({p: ['L'+i], txt: ['Primera capa, plana sobre la mesa, encajada en las guías','Baja por las guías','Baja por las guías; el hueco en cruz es para el mástil','Cierra el hueco del mástil y abre las toberas','Capa de alas: revisa que las espigas miren a popa','Segunda capa de alas; las rejillas dejan ver L5','Baja por las guías; termina el hueco de las toberas','Techa las toberas','Parabrisas hacia la proa','Techo; prensa todo el casco con peso'][i-1]});
    const pasos = [{p: ['G1','G2'], txt: 'Guías de pie sobre la mesa, sin pegamento'}, ...[1,2,3,4,5,6,7,8,9,10].map(L),
      {p: ['F1','F2'], quita: ['G1','G2'], txt: 'Saca las guías y mete las aletas desde arriba'},
      {p: ['K1','K2'], txt: 'Sobre las alas, con los tubos hacia la proa. Alinea con las guías'}, {p: ['V1','V2'], txt: 'Encima de los cañones'}, {p: ['V3','V4'], txt: 'Encima de las tapas'},
      {p: ['V5','V6'], txt: 'Por debajo de las alas'}, {p: ['V7','V8'], txt: 'Por debajo de V5 y V6'}, {p: ['F3','F4'], txt: 'Desde arriba; atraviesan las 7 capas de cada vaina'},
      {p: ['T1','T2'], txt: 'Desde popa, sobre las espigas de L5 y L6'}, {p: ['T3','T4'], txt: 'Desde popa, hasta el fondo de las espigas'},
      {p: ['B1'], txt: 'Aparte de la nave, sobre la mesa'}, {p: ['B2'], txt: 'Encima de B1, con las cruces alineadas'}, {p: ['M1'], txt: 'Desde arriba, con su ranura hacia arriba'}, {p: ['M2'], txt: 'Desde arriba, cruzada sobre M1'},
      {p: [], une: 1, txt: 'Baja la nave sobre el mástil, sin pegamento'}];
    const piezas = orden.map(k => P[k]);
    const paredes = [['Tubos de los cañones',5.4*s],['Marco exterior junto a la espiga',3.8*s-c/2],['Barrotes de rejilla',4.5*s],['Pared entre tobera y espiga del marco',3*s-c/2],['Quilla de vaina junto a la aleta',10.5*s-w/2],['Popa entre las dos toberas',2*(YT*s-2*t)]].sort((a,b) => a[1]-b[1]);
    return {piezas, pasos, paredes, t, c, s, w, suelo: zb - 2*t, LEJOS: 95*s};
  }
  const enHoja = (p, s) => { const [, x, y, g] = PLANO[p.cod], a = g*Math.PI/180, C = Math.cos(a), S = Math.sin(a); return q => [x*s+q[0]*C-q[1]*S, y*s+q[0]*S+q[1]*C]; };
  function hojas(m) {
    const o = [];
    m.piezas.forEach(p => { const i = PLANO[p.cod][0], h = o[i] = o[i] || {n: i+1, tono: p.tono, piezas: [], X: 0, Y: 0}, f = enHoja(p, m.s); h.piezas.push(p);
      p.cont.forEach(q => { const [x,y] = f(q); h.X = Math.max(h.X,x); h.Y = Math.max(h.Y,y); }); });
    return o.map(h => ({...h, W: Math.max(HOJA[0], Math.ceil(h.X+6)), H: Math.max(HOJA[1], Math.ceil(h.Y+6)), cabe: h.X <= HOJA[0]-3 && h.Y <= HOJA[1]-3}));
  }
  return {construir, hojas, enHoja, HOJA};
})();
if (typeof module !== 'undefined') module.exports = Nave;
