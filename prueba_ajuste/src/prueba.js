/* Plancha de prueba: usa la geometría real de la nave mecánica (NaveReal) y expone la misma interfaz que espera el visor.
   El tamaño solo cambia los engranes y su placa; los probadores no escalan. */
const Nave = (() => {
  const {circulo, rect, texto} = Comun, HOJA = [300, 200], RAD = Math.PI/180;
  const RAN = [0, 5, 10, 15, 20, 30], VARI = [0, 10, 20, 30, 40], dd = n => String(n).padStart(2, '0');  // centésimas de mm
  const corta = (l, m, y) => { const o = [], d = q => y - m*q[1];          // recorta el ala con una recta
    l.forEach((a, i) => { const b = l[(i+1) % l.length], A = d(a), B = d(b); if (A >= 0) o.push(a); if (A*B < 0) o.push([a[0]+(b[0]-a[0])*A/(A-B), a[1]+(b[1]-a[1])*A/(A-B)]); }); return o; };
  function construir({t = 3, c = .1, s = 1} = {}) {
    const r = NaveReal.construir({t, c, s}), R = k => r.piezas.find(p => p.cod === k), piezas = [], X = 142*s + 4, x3 = 50*s;
    const add = (cod, nombre, cont, agujeros, grab, pos, o, x) => piezas.push({cod, nombre, tono: 'claro', cont, agujeros, grab, pos, sep: [0,0,0], ruta: [[0,0,45]], M: {o, U: [1,0,0], V: [0,1,0], W: [0,0,1]}, ...x});
    const RP = r.RP, ejes = [1,-1].map(m => circulo(0, m*RP, (6+c)/2, 40));
    const marcas = [1,-1].flatMap(m => [-r.ADEL, 0, r.ATRAS].map(g => [41,48].map(q => [-q*s*Math.sin(g*RAD), m*(RP + q*s*Math.cos(g*RAD))])));
    add('T1', 'Placa con los dos ejes', rect(-32*s,-78*s,32*s,78*s), ejes, marcas.concat(texto('T1', 24*s, 0, 4.5*s)), [38*s, 84*s], [0,0,t/2]);
    [['T2','A1',1,36],['T3','A2',-1,118]].forEach(([cd, k, m, y]) => { const a = R(k);
      add(cd, `Sector de ${k}, recortado`, corta(a.cont, m, 38*s), [a.agujeros[0]], [[[0,m*24*s],[0,m*36*s]]].concat(texto(cd, 11*s, m*20*s, 4.5*s)), [108*s, y*s], [0, m*RP, 1.5*t], {ala: m}); });
    const sx = i => 11 + 13*i, hx = i => 11 + 16*i;
    add('T4', 'Probador de ranuras y varilla', rect(0,0,87,56), RAN.map((n, i) => rect(sx(i)-(t+n/100)/2, 8, sx(i)+(t+n/100)/2, 30+n/100)).concat(VARI.map((n, i) => circulo(hx(i), 47, 3+n/200, 40))),
      RAN.flatMap((n, i) => texto(dd(n), sx(i), 4, 3.2)).concat(VARI.flatMap((n, i) => texto(dd(n), hx(i), 38, 3.2)), texto('T4', 83-2, 25, 3)).filter(Boolean), [X, 8], [x3,-60,t/2]);
    add('T5', 'Lengüeta', [[-15,0],[-11,0],[-11,-t],[11,-t],[11,0],[15,0],[15,20],[-15,20]], [], texto('T5', 0, 10, 4.5), [X+15, 134+t], [x3+sx(2), -60+19.05, t], {M: {o: [x3+sx(2), -60+19.05, t], U: [0,1,0], V: [0,0,1], W: [1,0,0]}});
    add('T6', 'Marco como el hueco de D2', rect(-25,-18,25,18), [rect(-18.15,-11.15,18.15,11.15)], texto('T6', 0, -14.6, 3.6), [X+25, 88], [x3+25,20,t/2]);
    add('T7', 'Bloque como D2', rect(-18,-11,18,11), [], texto('T7', 0, 0, 4.5), [X+72, 81], [x3+25,20,t/2]);
    add('T8', 'Regla de 80 mm', rect(0,0,80,12), [], texto('T8', 40, 6, 4.5), [X, 114], [x3,50,t/2]);
    const extras = [1,-1].map((m, i) => ({cod: 'Eje '+(i+1), r: 3, h: 2*t, o: [0, m*RP, t], eje: 'z', color: 0xd8b98a, sep: [0,0,0]}));
    const pasos = [{p: ['T1'], txt: 'Placa sobre la mesa, con los códigos hacia arriba'}, {p: [], ex: ['Eje 1','Eje 2'], txt: 'Mete dos tramos de varilla de 6 mm, del largo de dos espesores'}, {p: ['T2'], txt: 'Baja por su eje con la línea en la marca central'},
      {p: ['T3'], txt: 'Baja con su línea en la marca central: el diente de T2 entra en su hueco'}, {p: ['T4'], txt: 'Los números son centésimas de milímetro de holgura'}, {p: ['T5'], txt: 'Prueba la lengüeta en cada ranura; elige la primera que entre a mano y sin bailar'},
      {p: ['T6'], txt: 'Mismo hueco que lleva C6 para la tapa'}, {p: ['T7'], txt: 'Debe entrar y salir con los dedos'}, {p: ['T8'], txt: 'Mide el largo: 80 menos tu medida es lo que quema el láser'}];
    return {piezas, pasos, extras, paredes: [['Base de los dientes', 4*s]], t, c, s, w: t+c, suelo: 0, LEJOS: 0, RP};
  }
  const mover = (o, m, f) => o.ala ? {a: o.ala*f*RAD, c: [0, o.ala*m.RP]} : {a: 0};
  const enHoja = p => q => [q[0]+p.pos[0], q[1]+p.pos[1]];
  const hojas = m => { const v = m.piezas.flatMap(p => p.cont.map(enHoja(p))), X = Math.max(...v.map(q => q[0])), Y = Math.max(...v.map(q => q[1])), cabe = X <= HOJA[0]-3 && Y <= HOJA[1]-3;
    return [{n: 1, tono: 'claro', piezas: m.piezas, W: Math.max(HOJA[0], Math.ceil(X+6)), H: Math.max(HOJA[1], Math.ceil(Y+6)), cabe}]; };
  return {construir, hojas, enHoja, mover, HOJA};
})();
if (typeof module !== 'undefined') module.exports = Nave;
