/* Lector de boletines JCE (alcaldes y directores) — texto pegado, texto extraído de PDF y CSV.
   Mismo código en Node (pruebas) y en el navegador. */
(function (root) {
  'use strict';
  const ALIAS = { 'F.AMPLIO': 'FAMP', 'FAMPLIO': 'FAMP', 'VERDE': 'PASOVE' };

  function normSig(s) {
    let t = String(s).trim().toUpperCase().replace(/\s+/g, ' ');
    const k = t.replace(/[. ]/g, '');
    if (ALIAS[k]) return ALIAS[k];
    return t.replace(/\s/g, '');
  }
  function num(s) { if (s === undefined || s === null) return NaN; const t = String(s).replace(/[,.\s]/g, ''); return /^\d+$/.test(t) ? parseInt(t, 10) : NaN; }
  function pad3(s) { s = String(s).trim(); return /^\d+$/.test(s) ? String(parseInt(s, 10)).padStart(3, '0') : s.toUpperCase(); }

  const PARTY_RE = /^(?:(\d{1,2})\s+)?(.*\S)\s+([A-ZÑ0-9.]+)\s+(\d[\d,.]*)\s+(\d{1,3}(?:[.,]\d+)?)\s*%\s*$/;

  /* página -> registro. lines: [{x, t}] (x = sangría: espacios en texto, unidades PDF en PDF) */
  function parsePage(lines, opts) {
    opts = opts || {};
    const tol = opts.indentTol !== undefined ? opts.indentTol : 1;
    const txt = lines.map(l => l.t).join('\n');
    const head = lines.slice(0, 14).map(l => l.t).join(' ');
    let nivel = null;
    if (/ALCALDE/i.test(head)) nivel = 'alc'; else if (/DIRECTOR/i.test(head)) nivel = 'dir';
    if (!nivel) return null;
    const g = (re) => { const m = txt.match(re); return m ? m[1] : null; };
    const rec = {
      nivel, prov: g(/Provincia\s*:\s*(\d+)/i), mun: g(/Municipio\s*:\s*([A-Z]?\d+)/i), dm: g(/Distrito\s+Municipal\s*:\s*(\d+)/i), circ: g(/Circunscripci[oó]n\s*:\s*(\d+)/i),
      munName: (txt.match(/Municipio\s*:\s*[A-Z]?\d+\s*-?\s*([^\n]+?)(?:\s{2,}|\n|$)/i) || [])[1] || null,
      dmName: (txt.match(/Distrito\s+Municipal\s*:\s*\d+\s*-?\s*([^\n]+?)(?:\s{2,}|\n|$)/i) || [])[1] || null,
      total: num(g(/TOTAL\s+DE\s+COLEGIOS\s*:\s*([\d,.]+)/i)), computed: num(g(/COLEGIOS\s+COMPUTADOS\s*:\s*([\d,.]+)/i)),
      valid: num(g(/VOTOS\s+V[AÁ]LIDOS\s*:\s*([\d,.]+)/i)), parties: [], issues: []
    };
    const rows = [];
    for (const l of lines) {
      if (l.t.indexOf(':') >= 0) continue;
      const m = l.t.match(PARTY_RE); if (!m) continue;
      let name = m[2], sig = m[3];
      if (sig === 'AMPLIO' && /\bF\.?$/.test(name)) { name = name.replace(/\s*F\.?$/, ''); sig = 'FAMP'; }
      const votes = num(m[4]); if (isNaN(votes)) continue;
      rows.push({ x: l.x, name, sig: normSig(sig), votes });
    }
    if (!rows.length) return rec;
    const xmin = Math.min.apply(null, rows.map(r => r.x));
    let group = null; const groups = [];
    for (const r of rows) {
      if (r.x - xmin <= tol) { group = { head: r, members: [] }; groups.push(group); }
      else if (group) group.members.push(r);
      else { group = { head: r, members: [] }; groups.push(group); }
    }
    for (const gr of groups) {
      if (gr.members.length) {
        let s = 0;
        for (const m of gr.members) { rec.parties.push({ sig: m.sig, votes: m.votes, bloc: gr.head.sig }); s += m.votes; }
        if (Math.abs(s - gr.head.votes) > Math.max(2, gr.head.votes * 0.002)) rec.issues.push({ lvl: 'warn', msg: `Bloque ${gr.head.sig}: la suma de miembros (${s}) no coincide con el total del bloque (${gr.head.votes}).` });
      } else rec.parties.push({ sig: gr.head.sig, votes: gr.head.votes, bloc: gr.head.sig });
    }
    return rec;
  }

  // texto plano (pdftotext -layout, copiar/pegar del visor) -> páginas
  function splitPages(text) {
    let parts = text.indexOf('\f') >= 0 ? text.split('\f') : null;
    if (!parts) {
      const lines = text.split(/\r?\n/); parts = []; let cur = [];
      for (const l of lines) { if (/JUNTA\s+CENTRAL\s+ELECTORAL/i.test(l) && cur.length > 3) { parts.push(cur.join('\n')); cur = []; } cur.push(l); }
      if (cur.length) parts.push(cur.join('\n'));
    }
    return parts.map(p => p.split(/\r?\n/).filter(l => l.trim().length).map(l => ({ x: l.length - l.replace(/^\s+/, '').length, t: l.trim().replace(/\s+/g, ' ') })));
  }

  function parseBulletinText(text) {
    const recs = [];
    for (const pg of splitPages(text)) { const r = parsePage(pg, { indentTol: 0.5 }); if (r) recs.push(r); }
    return recs;
  }

  // páginas de pdf.js: [{items:[{str,x,y,w}]}] -> líneas -> registros
  function linesFromItems(items) {
    const its = items.filter(i => i.str && i.str.trim().length).map(i => ({ s: i.str, x: i.x, y: i.y, w: i.w || 0 }));
    its.sort((a, b) => (Math.abs(b.y - a.y) > 2.5 ? b.y - a.y : a.x - b.x));
    const lines = []; let cur = null;
    for (const it of its) {
      if (!cur || Math.abs(cur.y - it.y) > 2.5) { cur = { y: it.y, items: [] }; lines.push(cur); }
      cur.items.push(it);
    }
    return lines.map(l => {
      l.items.sort((a, b) => a.x - b.x); let t = '', prevEnd = null;
      for (const it of l.items) { if (prevEnd !== null) t += (it.x - prevEnd > 1.2) ? ' ' : ''; t += it.s.trim(); prevEnd = it.x + it.w; if (it.s.endsWith(' ')) prevEnd -= 0; }
      return { x: l.items[0].x, t: t.replace(/\s+/g, ' ').trim() };
    }).filter(l => l.t.length);
  }
  function parsePdfPages(pages) {
    const recs = [];
    for (const p of pages) { const r = parsePage(linesFromItems(p), { indentTol: 2.2 }); if (r) recs.push(r); }
    return recs;
  }

  // CSV: largo (nivel,codigo,computados,total,partido,votos[,bloque]) o ancho (nivel,codigo,computados,total,PRM,FP,...)
  function parseDelimited(text) {
    const lines = text.split(/\r?\n/).filter(l => l.trim().length && !/^\s*#/.test(l)); if (!lines.length) return [];
    const first = lines[0]; const delim = (first.match(/\t/g) || []).length ? '\t' : ((first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',');
    const split = l => l.split(delim).map(s => s.trim().replace(/^"|"$/g, ''));
    const hdr = split(lines[0]).map(h => h.toLowerCase().normalize('NFD').split('').filter(ch => { const c = ch.charCodeAt(0); return c < 768 || c > 879; }).join(''));
    const idx = (names) => { for (const n of names) { const i = hdr.indexOf(n); if (i >= 0) return i; } return -1; };
    const iN = idx(['nivel', 'contienda', 'tipo']), iC = idx(['codigo', 'cod', 'code', 'unidad', 'municipio', 'dm']), iK = idx(['computados', 'colegios_computados', 'computado']), iT = idx(['total', 'total_colegios', 'colegios']);
    const iP = idx(['partido', 'siglas', 'sigla']), iV = idx(['votos', 'voto']), iB = idx(['bloque', 'alianza', 'pacto']);
    const recs = new Map(); const issues = [];
    const nv = s => { const t = String(s || '').trim().toUpperCase(); if (/^A/.test(t)) return 'alc'; if (/^D/.test(t)) return 'dir'; return null; };
    const get = (nivel, code, comp, tot) => { const k = nivel + '|' + code; if (!recs.has(k)) recs.set(k, { nivel, code, total: tot, computed: comp, parties: [], issues: [], csv: true }); const r = recs.get(k); if (!isNaN(comp)) r.computed = comp; if (!isNaN(tot)) r.total = tot; return r; };
    if (iN < 0 || iC < 0 || iK < 0) { return [{ error: 'Faltan columnas obligatorias: nivel, codigo, computados.' }]; }
    if (iP >= 0 && iV >= 0) {
      for (let li = 1; li < lines.length; li++) {
        const c = split(lines[li]); const nivel = nv(c[iN]); if (!nivel) { issues.push(li + 1); continue; }
        const r = get(nivel, pad3(c[iC]), num(c[iK]), iT >= 0 ? num(c[iT]) : NaN); const v = num(c[iV]); if (isNaN(v)) { r.issues.push({ lvl: 'warn', msg: `Fila ${li + 1}: votos no numéricos (${c[iV]}).` }); continue; }
        const sig = normSig(c[iP]); r.parties.push({ sig, votes: v, bloc: iB >= 0 && c[iB] ? normSig(c[iB]) : null });
      }
    } else {
      const reserved = new Set([iN, iC, iK, iT]); const pcols = [];
      hdr.forEach((h, i) => { if (!reserved.has(i) && h) pcols.push([i, normSig(split(lines[0])[i])]); });
      for (let li = 1; li < lines.length; li++) {
        const c = split(lines[li]); const nivel = nv(c[iN]); if (!nivel) { issues.push(li + 1); continue; }
        const r = get(nivel, pad3(c[iC]), num(c[iK]), iT >= 0 ? num(c[iT]) : NaN);
        for (const [i, sig] of pcols) { if (c[i] === undefined || c[i] === '') continue; const v = num(c[i]); if (!isNaN(v)) r.parties.push({ sig, votes: v, bloc: null }); }
      }
    }
    const out = Array.from(recs.values());
    if (issues.length) out.push({ nivel: null, parties: [], issues: [{ lvl: 'warn', msg: `${issues.length} fila(s) con nivel no reconocido (use A o D): ${issues.slice(0, 5).join(', ')}…` }] });
    return out;
  }

  function parseAny(text) {
    if (/COLEGIOS\s+COMPUTADOS/i.test(text) && /(ALCALDE|DIRECTOR)/i.test(text)) return { kind: 'boletin', recs: parseBulletinText(text) };
    return { kind: 'csv', recs: parseDelimited(text) };
  }

  /* Valida y alinea con las unidades del tablero. data: dashboard_data; devuelve { ok:[{kind,u,rec}], issues:[{lvl,msg}], newParties:[sig] } */
  function validate(recs, data, prevLive) {
    const maps = {}; for (const k of ['alc', 'dir']) { maps[k] = new Map(); data[k].units.forEach((u, i) => maps[k].set(u.c, i)); }
    const issues = [], ok = new Map(), newParties = new Set(); const known = new Set(data.parties);
    for (const r of recs) {
      if (r.error) { issues.push({ lvl: 'error', msg: r.error }); continue; }
      for (const i of r.issues || []) issues.push(i);
      if (!r.nivel) continue;
      const kind = r.nivel; let code = r.code;
      if (!code) {
        if (kind === 'alc') { if (r.circ) continue; code = r.mun ? pad3(r.mun) : null; } else { if (r.circ && !r.dm) continue; code = r.dm ? pad3(r.dm) : null; }
      }
      const label = (kind === 'alc' ? 'Alcalde ' : 'Director ') + (code || '?') + (r.munName && kind === 'alc' ? ' ' + r.munName.trim() : '');
      if (!code) { issues.push({ lvl: 'error', msg: `${label}: no se encontró el código de la unidad.` }); continue; }
      let u = maps[kind].get(code);
      if (u === undefined && r.munName) { const nn = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); const want = nn(kind === 'dir' && r.dmName ? r.dmName : r.munName), pv = r.prov ? String(parseInt(r.prov, 10)).padStart(2, '0') : null;
        data[kind].units.forEach((x, i) => { if (u === undefined && nn(x.n) === want && (!pv || x.p === pv)) u = i; }); }
      if (u === undefined) { issues.push({ lvl: 'error', msg: `${label}: código sin unidad en el tablero; se omite.` }); continue; }
      const name = data[kind].units[u].n; const L = `${kind === 'alc' ? 'Alcalde' : 'Director'} ${name}`;
      if (isNaN(r.computed)) { issues.push({ lvl: 'error', msg: `${L}: falta el número de colegios computados.` }); continue; }
      if (r.computed === 0 || !r.parties.length) { issues.push({ lvl: 'info', msg: `${L}: sin votos todavía (0 colegios); se ignora.` }); continue; }
      const total = !isNaN(r.total) && r.total > 0 ? r.total : data[kind].units[u].col24;
      if (r.computed > total) { issues.push({ lvl: 'error', msg: `${L}: computados (${r.computed}) mayor que el total (${total}); se omite.` }); continue; }
      if (isNaN(r.total)) issues.push({ lvl: 'info', msg: `${L}: sin total de colegios; se usa el de 2024 (${total}).` });
      else if (Math.abs(total - data[kind].units[u].col24) > Math.max(3, 0.25 * data[kind].units[u].col24)) issues.push({ lvl: 'info', msg: `${L}: el total de colegios (${total}) difiere mucho del de 2024 (${data[kind].units[u].col24}).` });
      const sum = r.parties.reduce((a, p) => a + p.votes, 0);
      if (r.valid && sum > r.valid * 1.002 + 2) issues.push({ lvl: 'warn', msg: `${L}: la suma de votos por partido (${sum}) supera los votos válidos (${r.valid}).` });
      if (r.valid && sum < r.valid * 0.97) issues.push({ lvl: 'warn', msg: `${L}: faltan votos (suma ${sum} frente a ${r.valid} válidos); revise las filas de partidos.` });
      const prev = prevLive && prevLive[kind] && prevLive[kind][u];
      if (prev && r.computed < prev.computed) issues.push({ lvl: 'warn', msg: `${L}: este boletín trae menos colegios (${r.computed}) que el último cargado (${prev.computed}); ¿es un boletín anterior? Se omite.`, skip: true });
      const key = kind + '|' + u;
      if (ok.has(key)) issues.push({ lvl: 'info', msg: `${L}: aparece más de una vez; se usa la última.` });
      const dup = new Set(); for (const p of r.parties) { if (dup.has(p.sig)) issues.push({ lvl: 'warn', msg: `${L}: partido repetido ${p.sig}; se suman.` }); dup.add(p.sig); if (!known.has(p.sig)) newParties.add(p.sig); }
      ok.set(key, { kind, u, rec: r, total, skip: !!(prev && r.computed < prev.computed) });
    }
    return { ok: Array.from(ok.values()).filter(o => !o.skip), issues, newParties: Array.from(newParties) };
  }

  const TEMPLATE_LARGO = 'nivel,codigo,computados,total,partido,votos,bloque\nA,001,1200,2199,PRM,98000,PRM\nA,001,1200,2199,PRSC,1400,PRM\nA,001,1200,2199,PLD,31000,PLD\nA,001,1200,2199,FP,24000,PLD\nA,010,40,102,PRM,5200,PRM\nA,010,40,102,FP,4100,FP\nD,306,12,27,PLD,610,PLD\nD,306,12,27,PRM,540,PRM\n';
  const TEMPLATE_ANCHO = 'nivel,codigo,computados,total,PRM,PLD,FP,PRD,PRSC\nA,001,1200,2199,98000,31000,24000,2500,1400\nA,010,40,102,5200,600,4100,90,120\nD,306,12,27,540,610,300,20,15\n';

  const api = { parsePage, parseBulletinText, parsePdfPages, parseDelimited, parseAny, validate, normSig, linesFromItems, splitPages, TEMPLATE_LARGO, TEMPLATE_ANCHO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Bulletin = api;
})(typeof window !== 'undefined' ? window : globalThis);
