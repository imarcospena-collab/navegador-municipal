/* Motor de proyección municipal — regresión de swing + conteo observado, boletines parciales, bloques de alianza.
   Funciona igual en Node (pruebas/calibración) y en el navegador. */
(function (root) {
  'use strict';
  const DEFAULTS = { fMin: 0.10, minUnits: 8, hK: 0.5, kc: 0.5, minVotesReg: 30, slopeMax: 2.0 };

  function ols(xs, ys) {
    const n = xs.length; let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    let sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
    if (sxx < 1e-12) return [0, my];
    return [sxy / sxx, my - (sxy / sxx) * mx];
  }

  /* cfg: { P, B, ownBloc:Int32Array(P), units:[{ baseV:Float64Array(P), baseVal, pact:Int32Array(P) (bloque por partido, -1 = propio), totalCol }] }
     state: Array de { computed, total, votes:Float64Array(P) } (computed==0 -> sin datos). */
  function project(cfg, state, params, cal) {
    const p = Object.assign({}, DEFAULTS, params || {});
    const P = cfg.P, B = cfg.B, U = cfg.units.length;
    // 1) acumular unidades con datos
    const obsSum = new Float64Array(U), f = new Float64Array(U);
    for (let u = 0; u < U; u++) {
      const s = state[u]; let t = 0;
      if (s && s.computed > 0) { for (let i = 0; i < P; i++) t += s.votes[i]; }
      obsSum[u] = t;
      const T = s && s.total > 0 ? s.total : cfg.units[u].totalCol;
      f[u] = T > 0 && s ? Math.min(1, s.computed / T) : 0;
    }
    // 2) ajuste nacional por partido: obs_share = a + b * base_share
    const fit = new Array(P);
    const reg = []; for (let u = 0; u < U; u++) if (f[u] >= p.fMin && obsSum[u] >= p.minVotesReg && cfg.units[u].baseVal > 0) reg.push(u);
    let natObsVotes = 0, natBaseVotes = 0; for (const u of reg) { natObsVotes += obsSum[u]; natBaseVotes += cfg.units[u].baseVal; }
    for (let i = 0; i < P; i++) {
      if (reg.length === 0) { fit[i] = [1, 0]; continue; }
      const xs = [], ys = [];
      for (const u of reg) { xs.push(cfg.units[u].baseV[i] / cfg.units[u].baseVal); ys.push(state[u].votes[i] / obsSum[u]); }
      if (reg.length >= p.minUnits) {
        let [b, a] = ols(xs, ys); if (b < 0) { b = 0; a = ys.reduce((q, w) => q + w, 0) / ys.length; } if (b > p.slopeMax) { b = p.slopeMax; a = ys.reduce((q, w) => q + w, 0) / ys.length - b * xs.reduce((q, w) => q + w, 0) / xs.length; }
        fit[i] = [b, a];
      } else { // swing uniforme ponderado por votos
        let ov = 0, bv = 0; for (const u of reg) { ov += state[u].votes[i]; bv += cfg.units[u].baseV[i] * (obsSum[u] / cfg.units[u].baseVal); }
        fit[i] = [1, (ov - bv) / Math.max(natObsVotes, 1)];
      }
    }
    // razón de participación nacional (votos observados / base escalada por f)
    let turnNum = 0, turnDen = 0; for (const u of reg) { turnNum += obsSum[u]; turnDen += cfg.units[u].baseVal * f[u]; }
    const turn = turnDen > 0 ? turnNum / turnDen : 1;

    const res = new Array(U);
    for (let u = 0; u < U; u++) {
      const un = cfg.units[u], has = f[u] > 0 && obsSum[u] > 0;
      const bvec = (!has && un.baseV2) ? un.baseV2 : un.baseV;
      const sw = new Float64Array(P); let ssum = 0;
      for (let i = 0; i < P; i++) {
        const bs = un.baseVal > 0 ? bvec[i] / un.baseVal : 0;
        let v = fit[i][0] * bs + fit[i][1]; if (v < 0) v = 0; sw[i] = v; ssum += v;
      }
      if (ssum > 0) for (let i = 0; i < P; i++) sw[i] /= ssum; else if (un.baseVal > 0) for (let i = 0; i < P; i++) sw[i] = un.baseV[i] / un.baseVal;
      const share = new Float64Array(P);
      if (!has) { share.set(sw); }
      else {
        const h = (p.kc !== null && p.kc !== undefined) ? state[u].computed / (state[u].computed + p.kc) : f[u] / (f[u] + p.hK);
        for (let i = 0; i < P; i++) {
          const o = state[u].votes[i] / obsSum[u];
          const rem = h * o + (1 - h) * sw[i];
          share[i] = f[u] * o + (1 - f[u]) * rem;
        }
      }
      // bloques
      const bl = new Float64Array(B); const pact = un.pact;
      for (let i = 0; i < P; i++) { if (share[i] <= 0) continue; const b = pact && pact[i] >= 0 ? pact[i] : cfg.ownBloc[i]; bl[b] += share[i]; }
      let l = -1, s2 = -1; for (let b = 0; b < B; b++) { if (l < 0 || bl[b] > bl[l]) { s2 = l; l = b; } else if (s2 < 0 || bl[b] > bl[s2]) s2 = b; }
      const margin = (bl[l] - (s2 >= 0 ? bl[s2] : 0)) * 100;
      const isFinal = has && state[u].computed >= (state[u].total > 0 ? state[u].total : un.totalCol) && f[u] >= 0.999;
      let projVal = null;
      if (has && f[u] >= 0.15) projVal = obsSum[u] / f[u]; else if (un.baseVal > 0) projVal = un.baseVal * turn;
      res[u] = { share, bloc: bl, leader: l, second: s2, leaderShare: bl[l] * 100, secondShare: s2 >= 0 ? bl[s2] * 100 : 0, margin, f: f[u], has, final: isFinal, obsVotes: obsSum[u], projVal,
        computed: has ? state[u].computed : 0, conf: isFinal ? 1 : lookup(cal, has ? state[u].computed : 0, margin) };
    }
    return { res, fit, turn, nReg: reg.length };
  }

  // calibración: cal = { fEdges:[...], mEdges:[...], acc:[[...]], n:[[...]] }
  function lookup(cal, c, margin) {
    if (!cal) return null;
    let ci = 0; for (let i = 0; i < cal.cEdges.length; i++) if (c >= cal.cEdges[i]) ci = i;
    let mi = 0; for (let i = 0; i < cal.mEdges.length; i++) if (margin >= cal.mEdges[i]) mi = i;
    const a = cal.acc[ci][mi]; return a === null || a === undefined ? null : a;
  }

  // construye la configuración a partir del JSON de datos del tablero
  function buildCfg(data, kind, baseKey, pactMode) {
    const P = data.parties.length, B = data.blocs.length;
    const own = new Int32Array(P); for (let i = 0; i < P; i++) own[i] = data.blocs.indexOf(data.parties[i]);
    const T = data[kind]; const units = [];
    for (let u = 0; u < T.units.length; u++) {
      const bu = T[baseKey][u], bv = new Float64Array(P); for (const [i, v] of bu.v) bv[i] = v;
      const pact = new Int32Array(P).fill(-1); for (const [i, b] of T.units[u].pact) pact[i] = b;
      units.push({ code: T.units[u].c, name: T.units[u].n, baseV: bv, baseVal: bu.val, pact, totalCol: T.units[u].col24 });
    }
    return { P, B, ownBloc: own, units, parties: data.parties, blocs: data.blocs };
  }


  // base alternativa (baseV2) = lam*municipal + (1-lam)*presidencial; solo se usa en unidades que aún no tienen datos
  function blendBase(cfg, pres, lam, parties) {
    if (!pres || lam >= 1) return cfg;
    cfg.units.forEach(un => { const p = pres[un.code]; if (!p) return; let tot = 0; for (const s in p) tot += p[s]; if (tot <= 0 || un.baseVal <= 0) return;
      const nv = new Float64Array(cfg.P); for (let i = 0; i < cfg.P; i++) { const m = un.baseV[i] / un.baseVal, q = (p[parties[i]] || 0) / tot; nv[i] = un.baseVal * (lam * m + (1 - lam) * q); } un.baseV2 = nv; });
    return cfg;
  }

  // estado a partir de los primeros k colegios del orden real (modo Ensayo y calibración)
  function stateFromColegios(data, kind, k, P) {
    const E = data.ens[kind], U = data[kind].units.length;
    const st = new Array(U); for (let u = 0; u < U; u++) st[u] = { computed: 0, total: data[kind].units[u].col24, votes: new Float64Array(P) };
    for (let c = 0; c < Math.min(k, E.u.length); c++) { const s = st[E.u[c]]; s.computed++; for (const [i, v] of E.pv[c]) s.votes[i] += v; }
    return st;
  }

  const api = { project, buildCfg, blendBase, stateFromColegios, lookup, DEFAULTS, ols };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
