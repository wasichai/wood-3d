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
if(p.ala){const i=p.ala>0?1:2;
 if(p.cod[0]=='A'){const M={...p.M,o:[p.M.o[0],p.M.o[1],p.M.o[2]-K/2]};jo+=(i==1?'  // Las alas giran juntas por los engranes ocultos: 20° adelante a 35° atrás\n':'')+lugar(c,M)+(i==1?`  joint alas = revolute(lugar_a1, a1.sitio, limit: -20..35 deg, at: 0 deg, same_way: true)\n`:`  joint ala_derecha = revolute(lugar_a2, a2.sitio, follows: alas, ratio: -1, same_way: true)\n`)}
 else jo+=`  joint une_${c} = fixed(a${i}.${{1:'encima',2:'encima',3:'debajo',4:'debajo',5:'cresta',6:'cresta'}[p.cod[1]]}, ${c}.sitio, same_way: true)\n`}
else if(p.torre)jo+=p.cod=='R1'?`  // La torreta decorativa gira libre en la tapa\n${lugar(c,p.M)}  joint torreta = revolute(lugar_r1, r1.sitio, limit: -180..180 deg, at: 0 deg, same_way: true)\n`:`  joint une_${c} = fixed(r1.${p.cod=='R2'?'encima':'tapa'}, ${c}.sitio, same_way: true)\n`;
else jo+=lugar(c,p.M)+`  joint une_${c} = fixed(lugar_${c}, ${c}.sitio, same_way: true)\n`;}
// comprado
const comp=(f,t,mat,den,col,des,cuerpo)=>w(f+'.part.txt',`partdown 2\npart "${t}" {\n  material "${mat}" (density: ${den} kg/m3)\n  color "${col}"\n  bought\n  designation "${des}"\n${cuerpo}  frame sitio = place(origin: [0, 0, 0], z: [0, 0, 1], x: [1, 0, 0])\n}\n`);
const cil=(k,d,z,h,x='')=>`  sketch ${k}_s on xy(${z}) {\n    disco = circle(d: ${d})\n  }\n  ${k} = extrude(${k}_s, ${h}${x})\n`;
comp('eje','Eje de ala','Beech',700,'#dcb884','Varilla de madera de 6 mm, tramo de 9.3 mm','  // Corto para que C2 y C5 lo tapen\n'+cil('varilla',6,0,9.3));
comp('eje_torreta','Eje de torreta','Beech',700,'#dcb884','Varilla de madera de 6 mm, tramo de 12 mm',cil('varilla',6,0,12));
comp('pila','Pila','304 stainless',3100,'#c9ced4','Pila CR2032 de 3 V','  // Botón de 20 mm\n'+cil('boton',20,0,3.2));
comp('led','LED','Epoxy',1200,'#ff9a4d','LED de 5 mm y unos 3 V','  // Base y cuerpo; las patas van por los canales\n'+cil('base',5.8,0,1)+cil('cuerpo',5,1,7.6,'').replace('cuerpo = extrude(cuerpo_s, 7.6)','cuerpo = extrude(cuerpo_s, 7.6)'));
comp('tornillo','Tornillo de la tapa','Steel',7850,'#b9bec4','Tornillo para madera de 3 × 8 mm, cabeza plana por debajo','  // Vástago dibujado al diámetro del agujero guía; la rosca real muerde C6 y C5\n'+cil('vastago',1.96,-8,8)+cil('cabeza',5.4,0,1.8));
const pon=(u,f,o,W=[0,0,1],U=[1,0,0])=>{use+=`  use ${u} = part("${f}.part")\n`;jo+=lugar(u,{o,W,U})+`  joint une_${u} = fixed(lugar_${u}, ${u}.sitio, same_way: true)\n`};
jo+='  // Ejes, tornillos y luces\n';pon('eje_1','eje',[m.XP,m.RP,6]);pon('eje_2','eje',[m.XP,-m.RP,6]);
use+='  use eje_torreta = part("eje_torreta.part")\n';jo+='  joint une_eje_torreta = fixed(r1.eje, eje_torreta.varilla_base, same_way: true)\n';
fs.appendFileSync; let et=fs.readFileSync(R+'eje_torreta.part.txt','utf8').replace(/}\n$/,'  frame varilla_base = place(origin: [0, 0, 6], z: [0, 0, 1], x: [1, 0, 0])\n}\n');w('eje_torreta.part.txt',et);
pon('tornillo_1','tornillo',[92,0,24.3]);pon('tornillo_2','tornillo',[-124,0,24.3]);pon('pila','pila',[-24,0,15.3]);
[36,12,-12,-36].forEach((y,i)=>pon('led_'+(i+1),'led',[-129.5,y,18.25],[-1,0,0],[0,1,0]));
w('main.asm.txt',`partdown 2\nassembly "Nave mecánica de triplay" {\n${use}${jo}  check no_collisions()\n}\n`);
const up=(l,on,o={})=>l.map(a=>({add:a,on,from:'+z',...o})),G={glue:true};
w('build_it.tab.txt',JSON.stringify({title:'Build it',about:'Corta, encola y arma la nave',show:'build',format:'3.154',cut:{laser:{sheet:[600,400]}},
buy:[{name:'Triplay claro de 3 mm, hoja de 600 × 400 mm',note:'Todo lo claro cabe en una hoja con el SVG del visor. La descarga de esta página acomoda distinto y puede pedir más.',count:1},{name:'Triplay oscuro de 3 mm, hoja de 600 × 400 mm',note:'Mide el espesor de las dos maderas antes de cortar.',count:1},{name:'Cartulina de 0.3 mm, tamaño A4',count:1},{name:'Pegamento blanco para madera',count:1},{name:'Cable fino y cinta de cobre',note:'Para unir los 4 LED en paralelo con la pila',count:1},{name:'Lija de grano 240',count:1}],
tools:['Calibre','Prensas pequeñas','Desarmador','Pinzas'],inputs:[],
steps:[{title:'Prueba en seco A1, A2 y C3',note:'Usa las dos varillas como ejes.\nLas alas deben girar juntas sin trabarse.',show:['a1','a2','c3','eje_1','eje_2']},
{title:'Encola C1, C2 y C3',note:'Alinea las ranuras en cruz con M1 y M2.\nRetíralas antes de que seque.',moves:[{on:'c1',up:'+z'},...up(['c2'],'c1',G),...up(['c3'],'c2',G)]},
{title:'Pon los dos ejes',note:'Pegamento solo dentro de C3.',moves:up(['eje_1','eje_2'],'c3',G)},
{title:'Encola cartulina y separadores',note:'La cartulina deja aire para que las alas no rocen.\nAlinea S2 con las guías G1 y G2 del visor.',moves:[...up(['k1','k2'],'c3',G),...up(['s1'],'k1',G),...up(['s2'],'k2',G)]},
{title:'Baja las alas sin pegamento',note:'Con las dos rectas, el diente central de A1 entra en el hueco de A2.',moves:up(['a1','a2'],'c3')},
{title:'Encola C4 y prueba el giro',note:'Pegamento solo en S1, S2 y las puntas de los ejes.\nMueve las alas antes de que seque.',moves:up(['c4'],'s2',G)},
{title:'Encola C5 y C6',moves:[...up(['c5'],'c4',G),...up(['c6'],'c5',G)]},
{title:'Mete las aletas F1 y F2',note:'Retira antes las guías.',moves:up(['f1','f2'],'c6',G)},
{title:'Pega la placa y los marcos',note:'E1 entra sobre las espigas desde atrás.\nN1 a N4 van sobre sus marcas.',moves:[{add:'e1',on:'c5',from:'-x',glue:true},...['n1','n2','n3','n4'].map(a=>({add:a,on:'e1',from:'-x',glue:true}))]},
{title:'Pega el blindaje de las alas',note:'W3 y W4 van por debajo.\nQue no llegue pegamento al casco.',moves:[...up(['w1'],'a1',G),...up(['w2'],'a2',G),...up(['w5'],'w1',G),...up(['w6'],'w2',G),{add:'w3',on:'a1',from:'-z',glue:true},{add:'w4',on:'a2',from:'-z',glue:true}]},
{title:'Coloca los LED y la pila',note:'Respeta la polaridad y aísla los contactos.\nPrueba la luz antes de cerrar.\nUna pila botón tragada puede matar en horas: guárdala lejos de los niños.',moves:up(['led_1','led_2','led_3','led_4','pila'],'c5')},
{title:'Arma la tapa',note:'Pon D2 en C6 sin pegamento.\nEncola D1 solo sobre D2, y luego D3 sobre D1.',moves:[...up(['d2'],'c6'),...up(['d1'],'d2',G),...up(['d3'],'d1',G)]},
{title:'Atornilla siempre la tapa',note:'Los dos tornillos están pensados para que un niño no llegue a la pila.',moves:up(['tornillo_1','tornillo_2'],'d1',{by:'screw',with:'screwdriver'})},
{title:'Arma y coloca la torreta',note:'Encola R1, R2 y R3 a la varilla.\nLa varilla gira libre en la tapa: ahí no pongas pegamento.',moves:[...up(['r1'],'d1'),{add:'eje_torreta',on:'r1',from:'+z',glue:true},...up(['r2'],'r1',G),...up(['r3'],'r2',G)]},
{title:'Arma la base aparte',note:'Encola B2 sobre B1.\nMete M1 y cruza M2 desde arriba.',show:['b1','b2','m1','m2']},
{title:'Une la nave y la base',note:'Sin pegamento. El mástil entra en la ranura en cruz.',moves:[{add:'m2',on:'c1',from:'-z'},{add:'m1',on:'c1',from:'-z'},{add:'b2',on:'m1',from:'-z'},{add:'b1',on:'b2',from:'-z'}]}]},null,1));
w('try_it.tab.txt',JSON.stringify({title:'Try it',about:'Mueve las alas y gira la torreta',show:'world',format:'3.154',physics:8,result:'simulated',place:'desk',
joints:{alas:{friction:'0.01 N·m'},torreta:{friction:'0.002 N·m'}},
grips:{a1:{kind:'edge',at:[-15,125,0],from:[0,1,0],thumb:[0,0,1]}},
camera:{from:[40,12],at:[0,0,5],span:470},
scenes:[{title:'Alas y torreta',seconds:9,expect:['design stays upright'],inputs:[],steps:[
{t:.5,for:1.8,drive:'alas',to:35,most:'0.3 N·m',button:'Alas atrás'},{t:3,for:2,drive:'alas',to:-20,most:'0.3 N·m',button:'Alas adelante'},{t:6,for:2,drive:'torreta',to:120,most:'0.05 N·m',button:'Girar torreta'}]},
{title:'Empujón lateral',seconds:4,expect:['design stays upright'],inputs:[],steps:[{t:1,for:.12,push:['design',0,60,18],force:[0,'-0.6 N',0],button:'Empujar la nave'}]}]},null,1));
w('design.json',JSON.stringify({v:1,createdOnFiles:{v:1,at:new Date().toISOString().slice(0,19)+'Z'},title:'Nave mecánica de triplay',units:'metric',couldInjure:true,risks:[],suggest:[{title:'Try it',about:'Mueve las alas y gira la torreta'},{title:'Build it',about:'Corta, encola y arma la nave'}]},null,1));
console.log(ps.length,'piezas');
