// Census sections of Barberà del Vallès (INE, Censo 2023 layer, EPSG:4326) -> SVG paths in seccions-geo.js
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'seccions-geo.js');
const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'raw', 'seccions-ine.json'), 'utf8'));
const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
j.features.forEach((f) => polys(f.geometry).forEach((p) => p.forEach((r) => r.forEach(([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }))));
const k = Math.cos(((minY + maxY) / 2) * Math.PI / 180), W = 600, s = W / ((maxX - minX) * k), H = Math.round((maxY - minY) * s);
const P = ([x, y]) => [Math.round((x - minX) * k * s * 10) / 10, Math.round((maxY - y) * s * 10) / 10];
const secs = {};
j.features.forEach((f) => {
  const code = f.properties.cdis + '-' + f.properties.csec;
  let A = 0, cx = 0, cy = 0, d = '';
  polys(f.geometry).forEach((poly) => poly.forEach((ring, ri) => {
    const pts = ring.map(P).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    d += 'M' + pts.map((p) => p.join(',')).join('L') + 'Z';
    if (ri === 0) for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], c = x0 * y1 - x1 * y0; A += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; }
  }));
  secs[code] = { d, c: [Math.round(cx / (3 * A)), Math.round(cy / (3 * A))], pop: f.properties.n_personas };
});
const out = { w: W, h: H, year: 2023, secs };
fs.writeFileSync(OUT, '// Generated: census sections of Barberà del Vallès as SVG paths (INE, Censo 2023, sections layer)\nwindow.SECCIONS_GEO = ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(secs).length, W, H, fs.statSync(OUT).size);
