// The page of one election in Barberà del Vallès: eleccio.html?id=M20231. Data: window.VOTA (data.js) and
// window.SECCIONS (seccions.js: votes per census section).
(function () {
  'use strict';
  var V = window.VOTA, SEC = window.SECCIONS || {}, NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var fam = {}; V.families.forEach(function (f) { fam[f.id] = f; });
  var pct = function (a, b) { return b ? (100 * a) / b : 0; };
  var fmtN = function (n) { return new Intl.NumberFormat('ca').format(n); };
  var fmtP = function (p) { return p.toLocaleString('ca', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %'; };
  var fmtD = function (d) { return (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d).toLocaleString('ca', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var dateCa = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('ca', { day: 'numeric', month: 'long', year: 'numeric' }); };
  var el = function (name, attrs, parent) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  var colorOf = function (p) { return p.c || (fam[p.f] || fam.altres).color; };

  var qs = new URLSearchParams(location.search), id = qs.get('id') || location.hash.slice(1);
  var e = V.elections.find(function (x) { return x.id === id && x.parties.length; }) || V.elections.filter(function (x) { return x.t === 'M'; }).slice(-1)[0];
  var same = V.elections.filter(function (x) { return x.t === e.t && x.parties.length; });
  var idx = same.indexOf(e), prev = idx > 0 ? same[idx - 1] : null;
  var base = e.base || e.valid;
  var label = function (x) { return x.id === 'G20192' ? '2019 (nov.)' : x.id === 'G20191' ? '2019 (abr.)' : x.date.slice(0, 4); };
  var BANNER = { M: ['Municipals', '#c8102e', '#8b2f8f'], A: ['Parlament', '#f2a900', '#c8102e'], G: ['Congrés', '#1f6fb2', '#8b2f8f'], S: ['Senat', '#0a7c86', '#1f6fb2'], E: ['Europees', '#1f8a4c', '#1f6fb2'], R: ['Referèndum', '#8b2f8f', '#1f6fb2'] };

  // ---------- head ----------
  document.title = e.name + ' · Barberà vota · deiyx.cat';
  var b = BANNER[e.t] || BANNER.M;
  $('banner').style.setProperty('--b1', b[1]); $('banner').style.setProperty('--b2', b[2]);
  $('banner-text').textContent = b[0] + ' ' + e.date.slice(0, 4);
  $('title').textContent = e.name;
  $('subtitle').textContent = 'Barberà del Vallès' + (e.old ? ' (Santa Maria de Barberà)' : '') + ' · ' + dateCa(e.date);
  $('back').href = './#' + e.id;
  $('prevnext').innerHTML = same.map(function (x) { return '<a href="eleccio.html?id=' + x.id + '"' + (x === e ? ' aria-current="page"' : '') + '>' + label(x) + '</a>'; }).join('');

  // ---------- results ----------
  var M = e.t === 'M', seatsTot = e.parties.reduce(function (s, p) { return s + p.e; }, 0);
  var prevBySig = {};
  if (prev) prev.parties.forEach(function (p) { prevBySig[p.s] = pct(p.v, prev.base || prev.valid); });
  var top = e.parties[0] ? e.parties[0].v : 1;
  $('res-hint').textContent = e.multi || e.old ? 'Vot a persones: cada candidatura compta el seu candidat més votat; percentatges entre candidatures.' : e.t === 'R' ? 'Percentatges sobre els vots vàlids.' : 'Percentatges sobre els vots vàlids.' + (prev ? ' La variació és respecte de ' + label(prev) + '.' : '');
  var rows = e.parties.map(function (p) {
    var share = pct(p.v, base), was = prevBySig[p.s];
    var delta = !prev || e.t === 'R' ? '' : was == null ? '<span class="delta">nova</span>' : '<span class="delta ' + (share - was >= 0 ? 'up' : 'down') + '">' + fmtD(share - was) + '</span>';
    return '<tr><td class="party"><b>' + esc(p.s) + '</b>' + (p.n && p.n.toUpperCase() !== p.s.toUpperCase() ? '<small title="' + esc(p.n) + '">' + esc(p.n) + '</small>' : '') + '</td><td class="n">' + fmtN(p.v) + '</td><td class="n">' + fmtP(share) + '</td>' +
      '<td class="bar"><span style="width:' + (100 * p.v / top).toFixed(1) + '%;background:' + colorOf(p) + '"></span></td>' +
      (M ? '<td class="n"><b>' + (p.e || '') + '</b></td>' : '') + (prev && e.t !== 'R' ? '<td class="n">' + delta + '</td>' : '') + '</tr>';
  }).join('');
  var cols = 4 + (M ? 1 : 0) + (prev && e.t !== 'R' ? 1 : 0);
  var sumRow = function (label2, a, b2, cls) { return '<tr class="sum ' + (cls || '') + '"><td>' + label2 + '</td><td class="n">' + a + '</td><td class="n">' + (b2 || '') + '</td><td colspan="' + (cols - 3) + '"></td></tr>'; };
  var tail = '';
  if (e.blanks != null && e.t !== 'R') tail += sumRow('Vots en blanc', fmtN(e.blanks), fmtP(pct(e.blanks, e.valid)));
  if (e.nulls != null) tail += sumRow('Vots nuls', fmtN(e.nulls), '');
  if (e.voters) {
    tail += sumRow('Votants', fmtN(e.voters), '', 'total');
    tail += sumRow('Participació', '', fmtP(pct(e.voters, e.census)), 'total');
    tail += sumRow('Abstenció', fmtN(e.census - e.voters), fmtP(pct(e.census - e.voters, e.census)));
  }
  if (e.census) tail += sumRow('Cens', fmtN(e.census), '');
  $('results').innerHTML = '<thead><tr><th>Candidatura</th><th class="n">Vots</th><th class="n">%</th><th class="bar"></th>' + (M ? '<th class="n"><span class="long">Regidors</span><span class="short">Reg.</span></th>' : '') + (prev && e.t !== 'R' ? '<th class="n">Var.</th>' : '') + '</tr></thead><tbody>' + rows + tail + '</tbody>';

  // ---------- hemicycle: the seats of the council, or the share of the vote as a half ring ----------
  function hemicycle(box, groups, total, centre) {
    var W = 360, H = 200, cx = W / 2, cy = H - 14, R1 = 168, R0 = 62;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Hemicicle' }, box);
    // rows of seats, seats in each row proportional to its radius; the number of rows is the one where the
    // space between seats along a row is closest to the space between rows, so the seats sit evenly
    var layout = function (n) {
      var gap = (R1 - R0) / n, radii = [], k;
      for (k = 0; k < n; k++) radii.push(R0 + gap * (k + 0.5));
      var sumR = radii.reduce(function (s, r) { return s + r; }, 0), per = radii.map(function (r) { return Math.max(1, Math.round((total * r) / sumR)); });
      per[n - 1] += total - per.reduce(function (s, x) { return s + x; }, 0);
      var along = Math.min.apply(null, radii.map(function (r, k) { return per[k] > 1 ? (Math.PI * r) / (per[k] - 1) : 2 * gap; }));
      return { n: n, gap: gap, radii: radii, per: per, along: along, bad: Math.abs(Math.log(along / gap)) };
    };
    var best = layout(1);
    for (var n = 2; n <= 12; n++) { var l = layout(n); if (l.per[0] >= 1 && l.bad < best.bad) best = l; }
    var rowsN = best.n, radii = best.radii, per = best.per;
    var seats = [];
    radii.forEach(function (r, k) {
      var n = per[k];
      for (var j = 0; j < n; j++) { var a = n === 1 ? Math.PI / 2 : Math.PI - (Math.PI * j) / (n - 1); seats.push({ a: a, r: r }); }
    });
    seats.sort(function (p, q) { return q.a - p.a || p.r - q.r; });
    var size = Math.min(13, Math.min(best.along, best.gap) * 0.44);
    var i = 0;
    groups.forEach(function (g) {
      for (var s = 0; s < g.n; s++, i++) { var st = seats[i]; if (!st) return; var c = el('circle', { cx: cx + st.r * Math.cos(st.a), cy: cy - st.r * Math.sin(st.a), r: size, fill: g.color }, svg); el('title', {}, c).textContent = g.name; }
    });
    var t = el('text', { x: cx, y: cy - 6, 'text-anchor': 'middle', 'font-size': 40 }, svg); t.textContent = centre;
  }
  function halfRing(box, groups, centre) {
    var W = 360, H = 200, cx = W / 2, cy = H - 12, R1 = 170, R0 = 95, sum = groups.reduce(function (s, g) { return s + g.v; }, 0);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Distribució del vot' }, box), a0 = Math.PI;
    var P = function (r, a) { return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy - r * Math.sin(a)).toFixed(2); };
    groups.forEach(function (g) {
      var a1 = a0 - (Math.PI * g.v) / sum, large = a0 - a1 > Math.PI ? 1 : 0;
      var p = el('path', { d: 'M' + P(R1, a0) + 'A' + R1 + ' ' + R1 + ' 0 ' + large + ' 1 ' + P(R1, a1) + 'L' + P(R0, a1) + 'A' + R0 + ' ' + R0 + ' 0 ' + large + ' 0 ' + P(R0, a0) + 'Z', fill: g.color, stroke: 'var(--card)', 'stroke-width': 1.5 }, svg);
      el('title', {}, p).textContent = g.name + ' · ' + fmtP(pct(g.v, sum));
      a0 = a1;
    });
    var t = el('text', { x: cx, y: cy - 6, 'text-anchor': 'middle', 'font-size': 34 }, svg); t.textContent = centre;
  }
  if (M && seatsTot) {
    $('hemi-title').textContent = 'Ple municipal';
    var withSeats = e.parties.filter(function (p) { return p.e; });
    hemicycle($('hemi'), withSeats.map(function (p) { return { n: p.e, color: colorOf(p), name: p.s }; }), seatsTot, String(seatsTot));
    $('hemi-legend').innerHTML = withSeats.map(function (p) { return '<li><i style="background:' + colorOf(p) + '"></i>' + esc(p.s) + ' · ' + p.e + '</li>'; }).join('');
    // the councillors and the mayors of this council
    var nextM = same[idx + 1], end = nextM ? nextM.date : '9999';
    var mayors = (V.mayors || []).filter(function (m) { return m.from < end && (!m.to || m.to > e.date); });
    $('council').innerHTML = (mayors.length ? '<div class="mayor-now" style="margin-top:14px">' + mayors.map(function (m) { return '<div><small>Alcalde/essa del ' + dateCa(m.from) + (m.to ? ' al ' + dateCa(m.to) : ' ençà') + '</small>' + esc(m.name) + ' · ' + esc(m.party) + '</div>'; }).join('') + '</div>' : '') +
      (e.elected && e.elected.length ? '<ul class="people">' + withSeats.map(function (p) {
        return '<li><b><i style="background:' + colorOf(p) + '"></i>' + esc(p.s) + '</b><span>' + esc(e.elected.filter(function (x) { return x.s === p.s; }).map(function (x) { return x.n; }).join(', ')) + '</span></li>';
      }).join('') + '</ul>' : '');
  } else {
    $('hemi-title').textContent = 'Distribució del vot';
    var main = e.parties.filter(function (p) { return pct(p.v, base) >= 1; }), rest = e.parties.filter(function (p) { return pct(p.v, base) < 1; }).reduce(function (s, p) { return s + p.v; }, 0);
    var groups = main.map(function (p) { return { v: p.v, color: colorOf(p), name: p.s }; });
    if (rest) groups.push({ v: rest, color: '#c4c7cc', name: 'Altres' });
    halfRing($('hemi'), groups, e.voters ? fmtP(pct(e.voters, e.census)) : fmtN(base));
    $('hemi-legend').innerHTML = groups.map(function (g) { return '<li><i style="background:' + g.color + '"></i>' + esc(g.name) + ' · ' + fmtP(pct(g.v, groups.reduce(function (s, x) { return s + x.v; }, 0))) + '</li>'; }).join('') + '<li style="cursor:default">' + (e.voters ? 'Al centre, la participació' : 'Al centre, els vots a candidatures') + '</li>';
  }

  // ---------- change from the previous election of the same kind, by family ----------
  if (prev && e.t !== 'R') {
    $('cmp-title').textContent = 'Respecte de ' + label(prev);
    var share = function (x, f) { return pct(x.parties.filter(function (p) { return p.f === f; }).reduce(function (s, p) { return s + p.v; }, 0), x.base || x.valid); };
    var list = V.families.map(function (f) { return { f: f, now: share(e, f.id), was: share(prev, f.id) }; }).filter(function (r) { return r.now >= 1 || r.was >= 1; })
      .sort(function (a, c) { return c.now - a.now; });
    var maxD = Math.max.apply(null, list.map(function (r) { return Math.abs(r.now - r.was); }).concat([5]));
    $('compare').innerHTML = '<ul class="cmp">' + list.map(function (r) {
      var d = r.now - r.was, w = (50 * Math.abs(d)) / maxD;
      return '<li><span>' + esc(r.f.name) + ' <small style="color:var(--muted)">' + fmtP(r.now) + '</small></span><span class="track"><span style="background:' + r.f.color + ';left:' + (d >= 0 ? 50 : 50 - w) + '%;width:' + w + '%"></span></span><span class="n ' + (d >= 0 ? 'up' : 'down') + '">' + fmtD(d) + '</span></li>';
    }).join('') + '</ul>';
  } else $('compare-card').hidden = true;

  // ---------- census sections ----------
  var S = SEC[e.id];
  if (S && S.secs.length) {
    var colorBySig = {}; e.parties.forEach(function (p) { colorBySig[p.s] = colorOf(p); });
    var shown = S.parties.slice(0, 9);
    var tot = S.v.map(function (row) { return row.reduce(function (s, x) { return s + x; }, 0); });
    var allT = S.parties.map(function (_, j) { return S.v.reduce(function (s, row) { return s + row[j]; }, 0); }), allSum = allT.reduce(function (s, x) { return s + x; }, 0);
    var win = S.v.map(function (row) { var m = 0; row.forEach(function (x, j) { if (x > row[m]) m = j; }); return m; });
    $('winners').innerHTML = S.secs.map(function (s, i) { var w = S.parties[win[i]]; return '<span style="background:' + (colorBySig[w] || '#888') + '" title="' + esc(w) + '">' + s + '</span>'; }).join('');
    var cell = function (v, t, isWin, sig) {
      var p = pct(v, t), c = colorBySig[sig] || '#888';
      return '<td class="' + (isWin ? 'win' : '') + '" style="background:' + c + Math.round(Math.min(1, p / 60) * 70 + 8).toString(16).padStart(2, '0') + '">' + p.toFixed(1).replace('.', ',') + '</td>';
    };
    $('sections').innerHTML = '<thead><tr><th>Secció</th>' + shown.map(function (s) { return '<th>' + esc(s) + '</th>'; }).join('') + '<th>Vots</th></tr></thead><tbody>' +
      '<tr class="tot"><td>Total</td>' + shown.map(function (s, j) { return cell(allT[j], allSum, j === 0, s); }).join('') + '<td>' + fmtN(allSum) + '</td></tr>' +
      S.secs.map(function (s, i) { return '<tr><td>' + s + '</td>' + shown.map(function (sig, j) { return cell(S.v[i][j], tot[i], win[i] === j, sig); }).join('') + '<td>' + fmtN(tot[i]) + '</td></tr>'; }).join('') + '</tbody>';
    if (e.multi) $('sec-hint').textContent = 'Percentatge de cada candidatura (el seu candidat més votat) a cada secció censal (districte-secció).';
    sectionMap(S, tot, win, colorBySig);
  } else $('sections-card').hidden = true;

  // The map of census sections: who won each one, or the share of one candidature. It is drawn only when the
  // election has the same sections as the map (2015 onwards); before that the city was cut up differently.
  function sectionMap(S, tot, win, colorBySig) {
    var G = window.SECCIONS_GEO;
    if (!G || S.secs.length !== Object.keys(G.secs).length || !S.secs.every(function (s) { return G.secs[s]; })) {
      $('sec-hint').textContent += ' El mapa només hi és des del 2015: abans les seccions eren unes altres.';
      return;
    }
    $('secmap').hidden = false; $('winners').hidden = true;
    var modes = [{ id: -1, name: 'Guanyador' }].concat(S.parties.slice(0, 6).map(function (s, j) { return { id: j, name: s }; }));
    var mode = -1;
    $('map-modes').innerHTML = modes.map(function (m) { return '<button type="button" data-m="' + m.id + '">' + esc(m.name) + '</button>'; }).join('');
    var svg = el('svg', { viewBox: '-6 -6 ' + (G.w + 12) + ' ' + (G.h + 12), role: 'img', 'aria-label': 'Mapa de les seccions censals de Barberà del Vallès' }, $('map-box'));
    var gP = el('g', {}, svg), gT = el('g', { 'class': 'labels' }, svg);
    var shapes = S.secs.map(function (s, i) {
      var g = G.secs[s], p = el('path', { d: g.d, 'fill-rule': 'evenodd' }, gP);
      var t = el('text', { x: g.c[0], y: g.c[1] + 4, 'text-anchor': 'middle' }, gT); t.textContent = +s.slice(3);
      p.addEventListener('pointerenter', function () { gP.appendChild(p); });
      p.addEventListener('pointermove', function (ev) { showTip(ev, i); });
      p.addEventListener('pointerleave', function () { $('tip').hidden = true; });
      return p;
    });
    var maxShare = function (j) { return Math.max.apply(null, S.v.map(function (row, i) { return pct(row[j], tot[i]); })); };
    function paint() {
      [].forEach.call($('map-modes').children, function (b) { b.setAttribute('aria-pressed', String(+b.dataset.m === mode)); });
      var hi = mode >= 0 ? maxShare(mode) : 0, lo = mode >= 0 ? Math.min.apply(null, S.v.map(function (row, i) { return pct(row[mode], tot[i]); })) : 0;
      shapes.forEach(function (p, i) {
        var j = mode < 0 ? win[i] : mode, share = pct(S.v[i][j], tot[i]);
        var a = mode < 0 ? 0.45 + 0.55 * Math.min(1, share / 50) : 0.12 + 0.88 * (hi > lo ? (share - lo) / (hi - lo) : 1);
        p.setAttribute('fill', colorBySig[S.parties[j]] || '#888'); p.setAttribute('fill-opacity', a.toFixed(2));
      });
      $('map-hint').textContent = mode < 0
        ? winsText() + '. Color de la candidatura més votada a cada secció; com més intens, més alt el seu percentatge. Límits de les seccions del 2023 (INE).'
        : S.parties[mode] + ': de ' + fmtP(lo) + ' (més clar) a ' + fmtP(hi) + ' (més intens) segons la secció. Límits de les seccions del 2023 (INE).';
    }
    function winsText() {
      var n = {}; win.forEach(function (j) { n[j] = (n[j] || 0) + 1; });
      return Object.keys(n).sort(function (a, c) { return n[c] - n[a]; }).map(function (j) { return S.parties[j] + ' guanya ' + (n[j] === S.secs.length ? 'a totes les ' + n[j] + ' seccions' : 'a ' + n[j] + (n[j] === 1 ? ' secció' : ' seccions')); }).join(', ');
    }
    function showTip(ev, i) {
      var row = S.v[i].map(function (v, j) { return { j: j, v: v }; }).sort(function (a, c) { return c.v - a.v; }).slice(0, 5);
      var t = $('tip');
      t.innerHTML = '<b>Secció ' + S.secs[i] + '</b>' + row.map(function (r) {
        return '<div><span><i style="background:' + (colorBySig[S.parties[r.j]] || '#888') + '"></i>' + esc(S.parties[r.j]) + '</span><span>' + fmtP(pct(r.v, tot[i])) + '</span></div>';
      }).join('') + '<div style="color:var(--muted)"><span>Vots</span><span>' + fmtN(tot[i]) + '</span></div>';
      t.hidden = false;
      var x = ev.clientX + 14, y = ev.clientY + 14;
      if (x + t.offsetWidth > innerWidth - 8) x = ev.clientX - t.offsetWidth - 14;
      if (y + t.offsetHeight > innerHeight - 8) y = ev.clientY - t.offsetHeight - 14;
      t.style.left = x + 'px'; t.style.top = y + 'px';
    }
    $('map-modes').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) { mode = +b.dataset.m; paint(); } });
    paint();
  }

  $('note').innerHTML = (e.old ? 'Segona República: Barberà del Vallès es deia Santa Maria de Barberà; llistes obertes, sense dades de participació ni per seccions. ' : '') +
    'Dades: Generalitat de Catalunya, <a href="https://analisi.transparenciacatalunya.cat/">Dades Obertes Catalunya</a>. Les seccions censals canvien amb els anys: el mateix codi no sempre és el mateix tros de ciutat.';
})();
