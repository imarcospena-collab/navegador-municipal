/* Pruebas de escenario-motor.js. Uso: node mapa/pruebas/escenarios.test.js */
'use strict';
const p = require('path'), D = f => require(p.join(__dirname, '..', f)), fs = require('fs');
const J = f => JSON.parse(fs.readFileSync(p.join(__dirname, '..', f), 'utf8'));
const E = D('escenario-motor.js'), R = J('resultados.json').data, X = J('extra.json'), N = J('pres-noche.json');
const mun = J('municipios.geojson').features.map(f => f.properties.id).sort(), prv = J('provincias.geojson').features.map(f => f.properties.id).sort();
const M = E.make({ sen: { ids: prv, recs: R.senador }, alc: { ids: mun, recs: R.alcalde }, pres: { ids: [...prv, E.EXT], recs: E.presByProv(X.pres) } });
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  ✗ ' + m); } };
const tot = c => Object.values(c.n).reduce((a, b) => a + b[0], 0) + c.und, near = (a, b, t) => Math.abs(a - b) <= t;

// Ganadores de 2024: los mismos que muestra la pared
let s = { ...E.fresh('alc'), b: 'r24' }, c = M.count('alc', s);
ok(c.N === 159 && c.und === 1 && c.undIds[0] === 'La Victoria|Santo Domingo', 'alcaldías: 158 con ganador y La Victoria en disputa');
ok(c.n.PRM[0] === 132 && c.n.PLD[0] === 15 && c.n.FP[0] === 8, 'alcaldías 2024: PRM 132, PLD 15, FP 8');
s = { ...E.fresh('sen'), b: 'r24' }; c = M.count('sen', s); ok(c.und === 0 && tot(c) === 32, 'senado 2024: 32 con ganador'); console.log('  Senado 2024:', c.order.map(k => k + ' ' + c.n[k][0]).join(' · '));
ok(M.flips('sen', s).length === 0 && M.flips('alc', { ...E.fresh('alc'), b: 'r24' }).length === 0, 'sin cambios frente a 2024');
// Todos los puntos de partida suman el total
for (const lv of ['sen', 'alc']) for (const [b] of E.BASES.race) for (const uni of [false, true]) { c = M.count(lv, { ...E.fresh(lv), b, uni }); ok(tot(c) === c.N, `${lv} ${b} suma ${c.N}`); ok(!uni || (!c.n.FP && !c.n.PLD), 'juntos: FP y PLD no salen sueltos'); }
ok(M.count('sen', { ...E.fresh('sen'), b: 'blank' }).und === 32, 'en blanco: 32 en disputa');
// Ajuste: siempre suma 1 y nadie baja de cero
for (const d of [{ PRM: -25 }, { PRM: 25, FP: 25, PLD: 25 }, { FP: 12.5 }, { PLD: -25, FP: -25 }]) for (const id of prv) { const a = E.adjust(M.shares('sen', '2024', id), d); ok(near(Object.values(a).reduce((x, y) => x + y, 0), 1, 1e-9) && Object.values(a).every(v => v >= 0), 'ajuste suma 1: ' + id); }
// A mano: manda sobre la base y vuelve igual por el enlace
s = E.fresh('sen'); s.o = { Azua: ['FP', 2], Santiago: [null, 0], 'Distrito Nacional': ['PLD', 1] }; s.d = { PRM: -4.5 }; s.n = 'Ñandú «prueba» <b>';
ok(M.race('sen', 'Azua', s).p === 'FP' && M.race('sen', 'Santiago', s).r === 0, 'cambio a mano');
let u = M.unpack(M.pack('sen', s)); ok(u && u.lv === 'sen' && JSON.stringify(M.count('sen', u.st)) === JSON.stringify(M.count('sen', s)) && u.st.n === s.n, 'enlace del Senado, ida y vuelta');
const all = E.fresh('alc'); mun.forEach((id, i) => all.o[id] = [['PRM', 'FP', 'PLD'][i % 3], 1 + i % 3]); ok(M.pack('alc', all).length < 1800, 'enlace con 159 cambios cabe: ' + M.pack('alc', all).length);
u = M.unpack(M.pack('alc', all)); ok(JSON.stringify(M.count('alc', u.st)) === JSON.stringify(M.count('alc', all)), 'enlace de alcaldías, ida y vuelta');
for (const x of ['', 'basura', 'e30', Buffer.from('{"v":1,"l":"constructor","k":1}').toString('base64')]) ok(M.unpack(x) === null, 'enlace malo se ignora');
const evil = M.unpack(Buffer.from(JSON.stringify({ v: 1, l: 'sen', k: 32, b: 'zz', d: { PRM: 'x', FP: 999 }, o: { '<img>.3': [1], 'PRM.9': [1], 'PRM.3': [1, 99] } })).toString('base64'));
ok(evil.st.b === 'm24' && evil.st.d.FP === E.MAXD && Object.keys(evil.st.o).length === 1, 'enlace con valores raros se limpia');
// Presidencial
s = E.fresh('pres'); let t = M.nat(s), z = {}, w = 0; for (const o of [N.dom24, N.ext24]) for (const k in o) { const q = E.MAIN.includes(k) ? k : 'OTROS'; z[q] = (z[q] || 0) + o[k]; w += o[k]; }
for (const k in z) ok(near(t.sh[k], z[k] / w, 1e-6), `presidencial 2024 ${k} ${(t.sh[k] * 100).toFixed(2)}`); ok(t.w === w, 'votos 2024');
ok(near(M.nat({ ...s, b: '20' }).sh.PRM, .519, .001), 'presidencial 2020 sin exterior');
for (const q of ['PRM', 'FP']) { const x = M.need(s, q); ok(near(M.nat(s, { [q]: x }).sh[q], .5, 1e-4), `umbral ${q}: ${x.toFixed(2)} pts`); }
ok(M.need(s, 'PRM') < 0 && M.need(s, 'FP') > 0, 'signo del umbral');
s.o = { Azua: { FP: 7 }, Exterior: { PRM: -5 } }; s.c = { PRM: 'Ana' }; u = M.unpack(M.pack('pres', s)); ok(near(M.nat(u.st).sh.FP, M.nat(s).sh.FP, 1e-12) && u.st.c.PRM === 'Ana', 'enlace presidencial, ida y vuelta');
console.log(bad ? `${bad} de ${n} fallaron` : `Todas las pruebas pasaron (${n})`); process.exit(bad ? 1 : 0);
