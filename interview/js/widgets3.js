// Widgets batch 3: retry backoff storm, inverted index search.
(function (SD) {
  'use strict';
  const { h, kit } = SD;

  // =====================================================================
  // Retries: why exponential backoff + jitter
  // =====================================================================
  SD.widgets.backoff = (root) => {
    const { controls, stage } = kit.shell(root);
    const CLIENTS = 40, BACK = 3000, END = 8000, BUCKET = 200, CAP = 8;
    let mode = 'jitter';
    const chart = h('div', { class: 'bo-chart' });
    const note = h('div', { class: 'small' });
    stage.append(h('div', { class: 'mini-title' }, `${CLIENTS} clients failed at time 0. The server comes back at 3 s and can handle ${CAP} requests per 0.2 s (dashed line).`), chart, note);
    function times(seed) {
      let r = seed * 9301 + 49297;
      const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
      const out = [];
      let t = 0, k = 0;
      while (t < END) {
        let wait;
        if (mode === 'instant') wait = 100;
        else if (mode === 'fixed') wait = 1000;
        else if (mode === 'exp') wait = 250 * Math.pow(2, k);
        else wait = rnd() * 250 * Math.pow(2, k);
        t += Math.max(wait, 20);
        k++;
        if (t < END) out.push(t);
        if (t >= BACK && rnd() < 0.85) break; // served (mostly) once the server is back
      }
      return out;
    }
    function render() {
      const buckets = new Array(END / BUCKET).fill(0);
      let total = 0;
      for (let c = 0; c < CLIENTS; c++) times(c + 1).forEach((t) => { buckets[Math.floor(t / BUCKET)]++; total++; });
      const max = Math.max(CAP * 2, ...buckets);
      chart.innerHTML = '';
      chart.append(h('div', { class: 'bo-cap', style: { bottom: (CAP / max) * 100 + '%' } }));
      buckets.forEach((n, i) => chart.append(h('div', { class: 'bo-bar' + (n > CAP ? ' over' : '') + (i * BUCKET < BACK ? ' down' : ''), style: { height: (n / max) * 100 + '%' }, title: `${(i * BUCKET / 1000).toFixed(1)}s: ${n} requests` })));
      const peaks = buckets.filter((n) => n > CAP).length;
      note.innerHTML = {
        instant: '😱 <b>Retry immediately:</b> clients hammer the dead server non-stop. When it comes back it’s flattened again.',
        fixed: '😬 <b>Fixed 1 s delay:</b> everyone retries at the same moments → synchronized spikes (thundering herd).',
        exp: '🙂 <b>Exponential backoff</b> (0.25, 0.5, 1, 2 s…): far fewer retries, but clients still move in lock-step spikes.',
        jitter: '😎 <b>Exponential backoff + jitter:</b> random wait up to the backoff → retries spread out evenly. This is the standard answer.',
      }[mode] + ` <span class="muted">Total retry requests: <b>${total}</b> · overloaded moments: <b>${peaks}</b></span>`;
    }
    controls.append(kit.pills([['instant', 'Retry instantly'], ['fixed', 'Fixed delay'], ['exp', 'Exponential'], ['jitter', 'Exponential + jitter']], mode, (v) => { mode = v; render(); }));
    render();
  };

  // =====================================================================
  // Inverted index: how search engines find words fast
  // =====================================================================
  SD.widgets['inverted-index'] = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const DOCS = [
      'Redis is a fast in-memory cache',
      'Kafka is a distributed log for events',
      'A cache makes reads fast',
      'Cassandra is a distributed database',
      'Use a queue for slow background jobs',
    ];
    const words = (s) => (s.toLowerCase().match(/[a-z-]+/g) || []).filter((w) => !['is', 'a', 'for', 'use'].includes(w));
    const index = {};
    DOCS.forEach((d, i) => words(d).forEach((w) => { (index[w] = index[w] || new Set()).add(i); }));
    const docEl = h('div', { class: 'ii-docs' });
    const idxEl = h('div', { class: 'ii-index' });
    stage.append(h('div', { class: 'ii-wrap' }, h('div', null, h('div', { class: 'mini-title' }, '📄 Documents'), docEl), h('div', null, h('div', { class: 'mini-title' }, '📇 Inverted index: word → documents'), idxEl)));
    const out = h('div', { class: 'small' });
    footer.append(out);
    const input = h('input', { class: 'iq-search', style: { maxWidth: '280px' }, placeholder: 'search… e.g. fast cache', value: 'distributed' });
    function render() {
      const q = words(input.value || '') || [];
      const lists = q.map((w) => index[w] || new Set());
      const hits = q.length ? [...lists.reduce((a, b) => new Set([...a].filter((x) => b.has(x))))] : [];
      docEl.innerHTML = '';
      DOCS.forEach((d, i) => docEl.append(h('div', { class: 'ii-doc' + (hits.includes(i) ? ' hit' : '') }, h('b', null, 'doc ' + i + ' '), d)));
      idxEl.innerHTML = '';
      Object.keys(index).sort().forEach((w) => idxEl.append(h('span', { class: 'ii-entry' + (q.includes(w) ? ' on' : '') }, h('b', null, w), ' → ', [...index[w]].join(','))));
      out.innerHTML = q.length
        ? `Looked up ${q.map((w) => `<b>${w}</b> → [${[...(index[w] || [])].join(', ')}]`).join(' AND ')} → matching docs: <b>[${hits.join(', ') || 'none'}]</b>. No document was scanned — we only read ${q.length} index entr${q.length > 1 ? 'ies' : 'y'}.`
        : 'Type one or more words.';
    }
    input.addEventListener('input', render);
    controls.append(input, ...['fast cache', 'distributed', 'kafka events', 'database'].map((t) => kit.btn(t, () => { input.value = t; render(); })));
    render();
  };
})(window.SD);
