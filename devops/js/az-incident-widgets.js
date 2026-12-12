// Widgets for the "production is broken" lesson: trace waterfall, incident hunt game,
// cascade / latency charts and a log-correlation playground.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;
  const C = SD.chart;

  // Service palette shared by the map, the waterfall and the logs.
  const SV = {
    web: { e: '🌐', l: 'web-frontend', c: '#64748b' },
    gw: { e: '🚪', l: 'api-gateway', c: 'var(--c-basics)' },
    auth: { e: '🔑', l: 'auth', c: 'var(--c-comm)' },
    cart: { e: '🛒', l: 'cart', c: '#14b8a6' },
    order: { e: '🧾', l: 'order', c: 'var(--accent)' },
    inv: { e: '📦', l: 'inventory', c: 'var(--c-scale)' },
    pay: { e: '💳', l: 'payment', c: 'var(--c-data)' },
    psp: { e: '🏦', l: 'payment-provider', c: '#f97316' },
    db: { e: '🗄️', l: 'orders-db', c: 'var(--c-speed)' },
    redis: { e: '⚡', l: 'redis', c: '#0ea5e9' },
    kafka: { e: '📨', l: 'kafka', c: '#94a3b8' },
    notify: { e: '✉️', l: 'notify', c: '#84cc16' },
  };
  const ms = (v) => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' s' : Math.round(v) + ' ms');
  const pad = (t, n) => (t + ' '.repeat(n)).slice(0, n);

  // ------------------------------------------------------------------
  // Trace waterfall. spans: [depth, svc, operation, startMs, durMs, isError, 'k=v · k=v']
  // Children follow their parent with depth + 1 (like Jaeger / App Insights).
  // ------------------------------------------------------------------
  function waterfall(spans, opts = {}) {
    const total = Math.max(...spans.map((sp) => sp[3] + sp[4])) || 1;
    const kidsOf = (i) => { const out = []; for (let j = i + 1; j < spans.length && spans[j][0] > spans[i][0]; j++) if (spans[j][0] === spans[i][0] + 1) out.push(j); return out; };
    const descOf = (i) => { const out = []; for (let j = i + 1; j < spans.length && spans[j][0] > spans[i][0]; j++) out.push(j); return out; };
    const self = spans.map((sp, i) => Math.max(0, sp[4] - kidsOf(i).reduce((a, j) => a + spans[j][4], 0)));
    const hot = self.indexOf(Math.max(...self));
    let rootErr = -1;
    spans.forEach((sp, i) => { if (sp[5] && !descOf(i).some((j) => spans[j][5]) && (rootErr < 0 || sp[0] > spans[rootErr][0])) rootErr = i; });

    const detail = h('div', { class: 'w-note wf-detail' });
    const head = h('div', { class: 'wf-head' }, h('div', null, 'service · operation'),
      h('div', null, h('div', { class: 'wf-axis' }, [0, 0.25, 0.5, 0.75, 1].map((f) => h('span', { style: { left: f * 100 + '%' } }, ms(total * f))))));
    const rows = spans.map((sp, i) => {
      const [d, svc, op, st, dur, err] = sp;
      const sv = SV[svc] || { l: svc, c: 'var(--muted)' };
      const left = (st / total) * 100, width = Math.max((dur / total) * 100, 0.5);
      const mark = i === rootErr ? ' ✖ root error' : (rootErr < 0 && i === hot ? ' 🔥 most self time' : (i === hot && opts.showHot ? ' 🔥' : ''));
      return h('div', { class: 'wf-row', onclick: () => show(i) },
        h('div', { class: 'wf-name', style: { paddingLeft: 8 + d * 14 + 'px' }, title: `${sv.l} · ${op}` }, h('i', { style: { background: sv.c } }), h('b', null, sv.l), op),
        h('div', { class: 'wf-track' },
          h('div', { class: 'wf-bar' + (err ? ' err' : '') + (dur === 0 ? ' ghost' : ''), style: { left: left + '%', width: (dur === 0 ? 1.2 : width) + '%', background: sv.c } }),
          h('span', { class: 'wf-lbl' + (left + width > 62 && left <= 30 ? ' in' : ''), style: left + width <= 62 ? { left: (left + width + 1) + '%' } : left > 30 ? { right: (100 - left + 1) + '%' } : { left: (left + 1) + '%' } }, (dur ? ms(dur) : 'not run') + mark)));
    });
    function show(i) {
      rows.forEach((r, k) => r.classList.toggle('on', k === i));
      const [, svc, op, st, dur, err, note] = spans[i];
      const sv = SV[svc] || { l: svc };
      const kv = [['service.name', sv.l], ['operation', op], ['starts at', '+' + ms(st)], ['duration', dur ? ms(dur) : '—'],
        ['self time', dur ? ms(self[i]) + (i === hot ? ' 🔥 biggest in this trace' : '') : '—'], ['status', err ? '<b style="color:var(--bad)">ERROR</b>' : 'OK']];
      (note || '').split(' · ').filter(Boolean).forEach((p) => { const k = p.indexOf('='); kv.push(k > 0 ? [p.slice(0, k), p.slice(k + 1)] : ['note', p]); });
      detail.innerHTML = '';
      detail.append(h('div', { class: 'mini-title' }, i === rootErr ? '✖ deepest failing span — the error starts here' : i === hot ? '🔥 span with the most self time' : 'span details'),
        h('div', { class: 'kv' }, kv.map(([k, v]) => [h('span', null, k), h('span', { html: String(v) })])));
    }
    const el = h('div', null, h('div', { class: 'wf' }, head, rows), detail);
    show(rootErr >= 0 ? rootErr : hot);
    return el;
  }
  SD.incWaterfall = waterfall;

  // ------------------------------------------------------------------
  // Standalone trace explorer: healthy vs slow vs failed checkout.
  // ------------------------------------------------------------------
  const TRACES = {
    ok: [
      [0, 'gw', 'GET /api/checkout', 0, 182, false, 'http.route=/api/checkout · http.response.status_code=200'],
      [1, 'auth', 'auth.VerifyToken (gRPC)', 3, 9, false, 'rpc.system=grpc · token.cache=hit'],
      [1, 'order', 'POST /orders', 14, 166, false, 'http.response.status_code=201'],
      [2, 'db', 'SELECT cart_items', 18, 7, false, 'db.system=postgresql · db.query.text=SELECT … WHERE cart_id=$1'],
      [2, 'inv', 'POST /reserve', 28, 42, false, 'items=3'],
      [3, 'redis', 'MGET stock:*', 30, 2, false, 'cache=hit'],
      [3, 'db', 'UPDATE stock … RETURNING', 34, 33, false, 'rows=3'],
      [2, 'pay', 'POST /charge', 72, 88, false, 'amount=59.90 · currency=EUR'],
      [3, 'psp', 'HTTPS POST api.psp.example/charges', 76, 80, false, 'peer.service=psp · http.response.status_code=200'],
      [2, 'db', 'INSERT orders', 162, 9, false, ''],
      [2, 'kafka', 'publish order.created', 172, 3, false, 'messaging.system=kafka · trace context copied into message headers'],
    ],
    slow: [
      [0, 'gw', 'GET /api/checkout', 0, 2300, false, 'http.response.status_code=200 · user waited 2.3 s'],
      [1, 'auth', 'auth.VerifyToken (gRPC)', 3, 9, false, 'rpc.system=grpc'],
      [1, 'order', 'POST /orders', 14, 2282, false, 'http.response.status_code=201'],
      [2, 'db', 'SELECT cart_items', 18, 7, false, 'db.system=postgresql'],
      [2, 'inv', 'POST /reserve', 28, 42, false, 'items=3'],
      [3, 'redis', 'MGET stock:*', 30, 2, false, 'cache=hit'],
      [3, 'db', 'UPDATE stock … RETURNING', 34, 33, false, 'rows=3'],
      [2, 'pay', 'POST /charge', 72, 2208, false, 'amount=59.90 · currency=EUR'],
      [3, 'psp', 'HTTPS POST api.psp.example/charges', 76, 2200, false, 'peer.service=psp · http.response.status_code=200 · server.address=eu.api.psp.example'],
      [2, 'db', 'INSERT orders', 2282, 9, false, ''],
      [2, 'kafka', 'publish order.created', 2292, 3, false, 'messaging.system=kafka'],
    ],
    fail: [
      [0, 'gw', 'GET /api/checkout', 0, 1050, true, 'http.response.status_code=500'],
      [1, 'auth', 'auth.VerifyToken (gRPC)', 3, 9, false, 'rpc.system=grpc'],
      [1, 'order', 'POST /orders', 14, 1032, true, 'http.response.status_code=500 · error.type=UpstreamError'],
      [2, 'db', 'SELECT cart_items', 18, 7, false, 'db.system=postgresql'],
      [2, 'inv', 'POST /reserve', 28, 1012, true, 'http.response.status_code=500'],
      [3, 'redis', 'MGET stock:*', 30, 2, false, 'cache=hit'],
      [3, 'db', 'UPDATE stock … RETURNING', 34, 1000, true, 'db.system=postgresql · exception=ERROR 40P01: deadlock detected · waited 1000 ms on a row lock'],
      [2, 'pay', 'POST /charge', 0, 0, false, 'never called — order aborted after inventory failed'],
    ],
  };
  const TNOTE = {
    ok: '182 ms end to end. Each bar is a <b>span</b> — one unit of work in one service. Children sit under their parent; the parts of a parent bar not covered by children are its own work (<b>self time</b>). The provider call is the biggest piece — that is normal here.',
    slow: '2.3 s. Every parent bar got longer — gateway, order, payment — yet their <b>self time</b> barely moved. The 🔥 span with the most self time is the external provider call: that is where the time actually goes. The gateway is <i>always</i> the longest bar; that never makes it the culprit.',
    fail: 'HTTP 500. Four spans are red because failures <b>bubble up</b> the call chain. The ✖ deepest red span — the DB <code>UPDATE</code> in inventory with <code>deadlock detected</code> — is where it started. Payment never ran (dashed). Read the trace bottom-up, not top-down.',
  };
  SD.widgets.traceExplorer = (root) => {
    const body = h('div');
    const note = h('div', { class: 'w-note', style: { marginBottom: '10px' } });
    const tp = h('div', { class: 'wf-tp', html: 'traceparent: <span class="p1">00</span>-<span class="p2">4bf92f3577b34da6a3ce929d0e0e4736</span>-<span class="p3">00f067aa0ba902b7</span>-<span class="p1">01</span>' });
    const draw = (k) => { note.className = 'w-note ' + (k === 'ok' ? 'good' : k === 'slow' ? 'warn' : 'bad'); note.innerHTML = TNOTE[k]; body.innerHTML = ''; body.append(waterfall(TRACES[k])); };
    root.append(h('div', { class: 'sim-controls' }, kit.pills([['ok', '✅ Healthy request'], ['slow', '🐢 Slow request'], ['fail', '💥 Failed request']], 'ok', draw)),
      note, body,
      h('div', { class: 'mini-title', style: { marginTop: '12px' } }, 'The header that stitches it together (W3C Trace Context)'), tp,
      h('div', { class: 'small muted', html: 'version · <b style="color:var(--accent)">trace-id</b> (same for every span of this request, in every service) · <b style="color:var(--c-data)">parent span-id</b> (changes at each hop) · flags (01 = sampled). Every HTTP/gRPC call and every Kafka message carries it; OpenTelemetry adds and reads it for you.' }));
    draw('ok');
  };

  // ------------------------------------------------------------------
  // Incident hunt: a page arrives, you pick tools, each costs minutes, then name the root cause.
  // ------------------------------------------------------------------
  const POS = {
    web: [70, 165], gw: [200, 165], auth: [335, 55], cart: [335, 275], order: [465, 165], redis: [465, 300],
    inv: [610, 60], pay: [610, 165], kafka: [610, 270], db: [760, 60], psp: [760, 165], notify: [760, 270],
  };
  const EDGES = [['web', 'gw'], ['gw', 'auth'], ['gw', 'cart'], ['gw', 'order'], ['cart', 'redis'], ['order', 'inv'], ['order', 'pay'], ['order', 'kafka'],
    ['order', 'db'], ['inv', 'db'], ['inv', 'redis'], ['pay', 'psp'], ['kafka', 'notify']];
  // [requests/s, error %, p99 ms, saturation]
  const BASE = {
    web: [420, 0.1, 210, 'CPU 35%'], gw: [400, 0.1, 190, 'CPU 30%'], auth: [400, 0, 25, 'CPU 20%'], cart: [150, 0.1, 40, 'CPU 25%'],
    order: [120, 0.2, 160, 'DB pool 4/20'], inv: [120, 0.1, 45, 'CPU 30%'], pay: [60, 0.3, 140, 'CPU 20%'], psp: [60, 0.2, 120, 'external API'],
    db: [900, 0, 8, 'CPU 40% · conns 60/200'], redis: [2000, 0, 1, 'mem 55% · hit 94%'], kafka: [60, 0, 5, 'consumer lag 0'], notify: [60, 0, 30, 'CPU 15%'],
  };
  const NOISE = [
    ['web', 'WARN', 'hydration mismatch on /product/1123 (client vs server markup)'],
    ['gw', 'ERROR', '499 client closed request GET /api/search?q=sho'],
    ['cart', 'ERROR', 'validation failed: quantity must be > 0 (user u_77120)'],
    ['pay', 'WARN', 'card declined: insufficient_funds order=ord_80011'],
    ['order', 'WARN', 'deprecated field "coupon" sent by client app v1.9'],
    ['inv', 'ERROR', 'sku not found: SKU-000000 (bot traffic?)'],
    ['auth', 'WARN', 'refresh token reused, revoking session s_9a1c'],
    ['notify', 'WARN', 'email hard bounce for user u_12872'],
    ['kafka', 'WARN', 'consumer group search-indexer rebalancing'],
    ['db', 'LOG', 'checkpoint complete: wrote 1840 buffers'],
    ['gw', 'WARN', 'rate limit hit for API key k_partner_44 (429)'],
    ['web', 'ERROR', 'TypeError: Cannot read properties of undefined (reading "price") in ProductCard'],
  ];

  const SCEN = [
    {
      page: '<b>PAGE · SEV-2</b> — checkout availability SLO burning 14× · api-gateway 5xx 9% · p99 4.1 s', since: '14:04',
      impact: '<p>Checkout fails or hangs for <b>~9% of requests</b>, all regions, since <b>14:04</b>. Browsing, search and login are fine.</p><p>Support: 23 tickets “payment page keeps spinning”. Error budget for the month: 38% left → burning fast.</p>',
      m: { web: [410, 8.7, 4300, 'CPU 38%'], gw: [395, 9.1, 4100, 'CPU 32%'], order: [118, 9.4, 4000, 'DB pool 19/20'], inv: [118, 9.8, 3900, 'CPU 88%'], db: [5200, 0, 14, 'CPU 71% · queries ×40'] },
      st: { db: 'warn' },
      first: { inv: '14:04:05', order: '14:04:30', gw: '14:04:55', web: '14:05:00' },
      tid: '9f2c41d07ab84e1c93d5f0aa62b7e318',
      trace: [
        [0, 'gw', 'GET /api/checkout', 0, 4020, true, 'http.response.status_code=504'],
        [1, 'auth', 'auth.VerifyToken', 3, 9, false, ''],
        [1, 'order', 'POST /orders', 14, 4000, true, 'http.response.status_code=500'],
        [2, 'db', 'SELECT cart_items', 18, 7, false, ''],
        [2, 'inv', 'POST /reserve', 28, 3970, true, 'service.version=v2.14.0 · http.response.status_code=500 · timeout'],
        [3, 'db', 'SELECT stock WHERE sku=$1  (×214 spans, ~18 ms each)', 31, 3940, false, 'same statement repeated 214 times in one request — an N+1 query pattern'],
      ],
      logs: [
        ['gw', 'ERROR', 'upstream order timed out after 4000ms → 504'],
        ['order', 'ERROR', 'POST /orders failed: inventory /reserve returned 500 after 3970ms'],
        ['order', 'WARN', 'db pool 19/20 in use, 7 waiters (requests stuck waiting on inventory)'],
        ['inv', 'WARN', 'request issued 214 SQL queries (threshold 20) route=/reserve version=v2.14.0'],
        ['inv', 'ERROR', 'reserve failed: context deadline exceeded after 3950ms'],
      ],
      changes: [['13:20', 'payment config: retry count 2 → 3', false], ['14:02', '<b>inventory v2.14.0 deployed</b> — PR #812 “load stock per line item”', true], ['14:06', 'HPA scaled web-frontend 6 → 8 pods (reaction, not cause)', false]],
      infra: '<ul><li>All nodes Ready, no OOMKills, no restarts</li><li><b>inventory pods CPU 88%</b> (normally 30%)</li><li>orders-db CPU 71% — query <i>rate</i> ×40, but each query still ~14 ms</li><li>redis normal, kafka normal</li></ul>',
      answer: 'inv',
      options: [['inv', '📦 inventory v2.14.0 (N+1 queries)'], ['db', '🗄️ orders-db is undersized'], ['order', '🧾 order’s DB pool is too small'], ['gw', '🚪 gateway timeout too short']],
      wrong: { db: 'The DB is a victim: each query is still fast (p99 14 ms), it is just being asked 40× more often since 14:02. Fix the caller.', order: 'order’s pool is full because its requests sit waiting on inventory. It went red 25 s <i>after</i> inventory.', gw: 'The gateway only reports what is behind it. It is always red when anything downstream is.' },
      verdict: { cause: 'inventory v2.14.0 loads stock with one query per line item (an N+1 query): 214 queries per checkout instead of 1. inventory slows down, order waits on it, the gateway times out.', mitigate: '<code>kubectl rollout undo deployment/inventory</code> — errors back to baseline ~2 minutes later.', fix: 'Batch the query (<code>WHERE sku = ANY($1)</code>), add a test that asserts queries-per-request, canary every deploy.' },
    },
    {
      page: '<b>PAGE · SEV-2</b> — order-service error rate 31% · api-gateway 5xx 12%', since: '10:31',
      impact: '<p>Placing an order fails for <b>~1 in 3 attempts</b> since <b>10:31</b>. Traffic is <b>3× normal</b>. Browsing works, just slower.</p>',
      m: { web: [1300, 11, 2600, 'CPU 70%'], gw: [1250, 12, 2500, 'CPU 64%'], auth: [1250, 0, 30, 'CPU 48%'], cart: [480, 0.1, 45, 'CPU 50%'], order: [380, 31, 2100, 'DB pool 20/20 · 140 waiting'], inv: [260, 0.1, 50, 'CPU 45%'], pay: [250, 0.4, 150, 'CPU 35%'], psp: [250, 0.3, 125, 'external API'], db: [2700, 0, 9, 'CPU 45% · conns 60/200'] },
      first: { order: '10:31:10', gw: '10:31:30', web: '10:31:40' },
      tid: '1a7be2c9d04f4b6aa0c1e95f7d3b2c88',
      trace: [
        [0, 'gw', 'POST /api/orders', 0, 2030, true, 'http.response.status_code=504'],
        [1, 'auth', 'auth.VerifyToken', 2, 8, false, ''],
        [1, 'order', 'POST /orders', 12, 2010, true, 'http.response.status_code=500'],
        [2, 'order', 'db.pool.acquire', 14, 2000, true, 'exception=TimeoutError: timeout acquiring a connection (2000 ms) · pool.max=20 · pool.waiting=140'],
      ],
      logs: [
        ['gw', 'ERROR', 'upstream order 504 after 2030ms'],
        ['order', 'ERROR', 'TimeoutError: timeout acquiring a connection from the pool (max=20, waiting=140)'],
        ['order', 'WARN', 'event loop delay p99 180ms'],
      ],
      changes: [['yesterday 18:00', 'orders-db minor version patch (maintenance window)', false], ['09:15', 'cart v5.2.1 deployed', false], ['10:30', '<b>Marketing email “48h flash sale” sent to 2.1M users</b>', true]],
      infra: '<ul><li>order: 3/3 pods Running, CPU 55% — <b>HPA is already at its max of 3 pods</b></li><li>each order pod: DB pool 20/20 busy, 140 waiters</li><li>orders-db: CPU 45%, <b>60/200 connections</b> — the DB has headroom</li><li>no restarts, no OOMKills</li></ul>',
      answer: 'order',
      options: [['order', '🧾 order: DB pool saturated by 3× traffic'], ['db', '🗄️ orders-db is down'], ['cart', '🛒 cart v5.2.1 deploy'], ['gw', '🚪 gateway rate limiting']],
      wrong: { db: 'DB p99 is 9 ms with 60/200 connections — healthy. Requests never reach it because the app-side pool is full.', cart: 'Deployed 75 minutes before the errors and cart’s own metrics are clean.', gw: 'No 429s — the gateway is passing traffic through and reporting order’s failures.' },
      verdict: { cause: 'The flash-sale email tripled traffic. order holds at most 20 DB connections per pod and its HPA is capped at 3 pods, so requests queue for a connection and time out after 2 s — while the DB itself sits at 45% CPU.', mitigate: 'Raise the HPA max (<code>kubectl patch hpa order …</code>) after checking the DB’s <code>max_connections</code>; queue / rate-limit at the gateway.', fix: 'Alert on pool waiters &gt; 0 (saturation), not just errors; PgBouncer in front of Postgres; load-test before campaigns; share the marketing calendar with on-call.' },
    },
    {
      page: '<b>PAGE · SEV-2</b> — payment p99 8.0 s · checkout success rate 71%', since: '19:12',
      impact: '<p>About <b>30% of payments</b> fail after hanging for 8+ seconds since <b>19:12</b>. Only EU customers report it. Nothing was deployed today.</p>',
      m: { web: [410, 4.4, 3200, 'CPU 34%'], gw: [400, 4.5, 3100, 'CPU 30%'], order: [60, 28, 8100, 'DB pool 9/20'], pay: [60, 29, 8000, 'CPU 12% · 48 threads waiting'], psp: [60, 29, 8000, 'external · timeouts'] },
      first: { psp: '19:12:00', pay: '19:12:05', order: '19:12:20', gw: '19:13:00', web: '19:13:05' },
      tid: '5d0e8f13b2a74c09be61a4f2c7d9e051',
      trace: [
        [0, 'gw', 'POST /api/checkout', 0, 8180, true, 'http.response.status_code=502'],
        [1, 'order', 'POST /orders', 10, 8160, true, 'http.response.status_code=502'],
        [2, 'inv', 'POST /reserve', 14, 46, false, ''],
        [2, 'pay', 'POST /charge', 64, 8056, true, 'http.response.status_code=502'],
        [3, 'psp', 'HTTPS POST eu.api.psp.example/charges', 70, 8000, true, 'peer.service=psp · error.type=timeout · server.address=eu.api.psp.example'],
      ],
      logs: [
        ['order', 'ERROR', 'payment failed: 502 UpstreamTimeout, releasing reservation'],
        ['pay', 'ERROR', 'PSP charge timed out after 8000ms (attempt 3/3) host=eu.api.psp.example'],
        ['pay', 'WARN', 'no circuit breaker configured for psp-client; 48 requests in flight'],
      ],
      changes: [['18:40', 'feature flag “new-recommendations” 10% → 25%', false], ['19:00', 'nightly report job started on reporting-db', false], ['19:10', '<b>Payment provider status page: “Degraded performance — EU region”</b>', true]],
      infra: '<ul><li>All pods healthy, CPU low everywhere</li><li><b>Outbound calls to eu.api.psp.example: p99 8 s (our timeout)</b> vs 120 ms normally</li><li>Other external APIs (email, maps) normal · DNS resolves fine</li></ul>',
      answer: 'psp',
      options: [['psp', '🏦 external payment provider degraded'], ['pay', '💳 a bug in payment-service'], ['flag', '🚩 the recommendations feature flag'], ['batch', '🧮 the nightly report job']],
      wrong: { pay: 'payment’s own self time is ~56 ms. All its time is spent waiting on the provider call beneath it.', flag: 'Recommendations aren’t on the checkout path at all — no span from them in the trace.', batch: 'The report job uses a separate reporting DB; nothing in the checkout trace touches it.' },
      verdict: { cause: 'The payment provider’s EU API is degraded, so every charge waits the full 8 s timeout. With no circuit breaker, threads pile up in payment.', mitigate: 'Fail over to the secondary provider or switch to “accept order, charge later” (queue the payments); cut the timeout; open a ticket with the provider.', fix: 'Circuit breaker + bulkhead around the provider client, per-dependency latency alerts, a second provider.' },
    },
    {
      page: '<b>PAGE · SEV-2</b> — orders-db CPU 98% · cart p99 2.9 s · inventory p99 2.4 s', since: '03:17',
      impact: '<p>The <b>whole site is slow</b> (cart, product pages, checkout), ~6% errors, since <b>03:17</b>. It is night — traffic is low, this should not be load.</p>',
      m: { web: [260, 5.6, 3100, 'CPU 20%'], gw: [250, 5.8, 3000, 'CPU 18%'], cart: [90, 6, 2900, 'CPU 22%'], order: [70, 5, 2600, 'DB pool 18/20'], inv: [70, 5, 2400, 'CPU 25%'], db: [9800, 2, 1900, 'CPU 98% · conns 190/200'], redis: [3100, 0, 1, 'mem 100% · hit 3%'] },
      st: { redis: 'bad' },
      first: { redis: '03:16:40', db: '03:17:00', cart: '03:17:10', inv: '03:17:15', order: '03:17:20', gw: '03:17:30', web: '03:17:35' },
      tid: 'c3a9e0f27d1b4a58b6e2047f9a1d3c66',
      trace: [
        [0, 'gw', 'GET /api/cart', 0, 2950, false, 'http.response.status_code=200 (slow)'],
        [1, 'cart', 'GET /cart', 8, 2940, false, ''],
        [2, 'redis', 'GET cart:u_9912', 10, 1, false, 'cache=MISS'],
        [2, 'redis', 'SET cart:u_9912', 12, 1, true, 'exception=OOM command not allowed when used memory > maxmemory'],
        [2, 'db', 'SELECT cart_items JOIN products', 14, 2930, false, 'db.system=postgresql · waited on CPU — 190 concurrent queries'],
      ],
      logs: [
        ['cart', 'WARN', 'cache miss for cart:u_9912, falling back to DB'],
        ['cart', 'WARN', 'redis SET failed: OOM command not allowed when used memory > \'maxmemory\''],
        ['db', 'LOG', 'duration: 2930 ms  statement: SELECT … FROM cart_items JOIN products …'],
        ['db', 'FATAL', 'sorry, too many clients already (190/200)'],
      ],
      changes: [['yesterday 16:00', 'inventory v2.13.4 deployed', false], ['02:00', 'AKS node image auto-upgrade (finished 02:40)', false], ['03:00', '<b>Batch job “precompute-recommendations” started — writes 40M keys into the shared redis, no TTL</b>', true]],
      infra: '<ul><li><b>redis: used_memory = 100% of maxmemory, maxmemory-policy=noeviction, keys 41M</b> (normally 1.2M)</li><li>cache hit rate 94% → 3%</li><li>orders-db CPU 98%, 190/200 connections</li><li>nodes fine after the 02:00 upgrade</li></ul>',
      answer: 'redis',
      options: [['redis', '⚡ redis full → cache misses → DB overload'], ['db', '🗄️ orders-db is undersized'], ['node', '☸️ the node image upgrade'], ['cart', '🛒 a bug in cart']],
      wrong: { db: 'The DB is the loudest alarm but a victim: it is suddenly serving every read the cache used to absorb. Look at who went red first.', node: 'The upgrade finished at 02:40 and everything was healthy for 37 minutes after it.', cart: 'cart does exactly what it should on a cache miss — fall back to the DB. Nothing changed in cart.' },
      verdict: { cause: 'The 03:00 batch job filled the shared redis with 40M keys and no TTL. With <code>maxmemory-policy=noeviction</code> new cache writes fail, the hit rate collapses from 94% to 3%, and every request falls through to Postgres, which melts.', mitigate: 'Stop the job, delete its keys (<code>redis-cli --scan --pattern \'reco:*\' | xargs redis-cli unlink</code>); the DB recovers as the hit rate climbs.', fix: 'Separate redis for batch data, a TTL on every key, <code>allkeys-lru</code> for caches, alerts on hit rate and memory.' },
    },
    {
      page: '<b>PAGE · SEV-1</b> — login success rate 0% · auth 5xx 100%', since: '00:00',
      impact: '<p><b>Nobody can log in</b> since <b>00:00 UTC</b>. People already logged in keep working until their token expires (1 h), so it is getting worse every minute. 400 tickets.</p>',
      m: { web: [530, 37, 200, 'CPU 30%'], gw: [520, 38, 150, 'CPU 28%'], auth: [600, 100, 120, 'CPU 10%'], order: [40, 0.2, 150, 'DB pool 2/20'], cart: [70, 0.1, 40, 'CPU 15%'] },
      first: { auth: '00:00:01', gw: '00:00:03', web: '00:00:05' },
      tid: '7e41b0c9a2d34f6e8b5a1c0d9f2e4a73',
      trace: [
        [0, 'gw', 'POST /api/login', 0, 140, true, 'http.response.status_code=500'],
        [1, 'auth', 'POST /token', 4, 130, true, 'http.response.status_code=500'],
        [2, 'auth', 'HTTPS POST login.idp.example/oauth2/v2.0/token', 10, 110, true, 'http.response.status_code=401 · error=invalid_client'],
      ],
      logs: [
        ['gw', 'WARN', 'auth returned 500 for POST /api/login'],
        ['auth', 'ERROR', 'token exchange failed: 401 invalid_client — AADSTS7000222: the provided client secret keys are expired'],
      ],
      changes: [['Fri 17:00', 'auth v8.0.2 deployed (worked all weekend)', false], ['—', 'No deploys, config or flag changes in the last 24 h', false], ['00:00', '<b>Client secret of app registration “auth-prod” expired</b> (created exactly 2 years ago)', true]],
      infra: '<ul><li>auth pods Running, 0 restarts, CPU 10%</li><li>DNS and network fine; TLS certificates valid for 41 more days</li><li><b>Key Vault: secret <code>auth-idp-client-secret</code> expiry = today 00:00</b></li></ul>',
      answer: 'auth',
      options: [['auth', '🔑 auth: expired client secret'], ['deploy', '🚀 Friday’s auth v8.0.2 deploy'], ['gw', '🚪 gateway misconfiguration'], ['db', '🗄️ user database down']],
      wrong: { deploy: 'v8.0.2 served logins fine for two days. The failure started at exactly 00:00 — a time-based change.', gw: 'The gateway passes the 500 through; the error is created inside auth’s call to the identity provider.', db: 'No DB span in the trace at all — auth fails before it ever reads a user.' },
      verdict: { cause: 'auth’s client secret for the identity provider expired at midnight. Nothing was deployed — <b>time</b> was the change. Every token exchange is rejected with <code>invalid_client</code>.', mitigate: 'Create a new secret, store it in Key Vault, restart the auth pods (or let the CSI driver refresh it).', fix: 'Use managed identity / workload identity (no secret to expire), or certificates with auto-rotation; alert 30 days before any secret or certificate expires.' },
    },
    {
      page: '<b>PAGE · SEV-3</b> — kafka consumer lag on order.created / notify-group = 184k and climbing', since: '11:20',
      impact: '<p>Orders succeed, but <b>confirmation emails are ~40 min late</b> since <b>11:20</b>. API error rate and latency are normal — every request dashboard is green.</p>',
      m: { kafka: [60, 0, 5, 'consumer lag 184k ↑'], notify: [0, 0, 0, 'CrashLoopBackOff · 23 restarts'] },
      st: { kafka: 'bad', notify: 'bad' },
      first: { notify: '11:19:30', kafka: '11:20:00' },
      tid: '2b8d5f0e1c9a47d3a6e4b7c0f15d9e82',
      trace: [
        [0, 'gw', 'POST /api/orders', 0, 190, false, 'http.response.status_code=201'],
        [1, 'order', 'POST /orders', 12, 170, false, ''],
        [2, 'inv', 'POST /reserve', 16, 40, false, ''],
        [2, 'pay', 'POST /charge', 58, 95, false, ''],
        [2, 'kafka', 'publish order.created', 172, 3, false, 'messaging.destination.name=order.created · partition=4'],
        [3, 'notify', 'consume order.created', 175, 0, true, 'no consumer span yet — the message is still waiting in the topic'],
      ],
      logs: [
        ['notify', 'INFO', 'starting consumer group=notify-group batch.size=5000 version=v4.0.0'],
        ['notify', 'FATAL', 'FATAL ERROR: Reached heap limit — JavaScript heap out of memory'],
        ['notify', 'WARN', 'k8s event: Back-off restarting failed container (Last State: OOMKilled, exit code 137)'],
      ],
      changes: [['11:00', 'kafka topic retention 7d → 3d', false], ['11:18', '<b>notify v4.0.0 deployed — “fetch batches of 5000 for throughput”</b>', true]],
      infra: '<ul><li><b>notify pods: CrashLoopBackOff, 23 restarts, Last State OOMKilled (exit 137), memory limit 256Mi</b></li><li>kafka brokers healthy, disk 40%</li><li>everything else normal</li></ul>',
      answer: 'notify',
      options: [['notify', '✉️ notify v4.0.0 OOMKilled (batch too big)'], ['kafka', '📨 kafka brokers broken'], ['order', '🧾 order stopped publishing'], ['retention', '🗓️ the retention change']],
      wrong: { kafka: 'Brokers are healthy and still accepting messages — the lag grows because nobody is reading them.', order: 'The trace shows order publishing successfully at +172 ms.', retention: 'Shorter retention deletes old messages; it doesn’t stop consumers. It would only bite if the lag exceeded 3 days.' },
      verdict: { cause: 'notify v4.0.0 fetches 5000-message batches; the pod blows through its 256Mi memory limit and is OOMKilled (exit 137) on every start, so nothing is consumed. Request dashboards stay green because this failure is <b>asynchronous</b>.', mitigate: 'Roll back notify; scale consumers up to the partition count to drain the 184k backlog faster.', fix: 'Alert on consumer lag and pod restarts, not only HTTP errors; size batches by bytes; load-test consumers.' },
    },
  ];

  const statusOf = (k, sc) => {
    if (sc.st && sc.st[k]) return sc.st[k];
    const [, err, p99] = (sc.m[k] || BASE[k]);
    return err > 5 || p99 > 1500 ? 'bad' : err > 1 || p99 > 600 ? 'warn' : 'ok';
  };

  SD.widgets.incidentHunt = (root) => {
    let sc, minutes, used, solved, revealed, sel = null;
    const pager = h('div', { class: 'inc-pager' });
    const tMin = kit.stat('⏱ time spent', '0 min');
    const tUsed = kit.stat('🧰 tools used', '0');
    const feed = h('div', { class: 'inc-feed' });
    const answer = h('div', { class: 'inc-answer' });
    const svg = s('svg', { viewBox: '0 0 840 340', class: 'inc-map', role: 'img', 'aria-label': 'Service map of the shop' });
    const nodes = {};
    EDGES.forEach(([a, b]) => svg.append(s('line', { x1: POS[a][0], y1: POS[a][1], x2: POS[b][0], y2: POS[b][1], class: 'ie' })));
    Object.keys(POS).forEach((k) => {
      const [x, y] = POS[k];
      const st = s('text', { class: 'st', y: 33 }, '');
      const g = s('g', { class: 'svc', transform: `translate(${x},${y})`, onclick: () => inspect(k) },
        s('rect', { x: -60, y: -26, width: 120, height: 50, rx: 11 }), s('text', { class: 'e', y: -5 }, SV[k].e), s('text', { y: 13 }, SV[k].l), st);
      g.st = st;
      nodes[k] = g;
      svg.append(g);
    });

    const card = (title, body, cost, cls = '') => {
      feed.prepend(h('div', { class: 'inc-card ' + cls }, h('div', { class: 'inc-card-h' }, h('span', { html: title }), h('span', { class: 'inc-t' }, cost ? `+${cost} min · T+${minutes}` : `T+${minutes}`)),
        typeof body === 'string' ? h('div', { html: body }) : body));
    };
    const spend = (k, cost) => { minutes += cost; if (k) used.add(k); tMin.set(minutes + ' min'); tUsed.set(String(used.size)); };
    const paint = () => Object.keys(nodes).forEach((k) => {
      const g = nodes[k], st = revealed ? statusOf(k, sc) : '';
      g.setAttribute('class', ['svc', st, sel === k ? 'sel' : '', solved && k === sc.answer ? 'root' : ''].join(' '));
      g.st.textContent = revealed && st !== 'ok' ? (sc.m[k] || BASE[k])[1] + '% err · ' + ms((sc.m[k] || BASE[k])[2]) : '';
    });
    const logBox = (lines) => h('div', { class: 'lg' }, lines.map(([svc, lvl, msg]) =>
      h('div', { class: 'lg-line ' + lvl }, h('span', { class: 'lg-svc', style: { color: SV[svc] ? SV[svc].c : 'inherit' } }, pad(SV[svc] ? SV[svc].l : svc, 15)), pad(lvl, 6), msg)));

    const TOOLS = [
      { k: 'impact', l: '📣 Impact', cost: 2, run: (c) => card('📣 Impact — who is hurt, how badly, since when?', sc.impact, c) },
      { k: 'changes', l: '🕒 What changed?', cost: 2, run: (c) => card('🕒 Changes in the last 3 hours (deploys · config · flags · infra · events)',
        h('ul', { class: 'plain-list' }, sc.changes.map(([t, w]) => h('li', null, h('b', null, t + ' '), h('span', { html: w })))), c) },
      { k: 'signals', l: '📊 Golden signals', cost: 3, run: (c) => {
        revealed = true; paint();
        const keys = Object.keys(POS).sort((a, b) => ['bad', 'warn', 'ok'].indexOf(statusOf(a, sc)) - ['bad', 'warn', 'ok'].indexOf(statusOf(b, sc)) || (sc.first[a] || 'z').localeCompare(sc.first[b] || 'z'));
        const cell = (v, bad, warn, txt) => h('td', { class: v >= bad ? 'v-bad' : v >= warn ? 'v-warn' : '' }, txt);
        card('📊 RED per service — rate · errors · duration (+ saturation)', h('div', null, h('div', { class: 'inc-scroll' }, h('table', { class: 'inc-table' },
          h('tr', null, ['service', 'req/s', 'errors', 'p99', 'saturation', 'red since'].map((t) => h('th', null, t))),
          keys.map((k) => { const [r, e, p, sat] = sc.m[k] || BASE[k]; const st = statusOf(k, sc); return h('tr', { class: st }, h('td', null, SV[k].e + ' ' + SV[k].l), h('td', null, r), cell(e, 5, 1, e + '%'), cell(p, 1500, 600, ms(p)), h('td', { class: 'wrap ' + (st === 'bad' && sc.st && sc.st[k] ? 'v-bad' : '') }, sat), h('td', { class: sc.first[k] ? 'v-bad' : '' }, sc.first[k] || '—')); }))),
          h('p', { class: 'small muted', html: 'Sorted by health, then by <b>who went red first</b>. The first one to turn red is your prime suspect; the ones that follow are usually victims.' })), c);
      } },
      { k: 'trace', l: '🧵 Open a failing trace', cost: 4, run: (c) => card(`🧵 Exemplar trace <code>${sc.tid.slice(0, 8)}…</code> (click a span)`, waterfall(sc.trace, { showHot: true }), c) },
      { k: 'logs', l: '📜 Logs for that trace_id', cost: 3, need: 'trace', run: (c) => card(`📜 <code>trace_id="${sc.tid.slice(0, 8)}…"</code> across all services`, logBox(sc.logs), c) },
      { k: 'infra', l: '🏗️ Pods & infra', cost: 3, run: (c) => card('🏗️ kubectl get pods / events · node, DB, cache and queue health', sc.infra, c) },
      { k: 'grep', l: '🔎 grep ERROR in all logs', cost: 12, run: (c) => {
        const mixed = NOISE.slice();
        sc.logs.forEach((l, i) => mixed.splice(3 + i * 3, 0, l));
        card('🔎 grep -i error across 12 services, last 30 min', h('div', null, h('p', { html: '<b>2,341 matching lines.</b> Here are the first 16. Which ones matter? Normal systems log errors all day (declined cards, bots, client bugs).' }), logBox(mixed.slice(0, 16)),
          h('p', { class: 'small muted', html: 'That cost 12 minutes. Logs are great at explaining <i>why</i> once you know <i>where</i> — and terrible at finding where.' })), c, 'warn');
      } },
    ];
    const toolBtns = TOOLS.map((t) => {
      const b = h('button', { class: 'btn', type: 'button', onclick: () => {
        if (solved) return;
        if (t.need && !used.has(t.need)) { card('🤔 Which trace_id?', 'You need an ID to search for first. Open a failing trace (or ask support for the <code>x-request-id</code> the user saw).', 0, 'warn'); return; }
        spend(t.k, t.cost); b.classList.add('used'); t.run(t.cost);
      } }, t.l, h('small', null, `${t.cost}m`));
      return b;
    });

    function inspect(k) {
      if (!sc || solved) return;
      sel = k; spend(null, 2); paint();
      const [r, e, p, sat] = sc.m[k] || BASE[k];
      const own = sc.logs.filter((l) => l[0] === k);
      card(`${SV[k].e} ${SV[k].l} — service dashboard`, h('div', null,
        h('p', { html: `<b>${r}</b> req/s · <b>${e}%</b> errors · p99 <b>${ms(p)}</b> · ${sat}${sc.first[k] ? ` · <b style="color:var(--bad)">red since ${sc.first[k]}</b>` : ''}` }),
        own.length ? logBox(own) : h('p', { class: 'small muted' }, 'No errors in its logs in the last 15 minutes — only routine INFO lines.')), 2);
    }

    function declare(key, btn) {
      if (solved) return;
      if (key !== sc.answer) {
        spend(null, 5); btn.classList.add('wrong'); btn.disabled = true;
        card('❌ Not the root cause (+5 min — you rolled back the wrong thing)', sc.wrong[key] || 'That one doesn’t explain when it started or why the first service went red.', 5, 'bad');
        return;
      }
      solved = true; revealed = true; paint();
      pager.classList.add('solved');
      const v = sc.verdict;
      const grade = minutes <= 15 ? '🏆 Senior-SRE speed.' : minutes <= 25 ? '👍 Solid — a few detours.' : '📚 Found it, slowly. Try the method order: impact → changes → signals → trace → logs.';
      card(`✅ Root cause found in ${minutes} min`, h('div', null,
        h('p', { html: '<b>What happened:</b> ' + v.cause }), h('p', { html: '<b>Stop the bleeding:</b> ' + v.mitigate }), h('p', { html: '<b>Fix for good:</b> ' + v.fix }),
        h('p', { class: 'small muted', html: grade + ' The textbook path (impact 2 + changes 2 + signals 3 + trace 4 + logs 3) takes 14 minutes.' })), 0, 'good');
    }

    function load(i) {
      sc = SCEN[i]; minutes = 0; used = new Set(); solved = false; revealed = false; sel = null;
      tMin.set('0 min'); tUsed.set('0'); feed.innerHTML = '';
      toolBtns.forEach((b) => b.classList.remove('used'));
      pager.className = 'inc-pager';
      pager.innerHTML = '';
      pager.append(h('span', { class: 'inc-bell' }, '📟'), h('div', null, h('div', { html: sc.page }), h('div', { class: 'small muted' }, `Started ${sc.since} · you are on call · find the root cause`)));
      const opts = sc.options.slice().sort(() => Math.random() - 0.5);
      answer.innerHTML = '';
      answer.append(h('div', { class: 'mini-title' }, '🎯 Declare the root cause (a wrong call costs 5 min)'),
        h('div', { class: 'w-row' }, opts.map(([k, l]) => { const b = h('button', { class: 'btn', type: 'button', onclick: () => declare(k, b) }, l); return b; })));
      paint();
    }

    root.append(
      h('div', { class: 'sim-controls' }, h('span', { class: 'small muted' }, 'Incident:'), kit.pills(SCEN.map((_, i) => [i, '#' + (i + 1)]), 0, (v) => load(+v)), tMin, tUsed),
      pager,
      h('div', { class: 'inc-tools' }, toolBtns),
      h('div', { class: 'inc-layout' },
        h('div', null, h('div', { class: 'inc-map-wrap' }, svg), h('p', { class: 'small muted', style: { margin: '6px 2px 0' } }, 'Click any service to open its dashboard (2 min). Colours appear once you check the golden signals.'), answer),
        feed));
    load(0);
  };

  // ------------------------------------------------------------------
  // Charts: who went red first · average vs p99 · where incident time goes
  // ------------------------------------------------------------------
  SD.widgets.incidentCharts = (root) => {
    const wrap = h('div');
    const note = h('div', { class: 'w-note', style: { marginTop: '10px' } });
    const T = []; for (let t = 0; t <= 30; t += 0.5) T.push(t);
    const wob = (t, k) => Math.sin(t * 1.7 + k) * 0.25 + Math.cos(t * 0.9 + k * 2) * 0.15;
    const ramp = (t, t0, peak, base) => {
      if (t < t0) return base;
      if (t < 22) return base + peak * Math.min(1, (t - t0) / 1.5);
      return base + peak * Math.max(0, 1 - (t - 22) / 2);
    };
    const legend = (items) => h('div', { class: 'w-row small', style: { gap: '14px', margin: '0 0 4px 4px' } }, items.map(([n, c]) => h('span', null, h('i', { style: { display: 'inline-block', width: '14px', height: '4px', borderRadius: '2px', background: c, verticalAlign: 'middle', marginRight: '6px' } }), n)));
    const withLegend = (cardEl, items) => { cardEl.insertBefore(legend(items), cardEl.querySelector('.chart-wrap')); return cardEl; };
    const markers = [{ x: 10, label: 'deploy v2.14', color: C.colors.accent }, { x: 15, label: 'page', color: C.colors.bad }, { x: 22, label: 'rollback', color: C.colors.good }];
    const views = {
      cascade: () => {
        const ser = [['inventory', 10, 34, SV.inv.c], ['order', 10.8, 27, SV.order.c], ['api-gateway', 11.6, 21, SV.gw.c], ['web-frontend', 12, 19, SV.web.c]];
        note.innerHTML = 'All four services turn red, so every dashboard screams. Hover the start of the incident: <b>inventory rises first</b> (minute 10, right after its deploy), and the others follow one hop at a time. <b>The first to go red is the suspect; the rest are echoes.</b> The rollback at minute 22 clears them all — proof it was the root.';
        return withLegend(C.card('Error rate % per service during the incident', C.line({
          w: 760, h: 280, x: { min: 0, max: 30, label: 'minutes', fmt: (v) => 'm' + v }, y: { min: 0, max: 40, label: 'errors %', fmt: (v) => v + '%' },
          series: ser.map(([name, t0, peak, color], k) => ({ name, color, points: T.map((t) => [t, Math.max(0, +(ramp(t, t0, peak, 0.3) + wob(t, k)).toFixed(1))]) })),
          vlines: markers, legend: false,
        })), ser.map(([n, , , c]) => [n, c]));
      },
      latency: () => {
        note.innerHTML = 'Same incident, latency view. The <b>average</b> barely moves (≈190 → 330 ms) because 90% of requests never touch the slow path. <b>p99</b> — the slowest 1% — jumps past 3 s and through the SLO line. Dashboards and alerts on averages would hide this incident entirely; use percentiles and error ratios.';
        return withLegend(C.card('Checkout latency: average vs p50 vs p99', C.line({
          w: 760, h: 280, x: { min: 0, max: 30, label: 'minutes', fmt: (v) => 'm' + v }, y: { min: 0, max: 3600, label: 'ms', fmt: (v) => (v >= 1000 ? v / 1000 + 's' : v + '') },
          series: [
            { name: 'p99', color: C.colors.bad, points: T.map((t) => [t, Math.round(ramp(t, 10, 2850, 420) + wob(t, 1) * 60)]) },
            { name: 'average', color: C.colors.accent, points: T.map((t) => [t, Math.round(ramp(t, 10, 140, 190) + wob(t, 2) * 8)]) },
            { name: 'p50', color: C.colors.good, points: T.map((t) => [t, Math.round(ramp(t, 10, 12, 125) + wob(t, 3) * 4)]) },
          ],
          hlines: [{ y: 1000, label: 'SLO: p99 < 1 s' }], vlines: markers, legend: false,
        })), [['p99', C.colors.bad], ['average', C.colors.accent], ['p50', C.colors.good]]);
      },
      time: () => {
        note.innerHTML = '<i>Illustrative numbers</i> for one incident in a 40-service system. Without correlated telemetry most of the time goes into <b>finding where</b> — people grep logs, guess, and page more teams. With service maps, traces and trace_id in every log line, “where” and “why” take minutes, and an alert on symptoms shortens detection.';
        return withLegend(C.card('Where the minutes of an outage go (illustrative)', C.bars({
          w: 760, h: 270, horizontal: true, labelWidth: 150, valueLabels: true, cats: ['Detect', 'Acknowledge', 'Find WHERE', 'Find WHY', 'Mitigate'],
          series: [{ name: '', color: C.colors.bad, values: [25, 10, 55, 35, 15] }, { name: '', color: C.colors.good, values: [3, 4, 6, 8, 5] }],
          y: { fmt: (v) => v + ' min' },
        })), [['logs only, no tracing', C.colors.bad], ['metrics + traces + correlated logs', C.colors.good]]);
      },
    };
    const draw = (k) => { wrap.innerHTML = ''; wrap.append(views[k]()); };
    root.append(h('div', { class: 'sim-controls' }, kit.pills([['cascade', '🔴 Who went red first?'], ['latency', '⏱ Average vs p99'], ['time', '⌛ Where the time goes']], 'cascade', draw)), wrap, note);
    draw('cascade');
  };

  // ------------------------------------------------------------------
  // Logs with and without a trace_id: filter, click an ID, see one request's story.
  // ------------------------------------------------------------------
  const LOGS = [
    ['31.102', 'gw', 'INFO', '7c2e9d41', 'POST /api/checkout user=u_481'],
    ['31.104', 'gw', 'INFO', 'a1f30b77', 'GET /api/products?page=2'],
    ['31.106', 'auth', 'INFO', '7c2e9d41', 'token ok user=u_481 scope=checkout'],
    ['31.109', 'cart', 'INFO', 'e93b5c02', 'GET /cart user=u_102'],
    ['31.111', 'order', 'INFO', '7c2e9d41', 'creating order ord_81723 items=3 total=59.90'],
    ['31.113', 'inv', 'INFO', 'a1f30b77', 'listing 20 products (cache hit)'],
    ['31.118', 'gw', 'INFO', 'b55d0e19', 'POST /api/checkout user=u_930'],
    ['31.120', 'inv', 'INFO', '7c2e9d41', 'reserved 3 items for ord_81723'],
    ['31.122', 'cart', 'WARN', 'e93b5c02', 'redis slow: GET cart:u_102 took 48ms'],
    ['31.125', 'order', 'INFO', 'b55d0e19', 'creating order ord_81724 items=1 total=12.00'],
    ['31.131', 'pay', 'INFO', '7c2e9d41', 'charging 59.90 EUR via psp attempt=1'],
    ['31.140', 'gw', 'INFO', 'a1f30b77', '200 GET /api/products 36ms'],
    ['31.141', 'gw', 'INFO', 'e93b5c02', '200 GET /api/cart 52ms'],
    ['31.150', 'pay', 'INFO', 'b55d0e19', 'charging 12.00 EUR via psp attempt=1'],
    ['31.262', 'pay', 'INFO', 'b55d0e19', 'charge ok psp_ref=ch_3PqA'],
    ['31.271', 'order', 'INFO', 'b55d0e19', 'order ord_81724 confirmed'],
    ['31.275', 'gw', 'INFO', 'b55d0e19', '201 POST /api/checkout 157ms'],
    ['39.133', 'pay', 'WARN', '7c2e9d41', 'psp timeout after 8000ms, retrying attempt=2'],
    ['39.140', 'notify', 'INFO', 'b55d0e19', 'sent confirmation for ord_81724'],
    ['47.136', 'pay', 'WARN', '7c2e9d41', 'psp timeout after 8000ms, retrying attempt=3'],
    ['55.139', 'pay', 'ERROR', '7c2e9d41', 'psp timeout after 8000ms attempt=3/3, giving up'],
    ['55.141', 'order', 'ERROR', '7c2e9d41', 'payment failed for ord_81723: 502 UpstreamTimeout, releasing reservation'],
    ['55.150', 'inv', 'INFO', '7c2e9d41', 'released 3 items for ord_81723'],
    ['55.152', 'gw', 'ERROR', '7c2e9d41', '500 POST /api/checkout 24.05s'],
  ];
  SD.widgets.logCorrelate = (root) => {
    let structured = true, q = '';
    const input = h('input', { type: 'search', placeholder: 'filter… e.g. ERROR, ord_81723, 7c2e9d41', oninput: () => { q = input.value.trim(); draw(); } });
    const box = h('div', { class: 'lg' });
    const count = h('span', { class: 'small muted' });
    const note = h('div', { class: 'w-note', style: { marginTop: '10px' } });
    const setQ = (v) => { q = v; input.value = v; draw(); };
    function draw() {
      box.innerHTML = '';
      const rows = LOGS.filter((l) => !q || (structured ? l.join(' ') : [l[0], l[1], l[2], l[4]].join(' ')).toLowerCase().includes(q.toLowerCase()));
      rows.forEach(([t, svc, lvl, tid, msg]) => box.append(h('div', { class: 'lg-line ' + lvl + (q && tid === q ? ' hit' : '') },
        '14:07:' + t + ' ', h('span', { class: 'lg-svc', style: { color: SV[svc].c } }, pad(SV[svc].l, 13)), pad(lvl, 6),
        structured ? h('span', { class: 'lg-tid', title: 'show only this request', onclick: () => setQ(tid) }, 'trace=' + tid) : null, structured ? ' ' : '', msg)));
      count.textContent = `showing ${rows.length} of ${LOGS.length} lines (a real system: ~40,000 lines per minute)`;
      const traced = structured && /^[0-9a-f]{8}$/.test(q);
      note.className = 'w-note ' + (traced ? 'good' : structured ? '' : 'warn');
      note.innerHTML = traced ? `One request, start to finish, across ${new Set(rows.map((r) => r[1])).size} services: the user’s checkout, the order, the reservation, three payment attempts timing out, the rollback and the 500. <b>That is the whole incident story in ${rows.length} lines.</b>`
        : structured ? 'Four requests are interleaved. Find the ERROR, then <b>click its trace id</b> to see everything that one request did, in every service.'
          : 'No trace id: you can still find the ERROR lines, but which “creating order” and which “charging” belong to them? Here you can guess from order ids; at 400 requests per second, timestamps alone are hopeless.';
    }
    root.append(h('div', { class: 'lg-meta' }, input, kit.btn('level ERROR', () => setQ('ERROR')), kit.btn('clear', () => setQ('')),
      kit.toggle('Structured logs with trace_id', (v) => { structured = v; if (!v && /^[0-9a-f]{8}$/.test(q)) setQ(''); else draw(); }, true)), count, box, note);
    draw();
  };
})(window.SD);
