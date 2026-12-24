/* Reglas de la pared — presidencial (total nacional). Calibradas en dic. 2026 con miles de repeticiones de las noches
   de 2020 y 2024 (colegio por colegio, datos de la JCE). Ver «Manual de decisiones». Funciona en Node (pruebas) y en el navegador. */
(function (root) {
  'use strict';
  /* Corrección por el orden habitual de llegada (puntos que el conteo lleva de más sobre el final), por % de colegios:
     [PRM, principal oposición, segunda oposición, σ]. Calibrada con 2024; validada fuera de muestra con 2020. */
  const NATBIAS = [[-11.05,5.188,4.05,0.0696],[-4.393,0.406,2.903,0.03954],[-2.134,-0.636,2.044,0.02805],[-1.191,-0.92,1.575,0.02145],[-0.61,-1.084,1.275,0.01899],[-0.222,-1.18,1.062,0.01878],[0.03,-1.235,0.905,0.01798],[0.187,-1.26,0.789,0.01703],[0.32,-1.292,0.694,0.01452],[0.444,-1.334,0.618,0.01446],[0.567,-1.39,0.561,0.0136],[0.69,-1.449,0.513,0.01248],[0.802,-1.507,0.472,0.01122],[0.907,-1.568,0.44,0.00958],[1.007,-1.63,0.412,0.00945],[1.091,-1.687,0.393,0.00879],[1.173,-1.745,0.375,0.00794],[1.243,-1.799,0.362,0.00776],[1.307,-1.85,0.349,0.00765],[1.362,-1.894,0.336,0.00695],[1.409,-1.932,0.322,0.00676],[1.449,-1.971,0.316,0.00686],[1.482,-2.002,0.309,0.00651],[1.519,-2.035,0.3,0.00611],[1.546,-2.063,0.295,0.006],[1.57,-2.086,0.288,0.00576],[1.592,-2.109,0.284,0.00569],[1.613,-2.128,0.278,0.00579],[1.628,-2.143,0.273,0.00573],[1.638,-2.152,0.268,0.0058],[1.645,-2.156,0.262,0.00574],[1.655,-2.162,0.255,0.00537],[1.659,-2.161,0.248,0.00533],[1.665,-2.161,0.24,0.00521],[1.666,-2.157,0.232,0.00518],[1.664,-2.147,0.223,0.00514],[1.66,-2.135,0.213,0.00507],[1.655,-2.12,0.203,0.00504],[1.645,-2.101,0.193,0.00499],[1.635,-2.082,0.183,0.00494],[1.622,-2.058,0.172,0.00489],[1.608,-2.034,0.162,0.00485],[1.591,-2.005,0.151,0.0048],[1.573,-1.974,0.138,0.00474],[1.556,-1.944,0.126,0.0047],[1.537,-1.914,0.115,0.00465],[1.517,-1.882,0.104,0.0046],[1.495,-1.849,0.094,0.00453],[1.472,-1.813,0.082,0.00448],[1.448,-1.776,0.07,0.00442],[1.424,-1.74,0.058,0.00436],[1.399,-1.702,0.046,0.00428],[1.374,-1.663,0.034,0.00421],[1.347,-1.624,0.022,0.00414],[1.321,-1.583,0.009,0.00404],[1.295,-1.545,-0.001,0.00394],[1.268,-1.505,-0.013,0.00386],[1.24,-1.465,-0.025,0.00377],[1.212,-1.424,-0.036,0.00368],[1.184,-1.384,-0.048,0.00359],[1.155,-1.344,-0.058,0.00351],[1.126,-1.303,-0.067,0.00342],[1.098,-1.263,-0.077,0.00333],[1.069,-1.223,-0.086,0.00324],[1.041,-1.184,-0.096,0.00315],[1.013,-1.145,-0.105,0.00307],[0.985,-1.106,-0.114,0.00299],[0.956,-1.067,-0.121,0.0029],[0.926,-1.026,-0.13,0.00281],[0.898,-0.988,-0.137,0.00272],[0.869,-0.949,-0.144,0.00264],[0.841,-0.911,-0.151,0.00257],[0.814,-0.874,-0.158,0.0025],[0.785,-0.837,-0.163,0.00242],[0.758,-0.801,-0.168,0.00234],[0.729,-0.764,-0.173,0.00223],[0.701,-0.727,-0.178,0.00215],[0.673,-0.691,-0.181,0.00204],[0.644,-0.654,-0.184,0.00196],[0.616,-0.619,-0.186,0.00187],[0.587,-0.584,-0.188,0.00179],[0.558,-0.549,-0.189,0.0017],[0.53,-0.515,-0.19,0.00161],[0.501,-0.481,-0.189,0.00152],[0.473,-0.449,-0.187,0.00144],[0.444,-0.415,-0.185,0.00136],[0.415,-0.383,-0.181,0.00127],[0.386,-0.352,-0.177,0.0012],[0.357,-0.321,-0.171,0.0011],[0.327,-0.29,-0.164,0.001],[0.299,-0.259,-0.157,0.00093],[0.268,-0.229,-0.149,0.00083],[0.238,-0.199,-0.138,0.00075],[0.206,-0.169,-0.126,0.00065],[0.176,-0.141,-0.112,0.00055],[0.144,-0.113,-0.096,0.00046],[0.112,-0.085,-0.079,0.00037],[0.079,-0.058,-0.058,0.00027],[0.042,-0.029,-0.033,0.0002],[0.0,0.0,0.0,0.0]];
  const MIN_PCT = 5;            // por debajo: «Muy temprano para estimar»
  const SV_MIN_PCT = 15;        // la etiqueta de segunda vuelta no sale de «en el filo» antes de esto
  const SV_IN = 0.5, SV_OUT = 1; // entra si el rango deja el 50% a más de 0.5; sale solo si lo cruza por 1
  const TEND_K = 2;             // tendencia: ventaja ≥ 2 × rango (los rangos del 1.º y el 2.º no se tocan)
  const TEND_KEEP = 1;          // una vez mostrada, se mantiene mientras el mismo líder conserve ventaja ≥ 1 × rango (evita que aparezca y desaparezca)
  const VAL_COL = 236;          // votos válidos por colegio en el país (2020: 237.5; 2024: 236.0)
  /* Tamaño medio de los colegios contados (válidos por colegio / 236): banda que vimos en las repeticiones realistas
     (0.5–99.5%, ampliada ±15% por participación). Fuera de la banda: la noche no se parece a 2020 ni a 2024. */
  const TAM = [[5,0.24,0.58],[10,0.33,0.72],[15,0.39,0.80],[20,0.45,0.86],[25,0.49,0.90],[30,0.53,0.94],[35,0.57,0.96],[40,0.60,0.99],[45,0.63,1.01],[50,0.65,1.03],[55,0.68,1.05],[60,0.70,1.07],[65,0.72,1.08],[70,0.74,1.10],[75,0.76,1.12],[80,0.78,1.15],[85,0.80,1.14],[90,0.82,1.15],[95,0.83,1.15]];

  /* ±X que contiene el final ~95% de las veces (por candidato), según % de colegios contados */
  function rango(p) { if (p == null || p < MIN_PCT) return null; return p < 10 ? 3 : p < 30 ? 2.5 : p < 70 ? 2 : p < 90 ? 1.5 : p < 95 ? 1 : 0.5; }

  /* shares: [{k, c}] proporciones contadas; prm: clave del bloque del PRM. Devuelve [{k,c,s}] ordenado por s. */
  function corregir(shares, pct, prm) {
    const row = NATBIAS[Math.max(0, Math.min(99, Math.round(pct) - 1))], adj = {};
    const byC = shares.slice().sort((a, b) => b.c - a.c);
    if (prm && shares.some(x => x.k === prm)) adj[prm] = row[0] / 100;
    byC.filter(x => x.k !== prm).slice(0, 2).forEach((x, i) => { adj[x.k] = row[i + 1] / 100; });
    const e = byC.map(x => ({ k: x.k, c: x.c, s: Math.max(0, x.c - (adj[x.k] || 0)) }));
    const z = e.reduce((a, x) => a + x.s, 0) || 1; e.forEach(x => { x.s /= z; });
    return e.sort((a, b) => b.s - a.s);
  }

  function tamBanda(p) {
    if (p <= TAM[0][0]) return [TAM[0][1], TAM[0][2]];
    for (let i = 1; i < TAM.length; i++) if (p <= TAM[i][0]) {
      const [p0, l0, h0] = TAM[i - 1], [p1, l1, h1] = TAM[i], w = (p - p0) / (p1 - p0);
      return [l0 + w * (l1 - l0), h0 + w * (h1 - h0)];
    }
    return [TAM[TAM.length - 1][1], TAM[TAM.length - 1][2]];
  }
  /* Un boletín se sale del patrón si el tamaño medio de lo contado cae fuera de la banda. null si faltan datos. */
  function fueraDePatron(b) {
    if (!b || b.pct == null || b.pct < MIN_PCT || b.pct >= 100 || !b.ncol || !b.val) return null;
    const r = b.val / b.ncol / VAL_COL, [lo, hi] = tamBanda(b.pct);
    return { r, lo, hi, fuera: r < lo || r > hi };
  }

  /* Tendencia: clave del primero, o null. Nunca con deriva ni antes del mínimo. */
  function tendencia(est, h, pct, deriva, prev, keep) {
    if (!est || est.length < 2 || h == null || deriva || pct < MIN_PCT) return null;
    const m = (est[0].s - est[1].s) * 100, k = keep == null ? TEND_KEEP : keep;
    if (prev && prev === est[0].k && m >= k * h - 1e-9) return prev;
    return m >= TEND_K * h - 1e-9 ? est[0].k : null;
  }

  /* Etiqueta de segunda vuelta con histéresis. s: estimación del primero (0–1); prev: etiqueta del boletín anterior.
     Con deriva se usa el mismo criterio sobre el rango ampliado. */
  function segundaVuelta(s, h, pct, prev) {
    if (s == null || h == null) return null;
    const lo = s * 100 - h, hi = s * 100 + h;
    if (prev === 'poco probable' && lo > 50 - SV_OUT) return prev;
    if (prev === 'probable' && hi < 50 + SV_OUT) return prev;
    if (pct >= SV_MIN_PCT) { if (lo > 50 + SV_IN) return 'poco probable'; if (hi < 50 - SV_IN) return 'probable'; }
    return 'en el filo';
  }

  /* Recorre los boletines nacionales en orden y aplica las cuatro reglas. hist: [{pct, ncol, val, shares:[{k,c}]}].
     Devuelve el estado del último boletín. */
  function evaluar(hist, prm, opts) {
    const keep = opts && opts.keep != null ? opts.keep : TEND_KEEP; let tend = null;
    const H = (hist || []).filter(b => b && b.pct != null && b.shares && b.shares.length).slice().sort((a, b) => a.pct - b.pct);
    let deriva = false, motivo = null, sv = null, tam = null, out = null;
    for (const b of H) {
      const cnt = b.shares.slice().sort((x, y) => y.c - x.c), pct = b.pct;
      const f = fueraDePatron(b); if (f) tam = f;
      if (f && f.fuera && !deriva) { deriva = true; motivo = { pct, r: f.r, lo: f.lo, hi: f.hi }; }
      let h = rango(pct), est = null, centro = null;
      if (h != null && pct < 100) {
        const cor = corregir(cnt, pct, prm);
        if (!deriva) { est = cor; centro = 'corregido'; }
        else {
          /* con deriva: se centra en lo contado y el rango se amplía con lo que habría movido la corrección */
          const mv = Math.max(...cnt.slice(0, 3).map(x => Math.abs(x.c - (cor.find(z => z.k === x.k) || x).s))) * 100;
          h = Math.ceil((h + mv) * 2) / 2; est = cnt.map(x => ({ k: x.k, c: x.c, s: x.c })); centro = 'contado';
        }
        sv = segundaVuelta(est[0].s, h, pct, sv);
      } else { h = null; sv = null; }
      tend = tendencia(est, h, pct, deriva, tend, keep);
      out = { pct, cnt, est, h: est ? h : null, centro, deriva, motivo, tam, sv, tend };
    }
    return out;
  }

  /* Senado (y cualquier carrera de una provincia): ventaja mínima, en puntos, para poder «Proyectar» según el % de colegios
     contados. Calibrada el 24 dic. 2026 con el orden real de llegada de 2024 (presidencial de mayo y alcaldías de febrero,
     colegio a colegio, sumados por provincia), desplazando el voto para crear carreras de −15 a +15 puntos al final.
     Con estas ventajas el líder mostrado perdió en menos del 0.6% de las repeticiones (órdenes al azar: menos del 0.1%).
     Por debajo del 25% contado no se proyecta: el orden de llegada sesga el primer tramo. */
  const SEN = [[25, 7], [40, 5], [50, 3.5], [60, 2], [75, 1.5]];
  function senado(pct, margen) {
    if (pct == null || margen == null) return { ok: false, umbral: null };
    if (pct >= 100) return { ok: true, umbral: 0 };
    let u = null; for (const [p, m] of SEN) if (pct >= p) u = m;
    return { ok: u != null && margen >= u, umbral: u };
  }

  const api = { SEN, senado, NATBIAS, MIN_PCT, SV_MIN_PCT, SV_IN, SV_OUT, TEND_K, TEND_KEEP, VAL_COL, TAM, rango, corregir, tamBanda, fueraDePatron, tendencia, segundaVuelta, evaluar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Reglas = api;
})(typeof window !== 'undefined' ? window : globalThis);
