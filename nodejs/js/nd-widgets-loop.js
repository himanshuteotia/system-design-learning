// Node.js playgrounds (async): promise states and in-flight promises. The event loop lives in nd-eventloop.js.
(function (SD) {
  'use strict';
  const { h } = SD;
  const W = (SD.ndWidgets = SD.ndWidgets || {});

  const chip = (t, cls) => h('span', { class: 'el-chip ' + (cls || '') }, t);

  // ------------------------------------------------------------------
  // Widget: promise states
  // ------------------------------------------------------------------
  W['promise-states'] = (root) => {
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> attach a few handlers, then <b>resolve</b> or <b>reject</b>. Then try resolving a second time — a promise settles <b>only once</b>. Attach another <code>.then</code> after it settled: it still runs, asynchronously.' }));
    const log = SD.kit.log();
    let state, value, handlers, n, micro;
    const card = h('div', { class: 'ps-card' });
    const hs = h('div', { class: 'ps-handlers' });
    const mq = h('div', { class: 'el-q-items' });
    const code = h('div');
    const ctl = h('div', { class: 'sim-controls' });
    root.append(ctl, h('div', { class: 'ps-grid' },
      h('div', null, h('div', { class: 'mini-title' }, '📦 The promise'), card, h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '🔗 Registered handlers'), hs),
      h('div', null, h('div', { class: 'mini-title' }, '📜 What you wrote'), code, h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '🤝 Microtask queue'), mq,
        h('div', { class: 'small muted', style: { marginTop: '6px' } }, 'Handlers never run inside resolve(). They are queued as microtasks and run when the current code finishes.'))),
    h('div', { class: 'sim-footer' }, log));
    const lines = [];
    function reset() {
      state = 'pending'; value = undefined; handlers = []; n = 0; micro = []; lines.length = 0; log.clear();
      lines.push("const p = new Promise((resolve, reject) => { /* … */ });");
      log.add('Created a new promise. The executor ran synchronously; the promise is <b>pending</b>.');
      paint();
    }
    function addHandler(kind) {
      n++;
      const hnd = { id: n, kind, ran: false };
      handlers.push(hnd);
      lines.push(kind === 'then' ? `p.then(v => console.log('then #${n}', v));` : kind === 'catch' ? `p.catch(e => console.log('catch #${n}', e.message));` : `p.finally(() => console.log('finally #${n}'));`);
      if (state !== 'pending') { queue(hnd); log.add(`Attached <code>.${kind}</code> #${n} to an already-settled promise → queued as a microtask right away.`); } else log.add(`Attached <code>.${kind}</code> #${n}. It waits until the promise settles. (It also returns a <b>new</b> promise.)`);
      paint();
    }
    function queue(hnd) {
      const runs = hnd.kind === 'finally' || (hnd.kind === 'then' && state === 'fulfilled') || (hnd.kind === 'catch' && state === 'rejected');
      micro.push({ hnd, runs });
    }
    function settle(to) {
      const word = to === 'fulfilled' ? 'resolve' : 'reject';
      lines.push(to === 'fulfilled' ? "resolve({ id: 42, name: 'Ada' });" : "reject(new Error('DB timeout'));");
      if (state !== 'pending') { log.add(`⚠️ <code>${word}()</code> called again — <b>ignored</b>. The promise is already <b>${state}</b> and can never change.`, 'warn'); paint(); return; }
      state = to; value = to === 'fulfilled' ? "{ id: 42, name: 'Ada' }" : "Error('DB timeout')";
      log.add(`<code>${word}()</code> → state is now <b>${state}</b>. ${handlers.length} handler(s) queued as microtasks.`, to === 'fulfilled' ? 'good' : 'bad');
      handlers.forEach(queue);
      paint();
    }
    function drain() {
      if (!micro.length) { log.add('Microtask queue is empty.'); return; }
      micro.splice(0).forEach(({ hnd, runs }) => {
        hnd.ran = true;
        if (hnd.kind === 'finally') log.add(`▶ finally #${hnd.id} runs (it gets no value; it passes the result through).`, 'good');
        else if (runs) log.add(`▶ ${hnd.kind} #${hnd.id} runs with ${hnd.kind === 'then' ? 'value' : 'error'} <code>${value}</code>.`, 'good');
        else log.add(`⤳ ${hnd.kind} #${hnd.id} is <b>skipped</b> — its derived promise just ${state === 'rejected' ? 'rejects with the same error' : 'fulfils with the same value'}.`);
      });
      paint();
    }
    function paint() {
      const st = { pending: ['⏳', 'pending', 'Waiting. The value isn’t known yet.'], fulfilled: ['✅', 'fulfilled', 'Settled with a value: ' + value], rejected: ['❌', 'rejected', 'Settled with a reason: ' + value] }[state];
      card.className = 'ps-card ' + state;
      card.innerHTML = '';
      card.append(h('div', { class: 'ps-emoji' }, st[0]), h('div', null, h('b', null, 'state: ' + st[1]), h('div', { class: 'small muted' }, st[2])));
      hs.innerHTML = '';
      if (!handlers.length) hs.append(h('span', { class: 'el-empty' }, 'none yet'));
      handlers.forEach((x) => hs.append(chip(`.${x.kind} #${x.id}${x.ran ? ' ✓' : ''}`, 'k-then' + (x.ran ? ' ran' : ''))));
      mq.innerHTML = '';
      if (!micro.length) mq.append(h('span', { class: 'el-empty' }, '—'));
      micro.forEach((m) => mq.append(chip(`.${m.hnd.kind} #${m.hnd.id}`, 'k-then')));
      code.innerHTML = '';
      code.append(SD.ndCode(lines.join('\n'), 'js'));
    }
    ctl.append(SD.kit.btn('+ .then', () => addHandler('then')), SD.kit.btn('+ .catch', () => addHandler('catch')), SD.kit.btn('+ .finally', () => addHandler('finally')),
      SD.kit.btn('resolve(value)', () => settle('fulfilled'), 'good'), SD.kit.btn('reject(error)', () => settle('rejected'), 'bad'),
      SD.kit.btn('▶ Run microtasks', drain, 'primary'), SD.kit.btn('↺ New promise', reset));
    reset();
  };

  // ------------------------------------------------------------------
  // Widget: in-flight promises (request de-duplication / single-flight)
  // ------------------------------------------------------------------
  W['inflight'] = (root) => {
    let mode = 'promise', fail = false, busy = false;
    root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> fire a burst of 8 requests for the same user while the DB takes 1.5s. Compare <b>no cache</b>, <b>cache the value</b> and <b>cache the in-flight promise</b>. Then turn on “DB fails” to see why you must evict a rejected promise.' }));
    const modes = SD.kit.pills([['none', '🚫 No cache'], ['value', '💾 Cache the value'], ['promise', '🤝 Cache the promise']], mode, (v) => { mode = v; reset(); });
    const failT = SD.kit.toggle('DB fails (rejects)', (v) => { fail = v; }, false);
    const fire = SD.kit.btn('🔥 Fire 8 requests', () => burst(8), 'primary');
    const one = SD.kit.btn('+ 1 request', () => burst(1));
    const rst = SD.kit.btn('↺ Reset', () => reset());
    const lanes = h('div', { class: 'if-lanes' });
    const db = h('div', { class: 'if-db' });
    const stats = h('div', { class: 'stats' });
    const codeBox = h('div');
    const log = SD.kit.log();
    root.append(h('div', { class: 'sim-controls' }, modes), h('div', { class: 'sim-controls' }, fire, one, failT, rst),
      h('div', { class: 'if-grid' }, h('div', null, h('div', { class: 'mini-title' }, '📨 Requests for getUser(42)'), lanes), h('div', null, h('div', { class: 'mini-title' }, '🗄️ Database'), db, stats)),
      codeBox, h('div', { class: 'sim-footer' }, log));
    let cache, inflight, dbCalls, served, reqN, dbActive;
    const CODE = {
      none: `async function getUser(id) {
  return db.query('SELECT * FROM users WHERE id = $1', [id]); // every caller hits the DB
}`,
      value: `const cache = new Map(); // id -> user (the VALUE)

async function getUser(id) {
  if (cache.has(id)) return cache.get(id);
  const user = await db.query('SELECT * FROM users WHERE id = $1', [id]);
  cache.set(id, user);   // only filled AFTER the query finishes...
  return user;           // ...so a burst of callers all miss the cache
}`,
      promise: `const inflight = new Map(); // id -> Promise<user> (the PROMISE)

function getUser(id) {
  if (inflight.has(id)) return inflight.get(id);   // join the in-flight call
  const p = db.query('SELECT * FROM users WHERE id = $1', [id])
    .catch((err) => { inflight.delete(id); throw err; }); // evict on failure!
  inflight.set(id, p);   // stored synchronously, BEFORE the query finishes
  return p;
}`,
    };
    function reset() {
      busy = false; cache = new Map(); inflight = new Map(); dbCalls = 0; served = 0; reqN = 0; dbActive = 0;
      lanes.innerHTML = ''; log.clear();
      codeBox.innerHTML = ''; codeBox.append(SD.ndCode(CODE[mode], 'js'));
      paintDb();
    }
    function paintDb() {
      db.innerHTML = '';
      db.append(h('div', { class: 'nbox' + (dbActive ? ' working' : '') }, h('div', { class: 'nbox-emoji' }, '🗄️'), h('div', { class: 'nbox-label' }, 'Postgres'), h('div', { class: 'nbox-sub' }, dbActive ? `${dbActive} quer${dbActive > 1 ? 'ies' : 'y'} running` : 'idle')));
      stats.innerHTML = '';
      stats.append(h('div', { class: 'stat' }, 'DB queries ', h('b', null, dbCalls)), h('div', { class: 'stat' }, 'Requests ', h('b', null, reqN)), h('div', { class: 'stat' }, 'Served ', h('b', null, served)));
    }
    const alive = SD.alive();
    function dbQuery() {
      dbCalls++; dbActive++; paintDb();
      return new Promise((res, rej) => SD.after(() => { if (!alive()) return; dbActive--; paintDb(); if (fail) rej(new Error('DB timeout')); else res({ id: 42, name: 'Ada' }); }, 1500));
    }
    function getUser(row) {
      if (mode === 'value' && cache.has(42)) { row.set('💾 cache hit', 'hit'); return Promise.resolve(cache.get(42)); }
      if (mode === 'promise' && inflight.has(42)) { row.set('🤝 joined the in-flight promise', 'join'); return inflight.get(42); }
      row.set('🗄️ querying DB…', 'db');
      const p = dbQuery().then((u) => { if (mode === 'value') cache.set(42, u); return u; });
      if (mode === 'promise') {
        const shared = p.catch((e) => { inflight.delete(42); log.add('Evicted the rejected promise from the map, so the next caller retries.', 'warn'); throw e; });
        inflight.set(42, shared);
        log.add('Stored the promise in the map <b>synchronously</b> — later callers will share it.');
        return shared;
      }
      return p;
    }
    function burst(k) {
      for (let j = 0; j < k; j++) {
        SD.after(() => {
          if (!alive()) return;
          reqN++;
          const n = reqN, t0 = performance.now();
          const status = h('span', { class: 'if-status' });
          const bar = h('div', { class: 'if-bar' });
          const row = h('div', { class: 'if-row' }, h('b', null, '#' + n), bar, status);
          row.set = (t, cls) => { status.textContent = t; bar.className = 'if-bar ' + cls; };
          lanes.prepend(row);
          while (lanes.children.length > 14) lanes.lastChild.remove();
          getUser(row).then(() => { served++; row.set(`✅ ${Math.round(performance.now() - t0)}ms`, row.querySelector('.if-bar').classList.contains('hit') ? 'hit done' : 'done'); paintDb(); },
            (e) => { row.set('❌ ' + e.message, 'err'); });
          paintDb();
        }, j * 90);
      }
    }
    reset();
  };

})(window.SD);
