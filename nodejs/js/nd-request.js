// "A request's journey": an animated, step-by-step story of how Node handles HTTP requests
// with one thread — kernel → event loop → your handler → database → back to the client.
(function (SD) {
  'use strict';
  const { h } = SD;
  const W = (SD.ndWidgets = SD.ndWidgets || {});

  // ------------------------------------------------------------------
  // Scenarios. Each is a list of requests; the model turns them into steps.
  // ------------------------------------------------------------------
  const SCENARIOS = {
    one: {
      name: '1️⃣ One request',
      about: 'A single <code>GET /users/42</code>. Follow it from the network card to the database and back. Notice how little of the 20ms the main thread actually spends working.',
      reqs: [{ id: 'A', path: 'GET /users/42', at: 0, kind: 'db', wait: 20 }],
    },
    many: {
      name: '3️⃣ Three at once',
      about: 'Three requests arrive almost together. One thread handles all three by <b>never waiting</b>: while the database works on one, the loop serves the others. Responses even come back out of order.',
      reqs: [{ id: 'A', path: 'GET /users/42', at: 0, kind: 'db', wait: 20 }, { id: 'B', path: 'GET /orders?user=7', at: 0.4, kind: 'db', wait: 9 }, { id: 'C', path: 'POST /cart', at: 0.9, kind: 'db', wait: 14 }],
    },
    file: {
      name: '📁 A file read',
      about: 'Sockets use the kernel’s async I/O, but file reads can’t — so <code>fs.readFile</code> runs on a <b>libuv thread-pool</b> thread. The main thread still never waits.',
      reqs: [{ id: 'A', path: 'GET /report.pdf', at: 0, kind: 'file', wait: 8 }, { id: 'B', path: 'GET /users/42', at: 0.3, kind: 'db', wait: 6 }],
    },
    block: {
      name: '🧱 A blocking handler',
      about: 'The first handler does 300ms of CPU work <b>synchronously</b> (say, <code>bcrypt.hashSync</code> or parsing a giant JSON). The main thread is busy, so the second request — and the first one’s own database reply — just sit in the kernel.',
      reqs: [{ id: 'A', path: 'POST /signup', at: 0, kind: 'cpu', cpu: 300, wait: 20 }, { id: 'B', path: 'GET /users/42', at: 2, kind: 'db', wait: 6 }],
    },
  };

  // ------------------------------------------------------------------
  // The model: an event queue with a virtual clock. Anything that needs the main
  // thread waits until the thread is free, which is what makes blocking visible.
  // ------------------------------------------------------------------
  const HANDLER_MS = 0.3, PARSE_MS = 0.1, RESPOND_MS = 0.2;
  const fmt = (t) => (Math.round(t * 10) / 10).toFixed(1);

  function simulate(sc) {
    const S = { t: 0, phase: 'sleep', stack: [], kernel: {}, pool: {}, db: {}, pending: [], busy: [], reqs: {}, done: [] };
    const snaps = [];
    const events = [];
    let freeAt = 0, seq = 0;
    // needsThread: the event runs JavaScript, so it has to wait until the main thread is free
    const add = (t, fn, pri = 0, needsThread = false) => events.push({ t, fn, pri, needsThread, seq: seq++ });
    const snap = (note, packets, extra) => snaps.push(Object.assign({
      t: S.t, note, phase: S.phase, stack: S.stack.slice(), kernel: Object.values(S.kernel), pool: Object.values(S.pool), db: Object.values(S.db),
      pending: S.pending.slice(), busy: S.busy.map((b) => Object.assign({}, b)), reqs: JSON.parse(JSON.stringify(S.reqs)), packets: packets || [],
      blocked: S.stack.some((f) => /Sync/.test(f)),
    }, extra || {}));
    const work = (ms, cls) => { S.busy.push({ s: S.t, e: S.t + ms, cls: cls || 'ok' }); S.t += ms; freeAt = S.t; };
    const set = (id, state, status) => { Object.assign(S.reqs[id], { state, status }); };

    sc.reqs.forEach((r) => {
      S.reqs[r.id] = { id: r.id, path: r.path, at: r.at, state: 'idle', status: 'about to send', kind: r.kind };
      add(r.at, () => arrive(r));
    });

    function wakeLoop(what) {
      // the loop is asleep in epoll_wait; the kernel wakes it up
      if (S.phase === 'sleep') {
        S.phase = 'poll';
        snap(`The kernel wakes the event loop: <b>${what}</b>. libuv was parked in <code>epoll_wait</code> (kqueue on macOS, IOCP on Windows), using no CPU at all. Now the <b>poll</b> phase has work.`, [{ from: 'kernel', to: 'loop', label: 'wake up!', cls: 'warn' }]);
      }
    }

    function arrive(r) {
      S.t = Math.max(S.t, r.at);
      set(r.id, 'net', 'bytes in the kernel');
      S.kernel['req' + r.id] = { id: 'req' + r.id, text: `socket ${7 + sc.reqs.indexOf(r)}: ${r.path} (readable)`, cls: 'in' };
      snap(`<b>t=${fmt(S.t)}ms</b> — Client ${r.id} sends <code>${r.path}</code>. The bytes hit the network card and the <b>OS kernel</b> puts them in socket ${7 + sc.reqs.indexOf(r)}’s receive buffer and marks it <i>readable</i>. Node hasn’t done anything yet.`,
        [{ from: 'client' + r.id, to: 'kernel', label: r.path.split(' ')[0] + ' …' }]);
      add(S.t, () => handle(r), 1, true);
    }

    function handle(r) {
      wakeLoop(`socket for request ${r.id} is readable`);
      delete S.kernel['req' + r.id];
      S.pending = S.pending.filter((x) => x !== r.id);
      set(r.id, 'parse', 'being parsed');
      S.stack = ['llhttp.parse()', 'server.emit("request")'];
      snap(`libuv reads the bytes from the socket and Node’s HTTP parser (<b>llhttp</b>, written in C) turns them into a <code>req</code> object. Then the server emits <code>'request'</code>…`, [{ from: 'kernel', to: 'loop', label: 'bytes' }, { from: 'loop', to: 'stack', label: 'parse' }]);
      work(PARSE_MS);
      S.stack = [`handler(req, res)  ← ${r.id}`];
      set(r.id, 'js', 'in your handler');
      snap(`…which calls <b>your handler</b> for request ${r.id}. This is the only place your code runs, and it runs on the <b>one main thread</b>, synchronously, with nothing else able to interrupt it.`, [{ from: 'loop', to: 'stack', label: 'handler(req, res)', cls: 'ok' }]);
      if (r.kind === 'cpu') {
        S.stack.push('bcrypt.hashSync()');
        snap(`Request ${r.id}’s handler calls <code>bcrypt.hashSync(password, 12)</code> — <b>${r.cpu}ms of pure CPU work</b>. The call stack is not empty, so the event loop <b>cannot turn</b>. Every other socket, timer and database reply has to wait in the kernel.`, []);
        S.busy.push({ s: S.t, e: S.t + r.cpu, cls: 'block' }); freeAt = S.t + r.cpu;
        add(freeAt, () => { // the rest of the handler, once the CPU work is over
          S.stack = [`handler(req, res)  ← ${r.id}`];
          snap(`<b>t=${fmt(S.t)}ms</b> — ${r.cpu}ms later the hash is done and the handler continues. Everything that arrived meanwhile is still queued in the kernel. (The fix: <code>await bcrypt.hash()</code> — the async version runs on the thread pool — or a worker thread.)`, []);
          handleRest(r);
        }, 2);
        return;
      }
      handleRest(r);
    }

    function handleRest(r) {
      if (r.kind === 'file') {
        set(r.id, 'wait', 'waiting for the file');
        S.pool['f' + r.id] = { id: 'f' + r.id, text: `read /report.pdf for ${r.id}` };
        snap(`The handler calls <code>fs.readFile('/report.pdf', cb)</code>. Files have no async API in most kernels, so libuv hands the read to a <b>thread-pool thread</b> (4 by default) and the call returns <b>immediately</b>.`, [{ from: 'stack', to: 'pool', label: 'readFile' }]);
        add(S.t + r.wait, () => fileDone(r));
      } else {
        set(r.id, 'wait', 'waiting for the DB');
        S.db['q' + r.id] = { id: 'q' + r.id, text: `query for ${r.id} (${r.wait}ms)` };
        snap(`The handler calls <code>await db.query('SELECT …')</code>. The driver writes the SQL to the database’s socket (through the kernel) and returns a <b>pending promise</b>. <code>await</code> pauses the handler right here.`, [{ from: 'stack', to: 'kernel', label: 'SQL →' }, { from: 'kernel', to: 'db', label: 'SELECT …' }]);
        add(S.t + r.wait, () => dbDone(r));
      }
      work(HANDLER_MS);
      S.stack = [];
      snap(`The handler <b>returns</b> after ~${fmt(HANDLER_MS + PARSE_MS)}ms of actual work. The call stack is empty. Request ${r.id} is now just a pending promise and an open socket — it costs <b>no thread</b> while it waits.`, []);
      idle();
    }

    function fileDone(r) {
      delete S.pool['f' + r.id];
      S.kernel['done' + r.id] = { id: 'done' + r.id, text: `thread pool: read for ${r.id} finished`, cls: 'done' };
      set(r.id, 'ready', 'file read, callback queued');
      snap(`<b>t=${fmt(S.t)}ms</b> — The pool thread finished reading the file. It signals the main thread (libuv writes to an internal pipe the loop is watching), so the callback is queued for the <b>poll</b> phase.`, [{ from: 'pool', to: 'kernel', label: 'done', cls: 'ok' }]);
      add(S.t, () => respond(r, 'readFile callback'), 1, true);
    }
    function dbDone(r) {
      delete S.db['q' + r.id];
      S.kernel['done' + r.id] = { id: 'done' + r.id, text: `DB socket: rows for ${r.id} (readable)`, cls: 'done' };
      set(r.id, 'ready', 'DB replied, waiting for the loop');
      snap(`<b>t=${fmt(S.t)}ms</b> — The database answers request ${r.id}. Its bytes land in the DB socket’s buffer; the kernel marks that socket readable.${freeAt > S.t ? ' <b>But the main thread is busy</b>, so the reply has to wait here.' : ''}`, [{ from: 'db', to: 'kernel', label: 'rows', cls: 'ok' }]);
      add(S.t, () => respond(r, 'promise resolved → handler resumes'), 1, true);
    }

    function respond(r, how) {
      wakeLoop(r.kind === 'file' ? `thread pool finished for ${r.id}` : `DB socket for ${r.id} is readable`);
      delete S.kernel['done' + r.id];
      set(r.id, 'js', 'handler resumed');
      S.stack = r.kind === 'file' ? [`readFile callback  ← ${r.id}`] : ['microtask: resume handler', `handler(req, res)  ← ${r.id}`];
      snap(r.kind === 'file'
        ? `In the <b>poll</b> phase the loop runs the <code>readFile</code> callback for ${r.id} with the file contents.`
        : `In the <b>poll</b> phase the driver parses the rows and <b>resolves the promise</b>. That queues a microtask, and right after this callback Node drains microtasks — so the handler for ${r.id} <b>resumes after its <code>await</code></b>, on the same single thread.`,
        [{ from: 'kernel', to: 'loop', label: 'data' }, { from: 'loop', to: 'stack', label: how, cls: 'ok' }]);
      snap(`The handler calls <code>res.json(...)</code>: Node serialises the response and <code>write()</code>s it to the client’s socket. That’s a copy into a <b>kernel buffer</b> — the handler doesn’t wait for the network either.`, [{ from: 'stack', to: 'kernel', label: 'HTTP 200' }]);
      work(RESPOND_MS);
      S.stack = [];
      set(r.id, 'done', `done in ${fmt(S.t - r.at)}ms`);
      S.done.push(r.id);
      snap(`<b>t=${fmt(S.t)}ms</b> — The kernel streams the bytes to client ${r.id}. Response time <b>${fmt(S.t - r.at)}ms</b>, of which the main thread worked for only <b>${fmt(HANDLER_MS + PARSE_MS + RESPOND_MS + (r.kind === 'cpu' ? r.cpu : 0))}ms</b>. The rest was waiting — done by the kernel${r.kind === 'file' ? ' and a pool thread' : ''}, not by a thread of yours.`,
        [{ from: 'kernel', to: 'client' + r.id, label: '200 OK', cls: 'ok' }]);
      idle();
    }

    function idle() {
      const soon = events.some((e) => e.t <= S.t + 0.0001);
      if (soon) { snap('The loop finishes the poll phase (then check and close, both empty) and immediately comes back round: <b>more work is already waiting</b>.', []); S.phase = 'poll'; return; }
      if (!events.length) { S.phase = 'sleep'; snap(`Nothing is waiting any more. The loop goes back to <b>sleep in <code>epoll_wait</code></b>, ready for the next request. Total main-thread work: <b>${fmt(S.busy.reduce((a, b) => a + (b.e - b.s), 0))}ms</b>.`, []); return; }
      S.phase = 'sleep';
      const next = Math.min(...events.map((e) => e.t));
      snap(`No socket is readable and no timer is due, so the loop <b>goes to sleep</b> in <code>epoll_wait</code> until the kernel has something — in about ${fmt(next - S.t)}ms. The thread is idle: 0% CPU, ready for anything that arrives.`, []);
    }

    while (events.length) {
      events.sort((a, b) => a.t - b.t || b.pri - a.pri || a.seq - b.seq);
      const e = events.shift();
      if (e.needsThread && e.t < freeAt) { e.t = freeAt; e.pri = -1; events.push(e); continue; } // wait for the main thread
      S.t = Math.max(S.t, e.t);
      e.fn();
    }
    return snaps;
  }

  // ------------------------------------------------------------------
  // The widget
  // ------------------------------------------------------------------
  const STATE_CLS = { idle: '', net: 'net', parse: 'js', js: 'js', wait: 'wait', ready: 'ready', done: 'done' };
  const PHASES = [['timers', '⏱ timers'], ['pending', '⏳ pending'], ['poll', '📥 poll'], ['check', '✅ check'], ['close', '🚪 close']];

  function journey(root, defaultMode) {
    let mode = defaultMode || 'one', snaps = [], i = 0, timer = null, speed = 1400;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> press <b>Step</b> and read each note — it tells you exactly which part of the system is doing the work. Then switch to <b>Three at once</b> and watch one thread juggle them. Finish with <b>A blocking handler</b> to see what “don’t block the event loop” really means.' }));
    const pills = SD.kit.pills(Object.entries(SCENARIOS).map(([k, s]) => [k, s.name]), mode, (v) => { mode = v; load(); });
    const about = h('p', { class: 'small muted el-about' });

    const stage = h('div', { class: 'rj-scene' });
    const nodes = {};
    const box = (id, title, sub, cls) => { const body = h('div', { class: 'rj-body' }); const el = h('div', { class: 'rj-node ' + (cls || ''), 'data-node': id }, h('div', { class: 'rj-title' }, title, sub ? h('span', { class: 'muted' }, ' ' + sub) : null), body); el.body = body; nodes[id] = el; return el; };
    const clients = h('div', { class: 'rj-clients', 'data-node': 'clients' });
    const kernel = box('kernel', '🐧 OS kernel', '· sockets, epoll');
    const loop = box('loop', '🔁 Event loop', '· libuv, 1 thread');
    const stack = box('stack', '🥞 Call stack', '· V8, your JS');
    const pool = box('pool', '🧵 Thread pool', '· 4 threads · fs, dns, crypto');
    const db = box('db', '🗄️ Database', '· another process');
    stage.append(h('div', { class: 'rj-col rj-col-clients' }, h('div', { class: 'mini-title' }, '👩‍💻 Clients'), clients), kernel, loop, stack, pool, db);
    const phaseStrip = h('div', { class: 'rj-phases' });
    PHASES.forEach(([id, t]) => phaseStrip.append(h('span', { class: 'rj-phase', 'data-p': id }, t)));
    const loopStatus = h('div', { class: 'rj-loopstatus' });
    loop.body.append(phaseStrip, loopStatus);

    const timeline = h('div', { class: 'rj-timeline' });
    const note = h('div', { class: 'el-note el-bignote' });
    const clock = h('span', { class: 'rj-clock' });
    const first = SD.kit.btn('⏮', () => { stop(); go(0); });
    const back = SD.kit.btn('◀ Back', () => { stop(); go(i - 1); });
    const step = SD.kit.btn('Step ▶', () => { stop(); go(i + 1, true); }, 'primary');
    const last = SD.kit.btn('⏭', () => { stop(); go(snaps.length - 1); });
    const play = SD.kit.btn('▶ Play', () => toggle());
    const sp = SD.kit.slider('Speed', 1, 5, 1, 2, (v) => { speed = [0, 2200, 1400, 900, 550, 300][v]; }, (v) => ['', 'slow', 'calm', 'normal', 'quick', 'fast'][v]);
    const scrub = h('input', { type: 'range', min: 0, max: 0, value: 0, class: 'el-scrub', 'aria-label': 'Jump to step', oninput: () => { stop(); go(+scrub.value); } });
    const counter = h('span', { class: 'muted small el-counter' });
    root.append(h('div', { class: 'sim-controls' }, pills, clock), about, stage,
      h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '📊 Timeline — what the main thread was doing'), timeline, note,
      h('div', { class: 'sim-controls el-transport' }, first, back, step, last, play, sp, h('div', { class: 'el-scrubwrap' }, scrub, counter)));

    function load() {
      stop();
      const sc = SCENARIOS[mode];
      about.innerHTML = sc.about;
      snaps = simulate(sc);
      clients.innerHTML = '';
      sc.reqs.forEach((r) => clients.append(h('div', { class: 'rj-client', 'data-node': 'client' + r.id }, h('b', null, `Client ${r.id}`), h('code', null, r.path), h('span', { class: 'rj-status' }, 'about to send'))));
      scrub.max = snaps.length - 1;
      go(0);
    }
    const list = (el, items, cls) => { el.body.querySelectorAll('.rj-item, .el-empty').forEach((x) => x.remove()); if (!items.length) el.body.append(h('span', { class: 'el-empty' }, 'idle')); items.forEach((x) => el.body.append(h('div', { class: 'rj-item ' + (x.cls || cls || '') }, x.text || x))); };
    function go(n, animate) {
      i = Math.max(0, Math.min(snaps.length - 1, n));
      const S = snaps[i];
      const total = Math.max(1, snaps[snaps.length - 1].t);
      stage.querySelectorAll('.packet').forEach((p) => p.remove());
      note.innerHTML = S.note;
      note.classList.toggle('bad', !!S.blocked);
      clock.textContent = `⏱ t = ${fmt(S.t)} ms`;
      counter.textContent = `Step ${i + 1} / ${snaps.length}`;
      scrub.value = i;
      back.disabled = first.disabled = i === 0;
      step.disabled = last.disabled = i === snaps.length - 1;
      // clients
      Object.values(S.reqs).forEach((r) => { const el = clients.querySelector(`[data-node="client${r.id}"]`); el.className = 'rj-client ' + (STATE_CLS[r.state] || ''); el.querySelector('.rj-status').textContent = r.status; });
      list(kernel, S.kernel);
      list(pool, S.pool, 'pool');
      list(db, S.db, 'db');
      stack.body.innerHTML = '';
      if (!S.stack.length) stack.body.append(h('span', { class: 'el-empty' }, 'empty — the thread is free'));
      S.stack.slice().reverse().forEach((f) => stack.body.append(h('div', { class: 'rj-frame' + (/Sync|hash/.test(f) ? ' block' : '') }, f)));
      stack.classList.toggle('busy', S.stack.length > 0);
      stack.classList.toggle('blocked', S.stack.some((f) => /Sync/.test(f)));
      phaseStrip.querySelectorAll('.rj-phase').forEach((p) => p.classList.toggle('on', p.dataset.p === S.phase));
      loop.classList.toggle('asleep', S.phase === 'sleep');
      loopStatus.innerHTML = S.phase === 'sleep' ? '😴 asleep in <code>epoll_wait</code> — 0% CPU' : S.stack.length ? '⏸ waiting for the call stack to empty' : '🔄 running callbacks';
      // timeline
      timeline.innerHTML = '';
      const lane = (title) => { const l = h('div', { class: 'rj-lane' }); timeline.append(h('div', { class: 'rj-lane-row' }, h('span', { class: 'rj-lane-name' }, title), l)); return l; };
      const main = lane('main thread');
      S.busy.forEach((b) => main.append(h('i', { class: b.cls, style: { left: (100 * b.s) / total + '%', width: Math.max(0.5, (100 * (b.e - b.s)) / total) + '%' }, title: `${fmt(b.s)}–${fmt(b.e)}ms` })));
      main.append(h('i', { class: 'now', style: { left: (100 * S.t) / total + '%' } }));
      Object.values(S.reqs).forEach((r) => {
        const l = lane(`request ${r.id}`);
        if (r.state !== 'idle') l.append(h('i', { class: 'req ' + (STATE_CLS[r.state] || ''), style: { left: (100 * r.at) / total + '%', width: Math.max(0.5, (100 * (Math.min(S.t, r.state === 'done' ? parseFloat(r.status.replace(/.*in /, '')) + r.at : S.t) - r.at)) / total) + '%' } }));
      });
      timeline.append(h('div', { class: 'rj-axis' }, [0, 0.25, 0.5, 0.75, 1].map((k) => h('span', { style: { left: k * 100 + '%' } }, fmt(total * k) + 'ms'))));
      // packets
      if (animate && !reduce) {
        S.packets.forEach((p, k) => {
          const from = stage.querySelector(`[data-node="${p.from}"]`), to = stage.querySelector(`[data-node="${p.to}"]`);
          if (from && to) setTimeout(() => { if (snaps[i] === S) SD.fly(stage, from, to, { label: p.label, ms: Math.min(900, speed * 0.55), cls: 'el-packet ' + (p.cls || '') }); }, k * Math.min(450, speed * 0.3));
        });
      }
      if (i === snaps.length - 1) stop();
    }
    function stop() { if (timer) clearTimeout(timer); timer = null; play.textContent = '▶ Play'; }
    function tickPlay() { if (i >= snaps.length - 1) { stop(); return; } go(i + 1, true); timer = setTimeout(tickPlay, speed); }
    function toggle() { if (timer) { stop(); return; } if (i >= snaps.length - 1) go(0); play.textContent = '⏸ Pause'; timer = setTimeout(tickPlay, 150); }
    SD.onLeave(stop);
    load();
  }
  W['request-journey'] = (root) => journey(root, 'one');
  W['request-many'] = (root) => journey(root, 'many');
  W['request-block'] = (root) => journey(root, 'block');
  SD.ndRequestSim = { simulate, SCENARIOS };
})(window.SD);
