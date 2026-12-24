/* Pruebas de reglas.js. Uso: node mapa/pruebas/reglas.test.js
   1) Casos fijos: boletines reales de 2020 y 2024, rangos, tendencia, segunda vuelta, deriva.
   2) Calibración: repite 2,400 noches guardadas (repeticiones.json, orden realista y aleatorio) y comprueba
      que las metas del manual se cumplen con este mismo código. */
'use strict';
const path = require('path');
const R = require(path.join(__dirname, '..', 'reglas.js'));
const REP = require(path.join(__dirname, 'repeticiones.json'));

let fallos = 0, pruebas = 0;
function ok(cond, msg) { pruebas++; if (!cond) { fallos++; console.log('  ✗ ' + msg); } }
function cerca(a, b, tol, msg) { ok(Math.abs(a - b) <= tol, `${msg}: ${a.toFixed(2)} vs ${b} (±${tol})`); }
const sh = (o) => Object.entries(o).map(([k, v]) => ({ k, c: v / 100 }));

console.log('1) Casos fijos');
// Rangos
[[4.9, null], [5, 3], [9.9, 3], [10, 2.5], [29.9, 2.5], [30, 2], [69.9, 2], [70, 1.5], [89.9, 1.5], [90, 1], [95, 0.5]]
  .forEach(([p, h]) => ok(R.rango(p) === h, `rango(${p}) = ${h}`));

// Boletín real 2024, 8:30 pm, 38.03% (desviaciones del brief: PRM +1.80, FP −1.94, PLD +0.25)
const b24 = { pct: 38.03, shares: sh({ PRM: 59.24, FP: 26.91, PLD: 10.64, OTROS: 3.21 }) };
const e24 = R.evaluar([b24], 'PRM');
cerca(e24.est.find(x => x.k === 'PRM').s * 100, 57.4, 0.15, '2024 PRM estimado');
cerca(e24.est.find(x => x.k === 'FP').s * 100, 29.0, 0.15, '2024 FP estimado');
cerca(e24.est.find(x => x.k === 'PLD').s * 100, 10.4, 0.15, '2024 PLD estimado');
[['PRM', 57.44], ['FP', 28.85], ['PLD', 10.39]].forEach(([k, f]) => {
  const s = e24.est.find(x => x.k === k).s * 100; ok(Math.abs(s - f) <= e24.h, `2024 ${k}: el final ${f} cae en el rango`);
});
ok(e24.tend === 'PRM', '2024: tendencia PRM');
ok(e24.sv === 'poco probable', '2024: segunda vuelta «poco probable»');
ok(e24.deriva === false, '2024: sin deriva (sin datos de tamaño)');

// Boletín real 2020, 8:36 pm, 23.6% (Abinader 54.07, Castillo 36.02, Leonel 8.80)
const b20 = { pct: 23.6, shares: sh({ PRM: 54.07, PLD: 36.02, FP: 8.80, OTROS: 1.11 }) };
const e20 = R.evaluar([b20], 'PRM');
cerca(e20.est.find(x => x.k === 'PRM').s * 100, 52.4, 0.15, '2020 PRM estimado');
cerca(e20.est.find(x => x.k === 'PLD').s * 100, 38.0, 0.15, '2020 PLD estimado');
[['PRM', 52.52], ['PLD', 37.46], ['FP', 8.90]].forEach(([k, f]) => {
  const s = e20.est.find(x => x.k === k).s * 100; ok(Math.abs(s - f) <= e20.h, `2020 ${k}: el final ${f} cae en el rango`);
});
ok(e20.tend === 'PRM', '2020: tendencia PRM');
ok(e20.sv === 'en el filo', '2020: segunda vuelta «en el filo»');

