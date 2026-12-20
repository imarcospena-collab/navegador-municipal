/* Motor del muro de escenarios (escenarios.html). Sin DOM: se prueba con node mapa/pruebas/escenarios.test.js
   Un escenario = punto de partida + movimiento nacional (puntos por partido) + cambios hechos a mano.
   Es un juego de hipótesis: ni encuesta ni proyección. */
(function (G) {
'use strict';
const U = 'FP+PLD', MAIN = ['PRM', 'FP', 'PLD'], MAXD = 25;
const BRUSH = { sen: ['PRM', 'FP', 'PLD', 'PRSC', 'PRD', 'OTROS'], alc: ['PRM', 'FP', 'PLD', 'PRSC', 'PRD', 'OTROS'], pres: ['PRM', 'FP', 'PLD', 'OTROS'] };
const BASES = {
  race: [['m24', 'Voto de 2024, según el margen'], ['r24', 'Quién ganó en 2024'], ['r20', 'Quién ganó en 2020'], ['r16', 'Quién ganó en 2016'], ['same', 'Mismo partido en 2020 y 2024'], ['blank', 'Mapa en blanco']],
  pres: [['24', 'Voto de 2024'], ['20', 'Voto de 2020'], ['16', 'Voto de 2016']] };
/* Voto del exterior en 2024 (pres-noche.json, ext24; aliados ya sumados) */
const EXT = 'Exterior', EXT24 = { PRM: 109110, PLD: 11158, FP: 32215, OTROS: 628 + 10050 + 1364 + 586 + 102 };
const swingable = (lv, b) => lv === 'pres' || b === 'm24';
const fresh = lv => ({ b: lv === 'pres' ? '24' : 'm24', d: {}, uni: false, o: {}, c: {}, n: '' });
const eff = (p, uni) => uni ? (p === 'FP' || p === 'PLD' ? U : p) : (p === U ? 'FP' : p);

/* votos por partido que encabeza cada bloque */
function votes(rec) {
  if (!rec) return null;
  const v = {}, lead = rec.lead || {}; let tot = 0;
  const add = (k, n) => { const p = lead[k] || k; v[p] = (v[p] || 0) + n; tot += n; };
  if (rec.blocs) rec.blocs.forEach(b => add(b[0], b[2]));
  else {
    /* sin «lead»: el bloque lo encabeza el partido que más votos aportó (misma regla que la pared) */
    const top = {}; rec.lines.forEach(l => { const k = l[1] || l[0]; if (!top[k] || l[2] > top[k][1]) top[k] = [l[0], l[2]]; });
    rec.lines.forEach(l => { const k = l[1] || l[0], p = lead[k] || top[k][0]; v[p] = (v[p] || 0) + l[2]; tot += l[2]; });
  }
  return tot ? { v, tot } : null;
}
/* Suma los puntos de d a cada partido; el resto se ajusta en proporción para que todo sume 1. */
function adjust(sh, d) {
  const out = {}, adj = {}; let fx = 0, rest = 0;
  for (const k in d) if (d[k] && sh[k] != null) adj[k] = d[k] / 100;
  for (const k in sh) if (k in adj) { out[k] = Math.max(.002, sh[k] + adj[k]); fx += out[k]; } else rest += sh[k];
  const cap = rest ? .995 : 1;
  if (fx > cap || (!rest && fx)) { const z = fx / cap; for (const k in adj) out[k] /= z; fx = cap; }
  for (const k in sh) if (!(k in adj)) out[k] = rest ? sh[k] * (1 - fx) / rest : 0;
  return out;
}
const merged = (o, uni) => { const r = {}; for (const k in o) { const e = eff(k, uni); r[e] = (r[e] || 0) + o[k]; } return r; };
function lead(sh) { const a = Object.entries(sh).sort((x, y) => y[1] - x[1]); return a.length ? { p: a[0][0], s: a[0][1], mar: a[0][1] - (a[1] ? a[1][1] : 0), arr: a } : null; }
const rate = m => m >= .20 ? 3 : m >= .10 ? 2 : m >= .05 ? 1 : 0;

function make(data) { /* data: {sen:{ids,recs:{año:{id:rec}}}, alc:{…}, pres:{ids,recs}} con pres ya agregada por provincia */
  const Y = { 16: '2016', 20: '2020', 24: '2024' };
  const shares = (lv, y, id) => { const t = votes((data[lv].recs[y] || {})[id]); if (!t) return null; const s = {}; for (const k in t.v) s[k] = t.v[k] / t.tot; return s; };
  const past = (lv, y, id, uni) => { const s = shares(lv, y, id); return s ? lead(merged(s, uni)) : null; };
  function base(lv, id, st) {
    const b = st.b, no = { p: null, r: 0 };
    if (b === 'blank') return no;
    if (b === 'same') { const a = past(lv, '2020', id, st.uni), c = past(lv, '2024', id, st.uni); return a && c && a.p === c.p ? { p: a.p, r: 3 } : no; }
    const s = shares(lv, Y[b.slice(1)], id); if (!s) return no;
    let m = merged(s, st.uni); if (b[0] === 'm') m = adjust(m, merged(st.d, st.uni));
    const l = lead(m); if (b[0] === 'r') return { p: l.p, r: 3, mar: l.mar };
    const r = rate(l.mar); return { p: r ? l.p : null, r, mar: l.mar, arr: l.arr, tilt: l.p };
  }
  function race(lv, id, st) { const o = st.o[id]; return o ? { p: o[1] ? eff(o[0], st.uni) : null, r: o[1], hand: 1 } : base(lv, id, st); }
  function count(lv, st) {
    const n = {}, out = { n, und: 0, N: data[lv].ids.length, undIds: [] };
    for (const id of data[lv].ids) { const x = race(lv, id, st); if (!x.r) { out.und++; out.undIds.push(id); } else (n[x.p] = n[x.p] || [0, 0, 0, 0])[x.r]++; }
    for (const p in n) n[p][0] = n[p][1] + n[p][2] + n[p][3];
    out.order = Object.keys(n).sort((a, b) => n[b][0] - n[a][0] || (a < b ? -1 : 1)); return out;
  }
  function was(lv, uni) { const n = {}; for (const id of data[lv].ids) { const l = past(lv, '2024', id, uni); if (l) n[l.p] = (n[l.p] || 0) + 1; } return n; }
  function flips(lv, st) { const f = []; for (const id of data[lv].ids) { const a = race(lv, id, st), b = past(lv, '2024', id, st.uni); if (a.r && b && a.p !== b.p) f.push({ id, from: b.p, to: a.p, r: a.r }); } return f; }
  /* ---- presidencial: 32 provincias + exterior, pesadas por sus votos ---- */
  const presIds = st => data.pres.ids.filter(id => data.pres.recs[Y[st.b]][id]);
  function presUnit(id, st, extra) {
    const t = votes(data.pres.recs[Y[st.b]][id]); if (!t) return null;
    const s = {}; for (const k in t.v) { const p = MAIN.includes(k) ? k : 'OTROS'; s[p] = (s[p] || 0) + t.v[k] / t.tot; }
    const d = merged(st.d, st.uni), o = merged(st.o[id] || {}, st.uni), z = {};
    for (const x of [d, o, extra || {}]) for (const k in x) z[k] = (z[k] || 0) + x[k];
    return { sh: adjust(merged(s, st.uni), z), w: t.tot };
  }
  function nat(st, extra) { const v = {}; let w = 0; for (const id of presIds(st)) { const u = presUnit(id, st, extra); w += u.w; for (const k in u.sh) v[k] = (v[k] || 0) + u.sh[k] * u.w; } for (const k in v) v[k] /= w; return Object.assign(lead(v), { sh: v, w }); }
  /* puntos extra, iguales en todo el país, para que p quede justo en 50 % (negativo: colchón) */
  function need(st, p) { let lo = -60, hi = 60; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if ((nat(st, { [p]: m }).sh[p] || 0) < .5) lo = m; else hi = m; } return hi; }
  /* ---- código para compartir: solo lo que cambia ---- */
  function pack(lv, st) {
    const ids = data[lv].ids, o = {};
    for (const id in st.o) { const i = ids.indexOf(id); if (i < 0) continue; if (lv === 'pres') for (const p in st.o[id]) (o[p] = o[p] || []).push(i, st.o[id][p]); else { const k = (st.o[id][1] ? st.o[id][0] : '-') + '.' + st.o[id][1]; (o[k] = o[k] || []).push(i); } }
    const j = { v: 1, l: lv, b: st.b, k: ids.length }; if (Object.values(st.d).some(Boolean)) j.d = st.d; if (st.uni) j.u = 1; if (Object.keys(o).length) j.o = o; if (st.n) j.n = st.n; if (lv === 'pres' && Object.values(st.c).some(Boolean)) j.c = st.c;
    return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(j)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(code) { /* viene de un enlace: se valida todo */
    try {
      const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
      const lv = j.l; if (j.v !== 1 || !Object.prototype.hasOwnProperty.call(data, lv) || j.k !== data[lv].ids.length) return null;
      const st = fresh(lv), ids = data[lv].ids, num = (x, m) => { x = Math.round(+x * 10) / 10; return isFinite(x) ? Math.max(-m, Math.min(m, x)) : 0; };
      if ((lv === 'pres' ? BASES.pres : BASES.race).some(b => b[0] === j.b)) st.b = j.b;
      for (const p of MAIN) { const x = num((j.d || {})[p] || 0, MAXD); if (x) st.d[p] = x; }
      st.uni = !!j.u; st.n = String(j.n || '').slice(0, 60);
      for (const p of MAIN) if (lv === 'pres' && j.c && j.c[p]) st.c[p] = String(j.c[p]).slice(0, 30);
      const okP = BRUSH[lv].concat(U);
      for (const k in j.o || {}) { const a = j.o[k]; if (!Array.isArray(a)) continue;
        if (lv === 'pres') { if (okP.includes(k)) for (let i = 0; i + 1 < a.length; i += 2) { const id = ids[a[i]], x = num(a[i + 1], 60); if (id && x) (st.o[id] = st.o[id] || {})[k] = x; } }
        else { const [p, r] = k.split('.'); if ((okP.includes(p) && '123'.includes(r) && r) || k === '-.0') for (const i of a) if (ids[i]) st.o[ids[i]] = [r === '0' ? null : p, +r]; } }
      return { lv, st };
    } catch (e) { return null; }
  }
  return { shares, past, base, race, count, was, flips, presIds, presUnit, nat, need, pack, unpack };
}
/* suma los municipios de cada provincia en un solo registro por partido */
function presByProv(pres) {
  const out = {}; for (const y in pres) { const R = out[y] = {}; for (const id in pres[y]) { const t = votes(pres[y][id]), pv = id.split('|')[1], r = R[pv] = R[pv] || {}; for (const k in t.v) r[k] = (r[k] || 0) + t.v[k]; }
    if (y === '2024') R[EXT] = { ...EXT24 };
    for (const pv in R) R[pv] = { blocs: Object.entries(R[pv]).map(([k, n]) => [k, 0, n]) }; }
  return out;
}
const api = { U, MAIN, MAXD, BRUSH, BASES, EXT, swingable, fresh, eff, votes, adjust, lead, rate, make, presByProv };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else G.Escenario = api;
})(typeof self !== 'undefined' ? self : this);
