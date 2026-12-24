/* Utilidades 2D comunes. */
const Comun = (() => {
  const circulo = (x, y, r, n = 28) => Array.from({length: n}, (_, i) => [x + r*Math.cos(i*2*Math.PI/n), y + r*Math.sin(i*2*Math.PI/n)]);
  // media silueta (y >= 0, de proa a popa) -> contorno completo
  const espejo = h => h.concat(h.slice().reverse().filter(p => p[1] > 1e-9).map(p => [p[0], -p[1]]));
  const rect = (x0, y0, x1, y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  const mas = (x, y, a, b, w) => { const h = w/2; return [[x+a,y-h],[x+a,y+h],[x+h,y+h],[x+h,y+b],[x-h,y+b],[x-h,y+h],[x-a,y+h],[x-a,y-h],[x-h,y-h],[x-h,y-b],[x+h,y-b],[x+h,y-h]]; };
  // curva suave por puntos (Catmull-Rom)
  function suave(p, n = 8) {
    const o = [];
    for (let i = 0; i < p.length-1; i++) { const a = p[Math.max(0,i-1)], b = p[i], c = p[i+1], d = p[Math.min(p.length-1,i+2)];
      for (let k = 0; k < n; k++) { const t = k/n; o.push([0,1].map(j => .5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t))); } }
    return o.concat([p[p.length-1]]);
  }
  // línea paralela a una polilínea, a distancia d hacia la derecha del avance
  function paralela(l, d) {
    const N = l.slice(1).map((p,i) => { const x = p[0]-l[i][0], y = p[1]-l[i][1], m = Math.hypot(x,y); return [y/m, -x/m]; });
    return l.map((p,i) => { const a = N[Math.max(0,i-1)], b = N[Math.min(N.length-1,i)], k = d/(1+a[0]*b[0]+a[1]*b[1]); return [p[0]+(a[0]+b[0])*k, p[1]+(a[1]+b[1])*k]; });
  }
  const LETRAS = { // un solo trazo, rejilla 4 x 6
    L:[[0,6,0,0,4,0]], V:[[0,6,2,0,4,6]], K:[[0,0,0,6],[4,6,0,2.6],[1.4,3.8,4,0]], F:[[0,0,0,6,4,6],[0,3,3,3]], M:[[0,0,0,6,2,3,4,6,4,0]],
    T:[[2,0,2,6],[0,6,4,6]], B:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3],[3,3,4,2,4,1,3,0,0,0]], G:[[4,5,3,6,1,6,0,5,0,1,1,0,3,0,4,1,4,3,2,3]],
    A:[[0,0,2,6,4,0],[1,2,3,2]], C:[[4,1,3,0,1,0,0,1,0,5,1,6,3,6,4,5]], D:[[0,0,0,6,2.6,6,4,4.6,4,1.4,2.6,0,0,0]], E:[[4,0,0,0,0,6,4,6],[0,3,3,3]],
    N:[[0,0,0,6,4,0,4,6]], R:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3],[2,3,4,0]], S:[[0,1,1,0,3,0,4,1,4,2,3,3,1,3,0,4,0,5,1,6,3,6,4,5]], W:[[0,6,1,0,2,4,3,0,4,6]],
    0:[[1,0,0,1,0,5,1,6,3,6,4,5,4,1,3,0,1,0]], 1:[[1,5,2,6,2,0],[1,0,3,0]], 2:[[0,5,1,6,3,6,4,5,4,4,0,0,4,0]], 3:[[0,6,4,6,2,3.5,4,2,4,1,3,0,1,0,0,1]],
    4:[[3,0,3,6,0,2,4,2]], 5:[[4,6,0,6,0,3.4,3,3.4,4,2.4,4,1,3,0,0,0]], 6:[[4,6,1,5,0,3,0,1,1,0,3,0,4,1,4,2,3,3,0,3]], 7:[[0,6,4,6,1,0]],
    8:[[1,3,0,4,0,5,1,6,3,6,4,5,4,4,3,3,1,3,0,2,0,1,1,0,3,0,4,1,4,2,3,3]], 9:[[4,3,1,3,0,4,0,5,1,6,3,6,4,5,4,3,3,1,0,0]] };
  function texto(s, cx, cy, h) {
    const k = h/6, an = (s.length*5.4-1.4)*k, out = [];
    [...s].forEach((ch,i) => LETRAS[ch].forEach(l => { const p = []; for (let j = 0; j < l.length; j += 2) p.push([cx-an/2+(i*5.4+l[j])*k, cy-h/2+l[j+1]*k]); out.push(p); }));
    return out;
  }
  const cruz = (U,V) => [U[1]*V[2]-U[2]*V[1], U[2]*V[0]-U[0]*V[2], U[0]*V[1]-U[1]*V[0]];
  return {circulo, espejo, rect, mas, suave, paralela, texto, cruz};
})();
if (typeof module !== 'undefined') module.exports = Comun;
