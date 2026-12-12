// Postgres engine: stages, lesson registry, progress, code blocks, quiz.
(function (SD) {
  'use strict';
  const { h } = SD;

  // The learning path, in order. `weeks` is a suggested pace for the study plan.
  SD.pgStages = {
    start: { name: 'Onboarding', emoji: '🚀', color: 'basics', weeks: 'Week 1', blurb: 'Install it, connect to it, and run your first queries.' },
    sql: { name: 'SQL foundations', emoji: '🧱', color: 'scale', weeks: 'Weeks 1–3', blurb: 'Tables, types, constraints, joins, grouping — the SQL you use every day.' },
    adv: { name: 'Advanced SQL & data types', emoji: '🧪', color: 'speed', weeks: 'Weeks 3–5', blurb: 'Window functions, upserts, JSONB, arrays, ranges, full-text search.' },
    code: { name: 'Server-side programming', emoji: '⚙️', color: 'comm', weeks: 'Week 5–6', blurb: 'Functions, PL/pgSQL, triggers, extensions, LISTEN/NOTIFY.' },
    internals: { name: 'How Postgres works inside', emoji: '🔬', color: 'data', weeks: 'Weeks 6–8', blurb: 'Processes, pages, WAL, MVCC, VACUUM, transactions and locks.' },
    perf: { name: 'Performance & indexing', emoji: '⚡', color: 'safety', weeks: 'Weeks 8–10', blurb: 'Indexes, EXPLAIN, the planner, tuning, pooling, partitioning.' },
    ops: { name: 'Operations & administration', emoji: '🛠️', color: 'ops', weeks: 'Weeks 10–12', blurb: 'Security, backups, replication, HA, upgrades, monitoring.' },
    eco: { name: 'Ecosystem & real-world use', emoji: '🌍', color: 'eco', weeks: 'Week 12+', blurb: 'Schema design, migrations, apps, queues, pgvector, PostGIS, managed Postgres.' },
  };
  SD.pgLevels = ['', 'Beginner', 'Intermediate', 'Advanced'];

  SD.pg = [];
  SD.pgAdd = (list) => { list.forEach((l) => SD.pg.push(l)); };
  // Lessons in path order (stage order first, then file order).
  SD.pgOrdered = () => Object.keys(SD.pgStages).flatMap((k) => SD.pg.filter((l) => l.stage === k));
  SD.pgById = () => Object.fromEntries(SD.pg.map((l) => [l.id, l]));

  SD.pgDone = {
    all() { return SD.store.get('pg-done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) { const d = this.all(); if (d[id]) delete d[id]; else d[id] = Date.now(); SD.store.set('pg-done', d); SD.pgPill(); return !!d[id]; },
    count() { return SD.pg.filter((l) => this.has(l.id)).length; },
  };
  SD.pgPill = () => {
    const p = document.getElementById('pg-pill');
    if (p) p.textContent = `✓ ${SD.pgDone.count()} / ${SD.pg.length}`;
  };

  // ------------------------------------------------------------------
  // Code blocks: light SQL highlighting + a copy button.
  // ------------------------------------------------------------------
  const KW = ('select from where and or not in is null as on join left right full inner outer cross natural using group by order having limit offset ' +
    'insert into values update set delete returning create table index unique primary key foreign references check default constraint ' +
    'alter drop add column rename to if exists cascade restrict begin commit rollback savepoint transaction distinct union all intersect except ' +
    'with recursive materialized view case when then else end over partition window rows range groups between preceding following current row ' +
    'unbounded grant revoke role schema database extension function procedure returns language trigger before after for each execute declare ' +
    'explain analyze buffers vacuum full true false like ilike exists any some lateral conflict do nothing merge matched filter within ' +
    'asc desc nulls first last fetch next only ties concurrently tablespace sequence identity generated always stored virtual type enum domain ' +
    'policy enable disable security definer invoker immutable stable volatile strict call copy to stdin stdout show reset lock share mode ' +
    'nowait skip locked notify listen publication subscription replica truncate cluster reindex comment raise notice perform loop while return query').split(' ');
  const KWS = new Set(KW);
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  SD.pgHighlight = (code, lang) => {
    if (lang && lang !== 'sql') {
      // shell / config: just colour comments
      return code.split('\n').map((line) => {
        const m = line.match(/^(\s*)(#.*)$/);
        return m ? esc(m[1]) + '<span class="tk-c">' + esc(m[2]) + '</span>' : esc(line);
      }).join('\n');
    }
    const re = /(--[^\n]*)|('(?:[^']|'')*')|("(?:[^"]|"")*")|(\$\$|\$[a-z_]*\$)|(\b\d+(?:\.\d+)?\b)|(\\[a-z+]+)|([a-z_][a-z0-9_]*)/gi;
    let out = '', last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const [t] = m;
      if (m[1]) out += '<span class="tk-c">' + esc(t) + '</span>';
      else if (m[2]) out += '<span class="tk-s">' + esc(t) + '</span>';
      else if (m[3]) out += '<span class="tk-i">' + esc(t) + '</span>';
      else if (m[4]) out += '<span class="tk-s">' + esc(t) + '</span>';
      else if (m[5]) out += '<span class="tk-n">' + esc(t) + '</span>';
      else if (m[6]) out += '<span class="tk-m">' + esc(t) + '</span>';
      else if (KWS.has(t.toLowerCase())) out += '<span class="tk-k">' + esc(t) + '</span>';
      else out += esc(t);
      last = m.index + t.length;
    }
    return out + esc(code.slice(last));
  };

  SD.pgCode = (code, lang = 'sql', out) => {
    const label = { sql: 'SQL', sh: 'shell', conf: 'config', text: 'text' }[lang] || lang;
    const copy = h('button', { class: 'pg-copy', type: 'button', title: 'Copy' }, 'Copy');
    copy.addEventListener('click', () => {
      const done = () => { copy.textContent = 'Copied ✓'; setTimeout(() => { copy.textContent = 'Copy'; }, 1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, () => {});
    });
    return h('div', { class: 'pg-code' },
      h('div', { class: 'pg-code-bar' }, h('span', null, label), copy),
      h('pre', null, h('code', { html: SD.pgHighlight(code, lang) })),
      out ? h('div', { class: 'pg-out' }, h('div', { class: 'pg-out-label' }, 'Output'), h('pre', null, out)) : null);
  };

  // ------------------------------------------------------------------
  // Multiple-choice quiz: [{ q, opts, a, why }]
  // ------------------------------------------------------------------
  // Shuffle the options so the right answer isn't always in the same slot.
  SD.pgShuffle = (q) => {
    const order = q.opts.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return Object.assign({}, q, { opts: order.map((i) => q.opts[i]), a: order.indexOf(q.a) });
  };

  SD.pgQuiz = (root, items, onFinish) => {
    items = items.map(SD.pgShuffle);
    let score = 0, answered = 0;
    const tally = h('div', { class: 'mini-title' });
    const paint = () => { tally.textContent = `Score ${score} / ${items.length}`; };
    root.append(tally);
    items.forEach((it, n) => {
      const why = h('div', { class: 'pg-q-why' });
      const opts = h('div', { class: 'pg-q-opts' });
      it.opts.forEach((o, k) => opts.append(h('button', {
        type: 'button', class: 'pg-q-opt', html: o,
        onclick: () => {
          if (opts.dataset.done) return;
          opts.dataset.done = '1';
          answered++;
          if (k === it.a) score++;
          [...opts.children].forEach((b, j) => { b.classList.toggle('right', j === it.a); b.classList.toggle('wrong', j === k && k !== it.a); });
          why.innerHTML = (k === it.a ? '✅ ' : '❌ ') + (it.why || '');
          paint();
          if (answered === items.length && onFinish) onFinish(score, items.length);
        },
      })));
      root.append(h('div', { class: 'pg-q' }, h('div', { class: 'pg-q-text' }, h('b', null, `${n + 1}. `), h('span', { html: it.q })), opts, why));
    });
    paint();
  };

  SD.pgWidgets = SD.pgWidgets || {};
  SD.pgWidget = (root, id) => {
    const box = h('div', { class: 'card sim pg-widget' });
    root.append(box);
    if (SD.pgWidgets[id]) {
      try { SD.pgWidgets[id](box); } catch (e) { box.textContent = 'This playground failed to load: ' + e.message; }
    } else box.append(h('p', { class: 'muted' }, 'Playground coming soon.'));
  };

  document.addEventListener('DOMContentLoaded', () => SD.pgPill());
})(window.SD);
