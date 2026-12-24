// Une las fuentes en un solo HTML y genera SVG, DXF y script de Blender con los valores iniciales. Uso: node construir.js
const fs = require('fs'), path = require('path'), d = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8'), w = (f, t) => fs.writeFileSync(path.join(__dirname, f), t);
global.Escorpion = require('./src/geometria.js'); const X = require('./src/exportar.js'), pl = d('blender_plantilla.py');
const limpio = s => s.replace(/^if \(typeof module.*$/m, '');
w('escorpion_visor.html', d('visor.html').replace('/*__GEOMETRIA__*/', () => limpio(d('geometria.js'))).replace('/*__EXPORTAR__*/', () => limpio(d('exportar.js'))).replace('/*__PLANTILLA__*/', () => JSON.stringify(pl)));
const m = Escorpion.construir(); w('escorpion.svg', X.svg(m)); w('escorpion.dxf', X.dxf(m)); w('escorpion_blender.py', X.blender(m, pl));
console.log(m.piezas.length, 'piezas');
