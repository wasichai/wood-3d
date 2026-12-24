// Genera el visor, el SVG y el DXF de la plancha de prueba a partir de la nave mecánica. Uso: node construir.js
const fs = require('fs'), path = require('path'), N = path.join(__dirname, '../nave_mecanica/src/'), lee = f => fs.readFileSync(f, 'utf8'), w = (f, t) => fs.writeFileSync(path.join(__dirname, f), t);
global.Comun = require(N+'comun.js'); global.NaveReal = require(N+'geometria.js'); global.Nave = require('./src/prueba.js');
const limpio = s => s.replace(/^if \(typeof module.*$/m, ''), cambia = (s, l) => l.reduce((x, [a, b]) => { if (!x.includes(a)) throw Error('falta: '+a); return x.split(a).join(b); }, s);
const exp = cambia(lee(N+'exportar.js'), [['Nave mecánica, plancha ${i+1}', 'Prueba de ajuste']]);
const X = new Function('Nave', 'Comun', limpio(exp)+'; return Exportar;')(Nave, Comun);
const html = cambia(lee(N+'visor.html'), [
  ['Nave mecánica', 'Prueba de ajuste'], ['Visor de una nave espacial de triplay con alas móviles unidas por engranes ocultos, torreta giratoria y luces, para corte láser. Mueve las alas, enseña los engranes y el armado paso a paso. Exporta SVG y DXF por plancha.', 'Plancha pequeña para probar engranes, ranuras y varilla antes de cortar la nave mecánica.'],
  ['*{box-sizing', '[hidden]{display:none!important}*{box-sizing'], ['<label for="tor">', '<label for="tor" hidden>'], ['<label for="sepa">', '<label for="sepa" hidden>'], ['<button id="engr"', '<button hidden id="engr"'],
  ['>Alas <', '>Sectores <'], ['>Mover alas<', '>Mover engranes<'], ["'Mover alas'", "'Mover engranes'"], ["'Detener alas'", "'Detener'"], ['id="planchas"', 'hidden id="planchas"'], ['Planchas de corte', 'Plancha de corte'],
  ['max="30" value="30"', 'max="9" value="9"'], ['FIN = 30', 'FIN = 9'], ['value="24" step="1"', 'value="48" step="1"'], ['value="-42" step="1"', 'value="-62" step="1"'],
  ['nave_mecanica_plancha_${pl+1}', 'prueba_ajuste'], [' de la plancha ${n}`', '`'], ['Plancha ${n}, ${tono', 'Una plancha de ${tono'], [' más 2 guías y 2 cartulinas. Armada mide ${d[0]} × ${d[1]} × ${d[2]} mm.', ' de prueba, más dos tramos de varilla de 6 mm.'],
  ['(-4*m.s, 0, (-18 + 22*num(\'sepa\')/100)*m.s)', '(50*m.s, 0, 0)'], ['610 + 420', '440 + 0'],
]);
w('prueba_ajuste_visor.html', html.replace('/*__COMUN__*/', () => limpio(lee(N+'comun.js'))).replace('/*__GEOMETRIA__*/', () => limpio(lee(N+'geometria.js')).replace('const Nave =', 'const NaveReal =') + limpio(lee(path.join(__dirname, 'src/prueba.js')))).replace('/*__EXPORTAR__*/', () => limpio(exp)));
const m = Nave.construir(); w('prueba_ajuste.svg', X.svg(m, 0)); w('prueba_ajuste.dxf', X.dxf(m, 0)); const h = Nave.hojas(m)[0]; console.log(h.piezas.length, 'piezas', h.W, h.H, h.cabe);
if (process.argv[2] === 'json') console.log(JSON.stringify([2,3,4].flatMap(t => [-.2,.1,.4].flatMap(c => [.8,1,1.2].map(s => { const m = Nave.construir({t,c,s}); return {k: [t,c,s], m, h: Nave.hojas(m)[0], real: NaveReal.construir({t,c,s}).piezas.filter(p => /^A/.test(p.cod))}; })))));
