const D=__dirname+'/../src/';global.Comun=require(D+'comun.js');const m=require(D+'geometria.js').construir(),fs=require('fs'),R=process.argv[2]+'/project/';
const n=x=>+(+x).toFixed(4),P=l=>'['+l.map(p=>`[${n(p[0])}, ${n(p[1])}]`).join(', ')+']',v=a=>'['+a.map(n).join(', ')+']',w=(f,t)=>fs.writeFileSync(R+f,t);
const lisa=l=>{const o=[];l.forEach(p=>{const q=o[o.length-1];if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>.02)o.push(p)});const a=o[0],b=o[o.length-1];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.02)o.pop();return o};
const circ=a=>{if(a.length<12)return;const X=a.reduce((s,p)=>s+p[0],0)/a.length,Y=a.reduce((s,p)=>s+p[1],0)/a.length,r=a.map(p=>Math.hypot(p[0]-X,p[1]-Y));return Math.max(...r)-Math.min(...r)<.01&&`circle(d: ${n(2*r[0])}, center: [${n(X)}, ${n(Y)}])`};
const MAT={claro:['Birch plywood','#e9cf9f'],oscuro:['Walnut plywood','#74452a'],cartulina:['Cardstock','#e9eef0']};
let use='',jo='';const lugar=(c,M)=>`  frame lugar_${c} = place(origin: ${v(M.o)}, z: ${v(M.W)}, x: ${v(M.U)})\n`;
const K=.3,ps=m.piezas.filter(p=>!/^G/.test(p.cod));
for(const p of ps){const c=p.cod.toLowerCase(),[mat,col]=MAT[p.tono],e=p.esp||3,g=!p.papel;
w(c+'.part.txt',`partdown 2
part "${p.cod} ${p.nombre}" {
  material "${mat}" (density: ${p.papel?700:p.tono=='oscuro'?600:650} kg/m3)
  color "${col}"
  made by laser${g?' then engrave':''}
  ${g?`or made by cnc_router then engrave, material "${mat}" (density: ${p.tono=='oscuro'?600:650} kg/m3), warning "Las esquinas interiores quedan redondas y hay que limarlas"`:'or made by "Corte a mano con navaja"'}
  // why: las ranuras son para este espesor; si cambia, el visor paramétrico las recalcula
  let espesor = ${e}
  // Silueta con sus ranuras y agujeros
  sketch contorno on xy {
    borde = polygon(${P(lisa(p.cont))})
${p.agujeros.map((a,i)=>`    hueco_${i+1} = ${circ(a)||`polygon(${P(lisa(a))})`}\n`).join('')}    pieza = borde${p.agujeros.map((_,i)=>` - hueco_${i+1}`).join('')}
  }
  placa = extrude(contorno, espesor, both: true)
${g?`  // Código y líneas decorativas, grabado superficial
  sketch grabado_plan on xy(espesor / 2) {
    lineas = ${p.grab.map(l=>`stroke(${P(l)}, width: 0.3)`).join(' + ')}
  }
  grabado = cut(grabado_plan, depth: 0.3)
`:''}  frame sitio = place(origin: [0, 0, 0], z: [0, 0, 1], x: [1, 0, 0])
${/^A/.test(p.cod)?`  // Asientos del blindaje, que gira con el ala
  frame encima = place(origin: [0, 0, 3], z: [0, 0, 1], x: [1, 0, 0])
  frame cresta = place(origin: [0, 0, 6], z: [0, 0, 1], x: [1, 0, 0])
  frame debajo = place(origin: [0, 0, -3], z: [0, 0, 1], x: [1, 0, 0])
`:''}${p.cod=='R1'?`  // Asientos de lo que gira con la torreta
  frame encima = place(origin: [0, 0, 3], z: [0, 0, 1], x: [1, 0, 0])
  frame tapa = place(origin: [0, 0, 6], z: [0, 0, 1], x: [1, 0, 0])
  frame eje = place(origin: [0, 0, -1.5], z: [0, 0, 1], x: [1, 0, 0])
`:''}}
`);
use+=`  use ${c} = part("${c}.part")\n`;
jo+=lugar(c,p.M)+`  joint une_${c} = fixed(lugar_${c}, ${c}.sitio, same_way: true)\n`;}
w('main.asm.txt',`partdown 2\nassembly "Nave en capas de triplay" {\n${use}${jo}  check no_collisions()\n}\n`);
const up=(l,on,o={})=>l.map(a=>({add:a,on,from:'+z',...o})),G={glue:true},de=(a,on,from)=>({add:a,on,from,glue:true});
w('build_it.tab.txt',JSON.stringify({title:'Build it',about:'Corta, encola y arma la nave',show:'build',format:'3.154',cut:{laser:{sheet:[600,400]}},
buy:[{name:'Triplay claro de 3 mm, hoja de 600 × 400 mm',note:'Todo lo claro cabe en una hoja con el SVG del visor, que incluye las guías G1 y G2. La descarga de esta página no las trae y acomoda distinto.',count:1},{name:'Triplay oscuro de 3 mm, hoja de 600 × 400 mm',note:'Mide el espesor de las dos maderas antes de cortar.',count:1},{name:'Pegamento blanco para madera',count:1},{name:'Cera o cinta',note:'Para que las guías no se peguen',count:1},{name:'Lija de grano 240',count:1}],
tools:['Calibre','Prensas pequeñas o peso plano'],inputs:[],
steps:[{title:'Prueba en seco G1 y L10',note:'La guía debe entrar a mano, sin bailar.\nCorta estas dos primero.',show:['l10']},
{title:'Encola las capas L1 a L4',note:'Baja cada capa por las guías G1 y G2, enceradas.\nPoco pegamento cerca de las ranuras.',moves:[{on:'l1',up:'+z'},...up(['l2'],'l1',G),...up(['l3'],'l2',G),...up(['l4'],'l3',G)]},
{title:'Encola las alas L5 y L6',note:'Apoya las alas en retazos de 12 mm antes de prensar.',moves:[...up(['l5'],'l4',G),...up(['l6'],'l5',G)]},
{title:'Encola las capas L7 a L10',note:'Prensa con peso plano y espera a que agarre.',moves:[7,8,9,10].flatMap(i=>up(['l'+i],'l'+(i-1),G))},
{title:'Mete las aletas F1 y F2',note:'Saca antes las guías.\nCada aleta atraviesa las 10 capas.',moves:up(['f1','f2'],'l10',G)},
{title:'Pega las vainas sobre las alas',note:'Alinea las ranuras con las guías.\nPrimero los cañones decorativos, luego la tapa y la cresta.',moves:[...up(['k1','k2'],'l6',G),...up(['v1'],'k1',G),...up(['v2'],'k2',G),...up(['v3'],'v1',G),...up(['v4'],'v2',G)]},
{title:'Pega las vainas por debajo',note:'Usa las mismas guías.',moves:[de('v5','l5','-z'),de('v6','l5','-z'),de('v7','v5','-z'),de('v8','v6','-z')]},
{title:'Mete las aletas F3 y F4',note:'Saca antes las guías.\nCada aleta atraviesa las 7 capas de su vaina.',moves:[...up(['f3'],'v3',G),...up(['f4'],'v4',G)]},
{title:'Pon los marcos de las toberas',note:'Empuja parejo por los dos lados: sus paredes miden unos 3 mm.',moves:[de('t1','l5','-x'),de('t2','l5','-x'),de('t3','t1','-x'),de('t4','t2','-x')]},
{title:'Arma la base aparte',note:'Encola B2 sobre B1.\nMete M1 y cruza M2 desde arriba.',show:['b1','b2','m1','m2']},
{title:'Une la nave y la base',note:'Sin pegamento. El mástil entra en la ranura en cruz.',moves:[{add:'m2',on:'l1',from:'-z'},{add:'m1',on:'l1',from:'-z'},{add:'b2',on:'m1',from:'-z'},{add:'b1',on:'b2',from:'-z'}]}]},null,1));
w('try_it.tab.txt',JSON.stringify({title:'Try it',about:'Empuja la nave y mira si se vuelca',show:'world',format:'3.154',physics:8,result:'simulated',place:'desk',
camera:{from:[40,12],at:[0,0,10],span:480},
scenes:[{title:'Empujón a la aleta',seconds:4,expect:['design stays upright'],inputs:[],steps:[{t:1,for:.12,push:['design',-90,0,'all.zmax - 15'],force:[0,'0.6 N',0],button:'Empujar la aleta'}]}]},null,1));
w('design.json',JSON.stringify({v:1,createdOnFiles:{v:1,at:new Date().toISOString().slice(0,19)+'Z'},title:'Nave en capas de triplay',units:'metric',couldInjure:true,risks:[],suggest:[{title:'Try it',about:'Empuja la nave y mira si se vuelca'},{title:'Build it',about:'Corta, encola y arma la nave'}]},null,1));
console.log(ps.length,'piezas');
