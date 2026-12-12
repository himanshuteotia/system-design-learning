// Azure playgrounds, part 3 (foundations → networking): elasticity chart, budget burn, tools race,
// naming builder, RBAC effective-permissions calculator, autoscale chart, cold-start & cost crossover,
// CIDR planner, peering transitivity, global latency.
(function (SD) {
  'use strict';
  const { h, kit, chart } = SD;
  const W = SD.widgets;
  const col = chart.colors;
  const hours = (n) => Array.from({ length: n + 1 }, (_, i) => i);
  // a day of traffic: quiet at night, busy afternoon, a spike
  const dayTraffic = (hh, peak = 1) => {
    const base = 0.25 + 0.75 * Math.exp(-Math.pow((hh - 14) / 4.2, 2));
    return base * peak * (hh > 19.5 && hh < 20.5 ? 1.5 : 1);
  };

  // ------------------------------------------------------------------
  // Elasticity: buy for the peak vs scale with demand
  // ------------------------------------------------------------------
  W.elastic = (root) => {
    let peak = 3, mode = 'fixed';
    const note = h('div', { class: 'w-note' });
    const box = h('div');
    root.append(h('div', { class: 'sim-controls' },
      kit.pills([['fixed', '🏢 Own servers (sized for the peak)'], ['cloud', '☁️ Cloud (pay for what runs)']], mode, (v) => { mode = v; draw(); }),
      kit.slider('Peak vs average', 2, 8, 1, peak, (v) => { peak = v; draw(); }, (v) => v + '×')), box, note);
    function draw() {
      const xs = hours(24).flatMap((hh) => [hh, hh + 0.5]).filter((x) => x <= 24);
      const demand = xs.map((x) => [x, Math.round(dayTraffic(x, peak) * 100) / 100]);
      const maxD = Math.max(...demand.map((p) => p[1]));
      const fixed = demand.map(([x]) => [x, maxD]);
      const cloud = demand.map(([x, y]) => [x, Math.ceil(y + 0.15)]);
      const area = (pts) => pts.reduce((a, p, i) => (i ? a + (p[1] + pts[i - 1][1]) / 2 * (p[0] - pts[i - 1][0]) : 0), 0);
      const used = area(demand), paidFixed = area(fixed), paidCloud = area(cloud);
      box.innerHTML = '';
      box.append(chart.card('Capacity you pay for vs capacity you use (one day)', chart.line({
        h: 250, x: { min: 0, max: 24, fmt: (v) => v + 'h', label: 'time of day', ticks: 8 }, y: { min: 0, max: Math.max(maxD, 1) * 1.15, fmt: (v) => v.toFixed(1), label: 'servers' },
        series: [
          { name: 'demand', color: col.accent, points: demand, area: true },
          mode === 'fixed' ? { name: 'paid for (fixed)', color: col.bad, points: fixed, dashed: true } : { name: 'paid for (autoscale)', color: col.good, points: cloud, step: true },
        ],
      })));
      const waste = mode === 'fixed' ? paidFixed - used : paidCloud - used;
      const pct = Math.round((100 * waste) / (mode === 'fixed' ? paidFixed : paidCloud));
      note.className = 'w-note ' + (mode === 'fixed' ? 'warn' : 'good');
      note.innerHTML = mode === 'fixed'
        ? `You bought <b>${maxD.toFixed(1)} servers’ worth</b> to survive the ${peak}× peak, but on average only <b>${(used / 24).toFixed(2)}</b> are busy. <b>${pct}% of what you paid for sat idle</b> — and a bigger peak than planned still takes you down.`
        : `Autoscale adds servers as demand rises and removes them after. Idle capacity drops to about <b>${pct}%</b> (the headroom you keep so scaling isn’t late). The sharper the peak, the bigger the win — that’s <b>elasticity</b>.`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Budget burn: cumulative spend vs budget, alert thresholds
  // ------------------------------------------------------------------
  W.budget = (root) => {
    let daily = 8, budget = 300, oops = false;
    const note = h('div', { class: 'w-note' });
    const box = h('div');
    root.append(h('div', { class: 'sim-controls' },
      kit.slider('Normal spend per day', 2, 20, 1, daily, (v) => { daily = v; draw(); }, (v) => '$' + v),
      kit.slider('Monthly budget', 100, 600, 50, budget, (v) => { budget = v; draw(); }, (v) => '$' + v),
      kit.toggle('😬 Someone leaves a big VM running from day 12', (v) => { oops = v; draw(); })), box, note);
    function draw() {
      let sum = 0;
      const pts = [[0, 0]];
      const alerts = {};
      for (let d = 1; d <= 30; d++) {
        sum += daily + (oops && d >= 12 ? 22 : 0);
        pts.push([d, Math.round(sum)]);
        [50, 80, 100].forEach((p) => { if (!alerts[p] && sum >= (budget * p) / 100) alerts[p] = d; });
      }
      box.innerHTML = '';
      box.append(chart.card('Month-to-date spend vs budget', chart.line({
        h: 250, x: { min: 0, max: 30, fmt: (v) => 'd' + v, label: 'day of month', ticks: 6 }, y: { min: 0, max: Math.max(budget * 1.2, sum * 1.05), fmt: (v) => '$' + v },
        series: [{ name: 'spend so far', color: oops ? col.bad : col.accent, points: pts, area: true }],
        hlines: [{ y: budget, label: '100% budget', color: col.bad }, { y: budget * 0.8, label: '80% alert', color: col.warn }, { y: budget * 0.5, label: '50% alert', color: col.good }],
        vlines: Object.entries(alerts).map(([p, d]) => ({ x: d, label: `📧 ${p}% on day ${d}`, color: p === '100' ? col.bad : col.warn })),
      })));
      const end = pts[pts.length - 1][1];
      note.className = 'w-note ' + (end > budget ? 'bad' : alerts[80] ? 'warn' : 'good');
      note.innerHTML = end > budget
        ? `Month ends at <b>$${end}</b> — over budget by <b>$${end - budget}</b>. The alerts fired on days ${[50, 80, 100].map((p) => alerts[p]).filter(Boolean).join(', ')}, but a budget only <b>warns</b>: nothing switched the VM off. ${oops ? 'The 80% email on day ' + alerts[80] + ' was the moment to go looking for the runaway resource.' : 'Lower the daily spend or raise the budget.'}`
        : `Month ends at <b>$${end}</b> of $${budget}. ${alerts[50] ? 'The 50% alert on day ' + alerts[50] + ' is normal pacing — ' + (alerts[80] ? 'the 80% one on day ' + alerts[80] + ' is worth a look.' : 'nothing to worry about.') : 'Comfortably under.'}`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Tools race: build 3 identical environments by clicking, scripting or declaring
  // ------------------------------------------------------------------
  W['tools-race'] = (root) => {
    const alive = SD.alive();
    const log = kit.log();
    const bars = h('div');
    let running = false;
    const RESULTS = { portal: null, cli: null, iac: null };
    const btn = kit.btn('▶ Build dev, test and prod — three ways', () => run(), 'primary');
    root.append(h('div', { class: 'sim-controls' }, btn), bars, h('div', { class: 'sim-footer' }, log));
    function draw() {
      bars.innerHTML = '';
      const cats = ['🖱️ Portal clicks', '⌨️ CLI script', '📜 Bicep / Terraform'];
      const keys = ['portal', 'cli', 'iac'];
      bars.append(chart.card('Human actions needed · configuration mistakes made', chart.bars({
        h: 200, cats, horizontal: true, valueLabels: true,
        series: [
          { name: 'actions', color: col.accent, values: keys.map((k) => RESULTS[k]?.actions || 0) },
          { name: 'drift / mistakes', color: col.bad, values: keys.map((k) => RESULTS[k]?.drift || 0) },
        ],
      })));
    }
    async function run() {
      if (running) return;
      running = true; btn.disabled = true; log.clear();
      RESULTS.portal = RESULTS.cli = RESULTS.iac = null;
      const envs = ['dev', 'test', 'prod'];
      // Portal: ~14 clicks per environment, a mistake sneaks in
      let actions = 0, drift = 0;
      for (const e of envs) {
        if (!alive()) return;
        log.add(`🖱️ Portal: creating ${e}… plan, app, Key Vault, settings — 14 clicks.`);
        actions += 14;
        await SD.sleep(500);
        if (e !== 'dev') { drift++; log.add(`🖱️ Portal: in ${e} the plan tier was set to <b>${e === 'test' ? 'B1 instead of S1' : 'Windows instead of Linux'}</b>. Nobody will notice until it breaks.`, 'bad'); }
      }
      RESULTS.portal = { actions, drift }; draw();
      await SD.sleep(400);
      actions = 0; drift = 0;
      for (const e of envs) {
        if (!alive()) return;
        log.add(`⌨️ CLI: <code>./create-env.sh ${e}</code> — 1 action, same 9 commands every time.`);
        actions += 1;
        await SD.sleep(350);
      }
      log.add('⌨️ CLI: identical… until someone edits prod by hand next month and the script no longer matches reality.', 'warn');
      RESULTS.cli = { actions, drift: 0 }; draw();
      await SD.sleep(400);
      for (const e of envs) {
        if (!alive()) return;
        log.add(`📜 IaC: <code>az deployment group create --parameters ${e}.bicepparam</code> — what-if reviewed in a PR first.`);
        await SD.sleep(350);
      }
      log.add('📜 IaC: re-run next month → the hand edit shows up as drift in what-if and is reverted. The file in Git stays the truth.', 'good');
      RESULTS.iac = { actions: 3, drift: 0 }; draw();
      running = false; btn.disabled = false;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Naming builder with real Azure rules
  // ------------------------------------------------------------------
  W.namer = (root) => {
    const TYPES = { rg: ['Resource group', 90, /^[\w().-]+$/, 'letters, digits, _ ( ) . -'], app: ['Web app', 60, /^[a-zA-Z0-9-]+$/, 'letters, digits, hyphens (becomes a public DNS name — must be globally unique)'], st: ['Storage account', 24, /^[a-z0-9]+$/, '3–24 lowercase letters and digits ONLY — no hyphens (global DNS name)'], kv: ['Key Vault', 24, /^[a-zA-Z][a-zA-Z0-9-]*$/, '3–24 letters, digits, hyphens; starts with a letter (global)'], cr: ['Container registry', 50, /^[a-zA-Z0-9]+$/, '5–50 letters and digits, no hyphens (global)'], vnet: ['Virtual network', 64, /^[\w.-]+$/, 'letters, digits, _ . -'], sql: ['SQL server', 63, /^[a-z0-9-]+$/, 'lowercase letters, digits, hyphens (global)'] };
    let type = 'app', workload = 'shop', env = 'prod', region = 'eus2', inst = '01';
    const out = h('div', { class: 'name-out' });
    const rule = h('div', { class: 'small muted', style: { marginTop: '8px' } });
    const typeP = kit.pills(Object.keys(TYPES).map((k) => [k, k + ' · ' + TYPES[k][0]]), type, (v) => { type = v; draw(); });
    const wl = h('input', { class: 'iq-search', style: { maxWidth: '160px' }, value: workload, oninput: () => { workload = wl.value; draw(); } });
    root.append(h('div', { class: 'sim-try', html: '<b>Pattern: </b><code>&lt;type&gt;-&lt;workload&gt;-&lt;env&gt;-&lt;region&gt;-&lt;nn&gt;</code>. Pick parts and watch Azure’s own rules apply.' }),
      h('div', { class: 'sim-controls' }, typeP),
      h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'workload'), wl,
        kit.pills([['dev', 'dev'], ['test', 'test'], ['prod', 'prod']], env, (v) => { env = v; draw(); }),
        kit.pills([['eus2', 'eus2'], ['weu', 'weu'], ['uaen', 'uaen']], region, (v) => { region = v; draw(); }),
        kit.pills([['01', '01'], ['02', '02']], inst, (v) => { inst = v; draw(); })),
      out, rule);
    function draw() {
      const [label, max, re, text] = TYPES[type];
      let name = [type, workload.trim(), env, region, inst].join('-');
      if (type === 'st' || type === 'cr') name = name.replace(/-/g, '').toLowerCase();
      if (type === 'sql') name = name.toLowerCase();
      const problems = [];
      if (!re.test(name)) problems.push('contains characters this type does not allow');
      if (name.length > max) problems.push(`too long (${name.length} > ${max})`);
      if (!workload.trim()) problems.push('workload is empty');
      out.textContent = name;
      out.className = 'name-out ' + (problems.length ? 'bad' : 'good');
      rule.innerHTML = `<b>${label}</b>: ${text}.` + (problems.length ? ` ❌ ${problems.join('; ')}.` : ' ✅ Valid.') + (type === 'st' || type === 'cr' ? ' Hyphens were stripped and the name lower-cased because this type forbids them.' : '');
    }
    draw();
  };

  // ------------------------------------------------------------------
  // RBAC effective permissions: assignments add up; control vs data plane
  // ------------------------------------------------------------------
  W['rbac-calc'] = (root) => {
    const A = [
      { k: 'readerSub', l: 'Reader @ subscription (via group "all-engineers")', on: true },
      { k: 'contribRg', l: 'Contributor @ rg-shop-app-prod', on: false },
      { k: 'ownerRg', l: 'Owner @ rg-shop-app-prod', on: false },
      { k: 'kvUser', l: 'Key Vault Secrets User @ kv-shop-prod', on: false },
      { k: 'blobReader', l: 'Storage Blob Data Reader @ stshopprod01', on: false },
      { k: 'uaa', l: 'User Access Administrator @ subscription', on: false },
    ];
    const checks = [
      ['See the web app app-shop-prod and its settings', (s) => s.readerSub || s.contribRg || s.ownerRg],
      ['Restart / redeploy the web app', (s) => s.contribRg || s.ownerRg],
      ['Delete rg-shop-app-prod', (s) => s.contribRg || s.ownerRg],
      ['Read a secret VALUE in kv-shop-prod', (s) => s.kvUser],
      ['Download a blob from stshopprod01 with Entra sign-in', (s) => s.blobReader],
      ['Give a colleague Contributor on the RG', (s) => s.ownerRg || s.uaa],
      ['Create a VM in another resource group', () => false],
    ];
    const grid = h('div', { class: 'perm-grid' });
    const note = h('div', { class: 'w-note', style: { marginTop: '10px' } });
    const ctl = h('div', { class: 'sim-controls', style: { flexDirection: 'column', alignItems: 'flex-start', gap: '6px' } });
    A.forEach((a) => ctl.append(kit.toggle(a.l, (v) => { a.on = v; draw(); }, a.on)));
    root.append(h('div', { class: 'sim-try', html: '<b>Try: </b>switch Asha’s role assignments on and off. Effective access is the <b>union</b> of everything that applies.' }), ctl, h('div', { class: 'card', style: { marginTop: '10px', padding: '12px 14px' } }, grid), note);
    function draw() {
      const st = Object.fromEntries(A.map((a) => [a.k, a.on]));
      grid.innerHTML = '';
      checks.forEach(([q, f]) => { const ok = f(st); grid.append(h('span', null, q), h('span', { class: ok ? 'ok' : 'no' }, ok ? '✅ allowed' : '⛔ denied')); });
      const msgs = [];
      if ((st.contribRg || st.ownerRg) && !st.kvUser) msgs.push('Contributor/Owner manage the vault (control plane) but still can’t read secret <i>values</i> — that needs a data-plane role.');
      if (st.contribRg && !st.ownerRg && !st.uaa) msgs.push('Contributor can create and delete, but not grant access — that separation is deliberate.');
      if (st.ownerRg) msgs.push('Owner on the RG grants everything in it, including handing out access. Give it rarely, via PIM.');
      if (st.uaa) msgs.push('User Access Administrator at subscription scope can grant <i>any</i> role anywhere in the subscription — including to themselves. Treat it like Owner.');
      if (!Object.values(st).some(Boolean)) msgs.push('No assignments: Asha can’t even see the subscription in the Portal.');
      note.innerHTML = msgs.join('<br>') || 'Reader lets her look at everything in the subscription and change nothing.';
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Autoscale: instances follow load; threshold & bounds; overload and cost
  // ------------------------------------------------------------------
  W.autoscale = (root, opts) => {
    let min = 2, max = 8, thr = 70, mode = 'auto', capPer = 150;
    const box = h('div'), note = h('div', { class: 'w-note' });
    const unit = opts.unit || 'instances';
    root.append(h('div', { class: 'sim-controls' },
      kit.pills([['auto', '📈 Autoscale (scale out)'], ['fixed', '📌 Fixed count'], ['up', '⬆️ One big instance (scale up)']], mode, (v) => { mode = v; draw(); }),
      kit.slider('Min', 1, 5, 1, min, (v) => { min = v; draw(); }), kit.slider('Max', 3, 12, 1, max, (v) => { max = v; draw(); }),
      kit.slider('Scale out above CPU', 50, 90, 5, thr, (v) => { thr = v; draw(); }, (v) => v + '%')), box, note);
    function draw() {
      const xs = hours(24).flatMap((hh) => [hh, hh + 0.25, hh + 0.5, hh + 0.75]).filter((x) => x <= 24);
      const load = xs.map((x) => [x, Math.round(dayTraffic(x, 5) * capPer)]);
      let n = mode === 'auto' ? min : mode === 'fixed' ? Math.max(min, 3) : 1;
      const perInst = mode === 'up' ? capPer * 4 : capPer;
      const inst = [], cpu = [];
      let overloadMin = 0, instHours = 0;
      load.forEach(([x, req], i) => {
        const c = Math.min(150, (req / (n * perInst)) * 100);
        if (mode === 'auto' && i % 2 === 0) { // decisions every 30 min, like a real cool-down
          if (c > thr && n < max) n++; else if (c < thr * 0.5 && n > min) n--;
        }
        const c2 = Math.min(150, (req / (n * perInst)) * 100);
        if (c2 > 100) overloadMin += 15;
        instHours += n * 0.25 * (mode === 'up' ? 4 : 1);
        inst.push([x, n]); cpu.push([x, Math.round(c2)]);
      });
      box.innerHTML = '';
      box.append(h('div', { class: 'chart-grid-2' },
        chart.card(`Load vs ${mode === 'up' ? 'capacity of one big instance' : 'running ' + unit}`, chart.line({
          h: 230, x: { min: 0, max: 24, fmt: (v) => v + 'h', ticks: 8 }, y: { min: 0, max: Math.max(...load.map((p) => p[1]), ...inst.map(([, k]) => k * perInst)) * 1.1, fmt: (v) => v, label: 'req/s' },
          series: [{ name: 'requests/s', color: col.accent, points: load, area: true }, { name: 'capacity', color: col.good, points: inst.map(([x, k]) => [x, k * perInst]), step: true, dashed: true }],
        })),
        chart.card('CPU per instance (100% = saturated)', chart.line({
          h: 230, x: { min: 0, max: 24, fmt: (v) => v + 'h', ticks: 8 }, y: { min: 0, max: 150, fmt: (v) => v + '%' },
          series: [{ name: 'CPU', color: col.warn, points: cpu, area: true }], hlines: [{ y: 100, label: 'overloaded', color: col.bad }, { y: thr, label: 'scale-out rule', color: col.accent }],
          bands: [{ y0: 100, y1: 150, color: col.bad }],
        }))));
      const cost = Math.round(instHours);
      note.className = 'w-note ' + (overloadMin > 60 ? 'bad' : overloadMin ? 'warn' : 'good');
      note.innerHTML = `<b>${cost} instance-hours</b> billed today · <b>${overloadMin} minutes</b> overloaded (slow or failing requests). ` +
        (mode === 'auto' ? `Autoscale reacts a step behind demand (rules evaluate every few minutes), so keep a safety margin — and a <b>min</b> that handles the morning before the first rule fires.` :
          mode === 'fixed' ? `A fixed count is either wasteful at night or overloaded in the afternoon — there is no setting that is both.` :
            `Scaling up (one bigger box) has a ceiling and a single point of failure: when it’s saturated there is nowhere to go, and a restart takes everything down.`);
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Functions: cold starts per plan, and the cost crossover chart
  // ------------------------------------------------------------------
  W['fn-plans'] = (root) => {
    let plan = 'consumption';
    const box = h('div'), note = h('div', { class: 'w-note' });
    root.append(h('div', { class: 'sim-controls' }, kit.pills([['consumption', '🧊 Consumption'], ['flex', '⚡ Flex (always-ready: 1)'], ['premium', '🔥 Premium'], ['dedicated', '🏢 Dedicated']], plan, (v) => { plan = v; draw(); })), box, note);
    function draw() {
      // 40 requests over 20 minutes, with idle gaps at 5–9 and 13–16
      const reqs = [];
      for (let t = 0; t <= 20; t += 0.5) if (!((t > 5 && t < 9) || (t > 13 && t < 16))) reqs.push(t);
      let lastT = -99;
      const lat = reqs.map((t) => {
        const idle = t - lastT > 3.5;
        lastT = t;
        const base = 60 + Math.random() * 25;
        const cold = plan === 'consumption' ? 2200 : plan === 'flex' ? 350 : 0;
        return [t, Math.round(base + (idle ? cold : 0))];
      });
      const exec = [0, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];
      const cost = { consumption: exec.map((m) => [m, Math.max(0, (m - 1) * 0.2) * 1.0]), flex: exec.map((m) => [m, 10 + Math.max(0, m - 0.25) * 0.5]), premium: exec.map((m) => [m, 160 + m * 0.05]), dedicated: exec.map((m) => [m, 70]) };
      box.innerHTML = '';
      box.append(h('div', { class: 'chart-grid-2' },
        chart.card('Latency of each request — ' + plan, chart.line({
          h: 230, x: { min: 0, max: 20, fmt: (v) => v + 'm', label: 'minutes', ticks: 5 }, y: { min: 0, max: 2600, fmt: (v) => v + 'ms' },
          series: [{ name: 'latency', color: plan === 'consumption' ? col.bad : plan === 'flex' ? col.warn : col.good, points: lat, dots: true, width: 1.5 }],
          bands: [{ x0: 5, x1: 9, color: col.muted, label: 'idle' }, { x0: 13, x1: 16, color: col.muted, label: 'idle' }],
        })),
        chart.card('Rough monthly cost vs executions (illustrative)', chart.line({
          h: 230, x: { min: 0, max: 100, fmt: (v) => v + 'M', label: 'executions / month', ticks: 5 }, y: { min: 0, max: 200, fmt: (v) => '$' + v },
          series: Object.keys(cost).map((k) => ({ name: k, color: { consumption: col.accent, flex: col.sky, premium: col.pink, dedicated: col.teal }[k], points: cost[k], width: k === plan ? 3.5 : 1.6, dashed: k !== plan })),
        }))));
      note.innerHTML = {
        consumption: 'After every idle gap the first request pays a <b>cold start</b> of a second or two while an instance spins up. Nearly free at low volume; cost grows with use.',
        flex: 'An <b>always-ready</b> instance removes most cold starts for a small fixed fee; bursts beyond it still spin up extra (cheaper, faster) instances.',
        premium: 'Pre-warmed instances: <b>flat latency</b>, VNet access, no execution timeout worries — for a fixed monthly price whether busy or not.',
        dedicated: 'Runs on an App Service plan you already pay for. Flat cost, no cold starts, but no scale-to-zero either.',
      }[plan] + ' <br><span class="muted small">Prices are made up for shape only — check the pricing calculator for real numbers.</span>';
    }
    draw();
  };

  // ------------------------------------------------------------------
  // CIDR planner: carve a VNet into subnets; reserved IPs; overlap check
  // ------------------------------------------------------------------
  W.cidr = (root) => {
    let vnet = 16, subs = [24, 24, 24], other = '10.0.0.0/16', withOther = false;
    const bar = h('div', { class: 'cidr-bar' });
    const note = h('div', { class: 'w-note', style: { marginTop: '10px' } });
    const list = h('div', { class: 'sim-controls' });
    const vnetP = kit.pills([[16, '10.10.0.0/16 (65,536)'], [20, '10.10.0.0/20 (4,096)'], [22, '10.10.0.0/22 (1,024)']], vnet, (v) => { vnet = +v; draw(); });
    root.append(h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'VNet'), vnetP),
      h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'Subnets'), list, kit.btn('+ add /24', () => { subs.push(24); draw(); }), kit.btn('+ add /26', () => { subs.push(26); draw(); }), kit.btn('clear', () => { subs = []; draw(); })),
      h('div', { class: 'sim-controls' }, kit.toggle('Peer with another VNet using 10.10.0.0/16 too', (v) => { withOther = v; draw(); })),
      bar, note);
    function draw() {
      const total = Math.pow(2, 32 - vnet);
      list.innerHTML = '';
      subs.forEach((p, i) => list.append(h('button', { class: 'btn', type: 'button', title: 'remove', onclick: () => { subs.splice(i, 1); draw(); } }, `/${p} ✕`)));
      let used = 0;
      bar.innerHTML = '';
      const colors = [col.accent, col.good, col.warn, col.pink, col.purple, col.sky, col.teal];
      const rows = [];
      subs.forEach((p, i) => {
        const size = Math.pow(2, 32 - p);
        const fits = used + size <= total;
        if (fits) {
          bar.append(h('div', { class: 'cidr-seg' + (withOther ? ' clash' : ''), style: { flex: String(size), background: colors[i % colors.length] } }, `snet-${i + 1} /${p}`));
          rows.push(`<code>10.10.${Math.floor(used / 256)}.${used % 256}/${p}</code> → ${size} addresses, <b>${size - 5} usable</b> (Azure reserves 5)`);
          used += size;
        } else rows.push(`<span style="color:var(--bad)">/${p} does not fit — the VNet is full</span>`);
      });
      if (used < total) bar.append(h('div', { class: 'cidr-seg free', style: { flex: String(total - used) } }, `${total - used} free`));
      note.className = 'w-note' + (withOther ? ' bad' : '');
      note.innerHTML = (withOther ? `❌ <b>Overlap:</b> both VNets use 10.10.0.0/16, so peering is refused — routing can’t tell which 10.10.1.4 you mean. Give every VNet its own block from a central plan (e.g. hub 10.0.0.0/16, prod 10.10.0.0/16, dev 10.20.0.0/16).<br>` : '') +
        (rows.length ? rows.join('<br>') : 'Add subnets to carve up the address space.') +
        `<br><span class="muted small">Tip: a /24 has 256 addresses (251 usable). Services that scale out — Container Apps, AKS, App Service integration — want room; a /27 or smaller fills fast.</span>`;
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Peering is not transitive: hub, spokes, firewall transit
  // ------------------------------------------------------------------
  W.peering = (root) => {
    const N = { hub: { x: 50, y: 50, l: '🛡️ hub', sub: '10.0.0.0/16' }, prod: { x: 15, y: 82, l: '🧩 prod', sub: '10.10.0.0/16' }, dev: { x: 85, y: 82, l: '🧩 dev', sub: '10.20.0.0/16' }, onprem: { x: 50, y: 12, l: '🏢 on-prem', sub: '192.168.0.0/16' } };
    const links = { 'hub|prod': true, 'hub|dev': true, 'prod|dev': false, 'hub|onprem': true };
    let fw = false, gt = false, from = 'prod', to = 'dev';
    const stage = h('div', { class: 'peer-stage' });
    const note = h('div', { class: 'w-note' });
    root.append(h('div', { class: 'sim-try', html: '<b>Try: </b>pick a source and destination, then toggle links, the firewall and gateway transit.' }),
      h('div', { class: 'sim-controls' }, h('span', { class: 'mini-title', style: { margin: 0 } }, 'From'), kit.pills([['prod', 'prod'], ['dev', 'dev'], ['onprem', 'on-prem']], from, (v) => { from = v; draw(); }), h('span', { class: 'mini-title', style: { margin: 0 } }, 'To'), kit.pills([['dev', 'dev'], ['prod', 'prod'], ['onprem', 'on-prem'], ['hub', 'hub']], to, (v) => { to = v; draw(); })),
      h('div', { class: 'sim-controls' }, kit.toggle('Peer prod ↔ dev directly', (v) => { links['prod|dev'] = v; draw(); }), kit.toggle('Azure Firewall in the hub + routes via it', (v) => { fw = v; draw(); }), kit.toggle('Gateway transit (spokes use the hub VPN)', (v) => { gt = v; draw(); })),
      stage, note);
    const has = (a, b) => links[a + '|' + b] ?? links[b + '|' + a];
    function route() {
      if (from === to) return [from];
      if (has(from, to)) return [from, to];
      // via hub: spoke-to-spoke needs firewall; to on-prem needs gateway transit
      if (has(from, 'hub') && has('hub', to)) {
        if (to === 'onprem' || from === 'onprem') return gt ? [from, 'hub', to] : null;
        return fw ? [from, 'hub', to] : null;
      }
      return null;
    }
    function draw() {
      stage.innerHTML = '';
      const svg = SD.s('svg', { class: 'peer-svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none' });
      const path = route();
      const onPath = (a, b) => path && path.some((p, i) => i && ((path[i - 1] === a && p === b) || (path[i - 1] === b && p === a)));
      Object.keys(links).forEach((k) => {
        const [a, b] = k.split('|');
        svg.append(SD.s('line', { x1: N[a].x, y1: N[a].y, x2: N[b].x, y2: N[b].y, class: 'peer-link ' + (!links[k] ? 'off' : onPath(a, b) ? 'path' : ''), 'vector-effect': 'non-scaling-stroke' }));
      });
      stage.append(svg);
      Object.entries(N).forEach(([k, n]) => stage.append(h('div', { class: 'nbox peer-node' + (k === from || k === to ? ' hl' : '') + (k === 'hub' && fw ? ' good-glow' : ''), style: { left: n.x + '%', top: n.y + '%' } }, h('div', { class: 'nbox-label' }, n.l + (k === 'hub' && fw ? ' 🔥' : '')), h('div', { class: 'nbox-sub' }, n.sub))));
      note.className = 'w-note ' + (path ? 'good' : 'bad');
      if (from === to) note.innerHTML = 'Same network — pick two different ones.';
      else if (path) note.innerHTML = `✅ Reachable: <b>${path.join(' → ')}</b>. ` + (path.length === 3 ? (to === 'onprem' || from === 'onprem' ? 'The spoke borrows the hub’s VPN/ExpressRoute gateway (<b>gateway transit</b> + “use remote gateways”).' : 'Traffic hops through the hub because a <b>user-defined route</b> sends it to the firewall, which forwards it on. Peering alone would not do this.') : 'A direct peering carries traffic over Microsoft’s backbone.');
      else note.innerHTML = `❌ No path from <b>${from}</b> to <b>${to}</b>. Both peer with the hub, but <b>peering is not transitive</b> — the hub doesn’t forward between its peers by itself. Fix: peer them directly, or add a firewall/NVA in the hub with routes` + (to === 'onprem' || from === 'onprem' ? ', and enable gateway transit for on-prem.' : '.');
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Global latency: one region vs regions near users (and a CDN edge)
  // ------------------------------------------------------------------
  W.latency = (root) => {
    let mode = 'single';
    const box = h('div'), note = h('div', { class: 'w-note' });
    const users = ['New York', 'São Paulo', 'London', 'Dubai', 'Mumbai', 'Sydney'];
    const toEast = [20, 130, 80, 180, 220, 230];
    const nearest = [20, 35, 15, 20, 25, 30];
    const edge = [8, 12, 8, 10, 10, 12];
    root.append(h('div', { class: 'sim-controls' }, kit.pills([['single', '🌍 One region (East US 2)'], ['multi', '🌐 Three regions + Front Door routing'], ['cdn', '⚡ + cached at the edge']], mode, (v) => { mode = v; draw(); })), box, note);
    function draw() {
      const vals = mode === 'single' ? toEast : mode === 'multi' ? nearest : edge;
      box.innerHTML = '';
      box.append(chart.card('Round-trip time to your app, by user location (ms, illustrative)', chart.bars({
        h: 230, cats: users, valueLabels: true, y: { min: 0, max: 260, fmt: (v) => v + 'ms' },
        series: [{ name: 'RTT', values: vals, colors: vals.map((v) => (v > 150 ? col.bad : v > 60 ? col.warn : col.good)) }],
      })));
      note.innerHTML = { single: 'Light takes ~1 ms per 100 km in fibre, plus every router on the way. A page that needs 5 round trips costs a Sydney user over a second before anything renders.', multi: 'Deploy to regions near your users and let Front Door send each one to the closest healthy region. Data must be replicated — that is the hard part.', cdn: 'Static files and cacheable responses are served from Front Door’s edge in the user’s own city; only uncached requests travel to a region.' }[mode];
    }
    draw();
  };
})(window.SD);
