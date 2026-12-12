// Custom interactive widgets for interview questions.
(function (SD) {
  'use strict';
  const { h, kit } = SD;

  // =====================================================================
  // Kafka vs RabbitMQ — same messages, two very different behaviours
  // =====================================================================
  SD.widgets['kafka-rabbit'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'kr-stage');
    let id = 0, auto = null;
    const log = []; // Kafka keeps everything
    const groups = [
      { name: '📊 Analytics', off: 0, speed: 600, last: 0, cls: 'g1' },
      { name: '📧 Email', off: 0, speed: 1700, last: 0, cls: 'g2' },
    ];
    let queue = [], acked = 0;
    const workers = [{ name: 'Worker 1', job: null, start: 0 }, { name: 'Worker 2', job: null, start: 0 }];

    const kPanel = h('div', { class: 'kr-panel' });
    const rPanel = h('div', { class: 'kr-panel' });
    stage.append(kPanel, rPanel);
    const msgLog = kit.log();
    footer.append(msgLog);

    function send(n = 1) {
      for (let k = 0; k < n; k++) { id++; log.push(id); queue.push(id); }
    }
    function tick() {
      const now = performance.now();
      groups.forEach((g) => { if (g.off < log.length && now - g.last >= g.speed) { g.off++; g.last = now; } });
      workers.forEach((w) => {
        if (w.job && now - w.start >= 1100) { acked++; w.job = null; }
        if (!w.job && queue.length) { w.job = queue.shift(); w.start = now; }
      });
      render();
    }
    function render() {
      const first = Math.max(0, log.length - 14);
      kPanel.innerHTML = '';
      kPanel.append(
        h('h4', null, '🪵 Kafka — a log (like a diary)'),
        h('div', { class: 'small muted' }, 'Messages are appended and KEPT. Each group remembers its own page number (offset).'),
        h('div', { class: 'klog' }, log.length ? log.slice(first).map((m, k) => {
          const off = first + k;
          const marks = groups.filter((g) => g.off === off).map((g) => h('span', { class: 'kmark ' + g.cls }, g.name.split(' ')[0]));
          const readBy = groups.filter((g) => g.off > off).length;
          return h('div', { class: 'kcell' + (readBy === 2 ? ' read2' : readBy ? ' read1' : '') }, h('b', null, '#' + m), h('small', null, 'offset ' + off), h('div', { class: 'kmarks' }, marks));
        }) : h('span', { class: 'small muted' }, 'empty — send a message')),
        h('div', { class: 'kgroups' }, groups.map((g) => h('div', { class: 'kgroup ' + g.cls },
          h('b', null, g.name), ` read ${g.off}/${log.length}`,
          h('button', { class: 'btn', type: 'button', onclick: () => { g.off = 0; msgLog.add(`⏪ ${g.name} rewound to offset 0 — it re-reads everything. Possible because Kafka never deleted anything.`, 'good'); } }, '⏪ Replay')))));
      rPanel.innerHTML = '';
      rPanel.append(
        h('h4', null, '🐰 RabbitMQ — a queue (like a to-do list)'),
        h('div', { class: 'small muted' }, 'A worker takes a message, finishes, says “done” (ack) → the message is DELETED.'),
        h('div', { class: 'rqueue' }, queue.length ? queue.slice(0, 18).map((m) => h('span', { class: 'ticket' }, '✉️ #' + m)) : h('span', { class: 'small muted' }, 'queue empty')),
        h('div', { class: 'kgroups' }, workers.map((w) => h('div', { class: 'kgroup' }, h('b', null, '👷 ' + w.name), w.job ? ` working on #${w.job}` : ' idle'))),
        h('div', { class: 'small' }, `🗑️ Acked & deleted: ${acked}`),
        h('button', { class: 'btn', type: 'button', onclick: () => msgLog.add('❌ RabbitMQ can’t replay: done messages are gone. (You’d need to store them yourself.)', 'bad') }, '⏪ Replay?'));
    }
    controls.append(
      kit.btn('✉️ Send 1 message', () => send(1), 'primary'),
      kit.btn('Send 10', () => send(10)),
      kit.toggle('Auto send', (v) => { if (v) auto = SD.every(() => send(1), 700); else clearInterval(auto); }));
    msgLog.add('The same messages go to both. Watch: Kafka keeps them, RabbitMQ deletes them after work is done. In Kafka, two groups each get EVERY message; in RabbitMQ two workers SHARE the work.');
    SD.every(tick, 100);
    render();
  };

  // =====================================================================
  // TCP vs UDP — one packet gets lost on the way
  // =====================================================================
  SD.widgets['tcp-udp'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'tu-stage');
    const alive = SD.alive();
    const mkLane = (name) => {
      const snd = kit.box('📤', name + ' sender'), rcv = kit.box('📥', name + ' receiver');
      const wireEl = h('div', { class: 'wire' });
      const row = h('div', { class: 'tu-row' }, h('div', { class: 'tu-name' }, name), snd, wireEl, rcv);
      stage.append(row);
      return { snd, rcv, wireEl, got: [], name };
    };
    const tcp = mkLane('TCP'), udp = mkLane('UDP');
    const log = kit.log();
    const tTcp = kit.stat('TCP finished in'), tUdp = kit.stat('UDP finished in');
    footer.append(h('div', { class: 'stats' }, tTcp, tUdp), log);
    let busy = false, lose = true;

    const show = (lane, note) => {
      lane.rcv.sub.innerHTML = lane.got.map((n) => `<span class="pk">${n}</span>`).join('') + (note ? `<div>${note}</div>` : '');
    };
    async function packet(lane, n, ms, lost) {
      if (lost) {
        await SD.fly(lane.wireEl.parentElement, lane.snd, lane.wireEl, { label: '#' + n, ms: ms / 2, cls: 'bad' });
        return false;
      }
      await SD.fly(lane.wireEl.parentElement, lane.snd, lane.rcv, { label: '#' + n, ms });
      return true;
    }
    async function runUdp() {
      const t0 = performance.now();
      udp.got = []; show(udp);
      await Promise.all([1, 2, 3, 4, 5, 6].map(async (n) => {
        await SD.sleep(n * 160);
        const ok = await packet(udp, n, n === 5 ? 500 : 900, lose && n === 3);
        if (!alive()) return;
        if (ok) { udp.got.push(n); show(udp); }
      }));
      if (!alive()) return;
      tUdp.set(Math.round(performance.now() - t0) + ' ms (demo time)');
      show(udp, lose ? '#3 lost forever · order: as it arrived' : 'all arrived (this time)');
      log.add(`🏎️ UDP: just fired packets. Got <b>${udp.got.join(', ')}</b>. ${lose ? '#3 is simply missing, and nobody resends it.' : ''} Fast, simple — fine for video calls & games.`, 'warn');
    }
    async function runTcp() {
      const t0 = performance.now();
      tcp.got = []; show(tcp);
      const par = tcp.wireEl.parentElement;
      await SD.fly(par, tcp.snd, tcp.rcv, { label: 'SYN', ms: 450 }); if (!alive()) return;
      await SD.fly(par, tcp.rcv, tcp.snd, { label: 'SYN-ACK', ms: 450, cls: 'ok' }); if (!alive()) return;
      await SD.fly(par, tcp.snd, tcp.rcv, { label: 'ACK', ms: 450 }); if (!alive()) return;
      log.add('🤝 TCP first does a handshake (SYN → SYN-ACK → ACK) — “are you there? yes! ok, sending.”');
      const buffer = new Set();
      const deliver = () => { let next = tcp.got.length + 1; while (buffer.has(next)) { tcp.got.push(next); buffer.delete(next); next++; } show(tcp, buffer.size ? `waiting in buffer: ${[...buffer].join(', ')}` : ''); };
      await Promise.all([1, 2, 3, 4, 5, 6].map(async (n) => {
        await SD.sleep(n * 160);
        const ok = await packet(tcp, n, n === 5 ? 500 : 900, lose && n === 3);
        if (!alive()) return;
        if (ok) { buffer.add(n); deliver(); }
      }));
      if (!alive()) return;
      if (lose) {
        log.add('⏰ TCP sender: “No ACK for #3… resending.” Receiver holds 4, 5, 6 until 3 arrives, so the app sees them <b>in order</b>.');
        await SD.sleep(500);
        await packet(tcp, 3, 900, false); if (!alive()) return;
        buffer.add(3); deliver();
      }
      tTcp.set(Math.round(performance.now() - t0) + ' ms (demo time)');
      show(tcp, '✅ all 6, in order');
      log.add(`🛡️ TCP: got <b>${tcp.got.join(', ')}</b> — complete and ordered, but slower. Used for web pages, APIs, payments.`, 'good');
    }
    controls.append(
      kit.btn('▶ Send 6 packets on both', async () => {
        if (busy) return;
        busy = true; log.clear();
        await Promise.all([runTcp(), runUdp()]);
        busy = false;
      }, 'primary'),
      kit.toggle('Network loses packet #3', (v) => { lose = v; }, true));
  };

  // =====================================================================
  // Availability "nines" + chained vs redundant parts
  // =====================================================================
  SD.widgets.nines = (root) => {
    const { controls, stage } = kit.shell(root);
    const LEVELS = ['99', '99.9', '99.95', '99.99', '99.999'];
    let lvl = '99.9', part = 99.9, count = 2;
    const fmt = (sec) => {
      if (sec >= 86400) return (sec / 86400).toFixed(1) + ' days';
      if (sec >= 3600) return (sec / 3600).toFixed(1) + ' hours';
      if (sec >= 60) return (sec / 60).toFixed(1) + ' min';
      return sec.toFixed(1) + ' sec';
    };
    const out = h('div'), calc = h('div', { class: 'nines-calc' });
    stage.append(out, calc);
    function render() {
      const down = 1 - +lvl / 100;
      const per = [['per year', 365 * 86400], ['per month', 30 * 86400], ['per week', 7 * 86400], ['per day', 86400]];
      out.innerHTML = '';
      out.append(h('div', { class: 'mini-title' }, `${lvl}% uptime means you may be down…`),
        h('div', { class: 'nines-grid' }, per.map(([l, sec]) => h('div', { class: 'stat' }, h('span', null, l), h('b', null, fmt(sec * down))))),
        h('div', { class: 'bar', style: { height: '14px' } }, h('i', { style: { width: Math.max(2, Math.min(100, (Math.log10(1 / down) - 1) * 25)) + '%' } })),
        h('p', { class: 'small muted', style: { marginTop: '6px' } }, 'Every extra “9” = 10× less downtime — and usually much more cost and effort.'));
      const a = part / 100;
      const chain = Math.pow(a, count) * 100;
      const redundant = (1 - Math.pow(1 - a, count)) * 100;
      calc.innerHTML = '';
      calc.append(h('div', { class: 'mini-title' }, 'Combine parts'),
        h('div', { class: 'nines-grid' },
          h('div', { class: 'stat' }, h('span', null, `🔗 ${count} in a chain (all must work)`), h('b', { style: { color: 'var(--bad)' } }, chain.toFixed(4) + '%')),
          h('div', { class: 'stat' }, h('span', null, `👯 ${count} copies (any one is enough)`), h('b', { style: { color: 'var(--good)' } }, redundant.toFixed(6) + '%'))),
        h('p', { class: 'small muted' }, 'Chain: each part adds a way to fail, so availability goes DOWN. Copies: all must fail at once, so it goes way UP. That’s why we add replicas.'));
    }
    controls.append(
      kit.pills(LEVELS.map((l) => [l, l + '%']), lvl, (v) => { lvl = v; render(); }),
      kit.slider('Each part:', 0, 3, 1, 1, (v) => { part = [99, 99.9, 99.99, 99.999][v]; render(); }, (v) => [99, 99.9, 99.99, 99.999][v] + '%'),
      kit.slider('Number of parts:', 2, 5, 1, count, (v) => { count = v; render(); }));
    render();
  };

  // =====================================================================
  // Back-of-the-envelope estimation calculator
  // =====================================================================
  SD.widgets.estimate = (root, o) => {
    const { controls, stage } = kit.shell(root);
    const DAU = [1e5, 1e6, 1e7, 5e7, 1e8, 5e8, 1e9];
    const SIZE = [0.1, 0.5, 1, 10, 100, 1000, 5000]; // KB
    const st = { dau: o.dau ?? 4, writes: o.writes ?? 2, ratio: o.ratio ?? 10, size: o.size ?? 2, years: o.years ?? 5 };
    const n = (x) => x >= 1e12 ? (x / 1e12).toFixed(1) + 'T' : x >= 1e9 ? (x / 1e9).toFixed(1) + 'B' : x >= 1e6 ? (x / 1e6).toFixed(1) + 'M' : x >= 1e3 ? (x / 1e3).toFixed(1) + 'K' : x.toFixed(x < 10 ? 1 : 0);
    const bytes = (kb) => kb >= 1e9 ? (kb / 1e9).toFixed(1) + ' TB' : kb >= 1e6 ? (kb / 1e6).toFixed(1) + ' GB' : kb >= 1e3 ? (kb / 1e3).toFixed(1) + ' MB' : kb.toFixed(1) + ' KB';
    const out = h('div', { class: 'est-out' });
    stage.append(o.label ? h('div', { class: 'mini-title' }, o.label) : '', out);
    function render() {
      const dau = DAU[st.dau], size = SIZE[st.size];
      const wDay = dau * st.writes, wps = wDay / 86400, rps = wps * st.ratio;
      const perDay = wDay * size, total = perDay * 365 * st.years;
      const rows = [
        ['✍️ Writes per second', `${n(dau)} users × ${st.writes} writes ÷ 86,400 sec`, n(wps) + '/s'],
        ['👀 Reads per second', `writes × ${st.ratio} (read:write ratio)`, n(rps) + '/s'],
        ['🔥 Peak traffic', 'average × ~3 (busy hours)', n((wps + rps) * 3) + '/s'],
        ['💾 New data per day', `${n(wDay)} writes × ${size >= 1000 ? size / 1000 + ' MB' : size + ' KB'}`, bytes(perDay)],
        [`🗄️ Storage for ${st.years} years`, 'per day × 365 × years', bytes(total)],
        ['🌐 Read bandwidth', 'reads/sec × size', bytes(rps * size) + '/s'],
      ];
      out.innerHTML = '';
      rows.forEach(([a, how, v]) => out.append(h('div', { class: 'est-row' }, h('b', null, a), h('span', { class: 'muted small' }, how), h('span', { class: 'est-v' }, v))));
      out.append(h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Tip: round hard. 86,400 sec/day ≈ 100K. Interviewers want the order of magnitude, not exact math.'));
    }
    controls.append(
      kit.slider('👥 Daily users:', 0, DAU.length - 1, 1, st.dau, (v) => { st.dau = v; render(); }, (v) => n(DAU[v])),
      kit.slider('✍️ Writes / user / day:', 1, 50, 1, st.writes, (v) => { st.writes = v; render(); }),
      kit.slider('📖 Reads per write:', 1, 100, 1, st.ratio, (v) => { st.ratio = v; render(); }, (v) => v + '×'),
      kit.slider('📦 Size per item:', 0, SIZE.length - 1, 1, st.size, (v) => { st.size = v; render(); }, (v) => (SIZE[v] >= 1000 ? SIZE[v] / 1000 + ' MB' : SIZE[v] + ' KB')),
      kit.slider('📅 Keep for:', 1, 10, 1, st.years, (v) => { st.years = v; render(); }, (v) => v + ' yrs'));
    render();
  };

  // =====================================================================
  // Latency numbers on a human scale
  // =====================================================================
  SD.widgets.latency = (root) => {
    const { controls, stage } = kit.shell(root);
    const ITEMS = [
      ['L1 CPU cache', 1, '🧠'], ['Main memory (RAM)', 100, '💭'], ['Read 1 MB from RAM', 3000, '📄'],
      ['Redis / memcached call (same DC)', 300000, '⚡'], ['SSD random read', 100000, '💾'], ['Round trip in same data center', 500000, '🏢'],
      ['Read 1 MB from SSD', 1000000, '📚'], ['Spinning disk seek', 10000000, '💿'], ['US ↔ Europe round trip', 150000000, '🌍'],
    ].sort((a, b) => a[1] - b[1]);
    let human = false;
    const list = h('div', { class: 'lat-list' });
    stage.append(list);
    const real = (ns) => ns >= 1e6 ? ns / 1e6 + ' ms' : ns >= 1e3 ? ns / 1e3 + ' µs' : ns + ' ns';
    const hum = (ns) => { const sec = ns; if (sec >= 31536000) return (sec / 31536000).toFixed(1) + ' years'; if (sec >= 86400) return (sec / 86400).toFixed(1) + ' days'; if (sec >= 3600) return (sec / 3600).toFixed(1) + ' hours'; if (sec >= 60) return (sec / 60).toFixed(1) + ' minutes'; return sec + ' seconds'; };
    function render() {
      list.innerHTML = '';
      ITEMS.forEach(([l, ns, e]) => list.append(h('div', { class: 'lat-row' },
        h('span', null, e, ' ', l),
        h('div', { class: 'bar' }, h('i', { style: { width: Math.max(2, (Math.log10(ns) / Math.log10(2e8)) * 100) + '%', background: ns >= 1e6 ? 'var(--bad)' : ns >= 1e4 ? 'var(--warn)' : 'var(--good)' } })),
        h('b', null, human ? hum(ns) : real(ns)))));
    }
    controls.append(kit.toggle('🧍 Human scale: pretend 1 ns = 1 second', (v) => { human = v; render(); }),
      h('span', { class: 'small muted' }, 'Bars are on a log scale — each step is ~10× slower.'));
    render();
  };
})(window.SD);
