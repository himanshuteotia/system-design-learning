// Postgres playgrounds: SD.pgWidgets[id] = (root) => { build UI inside root }
(function (SD) {
  'use strict';
  const { h, s } = SD;
  SD.pgWidgets = SD.pgWidgets || {};

  // ---------- shared helpers ----------
  const RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pause = (ms) => SD.sleep(RM ? Math.min(ms, 60) : ms);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tryit = (root, html) => root.append(h('div', { class: 'sim-try', html: '<b>Try:</b> ' + html }));
  const code = (text, cls) => h('pre', { class: 'pgw-code' + (cls ? ' ' + cls : '') }, text);
  const scroller = (...kids) => h('div', { class: 'pgw-scroll' }, ...kids);
  const td = (v, cls) => (v == null ? h('td', { class: 'pgw-null' }, 'NULL') : h('td', cls ? { class: cls } : null, String(v)));
  const row = (label, el) => h('div', { class: 'pgw-ctl' }, h('span', { class: 'pgw-ctl-label' }, label), el);
  const pulse = (el) => SD.kit.flash(el, 'pgw-pulse', 800);
  // a small table: cols = header strings, rows = arrays of cell values, attrs(i) = optional <tr> attrs
  const tbl = (cols, rows, attrs, cls) => h('table', { class: 'pgw-table' + (cls ? ' ' + cls : '') },
    h('thead', null, h('tr', null, cols.map((c) => h('th', null, c)))),
    h('tbody', null, rows.map((r, i) => h('tr', attrs ? attrs(i) : null, r.map((v) => (v instanceof Node ? h('td', null, v) : td(v)))))));
  const def = (id, fn) => { SD.pgWidgets[id] = (root) => fn(root, SD.kit, SD.alive()); };
  void s;

  // =====================================================================
  // hierarchy — cluster → database → schema → table, and search_path
  // =====================================================================
  def('hierarchy', (root, kit) => {
    tryit(root, 'click the cluster, a database, a schema or a table to see what it is. Then change <code>search_path</code> and see which <code>users</code> table <code>SELECT * FROM users</code> really reads.');
    const ROLE = 'app';
    const CAT = ['pg_class', 'pg_attribute', 'pg_proc', 'pg_type'];
    const DBS = {
      app_db: { note: 'Your application’s database.', schemas: { public: ['users', 'orders', 'products'], billing: ['invoices', 'users'], pg_catalog: CAT } },
      analytics: { note: 'A separate database for reporting. It cannot see app_db’s tables.', schemas: { public: ['events', 'daily_signups'], pg_catalog: CAT } },
      postgres: { note: 'Created by <code>initdb</code> as a default place for tools and admins to connect to. Usually empty.', schemas: { public: [], pg_catalog: CAT } },
      template1: { note: '<code>CREATE DATABASE</code> copies this one. Anything you add here appears in every new database. (<code>template0</code> is a pristine backup copy.)', schemas: { public: [], pg_catalog: CAT } },
    };
    const SCHEMA_INFO = {
      public: 'Every new database gets a <code>public</code> schema. Since PG 15 only the database owner may create objects in it by default.',
      billing: 'A schema you made yourself: <code>CREATE SCHEMA billing;</code>. The same table name can exist in two schemas (<code>billing.users</code> vs <code>public.users</code>), and one query can join across schemas freely.',
      pg_catalog: 'The system catalog: Postgres’s own tables describing every table, column, function and type. It is always searched <b>first</b>, even when it’s not written in search_path.',
    };
    const SP = {
      dflt: ['"$user", public', ['$user', 'public']],
      bp: ['billing, public', ['billing', 'public']],
      pb: ['public, billing', ['public', 'billing']],
      rep: ['reports', ['reports']],
    };
    let conn = 'app_db', sp = 'dflt', sel = { k: 'cluster' };
    const treeEl = h('div', { class: 'pgw-h-tree' });
    const info = h('div', { class: 'pgw-info' });
    const traceEl = h('div', { class: 'pgw-h-trace' });
    root.append(treeEl, info,
      row('SET search_path TO', kit.pills(Object.entries(SP).map(([k, v]) => [k, v[0]]), sp, (v) => { sp = v; render(); })),
      traceEl);

    function resolve() {
      const db = DBS[conn], steps = [];
      for (const name of ['pg_catalog', ...SP[sp][1]]) {
        if (name === '$user') { steps.push(`<code>"$user"</code> means a schema named after your role (<code>${ROLE}</code>) — there isn’t one, so it’s skipped`); continue; }
        const tables = db.schemas[name];
        if (!tables) { steps.push(`<code>${name}</code> — no such schema in <b>${conn}</b>, skipped`); continue; }
        if (tables.includes('users')) { steps.push(`<code>${name}</code> — has a <code>users</code> table ✔ stop here`); return { schema: name, steps }; }
        steps.push(`<code>${name}</code>${name === 'pg_catalog' ? ' (always checked first)' : ''} — no <code>users</code> here`);
      }
      return { schema: null, steps };
    }
    function infoFor() {
      if (sel.k === 'cluster') return '<b>Cluster</b> (also called an <i>instance</i>): one running Postgres server — one server process listening on one port (default <code>5432</code>), owning one data directory (<code>PGDATA</code>). It holds many databases. Roles (users) and tablespaces belong to the whole cluster, not to one database.';
      if (sel.k === 'db') return `<b>Database <code>${sel.db}</code></b>: ${DBS[sel.db].note} A connection picks exactly one database (<code>psql -d ${sel.db}</code>, or <code>\\c ${sel.db}</code> to switch). One query can’t join tables from two databases — you’d need <code>postgres_fdw</code> or <code>dblink</code>.`;
      if (sel.k === 'schema') return `<b>Schema <code>${sel.schema}</code></b>: a namespace (like a folder) inside one database. ${SCHEMA_INFO[sel.schema]}`;
      return `<b>Table <code>${sel.schema}.${sel.table}</code></b> in database <b>${sel.db}</b>. Writing <code>${sel.schema}.${sel.table}</code> always finds exactly this table. Writing just <code>${sel.table}</code> makes Postgres search the schemas in <code>search_path</code>, in order, and take the first match.`;
    }
    function pick(e, v) { e.stopPropagation(); sel = v; if (v.db) conn = v.db; render(); }
    function render() {
      const r = resolve();
      const dbWrap = h('div', { class: 'pgw-h-dbs' });
      for (const [db, d] of Object.entries(DBS)) {
        const open = db === conn;
        const box = h('div', { class: 'pgw-h-box pgw-h-db' + (open ? ' open' : '') + (sel.k === 'db' && sel.db === db ? ' sel' : ''), onclick: (e) => pick(e, { k: 'db', db }) },
          h('div', { class: 'pgw-h-label' }, '🗄️ ', h('b', null, db), open ? h('span', { class: 'pgw-tag' }, 'connected') : null));
        if (open) {
          const sw = h('div', { class: 'pgw-h-schemas' });
          for (const [sc, tables] of Object.entries(d.schemas)) {
            sw.append(h('div', { class: 'pgw-h-box pgw-h-schema' + (sel.k === 'schema' && sel.schema === sc ? ' sel' : ''), onclick: (e) => pick(e, { k: 'schema', db, schema: sc }) },
              h('div', { class: 'pgw-h-label' }, '📁 ', h('b', null, sc)),
              h('div', { class: 'pgw-h-tables' }, tables.length ? tables.map((t) => h('button', {
                type: 'button',
                class: 'pgw-h-table' + (r.schema === sc && t === 'users' ? ' hit' : '') + (sel.k === 'table' && sel.schema === sc && sel.table === t ? ' sel' : ''),
                onclick: (e) => pick(e, { k: 'table', db, schema: sc, table: t }),
              }, t)) : h('span', { class: 'pgw-muted' }, '(no tables)'))));
          }
          box.append(sw);
        } else box.append(h('div', { class: 'pgw-muted' }, Object.keys(d.schemas).length + ' schemas · click to connect'));
        dbWrap.append(box);
      }
      treeEl.innerHTML = '';
      treeEl.append(h('div', { class: 'pgw-h-box pgw-h-cluster' + (sel.k === 'cluster' ? ' sel' : ''), onclick: (e) => pick(e, { k: 'cluster' }) },
        h('div', { class: 'pgw-h-label' }, '🖥️ ', h('b', null, 'Cluster'), h('span', { class: 'pgw-muted' }, ' · port 5432 · /var/lib/postgresql/18/main')),
        dbWrap));
      info.innerHTML = infoFor();
      traceEl.innerHTML = `<pre class="pgw-code">-- connected to ${conn} as role ${ROLE}\nSET search_path TO ${esc(SP[sp][0])};\nSELECT * FROM users;</pre><ol class="pgw-steps">${r.steps.map((x) => `<li>${x}</li>`).join('')}</ol>` +
        (r.schema ? `<div class="pgw-ok">→ reads <code>${r.schema}.users</code> in database ${conn}</div>`
          : `<div class="pgw-err">ERROR:  relation "users" does not exist</div>${conn !== 'app_db' ? '<div class="pgw-muted">The users tables live in <b>app_db</b>. Databases are isolated: search_path only looks inside the database you’re connected to.</div>' : ''}`);
    }
    render();
  });

  // =====================================================================
  // nulls — three-valued logic
  // =====================================================================
  def('nulls', (root, kit) => {
    tryit(root, 'pick <b>A</b>, an operator and <b>B</b>. Anything compared with <code>NULL</code> is usually <code>NULL</code> (“unknown”), and <code>WHERE</code> keeps a row only when the condition is <b>TRUE</b>.');
    const NAME = { T: 'TRUE', F: 'FALSE', N: 'NULL' };
    const nul = (a, b) => a === 'N' || b === 'N';
    const OPS = {
      AND: (a, b) => (a === 'F' || b === 'F' ? 'F' : nul(a, b) ? 'N' : 'T'),
      OR: (a, b) => (a === 'T' || b === 'T' ? 'T' : nul(a, b) ? 'N' : 'F'),
      '=': (a, b) => (nul(a, b) ? 'N' : a === b ? 'T' : 'F'),
      '<>': (a, b) => (nul(a, b) ? 'N' : a !== b ? 'T' : 'F'),
      'IS DISTINCT FROM': (a, b) => (a === b ? 'F' : 'T'),
      'IS NOT DISTINCT FROM': (a, b) => (a === b ? 'T' : 'F'),
    };
    const WHY = {
      AND: '<b>FALSE AND anything is FALSE</b> — even FALSE AND NULL, because the answer can’t become true. TRUE AND NULL is NULL: it depends on the unknown value.',
      OR: '<b>TRUE OR anything is TRUE</b> — even TRUE OR NULL. FALSE OR NULL is NULL: it depends on the unknown value.',
      '=': 'If either side is NULL the answer is NULL — <b>even NULL = NULL</b>. “Is unknown equal to unknown?” Unknown! Use <code>IS NULL</code> to test for NULL.',
      '<>': 'Same rule as <code>=</code>: any NULL makes the answer NULL. So <code>WHERE status &lt;&gt; \'done\'</code> silently skips rows where status is NULL.',
      'IS DISTINCT FROM': 'A NULL-safe <code>&lt;&gt;</code>: two NULLs count as “the same”, NULL vs a value counts as “different”. It never returns NULL.',
      'IS NOT DISTINCT FROM': 'A NULL-safe <code>=</code>: NULL IS NOT DISTINCT FROM NULL is TRUE. It never returns NULL.',
    };
    const V = [['T', 'TRUE'], ['F', 'FALSE'], ['N', 'NULL']];
    let a = 'T', b = 'N', op = '=';
    const pa = kit.pills(V, a, (v) => { a = v; render(); });
    const pb = kit.pills(V, b, (v) => { b = v; render(); });
    const po = kit.pills(Object.keys(OPS).map((k) => [k, k]), op, (v) => { op = v; render(); });
    const out = h('div', { class: 'pgw-n-out' });
    const tt = h('div');
    root.append(h('div', { class: 'pgw-stack' }, row('A', pa), row('operator', po), row('B', pb)), out, tt);
    const chip = (v) => `<span class="pgw-v pgw-v-${v}">${NAME[v]}</span>`;
    function render() {
      const r = OPS[op](a, b), not = r === 'N' ? 'N' : r === 'T' ? 'F' : 'T';
      out.innerHTML = `<div class="pgw-n-expr"><code>${NAME[a]} ${esc(op)} ${NAME[b]}</code> <span>→</span> ${chip(r)}</div>` +
        `<div class="${r === 'T' ? 'pgw-ok' : 'pgw-err'}">${r === 'T' ? '✅ <code>WHERE</code> keeps the row — the condition is TRUE.' : `❌ <code>WHERE</code> drops the row — ${r === 'N' ? 'NULL is not TRUE, so it counts as “no”.' : 'the condition is FALSE.'}`}</div>` +
        `<div class="pgw-muted">And <code>NOT (…)</code> would be ${chip(not)}${r === 'N' ? ' — NOT can’t rescue a NULL. The row is dropped either way.' : ''}</div>` +
        `<p class="pgw-p">${WHY[op]}</p>`;
      const cells = V.map(([x]) => [h('th', null, NAME[x]), ...V.map(([y]) => {
        const v = OPS[op](x, y);
        return h('td', { class: 'pgw-tt-cell' + (x === a && y === b ? ' on' : ''), onclick: () => { a = x; b = y; pa.set(x); pb.set(y); render(); }, html: chip(v) });
      })]);
      tt.innerHTML = '';
      tt.append(h('div', { class: 'mini-title' }, 'Truth table for A ' + op + ' B (click a cell)'), scroller(h('table', { class: 'pgw-table pgw-tt' },
        h('thead', null, h('tr', null, h('th', null, 'A ↓  B →'), V.map(([, l]) => h('th', null, l)))),
        h('tbody', null, cells.map((c) => h('tr', null, c))))));
    }
    render();
  });

  // =====================================================================
  // joins
  // =====================================================================
  def('joins', (root, kit) => {
    tryit(root, 'switch join types. Watch Meera (no orders) and order 104 (customer 9 doesn’t exist). Click a result row to see which source rows made it.');
    const C = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }, { id: 3, name: 'Meera' }];
    const O = [{ id: 101, cid: 1, amt: 250 }, { id: 102, cid: 1, amt: 80 }, { id: 103, cid: 2, amt: 120 }, { id: 104, cid: 9, amt: 60 }];
    const SEL = 'SELECT c.id, c.name, o.id AS order_id, o.customer_id, o.amount\nFROM customers c\n';
    const ON = ' ON o.customer_id = c.id';
    const J = {
      inner: { l: 'INNER', sql: SEL + 'JOIN orders o' + ON + ';', why: 'Only pairs where <code>ON</code> is true. Meera (no orders) and order 104 (no such customer) both disappear. <code>JOIN</code> means <code>INNER JOIN</code>.' },
      left: { l: 'LEFT', sql: SEL + 'LEFT JOIN orders o' + ON + ';', why: 'Every customer at least once. Meera has no match, so her order columns are <b>NULL</b>. Asha appears twice because she has two orders.' },
      right: { l: 'RIGHT', sql: SEL + 'RIGHT JOIN orders o' + ON + ';', why: 'Every order at least once. Order 104 has no customer, so the customer columns are NULL. Same as a LEFT JOIN with the tables swapped — most people just write LEFT.' },
      full: { l: 'FULL', sql: SEL + 'FULL JOIN orders o' + ON + ';', why: 'Everything from both sides. Matches are paired; leftovers on either side get NULLs.' },
      cross: { l: 'CROSS', sql: SEL + 'CROSS JOIN orders o;', why: 'Every customer with every order: 3 × 4 = 12 rows. No <code>ON</code>. Handy for generating combinations; a disaster when you forget a join condition.' },
      anti: { l: 'anti-join', sql: 'SELECT c.id, c.name\nFROM customers c\nLEFT JOIN orders o' + ON + '\nWHERE o.id IS NULL;', why: 'Customers with <b>no</b> orders: LEFT JOIN, then keep only rows where the order side is NULL. <code>WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)</code> gives the same result; both usually become a Hash Anti Join.' },
      semi: { l: 'semi-join', sql: 'SELECT c.id, c.name\nFROM customers c\nWHERE EXISTS (\n  SELECT 1 FROM orders o WHERE o.customer_id = c.id);', why: 'Customers with <b>at least one</b> order, each listed once. A plain JOIN would repeat Asha (two orders); EXISTS stops at the first match.' },
    };
    let mode = 'inner', pick = -1;
    const srcC = h('div'), srcO = h('div'), sqlEl = code(''), why = h('p', { class: 'pgw-p' }), resEl = h('div');
    root.append(row('Join', kit.pills(Object.entries(J).map(([k, v]) => [k, v.l]), mode, (v) => { mode = v; pick = -1; render(); })),
      h('div', { class: 'pgw-two' }, h('div', null, h('div', { class: 'mini-title' }, 'customers'), srcC), h('div', null, h('div', { class: 'mini-title' }, 'orders'), srcO)),
      sqlEl, why, h('div', { class: 'mini-title' }, 'Result'), resEl);
    function rows() {
      const m = (c) => O.filter((o) => o.cid === c.id);
      const out = [];
      if (mode === 'inner') C.forEach((c) => m(c).forEach((o) => out.push([c, o])));
      if (mode === 'left' || mode === 'full') C.forEach((c) => (m(c).length ? m(c).forEach((o) => out.push([c, o])) : out.push([c, null])));
      if (mode === 'full') O.filter((o) => !C.some((c) => c.id === o.cid)).forEach((o) => out.push([null, o]));
      if (mode === 'right') O.forEach((o) => out.push([C.find((c) => c.id === o.cid) || null, o]));
      if (mode === 'cross') C.forEach((c) => O.forEach((o) => out.push([c, o])));
      if (mode === 'anti') C.filter((c) => !m(c).length).forEach((c) => out.push([c, null]));
      if (mode === 'semi') C.filter((c) => m(c).length).forEach((c) => out.push([c, null]));
      return out;
    }
    function render() {
      const out = rows(), short = mode === 'anti' || mode === 'semi';
      const usedC = new Set(out.filter((r) => r[0]).map((r) => r[0].id));
      const usedO = new Set(short ? (mode === 'semi' ? O.filter((o) => usedC.has(o.cid)).map((o) => o.id) : []) : out.filter((r) => r[1]).map((r) => r[1].id));
      const sel = out[pick];
      const cls = (used, on) => (on ? 'pgw-sel' : used ? 'pgw-hit' : 'pgw-dim');
      srcC.innerHTML = ''; srcO.innerHTML = '';
      srcC.append(scroller(tbl(['id', 'name'], C.map((c) => [c.id, c.name]), (i) => ({ class: cls(usedC.has(C[i].id), sel && sel[0] === C[i]) }))));
      srcO.append(scroller(tbl(['id', 'customer_id', 'amount'], O.map((o) => [o.id, o.cid, o.amt]), (i) => ({ class: cls(usedO.has(O[i].id), sel && sel[1] === O[i]) }))));
      sqlEl.textContent = J[mode].sql;
      why.innerHTML = J[mode].why + ` <b>${out.length} row${out.length === 1 ? '' : 's'}.</b>`;
      const cols = short ? ['id', 'name'] : ['c.id', 'c.name', 'order_id', 'customer_id', 'amount'];
      const data = out.map(([c, o]) => (short ? [c.id, c.name] : [c && c.id, c && c.name, o && o.id, o && o.cid, o && o.amt]));
      resEl.innerHTML = '';
      resEl.append(scroller(tbl(cols, data, (i) => ({ class: 'pgw-click' + (i === pick ? ' pgw-sel' : ''), onclick: () => { pick = i === pick ? -1 : i; render(); } }))));
    }
    render();
  });

  // =====================================================================
  // window — window functions and frames
  // =====================================================================
  def('window', (root, kit) => {
    tryit(root, 'pick a function, flip <code>PARTITION BY rep</code>, change the frame. Click any result row to highlight the rows its window function looked at.');
    const DATA = [
      ['Asha', '2025-01', 100], ['Asha', '2025-02', 150], ['Asha', '2025-03', 150], ['Asha', '2025-04', 90],
      ['Ravi', '2025-01', 200], ['Ravi', '2025-02', 120], ['Ravi', '2025-03', 180], ['Ravi', '2025-04', 210],
    ].map(([rep, month, amount]) => ({ rep, month, amount }));
    const FN = {
      row_number: { k: 'rank', e: 'row_number()', a: 'rn', why: '1, 2, 3… inside each window, in ORDER BY order. Ties get different numbers (which one is first is arbitrary).' },
      rank: { k: 'rank', e: 'rank()', a: 'rnk', why: 'Ties share a rank and leave a gap: 1, 2, 2, 4. Look at the two 150s.' },
      dense_rank: { k: 'rank', e: 'dense_rank()', a: 'drnk', why: 'Ties share a rank with no gap: 1, 2, 2, 3.' },
      sum: { k: 'agg', e: 'sum(amount)', a: 'running_total', why: 'An aggregate used as a window function: sums the rows in each row’s <b>frame</b>. Unlike GROUP BY, every row stays in the output.' },
      lag: { k: 'nav', e: 'lag(amount)', a: 'prev_amount', why: 'The value from the previous row in the window (NULL for the first). Great for “change since last month”.' },
      lead: { k: 'nav', e: 'lead(amount)', a: 'next_amount', why: 'The value from the next row in the window (NULL for the last).' },
      avg: { k: 'agg', e: 'avg(amount)', a: 'moving_avg', why: 'Average over the frame. With “2 PRECEDING → current” it’s a 3-month moving average.' },
    };
    const FR = {
      dflt: { l: 'default', sql: '', d: 'Default frame with ORDER BY: <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>. RANGE includes <b>peers</b> — rows with the same ORDER BY value — so tied rows get the same running total.' },
      rows: { l: 'ROWS unbounded → current', sql: 'ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW', d: 'Exactly the rows from the start up to this row, ties or not. Usually what people mean by “running total”.' },
      m3: { l: '2 PRECEDING → current', sql: 'ROWS BETWEEN 2 PRECEDING AND CURRENT ROW', d: 'This row plus the two before it: a sliding window of 3.' },
      all: { l: 'whole partition', sql: 'ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING', d: 'Every row in the partition: same value on every row (e.g. a partition total).' },
    };
    let fn = 'sum', part = true, fr = 'dflt', pick = -1;
    const frPills = kit.pills(Object.entries(FR).map(([k, v]) => [k, v.l]), fr, (v) => { fr = v; pick = -1; render(); });
    const frRow = row('Frame', frPills);
    const sqlEl = code(''), why = h('p', { class: 'pgw-p' }), res = h('div'), log = kit.log();
    root.append(row('Function', kit.pills(Object.keys(FN).map((k) => [k, k === 'avg' ? 'avg (moving 3)' : k === 'sum' ? 'sum (running)' : k]), fn, (v) => {
      fn = v; fr = v === 'avg' ? 'm3' : 'dflt'; frPills.set(fr); pick = -1; render();
    })), h('div', { class: 'sim-controls' }, kit.toggle('PARTITION BY rep', (v) => { part = v; pick = -1; render(); }, true)), frRow, sqlEl, why, res, log);
    function compute() {
      const f = FN[fn], isRank = f.k === 'rank';
      const cmp = (x, y) => (isRank ? y.amount - x.amount : x.month.localeCompare(y.month));
      const groups = part ? ['Asha', 'Ravi'].map((r) => DATA.filter((d) => d.rep === r)) : [DATA.slice()];
      const out = [];
      groups.forEach((g) => {
        g.sort((x, y) => cmp(x, y) || x.rep.localeCompare(y.rep) || x.month.localeCompare(y.month));
        const base = out.length;
        g.forEach((r, i) => {
          const firstPeer = g.findIndex((x) => cmp(x, r) === 0);
          let lastPeer = i; while (lastPeer + 1 < g.length && cmp(g[lastPeer + 1], r) === 0) lastPeer++;
          let frame = [], val;
          if (f.k === 'rank') {
            frame = g.map((_, j) => j);
            val = fn === 'row_number' ? i + 1 : fn === 'rank' ? firstPeer + 1 : new Set(g.slice(0, i + 1).map((x) => x.amount)).size;
          } else if (f.k === 'nav') {
            const j = fn === 'lag' ? i - 1 : i + 1;
            frame = g[j] ? [j] : [];
            val = g[j] ? g[j].amount : null;
          } else {
            const [lo, hi] = fr === 'dflt' ? [0, lastPeer] : fr === 'rows' ? [0, i] : fr === 'm3' ? [Math.max(0, i - 2), i] : [0, g.length - 1];
            for (let j = lo; j <= hi; j++) frame.push(j);
            const sum = frame.reduce((t, j) => t + g[j].amount, 0);
            val = fn === 'sum' ? sum : (sum / frame.length).toFixed(2);
          }
          out.push({ r, val, frame: frame.map((j) => base + j), part: g.map((_, j) => base + j) });
        });
      });
      return out;
    }
    function render() {
      const f = FN[fn], agg = f.k === 'agg', isRank = f.k === 'rank';
      const ord = isRank ? 'amount DESC' : 'month';
      const over = `${part ? 'PARTITION BY rep ' : ''}ORDER BY ${ord}${agg && FR[fr].sql ? '\n         ' + FR[fr].sql : ''}`;
      const call = `${f.e} OVER (${over})`;
      sqlEl.textContent = `SELECT rep, month, amount,\n       ${fn === 'avg' ? `round(${call}, 2)` : call} AS ${f.a}\nFROM sales\nORDER BY ${part ? 'rep, ' : ''}${ord}${part || isRank ? '' : ', rep'};`;
      frRow.classList.toggle('pgw-disabled', !agg);
      why.innerHTML = f.why + ' ' + (agg ? FR[fr].d : '<span class="pgw-muted">Ranking functions and lag/lead ignore the frame — they always look at the whole partition in order.</span>');
      const out = compute(), sel = out[pick];
      res.innerHTML = '';
      res.append(scroller(tbl(['rep', 'month', 'amount', f.a], out.map((o) => [o.r.rep, o.r.month, o.r.amount, o.val]), (i) => ({
        class: 'pgw-click' + (i === pick ? ' pgw-sel' : sel && sel.frame.includes(i) ? ' pgw-hit' : sel && !sel.part.includes(i) ? ' pgw-dim' : '') + (part && i > 0 && out[i].r.rep !== out[i - 1].r.rep ? ' pgw-break' : ''),
        onclick: () => { pick = i === pick ? -1 : i; render(); if (pick >= 0) explain(out[pick], out); },
      }))));
    }
    function explain(o, out) {
      const f = FN[fn], who = `${o.r.rep} ${o.r.month}`;
      if (f.k === 'nav') return log.add(`Row <b>${who}</b>: ${fn} looks at the ${fn === 'lag' ? 'previous' : 'next'} row ${o.frame.length ? `(${out[o.frame[0]].r.rep} ${out[o.frame[0]].r.month}) → <b>${o.val}</b>` : '— there is none, so <b>NULL</b>'}.`);
      if (f.k === 'rank') return log.add(`Row <b>${who}</b>: ${fn} ranks it inside its ${part ? 'partition (' + o.r.rep + ')' : 'window (all rows)'} ordered by amount DESC → <b>${o.val}</b>.`);
      log.add(`Row <b>${who}</b>: frame = ${o.frame.length} row(s): ${o.frame.map((j) => out[j].r.amount).join(' + ')} → ${fn} = <b>${o.val}</b>.`);
    }
    render();
  });

  // =====================================================================
  // mvcc — tuple versions, xmin/xmax, snapshots, VACUUM
  // =====================================================================
  def('mvcc', (root, kit) => {
    tryit(root, 'T1: <b>BEGIN</b> → <b>UPDATE</b>. Then <b>SELECT</b> in T2 — it still sees the old version. Try T2: BEGIN → UPDATE (it must wait), then COMMIT T1. Watch dead versions pile up, then <b>VACUUM</b>.');
    let nextXid, status, heap, S;
    const log = kit.log();
    const running = () => Object.keys(status).filter((x) => status[x] === 'running').map(Number);
    const snap = () => ({ xmax: nextXid, xip: new Set(running()) });
    const cb = (x, sn) => status[x] === 'committed' && !sn.xip.has(x) && x < sn.xmax;
    function visible(t, sn, my) {
      if (!(t.xmin === my || cb(t.xmin, sn))) return false;
      if (!t.xmax) return true;
      if (t.xmax === my) return false;
      if (status[t.xmax] === 'aborted') return true;
      return !cb(t.xmax, sn);
    }
    const seen = (se) => heap.find((t) => visible(t, snap(), se.xid));
    function state(t) {
      if (status[t.xmin] === 'aborted') return ['dead', 'dead (rolled back)'];
      if (status[t.xmin] === 'running') return ['new', 'new, uncommitted'];
      if (t.xmax && status[t.xmax] === 'running') return ['lock', 'live, being updated'];
      if (t.xmax && status[t.xmax] === 'committed') {
        const run = running(), hz = run.length ? Math.min(...run) : nextXid;
        return t.xmax < hz ? ['dead', 'dead — removable'] : ['recent', 'dead, kept (older tx open)'];
      }
      return ['live', 'live'];
    }
    function reset() {
      nextXid = 100; status = { 99: 'committed' };
      heap = [{ slot: 1, xmin: 99, xmax: 0, bal: 100 }];
      S = { 1: { n: 1, xid: null, inTx: false, wait: null, delta: 10, last: '–' }, 2: { n: 2, xid: null, inTx: false, wait: null, delta: -30, last: '–' } };
      log.clear(); log.add('One row: <code>accounts(id=1, balance=100)</code>, written long ago by xid 99. T1 adds 10, T2 subtracts 30. Both run at Read Committed (the default).');
    }
    const other = (se) => S[se.n === 1 ? 2 : 1];
    function tryUpdate(se, woke) {
      const t = seen(se);
      if (t.xmax && t.xmax !== se.xid && status[t.xmax] === 'running') {
        se.wait = t.xmax;
        log.add(`T${se.n}: UPDATE must <b>wait</b> — T${other(se).n} (xid ${t.xmax}) already updated this row and hasn’t finished. Writers block writers on the same row; readers never block.`, 'warn');
        return;
      }
      se.wait = null;
      t.xmax = se.xid;
      const used = new Set(heap.map((x) => x.slot)); let slot = 1; while (used.has(slot)) slot++;
      const nt = { slot, xmin: se.xid, xmax: 0, bal: t.bal + se.delta };
      heap.push(nt); heap.sort((x, y) => x.slot - y.slot);
      log.add(`${woke ? woke + ' ' : ''}T${se.n}: <code>UPDATE accounts SET balance = balance ${se.delta > 0 ? '+ ' + se.delta : '- ' + -se.delta};</code> No overwrite! Old version (0,${t.slot}) gets <b>xmax=${se.xid}</b>; a new version (0,${slot}) is written with <b>xmin=${se.xid}</b>, balance ${nt.bal}.`);
    }
    const act = {
      begin(se) { se.inTx = true; log.add(`T${se.n}: <code>BEGIN;</code> No transaction ID yet — Postgres assigns an xid only at the first write.`); },
      select(se) {
        const t = seen(se); se.last = t ? t.bal : '–';
        log.add(`T${se.n}: <code>SELECT balance …</code> → <b>${se.last}</b>${t ? ` (version (0,${t.slot}))` : ''}. ${se.inTx ? 'Read Committed: each statement takes a fresh snapshot — everything committed before it started, plus its own changes.' : 'Autocommit: a fresh snapshot of everything committed.'}`);
      },
      update(se) {
        if (!se.xid) { se.xid = nextXid++; status[se.xid] = 'running'; log.add(`T${se.n} gets xid <b>${se.xid}</b> (first write).`); }
        tryUpdate(se);
      },
      commit(se) { end(se, true); },
      rollback(se) { end(se, false); },
    };
    function end(se, ok) {
      const x = se.xid;
      if (x) status[x] = ok ? 'committed' : 'aborted';
      log.add(`T${se.n}: <code>${ok ? 'COMMIT' : 'ROLLBACK'};</code> ${x ? (ok ? `xid ${x} is marked committed in the commit log (pg_xact). Its new version is now visible to new snapshots.` : `xid ${x} is marked aborted. Its new version is instantly dead — nothing had to be undone.`) : 'It never wrote, so it never got an xid.'}`, ok ? 'good' : 'warn');
      se.xid = null; se.inTx = false; se.wait = null;
      const o = other(se);
      if (x && o.wait === x) tryUpdate(o, ok ? `T${o.n} wakes up: T${se.n} committed, so (Read Committed) it re-reads the newest version and applies its change on top.` : `T${o.n} wakes up: T${se.n} rolled back, so it updates the original version.`);
    }
    function vacuum() {
      const before = heap.length;
      heap = heap.filter((t) => state(t)[0] !== 'dead');
      const n = before - heap.length;
      log.add(n ? `<code>VACUUM accounts;</code> removed ${n} dead version(s). Their space in the page can be reused.` : '<code>VACUUM</code>: nothing removable. Dead versions that an open transaction might still need are kept.', n ? 'good' : '');
      render();
    }
    const heapEl = h('div'), xidsEl = h('div', { class: 'pgw-muted pgw-small' });
    const sess = [1, 2].map((n) => {
      const st = h('div', { class: 'pgw-sess-status' }), last = h('div', { class: 'pgw-small' });
      const b = {};
      const btns = h('div', { class: 'pgw-btns' }, ['begin', 'update', 'select', 'commit', 'rollback'].map((k) => (b[k] = kit.btn(k.toUpperCase(), () => { act[k](S[n]); render(); }, k === 'commit' ? 'good' : k === 'rollback' ? 'bad' : ''))));
      const el = h('div', { class: 'pgw-panel' }, h('div', { class: 'mini-title' }, `T${n} · balance ${n === 1 ? '+ 10' : '− 30'}`), st, btns, last);
      return { el, st, last, b };
    });
    const stLive = kit.stat('Visible versions'), stDead = kit.stat('Dead versions'), stX = kit.stat('Next xid');
    root.append(h('div', { class: 'pgw-two' }, sess[0].el, sess[1].el),
      h('div', { class: 'mini-title pgw-mt' }, 'Heap page of table accounts'), heapEl, xidsEl,
      h('div', { class: 'sim-controls pgw-mt' }, kit.btn('🧹 VACUUM', vacuum, 'primary'), kit.btn('↺ Reset', () => { reset(); render(); }), h('div', { class: 'stats' }, stLive, stDead, stX)), log);
    const fx = (x) => (x === 0 ? '0' : x + (status[x] === 'aborted' ? ' ✗' : status[x] === 'running' ? ' …' : ''));
    function render() {
      const v1 = seen(S[1]), v2 = seen(S[2]);
      heapEl.innerHTML = '';
      heapEl.append(scroller(tbl(['ctid', 'xmin', 'xmax', 'balance', 'state', 'T1 sees', 'T2 sees'],
        heap.map((t) => { const st = state(t); return [`(0,${t.slot})`, fx(t.xmin), fx(t.xmax), t.bal, h('span', { class: 'pgw-st pgw-st-' + st[0] }, st[1]), t === v1 ? '👁' : '', t === v2 ? '👁' : '']; }),
        (i) => ({ class: ['dead', 'recent'].includes(state(heap[i])[0]) ? 'pgw-dim' : '' }))));
      xidsEl.textContent = 'xmin = xid that created the version · xmax = xid that deleted/updated it (0 = nobody) · “…” = still running · “✗” = rolled back';
      [1, 2].forEach((n) => {
        const se = S[n], ui = sess[n - 1];
        ui.st.innerHTML = se.wait ? `<span class="pgw-warn">⏳ waiting for xid ${se.wait} to finish</span>` : se.inTx ? `in transaction · ${se.xid ? 'xid ' + se.xid : 'no xid yet'}` : '<span class="pgw-muted">idle (autocommit)</span>';
        ui.last.textContent = 'last SELECT: ' + se.last;
        ui.b.begin.disabled = se.inTx;
        ui.b.update.disabled = ui.b.commit.disabled = ui.b.rollback.disabled = !se.inTx || !!se.wait;
        ui.b.select.disabled = !!se.wait;
      });
      stLive.set(heap.filter((t) => ['live', 'lock'].includes(state(t)[0])).length);
      stDead.set(heap.filter((t) => ['dead', 'recent'].includes(state(t)[0])).length);
      stX.set(nextXid);
    }
    reset(); render();
  });

  // =====================================================================
  // vacuum — pages, dead tuples, bloat, autovacuum
  // =====================================================================
  def('vacuum', (root, kit, alive) => {
    tryit(root, 'press <b>UPDATE 20%</b> a few times and watch dead tuples (red) pile up. <b>VACUUM</b> turns them into free space that the next INSERTs reuse — but the file doesn’t shrink. <b>VACUUM FULL</b> rewrites the table compactly, behind a heavy lock.');
    const SLOTS = 40;
    let pages, auto = true, busy = false, autoPending = false;
    const pagesEl = h('div', { class: 'pgw-vac-pages' }), lockEl = h('div', { class: 'pgw-lockbar', hidden: true });
    const stL = kit.stat('Live'), stD = kit.stat('Dead'), stB = kit.stat('Bloat'), stS = kit.stat('Table size');
    const thEl = h('div', { class: 'pgw-small pgw-mono' }), log = kit.log();
    const live = () => pages.flat().filter((x) => x === 'L').length;
    const dead = () => pages.flat().filter((x) => x === 'D').length;
    function put(v) {
      for (const p of pages) { const i = p.indexOf('F'); if (i >= 0) { p[i] = v; return; } }
      const p = Array(SLOTS).fill('F'); p[0] = v; pages.push(p);
    }
    function pickLive(n) {
      const all = []; pages.forEach((p, pi) => p.forEach((x, i) => { if (x === 'L') all.push([pi, i]); }));
      for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
      return all.slice(0, n);
    }
    function reset() { pages = []; for (let i = 0; i < 200; i++) put('L'); log.clear(); log.add('Table <code>orders</code>: 200 rows, 40 rows per 8 KB page.'); }
    const threshold = () => Math.round(50 + 0.2 * live());
    const act = {
      update() {
        const n = Math.round(live() * 0.2), picked = pickLive(n);
        picked.forEach(([p, i]) => { pages[p][i] = 'D'; });
        picked.forEach(() => put('L'));
        log.add(`<code>UPDATE</code> ${n} rows: each old version becomes a <b>dead tuple</b> and a new version is written into free space (or a new page).`);
      },
      del() {
        const n = Math.round(live() * 0.1);
        pickLive(n).forEach(([p, i]) => { pages[p][i] = 'D'; });
        log.add(`<code>DELETE</code> ${n} rows: they’re only marked deleted (xmax set). Space is not freed yet.`);
      },
      insert() {
        const before = pages.length;
        for (let i = 0; i < 30; i++) put('L');
        log.add(`<code>INSERT</code> 30 rows${pages.length > before ? ` — no free space left, so the table grew by ${pages.length - before} page(s)` : ' — they went into existing free space; the table didn’t grow'}.`, pages.length > before ? 'warn' : 'good');
      },
    };
    function vacuum(byAuto) {
      const d = dead();
      pages.forEach((p) => p.forEach((x, i) => { if (x === 'D') p[i] = 'F'; }));
      let cut = 0; while (pages.length > 1 && pages[pages.length - 1].every((x) => x === 'F')) { pages.pop(); cut++; }
      log.add(`${byAuto ? '🤖 autovacuum: ' : ''}<code>VACUUM orders;</code> ${d} dead tuples → free space, recorded in the free space map. Reads & writes kept running (lock: SHARE UPDATE EXCLUSIVE). ${cut ? `${cut} empty page(s) at the very end were truncated.` : 'File size unchanged — space is reused, not returned to the OS.'}`, 'good');
    }
    async function full() {
      if (busy) return;
      busy = true; lockEl.hidden = false; render();
      lockEl.textContent = '🔒 ACCESS EXCLUSIVE lock on orders — every SELECT, INSERT, UPDATE and DELETE on this table is waiting…';
      log.add('<code>VACUUM FULL orders;</code> copies all live rows into a brand-new file, rebuilds every index, then drops the old file. It holds an <b>ACCESS EXCLUSIVE</b> lock the whole time and needs disk space for the copy. On a big table that’s minutes to hours of downtime — tools like <code>pg_repack</code> do it online.', 'warn');
      await pause(1600); if (!alive()) return;
      const n = live(); pages = []; for (let i = 0; i < n; i++) put('L');
      busy = false; lockEl.hidden = true;
      log.add(`Rewrite done: ${pages.length} page(s), 0% bloat. Lock released.`, 'good');
      render();
    }
    function after() {
      render();
      if (auto && !autoPending && dead() > threshold()) {
        autoPending = true;
        log.add(`autovacuum launcher (wakes every autovacuum_naptime = 1 min): ${dead()} dead &gt; ${threshold()} → schedule VACUUM.`, 'warn');
        SD.after(() => { autoPending = false; if (!busy) { vacuum(true); render(); } }, RM ? 50 : 1100);
      }
    }
    const btns = [
      kit.btn('✏️ UPDATE 20%', () => { act.update(); after(); }),
      kit.btn('🗑️ DELETE 10%', () => { act.del(); after(); }),
      kit.btn('➕ INSERT 30', () => { act.insert(); after(); }),
      kit.btn('🧹 VACUUM', () => { vacuum(false); after(); }, 'primary'),
      kit.btn('🏗️ VACUUM FULL', full),
      kit.btn('↺ Reset', () => { reset(); render(); }),
    ];
    root.append(h('div', { class: 'sim-controls' }, btns, kit.toggle('autovacuum', (v) => { auto = v; log.add(v ? 'autovacuum on (the default — leave it on!).' : 'autovacuum off: nothing cleans up unless you run VACUUM yourself.', v ? '' : 'warn'); after(); }, true)),
      lockEl, pagesEl,
      h('div', { class: 'pgw-legend' }, h('span', null, h('i', { class: 'pgw-slot L' }), ' live'), h('span', null, h('i', { class: 'pgw-slot D' }), ' dead'), h('span', null, h('i', { class: 'pgw-slot F' }), ' free')),
      h('div', { class: 'stats' }, stL, stD, stB, stS), thEl, log);
    function render() {
      pagesEl.innerHTML = '';
      pages.forEach((p, pi) => pagesEl.append(h('div', { class: 'pgw-vac-page' }, h('div', { class: 'pgw-vac-ptitle' }, 'page ' + pi), h('div', { class: 'pgw-vac-grid' }, p.map((x) => h('i', { class: 'pgw-slot ' + x }))))));
      const total = pages.length * SLOTS, l = live(), d = dead();
      stL.set(l); stD.set(d); stB.set(Math.round(((total - l) / total) * 100) + '%'); stS.set(pages.length * 8 + ' KB');
      thEl.textContent = `autovacuum runs when dead (${d}) > autovacuum_vacuum_threshold 50 + autovacuum_vacuum_scale_factor 0.2 × rows (${l}) = ${threshold()}`;
      btns.forEach((b) => { b.disabled = busy; });
    }
    reset(); render();
  });

  // =====================================================================
  // wal — write-ahead log, checkpoints, crash recovery
  // =====================================================================
  def('wal', (root, kit, alive) => {
    tryit(root, 'press <b>UPDATE + COMMIT</b> a few times, then <b>💥 Crash</b> and <b>Recover</b>. Then turn on <code>synchronous_commit = off</code> and crash right after a commit.');
    const fmt = (n) => '0/' + n.toString(16).toUpperCase();
    let lsn, flushed, redo, walBuf, walDisk, buf, dirty, disk, fpw, crashed, busy = false, sync = true, tx, k;
    function reset() {
      lsn = 0x3000028; flushed = lsn; redo = lsn; walBuf = []; walDisk = []; buf = { 1: 100, 2: 100, 3: 100 }; dirty = {}; disk = { ...buf }; fpw = {}; crashed = false; busy = false; tx = 740; k = 0;
    }
    const panel = (title) => { const body = h('div', { class: 'pgw-wal-body' }); const el = h('div', { class: 'pgw-panel pgw-wal-p' }, h('div', { class: 'mini-title' }, title), body); el.body = body; return el; };
    const pBuf = panel('🧠 shared_buffers (RAM)'), pWb = panel('📝 WAL buffers (RAM)'), pWd = panel('💾 pg_wal/ (disk)'), pDisk = panel('🗄️ data files (disk)');
    const stIns = kit.stat('Insert LSN'), stFl = kit.stat('Flushed LSN'), stRedo = kit.stat('Redo point');
    const log = kit.log();
    const flush = () => { walDisk.push(...walBuf); walBuf = []; flushed = lsn; };
    async function txn() {
      if (busy || crashed) return; busy = true; render();
      const id = (k++ % 3) + 1, xid = ++tx;
      log.add(`Client: <code>UPDATE accounts SET balance = balance + 10 WHERE id = ${id};</code> (xid ${xid})`);
      await pause(450); if (!alive()) return;
      buf[id] += 10; dirty[id] = true;
      const first = !fpw[id]; fpw[id] = true;
      lsn += first ? 0x2030 : 0x48;
      walBuf.push({ lsn, t: `UPDATE id=${id} → ${buf[id]}${first ? ' +page image' : ''}`, id, v: buf[id] });
      pulse(pBuf); pulse(pWb);
      log.add(`The page is changed in <b>shared_buffers</b> (now “dirty”) and a WAL record goes into the WAL buffer at LSN ${fmt(lsn)}.${first ? ' First change to this page since the last checkpoint, so the full 8 KB page image is logged too (full_page_writes — protects against torn pages).' : ''} The data file is <b>not</b> touched.`);
      render(); await pause(650); if (!alive()) return;
      lsn += 0x20; walBuf.push({ lsn, t: `COMMIT xid ${xid}`, commit: true });
      if (sync) {
        flush(); pulse(pWd);
        log.add(`<code>COMMIT;</code> → WAL written and <b>fsync</b>ed to disk up to ${fmt(flushed)}. Only now does the client hear “COMMIT”. Durable.`, 'good');
      } else {
        log.add('<code>COMMIT;</code> returned instantly — its WAL is still only in RAM. The WAL writer flushes it soon (really within 3 × wal_writer_delay ≈ 600 ms; slowed to 4 s here). A crash now loses this commit.', 'warn');
        SD.after(() => { if (!crashed && walBuf.length) { flush(); pulse(pWd); log.add(`walwriter flushed WAL up to ${fmt(flushed)}. Those commits are safe now.`); render(); } }, RM ? 1500 : 4000);
      }
      busy = false; render();
    }
    async function checkpoint() {
      if (busy || crashed) return; busy = true;
      redo = lsn; flush();
      log.add(`<code>CHECKPOINT</code> starts. Redo point = ${fmt(redo)}: crash recovery will start replaying from here.`);
      render(); await pause(500); if (!alive()) return;
      const n = Object.keys(dirty).length;
      for (const id in dirty) disk[id] = buf[id];
      dirty = {}; fpw = {};
      lsn += 0x70; walDisk.push({ lsn, t: `CHECKPOINT redo=${fmt(redo)}` }); flushed = lsn;
      pulse(pDisk);
      log.add(`Checkpointer wrote ${n} dirty page(s) to the data files, fsynced them and logged a checkpoint record. WAL before the redo point is no longer needed for crash recovery and can be recycled.`, 'good');
      busy = false; render();
    }
    function crash() {
      if (busy || crashed) return;
      crashed = true;
      const lost = walBuf.filter((r) => r.commit).length;
      walBuf = []; lsn = flushed; buf = null; dirty = {};
      log.add(`💥 Crash! RAM is gone: shared_buffers and the WAL buffer. ${lost ? `<b>${lost} commit(s) the client was told succeeded never reached pg_wal — they are lost.</b>` : 'Every commit was already flushed to pg_wal.'} The data files still hold whatever the last checkpoint wrote.`, lost ? 'bad' : 'warn');
      render();
    }
    async function recover() {
      if (!crashed || busy) return; busy = true;
      buf = { ...disk };
      const todo = walDisk.filter((r) => r.lsn > redo && r.id);
      log.add(`Startup: pg_control says the last checkpoint’s redo point is ${fmt(redo)}. Pages are read from the data files and ${todo.length} WAL record(s) after it are replayed…`);
      render();
      for (const r of todo) { await pause(450); if (!alive()) return; buf[r.id] = r.v; dirty[r.id] = true; pulse(pBuf); log.add(`redo ${fmt(r.lsn)}: ${r.t}`); render(); }
      for (const id in dirty) disk[id] = buf[id];
      dirty = {}; fpw = {}; redo = lsn; lsn += 0x70; walDisk.push({ lsn, t: `CHECKPOINT (end of recovery) redo=${fmt(redo)}` }); flushed = lsn;
      crashed = false; busy = false;
      log.add('✅ Recovery done: every change whose WAL reached disk is back, and an end-of-recovery checkpoint wrote the pages out. The database is consistent and accepts connections again.', 'good');
      render();
    }
    const bTx = kit.btn('✏️ UPDATE + COMMIT', txn, 'primary'), bCk = kit.btn('📌 CHECKPOINT', checkpoint), bCr = kit.btn('💥 Crash', crash, 'bad'), bRe = kit.btn('🔁 Recover', recover, 'good');
    root.append(h('div', { class: 'sim-controls' }, bTx, bCk, bCr, bRe,
      kit.toggle('synchronous_commit = off', (v) => { sync = !v; log.add(v ? 'synchronous_commit = off: COMMIT no longer waits for the WAL flush. Faster, but a crash can lose the last ~600 ms of commits (never corrupts data).' : 'synchronous_commit = on (default): COMMIT waits for the WAL flush.', v ? 'warn' : ''); }),
      kit.btn('↺ Reset', () => { reset(); log.clear(); render(); })),
    h('div', { class: 'pgw-wal-grid' }, pBuf, pWb, pWd, pDisk), h('div', { class: 'stats pgw-mt' }, stIns, stFl, stRedo), log);
    const rec = (r, old) => h('div', { class: 'pgw-wal-rec' + (old ? ' old' : '') }, h('span', { class: 'pgw-mono' }, fmt(r.lsn)), ' ', r.t);
    function render() {
      pBuf.body.innerHTML = ''; pWb.body.innerHTML = ''; pWd.body.innerHTML = ''; pDisk.body.innerHTML = '';
      if (!buf) pBuf.body.append(h('div', { class: 'pgw-err' }, '(empty — RAM lost)'));
      else Object.keys(buf).forEach((id) => pBuf.body.append(h('div', { class: 'pgw-wal-rec' }, `id=${id} balance ${buf[id]} `, dirty[id] ? h('span', { class: 'pgw-tag pgw-tag-warn' }, 'dirty') : null)));
      if (!walBuf.length) pWb.body.append(h('div', { class: 'pgw-muted' }, '(empty)'));
      walBuf.forEach((r) => pWb.body.append(rec(r)));
      const shown = walDisk.slice(-6);
      if (!shown.length) pWd.body.append(h('div', { class: 'pgw-muted' }, '(no records yet)'));
      if (walDisk.length > 6) pWd.body.append(h('div', { class: 'pgw-muted' }, `… ${walDisk.length - 6} older`));
      shown.forEach((r) => pWd.body.append(rec(r, r.lsn <= redo)));
      Object.keys(disk).forEach((id) => pDisk.body.append(h('div', { class: 'pgw-wal-rec' }, `id=${id} balance ${disk[id]}`)));
      stIns.set(fmt(lsn)); stFl.set(fmt(flushed)); stRedo.set(fmt(redo));
      bTx.disabled = bCk.disabled = bCr.disabled = busy || crashed;
      bRe.disabled = busy || !crashed;
    }
    reset(); render();
  });

  // =====================================================================
  // isolation — anomalies per isolation level
  // =====================================================================
  def('isolation', (root, kit) => {
    tryit(root, 'pick an isolation level and a scenario, then press <b>Step ▶</b> to run the two sessions one statement at a time. Compare the same scenario under all three levels.');
    const LV = { rc: 'READ COMMITTED', rr: 'REPEATABLE READ', sr: 'SERIALIZABLE' };
    const o = (rc, rr = rc, sr = rr) => ({ rc, rr, sr });
    const E1 = 'ERROR:  could not serialize access due to concurrent update  (SQLSTATE 40001)';
    const E2 = 'ERROR:  could not serialize access due to read/write dependencies among transactions  (SQLSTATE 40001)';
    const BEGIN = (n) => ({ s: n, sql: 'BEGIN ISOLATION LEVEL {L};', out: 'BEGIN' });
    const SC = {
      nonrep: {
        l: 'Non-repeatable read', setup: 'accounts: (id 1, balance 100)',
        steps: [BEGIN(1),
          { s: 1, sql: 'SELECT balance FROM accounts WHERE id = 1;', out: '100', note: o('', 'The snapshot is taken now, at the first query (not at BEGIN).') },
          { s: 2, sql: 'UPDATE accounts SET balance = 50 WHERE id = 1;', out: 'UPDATE 1   (autocommit → committed)' },
          { s: 1, sql: 'SELECT balance FROM accounts WHERE id = 1;', out: o('50', '100'), cls: o('bad', 'good') },
          { s: 1, sql: 'COMMIT;', out: 'COMMIT' }],
        verdict: o('❌ <b>Non-repeatable read.</b> Same query, same transaction, different answer. Read Committed takes a new snapshot for every statement.',
          '✅ Both reads return 100. Repeatable Read uses one snapshot for the whole transaction.',
          '✅ Both reads return 100 (one snapshot for the whole transaction). No error: S1 only read, nothing conflicts.'),
      },
      phantom: {
        l: 'Phantom read', setup: 'accounts: (1, 100), (2, 100)',
        steps: [BEGIN(1),
          { s: 1, sql: 'SELECT count(*) FROM accounts WHERE balance > 50;', out: '2' },
          { s: 2, sql: 'INSERT INTO accounts VALUES (3, 500);', out: 'INSERT 0 1   (autocommit → committed)' },
          { s: 1, sql: 'SELECT count(*) FROM accounts WHERE balance > 50;', out: o('3', '2'), cls: o('bad', 'good') },
          { s: 1, sql: 'COMMIT;', out: 'COMMIT' }],
        verdict: o('❌ <b>Phantom read.</b> A new row appeared inside the same transaction.',
          '✅ Still 2. The SQL standard allows phantoms at Repeatable Read, but Postgres’s snapshot-based Repeatable Read never shows them.',
          '✅ Still 2 — same snapshot all transaction long.'),
      },
      lost: {
        l: 'Lost update', setup: 'accounts: (id 1, balance 100). Each app reads, adds in code, writes back.',
        steps: [BEGIN(1), BEGIN(2),
          { s: 1, sql: 'SELECT balance FROM accounts WHERE id = 1;', out: '100', note: 'app plans: 100 + 10' },
          { s: 2, sql: 'SELECT balance FROM accounts WHERE id = 1;', out: '100', note: 'app plans: 100 + 20' },
          { s: 1, sql: 'UPDATE accounts SET balance = 110 WHERE id = 1;', out: 'UPDATE 1' },
          { s: 2, sql: 'UPDATE accounts SET balance = 120 WHERE id = 1;', out: '⏳ waiting for Session 1’s row lock…', cls: 'warn', block: true },
          { s: 1, sql: 'COMMIT;', out: 'COMMIT', unblock: o('UPDATE 1', E1), unblockCls: o('warn', 'bad') },
          { s: 2, sql: 'COMMIT;', out: o('COMMIT', 'ROLLBACK   (the transaction had already failed)') , cls: o('', 'warn') },
          { s: 1, sql: 'SELECT balance FROM accounts WHERE id = 1;', out: o('120', '110'), cls: o('bad', 'good') }],
        verdict: o('❌ <b>Lost update.</b> Session 1’s +10 vanished: 120 instead of 130. Fixes: write <code>SET balance = balance + 20</code> (Read Committed re-evaluates it on the newest row version), lock first with <code>SELECT … FOR UPDATE</code>, or use Repeatable Read and retry.',
          '✅ Postgres refused Session 2’s update because the row changed after its snapshot (SQLSTATE 40001). The app must <b>retry</b> the whole transaction: it will read 110 and write 130.',
          '✅ Same as Repeatable Read: serialization failure on the second UPDATE. Retry the transaction.'),
      },
      skew: {
        l: 'Write skew', setup: 'doctors: alice on_call, bob on_call. Rule: at least one must stay on call.',
        steps: [BEGIN(1), BEGIN(2),
          { s: 1, sql: 'SELECT count(*) FROM doctors WHERE on_call;', out: '2', note: '2 on call — alice may leave' },
          { s: 2, sql: 'SELECT count(*) FROM doctors WHERE on_call;', out: '2', note: '2 on call — bob may leave' },
          { s: 1, sql: "UPDATE doctors SET on_call = false WHERE name = 'alice';", out: 'UPDATE 1' },
          { s: 2, sql: "UPDATE doctors SET on_call = false WHERE name = 'bob';", out: 'UPDATE 1', note: 'different row → no lock wait' },
          { s: 1, sql: 'COMMIT;', out: 'COMMIT' },
          { s: 2, sql: 'COMMIT;', out: o('COMMIT', 'COMMIT', E2), cls: o('', '', 'bad') },
          { s: 1, sql: 'SELECT count(*) FROM doctors WHERE on_call;', out: o('0', '0', '1'), cls: o('bad', 'bad', 'good') }],
        verdict: o('❌ <b>Write skew.</b> Each checked the rule, each changed a <i>different</i> row, so no row lock ever conflicted — and now nobody is on call.',
          '❌ <b>Write skew</b> happens at Repeatable Read too: both snapshots were consistent, but the combination breaks the rule. Only Serializable (or explicit locking such as <code>SELECT … FOR UPDATE</code> on the rows you checked) prevents it.',
          '✅ Serializable (SSI) tracked who read what and spotted the dangerous read/write dependency cycle, so it aborted one transaction. Retry it: it will see count = 1 and refuse.'),
      },
    };
    let lv = 'rc', sc = 'nonrep', i = 0, blocked = null;
    const gridEl = h('div', { class: 'pgw-iso-grid' }), setupEl = h('div', { class: 'pgw-muted pgw-small' }), verdict = h('div', { class: 'pgw-info' });
    const stepBtn = kit.btn('Step ▶', step, 'primary');
    const pickv = (v) => (v && typeof v === 'object' ? v[lv] : v);
    root.append(row('Level', kit.pills(Object.entries(LV).map(([k, v]) => [k, v]), lv, (v) => { lv = v; reset(); })),
      row('Scenario', kit.pills(Object.entries(SC).map(([k, v]) => [k, v.l]), sc, (v) => { sc = v; reset(); })),
      h('div', { class: 'sim-controls' }, stepBtn, kit.btn('⏭ Run all', () => { while (i < SC[sc].steps.length) step(); }), kit.btn('↺ Reset', reset)),
      setupEl, gridEl, verdict);
    function reset() {
      i = 0; blocked = null; gridEl.innerHTML = '';
      gridEl.append(h('div', { class: 'pgw-iso-head' }, 'Session 1'), h('div', { class: 'pgw-iso-head' }, 'Session 2'));
      setupEl.textContent = 'Setup: ' + SC[sc].setup;
      verdict.innerHTML = '<span class="pgw-muted">Press Step ▶ to run the next statement.</span>';
      stepBtn.disabled = false;
    }
    function step() {
      const steps = SC[sc].steps, st = steps[i];
      if (!st) return;
      const outEl = h('div', { class: 'pgw-iso-out ' + (pickv(st.cls) || '') }, pickv(st.out));
      const line = h('div', { class: 'pgw-iso-line' }, h('code', null, st.sql.replace('{L}', LV[lv])), outEl, pickv(st.note) ? h('div', { class: 'pgw-iso-note' }, pickv(st.note)) : null);
      const empty = h('div', { class: 'pgw-iso-line pgw-iso-empty' });
      gridEl.append(st.s === 1 ? line : empty, st.s === 1 ? empty : line);
      if (st.block) blocked = outEl;
      if (st.unblock && blocked) { blocked.textContent = '⏳ waited, then → ' + pickv(st.unblock); blocked.className = 'pgw-iso-out ' + pickv(st.unblockCls); pulse(blocked); blocked = null; }
      i++;
      if (i >= steps.length) { verdict.innerHTML = pickv(SC[sc].verdict); stepBtn.disabled = true; }
    }
    reset();
  });

  // =====================================================================
  // locks — table-level lock conflict matrix + the lock queue outage
  // =====================================================================
  def('locks', (root, kit, alive) => {
    tryit(root, 'click a lock mode to see which commands take it and what it conflicts with. Then run the lock-queue demo: ① ② and watch app queries pile up behind the waiting ALTER. Turn on <code>lock_timeout</code> and try again.');
    const AB = ['AS', 'RS', 'RX', 'SUX', 'S', 'SRX', 'X', 'AX'];
    const NM = ['ACCESS SHARE', 'ROW SHARE', 'ROW EXCLUSIVE', 'SHARE UPDATE EXCLUSIVE', 'SHARE', 'SHARE ROW EXCLUSIVE', 'EXCLUSIVE', 'ACCESS EXCLUSIVE'];
    const CF = [[7], [6, 7], [4, 5, 6, 7], [3, 4, 5, 6, 7], [2, 3, 5, 6, 7], [2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]];
    const CMD = [
      'SELECT (any plain read)',
      'SELECT … FOR UPDATE / FOR NO KEY UPDATE / FOR SHARE / FOR KEY SHARE',
      'INSERT, UPDATE, DELETE, MERGE',
      'VACUUM (not FULL), ANALYZE, CREATE INDEX CONCURRENTLY, REINDEX CONCURRENTLY, CREATE STATISTICS, ALTER TABLE … VALIDATE CONSTRAINT, ATTACH PARTITION (on the parent)',
      'CREATE INDEX (without CONCURRENTLY)',
      'CREATE TRIGGER, ALTER TABLE … ADD FOREIGN KEY',
      'REFRESH MATERIALIZED VIEW CONCURRENTLY',
      'DROP TABLE, TRUNCATE, VACUUM FULL, CLUSTER, REFRESH MATERIALIZED VIEW, LOCK TABLE (default), most ALTER TABLE forms (ADD/DROP COLUMN, ALTER COLUMN TYPE…)',
    ];
    const conf = (a, b) => CF[a].includes(b);
    let selM = 7, pair = null;
    const mx = h('div'), info = h('div', { class: 'pgw-info' });
    function renderMx() {
      const t = h('table', { class: 'pgw-table pgw-lk' },
        h('thead', null, h('tr', null, h('th', null, 'wants ↓ / held →'), AB.map((a, j) => h('th', { title: NM[j], class: j === selM ? 'on' : '' }, a)))),
        h('tbody', null, NM.map((n, r) => h('tr', { class: r === selM ? 'on' : '' },
          h('th', null, h('button', { type: 'button', class: 'pgw-lk-mode', onclick: () => { selM = r; pair = null; renderMx(); } }, n)),
          AB.map((_, c) => h('td', {
            class: (conf(r, c) ? 'x' : 'ok') + (pair && pair[0] === r && pair[1] === c ? ' pick' : ''),
            title: `${NM[r]} vs ${NM[c]}`,
            onclick: () => { selM = r; pair = [r, c]; renderMx(); },
          }, conf(r, c) ? '✕' : '·'))))));
      mx.innerHTML = ''; mx.append(scroller(t));
      const cs = CF[selM];
      info.innerHTML = `<b>${NM[selM]}</b> — taken by: ${esc(CMD[selM])}.<br>${cs.length === 8 ? 'Conflicts with <b>every</b> mode, including plain SELECT: nobody else can touch the table.' : `Conflicts with: ${cs.map((j) => `<code>${NM[j]}</code>`).join(', ')}.`}` +
        (pair ? `<br>➜ If someone holds <b>${NM[pair[1]]}</b> and you request <b>${NM[pair[0]]}</b>: ${conf(pair[0], pair[1]) ? '<span class="pgw-err">you wait</span>.' : '<span class="pgw-ok">both are granted at once</span>.'}` : '');
    }
    root.append(h('div', { class: 'mini-title' }, 'Table-level lock conflicts (✕ = must wait)'), mx, info);

    // ---- lock queue demo ----
    let held, queue, seq, tmo = false, stuckLogged;
    const heldEl = h('div', { class: 'pgw-chips' }), queueEl = h('div', { class: 'pgw-chips' });
    const stStuck = kit.stat('App queries stuck'), log = kit.log();
    const bLong = kit.btn('① Long report SELECT (holds ACCESS SHARE)', () => { if (!held.concat(queue).some((x) => x.kind === 'report')) { req('📊 report SELECT (long)', 0, 'report'); log.add('A 10-minute report starts. It holds <b>ACCESS SHARE</b> on <code>orders</code> until it finishes. Normal app SELECTs share the table happily.'); } });
    const bAlter = kit.btn('② ALTER TABLE orders ADD COLUMN note text', () => { if (!held.concat(queue).some((x) => x.kind === 'alter')) req('🛠️ ALTER TABLE (migration)', 7, 'alter'); }, 'primary');
    const bFin = kit.btn('③ Finish the report', () => { const r = held.find((x) => x.kind === 'report'); if (r) { log.add('The report finishes and releases its lock.'); release(r); } });
    function reset() { held = []; queue = []; seq = 0; stuckLogged = 0; log.clear(); render(); }
    function req(label, mode, kind) {
      const r = { id: ++seq, label, mode, kind };
      queue.push(r); grant();
      if (queue.includes(r)) {
        if (kind === 'alter') {
          log.add('ALTER needs <b>ACCESS EXCLUSIVE</b>, which conflicts with the report’s ACCESS SHARE → it <b>waits in the lock queue</b>. Worse: every new request that conflicts with the waiting ALTER must queue <i>behind</i> it — even plain SELECTs.', 'warn');
          if (tmo) SD.after(() => { if (queue.includes(r)) { queue = queue.filter((x) => x !== r); log.add('ALTER: <code>ERROR:  canceling statement due to lock timeout</code>. It gave up after 3 s and left the queue, so app queries flow again. Retry the migration later (in a loop).', 'good'); grant(); } }, 3000);
        }
      }
      return r;
    }
    function grant() {
      for (let changed = true; changed;) {
        changed = false;
        for (let q = 0; q < queue.length; q++) {
          const r = queue[q];
          if (held.every((x) => !conf(r.mode, x.mode)) && queue.slice(0, q).every((x) => !conf(r.mode, x.mode))) {
            queue.splice(q, 1); held.push(r); onGrant(r); changed = true; break;
          }
        }
      }
      render();
    }
    function onGrant(r) {
      if (r.kind === 'app') SD.after(() => release(r), 900);
      if (r.kind === 'alter') {
        log.add('ALTER gets ACCESS EXCLUSIVE. Adding a nullable column is a quick catalog change…');
        SD.after(() => { log.add('ALTER done and committed. All the queued SELECTs run now.', 'good'); release(r); }, 1000);
      }
    }
    function release(r) { held = held.filter((x) => x !== r); grant(); }
    const chip = (r, i) => h('span', { class: 'pgw-chip pgw-chip-' + r.kind }, (i != null ? `#${i + 1} ` : '') + r.label + ' · ' + AB[r.mode]);
    function render() {
      heldEl.innerHTML = ''; queueEl.innerHTML = '';
      if (!held.length) heldEl.append(h('span', { class: 'pgw-muted' }, '(nobody)'));
      held.forEach((r) => heldEl.append(chip(r)));
      if (!queue.length) queueEl.append(h('span', { class: 'pgw-muted' }, '(empty)'));
      queue.slice(0, 10).forEach((r, i) => queueEl.append(chip(r, i)));
      if (queue.length > 10) queueEl.append(h('span', { class: 'pgw-muted' }, `+${queue.length - 10} more`));
      const stuck = queue.filter((x) => x.kind === 'app').length;
      stStuck.set(stuck);
      stStuck.classList.toggle('pgw-stat-bad', stuck > 0);
      if (stuck >= stuckLogged + 4) { stuckLogged = stuck; log.add(`${stuck} app SELECTs are stuck behind the waiting ALTER. Connection pools fill up — to users, the site is down.`, 'bad'); }
      if (!stuck) stuckLogged = 0;
    }
    let appN = 0;
    SD.every(() => { if (alive()) req('app SELECT ' + (++appN), 0, 'app'); }, RM ? 1500 : 1100);
    root.append(h('div', { class: 'mini-title pgw-mt' }, 'Lock queue demo — table orders (app traffic: one SELECT per second)'),
      h('div', { class: 'sim-controls' }, bLong, bAlter, bFin, kit.toggle("SET lock_timeout = '3s'", (v) => { tmo = v; log.add(v ? 'lock_timeout = 3s: a statement that waits longer than 3 s for a lock gives up instead of blocking everyone.' : 'lock_timeout off (default 0 = wait forever).'); }), kit.btn('↺ Reset', reset)),
      h('div', { class: 'pgw-two' }, h('div', { class: 'pgw-panel' }, h('div', { class: 'mini-title' }, 'Granted'), heldEl), h('div', { class: 'pgw-panel' }, h('div', { class: 'mini-title' }, 'Waiting (FIFO queue)'), queueEl)),
      h('div', { class: 'stats pgw-mt' }, stStuck), log);
    renderMx(); reset();
  });

  // =====================================================================
  // btree — index lookup vs seq scan
  // =====================================================================
  def('btree', (root, kit, alive) => {
    tryit(root, 'look up <code>id = 42</code> with the index, then with a Seq Scan, and compare pages read. Try a range, and switch to <code>SELECT id</code> for an index-only scan.');
    const KEYS = Array.from({ length: 24 }, (_, i) => (i + 1) * 3);
    const LEAVES = [0, 1, 2, 3, 4, 5].map((j) => KEYS.slice(j * 4, j * 4 + 4));
    const INTERNAL = [{ seps: [15, 27], kids: [0, 1, 2] }, { seps: [51, 63], kids: [3, 4, 5] }];
    const ROOT = 39;
    const hp = (id) => ((id / 3) * 5) % 6;
    let mode = 'eq', cols = 'star', busy = false;
    const inA = h('input', { type: 'number', class: 'pgw-num', value: 42, min: 1, max: 80, oninput: () => sqlUpd() });
    const inB = h('input', { type: 'number', class: 'pgw-num', value: 54, min: 1, max: 80, oninput: () => sqlUpd() });
    const bWrap = h('span', { class: 'pgw-inl' }, ' AND ', inB);
    const page = (label, keys, cls) => { const el = h('div', { class: 'pgw-bt-page ' + (cls || '') }, h('div', { class: 'pgw-bt-plabel' }, label), h('div', { class: 'pgw-bt-keys' }, keys.map((k) => h('span', { 'data-k': k }, k)))); return el; };
    const rootEl = page('root', [ROOT]);
    const intEls = INTERNAL.map((n, i) => page('internal ' + i, n.seps));
    const leafEls = LEAVES.map((l, i) => page('leaf ' + i, l, 'leaf'));
    const heapEls = [0, 1, 2, 3, 4, 5].map((p) => page('heap page ' + p, KEYS.filter((k) => hp(k) === p), 'heap'));
    const leafRow = h('div', { class: 'pgw-bt-row pgw-bt-leaves' });
    leafEls.forEach((el, i) => { if (i) leafRow.append(h('span', { class: 'pgw-bt-link', title: 'leaf pages are linked to their neighbours' }, '⇄')); leafRow.append(el); });
    const sqlEl = code(''), stRead = kit.stat('Pages read'), stRows = kit.stat('Rows'), log = kit.log();
    root.append(
      h('div', { class: 'pgw-stack' },
        row('WHERE', h('span', { class: 'pgw-inl' }, kit.pills([['eq', 'id ='], ['rng', 'id BETWEEN']], mode, (v) => { mode = v; sqlUpd(); }), inA, bWrap)),
        row('SELECT', kit.pills([['star', '*  (all columns)'], ['id', 'id  (only indexed column)']], cols, (v) => { cols = v; sqlUpd(); }))),
      sqlEl,
      h('div', { class: 'sim-controls' }, kit.btn('🌳 Index Scan ▶', idx, 'primary'), kit.btn('📜 Seq Scan ▶', seq)),
      h('div', { class: 'pgw-bt' },
        h('div', { class: 'mini-title' }, 'Index orders_pkey (B-tree on id)'),
        h('div', { class: 'pgw-bt-row' }, rootEl), h('div', { class: 'pgw-bt-row' }, intEls), leafRow,
        h('div', { class: 'mini-title pgw-mt' }, 'Table orders (heap) — rows sit in no particular order'),
        h('div', { class: 'pgw-bt-row' }, heapEls)),
      h('div', { class: 'stats pgw-mt' }, stRead, stRows), log);
    const range = () => { const a = +inA.value || 0, b = mode === 'rng' ? (+inB.value || 0) : a; return [Math.min(a, b), Math.max(a, b)]; };
    function sqlUpd() {
      bWrap.hidden = mode !== 'rng';
      const [lo, hi] = range();
      sqlEl.textContent = `SELECT ${cols === 'id' ? 'id' : '*'} FROM orders WHERE ${mode === 'rng' ? `id BETWEEN ${lo} AND ${hi}` : 'id = ' + lo};`;
    }
    const all = () => [rootEl, ...intEls, ...leafEls, ...heapEls];
    function clear() { all().forEach((e) => { e.classList.remove('on', 'seen'); e.querySelectorAll('span').forEach((k) => k.classList.remove('hit')); }); }
    let reads = 0;
    async function visit(el, msg) { reads++; stRead.set(reads); el.classList.add('on'); if (msg) log.add(msg); await pause(500); el.classList.remove('on'); el.classList.add('seen'); return alive(); }
    const mark = (el, k) => { const sp = el.querySelector(`[data-k="${k}"]`); if (sp) sp.classList.add('hit'); };
    async function idx() {
      if (busy) return; busy = true; clear(); reads = 0; stRead.set(0); stRows.set('…');
      const [lo, hi] = range();
      const ii = lo >= ROOT ? 1 : 0, node = INTERNAL[ii];
      if (!await visit(rootEl, `Root page: ${lo} ${lo >= ROOT ? '≥' : '<'} ${ROOT} → go ${ii ? 'right' : 'left'}.`)) return;
      const ci = node.seps.filter((sep) => lo >= sep).length;
      let li = node.kids[ci];
      if (!await visit(intEls[ii], `Internal page: separators ${node.seps.join(', ')} → child leaf ${li}.`)) return;
      const hits = [];
      for (;;) {
        LEAVES[li].filter((k) => k >= lo && k <= hi).forEach((k) => { hits.push(k); mark(leafEls[li], k); });
        if (!await visit(leafEls[li], `Leaf ${li}: keys ${LEAVES[li].join(', ')}${hits.length ? ' — matches so far: ' + hits.join(', ') : ''}.`)) return;
        if (LEAVES[li][3] < hi && li < 5) { li++; log.add('The range continues → follow the right-sibling link to the next leaf (no need to go back up the tree).'); } else break;
      }
      if (!hits.length) { log.add(`Not found. The index still proved it in ${reads} page reads — without reading the table at all.`, 'good'); stRows.set(0); busy = false; return; }
      if (cols === 'id') {
        log.add(`<b>Index Only Scan</b>: the query only needs <code>id</code>, which is in the index, so the heap is skipped (as long as the visibility map says those pages are all-visible — EXPLAIN shows “Heap Fetches: 0”). Total: ${reads} pages.`, 'good');
      } else {
        for (const k of hits) { mark(heapEls[hp(k)], k); if (!await visit(heapEls[hp(k)], `Heap fetch for id ${k} → heap page ${hp(k)} (the index entry stores the row’s ctid).`)) return; }
        log.add(`<b>Index Scan</b> done: ${reads} page reads for ${hits.length} row(s). Each matching row costs a (random) heap fetch — that’s why a big range may switch to a Bitmap or Seq Scan.`, 'good');
      }
      stRows.set(hits.length); busy = false;
    }
    async function seq() {
      if (busy) return; busy = true; clear(); reads = 0; stRead.set(0); stRows.set('…');
      const [lo, hi] = range(); let n = 0;
      log.add('<b>Seq Scan</b>: read every heap page and test every row. The index isn’t used.');
      for (let p = 0; p < 6; p++) {
        KEYS.filter((k) => hp(k) === p && k >= lo && k <= hi).forEach((k) => { mark(heapEls[p], k); n++; });
        if (!await visit(heapEls[p])) return;
      }
      log.add(`Seq Scan done: ${reads} pages for ${n} row(s). With 6 pages that’s fine — Postgres would really pick a Seq Scan for a table this small. With 1,000,000 pages the index still needs only ~3–4 page reads.`, 'warn');
      stRows.set(n); busy = false;
    }
    sqlUpd();
  });

  // =====================================================================
  // explain — EXPLAIN ANALYZE reader
  // =====================================================================
  def('explain', (root, kit) => {
    tryit(root, 'pick a query, then click any line of the plan to have it explained. 🔥 marks where the time went, ⚠️ marks a bad row estimate.');
    const PLANS = {
      seq: {
        l: 'Seq Scan', sql: "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM orders WHERE status = 'refunded';",
        lines: [
          'Seq Scan on orders  (cost=0.00..20834.00 rows=5020 width=64) (actual time=0.031..92.114 rows=4985 loops=1)',
          "  Filter: (status = 'refunded'::text)",
          '  Rows Removed by Filter: 995015',
          '  Buffers: shared hit=2048 read=6286',
          'Planning Time: 0.142 ms',
          'Execution Time: 92.530 ms'],
        hot: [0], note: { 0: 'Estimate (5020) is close to actual (4985) — the statistics are good. The problem is the work: 1,000,000 rows read to keep 0.5%. An index on <code>status</code> (or a partial index <code>WHERE status = \'refunded\'</code>) would read a few hundred pages instead of 8,334.' },
      },
      idx: {
        l: 'Index Scan', sql: 'EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM orders WHERE id = 42;',
        lines: [
          'Index Scan using orders_pkey on orders  (cost=0.42..8.44 rows=1 width=64) (actual time=0.019..0.020 rows=1 loops=1)',
          '  Index Cond: (id = 42)',
          '  Buffers: shared hit=4',
          'Planning Time: 0.080 ms',
          'Execution Time: 0.035 ms'],
        hot: [], note: { 0: 'The ideal plan for a primary-key lookup: 3 index pages (root → internal → leaf) + 1 heap page = 4 buffers, all already in cache. 0.02 ms.' },
      },
      hash: {
        l: 'Hash Join', sql: "EXPLAIN (ANALYZE, BUFFERS)\nSELECT c.name, sum(o.amount)\nFROM customers c JOIN orders o ON o.customer_id = c.id\nWHERE c.country = 'IN'\nGROUP BY c.name;",
        lines: [
          'HashAggregate  (cost=23447.52..23497.52 rows=5000 width=40) (actual time=148.905..149.611 rows=4870 loops=1)',
          '  Group Key: c.name',
          '  Batches: 1  Memory Usage: 721kB',
          '  Buffers: shared hit=8960',
          '  ->  Hash Join  (cost=1938.50..23197.52 rows=50000 width=18) (actual time=3.210..131.402 rows=49712 loops=1)',
          '        Hash Cond: (o.customer_id = c.id)',
          '        Buffers: shared hit=8960',
          '        ->  Seq Scan on orders o  (cost=0.00..18334.00 rows=1000000 width=14) (actual time=0.010..52.881 rows=1000000 loops=1)',
          '              Buffers: shared hit=8334',
          '        ->  Hash  (cost=1876.00..1876.00 rows=5000 width=16) (actual time=3.150..3.151 rows=4870 loops=1)',
          '              Buckets: 8192  Batches: 1  Memory Usage: 293kB',
          '              Buffers: shared hit=626',
          '              ->  Seq Scan on customers c  (cost=0.00..1876.00 rows=5000 width=16) (actual time=0.008..2.410 rows=4870 loops=1)',
          "                    Filter: (country = 'IN'::text)",
          '                    Rows Removed by Filter: 95130',
          '                    Buffers: shared hit=626',
          'Planning Time: 0.410 ms',
          'Execution Time: 149.902 ms'],
        hot: [4], note: {
          0: 'Times are <b>inclusive</b>: this node finished at 149.6 ms, but its child already took 131.4 ms, so grouping itself cost only ~18 ms.',
          4: 'Self time ≈ 131.4 − 52.9 (orders scan) − 3.2 (hash build) ≈ <b>75 ms</b>: probing the hash table a million times. The biggest single cost. A healthy plan for “join 5% of customers to all orders” — to go faster you’d need less data (e.g. an index on <code>orders(customer_id)</code> helps only if few customers match).',
          9: 'The smaller side (4,870 customers) was loaded into a hash table: 293 kB, one batch — it fit in memory.' },
      },
      nl: {
        l: 'Nested Loop (bad estimate)', sql: "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM orders o JOIN order_items i ON i.order_id = o.id\nWHERE o.created_at > now() - interval '1 day'\n  AND o.status = 'pending';",
        lines: [
          'Nested Loop  (cost=0.85..120.40 rows=8 width=96) (actual time=0.052..2841.330 rows=61420 loops=1)',
          '  Buffers: shared hit=190544 read=55021',
          '  ->  Index Scan using orders_created_at_idx on orders o  (cost=0.42..52.10 rows=2 width=64) (actual time=0.031..41.200 rows=15350 loops=1)',
          "        Index Cond: (created_at > (now() - '1 day'::interval))",
          "        Filter: (status = 'pending'::text)",
          '        Rows Removed by Filter: 1210',
          '        Buffers: shared hit=16420 read=1180',
          '  ->  Index Scan using order_items_order_id_idx on order_items i  (cost=0.43..34.10 rows=4 width=32) (actual time=0.020..0.178 rows=4 loops=15350)',
          '        Index Cond: (order_id = o.id)',
          '        Buffers: shared hit=174124 read=53841',
          'Planning Time: 0.390 ms',
          'Execution Time: 2849.775 ms'],
        hot: [7], mis: [2, 0], note: {
          0: 'Planned for 8 rows, got 61,420. The planner picked a nested loop because it believed the outer side had only 2 rows.',
          2: '<b>The root cause.</b> Estimated 2 rows, got 15,350 (7,675× off). Typical when statistics are stale — e.g. the last day’s rows were inserted after the last ANALYZE, so the histogram thinks no rows are that new. Fix: <code>ANALYZE orders;</code> (and make autovacuum analyze more often on this table). With good numbers the planner would choose a Hash Join.',
          7: 'Each loop is fast (0.178 ms) — but it ran <b>15,350 times</b>: 0.178 × 15,350 ≈ 2,732 ms. Almost all the runtime, and 53,841 pages read from outside shared_buffers.' },
      },
      sort: {
        l: 'Sort spills to disk', sql: 'EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM events ORDER BY created_at DESC;',
        lines: [
          'Sort  (cost=172682.84..175182.84 rows=1000000 width=72) (actual time=812.402..1010.733 rows=1000000 loops=1)',
          '  Sort Key: created_at DESC',
          '  Sort Method: external merge  Disk: 78232kB',
          '  Buffers: shared hit=9346, temp read=9779 written=9790',
          '  ->  Seq Scan on events  (cost=0.00..19346.00 rows=1000000 width=72) (actual time=0.012..61.230 rows=1000000 loops=1)',
          '        Buffers: shared hit=9346',
          'Planning Time: 0.090 ms',
          'Execution Time: 1052.118 ms'],
        hot: [0], note: {
          0: 'Startup time 812 ms: a sort can’t return its first row until it has seen them all. Self time ≈ 1010 − 61 ≈ 950 ms.',
          2: '78 MB didn’t fit in <code>work_mem</code> (default 4 MB), so it sorted in chunks on disk. Fixes: <code>SET LOCAL work_mem = \'128MB\'</code> for this query, add <code>LIMIT</code> (top-N heapsort needs little memory), or an index on <code>created_at</code> so rows come out already sorted.' },
      },
    };
    const NODE = {
      'Seq Scan': 'Reads every page of the table, start to end, and checks each row against the Filter. Great when you need a big part of the table; wasteful when you want a few rows from a huge one.',
      'Index Scan': 'Walks the B-tree to the matching entries, then fetches each row from the table (heap).',
      'Hash Join': 'Builds a hash table from one input (under “Hash”), then streams the other input and probes the hash table for each row. Good for large, unsorted inputs joined with =.',
      HashAggregate: 'GROUP BY using an in-memory hash table: one entry per group.',
      Hash: 'Builds the in-memory hash table for the Hash Join above it. If it doesn’t fit in memory, “Batches” goes above 1 and it spills to disk.',
      'Nested Loop': 'For each row of the outer (first) child, runs the inner (second) child once. Perfect when the outer side has a handful of rows; terrible when it has thousands and the planner didn’t expect it.',
      Sort: 'Sorts its input. Uses work_mem; if the data doesn’t fit, it spills to temporary files.',
    };
    const PREFIX = {
      'Rows Removed by Filter': 'Rows that were read and then thrown away by the Filter. A big number usually means a missing or unused index.',
      Filter: 'A condition checked on each row <i>after</i> it was read. Rows that fail are discarded — the reading work is wasted.',
      Buffers: '8 KB pages touched. <b>shared hit</b> = found in Postgres’s cache (shared_buffers). <b>read</b> = asked the OS (from its page cache or the disk). <b>temp</b> = spill files. Multiply by 8 KB for bytes. (PG 18 shows BUFFERS by default with ANALYZE.)',
      'Index Cond': 'The condition used to search the index itself — the part that makes the index fast.',
      'Hash Cond': 'The equality used to match rows from the two sides.',
      'Sort Key': 'What the rows are sorted by.',
      'Sort Method': '“quicksort Memory” = fit in work_mem. “top-N heapsort” = ORDER BY … LIMIT keeps only N rows. “external merge Disk” = didn’t fit; sorted in chunks on disk (slow).',
      'Group Key': 'The GROUP BY columns.',
      Batches: '“Batches: 1” = the hash table fit in memory (work_mem × hash_mem_multiplier). More than 1 = spilled to disk.',
      Buckets: 'Hash table size. “Batches: 1” = it fit in memory; more batches = spilled to disk.',
      'Planning Time': 'Time the planner spent choosing this plan.',
      'Execution Time': 'Total time inside the server to run the query. Doesn’t include sending rows to the client.',
    };
    const RX = /^\s*(?:->\s+)?(.+?)\s+\(cost=([\d.]+)\.\.([\d.]+) rows=(\d+) width=(\d+)\) \(actual time=([\d.]+)\.\.([\d.]+) rows=(\d+) loops=(\d+)\)/;
    let cur = 'seq', sel = 0;
    const sqlEl = code(''), planEl = h('div', { class: 'pgw-ex-plan' }), info = h('div', { class: 'pgw-info' });
    root.append(row('Query', kit.pills(Object.entries(PLANS).map(([k, v]) => [k, v.l]), cur, (v) => { cur = v; sel = 0; render(); })), sqlEl,
      h('div', { class: 'mini-title' }, 'Plan (click a line)'), scroller(planEl), info,
      h('div', { class: 'pgw-muted pgw-small' }, 'PG 18 prints actual rows with two decimals (rows=4985.00) because they are averages per loop.'));
    const fmtN = (n) => Number(n).toLocaleString('en-US');
    function explain(p, i) {
      const line = p.lines[i], m = line.match(RX), note = p.note && p.note[i] ? `<p class="pgw-p">${p.note[i]}</p>` : '';
      if (!m) {
        const t = line.trim(), key = Object.keys(PREFIX).find((k) => t.startsWith(k));
        return `<b class="pgw-mono">${esc(t)}</b><p class="pgw-p">${key ? PREFIX[key] : ''}</p>${note}`;
      }
      const name = m[1], type = Object.keys(NODE).sort((a, b) => b.length - a.length).find((k) => name.startsWith(k));
      const est = +m[4], act = +m[8], loops = +m[9], off = Math.max(est, act) / Math.max(1, Math.min(est, act));
      return `<b>${esc(name)}</b><p class="pgw-p">${type ? NODE[type] : ''}</p>` +
        `<ul class="pgw-ul"><li><b>cost=${m[2]}..${m[3]}</b> — planner’s guess in abstract units (≈ 1 per sequential page read): ${m[2]} before the first row, ${m[3]} for all rows. Not milliseconds.</li>` +
        `<li><b>rows</b>: estimated ${fmtN(est)}, actual ${fmtN(act)}${loops > 1 ? ` per loop × ${fmtN(loops)} loops = ${fmtN(act * loops)}` : ''}. ${off >= 10 ? `<span class="pgw-err">⚠️ ${fmtN(Math.round(off))}× off — bad estimates lead to bad plans.</span>` : '<span class="pgw-ok">Estimate is close.</span>'}</li>` +
        `<li><b>actual time=${m[6]}..${m[7]}</b> ms — first row at ${m[6]} ms, last row at ${m[7]} ms${loops > 1 ? `, <b>per loop</b>: ≈ ${fmtN(Math.round(+m[7] * loops))} ms in total` : ''}. Includes the time of the nodes below it.</li>` +
        `<li><b>loops=${loops}</b> — how many times this node ran.</li></ul>${note}`;
    }
    function render() {
      const p = PLANS[cur];
      sqlEl.textContent = p.sql;
      planEl.innerHTML = '';
      p.lines.forEach((l, i) => planEl.append(h('div', {
        class: 'pgw-ex-line' + (i === sel ? ' on' : '') + ((p.hot || []).includes(i) ? ' hot' : '') + ((p.mis || []).includes(i) ? ' mis' : ''),
        onclick: () => { sel = i; render(); },
      }, l, (p.hot || []).includes(i) ? h('span', { class: 'pgw-badge bad' }, '🔥 most time') : null, (p.mis || []).includes(i) ? h('span', { class: 'pgw-badge warn' }, '⚠️ estimate off') : null)));
      info.innerHTML = explain(p, sel);
    }
    render();
  });

  // =====================================================================
  // pooling — connections vs max_connections, PgBouncer transaction mode
  // =====================================================================
  def('pooling', (root, kit, alive) => {
    tryit(root, 'raise app instances × pool size until Postgres runs out of connections. Then turn on <b>PgBouncer</b> and watch many client connections share a few server connections.');
    const MAX = 100, RES = 3, MB = 10, DRAW = 60;
    let inst = 4, pool = 10, pgb = false, bpool = 20, clients = [], servers = [], wasOver = false;
    const log = kit.log();
    const stC = kit.stat('App-side connections'), stP = kit.stat('Postgres backends'), stM = kit.stat('Backend memory ≈'), status = h('div', { class: 'pgw-info' });
    const cliEl = h('div', { class: 'pgw-dots' }), srvEl = h('div', { class: 'pgw-dots' }), bpRow = h('div');
    const bpSlider = kit.slider('PgBouncer default_pool_size', 5, 50, 1, bpool, (v) => { bpool = v; rebuild(); });
    bpRow.append(bpSlider);
    root.append(h('div', { class: 'sim-controls' },
      kit.slider('App instances', 1, 20, 1, inst, (v) => { inst = v; rebuild(); }),
      kit.slider('Pool size per instance', 1, 50, 1, pool, (v) => { pool = v; rebuild(); }),
      kit.toggle('PgBouncer (transaction mode)', (v) => { pgb = v; log.add(v ? 'PgBouncer on: apps connect to PgBouncer (cheap). A real Postgres connection is lent to a client only for the length of one <b>transaction</b>, then returned to the pool.' : 'PgBouncer off: every app connection is a real Postgres backend process.'); rebuild(); }),
      bpRow),
    h('div', { class: 'stats' }, stC, stP, stM), status,
    h('div', { class: 'pgw-panel pgw-mt' }, h('div', { class: 'mini-title' }, 'App connections (● idle  ● in a transaction  ● waiting for a server connection  ● refused)'), cliEl),
    h('div', { class: 'pgw-panel pgw-mt' }, h('div', { class: 'mini-title' }, `Postgres backends (max_connections = ${MAX}, ${RES} reserved for superusers)`), srvEl), log);
    function rebuild() {
      const total = inst * pool, limit = MAX - RES;
      const nSrv = pgb ? Math.min(bpool, limit) : Math.min(total, limit);
      bpRow.hidden = !pgb;
      clients = Array.from({ length: Math.min(total, DRAW) }, (_, i) => ({ i, st: 'idle', srv: -1, left: 0, refused: !pgb && i >= limit }));
      servers = Array.from({ length: Math.min(nSrv, DRAW) }, () => -1);
      stC.set(total); stP.set(nSrv + ' / ' + MAX); stM.set(nSrv * MB + ' MB');
      const over = !pgb && total > limit;
      status.className = 'pgw-info ' + (over ? 'pgw-info-bad' : '');
      status.innerHTML = over
        ? `<b class="pgw-err">FATAL:  sorry, too many clients already</b><br>${total} connections wanted, only ${limit} allowed (max_connections ${MAX} − superuser_reserved_connections ${RES}). ${total - limit} app connections fail. Raising max_connections costs memory (each backend is a whole OS process using several MB, more with work_mem) and adds contention — use a pooler instead.`
        : pgb ? `✅ ${total} client connections share <b>${nSrv}</b> real server connections. Postgres only needs as many backends as transactions running <i>at the same moment</i>. Catch: in transaction mode, session state (SET, temp tables, advisory locks, LISTEN) doesn’t survive between transactions; protocol-level prepared statements need PgBouncer 1.21+ (max_prepared_statements).`
          : `✅ ${total} connections = ${total} backend processes (≈ ${MB} MB each, rough). Most sit idle most of the time.`;
      if (over && !wasOver) log.add(`${total - limit} connection attempts get <code>FATAL: sorry, too many clients already</code>.`, 'bad');
      wasOver = over;
      draw();
    }
    function draw() {
      cliEl.innerHTML = ''; srvEl.innerHTML = '';
      clients.forEach((c) => cliEl.append(h('i', { class: 'pgw-dot ' + (c.refused ? 'refused' : c.st) })));
      if (inst * pool > DRAW) cliEl.append(h('span', { class: 'pgw-muted pgw-small' }, ` showing ${DRAW} of ${inst * pool}`));
      servers.forEach((owner, j) => srvEl.append(h('i', { class: 'pgw-dot srv ' + (pgb ? (owner >= 0 ? 'active' : 'idle') : (clients[j] && clients[j].st === 'active' ? 'active' : 'idle')) })));
    }
    function tick() {
      if (!alive()) return;
      clients.forEach((c) => {
        if (c.refused) return;
        if (c.st === 'active') { if (--c.left <= 0) { if (pgb && c.srv >= 0) servers[c.srv] = -1; c.st = 'idle'; c.srv = -1; } return; }
        if (c.st === 'idle' && Math.random() < 0.12) c.st = 'want';
        if (c.st === 'want' || c.st === 'waiting') {
          if (!pgb) { c.st = 'active'; c.left = 1 + Math.floor(Math.random() * 3); return; }
          const free = servers.indexOf(-1);
          if (free >= 0) { servers[free] = c.i; c.srv = free; c.st = 'active'; c.left = 1 + Math.floor(Math.random() * 3); } else c.st = 'waiting';
        }
      });
      draw();
    }
    SD.every(tick, RM ? 1400 : 700);
    rebuild();
  });

  // =====================================================================
  // partition — pruning and retention
  // =====================================================================
  def('partition', (root, kit, alive) => {
    tryit(root, 'pick a WHERE clause and see which partitions Postgres skips (pruning). Then compare deleting a month of data with <code>DELETE</code> vs <code>DETACH</code> + <code>DROP</code>.');
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const ts = (a, b) => `((created_at >= '${a} 00:00:00+00'::timestamp with time zone) AND (created_at < '${b} 00:00:00+00'::timestamp with time zone))`;
    const pn = (m) => (m === 'd' ? 'events_default' : 'events_2025_' + String(m).padStart(2, '0'));
    const F = {
      day: { l: 'one day', w: "created_at >= '2025-03-14' AND created_at < '2025-03-15'", pc: ts('2025-03-14', '2025-03-15'), ms: [3], node: 'idx' },
      q: { l: 'Apr – Jun', w: "created_at >= '2025-04-01' AND created_at < '2025-07-01'", pc: ts('2025-04-01', '2025-07-01'), ms: [4, 5, 6], node: 'seq' },
      recent: { l: 'last 7 days', w: "created_at > now() - interval '7 days'", pc: "(created_at > (now() - '7 days'::interval))", ms: [12], d: true, node: 'seq', rt: true },
      none: { l: 'no WHERE', w: '', pc: '', ms: null, node: 'seq' },
      user: { l: 'user_id = 42', w: 'user_id = 42', pc: '(user_id = 42)', ms: null, node: 'uidx' },
    };
    let f = 'day', gone = new Set(), deleted = new Set(), busy = false;
    const gridEl = h('div', { class: 'pgw-pt-grid' }), sqlEl = code(''), planEl = code(''), why = h('p', { class: 'pgw-p' }), log = kit.log();
    const bar = h('div', { class: 'bar' }, h('i')); bar.hidden = true;
    root.append(row('WHERE', kit.pills(Object.entries(F).map(([k, v]) => [k, v.l]), f, (v) => { f = v; render(); })), gridEl, why, sqlEl,
      h('div', { class: 'mini-title' }, 'EXPLAIN'), planEl,
      h('div', { class: 'mini-title pgw-mt' }, 'Retention: remove the oldest month'),
      h('div', { class: 'sim-controls' }, kit.btn('🐢 DELETE FROM events WHERE …', del), kit.btn('⚡ DETACH + DROP partition', detach, 'primary'), kit.btn('↺ Reset', () => { gone.clear(); deleted.clear(); log.clear(); render(); })),
      bar, log);
    // default partition can only be pruned if every month in the range still has its own partition
    const scans = (fl, m) => !fl.ms || (m === 'd' ? !!fl.d || fl.ms.some((x) => gone.has(x)) : fl.ms.includes(m));
    const parts = () => [...MON.map((_, i) => i + 1), 'd'].filter((m) => !gone.has(m));
    function plan() {
      const fl = F[f], all = parts(), sc = all.filter((m) => scans(fl, m));
      const node = (m, alias, first, ind) => {
        if (fl.node === 'idx') return `${first}Index Scan using ${pn(m)}_created_at_idx on ${pn(m)} ${alias}\n${ind}  Index Cond: ${fl.pc}`;
        if (fl.node === 'uidx') return `${first}Index Scan using ${pn(m)}_user_id_idx on ${pn(m)} ${alias}\n${ind}  Index Cond: ${fl.pc}`;
        return `${first}Seq Scan on ${pn(m)} ${alias}` + (fl.pc ? `\n${ind}  Filter: ${fl.pc}` : '');
      };
      if (!sc.length) return 'Result\n  One-Time Filter: false';
      if (sc.length === 1) return node(sc[0], 'events', '', '');
      let shown = sc.map((m, i) => node(m, 'events_' + (i + 1), '  ->  ', '      '));
      if (shown.length > 4) shown = [...shown.slice(0, 2), `  ->  … ${shown.length - 3} more partitions …`, shown[shown.length - 1]];
      return 'Append\n' + (fl.rt ? `  Subplans Removed: ${all.length - sc.length}\n` : '') + shown.join('\n');
    }
    function render() {
      const fl = F[f], sc = parts().filter((m) => scans(fl, m));
      gridEl.innerHTML = '';
      [...MON.map((_, i) => i + 1), 'd'].forEach((m) => {
        const dead = gone.has(m), on = !dead && scans(fl, m);
        gridEl.append(h('div', { class: 'pgw-pt ' + (dead ? 'gone' : on ? 'scan' : 'pruned') },
          h('b', null, m === 'd' ? 'default' : MON[m - 1]), h('span', null, pn(m)),
          h('span', null, dead ? 'dropped' : deleted.has(m) ? '0 live · 2.6M dead' : m === 'd' ? '≈ 0 rows' : '≈ 2.6M rows')));
      });
      sqlEl.textContent = `SELECT * FROM events${fl.w ? '\nWHERE ' + fl.w : ''};`;
      planEl.textContent = plan();
      why.innerHTML = `Scans <b>${sc.length}</b> of ${parts().length} partitions. ` + ({
        day: gone.has(3) ? 'March was dropped, so this range is no longer covered by a real partition — the default partition must be checked (it’s where such rows would have gone).' : 'The planner compares the WHERE range with each partition’s bounds and keeps only March. With one partition left there isn’t even an Append node.',
        q: 'Three months match. The default partition is pruned too: the range is fully covered by real partitions.',
        recent: '<code>now()</code> isn’t a constant at plan time, so pruning happens when execution starts (“Subplans Removed”). The default partition stays because rows after 2025 would land there. (Pretend today is 2025-12-20.)',
        none: 'No filter on the partition key → every partition is scanned. Partitioning doesn’t make this faster.',
        user: `<code>user_id</code> isn’t the partition key, so nothing can be pruned: ${sc.length} separate index lookups instead of one. Pick a partition key that most queries filter on.`,
      })[f];
    }
    const oldest = () => parts().find((m) => m !== 'd' && !deleted.has(m));
    async function del() {
      const m = oldest(); if (busy || !m) return; busy = true; bar.hidden = false;
      log.add(`<code>DELETE FROM events WHERE created_at &lt; '2025-${String(m + 1).padStart(2, '0')}-01';</code> — marking ~2.6M rows deleted one by one, writing WAL for each…`, 'warn');
      for (let p = 0; p <= 100; p += 4) { bar.firstChild.style.width = p + '%'; await pause(110); if (!alive()) return; }
      deleted.add(m); bar.hidden = true; busy = false;
      log.add('DELETE done after (in real life) many minutes: ~2.6M dead tuples, lots of WAL (and replica lag), indexes still full of dead entries. Needs VACUUM, and the files don’t shrink.', 'bad');
      render();
    }
    function detach() {
      const m = parts().find((x) => x !== 'd'); if (busy || !m) return;
      gone.add(m); deleted.delete(m);
      log.add(`<code>ALTER TABLE events DETACH PARTITION ${pn(m)}; DROP TABLE ${pn(m)};</code> — done in milliseconds: a catalog change plus deleting files. No dead tuples, no VACUUM, little WAL. DETACH briefly takes ACCESS EXCLUSIVE on <code>events</code>; <code>DETACH … CONCURRENTLY</code> (PG 14+) avoids that, but isn’t allowed when the table has a default partition — like this one.`, 'good');
      render();
    }
    render();
  });

  // =====================================================================
  // replication — streaming replication, sync commit, failover, slots
  // =====================================================================
  def('replication', (root, kit, alive) => {
    tryit(root, 'press <b>Write</b> and watch WAL stream to the standbys. Turn on synchronous commit, stop a standby (watch pg_wal grow), then kill the primary and promote a standby.');
    const KEEP = 4;
    const N = ['pg_a', 'pg_b', 'pg_c'].map((name, i) => ({ name, role: i ? 'standby' : 'primary', up: true, lsn: 0, recv: 0, delay: [0, 450, 1600][i], where: ['primary', 'same region', 'other region'][i], box: kit.box('🐘', name) }));
    let P = 0, sync = false, slots = true, pending = [], warned = false, lostUnacked = 0;
    const lsnF = (n) => '0/' + (0x5000000 + n * 0x1000000).toString(16).toUpperCase();
    const segName = (n) => '00000001' + '00000000' + (5 + n).toString(16).toUpperCase().padStart(8, '0');
    const stage = h('div', { class: 'stage pgw-rep-stage' }, N[0].box, h('div', { class: 'pgw-rep-sbs' }, N[1].box, N[2].box));
    const stRet = kit.stat('pg_wal kept on primary'), walBar = h('div', { class: 'bar' }, h('i')), log = kit.log();
    const sbBtns = [1, 2].map((i) => kit.btn('', () => toggleUp(N[i])));
    const bKill = kit.btn('☠️ Kill primary', kill, 'bad'), bProm = kit.btn('⬆️ Promote best standby', promote, 'good'), bW = kit.btn('✏️ Write (16 MB of WAL)', write, 'primary');
    root.append(h('div', { class: 'sim-controls' }, bW, ...sbBtns, bKill, bProm, kit.btn('↺ Reset', reset)),
      h('div', { class: 'sim-controls' },
        kit.toggle("synchronous_commit = on, synchronous_standby_names = 'ANY 1 (*)'", (v) => { sync = v; log.add(v ? 'Sync replication on: COMMIT now waits until at least one standby confirms it has flushed the WAL. No data loss on failover, but every commit pays a network round trip.' : 'Async replication (default): COMMIT returns as soon as the primary’s own WAL is on disk.'); }),
        kit.toggle('use replication slots', (v) => { slots = v; log.add(v ? 'Slots on: the primary keeps WAL until each standby has received it — even if that standby is down for days.' : `Slots off: the primary only keeps wal_keep_size (here ${KEEP} segments) of extra WAL.`); render(); }, true)),
      stage, h('div', { class: 'stats pgw-mt' }, stRet), walBar, log);
    const prim = () => N[P];
    const sbs = () => N.filter((n) => n.role === 'standby');
    function write() {
      const p = prim();
      if (!p.up) { log.add('❌ Write failed: could not connect to the primary. Promote a standby.', 'bad'); return; }
      p.lsn++; const L = p.lsn, t0 = performance.now();
      if (sync) {
        pending.push({ L, t0 });
        log.add(sbs().some((n) => n.up) ? `COMMIT at ${lsnF(L)} is <b>waiting</b> for a standby to confirm…` : `COMMIT at ${lsnF(L)} waits — and no standby is connected, so it <b>hangs</b> until one comes back.`, 'warn');
      } else log.add(`Committed on ${p.name} at ${lsnF(L)} without waiting. Standbys get it shortly (async).`);
      sbs().filter((n) => n.up).forEach((n) => ship(n, L));
      render();
    }
    async function ship(n, L) {
      const src = prim();
      await SD.fly(stage, src.box, n.box, { label: 'WAL', ms: RM ? 1 : n.delay });
      // drop WAL that was still in flight when its sender died or stopped being the primary
      if (!alive() || !n.up || n.role !== 'standby' || !src.up || prim() !== src) return;
      n.recv = Math.max(n.recv, L);
      const done = pending.filter((c) => c.L <= n.recv);
      pending = pending.filter((c) => c.L > n.recv);
      done.forEach((c) => log.add(`✅ COMMIT ${lsnF(c.L)} returned after ${Math.round(performance.now() - c.t0)} ms — ${n.name} confirmed.`, 'good'));
      render();
    }
    function toggleUp(n) {
      if (n.role === 'primary') return;
      n.up = !n.up;
      if (!n.up) log.add(`${n.name} stopped. ${slots ? 'Its replication slot makes the primary keep all WAL it hasn’t received — pg_wal will grow with every write.' : `Without a slot the primary keeps only ${KEEP} extra segments.`}`, 'warn');
      else {
        const behind = prim().lsn - n.recv;
        if (!slots && behind > KEEP) { n.up = false; n.role = 'broken'; log.add(`${n.name}: <code>ERROR:  requested WAL segment ${segName(n.recv + 1)} has already been removed</code>. It fell too far behind and must be rebuilt with pg_basebackup.`, 'bad'); }
        else { log.add(`${n.name} reconnects and streams the ${behind} segment(s) it missed.`); if (behind > 0 && prim().up) ship(n, prim().lsn); }
      }
      render();
    }
    function kill() {
      const p = prim(); if (!p.up) return;
      p.up = false; p.role = 'dead';
      lostUnacked = pending.length;
      if (pending.length) log.add(`${pending.length} waiting COMMIT(s) never got an answer — the client sees a connection error and doesn’t know if they committed.`, 'warn');
      pending = [];
      log.add(`☠️ ${p.name} (primary) is gone. Standbys keep serving reads but writes fail. Nothing promotes automatically — that’s what Patroni & co. do.`, 'bad');
      render();
    }
    function promote() {
      const old = prim();
      const c = sbs().filter((n) => n.up).sort((a, b) => b.recv - a.recv)[0];
      if (old.up || !c) return;
      const lost = old.lsn - c.recv;
      c.role = 'primary'; c.lsn = c.recv; P = N.indexOf(c);
      log.add(`<code>SELECT pg_promote();</code> on ${c.name} (most up to date): it finishes replaying WAL, switches to timeline 2 and accepts writes.`, 'good');
      const acked = lost - lostUnacked;
      if (acked > 0) log.add(`${acked} write(s) the client was told were committed never reached ${c.name} — <b>lost</b>. That’s the price of async replication.`, 'bad');
      if (lostUnacked > 0) log.add(`${lostUnacked} write(s) were still waiting for a standby when the primary died. They never got a COMMIT reply, so no client was promised them — and they’re gone. Sync replication did its job.`, 'warn');
      if (lost <= 0) log.add('Nothing was lost: the new primary had every committed write.', 'good');
      sbs().forEach((n) => { log.add(`${n.name} now follows ${c.name} (recovery_target_timeline = 'latest').`); if (n.up && n.recv < c.lsn) ship(n, c.lsn); });
      render();
    }
    function retained() {
      const p = prim(), list = sbs();
      if (!p.up || !list.length) return 0;
      const behind = p.lsn - Math.min(...list.map((n) => n.recv));
      return slots ? behind : Math.min(behind, KEEP);
    }
    function reset() {
      N.forEach((n, i) => { n.role = i ? 'standby' : 'primary'; n.up = true; n.lsn = 0; n.recv = 0; });
      P = 0; pending = []; warned = false; lostUnacked = 0; log.clear(); render();
    }
    function render() {
      const p = prim();
      N.forEach((n) => {
        n.box.label.textContent = `${n.name} · ${n.role === 'broken' ? 'needs rebuild' : n.role}`;
        n.box.classList.toggle('dead', !n.up);
        n.box.classList.toggle('hl', n.role === 'primary' && n.up);
        n.box.sub.textContent = n.role === 'primary' ? `${n.up ? 'writes at' : 'was at'} ${lsnF(n.lsn)}` : !n.up ? 'DOWN' : `replayed ${lsnF(n.recv)} · lag ${Math.max(0, p.lsn - n.recv) * 16} MB · ${n.where}`;
      });
      [1, 2].forEach((i, j) => { const n = N[i]; sbBtns[j].textContent = (n.up ? '⏻ Stop ' : '▶ Start ') + n.name; sbBtns[j].disabled = n.role === 'primary' || n.role === 'broken'; });
      const r = retained();
      stRet.set(r * 16 + ' MB');
      walBar.className = 'bar' + (r > 8 ? ' hot' : r > 4 ? ' warm' : '');
      walBar.firstChild.style.width = Math.min(100, r * 7) + '%';
      if (r < 9) warned = false;
      if (slots && r >= 9 && !warned && (warned = true)) log.add('pg_wal keeps growing because a slot is holding WAL for a dead standby. Left alone, the disk fills and the primary stops. Set <code>max_slot_wal_keep_size</code> (PG 13+) or drop the slot.', 'bad');
      bKill.disabled = !p.up; bProm.disabled = p.up; bW.disabled = false;
    }
    reset();
  });

  // =====================================================================
  // skiplocked — job queue with FOR UPDATE vs FOR UPDATE SKIP LOCKED
  // =====================================================================
  def('skiplocked', (root, kit, alive) => {
    tryit(root, 'run the 3 workers with plain <code>FOR UPDATE</code> (they queue behind each other), then with <code>FOR UPDATE SKIP LOCKED</code> (each grabs a different job) and compare the time.');
    const TICK = 0.5;
    let mode = 'plain', jobs, W, t, running = false, timer = null;
    const sqlEl = code(''), jobsEl = h('div', { class: 'pgw-jobs' }), log = kit.log();
    const wEls = [1, 2, 3].map((i) => kit.box('👷', 'Worker ' + i, 'pgw-worker'));
    const stT = kit.stat('Elapsed'), stD = kit.stat('Jobs done'), stWait = kit.stat('Time spent waiting');
    const bRun = kit.btn('▶ Start workers', start, 'primary');
    root.append(row('Mode', kit.pills([['plain', 'FOR UPDATE'], ['skip', 'FOR UPDATE SKIP LOCKED']], mode, (v) => { mode = v; reset(); })),
      sqlEl, h('div', { class: 'sim-controls' }, bRun, kit.btn('↺ Reset', reset)),
      h('div', { class: 'mini-title' }, 'jobs'), jobsEl, h('div', { class: 'pgw-workers' }, wEls), h('div', { class: 'stats pgw-mt' }, stT, stD, stWait), log);
    function reset() {
      if (timer) clearInterval(timer); timer = null; running = false;
      jobs = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, status: 'queued', lock: 0, waiters: [], work: 3 + ((i * 7) % 3) }));
      W = [1, 2, 3].map((id) => ({ id, st: 'idle', job: null, left: 0, done: 0, waited: 0 }));
      t = 0; log.clear(); bRun.disabled = false;
      sqlEl.textContent = `BEGIN;\nSELECT id FROM jobs\nWHERE status = 'queued'\nORDER BY id\nLIMIT 1\nFOR UPDATE${mode === 'skip' ? ' SKIP LOCKED' : ''};\n-- …do the work…\nUPDATE jobs SET status = 'done' WHERE id = $1;\nCOMMIT;`;
      render();
    }
    function scan(w, from) {
      for (let i = from; i < jobs.length; i++) {
        const j = jobs[i];
        if (j.status !== 'queued') continue;
        if (!j.lock) { j.lock = w.id; w.st = 'work'; w.job = j; w.left = j.work; log.add(`W${w.id} locks job #${j.id} and starts working.`); return; }
        if (mode === 'skip') continue;
        w.st = 'wait'; w.job = j; j.waiters.push(w); log.add(`W${w.id} wants job #${j.id} too, but W${j.lock} holds its row lock → <b>blocks</b>.`, 'warn'); return;
      }
      if (w.st !== 'none') log.add(`W${w.id}: query returns 0 rows${mode === 'skip' && jobs.some((j) => j.status === 'queued') ? ' (every remaining job is locked by someone else)' : ''} → sleeps and polls again later.`);
      w.st = 'none'; w.job = null;
    }
    function tick() {
      if (!alive()) return;
      t++;
      W.forEach((w) => {
        if (w.st !== 'work') return;
        if (--w.left > 0) return;
        const j = w.job; j.status = 'done'; j.lock = 0; w.done++; w.st = 'idle'; w.job = null;
        log.add(`W${w.id}: <code>UPDATE jobs SET status = 'done' WHERE id = ${j.id}; COMMIT;</code> → row lock released.`, 'good');
      });
      jobs.forEach((j) => {
        while (!j.lock && j.waiters.length) {
          const w = j.waiters.shift();
          if (j.status === 'queued') { j.lock = w.id; w.st = 'work'; w.left = j.work; log.add(`W${w.id} finally gets job #${j.id}.`); }
          else { log.add(`W${w.id} wakes up: job #${j.id} is now 'done', so it no longer matches the WHERE → moves on to the next row.`); w.st = 'idle'; scan(w, jobs.indexOf(j) + 1); }
        }
      });
      W.forEach((w) => { if (w.st === 'idle' || (w.st === 'none' && t % 4 === 0)) scan(w, 0); });
      W.forEach((w) => { if (w.st === 'wait') w.waited++; });
      render();
      if (jobs.every((j) => j.status === 'done')) {
        clearInterval(timer); timer = null; running = false;
        const waited = W.reduce((a, w) => a + w.waited, 0) * TICK;
        log.add(`All 10 jobs done in <b>${(t * TICK).toFixed(1)} s</b>. Workers spent ${waited.toFixed(1)} s blocked. ${mode === 'plain' ? 'Plain FOR UPDATE makes workers line up behind the same row: little real parallelism.' : 'SKIP LOCKED: each worker skips rows locked by others, so all three work in parallel.'}`, mode === 'plain' ? 'warn' : 'good');
      }
    }
    function start() {
      if (running) return;
      if (jobs.every((j) => j.status === 'done')) reset();
      running = true; bRun.disabled = true;
      W.forEach((w) => scan(w, 0)); render();
      timer = SD.every(tick, RM ? 700 : 500);
    }
    function render() {
      jobsEl.innerHTML = '';
      jobs.forEach((j) => jobsEl.append(h('div', { class: 'pgw-job ' + (j.status === 'done' ? 'done' : j.lock ? 'locked' : '') }, h('b', null, '#' + j.id), h('span', null, j.status === 'done' ? 'done' : j.lock ? '🔒 W' + j.lock : 'queued'))));
      W.forEach((w, i) => {
        const el = wEls[i];
        el.sub.textContent = w.st === 'work' ? `working on #${w.job.id}` : w.st === 'wait' ? `⏳ blocked on #${w.job.id}` : w.st === 'none' ? 'no job — polling' : 'idle';
        el.classList.toggle('working', w.st === 'work');
        el.classList.toggle('bad-glow', w.st === 'wait');
      });
      stT.set((t * TICK).toFixed(1) + ' s'); stD.set(jobs.filter((j) => j.status === 'done').length + ' / 10');
      stWait.set((W.reduce((a, w) => a + w.waited, 0) * TICK).toFixed(1) + ' s');
    }
    reset();
  });
})(window.SD);
