/* Exportadores: leen las mismas piezas que el visor; una plancha por archivo. */
const Exportar = (() => {
  const n = v => (+v.toFixed(3)).toString();
  function svg(m, i) {
    const {W, H, piezas, tono} = Nave.hojas(m)[i];
    const d = (l, z) => 'M' + l.map(p => n(p[0]) + ' ' + n(H - p[1])).join('L') + (z ? 'Z' : '');
    const g = [], c = [];
    piezas.forEach(p => {
      const f = Nave.enHoja(p, m.s);
      g.push(`<path id="${p.cod}-grabado" d="${p.grab.map(l => d(l.map(f))).join('')}"/>`);
      c.push(`<g id="${p.cod}">${p.agujeros.map(a => `<path d="${d(a.map(f), 1)}"/>`).join('')}<path d="${d(p.cont.map(f), 1)}"/></g>`);
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<title>Nave mecánica, plancha ${i+1}, ${tono === "cartulina" ? "cartulina de 0.3 mm" : "triplay " + tono}: ${piezas.length} piezas, espesor ${n(m.t)} mm, holgura ${n(m.c)} mm, tamaño ${n(m.s*100)} %</title>
<g id="GRABADO" fill="none" stroke="#0000ff" stroke-width="0.1">
${g.join('\n')}
</g>
<g id="CORTE" fill="none" stroke="#ff0000" stroke-width="0.1">
${c.join('\n')}
</g>
</svg>`;
  }
  function dxf(m, i) {                                // DXF R12: polilíneas en mm, capas CORTE y GRABADO
    const {W, H, piezas} = Nave.hojas(m)[i], o = [];
    const e = (...a) => { for (let i = 0; i < a.length; i += 2) o.push(a[i], a[i+1]); };
    const capa = (nom, col) => e(0,'LAYER',2,nom,70,0,62,col,6,'CONTINUOUS');
    const poli = (l, nom, z) => {
      e(0,'POLYLINE',8,nom,66,1,10,'0.0',20,'0.0',30,'0.0',70,z?1:0);
      l.forEach(p => e(0,'VERTEX',8,nom,10,p[0].toFixed(4),20,p[1].toFixed(4),30,'0.0')); e(0,'SEQEND',8,nom);
    };
    e(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,9,'$EXTMIN',10,'0.0',20,'0.0',30,'0.0',9,'$EXTMAX',10,W+'.0',20,H+'.0',30,'0.0',0,'ENDSEC');
    e(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,'0.0',0,'ENDTAB',0,'TABLE',2,'LAYER',70,3);
    capa('0',7); capa('CORTE',1); capa('GRABADO',5); e(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
    piezas.forEach(p => { const f = Nave.enHoja(p, m.s);
      p.grab.forEach(l => poli(l.map(f), 'GRABADO', 0)); p.agujeros.forEach(a => poli(a.map(f), 'CORTE', 1)); poli(p.cont.map(f), 'CORTE', 1); });
    e(0,'ENDSEC',0,'EOF');
    return o.join('\r\n') + '\r\n';
  }
  return {svg, dxf};
})();
if (typeof module !== 'undefined') module.exports = Exportar;
