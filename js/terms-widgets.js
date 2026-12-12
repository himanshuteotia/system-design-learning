// Widgets for the "Easily confused" tab of the Terms page.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;
  const W = (SD.termWidgets = {});
  const Q = () => SD.terms.qualities;

  // =====================================================================
  // 1. Which word fits this situation?
  // =====================================================================
  W.sorter = (root) => {
    const ITEMS = [
      ['A disk dies. A spare copy takes over and users notice nothing at all.', 'fault-tolerance', 'Nothing visible happened — the failure was tolerated completely.'],
      ['The website was down for 2 hours last month.', 'availability', 'This is about being reachable (uptime), not about data or correctness.'],
      ['The database crashes and restarts. Every order that was confirmed is still there.', 'durability', 'Saved data survived the crash — that’s durability, even though it was briefly down.'],
      ['The payment provider goes down. Checkout switches to “pay later”, and everything is normal 5 minutes after the provider returns.', 'resilience', 'It wobbled (degraded) but bounced back quickly — resilience.'],
      ['The app is up, but 3% of requests return someone else’s cart.', 'reliability', 'Up but wrong — available, yet not reliable.'],
      ['You see 12 likes on a post; your friend sees 10, for a few seconds.', 'consistency', 'Two readers see different values for a moment — eventual consistency.'],
      ['After 6 months, it has run correctly with only two tiny incidents.', 'reliability', 'Correct, over a long time — reliability (high MTBF).'],
      ['A whole availability zone loses power; three replicas in other zones keep serving with no errors.', 'fault-tolerance', 'Users saw no impact — the zone failure was tolerated.'],
    ];
    const OPTS = ['availability', 'reliability', 'durability', 'resilience', 'fault-tolerance', 'consistency'];
    let i = 0, score = 0, answered = false;
    const box = h('div', { class: 'sorter' });
    root.append(box);
    function draw() {
      const [text, ans, why] = ITEMS[i];
      box.innerHTML = '';
      const out = h('div', { class: 'answer' });
      box.append(h('div', { class: 'mini-title' }, `Situation ${i + 1} / ${ITEMS.length} · score ${score}`), h('div', { class: 'scenario' }, text),
        h('div', { class: 'tchips' }, OPTS.map((o) => h('button', { type: 'button', class: 'tchip q', onclick: (e) => {
          if (answered) return;
          answered = true;
          const ok = o === ans; if (ok) score++;
          e.currentTarget.classList.add(ok ? 'good' : 'bad');
          out.innerHTML = `${ok ? '✅' : '❌ It’s <b>' + Q()[ans].name + '</b>.'} ${why}`;
          out.append(' ', kit.btn(i < ITEMS.length - 1 ? 'Next →' : 'Again ↺', () => { i = (i + 1) % ITEMS.length; if (!i) score = 0; answered = false; draw(); }));
        } }, Q()[o].emoji, ' ', Q()[o].name))), out);
    }
    draw();
    root.append(h('table', { class: 'cmp-table', style: { marginTop: '14px' } },
      h('tr', null, h('th', null, 'Word'), h('th', null, 'The promise'), h('th', null, 'Question it answers'), h('th', null, 'Restaurant')),
      [['availability', 'It answers', '“Is it up right now?”'], ['reliability', 'It answers correctly, over time', '“Can I trust what it does?”'], ['durability', 'Saved data is never lost', '“Will my data still be there?”'], ['resilience', 'It recovers quickly', '“How fast does it bounce back?”'], ['fault-tolerance', 'Failures are invisible', '“Did anyone even notice?”']]
        .map(([id, p, qq]) => h('tr', null, h('td', null, h('b', null, Q()[id].emoji, ' ', Q()[id].name)), h('td', null, p), h('td', null, qq), h('td', { class: 'small' }, Q()[id].analogy)))));
  };

  // =====================================================================
  // 2. The pipe: latency vs throughput vs bandwidth
  // =====================================================================
  W.pipe = (root) => {
    const alive = SD.alive();
    const DIST = [['Same building', 2], ['Same city', 15], ['Other country', 80], ['Other side of the world', 200]];
    let dist = 1, lanes = 2, demand = 6;
    const svg = s('svg', { viewBox: '0 0 700 210', class: 'pipe-svg' });
    const stats = h('div', { class: 'stats' });
    const note = h('div', { class: 'small' });
    root.append(svg, stats, note);
    const sLat = kit.stat('⏱️ Latency (each ball)'), sThr = kit.stat('🚚 Throughput'), sBw = kit.stat('🚰 Bandwidth (max)');
    stats.append(sLat, sThr, sBw);
    let balls = [], acc = 0, last = performance.now(), delivered = [];
    function geom() { return { top: 105 - lanes * 14, h: lanes * 28 }; }
    function drawStatic() {
      svg.innerHTML = '';
      const g = geom();
      svg.append(
        s('text', { x: 20, y: 30, class: 'pipe-lbl' }, '📤 Sender'), s('text', { x: 590, y: 30, class: 'pipe-lbl' }, '📥 Receiver'),
        s('rect', { x: 90, y: g.top, width: 520, height: g.h, rx: 12, class: 'pipe-body' }),
        s('text', { x: 350, y: g.top - 10, class: 'pipe-lbl', 'text-anchor': 'middle' }, `↔ ${DIST[dist][0]}  ·  width = ${lanes} lane${lanes > 1 ? 's' : ''}`));
      for (let l = 1; l < lanes; l++) svg.append(s('line', { x1: 90, x2: 610, y1: g.top + l * 28, y2: g.top + l * 28, class: 'pipe-lane' }));
      svg.append(s('g', { class: 'pipe-balls' }));
    }
    function stat() {
      const lat = DIST[dist][1] * 2 + 10;
      const bw = lanes * 3;
      const thr = Math.min(demand, bw);
      sLat.set(lat + ' ms'); sThr.set(thr + ' / sec'); sBw.set(bw + ' / sec');
      note.innerHTML = demand > bw
        ? `🚧 You send ${demand}/sec but the pipe fits only ${bw}/sec — balls <b>queue up</b> at the sender, so the real wait grows. More <b>bandwidth</b> raises throughput; it does not make a ball travel faster.`
        : `Each ball takes <b>${lat} ms</b> (latency is set by <b>distance</b>). ${thr} balls arrive per second (<b>throughput</b>). Widening the pipe won’t make one ball arrive sooner — only moving closer (a CDN!) does.`;
    }
    function frame(now) {
      if (!alive()) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const bw = lanes * 3, travel = 0.6 + DIST[dist][1] / 60; // seconds on screen
      acc += Math.min(demand, bw) * dt;
      while (acc >= 1) { acc--; balls.push({ x: 0, lane: Math.floor(Math.random() * lanes) }); }
      const g = geom();
      const layer = svg.querySelector('.pipe-balls');
      balls.forEach((b) => { b.x += dt / travel; });
      balls = balls.filter((b) => b.x < 1);
      layer.innerHTML = '';
      balls.forEach((b) => layer.append(s('circle', { cx: 95 + b.x * 510, cy: g.top + b.lane * 28 + 14, r: 8, class: 'pipe-ball' })));
      if (demand > bw) layer.append(s('text', { x: 40, y: 140, class: 'pipe-q' }, '🚧'.repeat(Math.min(5, demand - bw))));
      requestAnimationFrame(frame);
    }
    root.prepend(h('div', { class: 'sim-controls' },
      kit.slider('↔ Distance:', 0, 3, 1, dist, (v) => { dist = v; balls = []; drawStatic(); stat(); }, (v) => DIST[v][0]),
      kit.slider('🚰 Pipe width (bandwidth):', 1, 5, 1, lanes, (v) => { lanes = v; balls = []; drawStatic(); stat(); }, (v) => v + ' lanes'),
      kit.slider('📤 You send:', 1, 15, 1, demand, (v) => { demand = v; stat(); }, (v) => v + '/sec')));
    drawStatic(); stat();
    requestAnimationFrame(frame);
  };

  // =====================================================================
  // 3. Performance vs scalability vs elasticity: capacity over a day
  // =====================================================================
  W.elastic = (root) => {
    let mode = 'elastic';
    const svg = s('svg', { viewBox: '0 0 720 260', class: 'el-svg' });
    const stats = h('div', { class: 'stats' });
    const note = h('div', { class: 'small' });
    root.append(h('div', { class: 'sim-controls' }, kit.pills([['small', '🧍 Fixed small'], ['big', '🏢 Fixed big'], ['elastic', '🪢 Elastic (autoscaling)']], mode, (v) => { mode = v; draw(); })), svg, stats, note);
    const load = (hr) => 20 + 55 * Math.exp(-Math.pow((hr - 20) / 3, 2)) + 15 * Math.exp(-Math.pow((hr - 13) / 2, 2)); // lunch + evening peaks
    const X = (hr) => 50 + hr * 27, Y = (v) => 230 - v * 2.4;
    function cap(hr) {
      if (mode === 'small') return 45;
      if (mode === 'big') return 95;
      return Math.max(25, Math.ceil((load(Math.max(0, hr - 0.5)) * 1.2) / 10) * 10);
    }
    function draw() {
      svg.innerHTML = '';
      let over = 0, waste = 0, used = 0;
      const pts = [], cpts = [];
      for (let t = 0; t <= 24; t += 0.25) {
        const l = load(t), c = cap(t);
        pts.push(`${X(t)},${Y(l)}`); cpts.push(`${X(t)},${Y(c)}`);
        if (l > c) over += 0.25; waste += Math.max(0, c - l); used += c;
      }
      for (let t = 0; t < 24; t += 0.25) {
        const l = load(t), c = cap(t);
        if (l > c) svg.append(s('rect', { x: X(t), y: Y(l), width: 27 / 4 + 0.5, height: Y(c) - Y(l), class: 'el-over' }));
        else svg.append(s('rect', { x: X(t), y: Y(c), width: 27 / 4 + 0.5, height: Y(l) - Y(c), class: 'el-waste' }));
      }
      svg.append(s('line', { x1: 50, x2: 698, y1: 230, y2: 230, class: 'el-axis' }));
      [0, 6, 12, 18, 24].forEach((t) => svg.append(s('text', { x: X(t), y: 248, class: 'el-lbl', 'text-anchor': 'middle' }, t + ':00')));
      svg.append(s('polyline', { points: cpts.join(' '), class: 'el-cap' }), s('polyline', { points: pts.join(' '), class: 'el-load' }),
        s('text', { x: 60, y: 20, class: 'el-lbl' }, '— users (load)'), s('text', { x: 200, y: 20, class: 'el-lbl cap' }, '— servers (capacity)'));
      stats.innerHTML = '';
      stats.append(kit.stat('🔥 Overloaded hours', over.toFixed(1)), kit.stat('💸 Wasted capacity', Math.round((waste / used) * 100) + '%'));
      note.innerHTML = {
        small: '<b>Performance</b> is fine at night, but evenings melt (red). Not enough capacity at peak.',
        big: 'Never overloaded — but you pay for the evening peak all day long (grey = paid but idle). The system <b>scales</b>, but someone sized it by hand.',
        elastic: '<b>Elastic</b>: capacity follows the load up and down automatically. Little waste and almost no overload (the risk is the few minutes while new servers warm up). This needs <b>scalability</b> first.',
      }[mode];
    }
    draw();
  };

  // =====================================================================
  // 4. Disasters vs safety nets: redundancy, replication, failover, backups
  // =====================================================================
  W.disaster = (root) => {
    const has = { redundancy: false, replication: false, failover: false, backups: false };
    const NETS = [['redundancy', '🛟 Spare app server (redundancy)'], ['replication', '👯 Live DB copy in another region (replication)'], ['failover', '🔄 Automatic failover'], ['backups', '💾 Nightly backups (stored off-site)']];
    const out = h('div', { class: 'dis-out' });
    root.append(h('div', { class: 'mini-title' }, '1. Choose your safety nets'), h('div', { class: 'sim-controls' }, NETS.map(([k, l]) => kit.toggle(l, (v) => { has[k] = v; }))),
      h('div', { class: 'mini-title' }, '2. Then make something go wrong'),
      h('div', { class: 'sim-controls' },
        kit.btn('💥 An app server dies', () => hit('app')), kit.btn('🔥 The database server burns', () => hit('db')),
        kit.btn('🗑️ Someone runs DELETE on the orders table', () => hit('oops')), kit.btn('🌍 The whole region goes down', () => hit('region'))), out);
    function res(icon, title, down, lost, saved, lesson) {
      out.innerHTML = '';
      out.append(h('div', { class: 'card dis-card' }, h('h3', null, icon, ' ', title),
        h('div', { class: 'stats' }, kit.stat('⏲️ Downtime', down), kit.stat('⏪ Data lost', lost)),
        h('p', null, saved), h('p', { class: 'small muted' }, '💡 ', lesson)));
    }
    function hit(ev) {
      if (ev === 'app') {
        if (has.redundancy) res('✅', 'Nobody noticed', 'none', 'none', 'The load balancer sent traffic to the spare server.', 'Redundancy gives fault tolerance for machines that hold no data.');
        else res('😬', 'Site down', '~1–2 hours (until someone fixes it)', 'none', 'Your only app server is gone; no data was on it, but nothing serves users.', 'One of anything = a single point of failure.');
      }
      if (ev === 'db') {
        if (has.replication && has.failover) res('✅', 'Brief blip', '~30 seconds', 'maybe the last second (async copy)', 'The replica was promoted to primary automatically.', 'Replication keeps a live copy; failover switches to it without a human.');
        else if (has.replication) res('😐', 'Down until someone switches', '~30 minutes (a human must promote the replica)', 'maybe the last second', 'A live copy existed, but nobody switched to it automatically.', 'Replication without failover = the data is safe, but recovery is slow.');
        else if (has.backups) res('😰', 'Restore from backup', 'several hours', 'everything since last night (RPO ≈ 24 h)', 'You rebuilt the DB from last night’s backup.', 'Backups save the data, but recovery is slow and recent data is lost.');
        else res('💀', 'Data gone forever', 'until you rebuild from scratch', 'EVERYTHING', 'No copy existed anywhere.', 'This is why durability needs copies on other machines.');
      }
      if (ev === 'oops') {
        if (has.backups) res('😅', 'Restored from backup', '~1 hour', 'orders since last night', has.replication ? 'The replica obediently copied the DELETE within milliseconds — replication did NOT help. The backup did.' : 'You restored the table from last night’s backup.', 'Replication copies mistakes too. Only backups (point-in-time copies) undo a human error.');
        else res('💀', 'Orders gone', 'n/a', 'all orders', has.replication ? 'The DELETE was replicated to the copy instantly. Both copies are empty.' : 'There was no other copy.', 'Replication ≠ backup. A bad command spreads to every replica.');
      }
      if (ev === 'region') {
        if (has.replication && has.failover) res('✅', 'Moved to the other region', '~1–5 minutes', 'maybe a few seconds', 'Traffic and the database failed over to the second region.', 'Only copies in ANOTHER region survive a regional disaster.');
        else if (has.replication) res('😐', 'Manual region switch', '~1–3 hours', 'a few seconds', 'The data was safe in the other region, but people had to bring it up by hand.', 'Disaster recovery plans need practice, or they take hours.');
        else if (has.backups) res('😰', 'Rebuild elsewhere from backups', 'many hours to days', 'since last night', has.redundancy ? 'Your spare server was in the same region — it went down too.' : 'You rebuilt everything in a new region from backups.', 'Redundancy inside one region doesn’t help when the whole region fails.');
        else res('💀', 'Everything is down and lost', 'days', 'EVERYTHING', has.redundancy ? 'Your spare server was in the same region, so it died too.' : 'Nothing existed outside the region.', 'Think about the blast radius: server → zone → region.');
      }
    }
    out.append(h('p', { class: 'muted small' }, 'Pick some safety nets, then press a disaster button.'));
  };

  // =====================================================================
  // 5. Incident timeline: RPO, RTO, MTTR, MTBF
  // =====================================================================
  W.incident = (root) => {
    let backup = 2, fail = 14, back = 17; // hours
    const svg = s('svg', { viewBox: '0 0 720 170', class: 'inc-svg' });
    const stats = h('div', { class: 'stats' });
    const note = h('div', { class: 'small' });
    root.append(h('div', { class: 'sim-controls' },
      kit.slider('💾 Last backup at:', 0, 23, 1, backup, (v) => { backup = Math.min(v, fail); draw(); }, (v) => v + ':00'),
      kit.slider('💥 Failure at:', 1, 23, 1, fail, (v) => { fail = v; if (backup > fail) backup = fail; if (back < fail) back = fail; draw(); }, (v) => v + ':00'),
      kit.slider('✅ Back online at:', 1, 24, 1, back, (v) => { back = Math.max(v, fail); draw(); }, (v) => v + ':00')), svg, stats, note);
    const X = (hr) => 30 + hr * 27.5;
    function draw() {
      svg.innerHTML = '';
      svg.append(s('line', { x1: X(0), x2: X(24), y1: 90, y2: 90, class: 'el-axis' }));
      [0, 6, 12, 18, 24].forEach((t) => svg.append(s('text', { x: X(t), y: 160, class: 'el-lbl', 'text-anchor': 'middle' }, t + ':00')));
      svg.append(s('rect', { x: X(backup), y: 60, width: Math.max(2, X(fail) - X(backup)), height: 22, class: 'inc-rpo', rx: 4 }),
        s('text', { x: (X(backup) + X(fail)) / 2, y: 52, class: 'el-lbl', 'text-anchor': 'middle' }, `⏪ data lost: ${fail - backup} h (RPO)`),
        s('rect', { x: X(fail), y: 98, width: Math.max(2, X(back) - X(fail)), height: 22, class: 'inc-rto', rx: 4 }),
        s('text', { x: (X(fail) + X(back)) / 2, y: 138, class: 'el-lbl', 'text-anchor': 'middle' }, `⏲️ downtime: ${back - fail} h (RTO / MTTR)`),
        s('text', { x: X(backup), y: 30, class: 'el-lbl', 'text-anchor': 'middle' }, '💾'), s('text', { x: X(fail), y: 30, class: 'el-lbl', 'text-anchor': 'middle' }, '💥'), s('text', { x: X(back), y: 30, class: 'el-lbl', 'text-anchor': 'middle' }, '✅'));
      const rpoOk = fail - backup <= 1, rtoOk = back - fail <= 4;
      stats.innerHTML = '';
      stats.append(kit.stat('RPO target ≤ 1 h', rpoOk ? '✅ met' : '❌ missed'), kit.stat('RTO target ≤ 4 h', rtoOk ? '✅ met' : '❌ missed'));
      note.innerHTML = '<b>RPO</b> looks <i>backwards</i> from the failure: how much recent data is lost (time since the last safe copy). <b>RTO</b> looks <i>forwards</i>: how long until you’re back. <b>MTTR</b> is the <i>average</i> of real recovery times; <b>MTBF</b> is the average time <i>between</i> failures. Better copies shrink RPO; automatic failover and good alerts shrink RTO/MTTR.';
    }
    draw();
  };

  // =====================================================================
  // 6. SLI / SLO / SLA and the error budget
  // =====================================================================
  W.sla = (root) => {
    const REQ = 10000000; // requests per month
    let sli = 99.93;
    const gauge = h('div', { class: 'sla-gauge' });
    const out = h('div', { class: 'small' });
    root.append(h('div', { class: 'sim-controls' }, kit.slider('📏 This month’s success rate (SLI):', 0, 300, 1, 243, (v) => { sli = 99 + v / 300; draw(); }, (v) => (99 + v / 300).toFixed(2) + '%')), gauge, out);
    const pos = (p) => ((p - 99) / 1) * 100 + '%';
    function draw() {
      gauge.innerHTML = '';
      gauge.append(h('div', { class: 'sla-bar' },
        h('i', { class: 'sla-fill' + (sli < 99.5 ? ' bad' : sli < 99.9 ? ' warn' : ''), style: { width: pos(sli) } }),
        h('b', { class: 'sla-mark sla', style: { left: pos(99.5) } }, 'SLA 99.5%'), h('b', { class: 'sla-mark slo', style: { left: pos(99.9) } }, 'SLO 99.9%')));
      const budget = REQ * 0.001, used = REQ * (1 - sli / 100);
      const left = Math.max(0, budget - used);
      out.innerHTML = `<p><b>SLI</b> (what we measured): ${sli.toFixed(2)}% of ${REQ.toLocaleString()} requests succeeded.<br><b>Error budget</b> (allowed by the 99.9% SLO): ${budget.toLocaleString()} failed requests → used ${Math.round(used).toLocaleString()}, left <b>${Math.round(left).toLocaleString()}</b>.</p>` +
        (sli >= 99.9 ? '<p style="color:var(--good)"><b>✅ Within SLO.</b> Budget left — ship features, run experiments.</p>'
          : sli >= 99.5 ? '<p style="color:var(--warn)"><b>⚠️ SLO missed, SLA still met.</b> Internal alarm: freeze risky launches and spend time on reliability.</p>'
            : '<p style="color:var(--bad)"><b>❌ SLA broken.</b> We owe customers credits/refunds — this is the contract.</p>') +
        '<p class="muted">SLO is set stricter than the SLA on purpose, so the team reacts long before money is at stake.</p>';
    }
    draw();
  };

  // =====================================================================
  // 7. CAP consistency vs ACID consistency
  // =====================================================================
  W['cap-acid'] = (root) => {
    root.append(h('div', { class: 'grid grid-2' },
      h('div', { class: 'card' }, h('h3', null, '🌐 C in CAP = all copies agree'), h('p', { html: 'After a write, <b>every reader</b> on <b>every replica</b> sees the new value. It’s about <b>copies in different places</b> staying in sync.' }), h('p', { class: 'small muted' }, 'Example: you change your profile name in Mumbai; a friend reading from the London replica must see the new name — or the system was “inconsistent” for a moment.'), h('p', { class: 'say-line' }, '“During a partition we chose availability, so replicas may be inconsistent for a few seconds.”')),
      h('div', { class: 'card' }, h('h3', null, '🧾 C in ACID = the rules always hold'), h('p', { html: 'A transaction takes the database from one <b>valid</b> state to another: constraints, foreign keys and checks are never broken. It can be on a <b>single machine</b>.' }), h('p', { class: 'small muted' }, 'Example: “balance can never go below 0” and “every order must point to a real user”. A transfer that would break a rule is rejected entirely.'), h('p', { class: 'say-line' }, '“ACID consistency guarantees the ledger never goes negative, even under concurrent transfers.”'))));
    root.append(h('p', { class: 'small' }, '🔑 Memory trick: CAP’s C is about ', h('b', null, 'Copies'), '. ACID’s C is about ', h('b', null, 'Correct rules'), '.'));
  };
})(window.SD);