// Muy temprano
ok(R.evaluar([{ pct: 4, shares: b24.shares }], 'PRM').est === null, '4%: sin estimación');
// Tendencia: necesita ventaja ≥ 2 × rango
ok(R.tendencia([{ k: 'A', s: .452 }, { k: 'B', s: .41 }], 2, 40, false) === 'A', 'ventaja 4.2 ≥ 4 (rango 2): tendencia');
ok(R.tendencia([{ k: 'A', s: .452 }, { k: 'B', s: .41 }], 2.5, 20, false) === null, 'ventaja 4.2 < 5: sin tendencia');
ok(R.tendencia([{ k: 'A', s: .461 }, { k: 'B', s: .41 }], 2.5, 20, false) === 'A', 'ventaja 5.1 ≥ 5: tendencia');
ok(R.tendencia([{ k: 'A', s: .60 }, { k: 'B', s: .30 }], 2, 40, true) === null, 'con deriva: sin tendencia');
// Tendencia con histéresis: una vez mostrada se mantiene si el mismo líder conserva ventaja ≥ 1 × rango
ok(R.tendencia([{ k: 'A', s: .426 }, { k: 'B', s: .40 }], 2.5, 25, false, 'A') === 'A', 'se mantiene: ventaja 2.6 ≥ 2.5 con el mismo líder');
ok(R.tendencia([{ k: 'A', s: .42 }, { k: 'B', s: .40 }], 2.5, 25, false, 'A') === null, 'se retira: ventaja 2.0 < 2.5');
ok(R.tendencia([{ k: 'B', s: .43 }, { k: 'A', s: .40 }], 2.5, 25, false, 'A') === null, 'cambia el líder: no se hereda');
ok(R.tendencia([{ k: 'A', s: .60 }, { k: 'B', s: .30 }], 2, 40, true, 'A') === null, 'con deriva se retira aunque viniera de antes');
// Simulacro 2028 (escenario más probable, dic. 2026): la tendencia salía a las 19:00, se iba y volvía a las 22:00
const sim28 = [[12.35, { PRM: 43.42, FP: 34.32, PLD: 17.92, OTROS: 4.34 }], [24.1, { PRM: 43.03, FP: 35.31, PLD: 17.42, OTROS: 4.24 }], [37.47, { PRM: 42.73, FP: 36.1, PLD: 16.97, OTROS: 4.2 }],
  [50.45, { PRM: 42.56, FP: 36.51, PLD: 16.76, OTROS: 4.17 }], [62.23, { PRM: 42.34, FP: 36.86, PLD: 16.69, OTROS: 4.11 }], [80.31, { PRM: 42.03, FP: 37.32, PLD: 16.66, OTROS: 3.99 }]].map(([pct, o]) => ({ pct, shares: sh(o) }));
const tSim = sim28.map((_, j) => R.evaluar(sim28.slice(0, j + 1), 'PRM').tend);
ok(tSim.every(t => t === 'PRM'), `simulacro 2028: la tendencia PRM no se retira (${tSim.join(', ')})`);
// Segunda vuelta con histéresis
ok(R.segundaVuelta(.54, 2.5, 12, null) === 'en el filo', 'antes del 15%: siempre «en el filo»');
ok(R.segundaVuelta(.531, 2.5, 20, null) === 'poco probable', 'entra: extremo bajo 50.6 > 50.5');
ok(R.segundaVuelta(.529, 2.5, 20, null) === 'en el filo', 'no entra: extremo bajo 50.4');
ok(R.segundaVuelta(.515, 2, 40, 'poco probable') === 'poco probable', 'se mantiene: extremo bajo 49.5 > 49');
ok(R.segundaVuelta(.509, 2, 40, 'poco probable') === 'en el filo', 'sale: extremo bajo 48.9 < 49');
ok(R.segundaVuelta(.469, 2, 40, null) === 'probable', 'entra «probable»: extremo alto 48.9 < 49.5');
// Deriva por tamaño de los colegios contados
const tam = (pct, r, ncol = 2000) => ({ pct, ncol, val: Math.round(ncol * r * R.VAL_COL), shares: b24.shares });
const sinDeriva = R.evaluar([tam(10, 0.45), tam(20, 0.6)], 'PRM');
ok(!sinDeriva.deriva && sinDeriva.centro === 'corregido', 'tamaños habituales: sin deriva');
const conDeriva = R.evaluar([tam(10, 1.0), tam(20, 0.6)], 'PRM');
ok(conDeriva.deriva && conDeriva.centro === 'contado' && conDeriva.tend === null, 'colegios de tamaño normal al 10%: deriva, centrado en lo contado, sin tendencia');
ok(conDeriva.h > R.rango(20), 'con deriva el rango se amplía');
ok(R.evaluar([tam(10, 0.2)], 'PRM').deriva, 'colegios demasiado pequeños: deriva');
const conDeriva2 = (prm) => R.evaluar([tam(10, 1.0), tam(20, 0.6, 3000)].map(b => ({ ...b, shares: sh({ PRM: prm, FP: 92 - prm, PLD: 5, OTROS: 3 }) })), 'PRM');
ok(conDeriva2(62).sv === 'poco probable' && conDeriva2(53).sv === 'en el filo', 'con deriva la etiqueta usa el rango ampliado');


