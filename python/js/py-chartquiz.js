// 📊 "Which chart?" practice: read matplotlib code, pick the picture it draws.
// Questions are every combination of the 📈 Charts playground (SD.pyChartCode); the two wrong pictures
// differ from the right one in ONE detail. The mini pictures are SVG, checked against real matplotlib (see SD.pyChartFacts).
(function (SD) {
  'use strict';
  const { h } = SD;
  const NS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };

  // every question: o = { data, kind, sort, labels, title }
  SD.pyChartQs = [];
  ['region', 'week'].forEach((data) => ['bar', 'barh', 'line'].forEach((kind) => [false, true].forEach((sort) => [false, true].forEach((labels) =>
    SD.pyChartQs.push({ data, kind, sort, labels, title: !(sort && labels), key: `chart:${data}-${kind}-${+sort}${+labels}` })))));

  // what the picture shows: chart type, names in reading order (left→right, or top→bottom for barh), numbers, title
  SD.pyChartFacts = (o) => {
    const d = SD.pyChartData[o.data], names = SD.pyChartOrder(o);
    return { kind: o.kind, order: names, values: names.map((n) => d.values[d.names.indexOf(n)]), labels: !!o.labels, title: o.title ? d.title : '' };
  };
  const same = (a, b) => JSON.stringify(SD.pyChartFacts(a)) === JSON.stringify(SD.pyChartFacts(b));

  // the two wrong answers: change one detail at a time, keep only pictures that really look different
  SD.pyChartWrong = (o, rnd = Math.random) => {
    const flips = [{ sort: !o.sort }, { labels: !o.labels }, { title: !o.title }, ...['bar', 'barh', 'line'].filter((k) => k !== o.kind).map((kind) => ({ kind }))]
      .map((f) => Object.assign({}, o, f)).filter((x) => !same(x, o));
    for (let i = flips.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [flips[i], flips[j]] = [flips[j], flips[i]]; }
    const out = [];
    flips.forEach((x) => { if (out.length < 2 && !out.some((y) => same(x, y))) out.push(x); });
    return out;
  };

  // a small SVG of the chart
  SD.pyChartMini = (o) => {
    const F = SD.pyChartFacts(o), W = 220, H = 150;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'py-cq-svg', role: 'img' });
    const top = F.title ? 24 : 10, left = o.kind === 'barh' ? 46 : 14, right = W - 10, bottom = H - (o.kind === 'barh' ? 10 : 22);
    if (F.title) svg.append(s('text', { x: W / 2, y: 15, class: 'py-cq-title' }, F.title));
    svg.append(s('rect', { x: left, y: top, width: right - left, height: bottom - top, class: 'py-cq-frame' }));
    const max = Math.max(...F.values) * (F.labels && o.kind === 'barh' ? 1.4 : 1.15),   // room for the numbers
      n = F.order.length;
    const fmt = (v) => v.toFixed(1);
    if (o.kind === 'barh') {
      const slot = (bottom - top) / n;
      F.order.forEach((name, i) => {
        const w = ((right - left) * F.values[i]) / max, y = top + i * slot + slot * 0.15;
        svg.append(s('rect', { x: left, y, width: w, height: slot * 0.7, class: 'py-cq-bar' }), s('text', { x: left - 4, y: y + slot * 0.35 + 3, class: 'py-cq-tick py-cq-end' }, name));
        if (F.labels) svg.append(s('text', { x: left + w + 3, y: y + slot * 0.35 + 3, class: 'py-cq-val' }, fmt(F.values[i])));
      });
    } else {
      const slot = (right - left) / n, X = (i) => left + i * slot + slot / 2, Y = (v) => bottom - ((bottom - top) * v) / max;
      if (o.kind === 'line') svg.append(s('polyline', { points: F.values.map((v, i) => `${X(i)},${Y(v)}`).join(' '), class: 'py-cq-line' }));
      F.order.forEach((name, i) => {
        const v = F.values[i];
        if (o.kind === 'bar') svg.append(s('rect', { x: X(i) - slot * 0.35, y: Y(v), width: slot * 0.7, height: bottom - Y(v), class: 'py-cq-bar' }));
        else svg.append(s('circle', { cx: X(i), cy: Y(v), r: 3, class: 'py-cq-dot' }));
        svg.append(s('text', { x: X(i), y: bottom + 13, class: 'py-cq-tick' }, name));
        if (F.labels) svg.append(s('text', { x: X(i), y: Y(v) - 4, class: 'py-cq-val py-cq-mid' }, fmt(v)));
      });
    }
    return svg;
  };

  // why the right picture is right: one line per detail of the code
  SD.pyChartWhy = (o) => {
    const w = [];
    w.push({ bar: '<code>ax.bar</code> draws <b>vertical</b> bars.', barh: '<code>ax.barh</code> draws <b>horizontal</b> bars, and <code>invert_yaxis()</code> puts the <b>first</b> name on top.', line: '<code>ax.plot(..., marker="o")</code> draws a <b>line</b> with a dot on each point.' }[o.kind]);
    w.push(o.sort ? '<code>sorted(..., reverse=True)</code> puts the <b>biggest</b> value first.' : 'No sorting: the names stay in the order of the list.');
    w.push(o.labels ? (o.kind === 'line' ? '<code>ax.annotate</code> writes the number above each dot.' : '<code>ax.bar_label</code> writes the number on each bar.') : 'No <code>bar_label</code>/<code>annotate</code>: no numbers on the chart.');
    w.push(o.title ? '<code>ax.set_title</code> adds the title on top.' : 'No <code>set_title</code>: no title.');
    return w;
  };

  // one question in a box. onGrade(1 | 0) after the learner picks.
  SD.pyChartQView = (box, o, onGrade, rnd = Math.random) => {
    const opts = [o, ...SD.pyChartWrong(o, rnd)];
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const after = h('div');
    const grid = h('div', { class: 'py-cq-grid' });
    opts.forEach((x, i) => {
      const b = h('button', { type: 'button', class: 'py-cq-opt', 'aria-label': 'Picture ' + 'ABC'[i] }, h('b', null, 'ABC'[i]), SD.pyChartMini(x));
      b.addEventListener('click', () => {
        if (grid.classList.contains('done')) return;
        grid.classList.add('done');
        const ok = x === o;
        [...grid.children].forEach((c, k) => c.classList.add(opts[k] === o ? 'right' : c === b ? 'wrong' : 'dim'));
        after.append(h('p', null, ok ? '✅ Right!' : `❌ Not quite — the code draws picture ${'ABC'[opts.indexOf(o)]}.`),
          h('ul', { class: 'py-cq-why' }, SD.pyChartWhy(o).map((t) => h('li', { html: t }))));
        onGrade(ok ? 1 : 0, after);
      });
      grid.append(b);
    });
    box.append(SD.pyCode(SD.pyChartCode(o).replace(/\n\nprint\(names\)\nplt\.show\(\)$/, '\nplt.show()'), 'py', null, { norun: true }), grid, after);
  };
})(window.SD);
