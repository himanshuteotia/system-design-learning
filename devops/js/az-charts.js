// Chart toolkit for the DevOps notes: themed SVG line/area/bar charts with hover readouts,
// plus two generic widgets: an annotated code explorer and a yes/no decision tree.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;
  const C = (SD.chart = {});
  C.colors = { accent: 'var(--accent)', good: 'var(--good)', bad: 'var(--bad)', warn: 'var(--warn)', muted: 'var(--muted)', blue: 'var(--c-basics)', pink: 'var(--c-data)', purple: 'var(--c-comm)', teal: '#14b8a6', sky: '#0ea5e9' };

  const fmtDefault = (v) => (Math.abs(v) >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(Math.round(v * 100) / 100));
  function ticks(min, max, n) {
    const span = max - min || 1;
    const raw = span / Math.max(1, n);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((st) => span / st <= n) || mag * 10;
    const out = [];
    for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
    return out;
  }

  // ---------- Line / area chart ----------
  // spec: { w, h, x: {min, max, fmt, label, ticks}, y: {min, max, fmt, label, ticks},
  //         series: [{ name, color, points: [[x, y]], area, step, dashed, width }],
  //         hlines: [{ y, label, color, dashed }], vlines: [{ x, label, color }], bands: [{ x0, x1, y0, y1, color, label }],
  //         legend, hover(xValue) -> string }
  C.line = (spec) => {
    const W = spec.w || 720, H = spec.h || 260;
    const P = { l: 52, r: 16, t: 14, b: spec.x.label ? 44 : 30 };
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
    const pts = spec.series.flatMap((sr) => sr.points);
    const xmin = spec.x.min ?? Math.min(...pts.map((p) => p[0])), xmax = spec.x.max ?? Math.max(...pts.map((p) => p[0]));
    const ymin = spec.y.min ?? Math.min(0, ...pts.map((p) => p[1])), ymaxRaw = spec.y.max ?? Math.max(...pts.map((p) => p[1]), ...(spec.hlines || []).map((l) => l.y));
    const ymax = ymaxRaw === ymin ? ymin + 1 : ymaxRaw;
    const X = (v) => P.l + ((v - xmin) / (xmax - xmin || 1)) * (W - P.l - P.r);
    const Y = (v) => H - P.b - ((v - ymin) / (ymax - ymin)) * (H - P.t - P.b);
    const fx = spec.x.fmt || fmtDefault, fy = spec.y.fmt || fmtDefault;
    const g = (cls) => s('g', { class: cls });
    const gGrid = g('ch-grid'), gBands = g('ch-bands'), gSeries = g('ch-series'), gLines = g('ch-lines'), gAxes = g('ch-axes'), gHover = g('ch-hover');
    svg.append(gBands, gGrid, gSeries, gLines, gAxes, gHover);

    (spec.bands || []).forEach((b) => {
      const x0 = X(b.x0 ?? xmin), x1 = X(b.x1 ?? xmax), y0 = Y(b.y1 ?? ymax), y1 = Y(b.y0 ?? ymin);
      gBands.append(s('rect', { x: x0, y: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0), style: `fill:${b.color || C.colors.warn};opacity:.14` }));
      if (b.label) gBands.append(s('text', { x: x0 + 6, y: y0 + 14, class: 'ch-band-label', style: `fill:${b.color || C.colors.warn}` }, b.label));
    });
    ticks(ymin, ymax, spec.y.ticks || 4).forEach((v) => {
      gGrid.append(s('line', { x1: P.l, x2: W - P.r, y1: Y(v), y2: Y(v), class: 'ch-gridline' }));
      gAxes.append(s('text', { x: P.l - 8, y: Y(v) + 4, class: 'ch-tick ch-tick-y' }, fy(v)));
    });
    ticks(xmin, xmax, spec.x.ticks || 6).forEach((v) => {
      gAxes.append(s('text', { x: X(v), y: H - P.b + 16, class: 'ch-tick' }, fx(v)));
    });
    gAxes.append(s('line', { x1: P.l, x2: W - P.r, y1: Y(ymin), y2: Y(ymin), class: 'ch-axis' }), s('line', { x1: P.l, x2: P.l, y1: P.t, y2: H - P.b, class: 'ch-axis' }));
    if (spec.x.label) gAxes.append(s('text', { x: (P.l + W - P.r) / 2, y: H - 6, class: 'ch-label' }, spec.x.label));
    if (spec.y.label) gAxes.append(s('text', { x: 12, y: (P.t + H - P.b) / 2, class: 'ch-label', transform: `rotate(-90 12 ${(P.t + H - P.b) / 2})` }, spec.y.label));

    spec.series.forEach((sr) => {
      const col = sr.color || C.colors.accent;
      const p = sr.points;
      if (!p.length) return;
      let d = '';
      p.forEach(([x, y], i) => {
        if (!i) d += `M${X(x)} ${Y(y)}`;
        else if (sr.step) d += ` H${X(x)} V${Y(y)}`;
        else d += ` L${X(x)} ${Y(y)}`;
      });
      if (sr.area) {
        gSeries.append(s('path', { d: d + ` V${Y(ymin)} H${X(p[0][0])} Z`, style: `fill:${col};opacity:${sr.areaOpacity ?? 0.16}` }));
      }
      gSeries.append(s('path', { d, style: `stroke:${col};stroke-width:${sr.width || 2.4};fill:none${sr.dashed ? ';stroke-dasharray:6 5' : ''}` }));
      if (sr.dots) p.forEach(([x, y]) => gSeries.append(s('circle', { cx: X(x), cy: Y(y), r: 3.5, style: `fill:${col}` })));
    });
    (spec.hlines || []).forEach((l) => {
      gLines.append(s('line', { x1: P.l, x2: W - P.r, y1: Y(l.y), y2: Y(l.y), style: `stroke:${l.color || C.colors.bad};stroke-width:1.6;${l.dashed === false ? '' : 'stroke-dasharray:5 4'}` }));
      if (l.label) gLines.append(s('text', { x: W - P.r - 4, y: Y(l.y) - 5, class: 'ch-line-label', style: `fill:${l.color || C.colors.bad}` }, l.label));
    });
    (spec.vlines || []).forEach((l) => {
      gLines.append(s('line', { x1: X(l.x), x2: X(l.x), y1: P.t, y2: H - P.b, style: `stroke:${l.color || C.colors.muted};stroke-width:1.4;stroke-dasharray:4 4` }));
      if (l.label) gLines.append(s('text', { x: X(l.x) + 4, y: P.t + 12, class: 'ch-band-label', style: `fill:${l.color || C.colors.muted}` }, l.label));
    });
    if (spec.legend !== false && spec.series.length > 1) {
      let lx = P.l + 6;
      const gl = s('g', { class: 'ch-legend' });
      spec.series.filter((sr) => sr.name).forEach((sr) => {
        gl.append(s('rect', { x: lx, y: P.t - 2, width: 14, height: 4, rx: 2, style: `fill:${sr.color || C.colors.accent}` }), s('text', { x: lx + 18, y: P.t + 3, class: 'ch-legend-text' }, sr.name));
        lx += 26 + sr.name.length * 6.6;
      });
      svg.append(gl);
    }
    // hover readout: nearest x across the first series' x grid
    const xs = [...new Set(pts.map((p) => p[0]))].sort((a, b) => a - b);
    const cross = s('line', { y1: P.t, y2: H - P.b, class: 'ch-cross' });
    const tip = s('text', { class: 'ch-tip' });
    const tipBg = s('rect', { class: 'ch-tip-bg', rx: 6 });
    const dots = spec.series.map((sr) => s('circle', { r: 4.5, style: `fill:${sr.color || C.colors.accent};stroke:var(--surface);stroke-width:2` }));
    gHover.append(cross, ...dots, tipBg, tip);
    gHover.style.display = 'none';
    const at = (sr, xv) => {
      const p = sr.points;
      if (!p.length) return null;
      if (sr.step) { let last = p[0]; for (const q of p) { if (q[0] <= xv) last = q; else break; } return last[1]; }
      for (let i = 1; i < p.length; i++) {
        if (p[i][0] >= xv) { const [x0, y0] = p[i - 1], [x1, y1] = p[i]; return x1 === x0 ? y1 : y0 + ((xv - x0) / (x1 - x0)) * (y1 - y0); }
      }
      return p[p.length - 1][1];
    };
    svg.addEventListener('mousemove', (e) => {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      if (px < P.l || px > W - P.r) { gHover.style.display = 'none'; return; }
      const xv = xmin + ((px - P.l) / (W - P.l - P.r)) * (xmax - xmin);
      const nx = xs.reduce((a, b) => (Math.abs(b - xv) < Math.abs(a - xv) ? b : a), xs[0]);
      gHover.style.display = '';
      cross.setAttribute('x1', X(nx)); cross.setAttribute('x2', X(nx));
      const lines = [];
      spec.series.forEach((sr, i) => {
        const yv = at(sr, nx);
        if (yv == null) { dots[i].style.display = 'none'; return; }
        dots[i].style.display = ''; dots[i].setAttribute('cx', X(nx)); dots[i].setAttribute('cy', Y(yv));
        if (sr.name) lines.push(`${sr.name}: ${(sr.fmt || fy)(yv)}`);
      });
      const text = spec.hover ? spec.hover(nx) : `${fx(nx)} · ${lines.join(' · ')}`;
      tip.textContent = text;
      const tw = text.length * 6.4 + 14;
      const tx = Math.min(Math.max(X(nx) - tw / 2, P.l), W - P.r - tw);
      tip.setAttribute('x', tx + 7); tip.setAttribute('y', P.t + 28);
      tipBg.setAttribute('x', tx); tipBg.setAttribute('y', P.t + 14); tipBg.setAttribute('width', tw); tipBg.setAttribute('height', 20);
    });
    svg.addEventListener('mouseleave', () => { gHover.style.display = 'none'; });
    return svg;
  };

  // ---------- Bar chart ----------
  // spec: { w, h, cats: [label], series: [{ name, color, values, colors? }], y: {min,max,fmt,label}, horizontal, valueLabels }
  C.bars = (spec) => {
    const W = spec.w || 720, H = spec.h || 240;
    const horiz = !!spec.horizontal;
    const P = horiz ? { l: spec.labelWidth || 150, r: 60, t: 10, b: 26 } : { l: 52, r: 12, t: 14, b: 36 };
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
    const all = spec.series.flatMap((sr) => sr.values);
    const vmin = spec.y?.min ?? Math.min(0, ...all), vmax = spec.y?.max ?? (Math.max(...all) * 1.08 || 1);
    const fy = spec.y?.fmt || fmtDefault;
    const n = spec.cats.length, m = spec.series.length;
    const gGrid = s('g'), gBars = s('g'), gAxes = s('g');
    svg.append(gGrid, gBars, gAxes);
    const span = horiz ? W - P.l - P.r : H - P.t - P.b;
    const V = (v) => ((v - vmin) / (vmax - vmin)) * span;
    ticks(vmin, vmax, 4).forEach((v) => {
      if (horiz) { gGrid.append(s('line', { x1: P.l + V(v), x2: P.l + V(v), y1: P.t, y2: H - P.b, class: 'ch-gridline' })); gAxes.append(s('text', { x: P.l + V(v), y: H - P.b + 16, class: 'ch-tick' }, fy(v))); }
      else { gGrid.append(s('line', { x1: P.l, x2: W - P.r, y1: H - P.b - V(v), y2: H - P.b - V(v), class: 'ch-gridline' })); gAxes.append(s('text', { x: P.l - 8, y: H - P.b - V(v) + 4, class: 'ch-tick ch-tick-y' }, fy(v))); }
    });
    const slot = (horiz ? H - P.t - P.b : W - P.l - P.r) / n;
    const bw = (slot * 0.72) / m;
    spec.cats.forEach((cat, i) => {
      const base = (horiz ? P.t : P.l) + i * slot + slot * 0.14;
      spec.series.forEach((sr, j) => {
        const v = sr.values[i];
        const col = (sr.colors && sr.colors[i]) || sr.color || C.colors.accent;
        const len = Math.max(0, V(v));
        const rect = horiz ? s('rect', { x: P.l, y: base + j * bw, width: len, height: bw - 2, rx: 4, style: `fill:${col}` })
          : s('rect', { x: base + j * bw, y: H - P.b - len, width: bw - 2, height: len, rx: 4, style: `fill:${col}` });
        rect.append(s('title', null, `${cat}${sr.name ? ' · ' + sr.name : ''}: ${fy(v)}`));
        gBars.append(rect);
        if (spec.valueLabels) gBars.append(horiz ? s('text', { x: P.l + len + 6, y: base + j * bw + bw / 2 + 4, class: 'ch-val' }, fy(v))
          : s('text', { x: base + j * bw + bw / 2 - 1, y: H - P.b - len - 5, class: 'ch-val ch-val-c' }, fy(v)));
      });
      gAxes.append(horiz ? s('text', { x: P.l - 8, y: base + (slot * 0.72) / 2 + 4, class: 'ch-tick ch-tick-y' }, cat)
        : s('text', { x: base + (slot * 0.72) / 2, y: H - P.b + 16, class: 'ch-tick' }, cat));
    });
    if (spec.series.length > 1) {
      let lx = P.l + 6;
      spec.series.filter((sr) => sr.name).forEach((sr) => {
        svg.append(s('rect', { x: lx, y: P.t - 4, width: 12, height: 12, rx: 3, style: `fill:${sr.color}` }), s('text', { x: lx + 16, y: P.t + 6, class: 'ch-legend-text' }, sr.name));
        lx += 24 + sr.name.length * 6.6;
      });
    }
    if (spec.y?.label) svg.append(s('text', { x: (P.l + W - P.r) / 2, y: H - 4, class: 'ch-label' }, spec.y.label));
    return svg;
  };

  // A chart wrapped in a card with a title and a note that widgets can update.
  C.card = (title, svg, note) => h('div', { class: 'chart-card' }, title ? h('div', { class: 'mini-title' }, title) : null, h('div', { class: 'chart-wrap' }, svg), note ? h('div', { class: 'small muted chart-note', html: note }) : null);

  // ---------- Annotated code explorer ----------
  // opts: { code, lang, notes: [[fromLine, toLine, title, html]], intro }
  SD.widgets.annotated = (root, opts) => {
    const lines = opts.code.split('\n');
    const notes = opts.notes;
    const panel = h('div', { class: 'ann-panel' });
    const pre = h('pre', { class: 'ann-pre' });
    let cur = -1;
    const noteFor = (ln) => notes.findIndex(([a, b]) => ln >= a && ln <= b);
    const rows = lines.map((t, i) => {
      const k = noteFor(i + 1);
      const row = h('div', { class: 'ann-line' + (k >= 0 ? ' has' : ''), 'data-n': k, onclick: () => k >= 0 && show(k) }, h('span', { class: 'ann-ln' }, i + 1), h('code', null, t || ' '));
      return row;
    });
    pre.append(...rows);
    function show(k) {
      cur = k;
      rows.forEach((r) => r.classList.toggle('on', +r.dataset.n === k));
      const [a, b, title, html] = notes[k];
      panel.innerHTML = '';
      panel.append(h('div', { class: 'mini-title' }, `Lines ${a}${b > a ? '–' + b : ''} · ${k + 1} / ${notes.length}`), h('h3', null, title), h('div', { html }),
        h('div', { class: 'w-row', style: { marginTop: '10px' } },
          kit.btn('←', () => show((k - 1 + notes.length) % notes.length)), kit.btn('Next →', () => show((k + 1) % notes.length), 'primary')));
      const first = rows.find((r) => +r.dataset.n === k);
      if (first && first.scrollIntoView) first.scrollIntoView({ block: 'nearest' });
    }
    root.append(opts.intro ? h('div', { class: 'sim-try', html: '<b>Try: </b>' + opts.intro }) : null, h('div', { class: 'ann-layout' }, h('div', { class: 'code-card ann-code' }, h('div', { class: 'code-head' }, h('span', { class: 'code-lang' }, opts.lang || 'yaml'), h('span', { class: 'code-title' }, opts.title || '')), pre), panel));
    show(0);
  };

  // ---------- Generic yes/no decision tree ----------
  // opts: { Q: { id: { q, yes, no, short } }, R: { id: [title, text, lessonId] }, start }
  SD.widgets.decide = (root, opts) => {
    const { Q, R } = opts;
    let cur = opts.start || 'start', trail = [];
    const box = h('div');
    root.append(box);
    function draw() {
      box.innerHTML = '';
      box.append(h('div', { class: 'dt-trail' }, trail.length ? trail.map((t) => h('span', null, t)) : h('span', null, opts.hint || 'Answer a few questions')));
      if (R[cur]) {
        const [n, d, l] = R[cur];
        box.append(h('div', { class: 'dt-result', style: { marginTop: '12px' } }, h('div', { class: 'mini-title' }, opts.resultLabel || 'Pick'), h('h3', null, n), h('p', { html: d }),
          h('div', { class: 'w-row' }, l ? h('a', { class: 'btn primary', href: '#/l/' + l }, 'Open the lesson →') : null, kit.btn('↺ Start over', () => { cur = opts.start || 'start'; trail = []; draw(); }))));
        return;
      }
      const q = Q[cur];
      box.append(h('div', { class: 'dt-q', html: q.q }), h('div', { class: 'w-row' },
        kit.btn('👍 Yes', () => { trail.push('✔ ' + q.short); cur = q.yes; draw(); }, 'primary'),
        kit.btn('👎 No', () => { trail.push('✖ ' + q.short); cur = q.no; draw(); }),
        trail.length ? kit.btn('↺ Start over', () => { cur = opts.start || 'start'; trail = []; draw(); }) : null));
    }
    draw();
  };

  // ---------- Layered "stack" diagram with click-to-explain ----------
  // opts: { layers: [{ name, e, text, tag }], title }
  SD.widgets.stack = (root, opts) => {
    const panel = h('div', { class: 'w-note' });
    const list = h('div', { class: 'stack' });
    let cur = 0;
    opts.layers.forEach((L, i) => list.append(h('button', { type: 'button', class: 'stack-layer', 'data-cat': L.cat || null, onclick: () => show(i) }, h('span', { class: 'stack-e' }, L.e), h('span', { class: 'stack-n' }, L.name), L.tag ? h('span', { class: 'stack-tag' }, L.tag) : null)));
    function show(i) { cur = i; [...list.children].forEach((b, k) => b.classList.toggle('on', k === i)); panel.innerHTML = opts.layers[i].text; }
    root.append(opts.intro ? h('div', { class: 'sim-try', html: '<b>Try: </b>' + opts.intro }) : null, h('div', { class: 'stack-layout' }, list, panel));
    show(0);
  };
})(window.SD);
