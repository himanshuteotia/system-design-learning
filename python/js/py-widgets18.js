// Python playground (stage 6 — charts): pick the data, the chart type, sorting and labels;
// see the matplotlib code, draw it with ▶ Run, and read whether this chart fits the question. Checked against real Python.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  SD.pyChartData = {
    region: { names: ['North', 'West', 'South', 'East'], values: [90.0, 60.0, 31.5, 72.0], title: 'Revenue by region', q: 'Which region sold the most?' },
    week: { names: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'], values: [90.0, 96.0, 101.0, 99.0, 110.0, 118.0], title: 'North revenue per week', q: 'Is North going up or down?' },
  };
  SD.pyChartOptions = { data: ['region', 'week'], kind: ['bar', 'barh', 'line'], sort: [false, true], labels: [false, true], title: [false, true] };
  const num = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));   // Python prints 90.0, 31.5

  SD.pyChartCode = (o) => {
    const d = SD.pyChartData[o.data];
    const L = [
      'import matplotlib.pyplot as plt',
      '',
      `names = [${d.names.map((n) => `"${n}"`).join(', ')}]`,
      `values = [${d.values.map(num).join(', ')}]`,
    ];
    if (o.sort) L.push('', '# biggest first', 'pairs = sorted(zip(names, values), key=lambda p: p[1], reverse=True)', 'names = [n for n, v in pairs]', 'values = [v for n, v in pairs]');
    L.push('', 'fig, ax = plt.subplots(figsize=(6, 3))');
    if (o.kind === 'bar') L.push('bars = ax.bar(names, values, color="#4f7cff")');
    if (o.kind === 'barh') L.push('bars = ax.barh(names, values, color="#4f7cff")', 'ax.invert_yaxis()                 # first name on top');
    if (o.kind === 'line') L.push('ax.plot(names, values, marker="o", color="#4f7cff")');
    if (o.labels) {
      if (o.kind === 'line') L.push('for x, y in zip(names, values):', '    ax.annotate(f"{y:.1f}", (x, y), textcoords="offset points", xytext=(0, 6), ha="center")');
      else L.push('ax.bar_label(bars, fmt="%.1f", padding=3)');
    }
    if (o.title) L.push(`ax.set_title("${d.title}")`);
    L.push(o.kind === 'barh' ? 'ax.set_xlabel("Revenue (k)")' : 'ax.set_ylabel("Revenue (k)")');
    L.push('', 'print(names)', 'plt.show()');
    return L.join('\n');
  };

  SD.pyChartOrder = (o) => {
    const d = SD.pyChartData[o.data];
    const pairs = d.names.map((n, i) => [n, d.values[i]]);
    if (o.sort) pairs.sort((a, b) => b[1] - a[1]);   // JS sort is stable, like Python's sorted
    return pairs.map((p) => p[0]);
  };
  SD.pyChartExpect = (o) => '[' + SD.pyChartOrder(o).map((n) => `'${n}'`).join(', ') + ']';

  // does this chart answer the question well? [ok, text]
  SD.pyChartFit = (o) => {
    const n = [];
    let ok = true;
    if (o.data === 'week') {
      if (o.sort) { ok = false; n.push('⚠️ <b>Never sort time.</b> The weeks are now out of order, so the story (“going up”) is gone. Keep time in time order.'); }
      if (o.kind === 'line') n.push('📈 A <b>line</b> is the best choice for change over time: the eye follows the slope.');
      else if (o.kind === 'bar') n.push('🙂 Bars work for weeks, but a <b>line</b> shows the trend more clearly.');
      else { ok = false; n.push('⚠️ Horizontal bars make time run from top to bottom. People expect time to run <b>left to right</b>.'); }
    } else {
      if (o.kind === 'line') { ok = false; n.push('⚠️ A line between regions suggests a <b>trend</b> that does not exist: North → West is not “going down”, they are just different places. Use bars.'); }
      else n.push(o.kind === 'barh' ? '📊 <b>Horizontal bars</b> are great for categories, and long names stay readable.' : '📊 <b>Bars</b> are the right choice to compare categories.');
      if (o.kind !== 'line') n.push(o.sort ? 'Sorted biggest first, the answer (<b>North</b>) is the first bar the reader sees.' : 'Tip: switch on <b>sort</b> — then the winner is the first bar the reader sees.');
    }
    if (!o.title) n.push('Add a <b>title</b>: a chart in an email or a report needs to say what it shows.');
    if (o.labels && o.kind !== 'line') n.push('<code>bar_label</code> writes the exact number on each bar, so nobody has to guess from the axis.');
    return [ok, n.join(' ')];
  };

  W.chartmaker = (root) => {
    const o = { data: 'region', kind: 'bar', sort: false, labels: false, title: true };
    const q = h('div', { class: 'py-chart-q' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const d = SD.pyChartData[o.data];
      q.innerHTML = `❓ The question: <b>${d.q}</b>`;
      const [ok, text] = SD.pyChartFit(o);
      note.className = 'w-note ' + (ok ? 'py-chart-ok' : 'py-chart-bad');
      note.innerHTML = text;
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyChartCode(o), 'py', SD.pyChartExpect(o)));
    }
    const pill = (k, items) => kit.pills(items, o[k], (v) => { o[k] = v; draw(); });
    const t = (label, k) => kit.toggle(label, (v) => { o[k] = v; draw(); }, o[k]);
    root.append(
      h('div', { class: 'py-w-row' }, h('span', { class: 'muted small' }, 'Data:'), pill('data', [['region', '🗺️ revenue by region'], ['week', '📅 revenue per week']])),
      h('div', { class: 'py-w-row' }, h('span', { class: 'muted small' }, 'Chart:'), pill('kind', [['bar', '📊 bar'], ['barh', '📶 horizontal bar'], ['line', '📈 line']])),
      h('div', { class: 'py-w-row' }, t('sort biggest first', 'sort'), t('numbers on the chart', 'labels'), t('title', 'title')),
      q, note, box,
      h('p', { class: 'muted small' }, 'Press ▶ Run to draw it with real matplotlib in your browser (the first chart takes a few seconds).'));
    draw();
  };
})(window.SD);
