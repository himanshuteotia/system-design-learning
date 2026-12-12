// Azure playgrounds, part 4 (data → operate): storage-tier cost, partition heat, queue smoothing,
// DORA metrics, OIDC subject matcher, release traffic shapes, alert threshold, defence layers,
// cost levers, RPO/RTO timeline, nines chart.
(function (SD) {
  'use strict';
  const { h, kit, chart } = SD;
  const W = SD.widgets;
  const col = chart.colors;

  // ------------------------------------------------------------------
  // Storage tiers: storage price vs read price crossover
  // ------------------------------------------------------------------
  W['storage-tiers'] = (root) => {
    let gb = 1000;
    const box = h('div'), note = h('div', { class: 'w-note' });
    root.append(h('div', { class: 'sim-controls' }, kit.slider('Data stored', 100, 10000, 100, gb, (v) => { gb = v; draw(); }, (v) => v + ' GB')), box, note);
    // $/GB-month storage, $/GB read (shape-only numbers)
    const T = { Hot: [0.018, 0.0, col.bad], Cool: [0.01, 0.01, col.warn], Cold: [0.0036, 0.03, col.sky], Archive: [0.002, 0.02 + 0.1, col.accent] };
    function draw() {
      const xs = [0, 0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3];
      const series = Object.entries(T).map(([n, [st, rd, c]]) => ({ name: n, color: c, points: xs.map((f) => [f, Math.round(gb * st + gb * f * rd)]) }));
      box.innerHTML = '';
      box.append(chart.card(`Monthly cost of ${gb.toLocaleString()} GB vs how much of it you read each month`, chart.line({
        h: 250, x: { min: 0, max: 3, fmt: (v) => v * 100 + '%', label: '% of the data read per month', ticks: 6 }, y: { min: 0, fmt: (v) => '$' + v },
        series,
      })));
      note.innerHTML = 'Colder tiers charge <b>less to keep</b> and <b>more to touch</b>. Hover: at low read rates Cool/Cold win; read everything monthly and Hot is cheapest. Archive adds hours of rehydration and a 180-day minimum. Lifecycle rules move data down the tiers by age automatically.';
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Cosmos DB partition heat: key choice decides hot partitions
  // ------------------------------------------------------------------
  W.partition = (root) => {
    let key = 'country';
    const box = h('div', { class: 'heat' }), note = h('div', { class: 'w-note', style: { marginTop: '10px' } });
    root.append(h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'Partition key'), kit.pills([['country', '/country'], ['date', '/orderDate'], ['customer', '/customerId'], ['order', '/orderId']], key, (v) => { key = v; draw(); })), box, note);
    function draw() {
      const n = 40;
      let loads;
      if (key === 'country') loads = Array.from({ length: n }, (_, i) => (i < 3 ? [92, 70, 55][i] : i < 10 ? 12 : 1));
      else if (key === 'date') loads = Array.from({ length: n }, (_, i) => (i === n - 1 ? 100 : i === n - 2 ? 8 : 1));
      else if (key === 'customer') loads = Array.from({ length: n }, (_, i) => 20 + Math.round(18 * Math.abs(Math.sin(i * 2.3))));
      else loads = Array.from({ length: n }, (_, i) => 24 + Math.round(6 * Math.abs(Math.sin(i * 1.7))));
      const max = Math.max(...loads), avg = loads.reduce((a, b) => a + b, 0) / n;
      box.innerHTML = '';
      loads.forEach((l) => box.append(h('div', { class: 'heat-cell', style: { '--p': String(100 - l) } }, l + '%')));
      const hot = loads.filter((l) => l >= 90).length;
      note.className = 'w-note ' + (hot ? 'bad' : max > 60 ? 'warn' : 'good');
      note.innerHTML = {
        country: `❌ A few countries get most of the orders: <b>${hot} hot partition${hot > 1 ? 's' : ''}</b> at the limit while 30 sit nearly idle. Cosmos DB throttles the hot ones (HTTP 429) even though you pay for all 40 — low cardinality, uneven use.`,
        date: `❌ Everyone writes <b>today</b>. One partition takes all the writes — the classic “time-based key” hot spot. Fine for reads of history, terrible for ingestion.`,
        customer: `✅ Thousands of customers, each with a modest share: load spreads evenly (max ${max}%, avg ${Math.round(avg)}%). Queries by customer stay inside one partition — fast and cheap.`,
        order: `✅ Perfectly even — but every query that isn’t “by order id” now fans out across <b>all</b> partitions (expensive). A key must balance <i>spread</i> with your <i>read patterns</i>.`,
      }[key];
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Queue smoothing: bursts in, steady work out
  // ------------------------------------------------------------------
  W['queue-smooth'] = (root) => {
    let workers = 2, queue = true;
    const box = h('div'), note = h('div', { class: 'w-note' });
    root.append(h('div', { class: 'sim-controls' }, kit.toggle('Put a queue between API and workers', (v) => { queue = v; draw(); }, true), kit.slider('Workers', 1, 6, 1, workers, (v) => { workers = v; draw(); })), box, note);
    function draw() {
      const cap = workers * 40; // jobs per minute per worker pool
      const inRate = Array.from({ length: 31 }, (_, t) => [t, t >= 8 && t < 12 ? 300 : t >= 20 && t < 22 ? 220 : 40]);
      let depth = 0, dropped = 0;
      const depthPts = [], doneRate = [];
      inRate.forEach(([t, r]) => {
        if (queue) { depth += r; const done = Math.min(cap, depth); depth -= done; doneRate.push([t, done]); depthPts.push([t, depth]); }
        else { const done = Math.min(cap, r); dropped += r - done; doneRate.push([t, done]); depthPts.push([t, 0]); }
      });
      box.innerHTML = '';
      box.append(h('div', { class: 'chart-grid-2' },
        chart.card('Jobs arriving vs jobs processed (per minute)', chart.line({
          h: 230, x: { min: 0, max: 30, fmt: (v) => v + 'm', ticks: 6 }, y: { min: 0, max: 320, fmt: (v) => v },
          series: [{ name: 'arriving', color: col.accent, points: inRate, step: true, area: true }, { name: 'processed', color: col.good, points: doneRate, step: true, width: 3 }],
          hlines: [{ y: cap, label: `worker capacity (${workers}×40)`, color: col.warn }],
        })),
        chart.card(queue ? 'Queue depth (jobs waiting)' : 'Queue depth — no queue, nothing can wait', chart.line({
          h: 230, x: { min: 0, max: 30, fmt: (v) => v + 'm', ticks: 6 }, y: { min: 0, max: Math.max(100, ...depthPts.map((p) => p[1])) * 1.1, fmt: (v) => v },
          series: [{ name: 'waiting', color: col.purple, points: depthPts, area: true }],
        }))));
      const lag = Math.round(Math.max(...depthPts.map((p) => p[1])) / cap);
      note.className = 'w-note ' + (queue ? (lag > 6 ? 'warn' : 'good') : 'bad');
      note.innerHTML = queue
        ? `✅ Nothing is lost: bursts pile up in the queue and ${workers} worker${workers > 1 ? 's' : ''} drain it at a steady ${cap}/min. Peak backlog ≈ <b>${lag} minutes</b> of waiting — acceptable for emails and thumbnails, not for a checkout response. Add workers (or autoscale on queue length) to cut the lag.`
        : `❌ Without a queue the API calls workers directly. Anything over ${cap}/min during the burst <b>fails or times out</b> — <b>${dropped} jobs dropped</b> — and a worker crash takes the request down with it.`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // DORA: what good delivery looks like
  // ------------------------------------------------------------------
  W.dora = (root) => {
    const metrics = [
      ['Deployment frequency', ['Multiple per day', 'Weekly–monthly', 'Monthly–every 6 months'], 'How often code reaches production.'],
      ['Lead time for changes', ['< 1 day', '1 week – 1 month', '1 – 6 months'], 'Commit → running in production.'],
      ['Change failure rate', ['~5%', '~10–15%', '> 30%'], 'Deployments that cause an incident or rollback.'],
      ['Time to restore', ['< 1 hour', '< 1 day', '1 week – 1 month'], 'How fast you recover from a failed change.'],
    ];
    let lvl = 0;
    const box = h('div');
    root.append(h('div', { class: 'sim-controls' }, kit.pills([[0, '🏆 Elite / high'], [1, '🙂 Medium'], [2, '🐢 Low']], lvl, (v) => { lvl = +v; draw(); })), box);
    function draw() {
      box.innerHTML = '';
      box.append(h('table', { class: 'cmp-table', style: { background: 'var(--surface)', borderRadius: '10px' } },
        h('tr', null, h('th', null, 'DORA metric'), h('th', null, 'Typical value'), h('th', null, 'Meaning')),
        metrics.map(([m, vals, why]) => h('tr', null, h('td', null, h('b', null, m)), h('td', { style: { color: ['var(--good)', 'var(--warn)', 'var(--bad)'][lvl], fontWeight: 800 } }, vals[lvl]), h('td', { class: 'muted' }, why)))),
        h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Small, frequent, automated releases improve all four at once: fewer changes per release means less risk, faster diagnosis and quicker rollback. (Source: DORA State of DevOps research — bands are approximate.)'));
    }
    draw();
  };

  // ------------------------------------------------------------------
  // OIDC subject matcher: what GitHub puts in the token vs what Entra trusts
  // ------------------------------------------------------------------
  W.oidc = (root) => {
    const CTX = { main: ['push to main', 'repo:contoso/shop:ref:refs/heads/main'], env: ['job with environment: production', 'repo:contoso/shop:environment:production'], pr: ['pull request', 'repo:contoso/shop:pull_request'], feature: ['push to feature/x', 'repo:contoso/shop:ref:refs/heads/feature/x'], fork: ['PR from a fork', 'repo:evil/shop-fork:pull_request'] };
    const FIC = [['gh-main', 'repo:contoso/shop:ref:refs/heads/main'], ['gh-prod', 'repo:contoso/shop:environment:production']];
    let ctx = 'env';
    const jwt = h('div', { class: 'jwt' }), list = h('div', { class: 'fic-list' }), note = h('div', { class: 'w-note', style: { marginTop: '10px' } });
    root.append(h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'Workflow runs as'), kit.pills(Object.entries(CTX).map(([k, v]) => [k, v[0]]), ctx, (v) => { ctx = v; draw(); })),
      h('div', { class: 'grid grid-2' }, h('div', null, h('div', { class: 'mini-title' }, 'Token GitHub issues (claims)'), jwt), h('div', null, h('div', { class: 'mini-title' }, 'Federated credentials on the Entra app'), list)), note);
    function draw() {
      const [, sub] = CTX[ctx];
      const repo = sub.split(':')[1];
      jwt.innerHTML = `{\n  <span class="k">"iss"</span>: "https://token.actions.githubusercontent.com",\n  <span class="k">"aud"</span>: "api://AzureADTokenExchange",\n  <span class="k">"sub"</span>: "<span class="hl">${sub}</span>",\n  <span class="k">"repository"</span>: "${repo}",\n  <span class="k">"exp"</span>: "${new Date(Date.now() + 300000).toISOString().slice(11, 19)} (5 minutes from now)"\n}`;
      list.innerHTML = '';
      const hit = FIC.find(([, s]) => s === sub);
      FIC.forEach(([n, s]) => list.append(h('div', { class: 'fic ' + (s === sub ? 'match' : 'miss') }, h('span', null, s === sub ? '✅' : '·'), h('b', null, n), h('span', { class: 'muted' }, s))));
      note.className = 'w-note ' + (hit ? 'good' : 'bad');
      note.innerHTML = hit ? `✅ <b>sub</b> matches credential <b>${hit[0]}</b> exactly, so Entra ID issues an Azure token for the app’s roles. Nothing was stored in GitHub.`
        : `❌ No credential has this exact subject → <code>AADSTS70021: No matching federated identity record found</code>. ${ctx === 'fork' ? 'Good — a fork can never get your Azure token.' : ctx === 'pr' ? 'PRs run Build only; if a PR needs Azure, add a credential with the pull_request subject (read-only role).' : 'Either add a credential for this subject, or run the deploy from a branch/environment you trust.'}`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Release shapes: % of users on the new version over time; bug impact
  // ------------------------------------------------------------------
  W['release-shapes'] = (root) => {
    let strat = 'canary', bugAt = 12;
    const box = h('div'), note = h('div', { class: 'w-note' });
    root.append(h('div', { class: 'sim-controls' }, kit.pills([['bluegreen', '🔁 Blue-green / swap'], ['canary', '🐤 Canary'], ['rolling', '🎢 Rolling'], ['flag', '🚩 Feature flag']], strat, (v) => { strat = v; draw(); }),
      kit.slider('Bug noticed at minute', 2, 40, 1, bugAt, (v) => { bugAt = v; draw(); })), box, note);
    function draw() {
      const shape = { bluegreen: (t) => (t < 10 ? 0 : 100), canary: (t) => (t < 5 ? 0 : t < 15 ? 5 : t < 25 ? 25 : t < 35 ? 50 : 100), rolling: (t) => Math.min(100, Math.max(0, (t - 5) * 5)), flag: (t) => (t < 8 ? 0 : t < 20 ? 2 : t < 30 ? 20 : 100) }[strat];
      const rb = { bluegreen: 1, canary: 1, rolling: 8, flag: 0.5 }[strat];
      const pts = [], exposed = [];
      let sum = 0;
      for (let t = 0; t <= 45; t++) {
        let v = shape(t);
        if (t > bugAt) v = Math.max(0, shape(bugAt) * (1 - (t - bugAt) / rb));
        pts.push([t, Math.round(v)]);
        if (t <= bugAt || v > 0) sum += v;
      }
      box.innerHTML = '';
      box.append(chart.card('% of users on the NEW version', chart.line({
        h: 240, x: { min: 0, max: 45, fmt: (v) => v + 'm', label: 'minutes after the release starts', ticks: 9 }, y: { min: 0, max: 100, fmt: (v) => v + '%' },
        series: [{ name: 'on v2', color: col.accent, points: pts, area: true, step: strat !== 'rolling' }],
        vlines: [{ x: bugAt, label: '🐞 bug noticed', color: col.bad }],
      })));
      const hitPct = shape(bugAt);
      note.className = 'w-note ' + (hitPct >= 100 ? 'bad' : hitPct > 20 ? 'warn' : 'good');
      note.innerHTML = `When the bug is noticed, <b>${hitPct}% of users</b> are on v2. Rollback takes ~<b>${rb} min</b> (${{ bluegreen: 'one swap back', canary: 'set the weight to 0', rolling: 'roll the batches back one by one', flag: 'flip the flag off — no deploy at all' }[strat]}). ` +
        { bluegreen: 'Everyone moves at once — fastest to ship and to undo, but the blast radius is 100% the moment you swap.', canary: 'Only a slice is exposed while you watch error rates; promote step by step. Needs per-version metrics to be worth it.', rolling: 'Capacity-friendly, but both versions coexist for a while and undoing it is as slow as doing it.', flag: 'Code is already deployed everywhere, switched off. Release = flip; rollback = flip. The deploy and the release are different events.' }[strat];
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Alert threshold: static vs dynamic; firing & resolving
  // ------------------------------------------------------------------
  W['alert-tune'] = (root) => {
    let thr = 2, win = 5, dyn = false;
    const box = h('div'), note = h('div', { class: 'w-note' });
    // 3 hours of error rate: noisy baseline ~0.8%, a blip at 40, a real incident 100–130
    const data = Array.from({ length: 181 }, (_, m) => { let v = 0.8 + 0.6 * Math.abs(Math.sin(m / 7)) + (m % 13 === 0 ? 1.2 : 0); if (m === 40) v = 4.5; if (m >= 100 && m <= 130) v = 6 + 2 * Math.sin((m - 100) / 5); return [m, Math.round(v * 100) / 100]; });
    root.append(h('div', { class: 'sim-controls' }, kit.slider('Threshold: 5xx rate above', 1, 8, 0.5, thr, (v) => { thr = v; draw(); }, (v) => v + '%'), kit.slider('…for at least (window)', 1, 15, 1, win, (v) => { win = v; draw(); }, (v) => v + ' min'), kit.toggle('Dynamic threshold (learns the baseline)', (v) => { dyn = v; draw(); })), box, note);
    function draw() {
      const base = data.map(([m]) => [m, dyn ? 0.8 + 0.6 * Math.abs(Math.sin(m / 7)) + 1.4 : thr]);
      let run = 0, firing = false, fires = [], resolves = [];
      data.forEach(([m, v], i) => {
        const over = v > base[i][1];
        run = over ? run + 1 : 0;
        if (!firing && run >= win) { firing = true; fires.push(m); }
        if (firing && !over) { firing = false; resolves.push(m); }
      });
      box.innerHTML = '';
      box.append(chart.card('HTTP 5xx rate over 3 hours — when does the alert fire?', chart.line({
        h: 250, x: { min: 0, max: 180, fmt: (v) => v + 'm', ticks: 6 }, y: { min: 0, max: 9, fmt: (v) => v + '%' },
        series: [{ name: '5xx %', color: col.accent, points: data, area: true, width: 1.6 }, { name: dyn ? 'dynamic threshold' : 'threshold', color: col.bad, points: base, dashed: true }],
        vlines: fires.map((m) => ({ x: m, label: '🚨 fires', color: col.bad })).concat(resolves.map((m) => ({ x: m, label: 'resolved', color: col.good }))),
      })));
      const falseAlarm = fires.some((m) => m < 90);
      const caught = fires.some((m) => m >= 100 && m <= 130);
      const delay = caught ? fires.find((m) => m >= 100) - 100 : null;
      note.className = 'w-note ' + (!caught ? 'bad' : falseAlarm ? 'warn' : 'good');
      note.innerHTML = (!caught ? `❌ The real incident at 100–130 min <b>never fires</b> — threshold too high or window too long.` : `✅ Incident caught after <b>${delay} min</b>.`) +
        (falseAlarm ? ` ⚠️ But it also fired on the ${fires.filter((m) => m < 90).length === 1 ? 'one-minute blip at 40 min' : 'normal noise'} — a false alarm that trains people to ignore it. Raise the threshold or lengthen the window.` : ' No false alarms.') +
        ` <br><span class="muted small">Trade-off: a longer window means fewer false alarms but a slower page. Dynamic thresholds follow the normal pattern, so a steady 1.5% doesn’t page you but a sudden 6% does.</span>`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Defence in depth: which layer stops which attack?
  // ------------------------------------------------------------------
  W.onion = (root) => {
    const layers = [['🪪', 'Identity: MFA, Conditional Access, PIM'], ['🌐', 'Network: private endpoints, NSG, WAF, no public IPs'], ['🧱', 'Workload: patched, scanned images, least-privilege identities'], ['🔐', 'Data: encryption, Key Vault, soft delete, immutable backups'], ['🔭', 'Detection: Defender, Sentinel, alerts, runbooks']];
    const attacks = {
      phish: { n: '🎣 Phished developer password', stop: 0, why: 'The password is correct but MFA / Conditional Access blocks the sign-in from an unknown device. Without MFA this attack walks straight in.' },
      blob: { n: '🧺 Attacker scans for public storage', stop: 1, why: 'Anonymous access is disabled and the account only answers on a private endpoint — the scanner finds nothing.' },
      sqli: { n: '💉 SQL injection on the web app', stop: 1, why: 'The WAF’s managed rules block the payload before it reaches the app. If it got through, a least-privilege database identity (workload layer) limits the damage.' },
      zero: { n: '🐛 Zero-day in a library you use', stop: 2, why: 'Image/dependency scanning flags the CVE and the app runs with a managed identity holding only the roles it needs — the exploit can’t reach other resources.' },
      ransom: { n: '🔒 Ransomware encrypts a storage account', stop: 3, why: 'Soft delete, versioning and immutable backups mean you restore yesterday’s data; the attack costs time, not the business.' },
      insider: { n: '🕵️ Admin exfiltrates data at 3 a.m.', stop: 4, why: 'Identity, network and data layers all allowed it — they should, it’s an admin. Defender’s anomaly detection and Sentinel alert on the unusual volume and time; the runbook revokes sessions.' },
    };
    let cur = 'phish';
    const ring = h('div', { class: 'onion' }), note = h('div', { class: 'w-note', style: { marginTop: '10px' } });
    root.append(h('div', { class: 'sim-controls' }, kit.pills(Object.entries(attacks).map(([k, a]) => [k, a.n]), cur, (v) => { cur = v; play(); })), ring, note);
    async function play() {
      const alive = SD.alive();
      const a = attacks[cur];
      ring.innerHTML = '';
      const rows = layers.map(([e, n]) => h('div', { class: 'onion-ring todo' }, h('span', null, e), h('b', null, n), h('span', { class: 'st' }, '')));
      ring.append(...rows);
      note.className = 'w-note'; note.innerHTML = 'Attack in progress…';
      for (let i = 0; i <= a.stop; i++) {
        await SD.sleep(420);
        if (!alive()) return;
        const r = rows[i];
        r.classList.remove('todo');
        if (i < a.stop) { r.classList.add('pass'); r.querySelector('.st').textContent = '→ passed'; }
        else { r.classList.add('stop'); r.querySelector('.st').textContent = '🛑 stopped here'; }
      }
      note.className = 'w-note good';
      note.innerHTML = `<b>${a.n}</b> — ${a.why}` + (a.stop > 0 ? ` <br><span class="muted small">It got through ${a.stop} layer${a.stop > 1 ? 's' : ''} first. Remove any one layer and a different attack gets further — that’s why they stack.</span>` : '');
    }
    play();
  };

  // ------------------------------------------------------------------
  // Cost levers: hours, commitment, spot — 12 months of a VM
  // ------------------------------------------------------------------
  W['cost-levers'] = (root) => {
    let hrs = 24, model = 'payg';
    const box = h('div'), note = h('div', { class: 'w-note' });
    root.append(h('div', { class: 'sim-controls' }, kit.slider('Hours running per day', 4, 24, 1, hrs, (v) => { hrs = v; draw(); }, (v) => v + 'h'), kit.pills([['payg', 'Pay-as-you-go'], ['res1', '1-year reservation'], ['res3', '3-year reservation'], ['spot', 'Spot']], model, (v) => { model = v; draw(); })), box, note);
    function draw() {
      const rate = 0.2; // $/hour list price (shape only)
      const mult = { payg: 1, res1: 0.62, res3: 0.4, spot: 0.25 }[model];
      const monthly = (hh, mm) => Math.round(hh * 30 * rate * mm);
      const months = Array.from({ length: 13 }, (_, i) => i);
      const cum = (hh, mm, fixed) => months.map((m) => [m, fixed ? monthly(24, mm) * m : monthly(hh, mm) * m]);
      const series = [
        { name: 'pay-as-you-go 24/7', color: col.bad, points: cum(24, 1), dashed: true },
        { name: 'your choice', color: col.good, points: cum(hrs, mult, model.startsWith('res')), width: 3.5 },
      ];
      box.innerHTML = '';
      box.append(chart.card('Cumulative cost of one VM over a year (illustrative)', chart.line({ h: 250, x: { min: 0, max: 12, fmt: (v) => 'M' + v, ticks: 6 }, y: { min: 0, fmt: (v) => '$' + v }, series })));
      const yours = series[1].points[12][1], base = series[0].points[12][1];
      note.className = 'w-note ' + (yours < base * 0.6 ? 'good' : 'warn');
      note.innerHTML = `Year total: <b>$${yours}</b> vs $${base} for a 24/7 pay-as-you-go VM (<b>${Math.round(100 - (100 * yours) / base)}% less</b>). ` +
        { payg: hrs < 24 ? 'Turning it off outside working hours is the simplest lever — no commitment, no risk.' : 'The baseline: full price, full flexibility.',
          res1: 'A reservation bills the <b>whole</b> year whether the VM runs or not — the hours slider no longer matters. Only commit to steady workloads.',
          res3: 'Deepest discount, longest lock-in. Great for a database that will run for years; wrong for something you might re-architect next quarter.',
          spot: 'Cheapest by far, but Azure can evict it with 30 seconds’ notice when capacity is needed. Only for interruptible work.' }[model];
    }
    draw();
  };

  // ------------------------------------------------------------------
  // RPO / RTO timeline
  // ------------------------------------------------------------------
  W.rpo = (root) => {
    let rpo = 60, rto = 240;
    const bar = h('div', { class: 'timeline-bar' }), note = h('div', { class: 'w-note' });
    const RPO = [[1440, 'daily backup'], [240, '4-hourly backup'], [60, 'hourly backup'], [5, 'async geo-replication'], [0, 'sync zone replication']];
    const RTO = [[1440, 'rebuild by hand'], [240, 'restore from backup'], [30, 'IaC rebuild + restore'], [5, 'warm standby failover'], [1, 'active-active']];
    root.append(h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'Data protection'), kit.pills(RPO.map(([v, l]) => [v, l]), rpo, (v) => { rpo = +v; draw(); })),
      h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'Recovery plan'), kit.pills(RTO.map(([v, l]) => [v, l]), rto, (v) => { rto = +v; draw(); })), bar, note);
    const fmt = (m) => (m >= 1440 ? m / 1440 + ' day' + (m >= 2880 ? 's' : '') : m >= 60 ? m / 60 + ' h' : m + ' min');
    function draw() {
      const total = Math.max(rpo + rto, 60) * 1.3;
      const x = (m) => (100 * m) / total;
      const lostW = Math.max(x(rpo), rpo ? 3 : 0), downW = Math.max(x(rto), 3);
      const start = 50 - x(rpo + rto) / 2;
      bar.innerHTML = '';
      bar.append(
        h('div', { class: 'tl-seg', style: { left: start + '%', width: lostW + '%', background: 'var(--bad)' } }, rpo ? `data lost: ${fmt(rpo)}` : ''),
        h('div', { class: 'tl-mark', style: { left: start + lostW + '%' } }, h('span', null, '💥 disaster')),
        h('div', { class: 'tl-seg', style: { left: start + lostW + '%', width: downW + '%', background: 'var(--warn)' } }, `down: ${fmt(rto)}`),
        h('div', { class: 'tl-mark', style: { left: start + lostW + downW + '%', background: 'var(--good)' } }, h('span', null, '✅ back')));
      note.innerHTML = `<b>RPO ${rpo ? '≈ ' + fmt(rpo) : '≈ 0'}</b> — everything written after the last copy is gone. <b>RTO ≈ ${fmt(rto)}</b> — how long users wait. ` +
        (rpo >= 1440 ? 'A daily backup can lose a whole day of orders. ' : rpo <= 5 ? 'Replication keeps loss to minutes or less — but replicates mistakes and ransomware too, so keep backups as well. ' : '') +
        (rto >= 1440 ? 'Rebuilding by hand means days of outage; this is why Infrastructure as Code is a reliability feature, not just a convenience.' : rto <= 5 ? 'Standby capacity costs money every month for a day you hope never comes — justify it with business impact per hour.' : '');
    }
    draw();
  };

  // ------------------------------------------------------------------
  // The nines: downtime allowed per month
  // ------------------------------------------------------------------
  W.nines = (root) => {
    const slas = [['99%', 1], ['99.9%', 0.1], ['99.95%', 0.05], ['99.99%', 0.01], ['99.999%', 0.001]];
    const mins = slas.map(([, p]) => Math.round((p / 100) * 30 * 24 * 60 * 10) / 10);
    root.append(chart.card('Downtime allowed per month at each SLA', chart.bars({
      h: 230, cats: slas.map((x) => x[0]), horizontal: true, labelWidth: 70, valueLabels: true, y: { min: 0, fmt: (v) => (v >= 60 ? (v / 60).toFixed(1) + ' h' : v + ' min') },
      series: [{ name: 'minutes', values: mins, colors: [col.bad, col.warn, col.warn, col.good, col.good] }],
    }), 'Each extra nine cuts allowed downtime by 10× — and roughly multiplies cost and complexity. A single VM promises ~99.9%; zone-redundant PaaS ~99.99%; five nines needs multi-region active-active and a team to run it.'));
  };
})(window.SD);
