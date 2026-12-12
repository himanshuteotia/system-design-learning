// Playgrounds, part 2: Data, Async work, Staying alive.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;
  const wire = () => h('div', { class: 'wire' });

  // =====================================================================
  // 9. Databases: SQL vs NoSQL
  // =====================================================================
  SD.sims.database = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'db-stage');
    let view = 'sql', nick = false;
    const users = [{ id: 1, name: 'Asha', city: 'Pune' }, { id: 2, name: 'Ravi', city: 'Delhi' }, { id: 3, name: 'Meera', city: 'Goa' }];
    const orders = [{ id: 101, user_id: 1, item: '📱 Phone', price: 300 }, { id: 102, user_id: 1, item: '🎧 Earbuds', price: 40 }, { id: 103, user_id: 3, item: '📚 Book', price: 12 }];
    const note = h('div', { class: 'small' });

    function render() {
      stage.innerHTML = '';
      if (view === 'sql') {
        const uT = h('table', { class: 'mini-table' });
        const oT = h('table', { class: 'mini-table' });
        const cols = ['id', 'name', 'city'].concat(nick ? ['nickname'] : []);
        uT.append(h('tr', null, cols.map((c) => h('th', null, c))));
        users.forEach((u) => {
          const tr = h('tr', { 'data-u': u.id }, cols.map((c) => {
            if (c !== 'nickname') return h('td', null, u[c]);
            return u.id === 2 ? h('td', null, 'Rav') : h('td', { class: 'null' }, 'NULL');
          }));
          tr.addEventListener('mouseenter', () => hl(u.id));
          tr.addEventListener('mouseleave', () => hl(null));
          uT.append(tr);
        });
        oT.append(h('tr', null, ['id', 'user_id', 'item', 'price'].map((c) => h('th', null, c))));
        orders.forEach((o) => {
          const tr = h('tr', { 'data-o': o.user_id }, h('td', null, o.id), h('td', null, h('b', null, o.user_id)), h('td', null, o.item), h('td', null, '$' + o.price));
          tr.addEventListener('mouseenter', () => hl(o.user_id));
          tr.addEventListener('mouseleave', () => hl(null));
          oT.append(tr);
        });
        function hl(id) {
          stage.querySelectorAll('tr[data-u], tr[data-o]').forEach((tr) => tr.classList.toggle('rel', id != null && (+tr.dataset.u === id || +tr.dataset.o === id)));
        }
        stage.append(
          h('div', { class: 'db-tables' },
            h('div', null, h('div', { class: 'mini-title' }, '📋 users table'), uT),
            h('div', null, h('div', { class: 'mini-title' }, '📋 orders table'), oT)),
          h('div', { class: 'small muted' }, '🔗 orders.user_id points to users.id — that link is a “relation”. Hover a row to see it.'));
      } else {
        const docs = users.map((u) => {
          const mine = orders.filter((o) => o.user_id === u.id).map((o) => `    { "item": "${o.item}", "price": ${o.price} }`);
          const pre = h('pre', { class: 'doc' });
          pre.innerHTML = `{\n  "id": ${u.id},\n  "name": "${u.name}",\n  "city": "${u.city}",\n` +
            (nick && u.id === 2 ? '  <span class="new">"nickname": "Rav",</span>\n' : '') +
            `  "orders": [${mine.length ? '\n' + mine.join(',\n') + '\n  ' : ''}]\n}`;
          return pre;
        });
        stage.append(h('div', { class: 'mini-title' }, '📄 users collection — one document per user'), h('div', { class: 'doc-cards' }, docs),
          h('div', { class: 'small muted' }, 'Each user is one self-contained document. Their orders live inside it — no joining needed.'));
      }
      note.innerHTML = !nick ? '' : view === 'sql'
        ? '⚠️ <b>SQL:</b> to give only Ravi a nickname, the <b>whole table</b> got a new column. Everyone else is NULL. (Changing the shape = a migration.)'
        : '✅ <b>NoSQL:</b> only Ravi’s document changed. Other documents don’t care. Flexible!';
    }

    // the "pick the database" game
    const SCEN = [
      ['🏦 A bank moves ₹500 from Asha to Ravi.', 'sql', 'Money must never vanish halfway. SQL transactions: both steps happen, or neither.'],
      ['💬 A chat app storing billions of messages.', 'nosql', 'Huge volume, simple lookups by chat id, and it must spread over many machines.'],
      ['🛍️ A store where orders, customers and products all link together.', 'sql', 'Lots of relations between things, and correctness matters.'],
      ['📡 Sensors sending a reading every second, forever.', 'nosql', 'Massive write volume with a simple shape — easy to spread out.'],
      ['👤 Profiles where every user can add their own custom fields.', 'nosql', 'Every document can have a different shape.'],
      ['🚆 Train ticket booking — no seat sold twice!', 'sql', 'Transactions and strict consistency stop double booking.'],
    ];
    let qi = 0, score = 0, answered = false;
    const game = h('div', { class: 'game' });
    function renderGame() {
      game.innerHTML = '';
      const [q, ans, why] = SCEN[qi];
      const out = h('div', { class: 'answer' });
      const choose = (pick) => {
        if (answered) return;
        answered = true;
        const ok = pick === ans;
        if (ok) score++;
        out.innerHTML = `${ok ? '✅ Yes!' : '❌ Not quite —'} <b>${ans === 'sql' ? 'SQL' : 'NoSQL'}</b>. ${why}`;
        out.append(' ', kit.btn(qi < SCEN.length - 1 ? 'Next →' : 'Play again ↺', () => {
          qi = (qi + 1) % SCEN.length; if (qi === 0) score = 0; answered = false; renderGame();
        }));
      };
      game.append(
        h('div', { class: 'mini-title' }, `🎯 Pick the right database · ${qi + 1}/${SCEN.length} · score ${score}`),
        h('div', { class: 'scenario' }, q),
        h('div', { style: { display: 'flex', gap: '8px' } }, kit.btn('📋 SQL', () => choose('sql')), kit.btn('📄 NoSQL', () => choose('nosql'))),
        out);
    }
    const nickBtn = kit.btn('➕ Give only Ravi a nickname', () => { nick = !nick; nickBtn.textContent = nick ? '↺ Remove nickname' : '➕ Give only Ravi a nickname'; render(); });
    controls.append(kit.pills([['sql', '📋 SQL tables'], ['nosql', '📄 NoSQL documents']], view, (v) => { view = v; render(); }), nickBtn);
    footer.append(note, game);
    render(); renderGame();
  };

  // =====================================================================
  // 10. Indexing
  // =====================================================================
  SD.sims.indexing = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const alive = SD.alive();
    const N = 48;
    let rows = [], index = [], target = 0, running = false;
    const tableGrid = h('div', { class: 'idx-grid' });
    const indexGrid = h('div', { class: 'idx-grid' });
    const targetEl = h('span', { class: 'target-big' });
    stage.append(
      h('div', { class: 'mini-title' }, '📋 The table (rows in the order they were added)'), tableGrid,
      h('div', { class: 'mini-title', style: { marginTop: '14px' } }, '🔖 The index (same ids, kept sorted)'), indexGrid);
    const sScan = kit.stat('🐢 Without index', '–'), sIdx = kit.stat('🚀 With index', '–');
    const log = kit.log();
    footer.append(h('div', { class: 'stats' }, sScan, sIdx), log);

    function fresh() {
      const set = new Set();
      while (set.size < N) set.add(1 + Math.floor(Math.random() * 999));
      rows = [...set];
      index = [...rows].sort((a, b) => a - b);
      target = rows[Math.floor(Math.random() * N)];
      targetEl.textContent = '🎯 Find id = ' + target;
      tableGrid.innerHTML = ''; indexGrid.innerHTML = '';
      rows.forEach((v) => tableGrid.append(h('div', { class: 'cell' }, v)));
      index.forEach((v) => indexGrid.append(h('div', { class: 'cell' }, v)));
      sScan.set('–'); sIdx.set('–');
    }
    const clear = (grid) => [...grid.children].forEach((c) => { c.className = 'cell'; });

    async function scan() {
      if (running) return;
      running = true;
      clear(tableGrid); clear(indexGrid);
      let steps = 0;
      for (let i = 0; i < N; i++) {
        const c = tableGrid.children[i];
        c.classList.add('look'); steps++; sScan.set(steps + ' steps');
        await SD.sleep(70); if (!alive()) return;
        if (rows[i] === target) { c.className = 'cell found'; break; }
        c.className = 'cell seen';
      }
      log.add(`🐢 Checked rows one by one: <b>${steps} steps</b>. With 1 billion rows, that could be 1,000,000,000 steps.`, 'warn');
      running = false;
    }
    async function useIndex() {
      if (running) return;
      running = true;
      clear(tableGrid); clear(indexGrid);
      let lo = 0, hi = N - 1, steps = 0, found = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        [...indexGrid.children].forEach((c, i) => { c.className = 'cell' + (i < lo || i > hi ? ' out' : ' range') + (i === mid ? ' look' : ''); });
        steps++; sIdx.set(steps + ' steps');
        await SD.sleep(650); if (!alive()) return;
        if (index[mid] === target) { found = mid; break; }
        log.add(`Middle is ${index[mid]}. ${index[mid] < target ? 'Too small → throw away the left half.' : 'Too big → throw away the right half.'}`);
        if (index[mid] < target) lo = mid + 1; else hi = mid - 1;
      }
      indexGrid.children[found].className = 'cell found';
      tableGrid.children[rows.indexOf(target)].className = 'cell found';
      log.add(`🚀 Halved the sorted list each time: <b>${steps} steps</b>, then jumped straight to the row. With 1 billion rows: about 30 steps.`, 'good');
      running = false;
    }
    controls.append(targetEl,
      kit.btn('🐢 Search WITHOUT index', scan),
      kit.btn('🚀 Search WITH index', useIndex, 'primary'),
      kit.btn('🎲 New number', () => { if (!running) { fresh(); log.clear(); } }));
    fresh();
  };

  // =====================================================================
  // 11. Replication
  // =====================================================================
  SD.sims.replication = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'rep-stage');
    const alive = SD.alive();
    let lag = 2000, truth = 0, rr = 0, failing = false;
    const app = kit.box('🖥️', 'App server');
    const dbs = ['DB 1', 'DB 2', 'DB 3'].map((n, i) => ({ name: n, role: i === 0 ? 'primary' : 'replica', value: 0, up: true, syncing: 0, el: kit.box('🗄️', n, 'clickable') }));
    dbs.forEach((d) => {
      d.val = h('div', { class: 'big-val' });
      d.crown = h('div', { class: 'crown' }, '👑');
      d.el.append(d.val, d.crown);
      d.el.title = 'Click to read from this database';
      d.el.addEventListener('click', () => read(d));
    });
    stage.append(h('div', { class: 'rep-row' }, app), h('div', { class: 'rep-row' }, dbs.map((d) => d.el)));
    const log = kit.log();
    footer.append(log);

    function render() {
      dbs.forEach((d) => {
        d.el.classList.toggle('dead', !d.up);
        d.crown.style.display = d.role === 'primary' && d.up ? '' : 'none';
        d.el.label.textContent = `${d.name} · ${d.role === 'primary' ? 'PRIMARY (writes)' : 'replica (reads)'}`;
        d.val.textContent = `❤️ ${d.value}`;
        d.el.sub.textContent = !d.up ? '💀 dead' : d.syncing ? '⏳ copying…' : d.value < truth ? 'behind' : 'up to date ✓';
      });
    }
    const primary = () => dbs.find((d) => d.role === 'primary' && d.up);

    async function write() {
      const p = primary();
      if (!p) { log.add('❌ No primary right now — writes fail until a replica is promoted.', 'bad'); return; }
      await SD.fly(stage, app, p.el, { label: '❤️ +1' }); if (!alive()) return;
      if (!p.up) return;
      p.value++; truth = p.value;
      const v = p.value;
      kit.flash(p.el);
      log.add(`✍️ Write went to the primary (<b>${p.name}</b>). Likes = ${v}. Copying to replicas in ${(lag / 1000).toFixed(1)}s…`);
      dbs.filter((d) => d !== p && d.up).forEach((r) => {
        r.syncing++;
        SD.after(async () => {
          if (p.up) await SD.fly(stage, p.el, r.el, { label: '❤️ ' + v, ms: 500, cls: 'ok' });
          if (!alive()) return;
          r.syncing--;
          if (p.up) r.value = Math.max(r.value, v);
          render();
        }, lag);
      });
      render();
    }
    async function read(d) {
      if (!d) {
        const reps = dbs.filter((x) => x.role === 'replica' && x.up);
        if (!reps.length) { log.add('No replica alive to read from.', 'bad'); return; }
        d = reps[rr++ % reps.length];
      }
      if (!d.up) { log.add(`${d.name} is dead — can’t read from it.`, 'bad'); return; }
      await SD.fly(stage, app, d.el, { label: 'read' }); if (!alive()) return;
      const v = d.value;
      await SD.fly(stage, d.el, app, { label: '❤️ ' + v, cls: v < truth ? 'warn' : 'ok' }); if (!alive()) return;
      if (v < truth) log.add(`👀 Read from ${d.name}: ❤️ ${v}. But the truth is ${truth}! A <b>stale read</b> — the copy hasn’t arrived yet (replication lag).`, 'warn');
      else log.add(`👀 Read from ${d.name}: ❤️ ${v}. Up to date ✓`, 'good');
    }
    function kill() {
      const p = primary();
      if (!p || failing) return;
      p.up = false; failing = true;
      render();
      log.add(`💥 ${p.name} (the primary) died! Writes fail for a moment…`, 'bad');
      SD.after(() => {
        failing = false;
        const cands = dbs.filter((d) => d.up);
        if (!cands.length) return;
        const best = cands.sort((a, b) => b.value - a.value)[0];
        p.role = 'replica';
        best.role = 'primary';
        log.add(`👑 <b>Failover:</b> ${best.name} promoted to primary. The app keeps working.`, 'good');
        if (best.value < truth) {
          log.add(`⚠️ ${best.name} had only ${best.value} likes, the dead primary had ${truth}. That last write is <b>lost</b> — this is why lag matters.`, 'warn');
          truth = best.value;
        }
        render();
      }, 1800);
    }
    function reset() {
      truth = 0; failing = false;
      dbs.forEach((d, i) => { d.role = i === 0 ? 'primary' : 'replica'; d.value = 0; d.up = true; d.syncing = 0; });
      log.clear(); render();
    }
    controls.append(
      kit.btn('✍️ Write: +1 like', write, 'primary'),
      kit.btn('👀 Read from a replica', () => read()),
      kit.slider('⏱️ Copy delay (lag):', 0, 4000, 250, lag, (v) => { lag = v; }, (v) => (v / 1000).toFixed(2) + 's'),
      kit.btn('💥 Kill the primary', kill, 'bad'),
      kit.btn('↺ Reset', reset));
    render();
    log.add('Tip: you can also click any database box to read from it.');
  };

  // =====================================================================
  // 12. Sharding
  // =====================================================================
  SD.sims.sharding = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const NAMES = ['Aarav', 'Aditi', 'Akash', 'Ananya', 'Arjun', 'Ayesha', 'Bhavna', 'Chetan', 'Deepa', 'Dev', 'Farhan', 'Gauri', 'Harsh', 'Aman', 'Anil', 'Asha', 'Bina', 'Divya', 'Esha', 'Gopal',
      'Isha', 'Jay', 'Kabir', 'Kavya', 'Laila', 'Manav', 'Meera', 'Neha', 'Nikhil', 'Priya', 'Rahul', 'Riya', 'Rohan', 'Sanya', 'Sameer', 'Tara', 'Uday', 'Zoya'];
    let strategy = 'range', n = 3, users = [], nextId = 1, moved = new Set();
    const cols = h('div', { class: 'shard-cols' });
    stage.append(cols);
    const log = kit.log();
    footer.append(log);

    const RANGES = [['A', 'H'], ['I', 'P'], ['Q', 'Z']];
    const shardOf = (u, count = n) => {
      if (strategy === 'hash') return u.id % count;
      const ch = u.name[0].toUpperCase();
      return RANGES.findIndex(([a, b]) => ch >= a && ch <= b);
    };
    function render() {
      cols.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
      cols.innerHTML = '';
      const avg = users.length / n;
      for (let i = 0; i < n; i++) {
        const mine = users.filter((u) => shardOf(u) === i);
        const hot = users.length >= 8 && mine.length > avg * 1.4;
        const title = strategy === 'range' ? `Shard ${i + 1}: ${RANGES[i][0]}–${RANGES[i][1]}` : `Shard ${i}: id % ${n} = ${i}`;
        cols.append(h('div', { class: 'shard-col' + (hot ? ' hot' : '') },
          h('h4', null, h('span', null, '🗄️ ', title), h('span', null, (hot ? '🔥 ' : '') + mine.length)),
          h('div', { class: 'uchips' }, mine.map((u) => h('span', { class: 'uchip' + (moved.has(u.id) ? ' moved' : '') }, `#${u.id} ${u.name}`)))));
      }
    }
    function add(k) {
      for (let i = 0; i < k; i++) users.push({ id: nextId++, name: NAMES[Math.floor(Math.random() * NAMES.length)] });
      moved.clear(); render();
      if (strategy === 'range' && users.length >= 8) {
        const counts = [0, 1, 2].map((i) => users.filter((u) => shardOf(u) === i).length);
        if (Math.max(...counts) > (users.length / 3) * 1.4) log.add('🔥 Lots of names start with A–H, so Shard 1 is doing most of the work. That’s a <b>hot shard</b>. Try “by hash”.', 'warn');
      }
    }
    const growBtn = kit.btn('➕ Add a 4th shard', () => {
      if (strategy !== 'hash') { log.add('Switch to “by hash” first — this demo shows what % N does.', 'warn'); return; }
      const from = n, to = n === 3 ? 4 : 3;
      moved = new Set(users.filter((u) => u.id % from !== u.id % to).map((u) => u.id));
      n = to;
      growBtn.textContent = n === 3 ? '➕ Add a 4th shard' : '➖ Back to 3 shards';
      render();
      const pct = users.length ? Math.round((moved.size / users.length) * 100) : 0;
      log.add(`Changed id % ${from} → id % ${to}: <b>${moved.size} of ${users.length} users (${pct}%) had to move</b> to another machine (orange). Painful! → <a href="#/learn/consistent-hashing">Consistent hashing</a> fixes this.`, 'bad');
    });
    controls.append(
      kit.pills([['range', '🔤 By first letter'], ['hash', '#️⃣ By hash (id % N)']], strategy, (v) => {
        strategy = v; if (v === 'range') { n = 3; growBtn.textContent = '➕ Add a 4th shard'; }
        moved.clear(); render();
      }),
      kit.btn('Add 1 user', () => add(1)),
      kit.btn('Add 20 users', () => add(20), 'primary'),
      growBtn,
      kit.btn('↺ Reset', () => { users = []; nextId = 1; moved.clear(); log.clear(); render(); }));
    render();
  };

  // =====================================================================
  // 13. Consistent hashing
  // =====================================================================
  SD.sims['consistent-hashing'] = (root) => {
    const { controls, stage, footer } = kit.shell(root);
    const hash = (str) => { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
    const COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#84cc16'];
    // fixed spots on the ring (0..1 = once around the clock), spread out so the effect is easy to see
    const SPOTS = [0.05, 0.38, 0.71, 0.55, 0.22, 0.88, 0.13, 0.46];
    const ALL = 'ABCDEFGH'.split('').map((nm, i) => ({ name: nm, pos: SPOTS[i], color: COLORS[i] }));
    const KEYS = Array.from({ length: 30 }, (_, i) => ({ i, pos: (hash('key-' + i) % 10000) / 10000, h: hash('k' + i) }));
    let servers = ALL.slice(0, 3);
    let movedRing = new Set();

    const ownerRing = (k, list) => {
      const sorted = [...list].sort((a, b) => a.pos - b.pos);
      return (sorted.find((sv) => sv.pos >= k.pos) || sorted[0]).name;
    };
    const ownerMod = (k, list) => list[k.h % list.length].name;

    const svg = s('svg', { viewBox: '0 0 400 400' });
    const info = h('div');
    stage.append(h('div', { class: 'ring-wrap' }, svg, info));
    const sRing = kit.stat('💍 Ring: keys moved', '–'), sMod = kit.stat('➗ key % N: keys moved', '–');
    const log = kit.log();
    footer.append(h('div', { class: 'stats' }, sRing, sMod), log);

    const C = 200, RR = 150;
    const xy = (p, r = RR) => [C + r * Math.cos(p * 2 * Math.PI - Math.PI / 2), C + r * Math.sin(p * 2 * Math.PI - Math.PI / 2)];
    function render() {
      svg.innerHTML = '';
      svg.append(s('circle', { cx: C, cy: C, r: RR, fill: 'none', style: { stroke: 'var(--border)' }, 'stroke-width': 14 }));
      const sorted = [...servers].sort((a, b) => a.pos - b.pos);
      // coloured arcs: each server owns the stretch before it (counter-clockwise up to the previous server)
      sorted.forEach((sv, i) => {
        const prev = sorted[(i - 1 + sorted.length) % sorted.length];
        let start = prev.pos, end = sv.pos;
        if (end <= start) end += 1;
        if (sorted.length === 1) { start = sv.pos; end = sv.pos + 0.9999; }
        const [x1, y1] = xy(start), [x2, y2] = xy(end);
        svg.append(s('path', { d: `M${x1},${y1} A${RR},${RR} 0 ${end - start > 0.5 ? 1 : 0} 1 ${x2},${y2}`, fill: 'none', stroke: sv.color, 'stroke-width': 14, opacity: 0.35 }));
      });
      KEYS.forEach((k) => {
        const own = servers.find((x) => x.name === ownerRing(k, servers));
        const [x, y] = xy(k.pos, RR - 26);
        svg.append(s('circle', { cx: x, cy: y, r: 6, fill: own.color, class: 'ring-key' + (movedRing.has(k.i) ? ' moved' : ''), style: movedRing.has(k.i) ? { stroke: 'var(--text)', strokeWidth: 2 } : null }));
      });
      sorted.forEach((sv) => {
        const [x, y] = xy(sv.pos);
        svg.append(s('g', null,
          s('circle', { cx: x, cy: y, r: 15, fill: sv.color, stroke: '#fff', 'stroke-width': 2.5 }),
          s('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-weight': 800, 'font-size': 14, fill: '#fff' }, sv.name)));
      });
      svg.append(s('text', { x: C, y: C - 6, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, style: { fill: 'var(--text)' } }, `${servers.length} servers`),
        s('text', { x: C, y: C + 14, 'text-anchor': 'middle', 'font-size': 12, style: { fill: 'var(--muted)' } }, '30 keys · walk clockwise ↻'));
      info.innerHTML = '';
      info.append(h('div', { class: 'mini-title' }, 'Who owns how many keys?'),
        ...servers.map((sv) => {
          const cnt = KEYS.filter((k) => ownerRing(k, servers) === sv.name).length;
          return h('div', { style: { display: 'grid', gridTemplateColumns: '28px 1fr 30px', gap: '8px', alignItems: 'center', fontSize: '.85rem', marginBottom: '4px' } },
            h('b', { style: { color: sv.color } }, sv.name),
            h('div', { class: 'bar' }, h('i', { style: { width: (cnt / KEYS.length) * 100 + '%', background: sv.color } })),
            h('span', null, cnt));
        }),
        h('p', { class: 'small muted', style: { marginTop: '10px' } }, 'Small dots = keys. Each key belongs to the first server you meet walking clockwise. Uneven bars? That’s why real systems give each server many “virtual” spots.'));
    }
    function change(next, what) {
      const beforeR = KEYS.map((k) => ownerRing(k, servers)), beforeM = KEYS.map((k) => ownerMod(k, servers));
      servers = next;
      const afterR = KEYS.map((k) => ownerRing(k, servers)), afterM = KEYS.map((k) => ownerMod(k, servers));
      movedRing = new Set(KEYS.filter((k) => beforeR[k.i] !== afterR[k.i]).map((k) => k.i));
      const mm = KEYS.filter((k) => beforeM[k.i] !== afterM[k.i]).length;
      sRing.set(`${movedRing.size} / 30`); sMod.set(`${mm} / 30`);
      log.add(`${what}: the ring moved only <b>${movedRing.size}</b> keys (outlined). Plain <code>key % N</code> would move <b>${mm}</b>.`, movedRing.size < mm ? 'good' : '');
      render();
    }
    controls.append(
      kit.btn('➕ Add a server', () => {
        if (servers.length >= ALL.length) return;
        const nx = ALL[servers.length];
        change([...servers, nx], `Added ${nx.name}`);
      }, 'primary'),
      kit.btn('➖ Remove a server', () => {
        if (servers.length <= 2) return;
        const gone = servers[servers.length - 1];
        change(servers.slice(0, -1), `Removed ${gone.name}`);
      }),
      kit.btn('↺ Reset', () => { servers = ALL.slice(0, 3); movedRing.clear(); sRing.set('–'); sMod.set('–'); log.clear(); render(); }));
    render();
  };

  // =====================================================================
  // 14. Message queue
  // =====================================================================
  SD.sims['message-queue'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'mq-stage');
    const JOB_MS = 1600;
    let rate = 1, workerCount = 1, queue = [], done = 0, made = 0, acc = 0;
    const producer = kit.box('🛒', 'Shop app');
    producer.sub.textContent = 'replies to users instantly';
    const qEl = h('div', { class: 'queue' });
    const qInfo = h('div', { class: 'small muted' });
    stage.append(producer, h('div', { class: 'queue-wrap' }, h('div', { class: 'mini-title' }, '📬 Queue (waiting tickets)'), qEl, qInfo), h('div', { class: 'workers' }));
    const wCol = stage.lastChild;
    const sMade = kit.stat('Orders placed', '0'), sDone = kit.stat('Jobs done', '0'), sWait = kit.stat('User waits', '0.05s ✓');
    const log = kit.log();
    footer.append(h('div', { class: 'stats' }, sMade, sDone, sWait), log);

    const workers = [];
    function syncWorkers() {
      while (workers.length < workerCount) {
        const el = kit.box('👷', 'Worker ' + (workers.length + 1));
        const bar = h('div', { class: 'bar' }, h('i'));
        el.append(bar);
        workers.push({ el, bar, job: null, start: 0, crashedUntil: 0 });
        wCol.append(el);
      }
      while (workers.length > workerCount) {
        const w = workers.pop();
        if (w.job) queue.unshift(w.job);
        w.el.remove();
      }
    }
    function produce() {
      queue.push({ id: ++made });
      sMade.set(made);
      kit.flash(producer);
    }
    function tick() {
      acc += rate * 0.1;
      while (acc >= 1) { acc--; produce(); }
      const now = performance.now();
      workers.forEach((w) => {
        if (w.crashedUntil) {
          if (now < w.crashedUntil) return;
          w.crashedUntil = 0; w.el.emoji.textContent = '👷'; w.el.classList.remove('bad-glow');
        }
        if (w.job) {
          const p = (now - w.start) / JOB_MS;
          w.bar.firstChild.style.width = Math.min(100, p * 100) + '%';
          if (p >= 1) { done++; sDone.set(done); w.job = null; }
        }
        if (!w.job && queue.length) { w.job = queue.shift(); w.start = now; }
        w.el.sub.textContent = w.job ? `📦 order #${w.job.id}` : 'idle 😴';
        if (!w.job) w.bar.firstChild.style.width = '0%';
      });
      renderQueue();
    }
    function renderQueue() {
      qEl.innerHTML = '';
      const show = queue.slice(0, 28);
      show.forEach((j) => qEl.append(h('span', { class: 'ticket' }, '🎫 #' + j.id)));
      if (queue.length > show.length) qEl.append(h('span', { class: 'ticket more' }, `+${queue.length - show.length} more`));
      const eta = (queue.length * JOB_MS) / 1000 / workerCount;
      qInfo.textContent = queue.length ? `${queue.length} waiting · clears in ~${eta.toFixed(0)}s with ${workerCount} worker${workerCount > 1 ? 's' : ''}` : 'empty — workers are keeping up 👍';
    }
    function crash() {
      const busy = workers.filter((w) => w.job && !w.crashedUntil);
      if (!busy.length) { log.add('No worker is busy right now — nothing to crash.'); return; }
      const w = busy[Math.floor(Math.random() * busy.length)];
      queue.unshift(w.job);
      log.add(`💥 A worker crashed while handling order #${w.job.id}. The ticket was never confirmed, so it went <b>back to the queue</b>. Not lost!`, 'warn');
      w.job = null; w.crashedUntil = performance.now() + 2500;
      w.el.emoji.textContent = '💥'; w.el.sub.textContent = 'restarting…'; w.el.classList.add('bad-glow');
    }
    controls.append(
      kit.slider('🛒 Orders per second:', 0, 4, 0.5, rate, (v) => { rate = v; }),
      kit.slider('👷 Workers:', 1, 4, 1, workerCount, (v) => { workerCount = v; syncWorkers(); }),
      kit.btn('🔥 Flash sale: +30 orders', () => { for (let i = 0; i < 30; i++) produce(); log.add('🔥 30 orders at once! The queue absorbs the spike. Nothing crashes, users still get instant replies.', 'good'); }, 'primary'),
      kit.btn('💥 Crash a worker', crash, 'bad'));
    syncWorkers();
    SD.every(tick, 100);
    log.add('Each job takes a worker 1.6s. One worker can do ~0.6 jobs per second. Raise the orders, then add workers.');
  };

  // =====================================================================
  // 15. Rate limiting (token bucket)
  // =====================================================================
  SD.sims['rate-limiting'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'rl-stage');
    const CAP = 5;
    let tokens = CAP, allowed = 0, blocked = 0, bot = null, refill = 1;
    const bucket = h('div', { class: 'bucket' });
    const timeline = h('div', { class: 'timeline' });
    const left = h('div', null, h('div', { class: 'mini-title', style: { textAlign: 'center' } }, '🪣 Your bucket (max 5 tokens)'), bucket);
    const right = h('div', null, h('div', { class: 'mini-title' }, 'Last requests (newest first)'), timeline,
      h('p', { class: 'small muted', style: { marginTop: '10px' } }, 'Each request costs 1 🪙. Tokens drip back over time. Empty bucket = rejected right at the door, before any real work.'));
    stage.append(left, right);
    const sOk = kit.stat('✅ Allowed', '0'), sNo = kit.stat('⛔ Blocked (429)', '0');
    const log = kit.log();
    footer.append(h('div', { class: 'stats' }, sOk, sNo), log);

    function render() {
      bucket.innerHTML = '';
      for (let i = 0; i < CAP; i++) bucket.append(h('div', { class: 'token' + (i < tokens ? '' : ' empty') }, i < tokens ? '🪙' : ''));
      sOk.set(allowed); sNo.set(blocked);
    }
    function send() {
      let t;
      if (tokens > 0) { tokens--; allowed++; t = h('span', { class: 'tick ok' }, '200'); }
      else {
        blocked++; t = h('span', { class: 'tick no' }, '429');
        if (blocked === 1 || blocked % 20 === 0) log.add('⛔ Bucket empty → <b>429 Too Many Requests</b>. The server did no real work for this one.', 'bad');
      }
      timeline.prepend(t);
      while (timeline.children.length > 48) timeline.lastChild.remove();
      render();
    }
    let drip = SD.every(() => { if (tokens < CAP) { tokens++; render(); } }, 1000 / refill);
    controls.append(
      kit.btn('📨 Send a request', send, 'primary big'),
      kit.toggle('🤖 Bot: 8 requests/second', (v) => {
        if (v) { bot = SD.every(send, 125); log.add('🤖 The bot is spamming. Look how few get through.', 'warn'); }
        else { clearInterval(bot); bot = null; log.add('Bot stopped. Tokens slowly come back.'); }
      }),
      kit.slider('💧 Refill:', 0.5, 3, 0.5, refill, (v) => {
        refill = v; clearInterval(drip);
        drip = SD.every(() => { if (tokens < CAP) { tokens++; render(); } }, 1000 / refill);
      }, (v) => v + ' token/s'));
    render();
  };

  // =====================================================================
  // 16. CAP theorem
  // =====================================================================
  SD.sims['cap-theorem'] = (root) => {
    const { controls, stage, footer } = kit.shell(root, 'cap-stage');
    const alive = SD.alive();
    let mode = 'CP', cut = false, busy = false;
    const mk = (flag, name) => ({ name, flag, seats: 1, booked: [], el: kit.box('🗄️', `${flag} ${name} DB`) });
    const M = mk('🇮🇳', 'Mumbai'), L = mk('🇬🇧', 'London');
    const cable = h('div', { class: 'cable' }, h('span', { class: 'scissors' }, '✂️'));
    const uM = kit.btn('🙋 Book from Mumbai', () => book(M, L), 'primary');
    const uL = kit.btn('🙋 Book from London', () => book(L, M), 'primary');
    uM.classList.add('user-btn'); uL.classList.add('user-btn');
    stage.append(uM, M.el, h('div', { class: 'cable-wrap' }, h('div', { class: 'mini-title', style: { textAlign: 'center' } }, 'network'), cable), L.el, uL);
    const log = kit.log();
    const status = h('div', { class: 'stats' });
    footer.append(status, log);

    function render() {
      [M, L].forEach((n) => {
        n.el.sub.innerHTML = `Last seat on train 42: <b style="color:${n.seats < 0 ? 'var(--bad)' : 'var(--text)'}">${n.seats} left</b>` +
          (n.booked.length ? `<div class="seat-list">booked by: ${n.booked.join(', ')}</div>` : '');
      });
      cable.classList.toggle('cut', cut);
      status.innerHTML = '';
      status.append(kit.stat('Mode', mode === 'CP' ? 'CP — stay correct' : 'AP — stay open'), kit.stat('Network', cut ? '✂️ split!' : '✅ connected'));
    }
    const midCable = () => SD.center(stage, cable);

    async function book(here, there) {
      if (busy) return;
      busy = true;
      const btn = here === M ? uM : uL;
      const who = here === M ? 'Priya' : 'Oliver';
      await SD.fly(stage, btn, here.el, { label: 'book!' }); if (!alive()) return;
      if (here.seats <= 0) { log.add(`${here.flag} ${here.name}: “Sorry ${who}, sold out.”`); busy = false; return; }
      if (!cut) {
        here.seats--; here.booked.push(who);
        await SD.fly(stage, here.el, there.el, { label: 'sync: 0 left', cls: 'ok' }); if (!alive()) return;
        there.seats = here.seats;
        log.add(`✅ ${who} booked in ${here.name}. Both databases agree: 0 seats left.`, 'good');
      } else if (mode === 'CP') {
        await SD.fly(stage, here.el, midCable(), { label: 'agree?', cls: 'bad' }); if (!alive()) return;
        log.add(`❌ ${here.name}: “Sorry ${who}, I can’t reach ${there.name} to confirm. Please try later.” → <b>Consistent</b> ✓ but <b>not Available</b> ✗`, 'bad');
      } else {
        here.seats--; here.booked.push(who);
        log.add(`✅ ${here.name}: “Booked, ${who}!” (${there.name} has no idea.) → <b>Available</b> ✓ but maybe <b>not Consistent</b> ✗`, 'warn');
      }
      render();
      busy = false;
    }
    async function setCut(v) {
      cut = v;
      render();
      if (v) { log.add('✂️ The cable between Mumbai and London is cut. They can’t talk now.', 'warn'); return; }
      const total = M.booked.length + L.booked.length;
      log.add('🔌 Cable fixed. The two databases compare notes…');
      await SD.fly(stage, M.el, L.el, { label: 'my bookings', ms: 500 }); if (!alive()) return;
      M.seats = L.seats = 1 - total;
      const all = [...M.booked, ...L.booked];
      M.booked = L.booked = all;
      if (total > 1) log.add(`💥 <b>CONFLICT:</b> ${all.join(' and ')} both hold the last seat! Someone gets an awkward refund email. That’s the price of AP.`, 'bad');
      else log.add('✅ No conflict — copies agree again.', 'good');
      render();
    }
    const cutToggle = kit.toggle('✂️ Cut the cable', setCut);
    function reset() {
      [M, L].forEach((n) => { n.seats = 1; n.booked = []; });
      if (cut) { cut = false; cutToggle.input.checked = false; }
      log.clear(); render();
    }
    controls.append(
      kit.pills([['CP', '🛡️ CP: be correct'], ['AP', '🟢 AP: stay open']], mode, (v) => { mode = v; render(); }),
      cutToggle,
      kit.btn('↺ Reset', reset));
    render();
    log.add('One seat left. Try booking with the cable working, then cut it.');
  };
})(window.SD);
