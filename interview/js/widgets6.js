// Widgets batch 6: load-testing one server, then sizing the fleet.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;

  // Toy server: it can push at most MAX req/s. Latency grows like a queue (base / (1 - load)),
  // and once you send more than MAX the extra requests time out.
  const MAX = 1000, BASE = 40, SLO = 300, TIMEOUT = 2000;
  const p99At = (rps) => (rps >= MAX ? TIMEOUT : Math.min(TIMEOUT, BASE / (1 - rps / MAX)));
  const safeRps = () => Math.floor(MAX * (1 - BASE / SLO)); // where p99 crosses the SLO

  // =====================================================================
  // Load test: turn up the traffic on ONE server and find its real limit
  // =====================================================================
  SD.widgets['load-test'] = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    let rps = 300;
    const W = 640, H = 230, L = 52, R = 16, T = 14, B = 34;
    const xMax = 1200;
    const X = (v) => L + (v / xMax) * (W - L - R);
    const Y = (ms) => T + (1 - Math.min(ms, 1000) / 1000) * (H - T - B);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'lt-svg' });
    let d = '';
    for (let v = 0; v <= xMax; v += 10) d += (v ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(p99At(v)).toFixed(1);
    const safe = safeRps();
    svg.append(
      s('rect', { x: X(safe), y: T, width: X(MAX) - X(safe), height: H - T - B, class: 'lt-zone warn' }),
      s('rect', { x: X(MAX), y: T, width: X(xMax) - X(MAX), height: H - T - B, class: 'lt-zone bad' }),
      s('line', { x1: L, y1: Y(SLO), x2: W - R, y2: Y(SLO), class: 'lt-slo' }),
      s('text', { x: W - R - 4, y: Y(SLO) - 6, class: 'lt-lbl', 'text-anchor': 'end' }, `SLO: p99 < ${SLO} ms`),
      s('line', { x1: L, y1: H - B, x2: W - R, y2: H - B, class: 'lt-axis' }),
      s('line', { x1: L, y1: T, x2: L, y2: H - B, class: 'lt-axis' }),
      s('text', { x: (L + W - R) / 2, y: H - 6, class: 'lt-lbl', 'text-anchor': 'middle' }, 'requests per second sent to ONE server →'),
      s('text', { x: 14, y: (T + H - B) / 2, class: 'lt-lbl', 'text-anchor': 'middle', transform: `rotate(-90 14 ${(T + H - B) / 2})` }, 'p99 latency (ms)'),
      ...[0, 250, 500, 750, 1000].map((ms) => s('text', { x: L - 6, y: Y(ms) + 4, class: 'lt-tick', 'text-anchor': 'end' }, ms)),
      ...[0, 400, 800, 1200].map((v) => s('text', { x: X(v), y: H - B + 14, class: 'lt-tick', 'text-anchor': 'middle' }, v)),
      s('path', { d, class: 'lt-curve' }));
    const marker = s('line', { y1: T, y2: H - B, class: 'lt-marker' });
    const dot = s('circle', { r: 7, class: 'lt-dot' });
    svg.append(marker, dot);
    const stats = h('div', { class: 'nines-grid' });
    const sTput = kit.stat('✅ Served / sec'), sP99 = kit.stat('⏱️ p99 latency'), sErr = kit.stat('💥 Errors / timeouts'), sCpu = kit.stat('🔥 CPU');
    stats.append(sTput, sP99, sErr, sCpu);
    stage.append(h('div', { class: 'mini-title' }, '🧪 Load test (k6 / JMeter / Locust / wrk) against ONE server with a production-like database'), svg, stats);
    const note = h('div', { class: 'jwt-verdict' });
    footer.append(note);
    function render() {
      const p = p99At(rps), served = Math.min(rps, MAX), err = rps > MAX ? (rps - MAX) / rps : 0;
      marker.setAttribute('x1', X(rps)); marker.setAttribute('x2', X(rps));
      dot.setAttribute('cx', X(rps)); dot.setAttribute('cy', Y(p));
      sTput.set(served + ' req/s');
      sP99.set(p >= TIMEOUT ? 'timeouts' : Math.round(p) + ' ms');
      sErr.set((err * 100).toFixed(0) + '%');
      sCpu.set(Math.min(100, Math.round((served / MAX) * 100)) + '%');
      const zone = rps <= safe ? 'good' : rps < MAX ? 'warn' : 'bad';
      dot.setAttribute('class', 'lt-dot ' + zone);
      note.className = 'jwt-verdict ' + (zone === 'good' ? 'good' : 'bad');
      note.innerHTML = zone === 'good'
        ? `✅ Healthy. Latency is flat and low. Keep pushing until p99 crosses the SLO — that point (<b>~${safe} req/s</b>) is this server’s <b>usable capacity</b>.`
        : zone === 'warn'
          ? `⚠️ Past the <b>knee</b>: the server still answers everything, but requests wait in a queue, so p99 shoots past ${SLO} ms. Users already feel it. Usable capacity is <b>~${safe} req/s</b>, not ${MAX}.`
          : `💥 Saturated: it can’t do more than ${MAX} req/s, so ${(err * 100).toFixed(0)}% of requests time out. Never plan to run here — this is the breaking point, not the capacity.`;
    }
    controls.append(kit.slider('📈 Traffic sent:', 50, xMax, 25, rps, (v) => { rps = v; render(); }, (v) => v + ' req/s'));
    render();
  };

  // =====================================================================
  // Capacity planning: peak traffic ÷ (per-server capacity × target load) + spares
  // =====================================================================
  SD.widgets.capacity = (root) => {
    const { controls, stage } = kit.shell(root);
    const PEAK = [500, 2000, 5000, 10000, 20000, 50000, 100000];
    const st = { peak: 3, per: 850, target: 70, spare: 1, growth: 0 };
    const n = (x) => (x >= 1000 ? (x / 1000).toFixed(x % 1000 ? 1 : 0) + 'K' : String(Math.round(x)));
    const out = h('div', { class: 'est-out' });
    const fleet = h('div', { class: 'cap-fleet' });
    stage.append(h('div', { class: 'mini-title' }, '🧮 How many servers do we need?'), out, fleet);
    function render() {
      const peak = PEAK[st.peak] * (1 + st.growth / 100);
      const usable = st.per * (st.target / 100);
      const bare = Math.ceil(peak / st.per);
      const need = Math.ceil(peak / usable);
      const total = need + st.spare;
      const rows = [
        ['🔥 Peak to plan for', st.growth ? `${n(PEAK[st.peak])}/s × ${1 + st.growth / 100} (growth)` : 'busiest minute, not the daily average', n(peak) + '/s'],
        ['🖥️ One server (load test)', `p99 still under the SLO at this rate`, n(st.per) + '/s'],
        ['🎯 Run each at only', `${st.target}% of that → leave room for spikes & slow requests`, n(usable) + '/s'],
        ['➗ Servers for the peak', `${n(peak)} ÷ ${n(usable)}  (bare minimum would be ${bare})`, need],
        ['🛟 Spares (N+' + st.spare + ')', st.spare ? 'survive a crash or a deploy taking servers out' : 'no spare — one failure overloads the rest!', '+' + st.spare],
        ['✅ Total servers', 'round up, always', total],
      ];
      out.innerHTML = '';
      rows.forEach(([a, how, v], i) => out.append(h('div', { class: 'est-row' + (i === rows.length - 1 ? ' cap-total' : '') }, h('b', null, a), h('span', { class: 'muted small' }, how), h('span', { class: 'est-v' }, v))));
      fleet.innerHTML = '';
      const show = Math.min(total, 60);
      for (let i = 0; i < show; i++) fleet.append(h('span', { class: 'cap-srv' + (i >= need ? ' spare' : ''), title: i >= need ? 'spare' : 'serving' }, '🖥️'));
      if (total > show) fleet.append(h('span', { class: 'small muted' }, ` … +${total - show} more`));
      const afterFail = peak / Math.max(1, total - 1);
      fleet.append(h('p', { class: 'small muted', style: { margin: '8px 0 0', flexBasis: '100%' } },
        `If one server dies at peak, the other ${total - 1} each get ${n(afterFail)}/s — `,
        h('b', { style: { color: afterFail <= st.per ? 'var(--good)' : 'var(--bad)' } }, afterFail <= st.per ? 'still under the safe limit 👍' : 'over the safe limit → slow responses / cascade 👎')));
    }
    controls.append(
      kit.slider('🔥 Peak traffic:', 0, PEAK.length - 1, 1, st.peak, (v) => { st.peak = v; render(); }, (v) => n(PEAK[v]) + ' req/s'),
      kit.slider('🖥️ One server handles:', 100, 3000, 50, st.per, (v) => { st.per = v; render(); }, (v) => v + ' req/s'),
      kit.slider('🎯 Target load:', 40, 100, 5, st.target, (v) => { st.target = v; render(); }, (v) => v + '%'),
      kit.slider('🛟 Spare servers:', 0, 3, 1, st.spare, (v) => { st.spare = v; render(); }, (v) => 'N+' + v),
      kit.slider('📅 Growth headroom:', 0, 100, 10, st.growth, (v) => { st.growth = v; render(); }, (v) => '+' + v + '%'));
    render();
  };
})(window.SD);
