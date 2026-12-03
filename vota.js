// Barberà vota: elections in Barberà del Vallès. Data: window.VOTA (data.js, from Dades Obertes Catalunya).
(function () {
  'use strict';
  var V = window.VOTA, NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var fam = {}; V.families.forEach(function (f) { fam[f.id] = f; });
  var pct = function (a, b) { return b ? (100 * a) / b : 0; };
  var fmtN = function (n) { return new Intl.NumberFormat('ca').format(n); };
  var fmtP = function (p) { return p.toLocaleString('ca', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var dateCa = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('ca', { day: 'numeric', month: 'long', year: 'numeric' }); };
  var el = function (name, attrs, parent) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  var tip = $('tip');
  var showTip = function (html, ev) {
    tip.innerHTML = html; tip.hidden = false;
    var x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + 220 > innerWidth) x = ev.clientX - 230;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  var hideTip = function () { tip.hidden = true; };

  var TYPES = ['M', 'A', 'G', 'S', 'E', 'R'];
  var state = { t: 'M', id: null, off: {} };
  try { var h = location.hash.slice(1); if (TYPES.indexOf(h[0]) >= 0) { state.t = h[0]; if (V.elections.some(function (e) { return e.id === h; })) state.id = h; } } catch (e) {}
  var of = function (t) { return V.elections.filter(function (e) { return e.t === t && e.parties.length; }); };
  var label = function (e) { return e.id === 'G20192' ? '2019 (nov.)' : e.id === 'G20191' ? '2019 (abr.)' : e.id === 'G1931P' ? '1931' : e.date.slice(0, 4); };

  // ---------- type tabs ----------
  var types = $('types');
  TYPES.forEach(function (t) {
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.t = t; b.textContent = V.types[t];
    b.addEventListener('click', function () { state.t = t; state.id = null; render(); });
    types.appendChild(b);
  });

  // ---------- a line chart: years along x, percentages up y ----------
  // series: [{ id, name, color, points: [{ x (index), y (%), ref }] }]
  function lineChart(box, xs, series, opts) {
    box.innerHTML = '';
    var W = box.clientWidth || 800, H = Math.max(220, Math.min(360, W * 0.42)), m = { l: 34, r: 12, t: 10, b: 26 };
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': opts.label }, box);
    var maxY = Math.max(10, Math.ceil(Math.max.apply(null, series.flatMap(function (s) { return s.points.map(function (p) { return p.y; }); }).concat([0])) / 10) * 10);
    if (opts.maxY) maxY = opts.maxY;
    var xAt = function (i) { return m.l + (xs.length < 2 ? (W - m.l - m.r) / 2 : (i * (W - m.l - m.r)) / (xs.length - 1)); };
    var yAt = function (v) { return H - m.b - (v / maxY) * (H - m.t - m.b); };
    var g = el('g', { class: 'grid' }, svg), ax = el('g', { class: 'axis' }, svg);
    var step = maxY > 60 ? 20 : 10;
    for (var v = 0; v <= maxY; v += step) {
      el('line', { x1: m.l, x2: W - m.r, y1: yAt(v), y2: yAt(v) }, g);
      el('text', { x: m.l - 6, y: yAt(v) + 4, 'text-anchor': 'end' }, ax).textContent = v + '%';
    }
    // columns: hover shows all values of that election, click selects it
    var colW = xs.length > 1 ? (W - m.l - m.r) / (xs.length - 1) : W - m.l - m.r;
    var cols = el('g', {}, svg);
    var every = Math.ceil(xs.length / Math.max(1, Math.floor((W - m.l - m.r) / 46)));
    xs.forEach(function (x, i) {
      if (i % every === 0 || (i === xs.length - 1 && i % every >= every / 2)) el('text', { x: xAt(i), y: H - 8, 'text-anchor': 'middle' }, ax).textContent = x.label;
      var r = el('rect', { class: 'col' + (opts.selected === x.ref ? ' on' : ''), x: xAt(i) - colW / 2, y: m.t, width: colW, height: H - m.t - m.b, rx: 6 }, cols);
      r.addEventListener('mousemove', function (ev) {
        var rows = series.map(function (s) { var p = s.points.find(function (q) { return Math.abs(q.x - i) < 0.5; }); return p ? [s, p.y] : null; }).filter(Boolean).sort(function (a, b) { return b[1] - a[1]; });
        showTip('<b>' + esc(x.title) + '</b>' + rows.map(function (r2) { return '<div><span><i style="background:' + r2[0].color + '"></i>' + esc(r2[0].name) + '</span><span>' + fmtP(r2[1]) + '</span></div>'; }).join(''), ev);
      });
      r.addEventListener('mouseleave', hideTip);
      if (opts.onPick) r.addEventListener('click', function () { opts.onPick(x.ref); });
    });
    if (opts.gapAfter != null && opts.gapAfter >= 0 && opts.gapAfter < xs.length - 1) {
      var gx0 = xAt(opts.gapAfter), gx1 = xAt(opts.gapAfter + 1);
      var band = el('g', { class: 'gap' }, svg);
      el('rect', { x: gx0 + 8, y: m.t, width: Math.max(0, gx1 - gx0 - 16), height: H - m.t - m.b, rx: 6 }, band);
      el('text', { x: (gx0 + gx1) / 2, y: m.t + 16, 'text-anchor': 'middle' }, band).textContent = 'dictadura';
      el('text', { x: (gx0 + gx1) / 2, y: m.t + 30, 'text-anchor': 'middle' }, band).textContent = '1939–1975';
    }
    var gs = el('g', { class: 'series' }, svg);
    series.forEach(function (s) {
      var pts = s.points.slice().sort(function (a, b) { return a.x - b.x; });
      if (opts.lines !== false && pts.length > 1) {
        var d = '', prev = null;
        pts.forEach(function (p) {
          var cut = !prev || (opts.gapAfter != null && prev.x <= opts.gapAfter && p.x > opts.gapAfter);
          d += (cut ? 'M' : 'L') + xAt(p.x).toFixed(1) + ' ' + yAt(p.y).toFixed(1);
          prev = p;
        });
        el('path', { d: d, stroke: s.color }, gs);
      }
      pts.forEach(function (p) { el('circle', { cx: xAt(p.x), cy: yAt(p.y), r: opts.lines === false ? 5 : 3.6, fill: s.color }, gs); });
    });
  }

  // ---------- evolution by family for the chosen type ----------
  function evolution() {
    var list = of(state.t);
    $('evo-title').textContent = 'Evolució del vot · ' + V.types[state.t];
    $('evo-hint').textContent = state.t === 'R' ? 'Percentatge de sí, no i en blanc sobre els vots vàlids. Toca un any per veure\'n el detall.' : 'Percentatge sobre els vots vàlids, per famílies de partits. Toca un any per veure\'n el detall.';
    var xs = list.map(function (e) { return { label: label(e), title: e.name, ref: e.id }; });
    var shares = V.families.map(function (f) {
      var points = [];
      list.forEach(function (e, i) {
        var v = e.parties.filter(function (p) { return p.f === f.id; }).reduce(function (s, p) { return s + p.v; }, 0);
        if (v) points.push({ x: i, y: pct(v, e.base || e.valid) });
      });
      return { id: f.id, name: f.name, color: f.color, points: points, max: Math.max.apply(null, points.map(function (p) { return p.y; }).concat([0])) };
    }).filter(function (s) { return s.max >= 1.5; });
    var gapAfter = -1; list.forEach(function (e, i) { if (e.old) gapAfter = i; });
    lineChart($('evo'), xs, shares.filter(function (s) { return !state.off[s.id]; }), { label: 'Evolució del vot', selected: state.id, gapAfter: gapAfter, onPick: function (id) { state.id = id; render(); $('detail').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
    var lg = $('evo-legend');
    lg.innerHTML = shares.map(function (s) { return '<li data-f="' + s.id + '"' + (state.off[s.id] ? ' class="off"' : '') + '><i style="background:' + s.color + '"></i>' + esc(s.name) + '</li>'; }).join('');
    lg.onclick = function (ev) { var li = ev.target.closest('li'); if (!li) return; state.off[li.dataset.f] = !state.off[li.dataset.f]; evolution(); };
  }

  // ---------- one election ----------
  function detail() {
    var list = of(state.t);
    if (!state.id || !list.some(function (e) { return e.id === state.id; })) state.id = list[list.length - 1].id;
    var e = V.elections.find(function (x) { return x.id === state.id; });
    $('years').innerHTML = list.map(function (x) { return '<button type="button" data-id="' + x.id + '" aria-pressed="' + (x.id === e.id) + '">' + label(x) + '</button>'; }).join('');
    $('years').onclick = function (ev) { var b = ev.target.closest('button'); if (b) { state.id = b.dataset.id; render(); } };
    $('det-title').textContent = e.name;
    $('det-more').href = 'eleccio.html?id=' + e.id;
    var seats = e.parties.reduce(function (s, p) { return s + p.e; }, 0);
    $('det-stats').innerHTML = (e.old ? [['Data', dateCa(e.date)], ['Cens', e.census ? fmtN(e.census) : '—']]
      : [['Data', dateCa(e.date)], ['Participació', fmtP(pct(e.voters, e.census))], ['Votants', fmtN(e.voters)], ['Cens', fmtN(e.census)]])
      .map(function (s) { return '<span>' + s[0] + '<b>' + s[1] + '</b></span>'; }).join('');
    var top = e.parties[0] ? e.parties[0].v : 1;
    $('det-bars').innerHTML = e.parties.filter(function (p, i) { return i < 12 || p.e; }).map(function (p) {
      var c = p.c || (fam[p.f] || fam.altres).color;
      return '<li><span class="nm" title="' + esc(p.n) + '">' + esc(p.s) + '<small>' + esc(p.n) + '</small></span><span class="bar"><span style="width:' + (100 * p.v / top).toFixed(1) + '%;background:' + c + '"></span></span><span class="pc">' + fmtP(pct(p.v, e.base || e.valid)) + '<small>' + fmtN(p.v) + (state.t === 'M' && p.e ? ' · ' + p.e + ' reg.' : '') + '</small></span></li>';
    }).join('') + (e.parties.length > 12 ? '<li class="empty">i ' + (e.parties.length - 12) + ' candidatures més</li>' : '');
    // side: municipal elections show the council and the mayors of the term; the others, blank and null votes
    var side = $('det-side');
    if (e.old) {
      side.innerHTML = '<h3>Segona República</h3><p class="old-note">Barberà del Vallès es deia <b>Santa Maria de Barberà</b>. Es votava amb llistes obertes: cada votant podia triar diversos candidats, de manera que aquí cada candidatura compta els vots del seu candidat més votat i els percentatges són entre candidatures, no sobre els votants. ' +
        (e.census && e.census < 500 ? 'Fins al 1933 només votaven els homes. ' : '') + 'No hi ha dades de participació.</p>';
    } else if (state.t === 'M') {
      var y0 = e.date.slice(0, 4), term = y0 + '-' + (+y0 + 4);
      // the mayors during this council: from this election to the next municipal one
      var next = list.filter(function (x) { return x.date > e.date; })[0], end = next ? next.date : '9999';
      var mayors = V.mayors.filter(function (m) { return m.from < end && (!m.to || m.to > e.date); });
      var color = function (s) { var p = e.parties.find(function (q) { return q.s === s; }); return p ? p.c || (fam[p.f] || fam.altres).color : '#999'; };
      side.innerHTML = '<h3>Ple municipal · ' + seats + ' regidors</h3><div class="council">' +
        e.parties.filter(function (p) { return p.e; }).map(function (p) { return Array(p.e + 1).join('<i style="background:' + (p.c || (fam[p.f] || fam.altres).color) + '" title="' + esc(p.s) + '"></i>'); }).join('') + '</div>' +
        (mayors.length ? '<div class="mayor-now">' + mayors.map(function (m) { return '<div><small>Alcalde/essa del ' + dateCa(m.from) + (m.to ? ' al ' + dateCa(m.to) : ' ençà') + '</small>' + esc(m.name) + ' · ' + esc(m.party) + '</div>'; }).join('') + '</div>' : '') +
        (e.elected && e.elected.length ? '<ul class="people">' + e.parties.filter(function (p) { return p.e; }).map(function (p) {
          var names = e.elected.filter(function (x) { return x.s === p.s; }).map(function (x) { return x.n; });
          return '<li><b><i style="background:' + color(p.s) + '"></i>' + esc(p.s) + '</b><span>' + esc(names.join(', ')) + '</span></li>';
        }).join('') + '</ul>' : '');
    } else {
      side.innerHTML = (e.multi ? '<p class="old-note" style="margin-bottom:12px">Al Senat cada votant pot triar fins a tres candidats: aquí cada candidatura compta el seu candidat més votat i els percentatges són entre candidatures.</p>' : '') + '<h3>Vots</h3><ul class="people">' +
        '<li><b>Vàlids</b><span>' + fmtN(e.valid) + '</span></li>' +
        '<li><b>En blanc</b><span>' + fmtN(e.blanks) + ' (' + fmtP(pct(e.blanks, e.valid)) + ')</span></li>' +
        '<li><b>Nuls</b><span>' + fmtN(e.nulls) + '</span></li>' +
        '<li><b>Abstenció</b><span>' + fmtN(e.census - e.voters) + ' (' + fmtP(pct(e.census - e.voters, e.census)) + ')</span></li></ul>';
    }
  }

  // ---------- turnout of every election and referendum ----------
  var TCOL = { M: '#c8102e', A: '#f2a900', G: '#1f6fb2', E: '#1f8a4c', R: '#8b2f8f' };
  function turnout() {
    var all = V.elections.filter(function (e) { return e.census && e.voters; });
    var years = []; for (var y = 1976; y <= 2026; y++) years.push(y);
    var xs = years.map(function (y) { return { label: String(y), title: String(y), ref: null }; });
    var series = ['M', 'A', 'G', 'E', 'R'].map(function (t) {
      return { id: t, name: V.types[t], color: TCOL[t], points: all.filter(function (e) { return e.t === t; }).map(function (e) { return { x: +e.date.slice(0, 4) - 1976 + (+e.date.slice(5, 7) - 1) / 12, y: pct(e.voters, e.census) }; }) };
    });
    lineChart($('turnout'), xs, series.filter(function (s) { return s.id !== 'R'; }).concat(series.filter(function (s) { return s.id === 'R'; }).map(function (s) { return Object.assign({}, s); })), { label: 'Participació', maxY: 100 });
    // referendums: dots only
    var svg = $('turnout').querySelector('svg .series');
    var paths = svg.querySelectorAll('path'); paths.forEach(function (p) { if (p.getAttribute('stroke') === TCOL.R) p.remove(); });
    $('turnout-legend').innerHTML = series.map(function (s) { return '<li><i style="background:' + s.color + '"></i>' + esc(s.name) + '</li>'; }).join('');
  }

  // ---------- mayors ----------
  function mayors() {
    var col = function (p) { return /PSC/.test(p) ? fam.psc.color : /PSUC/.test(p) ? fam.comuns.color : /PCXB|PCPB/i.test(p.replace(/\./g, '')) ? fam.local.color : '#9aa0aa'; };
    $('mayors').innerHTML = (V.earlierMayors || []).map(function (m) {
      return '<li class="earlier"><span class="when">Abans del 1979</span><span>' + esc(m.name) + ' <small>(' + esc(m.life) + ')</small><small class="note">' + esc(m.note) + '</small></span></li>';
    }).join('') + V.mayors.map(function (m) {
      return '<li><span class="when">' + m.from.slice(0, 4) + '–' + (m.to ? m.to.slice(0, 4) : 'avui') + '</span><span>' + esc(m.name) + '</span><span class="party" style="background:' + col(m.party) + '">' + esc(m.party) + '</span></li>';
    }).join('');
  }

  function render() {
    types.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === state.t ? 'true' : 'false'); });
    detail();
    evolution();
    try { history.replaceState(null, '', '#' + state.id); } catch (e) {}
  }
  render();
  turnout();
  mayors();
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { evolution(); turnout(); }, 150); });
})();
