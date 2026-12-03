// Downloads the raw data for Barberà vota into data/raw/ (not committed): Dades Obertes Catalunya (Socrata API) for
// the elections, and the INE census-section layer for the map. Then run build.cjs and geo.cjs.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const RAW = path.join(__dirname, '..', 'data', 'raw');
const SOC = 'https://analisi.transparenciacatalunya.cat/resource/';
const INE = 'https://www.ine.es/servergis/rest/services/Hosted/Censo_2023___N%C3%BAmero_de_personas/FeatureServer/2/query';
const q = (o) => Object.entries(o).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
const FILES = {
  'conv.json': SOC + 'tgns-3xuy.json?' + q({ $limit: 5000 }), // convocatòries
  'vots-mu.json': SOC + 'ntc4-rnwr.json?' + q({ territori_codi: '08252', id_nivell_territorial: 'MU', $limit: 50000 }), // votes, whole town
  'vots-se.json': SOC + 'ntc4-rnwr.json?' + q({ territori_codi: '08252', id_nivell_territorial: 'SE', $limit: 50000 }), // votes per census section
  'part.json': SOC + 'irrv-2mfc.json?' + q({ territori_codi: '08252', $limit: 50000 }), // turnout
  'electes.json': SOC + 'xnfg-weec.json?' + q({ territori_codi: '08252', electe: 'S', $limit: 5000 }), // elected candidates
  'alcaldes.json': SOC + '2v2p-vu4h.json?' + q({ $where: "NOM_ENS like '%Barberà del Vallès%'", $limit: 200 }), // mayors
  'ref.json': SOC + 'dbhr-spf3.json?' + q({ territori_codi: '08252', $limit: 500 }), // referendums
  'rep-mun.json': SOC + 'x8yr-e7bz.json?' + q({ $where: "municipi like '%Barber%'", $limit: 100 }), // Second Republic, totals
  'rep-cand.json': SOC + '782f-b47q.json?' + q({ $where: "municipi like '%Barber%'", $limit: 2000 }), // Second Republic, candidates
  'seccions-ine.json': INE + '?' + q({ where: "cumun='08252'", outFields: 'cusec,cdis,csec,n_personas', outSR: 4326, f: 'geojson' }), // section boundaries
};
(async () => {
  fs.mkdirSync(RAW, { recursive: true });
  for (const [name, url] of Object.entries(FILES)) {
    let text;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(name + ': HTTP ' + res.status);
      text = await res.text();
    } catch (err) {
      // ine.es sends an incomplete certificate chain that Node rejects; curl uses the system's certificates
      console.log(name, 'fetch failed (' + (err.cause ? err.cause.code : err.message) + '), trying curl');
      text = execFileSync('curl', ['-sS', '--fail', '-m', '120', url], { encoding: 'utf8', maxBuffer: 1 << 28 });
    }
    JSON.parse(text); // fail early on an error page
    fs.writeFileSync(path.join(RAW, name), text);
    console.log(name, text.length);
  }
})();
