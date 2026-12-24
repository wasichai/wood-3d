// Une las fuentes en un solo HTML y genera SVG y DXF por plancha con los valores iniciales. Uso: node construir.js
const fs = require('fs'), path = require('path'), d = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8'), w = (f, t) => fs.writeFileSync(path.join(__dirname, f), t);
global.Comun = require('./src/comun.js'); global.Nave = require('./src/geometria.js'); const X = require('./src/exportar.js');
const limpio = s => s.replace(/^if \(typeof module.*$/m, '');
w('nave_mecanica_visor.html', d('visor.html').replace('/*__COMUN__*/', () => limpio(d('comun.js'))).replace('/*__GEOMETRIA__*/', () => limpio(d('geometria.js'))).replace('/*__EXPORTAR__*/', () => limpio(d('exportar.js'))));
const m = Nave.construir(); Nave.hojas(m).forEach((h, i) => { w(`nave_mecanica_plancha_${i+1}.svg`, X.svg(m, i)); w(`nave_mecanica_plancha_${i+1}.dxf`, X.dxf(m, i)); console.log('plancha', i+1, h.tono, h.piezas.length, 'piezas', h.W, h.H, h.cabe); });