console.log('2) Calibración con las noches repetidas');
const CAD = REP.cad, KEYS = ['PRM', 'O1', 'O2', 'OTROS'];
function transformar(c, F, kind, target) { // mismo cambio que en el análisis: votos del PRM pasan a la oposición 1
  const g = kind === 'margen' ? (target + F[1] + F[0]) / (2 * F[0]) : target / F[0];
  return [c[0] * g, c[1] + c[0] * (1 - g), c[2], c[3]];
}
function noche(rep, year, kind, target) {
  const last = rep[rep.length - 1], tot = last.reduce((a, b) => a + b, 0), F = last.map(v => v / tot * 100);
  const hist = [], fin = kind ? transformar(last, F, kind, target) : last, ft = fin.reduce((a, b) => a + b, 0);
  rep.forEach((c0, j) => {
    const c = kind ? transformar(c0, F, kind, target) : c0, s = c.reduce((a, b) => a + b, 0);
    hist.push({ pct: CAD[j], ncol: Math.round(CAD[j] / 100 * REP.ncol[year]), val: s, shares: c.map((v, i) => ({ k: KEYS[i], c: v / s })) });
  });
  return { hist, final: fin.map(v => v / ft * 100) };
}
function recorrer(hist) { const out = []; for (let j = 0; j < hist.length - 1; j++) out.push(R.evaluar(hist.slice(0, j + 1), 'PRM')); return out; }

// a) Rangos: ~95% en las noches realistas; falsas alarmas de deriva
const cov = {}, tot = {}; let alarmas = 0, nP = 0;
for (const y of ['24', '20']) for (const rep of REP.sets['P' + y]) {
  const { hist, final } = noche(rep, y); nP++;
  const st = recorrer(hist); if (st.some(s => s && s.deriva)) alarmas++;
  st.forEach((s, j) => { if (!s || !s.est) return; [0, 1, 2].forEach(i => { const e = s.est.find(x => x.k === KEYS[i]); const p = CAD[j] + '|' + i; tot[p] = (tot[p] || 0) + 1; if (Math.abs(e.s * 100 - final[i]) <= s.h + 1e-9) cov[p] = (cov[p] || 0) + 1; }); });
}
const covs = CAD.slice(0, -1).map(p => [p, Math.min(...[0, 1, 2].map(i => (cov[p + '|' + i] || 0) / tot[p + '|' + i] * 100))]);
console.log('   cobertura (candidato menos cubierto) por % contado: ' + covs.map(([p, c]) => `${p}%:${c.toFixed(0)}`).join(' '));
ok(covs.every(([, c]) => c >= 93.5), 'rangos: cada punto contiene el final ≥ 93.5% (meta 95%)');
ok(alarmas / nP <= 0.01, `falsas alarmas de deriva ≤ 1% (${(alarmas / nP * 100).toFixed(1)}%)`);

// b) Orden aleatorio: la deriva salta pronto y el rango ampliado contiene el final
let det = 0, nR = 0, covR = 0, totR = 0, tendR = 0;
for (const y of ['24', '20']) for (const rep of REP.sets['R' + y]) {
  const { hist, final } = noche(rep, y); nR++; const st = recorrer(hist);
  if (st[1] && st[1].deriva) det++;
  st.forEach(s => { if (!s || !s.est) return; if (s.tend) tendR++; [0, 1, 2].forEach(i => { totR++; if (Math.abs(s.est.find(x => x.k === KEYS[i]).s * 100 - final[i]) <= s.h + 1e-9) covR++; }); });
}
ok(det === nR, `orden aleatorio: deriva detectada al 8% en ${det}/${nR} noches`);
ok(covR / totR >= 0.95, `orden aleatorio: el rango ampliado contiene el final (${(covR / totR * 100).toFixed(1)}%)`);
ok(tendR === 0, 'orden aleatorio: ninguna tendencia mostrada');

