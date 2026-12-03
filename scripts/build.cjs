// Barberà vota: the election results of Barberà del Vallès (INE 08252) from Dades Obertes Catalunya
// ("Processos electorals": convocatòries tgns-3xuy, vots ntc4-rnwr, participació irrv-2mfc, persones candidates
// xnfg-weec; "Historial d'alcaldes/esses" 2v2p-vu4h), tidied into one data file for the page.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..'), D = path.join(ROOT, 'data', 'raw');
const rd = (f) => JSON.parse(fs.readFileSync(D + '/' + f, 'utf8'));
const conv = rd('conv.json'), vots = rd('vots-mu.json'), part = rd('part.json'), alc = rd('alcaldes.json'), ele = rd('electes.json');

// party families, by acronym (the names and coalitions change a lot in fifty years)
const FAM = [
  ['psc', 'PSC', '#e4002b', /^PSC|PSOE/],
  ['comuns', 'PSUC · IC · comuns', '#8b2f8f', /^(BOC|PCC-1|PSUC|IC|ICV|EUIA|IU|ECP|EN COM|CATCOM|CATS[IÍ]QUEESPOT|SUMAR|COMUNS|PODEM|CEC|BECP|ECG|EV|PCC|PEC|PTE|PTC|MÁS PA[IÍ]S)/],
  ['junts', 'CiU · Junts', '#1f6fb2', /^(CIU|CDC|DL|JXS[IÍ]|JXCAT|JUNTSXCAT|CAT-JUNTS|JXCAT|PDC|UNIO)/],
  ['erc', 'ERC', '#f2a900', /^(ERC|EPDD|FE$|FEC|FRONT D)/],
  ['pp', 'AP · PP', '#1e88e5', /^(PP|A\.?P\.?|AP-)/],
  ['cs', "Ciutadans", '#f07c22', /^(C'S|CS)$/],
  ['vox', 'Vox', '#5cb85c', /^VOX/],
  ['cup', 'CUP', '#f0d000', /CUP/],
  ['centre', 'UCD · CDS', '#0a7c86', /^(U\.?C\.?D|CC-UCD|C\.?D\.?S)/],
  ['lliga', 'Lliga i dretes (1931–1936)', '#4a4f6a', /^(LLIGA|LC|LR|FCO|FRONT CAT|CC$|CONC|DC$|DRETA|DLR|DERECHA)/],
  ['local', 'Candidatures locals', '#7a5c3e', /^(P\.?C\.?P\.?B|PCXB|RECUPEREM|TXB|JUNTSXB|\(EAB\)|CM$)/],
];
const famOf = (sig) => { const u = (sig || '').toUpperCase().trim(); const f = FAM.find((x) => x[3].test(u)); return f ? f[0] : 'altres'; };

const TYPES = { M: 'Municipals', A: 'Parlament de Catalunya', G: 'Congrés dels Diputats', S: 'Senat', E: 'Parlament Europeu', R: 'Referèndums' };
const ref = rd('ref.json').filter((x) => x.id_nivell_territorial === 'MU');
const title = (s) => s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\b(Del|De|I)\b/g, (m) => m.toLowerCase());
const elections = conv
  .filter((c) => TYPES[c.codi_tipus_eleccio] && part.some((p) => p.id_eleccio === c.id_eleccio))
  .map((c) => {
    const p = part.find((x) => x.id_eleccio === c.id_eleccio);
    const rows = vots.filter((v) => v.id_eleccio === c.id_eleccio);
    // the Senate: one row per candidate (up to three per party, each voter up to three votes): a party counts its most voted candidate
    const senate = c.codi_tipus_eleccio === 'S';
    const byParty = {};
    if (senate) rows.forEach((r) => { const k = r.candidatura_codi; if (!byParty[k] || +r.vots > +byParty[k].vots) byParty[k] = r; });
    const rf = ref.find((x) => x.id_eleccio === c.id_eleccio);
    let parties = rf ? [
      { s: 'Sí', n: 'Sí', v: +rf.vots_si, e: 0, c: '#1f8a4c', f: 'si' },
      { s: 'No', n: 'No', v: +rf.vots_no, e: 0, c: '#c8102e', f: 'no' },
      { s: 'En blanc', n: 'En blanc', v: +rf.vots_blancs, e: 0, c: '#9aa0aa', f: 'blanc' },
    ] : (senate ? Object.values(byParty) : rows).map((r) => ({
      s: r.candidatura_sigles.trim(), n: r.candidatura_denominacio.trim(), v: +r.vots, e: +r.escons || 0,
      c: r.candidatura_color && /^#[0-9a-f]{6}$/i.test(r.candidatura_color) ? r.candidatura_color : null, f: famOf(r.candidatura_sigles),
    }));
    parties = parties.filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
    const out = {
      multi: senate || undefined,
      id: c.id_eleccio, t: c.codi_tipus_eleccio, date: c.data_eleccio.slice(0, 10), name: c.nom_eleccio,
      census: +p.cens_electoral, voters: +p.votants, nulls: +p.vots_nuls, blanks: +p.vots_blancs, valid: +p.vots_valids, parties,
    };
    // shares in the Senate are among the candidatures (votes per candidate, or summed per party in older years)
    if (senate) out.base = parties.reduce((t, p) => t + p.v, 0);
    if (c.codi_tipus_eleccio === 'M') {
      out.elected = ele.filter((x) => x.id_eleccio === c.id_eleccio && x.electe === 'S')
        .map((x) => ({ s: x.candidatura_sigles.trim(), n: [x.candidat_nom, x.candidat_primer_cognom, x.candidat_segon_cognom].filter(Boolean).join(' ').trim() }));
    }
    return out;
  })
  .sort((a, b) => a.date.localeCompare(b.date));
// Second Republic (1931-1936): Barberà del Vallès was Santa Maria de Barberà. Open lists: each voter could vote
// several candidates, so a list counts its most voted candidate; shares are among the lists. No turnout figures.
const repM = rd('rep-mun.json').filter((x) => /Santa Maria de Barber/.test(x.municipi));
const repC = rd('rep-cand.json').filter((x) => /Santa Maria de Barber/.test(x.municipi));
const REP_T = { Corts: 'G', Parlament: 'A' };
const abbr = (n) => n.replace(/(de|d'|i|la|del|dels|les|el)/gi, ' ').split(/[s']+/).filter(Boolean).map((w) => w[0].toUpperCase()).join('');
repM.forEach((m) => {
  const t = REP_T[m.eleccions];
  if (!t) return;
  const date = m.data.slice(0, 10);
  const lists = {};
  repC.filter((c) => c.data.slice(0, 10) === date && c.eleccions === m.eleccions && c.eleccions_parcials === m.eleccions_parcials).forEach((c) => {
    const name = c.nom_coalicio || c.partit, v = +c.vots_candidat || 0;
    const sig = (c.sigles_coalicio || '').trim() || abbr(name);
    if (!lists[name] || v > lists[name].v) lists[name] = { s: sig, n: name, v, e: 0, c: null };
  });
  const parties = Object.values(lists).filter((p) => p.v > 0).map((p) => Object.assign(p, { f: famOf(p.s) === 'altres' ? famOf(p.n) : famOf(p.s) })).sort((a, b) => b.v - a.v);
  if (!parties.length) return;
  const valid = parties.reduce((a, p) => a + p.v, 0);
  elections.push({
    id: t + date.slice(0, 4) + (m.eleccions_parcials === '1' ? 'P' : 'R'), t, date, old: true,
    name: (t === 'G' ? 'Eleccions a Corts' : 'Eleccions al Parlament de Catalunya') + ' ' + date.slice(0, 4) + (m.eleccions_parcials === '1' ? ' (parcials)' : ''),
    census: +m.cens || null, voters: null, nulls: m.vots_nuls ? +m.vots_nuls : null, blanks: m.vots_blancs ? +m.vots_blancs : null, valid, base: valid, parties,
  });
});
elections.sort((a, b) => a.date.localeCompare(b.date));
// mayors: one name per person (the register spells them in several ways), one row per term
const PEOPLE = [
  [/LOBO/i, 'Antonio Lobo Gutiérrez'], [/RIBAS/i, 'Juan Ribas Arboledas'], [/ROBLES/i, 'José Antonio Robles Serrano'],
  [/FRAGO/i, 'Ana del Frago Barés'], [/FUSTER/i, 'Sílvia Fuster Alay'], [/GARC[EÉ]S/i, 'Xavier Garcés Trillo'],
];
const PARTY = (p) => (/GESTORA/i.test(p) ? 'Comissió gestora' : p.replace(/^((PSC-PSOE))/, '$1'));
const terms = alc.map((a) => {
  const who = PEOPLE.find((x) => x[0].test(a.nom_alcalde));
  return { name: who ? who[1] : title(a.nom_alcalde), party: PARTY(a.partit_alcalde), from: (a.data_pressa_possessio || '').slice(0, 10), to: (a.data_baixa || '').slice(0, 10) || null };
}).sort((a, b) => a.from.localeCompare(b.from));
// one row per term; a term ends when it was left or, at the latest, when the next one began (the register has overlaps)
const mayors = terms.map((t, i) => {
  const next = terms[i + 1];
  const to = next ? (t.to && t.to < next.from ? t.to : next.from) : t.to;
  return { name: t.name, party: t.party, from: t.from, to };
});
const data = {
  municipality: 'Barberà del Vallès', code: '08252',
  generated: new Date().toISOString().slice(0, 10),
  types: TYPES,
  families: FAM.map((f) => ({ id: f[0], name: f[1], color: f[2] })).concat([{ id: 'altres', name: 'Altres', color: '#9aa0aa' },
    { id: 'si', name: 'Sí', color: '#1f8a4c' }, { id: 'no', name: 'No', color: '#c8102e' }, { id: 'blanc', name: 'En blanc', color: '#9aa0aa' }]),
  elections, mayors,
  // mayors before the 1979 register, known from elsewhere, with no dates for their term
  earlierMayors: [{ name: 'Comas', life: '1867–1947', note: "Antic alcalde de Barberà, segons la placa del carrer de l'Alcalde Comas. No se'n coneixen les dates del mandat." }],
  sources: [
    'https://analisi.transparenciacatalunya.cat/d/tgns-3xuy', 'https://analisi.transparenciacatalunya.cat/d/ntc4-rnwr',
    'https://analisi.transparenciacatalunya.cat/d/irrv-2mfc', 'https://analisi.transparenciacatalunya.cat/d/xnfg-weec',
    'https://analisi.transparenciacatalunya.cat/d/2v2p-vu4h', 'https://analisi.transparenciacatalunya.cat/d/dbhr-spf3',
    'https://analisi.transparenciacatalunya.cat/d/x8yr-e7bz', 'https://analisi.transparenciacatalunya.cat/d/782f-b47q',
  ],
};
fs.writeFileSync(path.join(ROOT, 'data.js'), '// Generated from Dades Obertes Catalunya (see sources): elections in Barberà del Vallès since 1976\nwindow.VOTA = ' + JSON.stringify(data) + ';\n');
const byT = {};
elections.forEach((e) => { byT[e.t] = (byT[e.t] || 0) + 1; });
console.log(byT, 'mayors', mayors.length, 'size', fs.statSync(path.join(ROOT, 'data.js')).size);
const fams = {};
elections.forEach((e) => e.parties.forEach((p) => { if (p.f === 'altres' && p.v > 400) fams[p.s] = (fams[p.s] || 0) + p.v; }));
console.log('altres > 400:', fams);
console.log(elections.filter((e) => !e.parties.length).map((e) => e.id).join(' '));

// ---------- results by census section (district-section), for the page of each election ----------
{
  const se = rd('vots-se.json');
  const out = {};
  const by = {};
  se.forEach((r) => { (by[r.id_eleccio] || (by[r.id_eleccio] = [])).push(r); });
  Object.keys(by).forEach((id) => {
    const rows = by[id], senate = id[0] === 'S';
    const secs = [...new Set(rows.map((r) => String(r.districte).padStart(2, '0') + '-' + String(r.secci_).padStart(3, '0')))].sort();
    // parties keyed by acronym, in the order of the town-wide result
    const el = elections.find((e) => e.id === id);
    const order = el ? el.parties.map((p) => p.s) : [];
    const sig = (r) => r.candidatura_sigles.trim();
    const names = [...new Set(rows.map(sig))].sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999));
    const v = secs.map(() => names.map(() => 0));
    rows.forEach((r) => {
      const i = secs.indexOf(String(r.districte).padStart(2, '0') + '-' + String(r.secci_).padStart(3, '0')), j = names.indexOf(sig(r));
      // the Senate lists one row per candidate: a candidature counts its most voted one
      v[i][j] = senate ? Math.max(v[i][j], +r.vots) : v[i][j] + +r.vots;
    });
    out[id] = { secs, parties: names, v };
  });
  fs.writeFileSync(path.join(ROOT, 'seccions.js'), '// Generated: votes per census section (district-section) for each election, from Dades Obertes Catalunya (ntc4-rnwr)\nwindow.SECCIONS = ' + JSON.stringify(out) + ';\n');
  console.log('sections file', fs.statSync(path.join(ROOT, 'seccions.js')).size);
}
