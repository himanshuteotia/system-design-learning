// Node.js playgrounds (systems): concurrency limits, libuv thread pool, blocking the loop, stream backpressure, EventEmitter.
(function (SD) {
  'use strict';
  const { h } = SD;
  const W = (SD.ndWidgets = SD.ndWidgets || {});
  const stat = (label, val) => h('div', { class: 'stat' }, label, ' ', h('b', null, val));

  // Draw a Gantt chart of tasks: [{ lane, start, end, cls, label }]
  function gantt(tasks, lanesN, total, laneName) {
    const wrap = h('div', { class: 'gt' });
    for (let l = 0; l < lanesN; l++) {
      const lane = h('div', { class: 'gt-lane' });
      tasks.filter((t) => t.lane === l).forEach((t) => lane.append(h('div', {
        class: 'gt-bar ' + (t.cls || ''), title: t.title || '',
        style: { left: (100 * t.start) / total + '%', width: Math.max(0.6, (100 * (t.end - t.start)) / total) + '%', animationDelay: Math.min(1.2, t.start / total) + 's' },
      }, t.label || '')));
      wrap.append(h('div', { class: 'gt-row' }, h('span', { class: 'gt-name' }, laneName(l)), lane));
    }
    const axis = h('div', { class: 'gt-axis' });
    for (let k = 0; k <= 4; k++) axis.append(h('span', { style: { left: k * 25 + '%' } }, Math.round((total * k) / 4) + 'ms'));
    wrap.append(h('div', { class: 'gt-row' }, h('span', { class: 'gt-name' }), axis));
    return wrap;
  }

  // ------------------------------------------------------------------
  // Concurrency control: sequential vs Promise.all vs a pool
  // ------------------------------------------------------------------
  W.concurrency = (root) => {
    let mode = 'pool', limit = 3, dbMax = 5, n = 12;
    let durations = [];
    const roll = () => { durations = Array.from({ length: n }, () => 150 + Math.round(Math.random() * 450)); };
    roll();
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> 12 jobs each make one DB query (150–600ms). The DB allows only <b>' + dbMax + '</b> connections at once. Compare the total time and what happens to the DB in each mode.' }));
    const modes = SD.kit.pills([['seq', '🐢 for…of + await'], ['all', '💥 Promise.all'], ['pool', '🎛️ Pool (limit N)']], mode, (v) => { mode = v; draw(); });
    const lim = SD.kit.slider('Pool limit', 1, 8, 1, limit, (v) => { limit = v; if (mode === 'pool') draw(); });
    const chart = h('div');
    const stats = h('div', { class: 'stats' });
    const codeBox = h('div');
    const note = h('div', { class: 'el-note' });
    root.append(h('div', { class: 'sim-controls' }, modes, lim, SD.kit.btn('🎲 New durations', () => { roll(); draw(); })), stats, chart, note, codeBox);
    const CODE = {
      seq: `for (const id of ids) {
  await processOrder(id);          // one at a time: safe, but slow
}`,
      all: `await Promise.all(ids.map((id) => processOrder(id)));  // all at once: fast... until it isn't`,
      pool: `async function pool(items, limit, worker) {
  const results = [];
  let next = 0;
  async function lane() {
    while (next < items.length) {
      const i = next++;                 // claim the next item (safe: JS is single-threaded)
      results[i] = await worker(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return results;
}

await pool(ids, ${'${LIMIT}'}, processOrder);`,
    };
    function draw() {
      const tasks = [];
      let total = 0, peak = 0, failed = 0;
      if (mode === 'seq') {
        let t = 0;
        durations.forEach((d, i) => { tasks.push({ lane: 0, start: t, end: t + d, label: '#' + (i + 1), cls: 'ok' }); t += d; });
        total = t; peak = 1;
      } else if (mode === 'all') {
        durations.forEach((d, i) => {
          const over = i >= dbMax;
          // everyone starts at t=0; the ones over the DB limit fail fast with "too many connections"
          tasks.push({ lane: i, start: 0, end: over ? 40 : d, label: over ? '✖' : '#' + (i + 1), cls: over ? 'err' : 'ok', title: over ? 'sorry, too many clients already' : '' });
          if (over) failed++;
        });
        total = Math.max(...tasks.map((t) => t.end)); peak = n;
      } else {
        const free = Array.from({ length: limit }, () => 0);
        durations.forEach((d, i) => {
          const lane = free.indexOf(Math.min(...free));
          tasks.push({ lane, start: free[lane], end: free[lane] + d, label: '#' + (i + 1), cls: limit > dbMax ? (lane >= dbMax ? 'err' : 'ok') : 'ok' });
          free[lane] += d;
        });
        total = Math.max(...free); peak = Math.min(limit, n);
        failed = limit > dbMax ? tasks.filter((t) => t.cls === 'err').length : 0;
      }
      const lanesN = mode === 'seq' ? 1 : mode === 'all' ? n : limit;
      chart.innerHTML = '';
      chart.append(gantt(tasks, lanesN, Math.max(total, 1), (l) => (mode === 'all' ? 'job ' + (l + 1) : 'lane ' + (l + 1))));
      stats.innerHTML = '';
      stats.append(stat('Total time', total + 'ms'), stat('Max in flight', peak), stat('DB connections allowed', dbMax), stat('Failed', failed));
      note.className = 'el-note' + (failed ? ' bad' : ' good');
      note.innerHTML = mode === 'seq' ? '🐢 Safe and in order, but total time is the <b>sum</b> of all jobs. Use this only when each step depends on the last one.'
        : mode === 'all' ? `💥 All ${n} start at once. Total time is the <b>slowest</b> job — but ${failed} jobs blew past the DB’s connection limit. At 10,000 items this is how you get <code>EMFILE</code>, <code>ECONNRESET</code>, 429s and a paged on-call engineer. And remember: <code>Promise.all</code> rejects on the first failure, but the other in-flight jobs <b>keep running</b>.`
          : failed ? `⚠️ A limit of ${limit} is higher than the DB allows (${dbMax}). Keep the pool at or below what the downstream can take.`
            : `🎛️ At most <b>${limit}</b> jobs are in flight. Total time ≈ sum ÷ ${limit}, and the DB never sees more than it can handle. This is what <code>p-limit</code> and friends do.`;
      codeBox.innerHTML = '';
      codeBox.append(SD.ndCode(CODE[mode].replace('${LIMIT}', limit), 'js'));
    }
    draw();
  };

  // ------------------------------------------------------------------
  // libuv thread pool
  // ------------------------------------------------------------------
  W.threadpool = (root) => {
    let size = 4, jobs = 6, net = true;
    const JOB_MS = 400;
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> run 6 <code>crypto.pbkdf2</code> hashes with the default pool of 4 threads. Then raise <code>UV_THREADPOOL_SIZE</code>. Notice the HTTP request never waits for the pool — sockets use the OS’s async I/O (epoll / kqueue / IOCP), not threads.' }));
    const s1 = SD.kit.slider('UV_THREADPOOL_SIZE', 1, 8, 1, size, (v) => { size = v; draw(); });
    const s2 = SD.kit.slider('pbkdf2 calls', 1, 12, 1, jobs, (v) => { jobs = v; draw(); });
    const nt = SD.kit.toggle('Also make an HTTP request', (v) => { net = v; draw(); }, net);
    const chart = h('div');
    const stats = h('div', { class: 'stats' });
    const note = h('div', { class: 'el-note' });
    const codeBox = h('div');
    root.append(h('div', { class: 'sim-controls' }, s1, s2, nt), stats, chart, note, codeBox);
    function draw() {
      const tasks = [];
      const free = Array.from({ length: size }, () => 0);
      const ends = [];
      for (let i = 0; i < jobs; i++) {
        const lane = free.indexOf(Math.min(...free));
        const start = free[lane];
        tasks.push({ lane, start, end: start + JOB_MS, label: 'hash ' + (i + 1), cls: start ? 'wait' : 'ok', title: start ? `queued for ${start}ms` : '' });
        free[lane] += JOB_MS; ends.push(start + JOB_MS);
      }
      const total = Math.max(...free, net ? 250 : 0);
      if (net) tasks.push({ lane: size, start: 0, end: 250, label: 'GET /api', cls: 'net' });
      chart.innerHTML = '';
      chart.append(gantt(tasks, size + (net ? 1 : 0), total, (l) => (l < size ? 'thread ' + (l + 1) : '🌐 OS (epoll)')));
      const waves = Math.ceil(jobs / size);
      stats.innerHTML = '';
      stats.append(stat('Threads', size), stat('Waves', waves), stat('All hashes done', Math.max(...ends) + 'ms'), stat('Slowest wait in queue', Math.max(0, ...tasks.filter((t) => t.lane < size).map((t) => t.start)) + 'ms'));
      note.innerHTML = waves > 1 ? `⏳ Only ${size} hashes run at once; the other ${jobs - size} wait in libuv’s queue, so they finish in <b>${waves} waves</b>. The same queue is shared by <code>fs.*</code>, <code>dns.lookup</code> and <code>zlib</code> — one slow disk can delay your password checks.`
        : `✅ Every hash gets its own thread, so they all finish together (~${JOB_MS}ms). More threads only help up to the number of CPU cores for CPU-bound work like hashing.`;
      codeBox.innerHTML = '';
      codeBox.append(SD.ndCode(`// UV_THREADPOOL_SIZE=${size} node hash.js   (set it before the pool is first used)
const crypto = require('node:crypto');
const start = Date.now();
for (let i = 1; i <= ${jobs}; i++) {
  crypto.pbkdf2('secret', 'salt', 100_000, 64, 'sha512', () => {
    console.log(\`hash \${i} done after \${Date.now() - start}ms\`);
  });
}${net ? "\nfetch('https://example.com').then(() => console.log('HTTP done — never queued behind the pool'));" : ''}`, 'js'));
    }
    draw();
  };

  // ------------------------------------------------------------------
  // Blocking the event loop
  // ------------------------------------------------------------------
  W.blocking = (root) => {
    const alive = SD.alive();
    let fix = 'sync', running = false;
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> requests to <code>/fast</code> arrive every 150ms and take 10ms each. Press <b>Send /report</b>, which does 1.5s of CPU work. With the <b>sync</b> version every other user freezes. Switch to <b>worker thread</b> or <b>chunked</b> and try again.' }));
    const modes = SD.kit.pills([['sync', '🧱 Sync loop (blocks)'], ['chunk', '🧩 Chunked with setImmediate'], ['worker', '🧵 Worker thread']], fix, (v) => { fix = v; });
    const btn = SD.kit.btn('📊 Send /report (1.5s of CPU)', () => heavy(), 'primary');
    const lane = h('div', { class: 'bl-lane' });
    const wlane = h('div', { class: 'bl-lane bl-worker' });
    const lagEl = h('b', null, '0ms');
    const p99El = h('b', null, '—');
    const chartWrap = h('div', { class: 'bl-chart' });
    const log = SD.kit.log();
    root.append(h('div', { class: 'sim-controls' }, modes, btn),
      h('div', { class: 'stats' }, h('div', { class: 'stat' }, 'Event loop lag ', lagEl), h('div', { class: 'stat' }, 'Worst /fast latency (last 20) ', p99El)),
      h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '🧵 Main thread (last 6s)'), lane,
      h('div', { class: 'mini-title', style: { marginTop: '8px' } }, '👷 Worker thread'), wlane,
      h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '⏱ /fast response times'), chartWrap, h('div', { class: 'sim-footer' }, log));
    // virtual clock, 1 tick = 10ms of simulated time, drawn in real time
    const WINDOW = 6000, STEP = 50;
    let now = 0, busyUntil = 0, queue = [], blocks = [], wblocks = [], lat = [], lag = 0, reportLeft = 0, workerUntil = 0;
    function heavy() {
      if (running) { log.add('A report is already running.', 'warn'); return; }
      running = true;
      if (fix === 'sync') { const s = Math.max(now, busyUntil); busyUntil = s + 1500; blocks.push({ s, e: busyUntil, cls: 'heavy' }); log.add('🧱 /report started a 1.5s synchronous loop. Nothing else can run on the main thread until it ends.', 'bad'); SD.after(() => { running = false; }, 1500 + 200); }
      else if (fix === 'chunk') { reportLeft = 1500; log.add('🧩 /report does 1.5s of work in 25ms slices, yielding with setImmediate between slices so other requests can interleave.', 'warn'); }
      else { workerUntil = now + 1500; wblocks.push({ s: now, e: workerUntil, cls: 'heavy' }); log.add('🧵 /report posted the work to a worker thread. The main thread stays free.', 'good'); SD.after(() => { running = false; log.add('🧵 Worker posted the result back; main thread sent the response.', 'good'); }, 1500); }
    }
    function tick() {
      if (!alive()) return;
      now += STEP;
      if (now % 150 === 0) queue.push(now);
      // the main thread is free whenever busyUntil <= now
      if (fix === 'chunk' && reportLeft > 0 && busyUntil <= now) {
        const slice = Math.min(25, reportLeft); reportLeft -= slice;
        blocks.push({ s: now, e: now + slice, cls: 'heavy' }); busyUntil = now + slice;
        if (!reportLeft) { running = false; log.add('🧩 /report finished (a bit slower overall, but nobody froze).', 'good'); }
      }
      while (queue.length && busyUntil <= now + STEP) {
        const arrived = queue.shift();
        const s = Math.max(arrived, busyUntil, now);
        busyUntil = s + 10;
        blocks.push({ s, e: s + 10, cls: 'fast' });
        lat.push({ t: arrived, ms: s + 10 - arrived });
        if (fix === 'chunk' && reportLeft > 0) break;
      }
      lag = Math.max(0, busyUntil - now - STEP);
      blocks = blocks.filter((b) => b.e > now - WINDOW); wblocks = wblocks.filter((b) => b.e > now - WINDOW); lat = lat.filter((l) => l.t > now - WINDOW);
      paint();
    }
    function paint() {
      const x = (t) => ((t - (now - WINDOW)) / WINDOW) * 100 + '%';
      const w = (b) => Math.max(0.4, ((Math.min(b.e, now) - b.s) / WINDOW) * 100) + '%';
      lane.innerHTML = ''; wlane.innerHTML = '';
      blocks.forEach((b) => { if (b.s < now) lane.append(h('i', { class: b.cls, style: { left: x(b.s), width: w(b) } })); });
      wblocks.forEach((b) => { if (b.s < now) wlane.append(h('i', { class: b.cls, style: { left: x(b.s), width: w(b) } })); });
      lagEl.textContent = Math.round(lag) + 'ms';
      lagEl.style.color = lag > 100 ? 'var(--bad)' : '';
      const recent = lat.slice(-20).map((l) => l.ms);
      p99El.textContent = recent.length ? Math.max(...recent) + 'ms' : '—';
      p99El.style.color = recent.length && Math.max(...recent) > 200 ? 'var(--bad)' : '';
      chartWrap.innerHTML = '';
      const max = Math.max(200, ...lat.map((l) => l.ms));
      lat.forEach((l) => chartWrap.append(h('i', { class: l.ms > 200 ? 'slow' : '', title: l.ms + 'ms', style: { left: x(l.t), height: Math.max(3, (l.ms / max) * 100) + '%' } })));
    }
    SD.every(tick, STEP);
    log.add('Server running. Fast requests take ~10ms each.');
  };

  // ------------------------------------------------------------------
  // Stream backpressure
  // ------------------------------------------------------------------
  W.backpressure = (root) => {
    const alive = SD.alive();
    let respect = true, prodRate = 8, consRate = 3, running = true;
    const HWM = 16; // chunks (think 16 × 64KB = 1MB)
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> the producer (reading a file) is faster than the consumer (a slow network socket). With backpressure on, the producer <b>pauses</b> when <code>write()</code> returns <code>false</code> and resumes on <code>\'drain\'</code>. Turn it off and watch memory grow without limit.' }));
    const bp = SD.kit.toggle('Respect backpressure', (v) => { respect = v; reset(); }, respect);
    const s1 = SD.kit.slider('Producer speed', 1, 12, 1, prodRate, (v) => { prodRate = v; });
    const s2 = SD.kit.slider('Consumer speed', 1, 12, 1, consRate, (v) => { consRate = v; });
    const pause = SD.kit.btn('⏸ Pause', () => { running = !running; pause.textContent = running ? '⏸ Pause' : '▶ Resume'; });
    const prod = SD.kit.box('📄', 'Readable (file)');
    const cons = SD.kit.box('🌐', 'Writable (socket)');
    const buf = h('div', { class: 'bp-buf' });
    const fill = h('div', { class: 'bp-fill' });
    const hwm = h('div', { class: 'bp-hwm', style: { bottom: '50%' } }, h('span', null, 'highWaterMark'));
    buf.append(fill, hwm);
    const memEl = h('b', null, '0 KB');
    const stateEl = h('b', null, 'flowing');
    const sentEl = h('b', null, '0');
    const log = SD.kit.log();
    root.append(h('div', { class: 'sim-controls' }, bp, s1, s2, pause),
      h('div', { class: 'bp-row' }, prod, h('div', { class: 'bp-arrow' }, '→ write(chunk) →'), h('div', { class: 'bp-bufwrap' }, h('div', { class: 'mini-title' }, 'Writable buffer'), buf), h('div', { class: 'bp-arrow' }, '→'), cons),
      h('div', { class: 'stats' }, h('div', { class: 'stat' }, 'Buffered in memory ', memEl), h('div', { class: 'stat' }, 'Producer ', stateEl), h('div', { class: 'stat' }, 'Chunks delivered ', sentEl)),
      SD.ndCode(`const { pipeline } = require('node:stream/promises');
// pipeline() wires up backpressure (and error cleanup) for you:
await pipeline(fs.createReadStream('big.log'), socket);

// by hand, this is what it does:
readable.on('data', (chunk) => {
  const ok = writable.write(chunk);   // false = "my buffer is past highWaterMark"
  if (!ok) {
    readable.pause();                 // stop reading...
    writable.once('drain', () => readable.resume()); // ...until the buffer empties
  }
});`, 'js'), h('div', { class: 'sim-footer' }, log));
    let level = 0, sent = 0, paused = false, acc1 = 0, acc2 = 0;
    function reset() { level = 0; sent = 0; paused = false; log.clear(); log.add(respect ? 'Backpressure ON: the producer will pause at the highWaterMark.' : 'Backpressure OFF: write() returns false, but we ignore it and keep pushing.', respect ? 'good' : 'warn'); }
    function step() {
      if (!alive() || !running) return;
      acc1 += prodRate / 10; acc2 += consRate / 10;
      while (acc2 >= 1) { acc2--; if (level > 0) { level--; sent++; } }
      if (paused && level === 0) { paused = false; log.add("💧 'drain' fired: buffer is empty, producer resumes.", 'good'); }
      while (acc1 >= 1) {
        acc1--;
        if (paused) break;
        level++;
        if (level >= HWM && respect && !paused) { paused = true; log.add('✋ write() returned false → producer paused.', 'warn'); }
      }
      if (!respect && level > HWM * 4 && level % 16 === 0) log.add(`🔥 ${level * 64} KB buffered and climbing. On a real 10GB file this ends in “JavaScript heap out of memory”.`, 'bad');
      const pct = Math.min(100, (level / (HWM * 2)) * 100);
      fill.style.height = pct + '%';
      fill.classList.toggle('over', level > HWM);
      memEl.textContent = level * 64 >= 1024 ? (level * 64 / 1024).toFixed(1) + ' MB' : level * 64 + ' KB';
      memEl.style.color = level > HWM * 2 ? 'var(--bad)' : '';
      stateEl.textContent = paused ? 'paused ⏸' : 'flowing ▶';
      sentEl.textContent = sent;
      prod.classList.toggle('working', !paused);
      cons.classList.toggle('working', level > 0);
    }
    reset();
    SD.every(step, 100);
  };

  // ------------------------------------------------------------------
  // EventEmitter playground
  // ------------------------------------------------------------------
  W.emitter = (root) => {
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> add a couple of <code>on</code> and <code>once</code> listeners to <code>order</code>, then emit it twice. Notice listeners run <b>synchronously, in order</b>, and <code>once</code> removes itself. Then emit <code>error</code> with no listener.' }));
    let listeners, n, crashed;
    const lsBox = h('div', { class: 'em-ls' });
    const codeLines = [];
    const codeBox = h('div');
    const log = SD.kit.log();
    const ctl = h('div', { class: 'sim-controls' });
    root.append(ctl, h('div', { class: 'ps-grid' }, h('div', null, h('div', { class: 'mini-title' }, '👂 Listeners on orders'), lsBox), h('div', null, h('div', { class: 'mini-title' }, '📜 Code so far'), codeBox)), h('div', { class: 'sim-footer' }, log));
    function reset() { listeners = []; n = 0; crashed = false; codeLines.length = 0; codeLines.push("const { EventEmitter } = require('node:events');", 'const orders = new EventEmitter();'); log.clear(); paint(); }
    function add(ev, once) {
      if (crashed) return;
      n++;
      listeners.push({ ev, once, id: n });
      codeLines.push(`orders.${once ? 'once' : 'on'}('${ev}', ${ev === 'error' ? 'err' : 'order'} => console.log('listener ${n}'${ev === 'error' ? ', err.message' : ''}));`);
      const count = listeners.filter((l) => l.ev === ev).length;
      if (count > 10) log.add(`⚠️ MaxListenersExceededWarning: Possible EventEmitter memory leak detected. ${count} ${ev} listeners added. Use emitter.setMaxListeners() to increase limit`, 'warn');
      paint();
    }
    function emit(ev) {
      if (crashed) return;
      codeLines.push(`orders.emit('${ev}'${ev === 'error' ? ", new Error('payment failed')" : ', { id: 7 }'});`);
      const ls = listeners.filter((l) => l.ev === ev);
      log.add(`emit('${ev}') — calling ${ls.length} listener(s) synchronously…`);
      if (ev === 'error' && !ls.length) {
        crashed = true;
        log.add("💥 Uncaught Error: payment failed — an 'error' event with no listener is THROWN. The process crashes.", 'bad');
        paint(); return;
      }
      ls.forEach((l) => { log.add(`  → listener ${l.id}${l.once ? ' (once → removed)' : ''}`, 'good'); if (l.once) listeners.splice(listeners.indexOf(l), 1); });
      log.add(`emit() returned ${ls.length > 0} — and only now does the next line of code run.`);
      paint();
    }
    function paint() {
      lsBox.innerHTML = '';
      ['order', 'error'].forEach((ev) => {
        const ls = listeners.filter((l) => l.ev === ev);
        lsBox.append(h('div', { class: 'em-ev' }, h('b', null, `'${ev}'`), h('span', { class: 'muted small' }, ` · ${ls.length} listener(s)`),
          h('div', { class: 'el-q-items' }, ls.length ? ls.map((l) => h('span', { class: 'el-chip ' + (l.once ? 'k-immediate' : 'k-then') }, `${l.once ? 'once' : 'on'} #${l.id}`)) : h('span', { class: 'el-empty' }, '—'))));
      });
      if (crashed) lsBox.append(h('div', { class: 'el-note bad' }, '💥 Process crashed. Press Reset.'));
      codeBox.innerHTML = '';
      codeBox.append(SD.ndCode(codeLines.slice(-12).join('\n'), 'js'));
    }
    ctl.append(SD.kit.btn("on('order')", () => add('order', false)), SD.kit.btn("once('order')", () => add('order', true)), SD.kit.btn("on('error')", () => add('error', false)),
      SD.kit.btn("emit('order')", () => emit('order'), 'primary'), SD.kit.btn("emit('error')", () => emit('error'), 'bad'),
      SD.kit.btn('+11 listeners', () => { for (let k = 0; k < 11; k++) add('order', false); }), SD.kit.btn('↺ Reset', reset));
    reset();
  };
})(window.SD);
