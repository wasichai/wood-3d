/* Escorpión de triplay: geometría paramétrica en mm.
   Marco global: X hacia la cabeza, Y lateral, Z arriba, suelo en z = 0.
   Cada pieza es un contorno plano (u,v) más una base {o,U,V,W}; el plano 2D y la
   vista 3D salen de los mismos puntos. */
const Escorpion = (() => {
  const HOJA = [440, 320];
  const ZH = 46;                                   // altura del plano de la cabeza
  const YAW = 40 * Math.PI / 180;                  // apertura de los brazos
  const Q = [80, 19];                              // fondo de la ranura cabeza-brazo
  const V_GARRA = 5, U_MUN = 62;                   // plano y fondo de la ranura de la garra

  // Acomodo en la hoja a 100 %: [x, y, giro en grados] del origen de cada pieza
  const PLANO = {E1:[176, 147, 90], P1:[170, 180, 0], P2:[132, 97, 255], P3:[116, 218, 75], P4:[191, 98, 270], C1:[155, 52, 270], C2:[325, 62, 60], C3:[237, 250, 60], C4:[337, 12, 60], C5:[315, 231, 90], C6:[-30, 143, 270], T1:[144, 67, 180], B1:[15, 197, 270], B2:[155, 285, 180], G1:[299, 154, 225], G2:[236, 298, 270], A1:[25, 292, 90], A2:[84, 159, 330], A3:[169, 130, 90], A4:[211, 207, 180], A5:[331, 21, 90], A6:[272, 181, 180], A7:[156, 41, 90]};

  // ---------- utilidades 2D ----------
  const lerp = (a, b, k) => a + (b - a) * k;
  const interp = (tab, x) => {                     // tabla [x,valor] con x creciente
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (x <= tab[i][0])
      return lerp(tab[i-1][1], tab[i][1], (x - tab[i-1][0]) / (tab[i][0] - tab[i-1][0]));
    return tab[tab.length-1][1];
  };
  // Polígono con esquinas redondeadas: cada punto es [x, y, radio opcional]
  function redondear(pts, n = 5) {
    const out = [];
    pts.forEach((p, i) => {
      const r = p[2] || 0, a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
      if (!r) { out.push([p[0], p[1]]); return; }
      const la = Math.hypot(a[0]-p[0], a[1]-p[1]), lb = Math.hypot(b[0]-p[0], b[1]-p[1]);
      const d = Math.min(r, la * .48, lb * .48);
      const A = [p[0]+(a[0]-p[0])*d/la, p[1]+(a[1]-p[1])*d/la], B = [p[0]+(b[0]-p[0])*d/lb, p[1]+(b[1]-p[1])*d/lb];
      for (let k = 0; k <= n; k++) {
        const t = k / n, m = 1 - t;
        out.push([m*m*A[0]+2*m*t*p[0]+t*t*B[0], m*m*A[1]+2*m*t*p[1]+t*t*B[1]]);
      }
    });
    return out;
  }
  const espejo = media => media.concat(media.slice().reverse().filter(p => p[0] !== 0).map(p => [-p[0], p[1], p[2]]));
  const circulo = (x, y, r, n = 28) => Array.from({length: n}, (_, i) => [x + r*Math.cos(i*2*Math.PI/n), y + r*Math.sin(i*2*Math.PI/n)]);

  // Abre una ranura en el contorno. (bx,by) = centro del fondo; (dx,dy) = hacia la boca.
  function ranura(poly, bx, by, dx, dy, ancho) {
    const nx = -dy, ny = dx, h = ancho / 2, N = poly.length;
    const rayo = (ox, oy) => {
      let mejor = null;
      for (let i = 0; i < N; i++) {
        const a = poly[i], b = poly[(i+1)%N], ex = b[0]-a[0], ey = b[1]-a[1], den = dx*ey - dy*ex;
        if (Math.abs(den) < 1e-12) continue;
        const t = ((a[0]-ox)*ey - (a[1]-oy)*ex) / den, k = ((a[0]-ox)*dy - (a[1]-oy)*dx) / den;
        if (t > 1e-6 && k >= -1e-9 && k <= 1+1e-9 && (!mejor || t < mejor.t)) mejor = {t, i, k, p: [ox+dx*t, oy+dy*t]};
      }
      if (!mejor) throw new Error('ranura fuera de la pieza');
      return mejor;
    };
    let c1 = [bx+nx*h, by+ny*h], c2 = [bx-nx*h, by-ny*h], r1 = rayo(...c1), r2 = rayo(...c2);
    const tramo = (a, b) => {                      // vértices entre dos impactos, avanzando
      const v = []; let i = a.i;
      if (a.i === b.i && b.k >= a.k) return v;
      do { i = (i+1) % N; v.push(poly[i]); } while (i !== b.i);
      return v;
    };
    const largo = l => l.reduce((s, p, i) => i ? s + Math.hypot(p[0]-l[i-1][0], p[1]-l[i-1][1]) : 0, 0);
    if (largo([r1.p, ...tramo(r1, r2), r2.p]) > largo([r2.p, ...tramo(r2, r1), r1.p])) { [r1, r2] = [r2, r1]; [c1, c2] = [c2, c1]; }
    return [r1.p, c1, c2, r2.p, ...tramo(r2, r1)].filter((p, i, l) => { const q = l[(i+1)%l.length]; return Math.hypot(p[0]-q[0], p[1]-q[1]) > 1e-4; });
  }

  // Letra de un solo trazo (rejilla 4 x 6) para que el láser grabe líneas, no rellenos
  const LETRAS = {
    E:[[4,0,0,0,0,6,4,6],[0,3,3,3]], P:[[0,0,0,6,4,6,4,3,0,3]], C:[[4,1,3,0,1,0,0,1,0,5,1,6,3,6,4,5]],
    A:[[0,0,2,6,4,0],[1,2,3,2]], T:[[2,0,2,6],[0,6,4,6]], B:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3],[3,3,4,2,4,1,3,0,0,0]],
    G:[[4,5,3,6,1,6,0,5,0,1,1,0,3,0,4,1,4,3,2,3]],
    1:[[1,5,2,6,2,0],[1,0,3,0]], 2:[[0,5,1,6,3,6,4,5,4,4,0,0,4,0]], 3:[[0,6,4,6,2,3.5,4,2,4,1,3,0,1,0,0,1]],
    4:[[3,0,3,6,0,2,4,2]], 5:[[4,6,0,6,0,3.4,3,3.4,4,2.4,4,1,3,0,0,0]], 6:[[4,6,1,5,0,3,0,1,1,0,3,0,4,1,4,2,3,3,0,3]],
    7:[[0,6,4,6,1,0]]
  };
  function texto(s, cx, cy, h) {
    const k = h/6, an = (s.length*5.4 - 1.4) * k, out = [];
    [...s].forEach((ch, i) => LETRAS[ch].forEach(l => {
      const p = []; for (let j = 0; j < l.length; j += 2) p.push([cx - an/2 + (i*5.4 + l[j])*k, cy - h/2 + l[j+1]*k]);
      out.push(p);
    }));
    return out;
  }

  // ---------- perfil del cuerpo y de la cola (a 100 %) ----------
  const ARRIBA = [[-62,55.5],[-51,57.5],[-41,60],[-19,63],[3,64.5],[25,63.5],[46,60],[60,56.5],[73,54]];
  const ABAJO  = [[-62,35.5],[-51,34.5],[-41,33],[-19,31],[3,30],[25,31],[46,33.5],[60,36],[73,38]];
  const EJE = [[-40,46],[-62,45.5],[-92,50],[-119,70],[-131,102],[-120,134],[-93,153],[-62,157],[-36,147],[-20,130],[-13,110]];
  const cola = (() => {
    const p = [];
    for (let i = 1; i < EJE.length - 1; i++) {
      const a = EJE[i-1], b = EJE[i], c = EJE[i+1], d = EJE[i+2] || [2*c[0]-b[0]+3, 2*c[1]-b[1]];
      for (let k = 0; k < 24; k++) {
        const t = k/24, f = j => .5*(2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);
        p.push([f(0), f(1)]);
      }
    }
    p.push(EJE[EJE.length-1]);
    const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i-1] + Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1]));
    const en = s => {
      let i = 1; while (i < L.length-1 && L[i] < s) i++;
      const k = (s-L[i-1])/(L[i]-L[i-1]), g = j => {
        const a = p[Math.max(0,j-1)], b = p[Math.min(p.length-1,j+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]); return [(b[0]-a[0])/l, (b[1]-a[1])/l]; };
      const A = g(i-1), B = g(i), T = [lerp(A[0],B[0],k), lerp(A[1],B[1],k)], l = Math.hypot(...T);
      return {p: [lerp(p[i-1][0],p[i][0],k), lerp(p[i-1][1],p[i][1],k)], T: [T[0]/l, T[1]/l]};
    };
    return {total: L[L.length-1], en};
  })();
  const S_AN = Array.from({length: 7}, (_, i) => 15 + i*26.5);          // posición de los 7 anillos
  const S_BULBO = S_AN[6] + 26, LT = cola.total;
  const anchoCola = s => {
    if (s <= S_AN[6]) {
      const base = lerp(20, 14.5, s / S_AN[6]);
      if (s < S_AN[0]) return base;
      const f = ((s - S_AN[0]) / 26.5) % 1; return base * (1 + .2 * Math.sin(Math.PI*f)**2);
    }
    return interp([[S_AN[6],14.5],[S_AN[6]+9,16],[S_AN[6]+16,22],[S_BULBO,24.5],[S_BULBO+9,21],[S_BULBO+17,12],[S_BULBO+26,7.5],[LT,2.4]], s);
  };

  const X_COST = [46, 25, 3, -19, -41, -51.5], AN_COST = [27, 32, 35, 34, 30, 25];
  const X_PATA = [36, 14, -8, -30];
  const PATAS = [{k:57,kz:66,f:82},{k:63,kz:71,f:91},{k:65,kz:75,f:96},{k:60,kz:70,f:89}];

  // ---------- construcción ----------
  function construir({t = 3, c = .1, s = 1} = {}) {
    const w = t + c, j = c/2, piezas = [];          // j: alivio en el fondo de cada ranura
    const E = l => l.map(p => [p[0]*s, p[1]*s, (p[2]||0)*s]);
    const EG = ls => ls.map(l => l.map(p => [p[0]*s, p[1]*s]));
    const cod = (txt, x, y, h = 4.2) => texto(txt, x*s, y*s, h*s);
    const add = o => piezas.push({agujeros: [], ...o, paso: piezas.length + 1});
    const V3 = (x, y, z) => [x*s, y*s, z*s];
    const zc = X_COST.map(x => { const a = interp(ARRIBA,x), b = interp(ABAJO,x); return {x, a, b, m: a - .42*(a-b)}; });
    const zp = X_PATA.map(x => { const a = interp(ARRIBA,x), b = interp(ABAJO,x); return {x, a, b, m: b + .42*(a-b)}; });
    const anillos = S_AN.map(q => {
      const {p, T} = cola.en(q); let n = [T[1], -T[0]]; if (n[1] < 0) n = [-n[0], -n[1]];   // entrar siempre por el lado alto
      return {p, n, w: anchoCola(q)};
    });

    // E1: espina central con cuerpo, cola y aguijón
    const lado = sg => { const l = []; for (let q = 2; q <= LT + .01; q += 2) { const e = cola.en(Math.min(q, LT)), h = anchoCola(Math.min(q, LT))/2; l.push([e.p[0]-sg*e.T[1]*h, e.p[1]+sg*e.T[0]*h]); } return l; };
    // En la base la cola avanza hacia -X: sg=-1 es el lado alto (cóncavo), sg=+1 el bajo
    let esp = ARRIBA.slice().reverse().map(p => [p[0], p[1], 6]);
    esp[0] = [73, 54, 3];
    esp = esp.concat(lado(-1)).concat(lado(1).reverse()).concat(ABAJO.map(p => [p[0], p[1], 6]));
    esp[esp.length-1] = [73, 38, 3];
    let P = redondear(E(esp));
    zc.forEach(r => { P = ranura(P, r.x*s, r.m*s - j, 0, 1, w); });
    zp.forEach(r => { P = ranura(P, r.x*s, r.m*s + j, 0, -1, w); });
    P = ranura(P, 62*s - j, ZH*s, 1, 0, w);
    anillos.forEach(a => { P = ranura(P, a.p[0]*s - a.n[0]*j, a.p[1]*s - a.n[1]*j, a.n[0], a.n[1], w); });
    const gr = [];
    for (let i = 0; i < 6; i++) for (const d of [9, 17.5]) {                    // galones entre anillos
      const q = S_AN[i] + d, e = cola.en(q), f = cola.en(q + 3), h = anchoCola(q)*.3;
      gr.push([[e.p[0]-e.T[1]*h, e.p[1]+e.T[0]*h], f.p, [e.p[0]+e.T[1]*h, e.p[1]-e.T[0]*h]]);
    }
    const bul = cola.en(S_BULBO).p;
    add({cod: 'E1', nombre: 'Espina central', grupo: 'espina', cont: P, agujeros: [circulo(bul[0]*s, bul[1]*s, 4*s)],
      grab: EG(gr).concat([circulo(bul[0]*s, bul[1]*s, 6.6*s)].map(l => l.concat([l[0]])), cod('E1', 56.5, 41.2, 4)),
      M: {o:[0,0,0], U:[1,0,0], V:[0,0,1]}, ent: [0,0,1], hacia: 'Pieza base'});

    // P1–P4: cada par de patas es una sola pieza; entra desde abajo
    zp.forEach((r, i) => {
      const {k, kz, f} = PATAS[i], hub = r.a - 2;
      let q = redondear(E(espejo([[0,hub],[11,hub,2],[22,hub-3,5],[k-11,kz-1,6],[k-3,kz+7,1],[k+4,kz-3,5],[f-7,27,5],[f+2.5,0],[f-3.5,0],
        [f-15,25,5],[k-4,kz-14,6],[27,hub-16,6],[17,r.b-3,5],[7,r.b-9,3],[0,r.b-9]])));
      q = ranura(q, 0, r.m*s - j, 0, 1, w);
      const g = [];
      for (const m of [1,-1]) {
        g.push([[m*(k-16),kz-7],[m*28,hub-9]], [[m*(k-.5),kz-9],[m*(f-10.5),28]], [[m*(k-6),kz-3],[m*(k-5),kz-8]], [[m*(f-13),23],[m*(f-9),24]]);
      }
      add({cod: 'P'+(i+1), nombre: `Patas, par ${i+1}`, grupo: 'patas', cont: q, grab: EG(g).concat(cod('P'+(i+1), 0, r.b - 3)),
        M: {o: V3(r.x,0,0), U:[0,1,0], V:[0,0,1]}, ent: [0,0,-1], hacia: 'Desde abajo'});
    });

    // C1–C6: costillas del caparazón; entran desde arriba
    zc.forEach((r, i) => {
      const h = AN_COST[i], {a, b} = r;
      let q = redondear(E(espejo([[0,a+11],[4,a+6,2],[h*.45,a+5.5,3],[h*.55,a+7.5],[h*.66,a+2.5,3],[h*.86,a-3,4],[h,a-15],[h*.78,a-12.5,4],[h*.6,a-16,4],[12,b+5,4],[9.5,b+2,1.5],[0,b+2]])));
      q = ranura(q, 0, r.m*s + j, 0, -1, w);
      const g = [1,-1].map(m => [[m*6,a+1],[m*h*.5,a-1],[m*h*.8,a-7.5]]);
      add({cod: 'C'+(i+1), nombre: `Costilla ${i+1}`, grupo: 'costillas', cont: q, grab: EG(g).concat(cod('C'+(i+1), 0, a-3, 3.8)),
        M: {o: V3(r.x,0,0), U:[0,1,0], V:[0,0,1]}, ent: [0,0,1], hacia: 'Desde arriba'});
    });

    // T1: cabeza horizontal; entra desde el frente
    const d0 = [Math.cos(YAW), Math.sin(YAW)];
    let q = redondear(E([[51,0],[51,20,4],[57,28,4],[70,31,4],[86,31.5,2],[92.5,22,2],[92,13,3],[97,10.5,2],[108,8.5,2],[111,3],[101,3.5,1],[96,0,1],
      [101,-3.5,1],[111,-3],[108,-8.5,2],[97,-10.5,2],[92,-13,3],[92.5,-22,2],[86,-31.5,2],[70,-31,4],[57,-28,4],[51,-20,4]]));
    q = ranura(q, 62*s + j, 0, -1, 0, w);
    for (const m of [1,-1]) q = ranura(q, Q[0]*s - d0[0]*j, m*(Q[1]*s - d0[1]*j), d0[0], m*d0[1], w);
    const go = []; for (const m of [1,-1]) go.push([[57,m*21],[67,m*23],[72,m*18]], [[90,m*7],[97,m*6]]);
    add({cod: 'T1', nombre: 'Cabeza', grupo: 'cabeza', cont: q, agujeros: [circulo(80*s, 5.6*s, 2.6*s), circulo(80*s, -5.6*s, 2.6*s)],
      grab: EG(go).concat(cod('T1', 68, 0)), M: {o: V3(0,0,ZH), U:[1,0,0], V:[0,1,0]}, ent: [1,0,0], hacia: 'Desde el frente'});

    // B1/B2: brazos verticales. u = avance desde el fondo de la ranura; v = altura sobre la cabeza
    let br = redondear(E([[-10,-9,2],[-10,9,2],[6,11,4],[20,24,5],[32,29,1],[43,25,5],[56,14.5,4],[73,12,2],[73,-3,2],[57,-4,4],[44,8,6],[33,13,5],[23,7,5],[12,-7,4]]));
    br = ranura(br, j, 0, -1, 0, w);
    br = ranura(br, U_MUN*s - j, V_GARRA*s, 1, 0, w);
    const gb = EG([[[11,5],[22,16.5],[32,21]],[[38,20],[52,9]],[[27,22.5],[30.5,17]]]);
    const inv = l => l.map(p => [-p[0], p[1]]), voltear = l => l.map(p => [p[0], -p[1]]);
    for (const m of [1,-1]) {                       // m=1 izquierda (+Y). El grabado queda por fuera.
      const cd = m > 0 ? 'B1' : 'B2', D = [d0[0], m*d0[1], 0];
      add({cod: cd, nombre: m > 0 ? 'Brazo izquierdo' : 'Brazo derecho', grupo: 'brazos', cont: m > 0 ? inv(br) : br,
        grab: (m > 0 ? gb.map(inv) : gb).concat(cod(cd, m > 0 ? -5.5 : 5.5, -4.6, 3.6)),
        M: {o: V3(Q[0], m*Q[1], ZH), U: m > 0 ? [-D[0],-D[1],0] : D, V:[0,0,1]}, ent: D, hacia: 'En diagonal, hacia la cabeza'});
    }

    // G1/G2: garras horizontales. u = 0 en el fondo de su ranura
    let ga = redondear(E([[-11,-7,2],[-11,7,2],[-3,14,4],[10,18,6],[24,17,5],[38,11,5],[49,2],[38,4.5,2],[33.5,2.6],[30,6.2],[26,3.6],[22,6.6],[17,1.5,2],
      [21,-3.4],[25.5,-1],[29.5,-5],[34,-2.6],[37,-6],[47,-3.5],[37,-14,5],[22,-18,5],[8,-17,5],[-4,-12,4]]));
    ga = ranura(ga, j, 0, -1, 0, w);
    const gg = EG([[[-2,8],[9,12.5],[22,11.6]],[[-2,-7],[8,-11.5],[21,-12.3]]]);
    for (const m of [1,-1]) {
      const cd = m > 0 ? 'G1' : 'G2', D = [d0[0], m*d0[1], 0], u = Q[0] + U_MUN*d0[0], y = Q[1] + U_MUN*d0[1];
      add({cod: cd, nombre: m > 0 ? 'Garra izquierda' : 'Garra derecha', grupo: 'garras', cont: m > 0 ? ga : voltear(ga),
        grab: (m > 0 ? gg : gg.map(voltear)).concat(cod(cd, 9, 0)),
        M: {o: V3(u, m*y, ZH + V_GARRA), U: D, V: [-m*D[1], m*D[0], 0]}, ent: D, hacia: 'En diagonal, hacia el brazo'});
    }

    // A1–A7: anillos perpendiculares a la cola; entran siempre por el lado alto
    anillos.forEach((r, i) => {
      const h = lerp(17, 12.5, i/6), k = r.w/2;
      let q = redondear(E(espejo([[0,k+9],[4,k+4,1.5],[h*.62,k+3.5,1],[h,k+5],[h*.92,1,3],[h,-k*.6,2],[h*.7,-k-1.5,2],[0,-k-1.5]])));
      q = ranura(q, 0, j, 0, -1, w);
      add({cod: 'A'+(i+1), nombre: `Anillo ${i+1}`, grupo: 'anillos', cont: q, grab: cod('A'+(i+1), 0, k*.62, 3.6),
        M: {o: V3(r.p[0],0,r.p[1]), U:[0,1,0], V:[r.n[0],0,r.n[1]]}, ent: [r.n[0],0,r.n[1]], hacia: r.n[0]*(-75-r.p[0]) + r.n[1]*(105-r.p[1]) > 0 ? 'Desde dentro de la curva, hacia la cola' : 'Desde fuera de la curva, hacia la cola'});
    });

    piezas.forEach(p => { const {U, V} = p.M; p.M.W = [U[1]*V[2]-U[2]*V[1], U[2]*V[0]-U[0]*V[2], U[0]*V[1]-U[1]*V[0]]; });
    // Ruta de montaje: desplazamientos desde la posición final. Bajo la cola no cabe una
    // bajada recta larga, así que esas piezas entran de lado y luego bajan.
    const LADO = {C4: 26, C5: 28, C6: 28, A1: 30, A2: 27};
    piezas.forEach(p => {
      const h = LADO[p.cod], e = p.ent;
      p.ruta = h ? [[e[0]*h*s, 115*s, e[2]*h*s], [e[0]*h*s, 0, e[2]*h*s]] : [e.map(v => v*80*s)];
      if (h) p.hacia = 'De lado bajo la cola y luego hacia abajo';
    });
    // Paredes críticas que dependen de los controles
    const paredes = [
      ['Cola bajo el anillo A7', anillos[6].w/2*s - j],
      ['Espina entre ranura de costilla y de pata', Math.min(...X_PATA.flatMap(x => X_COST.map(y => Math.abs(x-y))))*s - w],
      ['Punta de la espina, sobre la cabeza', 8*s - w/2],
      ['Labio del brazo en la cabeza', 9*s - w/2],
      ['Tobillo de las patas', 6*s],
    ].sort((a, b) => a[1] - b[1]);
    return {piezas, paredes, t, c, s, w};
  }
  // Lleva un punto de la pieza a la hoja (mm, Y hacia arriba)
  const enHoja = (p, s) => { const [x, y, g] = PLANO[p.cod], a = g*Math.PI/180, C = Math.cos(a), S = Math.sin(a); return q => [x*s + q[0]*C - q[1]*S, y*s + q[0]*S + q[1]*C]; };
  function hoja(m) {                               // hoja estándar, o la que haga falta si el tamaño crece
    let X = 0, Y = 0;
    m.piezas.forEach(p => { const f = enHoja(p, m.s); p.cont.forEach(q => { const [x, y] = f(q); X = Math.max(X, x); Y = Math.max(Y, y); }); });
    return {W: Math.max(HOJA[0], Math.ceil(X + 6)), H: Math.max(HOJA[1], Math.ceil(Y + 6)), cabe: X <= HOJA[0]-3 && Y <= HOJA[1]-3};
  }
  return {construir, HOJA, hoja, enHoja};
})();
if (typeof module !== 'undefined') module.exports = Escorpion;
