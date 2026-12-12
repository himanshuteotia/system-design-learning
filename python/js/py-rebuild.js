// 🧩 Rebuild a chart: a target picture + shuffled code tiles (some are traps). Put the right tiles in order;
// ✅ Check runs the code in real matplotlib, reads back what was drawn and compares it with the target.
(function (SD) {
  'use strict';
  const { h } = SD;

  // the same 24 targets as 📊 Which chart?, with their own practice keys
  SD.pyRebuildQs = () => SD.pyChartQs.map((q) => Object.assign({}, q, { key: q.key.replace(/^chart:/, 'rebuild:') }));

  // lines you get for free (data), and the tiles that draw the chart
  SD.pyRebuildFixed = (o) => {
    const d = SD.pyChartData[o.data], num = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
    return ['import matplotlib.pyplot as plt', '', `names = [${d.names.map((n) => `"${n}"`).join(', ')}]`, `values = [${d.values.map(num).join(', ')}]`];
  };
  SD.pyRebuildTiles = (o) => {
    const t = [];
    if (o.sort) t.push('pairs = sorted(zip(names, values), key=lambda p: p[1], reverse=True)\nnames = [n for n, v in pairs]\nvalues = [v for n, v in pairs]');
    t.push('fig, ax = plt.subplots(figsize=(6, 3))');
    t.push({ bar: 'bars = ax.bar(names, values)', barh: 'bars = ax.barh(names, values)', line: 'ax.plot(names, values, marker="o")' }[o.kind]);
    if (o.kind === 'barh') t.push('ax.invert_yaxis()');
    if (o.labels) t.push(o.kind === 'line' ? 'for x, y in zip(names, values):\n    ax.annotate(f"{y:.1f}", (x, y), textcoords="offset points", xytext=(0, 6), ha="center")' : 'ax.bar_label(bars, fmt="%.1f")');
    if (o.title) t.push(`ax.set_title("${SD.pyChartData[o.data].title}")`);
    return t;
  };
  // trap tiles: tiles of every "one detail different" chart that the target does not use; 2 of them at random.
  // When the target has numbers, the annotate loop is left out: on bars it is a second correct way to write them.
  SD.pyRebuildTrapPool = (o) => {
    const mine = SD.pyRebuildTiles(o), out = [];
    const flips = [{ sort: !o.sort }, { labels: !o.labels }, { title: !o.title }, ...['bar', 'barh', 'line'].filter((k) => k !== o.kind).map((kind) => ({ kind, labels: true }))];
    flips.forEach((f) => SD.pyRebuildTiles(Object.assign({}, o, f)).forEach((x) => {
      if (mine.includes(x) || out.includes(x)) return;
      if (o.labels && x.startsWith('for x, y in zip')) return;
      out.push(x);
    }));
    return out;
  };
  SD.pyRebuildTraps = (o, rnd = Math.random) => {
    const pool = SD.pyRebuildTrapPool(o);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, 2);
  };
  SD.pyRebuildSolution = (o) => [...SD.pyRebuildFixed(o), '', ...SD.pyRebuildTiles(o)].join('\n');

  // Python added after the learner's code: reads what was really drawn and prints it as JSON
  SD.pyRebuildProbe = `

# ── read back what was drawn (added by the site) ──
import json as _j
import matplotlib.pyplot as _plt
def _facts():
    if not _plt.get_fignums() or not _plt.gcf().axes:
        return None
    ax = _plt.gcf().axes[0]
    ax.figure.canvas.draw()
    up = " (upside down)" if ax.yaxis_inverted() else ""
    if ax.lines and not ax.patches:
        line = ax.lines[0]
        kind, order, values = "line" + up, [str(x) for x in line.get_xdata()], [float(y) for y in line.get_ydata()]
    elif ax.containers and getattr(ax.containers[0], "orientation", "") == "horizontal":
        kind = "barh"
        bars = sorted(ax.patches, key=lambda p: p.get_y(), reverse=not ax.yaxis_inverted())
        ticks = {round(t.get_position()[1]): t.get_text() for t in ax.get_yticklabels()}
        order, values = [ticks.get(round(p.get_y() + p.get_height() / 2), "?") for p in bars], [float(p.get_width()) for p in bars]
    elif ax.patches:
        kind = "bar" + up
        bars = sorted(ax.patches, key=lambda p: p.get_x())
        ticks = {round(t.get_position()[0]): t.get_text() for t in ax.get_xticklabels()}
        order, values = [ticks.get(round(p.get_x() + p.get_width() / 2), "?") for p in bars], [float(p.get_height()) for p in bars]
    else:
        return {"kind": "empty", "order": [], "values": [], "labels": False, "title": ax.get_title()}
    if len(ax.lines) + len(ax.containers) > 1:
        kind += " + another chart"
    return {"kind": kind, "order": order, "values": values, "labels": len(ax.texts) > 0, "title": ax.get_title()}
print("__FACTS__" + _j.dumps(_facts()))
`;

  // compare: [[ok, text], ...]
  SD.pyRebuildCompare = (o, real) => {
    const want = SD.pyChartFacts(o), name = { bar: 'vertical bars', barh: 'horizontal bars', line: 'a line' };
    if (!real) return [[false, 'Nothing was drawn — did you include <code>plt.subplots</code> and a drawing line?']];
    return [
      [real.kind === want.kind, real.kind === want.kind ? `Chart type: ${name[want.kind]}` : `Chart type: you drew <b>${real.kind.replace(/^(barh|bar|line)/, (k) => name[k])}</b>, the target has <b>${name[want.kind]}</b>.`],
      [JSON.stringify(real.order) === JSON.stringify(want.order) && JSON.stringify(real.values) === JSON.stringify(want.values),
        JSON.stringify(real.order) === JSON.stringify(want.order) ? 'Order: ' + want.order.join(', ') : `Order: you show <b>${real.order.join(', ')}</b>, the target shows <b>${want.order.join(', ')}</b>.`],
      [real.labels === want.labels, real.labels === want.labels ? (want.labels ? 'Numbers on the chart' : 'No numbers') : want.labels ? 'The target has <b>numbers</b> on the chart — yours has none.' : 'Your chart has numbers, the target has <b>none</b>.'],
      [real.title === want.title, real.title === want.title ? (want.title ? 'Title: ' + want.title : 'No title') : want.title ? `The target has the title <b>${want.title}</b>.` : 'The target has <b>no title</b>.'],
    ];
  };

  // the drill in a box. onGrade(1 | 0) once: 1 only if the first check passes.
  SD.pyRebuildView = (box, o, onGrade, rnd = Math.random) => {
    const tiles = [...SD.pyRebuildTiles(o), ...SD.pyRebuildTraps(o, rnd)];
    for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
    let chosen = [], graded = false, tries = 0;
    const grade = (v) => { if (!graded) { graded = true; onGrade(v); } };
    const fixed = h('pre', { class: 'py-rb-fixed' }, SD.pyRebuildFixed(o).join('\n'));
    const code = h('div', { class: 'py-rb-code' }), bank = h('div', { class: 'py-rb-bank' }), result = h('div', { class: 'py-rb-result' });
    const tile = (t, inCode) => h('button', { type: 'button', class: 'py-rb-tile' + (inCode ? ' in' : ''), title: inCode ? 'Click to take it out' : 'Click to add it to your code',
      onclick: () => { chosen = inCode ? chosen.filter((x) => x !== t) : [...chosen, t]; draw(); } }, h('code', null, t));
    function draw() {
      code.innerHTML = ''; bank.innerHTML = '';
      if (!chosen.length) code.append(h('p', { class: 'muted small' }, 'Click the tiles below in the right order. Click a tile here to take it out again.'));
      chosen.forEach((t) => code.append(tile(t, true)));
      tiles.filter((t) => !chosen.includes(t)).forEach((t) => bank.append(tile(t, false)));
      if (!bank.children.length) bank.append(h('p', { class: 'muted small' }, 'All tiles used — but not every tile belongs in the answer!'));
    }
    const checkB = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
      checkB.disabled = true; result.innerHTML = ''; result.append(h('p', { class: 'muted' }, 'Drawing with real matplotlib… (the first time takes a few seconds)'));
      const r = await SD.pyRun(SD.pyRebuildFixed(o).join('\n') + '\n\n' + chosen.join('\n') + SD.pyRebuildProbe);
      result.innerHTML = ''; tries++;
      const m = r.out.match(/__FACTS__(.*)$/m);
      if (!m) {
        result.append(h('p', null, '⚠️ Your code stopped with an error:'), h('pre', { class: 'py-play-out py-err' }, r.out.split('\n').slice(-3).join('\n')),
          h('p', { class: 'muted small' }, 'Often a tile in the wrong place: you need fig, ax before drawing, and bars before bar_label.'));
        grade(0);
      } else {
        const rows = SD.pyRebuildCompare(o, JSON.parse(m[1])), ok = rows.every(([x]) => x);
        result.append(h('p', null, ok ? (tries === 1 ? '🎉 Exactly the target chart, first try!' : '🎉 Exactly the target chart!') : '❌ Not the same chart yet:'),
          h('ul', { class: 'py-rb-rows' }, rows.map(([x, t]) => h('li', { class: x ? 'ok' : 'bad', html: t }))));
        (r.imgs || []).slice(0, 1).forEach((b) => result.append(h('div', { class: 'muted small' }, 'What your code drew:'), SD.pyPlotImg(b)));
        grade(ok && tries === 1 ? 1 : 0);
        if (ok) result.append(h('div', { class: 'recall-actions' }, next()));
      }
      checkB.disabled = false;
    } }, '✅ Check');
    let next = () => null;
    const showB = h('button', { class: 'btn', type: 'button', onclick: () => {
      grade(0); result.innerHTML = '';
      result.append(h('p', null, '👀 One right answer (the title line can go anywhere after subplots):'), SD.pyCode(SD.pyRebuildSolution(o), 'py', null, { norun: true }),
        h('div', { class: 'recall-actions' }, next()));
    } }, '👀 Show answer');
    const resetB = h('button', { class: 'btn', type: 'button', onclick: () => { chosen = []; result.innerHTML = ''; draw(); } }, '↺ Start again');
    box.append(
      h('div', { class: 'py-rb-target' }, h('div', { class: 'muted small' }, '🎯 Target'), SD.pyChartMini(o)),
      h('div', { class: 'mini-title' }, 'Given (data):'), fixed,
      h('div', { class: 'mini-title' }, 'Your code:'), code,
      h('div', { class: 'mini-title' }, 'Tiles:'), bank,
      h('div', { class: 'recall-actions' }, checkB, resetB, showB), result);
    draw();
    return { setNext: (fn) => { next = fn; } };
  };
})(window.SD);
