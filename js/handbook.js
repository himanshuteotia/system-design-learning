// The Handbook: every quality word explained simply, with formulas, worked
// examples, live calculators, trade-offs, mitigations and an A–Z glossary.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;

  // ---------- writing helpers ----------
  const P = (html) => h('p', { html });
  const UL = (items) => h('ul', { class: 'plain-list' }, items.map((x) => h('li', { html: x })));
  const H3 = (t) => h('h3', { class: 'hb-h3' }, t);
  const callout = (kind, html) => h('div', { class: 'hb-callout ' + kind, html: ({ tip: '💡 ', warn: '⚠️ ', remember: '🔑 ', say: '🗣️ ' }[kind] || '') + html });
  const table = (cols, rows) => h('div', { class: 'cmp-wrap card hb-table' }, h('table', { class: 'cmp-table' },
    h('tr', null, cols.map((c) => h('th', null, c))), rows.map((r) => h('tr', null, r.map((c, i) => h('td', { class: i === 0 ? 'cmp-label' : '', html: String(c) }))))));
  const formula = ({ name, expr, vars, ex }) => h('div', { class: 'card hb-formula' },
    h('div', { class: 'hb-f-name' }, '📐 ', name),
    h('div', { class: 'hb-f-expr', html: expr }),
    vars ? h('div', { class: 'hb-f-vars' }, vars.map(([sym, m]) => h('div', null, h('code', null, sym), h('span', { html: m })))) : '',
    ex ? h('div', { class: 'hb-f-ex', html: '<b>Worked example:</b> ' + ex }) : '');
  const calc = (title, build) => { const box = h('div', { class: 'hb-calc-body' }); const c = h('div', { class: 'card hb-calc' }, h('div', { class: 'hb-calc-title' }, '🧮 Try it: ', title), box); build(box); return c; };
  const out = () => h('div', { class: 'hb-out' });
  const fmt = (n, d = 0) => Number(n).toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d });
  const dur = (sec) => {
    if (sec < 1) return (sec * 1000).toFixed(0) + ' ms';
    if (sec < 60) return sec.toFixed(sec < 10 ? 1 : 0) + ' s';
    if (sec < 3600) return (sec / 60).toFixed(1) + ' min';
    if (sec < 86400) return (sec / 3600).toFixed(1) + ' h';
    return (sec / 86400).toFixed(1) + ' days';
  };
  const nines = (a) => (a >= 1 ? '∞' : (-Math.log10(1 - a)).toFixed(1));
  const bytes = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']; let i = 0; while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; } return b.toFixed(b < 10 ? 1 : 0) + ' ' + u[i]; };
  const big = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : fmt(n, n < 10 ? 1 : 0));
  const link = (href, label) => h('a', { class: 'btn hb-link', href }, label);

  // =====================================================================
  // Calculators
  // =====================================================================
  const C = {};
  C.percentiles = (box) => {
    const ta = h('textarea', { class: 'hb-input', rows: 3 }, '82, 95, 77, 120, 88, 91, 1500, 85, 79, 102, 98, 87, 90, 2300, 84, 93, 110, 86, 80, 99');
    const o = out();
    function run() {
      const v = (ta.value.match(/\d+(\.\d+)?/g) || []).map(Number).sort((a, b) => a - b);
      o.innerHTML = '';
      if (!v.length) { o.textContent = 'Type some latencies (ms), separated by commas.'; return; }
      const rank = (p) => Math.max(1, Math.ceil((p / 100) * v.length));
      const pv = (p) => v[rank(p) - 1];
      const avg = v.reduce((a, b) => a + b, 0) / v.length;
      const marks = { [rank(50) - 1]: 'p50', [rank(95) - 1]: 'p95', [rank(99) - 1]: 'p99' };
      o.append(h('div', { class: 'stats' }, kit.stat('Average', fmt(avg) + ' ms'), kit.stat('p50', pv(50) + ' ms'), kit.stat('p95', pv(95) + ' ms'), kit.stat('p99', pv(99) + ' ms'), kit.stat('Max', v[v.length - 1] + ' ms')),
        h('div', { class: 'hb-sorted' }, v.map((x, i) => h('span', { class: marks[i] ? 'mk' : '', title: marks[i] || '' }, x, marks[i] ? h('b', null, marks[i]) : ''))),
        P(`Sorted ${v.length} values. p95 = value at position ⌈0.95 × ${v.length}⌉ = <b>${rank(95)}</b>. ` + (pv(99) > avg * 3 ? `The average (${fmt(avg)} ms) hides the slow tail: 1 in 100 users waits <b>${pv(99)} ms</b>.` : 'Here the tail is close to the typical value — a healthy service.')));
    }
    ta.addEventListener('input', run);
    box.append(h('div', { class: 'small muted' }, 'Paste response times in milliseconds:'), ta,
      h('div', { class: 'sim-controls' }, kit.btn('🎲 Realistic sample of 100', () => { ta.value = Array.from({ length: 100 }, () => (Math.random() < 0.03 ? 800 + Math.floor(Math.random() * 1500) : Math.round(60 + Math.random() * 60 + Math.random() * Math.random() * 120))).join(', '); run(); })), o);
    run();
  };
  C.little = (box) => {
    const RATE = [10, 50, 100, 500, 1000, 2000, 5000, 10000, 50000];
    let r = 4, w = 200;
    const o = out();
    const run = () => {
      const L = RATE[r] * (w / 1000);
      o.innerHTML = `<div class="stats"><div class="stat"><span>Requests in flight (L)</span><b>${fmt(L, L < 10 ? 1 : 0)}</b></div></div>` +
        `<p>${fmt(RATE[r])} req/s × ${w} ms = <b>${fmt(L, 1)}</b> requests being worked on at any moment. You need at least that many worker threads / DB connections — plus ~50% headroom. If latency doubles (slow DB), you suddenly need twice as many, even with the same traffic.</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('Arrival rate λ:', 0, RATE.length - 1, 1, r, (v) => { r = v; run(); }, (v) => fmt(RATE[v]) + ' req/s'),
      kit.slider('Time in system W:', 5, 2000, 5, w, (v) => { w = v; run(); }, (v) => v + ' ms')), o);
    run();
  };
  C.queue = (box) => {
    let S = 20, rho = 70;
    const svg = s('svg', { viewBox: '0 0 420 170', class: 'hb-chart' });
    const o = out();
    const run = () => {
      const W = S / (1 - rho / 100);
      svg.innerHTML = '';
      const X = (u) => 30 + u * 3.8, Y = (wt) => 150 - Math.min(140, (wt / S) * 7);
      const pts = []; for (let u = 0; u <= 97; u++) pts.push(`${X(u)},${Y(S / (1 - u / 100))}`);
      svg.append(s('polyline', { points: pts.join(' '), class: 'hb-curve' }), s('line', { x1: 30, x2: 410, y1: 150, y2: 150, class: 'el-axis' }),
        s('circle', { cx: X(rho), cy: Y(W), r: 6, class: 'hb-dot' }),
        s('text', { x: 30, y: 166, class: 'el-lbl' }, '0% busy'), s('text', { x: 370, y: 166, class: 'el-lbl' }, '100%'), s('text', { x: 36, y: 14, class: 'el-lbl' }, 'time per request ↑'));
      o.innerHTML = `<p>At <b>${rho}%</b> busy, a ${S} ms job takes <b>${fmt(W, 0)} ms</b> on average — <b>${fmt(W / S, 1)}×</b> its real work, because it waits in line. ${rho >= 85 ? 'This is why teams autoscale at ~60–70% CPU, not 95%.' : 'Keep latency-sensitive services below ~70% utilization.'}</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('Work per request S:', 5, 200, 5, S, (v) => { S = v; run(); }, (v) => v + ' ms'),
      kit.slider('Utilization ρ:', 10, 98, 1, rho, (v) => { rho = v; run(); }, (v) => v + '%')), svg, o);
    run();
  };
  C.nines = (box) => {
    const input = h('input', { type: 'number', class: 'hb-numin', value: 99.95, step: 0.01, min: 90, max: 99.9999 });
    const o = out();
    const run = () => {
      const a = Math.min(99.99999, Math.max(0, +input.value || 0)) / 100;
      const per = [['per year', 365 * 86400], ['per month', 30 * 86400], ['per week', 7 * 86400], ['per day', 86400]];
      o.innerHTML = `<div class="stats">${per.map(([l, sec]) => `<div class="stat"><span>Down ${l}</span><b>${dur(sec * (1 - a))}</b></div>`).join('')}<div class="stat"><span>Nines</span><b>${nines(a)}</b></div></div>`;
    };
    input.addEventListener('input', run);
    box.append(h('div', { class: 'sim-controls' }, h('label', { class: 'small' }, 'Availability % ', input), ...['99', '99.9', '99.95', '99.99', '99.999'].map((v) => kit.btn(v + '%', () => { input.value = v; run(); }))), o);
    run();
  };
  C.mtbf = (box) => {
    let mtbf = 720, mttr = 60;
    const o = out();
    const run = () => {
      const a = mtbf / (mtbf + mttr / 60);
      o.innerHTML = `<div class="stats"><div class="stat"><span>Availability</span><b>${(a * 100).toFixed(3)}%</b></div><div class="stat"><span>Nines</span><b>${nines(a)}</b></div><div class="stat"><span>Down per year</span><b>${dur((1 - a) * 365 * 86400)}</b></div></div>` +
        `<p>${mtbf} h ÷ (${mtbf} h + ${fmt(mttr / 60, 2)} h) = <b>${(a * 100).toFixed(3)}%</b>. Try halving the repair time: it helps exactly as much as doubling the time between failures — and it’s usually much easier (better alerts, automatic failover).</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('MTBF (time between failures):', 24, 4320, 24, mtbf, (v) => { mtbf = v; run(); }, (v) => (v >= 720 ? fmt(v / 720, 1) + ' months' : fmt(v / 24, 0) + ' days')),
      kit.slider('MTTR (time to recover):', 1, 480, 1, mttr, (v) => { mttr = v; run(); }, (v) => (v >= 60 ? fmt(v / 60, 1) + ' h' : v + ' min'))), o);
    run();
  };
  C.compose = (box) => {
    const A = [99, 99.5, 99.9, 99.95, 99.99];
    let ai = 2, n = 3, k = 2;
    const o = out();
    const run = () => {
      const a = A[ai] / 100;
      const chain = Math.pow(a, n), copy = 1 - Math.pow(1 - a, k), both = Math.pow(copy, n);
      o.innerHTML = `<div class="stats"><div class="stat"><span>🔗 ${n} parts in a chain</span><b style="color:var(--bad)">${(chain * 100).toFixed(4)}%</b></div><div class="stat"><span>👯 One part with ${k} copies</span><b style="color:var(--good)">${(copy * 100).toFixed(6)}%</b></div><div class="stat"><span>🏗️ Chain of ${n}, each with ${k} copies</span><b>${(both * 100).toFixed(4)}%</b></div></div>` +
        `<p>Chain: ${A[ai]}%<sup>${n}</sup> — every part must work, so each one you add makes it <b>worse</b>. Copies: 1 − (1 − ${a})<sup>${k}</sup> — <i>all</i> copies must fail together, so it gets much <b>better</b>. Real systems are chains of redundant parts (the third number).</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('Each part:', 0, A.length - 1, 1, ai, (v) => { ai = v; run(); }, (v) => A[v] + '%'),
      kit.slider('Parts in the chain:', 1, 8, 1, n, (v) => { n = v; run(); }),
      kit.slider('Copies of each part:', 1, 4, 1, k, (v) => { k = v; run(); })), o);
    run();
  };
  C.mttr = (box) => {
    let d = 10, a = 5, f = 25, v = 5;
    const o = out();
    const run = () => {
      const t = d + a + f + v;
      const seg = [['Detect', d, 'var(--bad)'], ['Acknowledge', a, 'var(--warn)'], ['Fix', f, 'var(--accent)'], ['Verify', v, 'var(--good)']];
      o.innerHTML = `<div class="hb-stack">${seg.map(([l, m, c]) => `<i style="flex:${m};background:${c}" title="${l}: ${m} min">${m >= 4 ? l : ''}</i>`).join('')}</div>` +
        `<p>MTTR ≈ ${d} + ${a} + ${f} + ${v} = <b>${t} min</b>. ${d + a > f ? 'Most of the time goes to <b>noticing</b> the problem — better alerts are the cheapest win.' : 'The fix dominates: automate it (failover, rollback buttons, runbooks).'}</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('🔍 Detect (MTTD):', 0, 60, 1, d, (x) => { d = x; run(); }, (x) => x + ' min'),
      kit.slider('🙋 Acknowledge (MTTA):', 0, 30, 1, a, (x) => { a = x; run(); }, (x) => x + ' min'),
      kit.slider('🛠️ Fix:', 0, 120, 1, f, (x) => { f = x; run(); }, (x) => x + ' min'),
      kit.slider('✅ Verify:', 0, 30, 1, v, (x) => { v = x; run(); }, (x) => x + ' min')), o);
    run();
  };
  C.rporto = (box) => {
    let mode = 'backup', interval = 24, lag = 2, detect = 10, decide = 10, restore = 120;
    const o = out();
    const run = () => {
      const rpoSec = mode === 'backup' ? interval * 3600 : mode === 'async' ? lag : 0;
      const rto = (detect + decide + restore) * 60;
      o.innerHTML = `<div class="stats"><div class="stat"><span>⏪ Worst-case RPO (data lost)</span><b>${rpoSec ? dur(rpoSec) : '≈ 0'}</b></div><div class="stat"><span>⏲️ Expected RTO (downtime)</span><b>${dur(rto)}</b></div></div>` +
        `<p>RPO = ${mode === 'backup' ? `time between backups (${interval} h) — anything written after the last backup is gone` : mode === 'async' ? `replication lag (${lag} s) — writes not yet copied are lost` : 'zero: a write is confirmed only after it is copied (synchronous) — but every write is slower'}. RTO = detect ${detect} + decide ${decide} + recover ${restore} = <b>${detect + decide + restore} min</b>.</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.pills([['backup', '💾 Backups only'], ['async', '👯 Async replica'], ['sync', '🔒 Sync replica']], mode, (x) => { mode = x; run(); }),
      kit.slider('Backup every:', 1, 48, 1, interval, (x) => { interval = x; run(); }, (x) => x + ' h'),
      kit.slider('Replication lag:', 0, 60, 1, lag, (x) => { lag = x; run(); }, (x) => x + ' s')),
    h('div', { class: 'sim-controls' },
      kit.slider('Detect:', 1, 60, 1, detect, (x) => { detect = x; run(); }, (x) => x + ' min'),
      kit.slider('Decide / failover:', 0, 60, 1, decide, (x) => { decide = x; run(); }, (x) => x + ' min'),
      kit.slider('Restore / recover:', 0, 480, 5, restore, (x) => { restore = x; run(); }, (x) => (x >= 60 ? fmt(x / 60, 1) + ' h' : x + ' min'))), o);
    run();
  };
  C.durability = (box) => {
    let p = 2, n = 3;
    const o = out();
    const run = () => {
      const pr = p / 100, all = Math.pow(pr, n);
      o.innerHTML = `<div class="stats"><div class="stat"><span>Chance of losing ALL copies / year</span><b>${all < 1e-6 ? all.toExponential(1) : (all * 100).toFixed(4) + '%'}</b></div><div class="stat"><span>Durability</span><b>${nines(all) } nines</b></div></div>` +
        `<p>(${p}%)<sup>${n}</sup> = ${all.toExponential(1)}. Each extra copy multiplies safety. ⚠️ This assumes copies fail <i>independently</i> (different disks, racks, zones) and lost copies are re-created quickly — copies in one building can all burn together.</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('Chance one copy is lost per year:', 1, 10, 1, p, (x) => { p = x; run(); }, (x) => x + '%'),
      kit.slider('Copies (replication factor):', 1, 6, 1, n, (x) => { n = x; run(); })), o);
    run();
  };
  C.budget = (box) => {
    const SLOS = [99, 99.5, 99.9, 99.95, 99.99];
    const REQ = [1e5, 1e6, 1e7, 1e8, 1e9];
    let si = 2, ri = 2, days = 10, failed = 6000;
    const failIn = h('input', { type: 'number', class: 'hb-numin', value: failed, min: 0, step: 100 });
    const o = out();
    const run = () => {
      failed = Math.max(0, +failIn.value || 0);
      const slo = SLOS[si] / 100, total = REQ[ri], soFar = (total * days) / 30;
      const budget = (1 - slo) * total, timeBudget = (1 - slo) * 30 * 86400;
      const burn = soFar ? failed / soFar / (1 - slo) : 0;
      const projected = (failed * 30) / days;
      const st = burn <= 1 ? ['good', '✅ On track — keep shipping.'] : projected <= budget * 1.0 ? ['warn', '⚠️ Burning fast.'] : ['bad', '❌ At this rate the budget runs out before the month ends — slow down launches and fix reliability.'];
      o.innerHTML = `<div class="stats"><div class="stat"><span>Error budget (requests)</span><b>${big(budget)}</b></div><div class="stat"><span>…as downtime</span><b>${dur(timeBudget)}</b></div><div class="stat"><span>Used so far</span><b>${fmt((failed / budget) * 100, 0)}%</b></div><div class="stat"><span>Burn rate</span><b>${burn.toFixed(2)}×</b></div></div>` +
        `<p>Budget = (1 − ${SLOS[si]}%) × ${big(total)} = <b>${big(budget)}</b> failed requests this month. After ${days} days you’ve served ≈ ${big(soFar)} requests with ${big(failed)} failures → error rate ${((failed / soFar) * 100).toFixed(3)}% vs allowed ${((1 - slo) * 100).toFixed(3)}% → burn rate <b>${burn.toFixed(2)}</b>. Projected month: ${big(projected)} failures.</p><p style="color:var(--${st[0]});font-weight:700">${st[1]}</p>`;
    };
    failIn.addEventListener('input', run);
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('SLO:', 0, SLOS.length - 1, 1, si, (x) => { si = x; run(); }, (x) => SLOS[x] + '%'),
      kit.slider('Requests per month:', 0, REQ.length - 1, 1, ri, (x) => { ri = x; run(); }, (x) => big(REQ[x])),
      kit.slider('Days into the month:', 1, 30, 1, days, (x) => { days = x; run(); }),
      h('label', { class: 'small' }, 'Failed requests so far ', failIn)), o);
    run();
  };
  C.quorum = (box) => {
    let N = 3, W = 2, R = 2;
    const o = out();
    const run = () => {
      W = Math.min(W, N); R = Math.min(R, N);
      const ok = R + W > N;
      o.innerHTML = `<div class="hb-nodes">${Array.from({ length: N }, (_, i) => `<span class="${i < W ? 'w' : ''} ${i >= N - R ? 'r' : ''}">🗄️<small>${i < W ? 'W' : ''}${i >= N - R ? 'R' : ''}</small></span>`).join('')}</div>` +
        `<div class="stats"><div class="stat"><span>R + W > N ?</span><b style="color:var(--${ok ? 'good' : 'bad'})">${R} + ${W} ${ok ? '>' : '≤'} ${N} ${ok ? '✅' : '❌'}</b></div><div class="stat"><span>Writes survive</span><b>${N - W} node(s) down</b></div><div class="stat"><span>Reads survive</span><b>${N - R} node(s) down</b></div><div class="stat"><span>Majority quorum</span><b>${Math.floor(N / 2) + 1} of ${N}</b></div></div>` +
        `<p>${ok ? 'Some node is always in both the write set and the read set, so a read always sees the latest write.' : 'A read might only touch nodes that missed the latest write → stale reads are possible.'} Bigger W = safer writes but slower and less available; bigger R = the same for reads.</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('N copies:', 1, 7, 1, N, (x) => { N = x; run(); }),
      kit.slider('W (write acks):', 1, 7, 1, W, (x) => { W = x; run(); }),
      kit.slider('R (read from):', 1, 7, 1, R, (x) => { R = x; run(); })), o);
    run();
  };
  C.amdahl = (box) => {
    const NS = [1, 2, 4, 8, 16, 32, 64, 128, 1024];
    let p = 90, ni = 4;
    const o = out();
    const run = () => {
      const n = NS[ni], S = 1 / ((1 - p / 100) + p / 100 / n), max = 1 / (1 - p / 100 || 1e-9);
      o.innerHTML = `<div class="stats"><div class="stat"><span>Speed-up</span><b>${S.toFixed(1)}×</b></div><div class="stat"><span>Efficiency</span><b>${fmt((S / n) * 100, 0)}%</b></div><div class="stat"><span>Best possible (∞ machines)</span><b>${p >= 100 ? '∞' : max.toFixed(1) + '×'}</b></div></div>` +
        `<p>1 ÷ ((1 − ${p / 100}) + ${p / 100} ÷ ${n}) = <b>${S.toFixed(1)}×</b>. The ${100 - p}% that can’t run in parallel (a single DB, a global lock) caps you. To scale, remove the shared bottleneck — don’t just add machines.</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('Parallel part p:', 0, 100, 1, p, (x) => { p = x; run(); }, (x) => x + '%'),
      kit.slider('Machines n:', 0, NS.length - 1, 1, ni, (x) => { ni = x; run(); }, (x) => NS[x])), o);
    run();
  };
  C.capacity = (box) => {
    let peak = 12000, per = 800, util = 60, spare = 1;
    const o = out();
    const run = () => {
      const need = Math.ceil(peak / (per * (util / 100)));
      o.innerHTML = `<div class="stats"><div class="stat"><span>Servers for peak</span><b>${need}</b></div><div class="stat"><span>+ spares (N+${spare})</span><b>${need + spare}</b></div><div class="stat"><span>Headroom at peak</span><b>${fmt((1 - peak / ((need + spare) * per)) * 100, 0)}%</b></div></div>` +
        `<p>⌈${fmt(peak)} ÷ (${fmt(per)} × ${util}%)⌉ = <b>${need}</b> servers, + ${spare} spare = <b>${need + spare}</b>. Keeping each server at ${util}% (not 100%) protects latency and leaves room for a server to fail.</p>`;
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('Peak traffic:', 500, 100000, 500, peak, (x) => { peak = x; run(); }, (x) => big(x) + ' req/s'),
      kit.slider('One server handles:', 100, 5000, 100, per, (x) => { per = x; run(); }, (x) => big(x) + ' req/s'),
      kit.slider('Target utilization:', 30, 90, 5, util, (x) => { util = x; run(); }, (x) => x + '%'),
      kit.slider('Spares:', 0, 3, 1, spare, (x) => { spare = x; run(); }, (x) => 'N+' + x)), o);
    run();
  };
  C.estimate = (box) => {
    const DAU = [1e5, 1e6, 1e7, 5e7, 1e8, 5e8, 1e9];
    let di = 4, reads = 50, writes = 2, size = 2, years = 5, rf = 3, pf = 3;
    const o = out();
    const run = () => {
      const dau = DAU[di], wq = (dau * writes) / 86400, rq = (dau * reads) / 86400;
      const perDay = dau * writes * size * 1000;
      const total = perDay * 365 * years * rf;
      const rows = [
        ['✍️ Write QPS', `${big(dau)} × ${writes} ÷ 86,400`, big(wq) + '/s'],
        ['👀 Read QPS', `${big(dau)} × ${reads} ÷ 86,400`, big(rq) + '/s'],
        ['🔥 Peak QPS', `(reads + writes) × ${pf}`, big((wq + rq) * pf) + '/s'],
        ['💾 New data / day', `${big(dau * writes)} writes × ${size} KB`, bytes(perDay)],
        [`🗄️ Storage (${years} yrs × RF ${rf})`, `per day × 365 × ${years} × ${rf}`, bytes(total)],
        ['🌐 Read bandwidth', `read QPS × ${size} KB`, bytes(rq * size * 1000) + '/s'],
      ];
      o.innerHTML = rows.map(([a, b, c]) => `<div class="est-row"><b>${a}</b><span class="muted small">${b}</span><span class="est-v">${c}</span></div>`).join('');
    };
    box.append(h('div', { class: 'sim-controls' },
      kit.slider('Daily active users:', 0, DAU.length - 1, 1, di, (x) => { di = x; run(); }, (x) => big(DAU[x])),
      kit.slider('Reads / user / day:', 1, 200, 1, reads, (x) => { reads = x; run(); }),
      kit.slider('Writes / user / day:', 1, 50, 1, writes, (x) => { writes = x; run(); }),
      kit.slider('Size per write:', 1, 1000, 1, size, (x) => { size = x; run(); }, (x) => x + ' KB'),
      kit.slider('Keep for:', 1, 10, 1, years, (x) => { years = x; run(); }, (x) => x + ' yrs'),
      kit.slider('Copies (RF):', 1, 5, 1, rf, (x) => { rf = x; run(); }),
      kit.slider('Peak factor:', 1, 10, 1, pf, (x) => { pf = x; run(); }, (x) => x + '×')), o);
    run();
  };

  // =====================================================================
  // Chapters
  // =====================================================================
  const CH = [];
  const ch = (id, emoji, title, build) => CH.push({ id, emoji, title, build });

  ch('intro', '👋', 'How to use this handbook', () => [
    P('Every word here answers one simple question. Learn the question, and the word sticks:'),
    table(['Word', 'The question it answers', 'Better when'], [
      ['⏱️ Latency', 'How long does ONE request take?', 'lower'], ['🚚 Throughput', 'How MANY requests per second?', 'higher'],
      ['🟢 Availability', 'Is it up right now?', 'higher'], ['🎯 Reliability', 'Does it do the right thing, every time?', 'higher'],
      ['🛟 Fault tolerance', 'Did anyone notice the failure?', 'no one did'], ['🩹 Resilience', 'How fast does it bounce back?', 'faster'],
      ['💾 Durability', 'Will saved data still be there?', 'always'], ['🤝 Consistency', 'Does everyone see the same, latest value?', 'depends on the feature'],
      ['📈 Scalability', 'Can it handle more by adding machines?', 'yes, linearly'], ['🪢 Elasticity', 'Does it grow and shrink by itself?', 'yes, quickly'],
    ]),
    callout('remember', 'Each chapter has the same parts: <b>plain meaning → how to calculate it → a calculator to play with → trade-offs → how to improve it → how to say it</b>.'),
    h('div', { class: 'tchips' }, link('#/terms/map', '🕸️ See how they connect'), link('#/terms/lab', '⚖️ Trade-off lab'), link('#/handbook/glossary', '🔤 Jump to A–Z glossary')),
  ]);

  ch('speed', '🚀', 'Latency, throughput, bandwidth & percentiles', () => [
    H3('⏱️ Latency — how long one request takes'),
    P('Measured in <b>milliseconds</b>. It is the sum of every step a request waits for:'),
    formula({ name: 'Where latency comes from', expr: 'latency = network round trips + queueing + processing + disk / database + downstream calls', ex: 'User in Mumbai → server in Virginia: 200 ms round trip + 5 ms waiting + 20 ms code + 30 ms database = <b>255 ms</b>. A CDN or a closer region removes most of the 200 ms; caching removes the 30 ms.' }),
    H3('📊 Percentiles (p50, p95, p99) — why averages lie'),
    P('Sort all response times. <b>p95</b> is the value that 95% of requests are faster than. p50 is the typical user; p99 is the unlucky 1 in 100. A page that makes 50 calls almost always hits someone’s p99.'),
    formula({ name: 'Percentile (nearest-rank method)', expr: 'p<sub>k</sub> = sorted[ ⌈ k/100 × n ⌉ ]', vars: [['n', 'number of measurements'], ['k', 'the percentile you want (50, 95, 99)'], ['⌈ ⌉', 'round up']], ex: '20 measurements, p95 → position ⌈0.95 × 20⌉ = 19 → the 19th smallest value.' }),
    calc('percentiles from your own numbers', C.percentiles),
    H3('🚚 Throughput — how many per second'),
    formula({ name: 'Requests per second from users', expr: 'QPS = daily users × requests per user per day ÷ 86,400', vars: [['86,400', 'seconds in a day (round it to 100,000 in interviews)']], ex: '10M users × 20 requests ÷ 86,400 ≈ <b>2,300 QPS</b> average; peak ≈ 3× = 7,000 QPS.' }),
    H3('🚰 Bandwidth — how wide the pipe is'),
    formula({ name: 'Bandwidth you need', expr: 'bandwidth = QPS × response size', ex: '2,000 QPS × 500 KB images = 1 GB/s = <b>8 Gbps</b> → too much for one server; serve it from a CDN.' }),
    callout('warn', 'More bandwidth does <b>not</b> lower latency for small requests — distance and round trips do. Bandwidth helps big transfers.'),
    H3('🔗 Little’s law — the bridge between latency and throughput'),
    formula({ name: 'Little’s law', expr: 'L = λ × W', vars: [['L', 'requests in progress at the same time (concurrency)'], ['λ', 'arrival rate — throughput (requests per second)'], ['W', 'time each request spends in the system — latency (seconds)']], ex: '2,000 req/s × 0.15 s = <b>300</b> requests in flight → you need ≥ 300 threads or connections. If the DB slows and latency becomes 0.6 s, you suddenly need 1,200.' }),
    calc('Little’s law', C.little),
    H3('🔥 Utilization — why “100% busy” is terrible'),
    formula({ name: 'Waiting time in a busy system (simple queue model, M/M/1)', expr: 'W = S ÷ (1 − ρ)', vars: [['S', 'time the work itself takes'], ['ρ', 'utilization: how busy the server is (0 to 1)'], ['W', 'total time including waiting in line']], ex: 'S = 20 ms. At 50% busy → 40 ms. At 90% → 200 ms. At 99% → 2,000 ms.' }),
    calc('utilization vs latency', C.queue),
    callout('say', '“We autoscale at 60% CPU because past ~80% the queueing delay makes p99 latency explode.”'),
    table(['Reference latency', 'Roughly', 'Human scale (1 ns = 1 s)'], [['RAM read', '100 ns', '1.7 minutes'], ['Redis call in the same data center', '0.3 ms', '3.5 days'], ['SSD random read', '0.1 ms', '1.2 days'], ['Round trip inside a data center', '0.5 ms', '6 days'], ['Disk seek (HDD)', '10 ms', '4 months'], ['Mumbai ↔ US round trip', '200 ms', '6 years']]),
  ]);

  ch('availability', '🟢', 'Availability, reliability, fault tolerance & the “nines”', () => [
    P('<b>Availability</b> = the share of time the system answers. <b>Reliability</b> = it answers <i>correctly</i>, over time. <b>Fault tolerance</b> = parts can break without users noticing.'),
    formula({ name: 'Availability', expr: 'availability = uptime ÷ (uptime + downtime)', ex: 'A 30-day month has 43,200 minutes. 43 minutes down → 43,157 ÷ 43,200 = <b>99.90%</b>.' }),
    table(['Availability', '“Nines”', 'Down per year', 'Down per month', 'Typical for'], [
      ['99%', 'two', '3.65 days', '7.2 h', 'internal tools'], ['99.9%', 'three', '8.8 h', '43 min', 'most web apps'], ['99.95%', 'three and a half', '4.4 h', '22 min', 'serious SaaS'],
      ['99.99%', 'four', '53 min', '4.3 min', 'payments, core APIs'], ['99.999%', 'five', '5.3 min', '26 s', 'telecom, cloud control planes']]),
    formula({ name: 'Downtime allowed', expr: 'downtime = (1 − availability) × period', ex: '(1 − 0.9995) × 365 days = 0.18 days ≈ <b>4.4 hours</b> per year.' }),
    calc('downtime for any availability', C.nines),
    H3('🔁 MTBF and MTTR — where availability comes from'),
    formula({ name: 'Availability from failures and repairs', expr: 'availability = MTBF ÷ (MTBF + MTTR)', vars: [['MTBF', 'Mean Time Between Failures = total uptime ÷ number of failures'], ['MTTR', 'Mean Time To Recover = total downtime ÷ number of failures']], ex: 'Fails about once a month (MTBF = 720 h) and takes 1 h to fix → 720 ÷ 721 = <b>99.86%</b>. Fix in 6 minutes instead → 99.986%.' }),
    calc('MTBF + MTTR → availability', C.mtbf),
    callout('tip', 'You can’t stop all failures, but you can make recovery fast. Cutting MTTR (alerts, automatic failover, quick rollback) is usually the cheapest way to add nines.'),
    H3('🔗 Chains and copies — availability of a whole system'),
    formula({ name: 'Parts in a chain (all must work)', expr: 'A<sub>total</sub> = A₁ × A₂ × … × A<sub>n</sub>', ex: 'Load balancer 99.99% × app 99.9% × DB 99.9% = <b>99.79%</b> — worse than any single part.' }),
    formula({ name: 'Redundant copies (any one is enough)', expr: 'A<sub>total</sub> = 1 − (1 − A)<sup>k</sup>', vars: [['k', 'number of independent copies']], ex: 'Two copies of a 99.9% server: 1 − 0.001² = <b>99.9999%</b>.' }),
    calc('chains vs copies', C.compose),
    H3('🎯 Reliability'),
    formula({ name: 'Error rate and success rate', expr: 'error rate = failed requests ÷ total requests &nbsp;&nbsp;·&nbsp;&nbsp; success rate = 1 − error rate', ex: '1,200 errors out of 2,000,000 requests = <b>0.06%</b> error rate, 99.94% success.' }),
    P('<b>MTTF</b> (Mean Time To Failure) is used for parts you replace instead of repair, like disks: “MTTF 1.2M hours” means with 10,000 disks you should expect a failure every ~5 days.'),
    H3('🛟 Fault tolerance'),
    table(['Cluster size (majority voting)', 'Majority needed', 'Failures it survives'], [['1', '1', '0'], ['3', '2', '1'], ['4', '3', '1 (no better than 3!)'], ['5', '3', '2'], ['7', '4', '3']]),
    formula({ name: 'Failures a majority-quorum cluster survives', expr: 'f = ⌊(N − 1) ÷ 2⌋', ex: 'N = 5 → survives 2 failures. That’s why etcd/ZooKeeper clusters use 3 or 5 nodes.' }),
    callout('remember', 'Hunt for <b>SPOFs</b> (single points of failure): one load balancer, one database, one region, one person who knows the password. Each needs a copy or a plan.'),
    callout('say', '“The API is a chain of three services at 99.9% each, so the best we can promise is about 99.7%. To reach 99.9% we need redundancy at each hop.”'),
  ]);

  ch('resilience', '🩹', 'Resilience, MTTR and recovering well', () => [
    P('<b>Resilience</b> is not about never failing — it is about failing <i>gracefully</i> and recovering <i>quickly</i>. It is measured by how long recovery takes.'),
    formula({ name: 'Where recovery time goes', expr: 'MTTR ≈ MTTD + MTTA + time to fix + time to verify', vars: [['MTTD', 'Mean Time To Detect — until someone/something notices'], ['MTTA', 'Mean Time To Acknowledge — until a human starts working on it']], ex: '10 min to notice + 5 min to acknowledge + 25 min to fix + 5 min to confirm = <b>45 min</b>.' }),
    calc('what your MTTR is made of', C.mttr),
    formula({ name: 'MTTR and MTBF from real incidents', expr: 'MTTR = total downtime ÷ number of incidents &nbsp;·&nbsp; MTBF = total uptime ÷ number of incidents', ex: 'In 90 days you had 3 outages of 20, 40 and 30 min → MTTR = 90 ÷ 3 = <b>30 min</b>; MTBF ≈ 90 days ÷ 3 = <b>30 days</b>.' }),
    H3('🧰 Resilience techniques'),
    table(['Technique', 'What it does', 'The cost'], [
      ['Timeouts', 'Never wait forever on another service', 'Pick values carefully (too short = false failures)'],
      ['Retries + backoff + jitter', 'Ride through short glitches', 'Extra latency; storms if overdone'],
      ['Circuit breaker', 'Stop calling a broken dependency, fail fast', 'Needs a fallback'],
      ['Bulkheads', 'Separate pools so one failure can’t use all resources', 'Less sharing of capacity'],
      ['Queues', 'Work waits instead of failing', 'Results arrive later'],
      ['Graceful degradation', 'Keep the core working with fewer features', 'Design effort for fallbacks'],
      ['Automatic failover', 'Heal without a human', 'Must be tested; split-brain risk'],
      ['Chaos engineering', 'Break things on purpose to find weaknesses early', 'Needs safety rails']]),
    callout('say', '“Most of our MTTR was detection, so we added SLO-based alerts and cut MTTR from 45 to 12 minutes.”'),
  ]);

  ch('dr', '💾', 'Durability, backups, RPO & RTO (disaster recovery)', () => [
    P('<b>Durability</b>: saved data is never lost. <b>RPO</b> and <b>RTO</b> are the two numbers every disaster-recovery plan is built on.'),
    h('div', { class: 'card hb-timeline' },
      h('div', { class: 'hb-tl' }, h('span', { class: 'tl-a' }, '💾 last safe copy'), h('span', { class: 'tl-rpo' }, '⏪ RPO: data written here is lost'), h('span', { class: 'tl-b' }, '💥 failure'), h('span', { class: 'tl-rto' }, '⏲️ RTO: users can’t use it'), h('span', { class: 'tl-c' }, '✅ back')),
      P('<b>RPO looks backwards</b> from the failure (how much data you lose). <b>RTO looks forwards</b> (how long you are down).')),
    formula({ name: 'Recovery Point Objective (worst case)', expr: 'RPO = time between safe copies', vars: [['backups only', 'RPO = backup interval (nightly → up to 24 h lost)'], ['async replica', 'RPO ≈ replication lag (seconds)'], ['sync replica', 'RPO ≈ 0 (a write is confirmed only once copied)']], ex: 'Backups every 6 h, failure at 5:59 after the last one → you lose <b>~6 h</b> of writes.' }),
    formula({ name: 'Recovery Time Objective (what you actually achieve)', expr: 'RTO ≈ detect + decide + recover + verify', ex: '5 min alert + 10 min decision + 2 h restore + 15 min checks ≈ <b>2.5 h</b>.' }),
    calc('RPO & RTO for your setup', C.rporto),
    table(['DR strategy', 'RPO', 'RTO', 'Cost'], [
      ['💾 Backup & restore', 'hours', 'hours – a day', '$'], ['🕯️ Pilot light (data replicated, servers off)', 'seconds – minutes', '10 – 30 min', '$$'],
      ['🔥 Warm standby (small copy running)', 'seconds', 'minutes', '$$$'], ['🌍 Active-active (all regions serving)', '≈ 0', '≈ 0', '$$$$']]),
    H3('🧮 How durable is “3 copies”?'),
    formula({ name: 'Chance of losing every copy (independent failures)', expr: 'P(loss) ≈ p<sup>n</sup>', vars: [['p', 'chance one copy is lost in a period'], ['n', 'number of copies']], ex: 'p = 1% per year, n = 3 → 0.01³ = 0.000001 = <b>six nines</b> of durability. Amazon S3 claims eleven nines by spreading copies across zones and repairing lost copies quickly.' }),
    calc('copies → durability', C.durability),
    callout('warn', '<b>Replication is not a backup.</b> A replica copies a mistaken <code>DELETE</code> within milliseconds. Only point-in-time backups (or delayed replicas) undo human errors and corruption.'),
    callout('tip', 'A backup you have never restored is a hope, not a backup. Schedule restore drills.'),
    callout('say', '“Finance needs an RPO of minutes and an RTO under an hour, so nightly backups aren’t enough — we’ll add a cross-region async replica with automated failover.”'),
  ]);

  ch('slo', '📜', 'SLI, SLO, SLA, error budgets & burn rate', () => [
    table(['Term', 'Plain meaning', 'Who cares', 'Example'], [
      ['📏 SLI — Service Level <b>Indicator</b>', 'A number you <b>measure</b>', 'Engineers', '99.95% of requests succeeded; 97% were faster than 300 ms'],
      ['🎯 SLO — Service Level <b>Objective</b>', 'Your internal <b>target</b> for an SLI', 'The team', '99.9% success over 30 days'],
      ['📝 SLA — Service Level <b>Agreement</b>', 'A <b>contract</b> with customers, with penalties', 'Customers, lawyers', '99.5% or we refund 10%']]),
    callout('remember', 'I<b>ndicator</b> = what is. O<b>bjective</b> = what we aim for. A<b>greement</b> = what we promised (and pay for). The SLO is set <b>stricter</b> than the SLA so you react before money is at stake.'),
    formula({ name: 'Availability SLI', expr: 'SLI = good events ÷ valid events', ex: '9,995,000 successful ÷ 10,000,000 requests = <b>99.95%</b>. A latency SLI counts “good” = faster than 300 ms.' }),
    formula({ name: 'Error budget', expr: 'error budget = (1 − SLO) × total events &nbsp;&nbsp;or&nbsp;&nbsp; (1 − SLO) × time period', ex: 'SLO 99.9%, 10M requests/month → <b>10,000</b> failures allowed. As time: 0.1% × 30 days = <b>43 minutes</b>.' }),
    formula({ name: 'Burn rate', expr: 'burn rate = actual error rate ÷ allowed error rate (1 − SLO)', ex: 'SLO 99.9% allows 0.1%. You see 0.5% errors → burn rate <b>5</b>: the month’s budget will be gone in 6 days. Teams page someone when burn rate stays above ~14 for an hour.' }),
    calc('error budget & burn rate', C.budget),
    H3('📋 What an error budget policy says'),
    UL(['Budget left → ship features, run experiments, take some risk.', 'Budget burning fast → slow down risky launches, investigate.', 'Budget gone → freeze feature launches; the team works on reliability until it recovers.']),
    callout('say', '“We’ve burned 80% of this month’s error budget, so the redesign launch waits until next sprint.”'),
  ]);

  ch('consistency', '🤝', 'Consistency models, replication lag & quorums', () => [
    P('When data has several copies, <b>consistency</b> says what a reader is allowed to see. From strongest (simplest to reason about, slowest) to weakest (fastest, most surprising):'),
    table(['Model', 'Promise', 'Example', 'Cost'], [
      ['Linearizable / strong', 'Behaves like ONE copy; every read sees the latest write', 'etcd, Spanner, a single Postgres', 'Highest latency; may refuse during splits'],
      ['Sequential', 'Everyone sees writes in the same order (maybe late)', 'Some coordination services', 'High'],
      ['Causal', 'If B was caused by A, everyone sees A before B', 'A reply never shows before its comment', 'Medium'],
      ['Read-your-writes', 'YOU always see your own latest writes', 'Your edited profile shows instantly to you', 'Low'],
      ['Monotonic reads', 'You never go back in time between reads', 'A like count never decreases on refresh', 'Low'],
      ['Eventual', 'If writes stop, all copies converge — eventually', 'DNS, like counts, async replicas', 'Lowest']]),
    formula({ name: 'How stale can a replica be?', expr: 'staleness ≈ replication lag = time of latest write on primary − time of latest write applied on replica', ex: 'Lag of 2 s → a user reading from a replica may see data up to <b>2 s old</b>. Under a big batch job, lag can grow to minutes.' }),
    H3('🗳️ Quorums: tunable consistency'),
    formula({ name: 'Quorum overlap rule', expr: 'R + W > N &nbsp;⇒&nbsp; every read sees the latest write', vars: [['N', 'number of copies'], ['W', 'copies that must confirm a write'], ['R', 'copies a read asks']], ex: 'N = 3, W = 2, R = 2 → 4 > 3 ✅. W = 1, R = 1 → 2 ≤ 3 ❌ stale reads possible, but fastest.' }),
    calc('quorum settings', C.quorum),
    callout('tip', 'Mix models per feature: strong for balances and stock, read-your-writes for profiles, eventual for counters and feeds.'),
    callout('say', '“Comments can be eventually consistent, but the author must get read-your-writes, so we route their reads to the primary for 10 seconds after posting.”'),
  ]);

  ch('cap-acid', '⚖️', 'CAP, PACELC, ACID & BASE — the word “consistency” means 3 things', () => [
    table(['When people say “consistency”…', 'They mean', 'Where'], [
      ['🌐 CAP consistency', 'All <b>copies</b> show the latest value', 'Distributed / replicated systems'],
      ['🧾 ACID consistency', 'The <b>rules</b> (constraints) are never broken', 'Any transactional database, even one machine'],
      ['⏳ Eventual consistency', 'Copies <b>will agree later</b>', 'Replicas, caches, DNS']]),
    H3('🌐 CAP theorem'),
    UL(['<b>C</b>onsistency — every read gets the latest write (or an error).', '<b>A</b>vailability — every request gets a non-error answer.', '<b>P</b>artition tolerance — the system keeps working when the network between nodes breaks.']),
    P('Networks <i>will</i> break, so P is not optional. CAP really says: <b>during a partition, choose C or A</b>. When the network is fine, you can have both.'),
    table(['Choose', 'During a split you…', 'Good for', 'Examples'], [
      ['CP', 'refuse or delay requests that can’t be confirmed', 'money, inventory, bookings, locks', 'Spanner, etcd, ZooKeeper, HBase'],
      ['AP', 'keep answering, maybe with stale data; fix conflicts later', 'feeds, likes, carts, DNS', 'Cassandra, DynamoDB (default), CouchDB']]),
    formula({ name: 'PACELC (CAP’s more honest cousin)', expr: 'if <b>P</b>artition → choose <b>A</b> or <b>C</b> &nbsp;&nbsp; <b>E</b>lse → choose <b>L</b>atency or <b>C</b>onsistency', ex: 'DynamoDB = PA/EL (available and fast, eventually consistent). Spanner = PC/EC (consistent, pays in latency). Even on a good day, strong consistency costs round trips.' }),
    H3('🧾 ACID — the safety promises of a transaction'),
    table(['Letter', 'Means', 'Example', 'How databases do it'], [
      ['A — Atomicity', 'All steps happen, or none do', 'Money leaves A and arrives at B — never just one', 'Undo log / rollback'],
      ['C — Consistency', 'Rules are never broken', 'Balance never below 0; every order has a real user', 'Constraints, foreign keys, checks'],
      ['I — Isolation', 'Concurrent transactions don’t see each other’s half-work', 'Two people can’t both book seat 12A', 'Locks or MVCC + isolation levels'],
      ['D — Durability', 'Committed data survives crashes', 'After “paid”, a power cut loses nothing', 'Write-ahead log, fsync, replicas']]),
    table(['Isolation level', 'Prevents', 'Still allows'], [
      ['Read Uncommitted', '—', 'dirty reads, non-repeatable reads, phantoms'], ['Read Committed', 'dirty reads', 'non-repeatable reads, phantoms'],
      ['Repeatable Read', 'dirty + non-repeatable reads', 'phantoms (mostly)'], ['Serializable', 'everything', '— (slowest)']]),
    H3('🌊 BASE — the relaxed alternative'),
    P('<b>B</b>asically <b>A</b>vailable, <b>S</b>oft state, <b>E</b>ventually consistent. Used by large NoSQL systems that prefer staying up and fast over immediate agreement.'),
    callout('remember', 'CAP’s C is about <b>Copies</b>. ACID’s C is about <b>Correct rules</b>.'),
    callout('say', '“Inventory is CP — we’d rather show ‘try again’ than oversell. The product catalogue is AP; slightly stale prices are fixed at checkout.”'),
    h('div', { class: 'tchips' }, link('#/learn/cap-theorem', '📘 CAP playground'), link('interview/index.html#/q/acid-vs-base', '🎤 ACID vs BASE question')),
  ]);

  ch('scaling', '📈', 'Scalability, elasticity & capacity planning', () => [
    P('<b>Scalability</b>: can you handle more load by adding resources? <b>Elasticity</b>: does capacity follow the load up <i>and down</i> automatically? <b>Performance</b>: is it fast at today’s load?'),
    formula({ name: 'Good scalability looks like', expr: 'throughput ∝ machines &nbsp;&nbsp; and &nbsp;&nbsp; cost per request stays flat', ex: '10 servers do 10K QPS at $0.40 per 1M requests; 20 servers do ~20K QPS at about the same price → scales linearly.' }),
    H3('🧮 Amdahl’s law — the limit of adding machines'),
    formula({ name: 'Amdahl’s law', expr: 'speed-up = 1 ÷ ( (1 − p) + p ÷ n )', vars: [['p', 'the share of the work that can run in parallel'], ['n', 'number of machines / cores']], ex: 'p = 95%, n = 32 → 1 ÷ (0.05 + 0.03) ≈ <b>12.5×</b>, not 32×. With infinite machines: at most 1 ÷ 0.05 = 20×.' }),
    calc('Amdahl’s law', C.amdahl),
    H3('🏗️ How many servers do I need?'),
    formula({ name: 'Capacity planning', expr: 'servers = ⌈ peak QPS ÷ (QPS per server × target utilization) ⌉ + spares', ex: '12,000 peak ÷ (800 × 0.6) = 25 → + 1 spare = <b>26 servers</b>.' }),
    calc('capacity planning', C.capacity),
    formula({ name: 'Headroom', expr: 'headroom = (capacity − current load) ÷ capacity', ex: 'Capacity 20K QPS, load 14K → <b>30%</b> headroom. Below ~20% you should be adding capacity.' }),
    H3('🪢 Elasticity'),
    UL(['Needs scalability first (stateless services, shardable data).', '<b>Time to scale</b> matters: if new servers take 4 minutes to warm up, keep a buffer for sudden spikes.', 'Scale on the right signal: CPU for compute, queue depth for workers, connections for WebSocket servers.', 'Scale down slowly (cooldown) to avoid flapping.']),
    callout('say', '“The app tier scales horizontally; the bottleneck is the single primary database — by Amdahl’s law adding app servers won’t help past ~8.”'),
  ]);

  ch('estimation', '🧮', 'Back-of-the-envelope estimation', () => [
    P('Interviewers want the <b>order of magnitude</b>, not exact maths. Round boldly and say your assumptions out loud.'),
    table(['Number to remember', 'Value'], [['Seconds in a day', '86,400 ≈ 10⁵'], ['1M requests per day', '≈ 12 per second'], ['2¹⁰ / 2²⁰ / 2³⁰ / 2⁴⁰', '≈ 1 thousand / million / billion / trillion'], ['1 ASCII char / int / long / UUID', '1 / 4 / 8 / 16 bytes'], ['Peak vs average traffic', '2–5×'], ['One typical server', '~1K–10K simple requests/s'], ['Redis node', '~100K ops/s']]),
    formula({ name: 'Storage', expr: 'storage = writes per day × size per write × days kept × replication factor', ex: '100M writes/day × 1 KB × 365 × 5 years × 3 copies ≈ <b>550 TB</b>.' }),
    calc('full estimate', C.estimate),
    callout('say', '“Assuming 100M daily users with 20 reads each, that’s about 2 billion reads a day, roughly 23K QPS average and 70K at peak — so reads must be served from cache.”'),
  ]);

  ch('tradeoffs', '⚖️', 'The trade-off catalogue', () => [
    P('Every design decision buys one quality by paying with another. The skill is choosing what <i>this</i> product can afford to pay.'),
    h('div', { class: 'hb-tradeoffs' }, SD.tradeoffs.map((t) => h('div', { class: 'card hb-to' },
      h('h3', null, t.name),
      h('div', { class: 'hb-to-grid' },
        h('div', { class: 'gain' }, h('b', null, '✅ You gain'), h('p', null, t.gain)),
        h('div', { class: 'pay' }, h('b', null, '💸 You pay'), h('p', null, t.pay))),
      h('p', null, h('b', null, '🎯 Choose it when: '), t.when),
      h('p', { class: 'hb-to-fix' }, h('b', null, '🛠️ Mitigation: '), t.fix)))),
    callout('say', 'The trade-off sentence: <b>“We chose X for [quality], accepting [cost] because [business reason]; we soften it with [mitigation].”</b>'),
    h('div', { class: 'tchips' }, link('#/terms/lab', '⚖️ Feel these trade-offs in the lab')),
  ]);

  ch('mitigation', '🛠️', 'Mitigation playbook', () => [
    H3('🧰 Every tool: what it gives, what it costs, how to soften the cost'),
    table(['Tool', 'Gives you', 'Costs you', 'Mitigation'], Object.values(SD.terms.techniques).map((t) => {
      const e = Object.entries(t.effects);
      const gives = e.filter(([, [d]]) => d > 0).map(([q]) => SD.terms.qualities[q].name).join(', ');
      const costs = e.filter(([, [d]]) => d < 0).map(([q, [, why]]) => `<b>${SD.terms.qualities[q].name}</b> (${why})`).join('; ') || '—';
      return [t.emoji + ' ' + t.name, gives, costs, t.mitigate.charAt(0).toUpperCase() + t.mitigate.slice(1) + '.'];
    })),
    H3('🚨 When this goes wrong → do this'),
    table(['Failure', 'What happens', 'Mitigation'], SD.failures),
    callout('tip', 'In interviews, after drawing your design, walk through 3–4 rows of this table: “What if the database dies? What if traffic spikes 10×? What if a deploy is bad?” That alone signals seniority.'),
  ]);

  ch('glossary', '🔤', 'A–Z glossary of every term & acronym', () => {
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Find a term… e.g. RPO, quorum, p99' });
    const list = h('div', { class: 'hb-gloss' });
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      list.innerHTML = '';
      const items = [...SD.glossary].sort((a, b) => a[0].localeCompare(b[0])).filter((g) => !q || g.slice(0, 4).join(' ').toLowerCase().includes(q));
      let letter = '';
      items.forEach(([t, full, plain, ex, ln]) => {
        const L0 = t[0].toUpperCase();
        if (L0 !== letter) { letter = L0; list.append(h('div', { class: 'hb-letter' }, letter)); }
        list.append(h('div', { class: 'hb-term', id: 'g-' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
          h('div', { class: 'hb-term-head' }, h('b', null, t), full !== '—' ? h('span', { class: 'muted small' }, full) : ''),
          h('p', null, plain), h('p', { class: 'small muted' }, 'e.g. ', ex),
          ln ? h('a', { class: 'small', href: ln.href }, ln.label + ' →') : ''));
      });
      if (!items.length) list.append(h('p', { class: 'muted' }, 'No match.'));
    };
    search.addEventListener('input', draw);
    draw();
    return [P(`${SD.glossary.length} terms used across the notes, interview prep and terms map — in plain English.`), search, list];
  });

  // =====================================================================
  // Page
  // =====================================================================
  SD.pages.handbook = (app, target) => {
    app.append(h('div', { class: 'page-head' },
      h('h1', null, '📚 The Handbook'),
      h('p', { class: 'lead' }, 'Proper documentation for every quality word and acronym: plain meanings, how to calculate them (with worked examples and live calculators), trade-offs, mitigations, and how to say it in a design review.'),
      h('div', { class: 'tchips no-print' }, kit.btn('🖨️ Print / save as PDF', () => window.print()), link('#/terms/map', '🕸️ Terms map'))));
    const toc = h('nav', { class: 'hb-toc card' }, h('div', { class: 'mini-title' }, 'Contents'),
      CH.map((c) => h('a', { href: '#/handbook/' + c.id, 'data-id': c.id, onclick: (e) => { e.preventDefault(); go(c.id); } }, c.emoji, ' ', c.title)));
    const main = h('div', { class: 'hb-main' });
    app.append(h('div', { class: 'hb-layout' }, toc, main));
    CH.forEach((c, i) => main.append(h('section', { class: 'hb-ch', id: 'hb-' + c.id },
      h('h2', null, h('span', { class: 'hb-num' }, i + 1), c.emoji, ' ', c.title), ...[].concat(c.build()))));

    function go(id, smooth = true) {
      const el = document.getElementById('hb-' + id);
      if (!el) return;
      window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: smooth ? 'smooth' : 'auto' });
      history.replaceState(null, '', '#/handbook/' + id);
      toc.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.id === id));
    }
    // highlight the chapter being read
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) toc.querySelectorAll('a').forEach((a) => a.classList.toggle('on', 'hb-' + a.dataset.id === en.target.id)); });
    }, { rootMargin: '-80px 0px -70% 0px' });
    main.querySelectorAll('.hb-ch').forEach((sec) => io.observe(sec));
    SD.onLeave(() => io.disconnect());
    toc.querySelector('a').classList.add('on');
    if (target) setTimeout(() => go(target, false), 0);
  };
})(window.SD);
