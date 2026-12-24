/* Nave mecánica: geometría paramétrica en mm.
   X hacia la proa, Y a babor, Z arriba; z = 0 es la cara inferior de C1.
   Escalan con s: siluetas y engranes. No escalan: espesor t, holgura c, varillas, pila, LED, tornillos ni cartulina. */
const Nave = (() => {
  const {circulo, espejo, rect, mas, suave, paralela, texto, cruz} = Comun;
  const HOJA = [600, 400], RAD = Math.PI/180;
  const PLANO = {C1:[1, 120, 360, 0], C2:[0, 162, 120, 270], C3:[1, 164, 188, 270], S1:[0, -16, 352, 0], S2:[0, 150, 70, 180], A1:[0, 248, 166, 330], A2:[0, 338, 158, 0], C4:[1, 70, 148, 90], C5:[0, 68, 154, 90], C6:[1, 254, 154, 90], D2:[1, 20, 148, 90], D1:[0, 110, 306, 180], D3:[1, 314, 36, 180], R1:[1, 152, 24, 0], R2:[0, 328, 250, 90], R3:[1, 180, 20, 90], W1:[1, 428, 172, 180], W2:[1, 440, 354, 270], W3:[1, 406, 302, 180], W4:[1, 470, 302, 270], W5:[0, 360, 258, 135], W6:[0, 280, 420, 0], F1:[1, 286, 202, 45], F2:[1, -32, 366, 135], E1:[0, 20, 226, 90], N1:[1, 126, 96, 0], N2:[1, 76, 316, 0], N3:[1, 100, 240, 0], N4:[1, 90, 288, 0], B1:[1, 352, 194, 90], B2:[0, 402, 120, 90], M1:[1, 254, 380, 180], M2:[1, 304, 344, 180], G1:[0, 180, 376, 90], G2:[0, 256, 370, 90], K1:[2,8,95,0], K2:[2,150,75,0]}/*__PLANO__*/;                   // cod: [plancha, x, y, giro] a 100 %

  // ---------- mecanismo ----------
  const Z = 20, RP = 26, AP = 20*RAD, JUEGO = .25; // dientes equivalentes, radio primitivo, ángulo de presión, juego entre dientes
  const XP = -12;                                  // los ejes están en (XP, ±RP): distancia entre centros = 2·RP
  const ADEL = 20, ATRAS = 35;                     // giro de las alas en grados
  const VAR = 6, CART = .3;                        // varilla y cartulina
  const PILA = {d: 20, h: 3.2, L: 30, A: 23, x: -24}, LED = {d: 5, canal: 6.2, L: 16};
  // Sector de engrane: contorno en sentido antihorario entre los ángulos a0 y a1
  function sector(s, desfase, k0, k1) {
    const m = 2*RP*s/Z, rp = RP*s, rb = rp*Math.cos(AP), ra = rp + m, rf = rp - 1.25*m, inv = a => Math.tan(a) - a;
    const medio = (Math.PI*m/2 - JUEGO/2)/(2*rp), psi = r => medio + inv(AP) - inv(Math.acos(Math.min(1, rb/r)));
    const pol = (r, a) => [r*Math.cos(a), r*Math.sin(a)], o = [], n = 7;
    for (let k = k0; k <= k1; k++) {
      const c = (-90 + desfase + 18*k)*RAD, p0 = psi(rb);
      for (const j of [-.5, -.42]) o.push(pol(rf, c + j*2*Math.PI/Z));
      o.push(pol(rf, c - p0));
      for (let i = 0; i <= n; i++) { const r = rb + (ra-rb)*i/n; o.push(pol(r, c - psi(r))); }
      for (let i = n; i >= 0; i--) { const r = rb + (ra-rb)*i/n; o.push(pol(r, c + psi(r))); }
      o.push(pol(rf, c + p0), pol(rf, c + .42*2*Math.PI/Z));
      if (k === k1) o.push(pol(rf, c + Math.PI/Z));
    }
    return o;
  }
  // arco centrado en el eje del ala; a = grados desde "hacia fuera", positivo hacia la proa
  const arco = (r, a0, a1, cx = 0, cy = 0, n = 14) => Array.from({length: n+1}, (_, i) => { const a = (a0 + (a1-a0)*i/n)*RAD; return [cx + r*Math.sin(a), cy + r*Math.cos(a)]; });
  const HOMBRO = arco(34, 72, -80, XP, RP);        // el casco rodea el eje con un arco: por eso el blindaje nunca lo toca

  // ---------- medias siluetas del casco, de proa a popa ----------
  const POPA = [[-88,62],[-122,62],[-134,51],[-140,48]];
  const C = {
    C1: [[78,0],[66,12],[20,26],[-84,30],[-106,22],[-112,10],[-112,0]],
    C2: [[112,0],[99,9],[50,22],[12,42],[-30,48],[-86,59],[-120,59],[-131,46],[-131,0]],
    C3: [[140,0],[126,9],[78,20],[40,30], ...HOMBRO, ...POPA, [-140,0]],
    C4: [[146,0],[131,8],[82,18],[42,28], ...HOMBRO, ...POPA, [-140,0]],
    C5: [[128,0],[114,8],[72,17],[36,28],[14,37],[-36,39],[-60,43],[-86,60],[-122,60],[-134,50],[-140,48],[-140,0]],
    C6: [[112,0],[100,9],[62,18],[30,27],[-34,34],[-60,41],[-84,59],[-122,59],[-134,49],[-140,47],[-140,0]],
    D1: [[102,0],[89,10],[52,19],[14,23],[-58,27],[-78,43],[-128,43],[-140,42],[-140,0]],
    D3: [[-4,0],[-14,9],[-56,16],[-72,27],[-104,27],[-114,16],[-114,0]],
    S1: [[143,0],[128,7],[80,17],[44,27],[25,33],[25,0]],
    S2: [[-50,0],[-50,18],[-60,31],[-80,56],[-90,61],[-121,61],[-133,50],[-140,47],[-140,0]],
  };
  const XF = [-118, -88], YF = 54, XM = -42, MA = 18, MB = 12, XR = -140, YM = [36, 12, -12, -36], XT = 48, ALTO = 95;
  const LL = [62, 84], XL = -9;                    // ranura llave de los blindajes, en el marco del ala
  // ala en su propio marco: eje en (0,0), x hacia la proa, y hacia la punta
  const ALA = [[24,4],[25,26],[20,60],[4,118],[-10,150],[-26,146],[-48,150],[-39,122],[-33,88],[-33,46],[-30,26],[-25,5]];
  const cierra = (ar, pts) => ar.concat(pts);
  const BL = {
    W1: cierra(arco(36.5,24,-24,0,0,8), [[-26,50],[-26,88],[-31,120],[-37,140],[-24,137],[-14,139],[-3,114],[13,60]]),
    W3: cierra(arco(36.5,22,-22,0,0,8), [[-23,50],[-24,86],[-28,112],[-19,118],[-8,108],[10,60]]),
    W5: [[9,49],[-18,49],[-20,88],[-24,110],[-15,113],[-7,106],[9,66]],
  };

  function construir({t = 3, c = .1, s = 1} = {}) {
    const w = t + c, P = {}, orden = [], extras = [], K = CART;
    const E = l => l.map(p => [p[0]*s, p[1]*s]), my = l => l.map(p => [p[0], -p[1]]);
    const cod = (x, u, v, h = 4.5) => texto(x, u*s, v*s, h*s);
    const add = (cd, o) => { P[cd] = {cod: cd, agujeros: [], grab: [], sep: [0,0,0], ...o}; P[cd].M.W = cruz(P[cd].M.U, P[cd].M.V); orden.push(cd); };
    const zi = i => (i + .5)*t + (i > 3 ? K : i === 3 ? K : 0);   // la cartulina sube la capa 3 y todo lo de encima
    const plana = z => ({o: [0,0,z], U: [1,0,0], V: [0,1,0]});
    const ranF = y => rect(XF[0]*s - c/2, y*s - w/2, XF[1]*s + c/2, y*s + w/2), fijo = VAR + c, giro = VAR + .3;
    const ejes = d => [circulo(XP*s, RP*s, d/2, 40), circulo(XP*s, -RP*s, d/2, 40)], sepz = i => [0,0,(i-3)*16];
    const linea = (h, a, b, d = 3.6) => { const l = paralela(h.slice(a, b), -d); return [E(l), my(E(l))]; };
    const placa = (cd, i, o) => add(cd, {M: plana(zi(i)), ruta: [[0,0,60*s]], sep: sepz(i), idx: i, ...o});
    const cm = XM*s, cruzM = mas(cm, 0, MA*s + c/2, MB*s + c/2, w);
    const popa = (h, L, prof, tabs) => {           // popa con canales de LED y espigas para E1
      const m = E(h).slice(0, -1), xr = XR*s, k = LED.canal/2, e = 3*s;
      [36, 24, 12, 0].forEach(y => { const Y = y*s;
        if (y % 24) m.push([xr, Y+k], [xr + prof, Y+k], [xr + prof, Y-k], [xr, Y-k]);
        else if (y) m.push([xr, Y+e], [xr-t, Y+e], [xr-t, Y-e], [xr, Y-e]);
        else m.push([xr, e], [xr-t, e], [xr-t, 0]); });
      return espejo(m);
    };

    // ---------- casco ----------
    placa('C1', 0, {nombre: 'Quilla', tono: 'oscuro', cont: espejo(E(C.C1)), agujeros: [cruzM], grab: cod('C1', 30, 0)});
    placa('C2', 1, {nombre: 'Vientre', tono: 'claro', cont: espejo(E(C.C2)), agujeros: [cruzM], grab: linea(C.C2, 1, 8).concat(cod('C2', 40, 0))});
    placa('C3', 2, {nombre: 'Cubierta inferior', tono: 'oscuro', cont: espejo(E(C.C3)), agujeros: [cruzM, ...ejes(fijo), ranF(YF), ranF(-YF)], grab: cod('C3', 50, 0)});
    placa('S1', 3, {nombre: 'Separador de proa', tono: 'claro', cont: espejo(E(C.S1)), grab: cod('S1', 60, 0)});
    placa('S2', 3, {nombre: 'Separador de popa', tono: 'claro', cont: espejo(E(C.S2)), agujeros: [ranF(YF), ranF(-YF)], grab: cod('S2', -80, 0)});
    // ---------- alas con sector de engrane ----------
    const LADO = [1, -1], alaM = (m, i) => ({o: [XP*s, m*RP*s, zi(i)], U: [1,0,0], V: [0,1,0]});
    const llave = rect(XL*s - w/2, LL[0]*s - c/2, XL*s + w/2, LL[1]*s + c/2), lado = (m, l) => m > 0 ? l : my(l);
    LADO.forEach((m, j) => {
      const cont = sector(s, j ? 9 : 0, -4, j ? 2 : 3).concat(E(ALA));
      placa('A'+(j+1), 3, {nombre: j ? 'Ala derecha (hueco al centro)' : 'Ala izquierda (diente al centro)', tono: 'claro', cont: lado(m, cont), agujeros: [circulo(0,0,giro/2,40), lado(m, llave)],
        grab: [lado(m, E(BL.W1.concat([BL.W1[0]])))].concat(cod('A'+(j+1), -9, m*46)), M: alaM(m, 3), ala: m, sep: [0,0,0]});
    });
    placa('C4', 4, {nombre: 'Cubierta superior', tono: 'oscuro', cont: espejo(E(C.C4)), agujeros: [...ejes(fijo), ranF(YF), ranF(-YF)], grab: linea(C.C4, 1, 5, 3).concat(cod('C4', 60, 0))});
    const cav = PILA.x*s, xb = [-94*s, -82*s];
    placa('C5', 5, {nombre: 'Capa eléctrica inferior', tono: 'claro', cont: popa(C.C5, 0, 52*s, 1),
      agujeros: [rect(cav - PILA.L/2, -PILA.A/2, cav + PILA.L/2, PILA.A/2), ranF(YF), ranF(-YF), circulo(92*s,0,1,16), circulo(-124*s,0,1,16)], grab: linea(C.C5, 1, 5, 3).concat(cod('C5', 40, 0))});
    const yb = 36*s + LED.canal/2, h2 = 2.5, tee = [[cav + PILA.L/2, PILA.A/2],[cav - PILA.L/2, PILA.A/2],[cav - PILA.L/2, h2],[xb[1], h2],[xb[1], yb],[xb[0], yb],[xb[0], 0]];
    const D2 = [30, 66, 11];
    placa('C6', 6, {nombre: 'Capa eléctrica superior', tono: 'oscuro', cont: popa(C.C6, 0, LED.L, 1),
      agujeros: [espejo(tee), rect(D2[0]*s - .15, -D2[2]*s - .15, D2[1]*s + .15, D2[2]*s + .15), ranF(YF), ranF(-YF), circulo(92*s,0,1,16), circulo(-124*s,0,1,16)], grab: cod('C6', 14, 0)});
    // ---------- tapa sin pegamento ----------
    placa('D2', 6, {nombre: 'Tacón de la tapa', tono: 'oscuro', cont: rect(D2[0]*s, -D2[2]*s, D2[1]*s, D2[2]*s), agujeros: [circulo(XT*s, 0, giro/2, 40)], grab: cod('D2', 59, 0, 4), sep: [0,0,58]});
    const vent = [[72,2.5],[84,2.5],[82,8],[72,11.5]];
    placa('D1', 7, {nombre: 'Tapa desmontable', tono: 'claro', cont: espejo(E(C.D1)), agujeros: [circulo(XT*s, 0, giro/2, 40), circulo(92*s,0,1.7,20), circulo(-124*s,0,1.7,20), E(vent), my(E(vent)).reverse()],
      grab: linea(C.D1, 2, 7, 3).concat(cod('D1', -30, 0)), sep: [0,0,76]});
    const rej = [0,1,2,3].flatMap(k => { const r = E([[-76-7*k,6],[-72.5-7*k,6],[-72.5-7*k,20],[-76-7*k,20]]); return [r, my(r).reverse()]; });
    placa('D3', 8, {nombre: 'Lomo con rejillas', tono: 'oscuro', cont: espejo(E(C.D3)), agujeros: rej, grab: linea(C.D3, 1, 4, 3).concat(cod('D3', -36, 0)), sep: [0,0,92]});
    // ---------- torreta ----------
    const tor = (cd, i, o) => add(cd, {M: {o: [XT*s,0,zi(i)], U: [1,0,0], V: [0,1,0]}, ruta: [[0,0,50*s]], torre: 1, ...o});
    const oct = r => Array.from({length: 8}, (_, i) => [r*Math.cos((i+.5)*Math.PI/4), r*Math.sin((i+.5)*Math.PI/4)]);
    tor('R1', 8, {nombre: 'Plato de la torreta', tono: 'oscuro', cont: E(oct(16)), agujeros: [circulo(0,0,fijo/2,40)], grab: cod('R1', 9.5, 0, 3.4), sep: [0,0,96]});
    tor('R2', 9, {nombre: 'Doble cañón decorativo', tono: 'claro', cont: espejo(E([[15,0],[15,2.8],[45,2.8],[45,8.4],[36,8.4],[36,7.4],[13,7.4],[9,13],[-11,13],[-16,8],[-16,0]])), agujeros: [circulo(0,0,fijo/2,40)], grab: cod('R2', -9.5, 0, 3.4), sep: [0,0,112]});
    tor('R3', 10, {nombre: 'Tapa de la torreta', tono: 'oscuro', cont: E([[11,0],[6,8],[-8,8],[-12,0],[-8,-8],[6,-8]]), grab: cod('R3', 0, 0, 4), sep: [0,0,128]});
    // ---------- blindaje de las alas ----------
    [['W1','W2','W1',4,'oscuro','Blindaje superior'],['W3','W4','W3',2,'oscuro','Blindaje inferior'],['W5','W6','W5',5,'claro','Cresta del ala']].forEach(([a, b, k, i, tono, nom]) => LADO.forEach((m, j) => {
      const cd = j ? b : a, W5 = E(BL.W5.concat([BL.W5[0]]));
      placa(cd, i, {nombre: `${nom} ${j ? 'derecho' : 'izquierdo'}`, tono, cont: lado(m, E(BL[k])), agujeros: [lado(m, llave)], M: alaM(m, i), ala: m, ruta: [[0,0,(i < 3 ? -40 : 40)*s]],
        grab: (k === 'W1' ? [lado(m, W5)] : []).concat(cod(cd, k === 'W5' ? -8 : -9, m*56, 4))});
    }));
    // ---------- aletas: llave de 5 capas, con C2 debajo ----------
    const hoja = suave([[-72,0],[-82,16],[-96,38],[-117,54],[-146,50]]).concat(suave([[-146,50],[-131,43],[-122,31],[-121,14],[-123,0]]).slice(1)), lin = suave([[-86,9],[-96,26],[-110,42],[-128,48.5]], 6);
    LADO.forEach((m, j) => { const f = p => [m > 0 ? -p[0] : p[0], p[1]], prof = 5*t + K - .2;
      add('F'+(j+1), {nombre: `Aleta guadaña ${j ? 'derecha' : 'izquierda'}`, tono: 'oscuro', cont: E(hoja).concat([[XF[0]*s,0],[XF[0]*s,-prof],[XF[1]*s,-prof],[XF[1]*s,0]]).map(f),
        grab: [E(lin).map(f)].concat(texto('F'+(j+1), f([-103*s,0])[0], -prof/2, 4.5*s)), M: {o: [0, m*YF*s, 7*t + K], U: m > 0 ? [-1,0,0] : [1,0,0], V: [0,0,1]}, ruta: [[0,0,prof + 25*s]], sep: [0,0,100]}); });
    // ---------- motores ----------
    const ze = 6*t + K, hh = 4.5*s, rh = y => rect(y*s - hh, -t, y*s + hh, t), marco = (a, b, k) => [[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k],[-a+k,-b]];
    const nb = marco(8.4*s, t + 4.4*s, 3*s);
    add('E1', {nombre: 'Placa de motores', tono: 'claro', cont: marco(48*s, t + 6*s, 5*s), agujeros: [...YM.map(y => rh(-y)), ...[24,0,-24].map(y => rect(y*s - 3*s - c/2, -t - c/2, y*s + 3*s + c/2, t + c/2))],
      grab: YM.map(y => nb.concat([nb[0]]).map(p => [p[0] - y*s, p[1]])).concat(texto('E1', 0, t + 2.6*s, 2.6*s)), M: {o: [XR*s - t/2, 0, ze], U: [0,-1,0], V: [0,0,1]}, ruta: [[-45*s,0,0]], sep: [-30,0,0]});
    YM.forEach((y, i) => add('N'+(i+1), {nombre: `Marco de motor ${i+1}`, tono: 'oscuro', cont: nb, agujeros: [rh(0)], grab: texto('N'+(i+1), 0, t + 2.2*s, 2.4*s),
      M: {o: [XR*s - 1.5*t, y*s, ze], U: [0,-1,0], V: [0,0,1]}, ruta: [[-40*s,0,0]], sep: [-52,0,0]}));
    // ---------- base ----------
    const H = ALTO*s, zb = -H;
    [['B1',[[96,0],[80,32],[44,56],[-44,56],[-80,32],[-96,0]],1.5,'oscuro','Base inferior'],['B2',[[70,0],[58,24],[32,38],[-32,38],[-58,24],[-70,0]],.5,'claro','Base superior']].forEach(([cd, h, k, tono, nombre]) =>
      add(cd, {nombre, tono, cont: espejo(E(h)).map(p => [p[0]+cm, p[1]]), agujeros: [mas(cm, 0, MA*s + c/2, MA*s + c/2, w)], grab: [1,-1].map(m => paralela(h,-4).slice(1,-1).map(p => [p[0]*s+cm, m*p[1]*s])).concat(texto(cd, cm + 30*s, 0, 4.5*s)),
        M: plana(zb - k*t), ruta: [[0,0,45*s]], sep: [0,0,k > 1 ? -92 : -80], base: 1}));
    const mastil = (cd, l, sube, U, nombre) => {
      const med = [[l*s, H+3*t-.2],[l*s,H],[(l+6)*s,H],[12*s,H*.72],[11*s,H*.36],[34*s,0],[MA*s,0],[MA*s,-2*t]], h = w/2, zc = H*.5;
      const d = med.concat(sube ? [] : [[h,-2*t],[h,zc+c/2],[-h,zc+c/2],[-h,-2*t]]), iz = med.slice().reverse().map(p => [-p[0],p[1]]);
      add(cd, {nombre, tono: 'oscuro', cont: d.concat(iz).concat(sube ? [[-h,H+3*t-.2],[-h,zc-c/2],[h,zc-c/2],[h,H+3*t-.2]] : []), grab: [1,-1].map(m => [[m*16*s,8*s],[m*8.5*s,22*s]]).concat(texto(cd, 0, H*(sube ? .3 : .7), 4.5*s)),
        M: {o: [cm,0,zb], U, V: [0,0,1]}, ruta: [[0,0,(sube ? 40 : 70)*s]], sep: [0,0,-54], base: 1});
    };
    mastil('M1', MA, 1, [1,0,0], 'Mástil a lo largo'); mastil('M2', MB, 0, [0,1,0], 'Refuerzo cruzado');
    // ---------- guías y cartulina (no cuentan como piezas) ----------
    const g0 = 5*t + 14*s, g1 = g0 + 4*t + 12*s;
    ['G1','G2'].forEach((cd, j) => add(cd, {nombre: `Guía de montaje ${j+1}`, tono: 'claro', guia: 1, cont: [[-15*s,0],[15*s,0],[15*s,g0],[11*s,g0],[11*s,g1],[-11*s,g1],[-11*s,g0],[-15*s,g0]], grab: texto(cd, 0, g0 - 5*s, 5*s),
      M: {o: [-103*s, (j ? -1 : 1)*YF*s, 2*t], U: [1,0,0], V: [0,0,1]}, ruta: [[0,0,60*s]]}));
    [['K1','S1'],['K2','S2']].forEach(([cd, de]) => add(cd, {nombre: `Cartulina bajo ${de}`, tono: 'cartulina', guia: 1, papel: 1, esp: K, cont: P[de].cont, agujeros: P[de].agujeros, grab: cod(cd, cd === 'K1' ? 60 : -80, 0), M: plana(3*t + K/2), ruta: [[0,0,60*s]], sep: [0,0,-8]}));

    // ---------- varillas, pila y LED: no se cortan ----------
    const cil = (cd, r, h, o, eje, color, x) => extras.push({cod: cd, r, h, o, eje, color, ...x});
    LADO.forEach((m, j) => cil('Eje '+(j+1), VAR/2, 3*t + K, [XP*s, m*RP*s, 3.5*t + K/2], 'z', 0xd8b98a, {sep: [0,0,0]}));
    cil('Eje de torreta', VAR/2, 4*t, [XT*s, 0, 8*t + K], 'z', 0xd8b98a, {sep: [0,0,86], torre: 1});
    cil('Pila CR2032', PILA.d/2, PILA.h, [cav, 0, 5*t + K + PILA.h/2 + .3], 'z', 0xc9ced4, {sep: [0,0,44]});
    YM.forEach((y, i) => cil('LED '+(i+1), LED.d/2, 8.6, [XR*s + 5, y*s, ze], 'x', 0xff7a3c, {sep: [0,0,40], luz: 1}));

    const pasos = [
      {p: ['C1'], txt: 'Sobre la mesa. Usa M1 y M2 cruzadas como guía en la ranura en cruz'}, {p: ['C2'], txt: 'Encola sobre C1, alineada con la cruz'}, {p: ['C3'], txt: 'Encola sobre C2 y retira el mástil'},
      {p: ['G1','G2'], txt: 'Guías en las ranuras de C3, sin pegamento'}, {p: [], ex: ['Eje 1','Eje 2'], txt: 'Encola las dos varillas de 6 mm solo dentro de C3'},
      {p: ['K1','K2'], txt: 'Encola la cartulina de 0.3 mm sobre C3'}, {p: ['S1','S2'], txt: 'Encola los separadores sobre la cartulina'},
      {p: ['A1'], txt: 'Baja el ala por su eje, sin pegamento. Un diente apunta al centro'}, {p: ['A2'], txt: 'Con las dos alas rectas, un hueco recibe ese diente'},
      {p: ['C4'], txt: 'Encola solo en S1, S2 y las puntas de los ejes. Prueba el giro antes de que seque'}, {p: ['C5'], txt: 'Encola; tapa los ejes'}, {p: ['C6'], txt: 'Encola; completa los canales y el hueco de la pila'},
      {p: ['F1','F2'], quita: ['G1','G2'], txt: 'Saca las guías y mete las aletas desde arriba'}, {p: ['E1'], txt: 'Desde popa, sobre las seis espigas de C5 y C6'}, {p: ['N1','N2','N3','N4'], txt: 'Encola sobre las marcas grabadas de E1'},
      {p: ['W1','W2'], txt: 'Encola sobre las alas, con la guía en la ranura'}, {p: ['W3','W4'], txt: 'Encola por debajo de las alas'}, {p: ['W5','W6'], txt: 'Encola sobre W1 y W2'},
      {p: [], ex: ['LED 1','LED 2','LED 3','LED 4','Pila CR2032'], txt: 'Coloca LED, cables y pila; prueba la luz. Una pila botón es muy peligrosa si se traga: cierra siempre la tapa con tornillos'},
      {p: ['D2'], txt: 'Encaja en C6 sin pegamento; irá encolada a D1'}, {p: ['D1'], txt: 'Encola solo sobre D2 y fija con dos tornillos'}, {p: ['D3'], txt: 'Encola sobre D1'},
      {p: ['R1'], txt: 'Encola a su varilla corta, que gira libre en la tapa', ex: ['Eje de torreta']}, {p: ['R2'], txt: 'Encola sobre R1'}, {p: ['R3'], txt: 'Encola sobre R2; tapa la varilla'},
      {p: ['B1'], txt: 'Aparte de la nave, sobre la mesa'}, {p: ['B2'], txt: 'Encola sobre B1 con las cruces alineadas'}, {p: ['M1'], txt: 'Desde arriba, con su ranura hacia arriba'}, {p: ['M2'], txt: 'Desde arriba, cruzada sobre M1'},
      {p: [], une: 1, txt: 'Baja la nave sobre el mástil, sin pegamento'}];
    const piezas = orden.map(k => P[k]);
    const paredes = [['Pared entre motor y espiga en E1', 4.5*s - c/2],['Cañones de la torreta', 4.6*s],['Borde de C6 junto al tacón', 4.6*s],['Borde de C2 bajo la aleta',4*s],['Cresta del ala junto a la llave', 5*s - c/2],['Base de los dientes', 4*s]].sort((a,b) => a[1]-b[1]);
    return {piezas, pasos, extras, paredes, t, c, s, w, suelo: zb - 2*t, LEJOS: 95*s, XP: XP*s, RP: RP*s, XT: XT*s, ADEL, ATRAS};
  }
  // Coloca una pieza con las alas a "flecha" grados (positivo = hacia atrás) y la torreta a "tg" grados
  function mover(o, m, flecha, tg) {
    const a = o.ala ? o.ala*flecha*RAD : o.torre ? tg*RAD : 0;
    if (!a) return {a: 0};
    return {a, c: o.ala ? [m.XP, o.ala*m.RP] : [m.XT, 0]};
  }
  const enHoja = (p, s) => { const [, x, y, g] = PLANO[p.cod], a = g*RAD, C = Math.cos(a), S = Math.sin(a); return q => [x*s+q[0]*C-q[1]*S, y*s+q[0]*S+q[1]*C]; };
  function hojas(m) {
    const o = [];
    m.piezas.forEach(p => { const i = PLANO[p.cod][0], h = o[i] = o[i] || {n: i+1, tono: p.tono, piezas: [], X: 0, Y: 0}, f = enHoja(p, m.s); h.piezas.push(p);
      p.cont.forEach(q => { const [x,y] = f(q); h.X = Math.max(h.X,x); h.Y = Math.max(h.Y,y); }); });
    return o.map(h => ({...h, hoja: h.tono === 'cartulina' ? [297, 210] : HOJA})).map(h => ({...h, W: Math.max(h.hoja[0], Math.ceil(h.X+6)), H: Math.max(h.hoja[1], Math.ceil(h.Y+6)), cabe: h.X <= h.hoja[0]-3 && h.Y <= h.hoja[1]-3}));
  }
  return {construir, hojas, enHoja, mover, HOJA};
})();
if (typeof module !== 'undefined') module.exports = Nave;