// c) Tendencia: el líder mostrado casi nunca pierde (meta < 1 de cada 100 noches), carreras cerradas
let peor = 0, peorEsc = '';
for (const M of [-4, -3, -2, -1, -0.5, 0.5, 1, 2, 3, 4]) for (const set of ['P24', 'P20', 'R24', 'R20']) {
  let mal = 0, n = 0;
  for (const rep of REP.sets[set]) {
    const { hist, final } = noche(rep, set.slice(1), 'margen', M), gan = final[0] > final[1] ? 'PRM' : 'O1';
    if (recorrer(hist).some(s => s && s.tend && s.tend !== gan)) mal++; n++;
  }
  if (mal / n > peor) { peor = mal / n; peorEsc = `${set} margen ${M}`; }
}
ok(peor < 0.01, `tendencia equivocada < 1% en todos los escenarios (peor: ${(peor * 100).toFixed(2)}% ${peorEsc})`);

// c2) Tendencia que aparece y luego se retira (con histéresis): meta < 3% de las noches
let retiradas = 0, nT = 0;
for (const M of [-6, -4, -3, -2, -1, 0.5, 1, 2, 3, 4, 6, 10]) for (const set of ['P24', 'P20']) for (const rep of REP.sets[set]) {
  const { hist } = noche(rep, set.slice(1), 'margen', M), t = recorrer(hist).map(s => s && s.tend); nT++;
  let vis = false, ret = false; for (const x of t) { if (x) vis = true; else if (vis) ret = true; } if (ret) retiradas++;
}
console.log(`   tendencia retirada en ${(retiradas / nT * 100).toFixed(2)}% de las noches realistas`);
ok(retiradas / nT < 0.03, `tendencia que se retira < 3% (${(retiradas / nT * 100).toFixed(2)}%)`);

// d) Segunda vuelta: la etiqueta clara nunca contradice el final; no va y viene
let malSV = 0, nSV = 0, vaivenes = 0;
for (const T of [47, 48, 49, 49.5, 50.5, 51, 52, 53]) for (const set of ['P24', 'P20', 'R24', 'R20']) for (const rep of REP.sets[set]) {
  const { hist, final } = noche(rep, set.slice(1), 'cuota', T), st = recorrer(hist).map(s => s && s.sv);
  nSV++; if (st.some(l => (l === 'poco probable' && final[0] <= 50) || (l === 'probable' && final[0] > 50))) malSV++;
  for (let j = 1; j < st.length; j++) if (st[j - 1] && st[j - 1] !== 'en el filo' && st[j] !== st[j - 1]) { vaivenes++; break; }
}
ok(malSV / nSV < 0.01, `segunda vuelta: etiqueta clara equivocada < 1% (${(malSV / nSV * 100).toFixed(2)}%)`);
ok(vaivenes / nSV < 0.01, `segunda vuelta: etiqueta clara que luego cambia < 1% (${(vaivenes / nSV * 100).toFixed(2)}%)`);

// Senado: ventaja mínima para «Proyectar»
{ const s = R.senado;
  ok(!s(24.9, 40).ok, 'senado: nunca antes del 25%');
  ok(s(30, 7).ok && !s(30, 6.9).ok, 'senado: 7 pts entre 25% y 40%');
  ok(s(55, 3.5).ok && !s(55, 3.4).ok, 'senado: 3.5 pts entre 50% y 60%');
  ok(s(80, 1.5).ok && !s(80, 1.4).ok, 'senado: 1.5 pts desde el 75%');
  ok(s(100, 0).ok, 'senado: al 100% siempre');
  ok(R.SEN.every((x, i, a) => !i || (x[0] > a[i - 1][0] && x[1] < a[i - 1][1])), 'senado: umbrales bajan a medida que se cuenta'); }

console.log(fallos ? `\n${fallos} de ${pruebas} pruebas fallaron` : `\nTodas las pruebas pasaron (${pruebas})`);
process.exit(fallos ? 1 : 0);
