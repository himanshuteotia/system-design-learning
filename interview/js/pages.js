// Interview pages: list, one question, answer framework, practice.
(function (SD) {
  'use strict';
  const { h } = SD;
  const cats = () => SD.iqCats;
  const strip = (html) => html.replace(/<[^>]+>/g, '');
  const levelName = ['', 'Basic', 'Medium', 'Advanced'];
  const levelDots = (n) => h('span', { class: 'lvl lvl-' + n, title: levelName[n] }, '●'.repeat(n) + '○'.repeat(3 - n), ' ', levelName[n]);
  const catChip = (k) => h('span', { class: 'cat-chip', 'data-cat': cats()[k].color }, cats()[k].emoji, ' ', cats()[k].name);
  const hasToy = (q) => q.d || q.design;
  // The questions interviewers ask most often — a good first pass.
  SD.iqTop = new Set(['what-happens-url', 'sql-vs-nosql', 'cap-theorem', 'consistent-hashing', 'kafka-vs-rabbitmq', 'cache-strategies',
    'lb-algorithms', 'vertical-vs-horizontal', 'sharding', 'replication', 'rate-limit-algorithms', 'monolith-vs-microservices',
    'tcp-vs-udp', 'polling-websocket-sse', 'acid-vs-base', 'how-index-works', 'delivery-guarantees', 'design-url-shortener',
    'design-chat-app', 'design-news-feed', 'design-rate-limiter', 'design-youtube', 'design-uber', 'design-ticketmaster']);
  const topBadge = (q) => (SD.iqTop.has(q.id) ? h('span', { class: 'top-badge', title: 'Very commonly asked' }, '⭐ most asked') : null);
  const section = (title, ...kids) => h('div', { class: 'section' }, h('div', { class: 'section-title' }, title), ...kids);

  // ================= List =================
  SD.pages.home = (app) => {
    const f = Object.assign({ cat: 'all', level: 0, todo: false, top: false, text: '' }, SD.store.get('iq-filter', {}));
    const total = SD.iq.length, done = SD.iq.filter((q) => SD.iqDone.has(q.id)).length;
    app.append(h('section', { class: 'hero' },
      h('h1', null, 'System design interview questions, ', h('em', null, 'in plain English'), '.'),
      h('p', { class: 'lead' }, `${total} questions. Each one has a 30-second answer to say first, a picture to remember it by, an interactive diagram, a side-by-side table, and the follow-ups interviewers love. ${done} practiced so far.`),
      h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' } },
        h('a', { class: 'btn primary', href: '#/framework' }, '🪜 How to answer any design question'),
        h('a', { class: 'btn', href: '#/practice' }, '🎯 Practice mode'))));

    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Search… e.g. kafka, cache, consistent hashing', value: f.text });
    const catBar = h('div', { class: 'cat-filter', style: { justifyContent: 'flex-start' } });
    const lvlPills = SD.kit.pills([['0', 'All levels'], ['1', '● Basic'], ['2', '●● Medium'], ['3', '●●● Advanced']], String(f.level), (v) => { f.level = +v; draw(); });
    const todo = SD.kit.toggle('Only not practiced', (v) => { f.todo = v; draw(); }, f.todo);
    const top = SD.kit.toggle('⭐ Only most asked', (v) => { f.top = v; draw(); }, f.top);
    const list = h('div');
    app.append(h('div', { class: 'card iq-filters' }, search, catBar, h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' } }, lvlPills, top, todo)), list);

    const catBtn = (k, label) => h('button', { type: 'button', 'data-cat': k === 'all' ? null : cats()[k].color, class: f.cat === k ? '' : 'off', onclick: () => { f.cat = k; draw(); } }, label);
    function draw() {
      SD.store.set('iq-filter', f);
      catBar.innerHTML = '';
      catBar.append(catBtn('all', '✨ All'), ...Object.keys(cats()).map((k) => catBtn(k, `${cats()[k].emoji} ${cats()[k].name} (${SD.iq.filter((q) => q.cat === k).length})`)));
      const t = f.text.trim().toLowerCase();
      const match = SD.iq.filter((q) => (f.cat === 'all' || q.cat === f.cat) && (!f.level || q.level === f.level) && (!f.todo || !SD.iqDone.has(q.id)) && (!f.top || SD.iqTop.has(q.id)) &&
        (!t || (q.q + ' ' + strip(q.short) + ' ' + (q.keywords || []).join(' ')).toLowerCase().includes(t)));
      list.innerHTML = '';
      if (!match.length) { list.append(h('p', { class: 'muted' }, 'No questions match. Try another word.')); return; }
      Object.keys(cats()).forEach((k) => {
        const qs = match.filter((q) => q.cat === k);
        if (!qs.length) return;
        list.append(h('div', { class: 'section' },
          h('div', { class: 'section-title' }, cats()[k].emoji, ' ', cats()[k].name, h('span', { class: 'muted' }, ` · ${qs.length}`)),
          h('div', { class: 'iq-grid' }, qs.map((q) => h('a', { class: 'iq-card' + (SD.iqDone.has(q.id) ? ' done' : ''), href: '#/q/' + q.id, 'data-cat': cats()[q.cat].color },
            h('div', { class: 'iq-card-top' }, levelDots(q.level), topBadge(q), hasToy(q) ? h('span', { class: 'toy' }, '🎮') : null, SD.iqDone.has(q.id) ? h('span', { class: 'tick' }, '✓') : null),
            h('div', { class: 'iq-q' }, q.q),
            h('div', { class: 'iq-prev' }, strip(q.short).split(/(?<=\.)\s/)[0]))))));
      });
    }
    search.addEventListener('input', () => { f.text = search.value; draw(); });
    draw();
  };

  // ================= One question =================
  SD.pages.q = (app, id) => {
    const q = SD.iqById()[id];
    if (!q) { location.hash = '#/'; return; }
    const inCat = SD.iq.filter((x) => x.cat === q.cat);
    const idx = inCat.indexOf(q), prev = inCat[idx - 1], next = inCat[idx + 1];
    const wrap = h('div', { 'data-cat': cats()[q.cat].color });
    app.append(wrap);

    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/' }, '← All questions'), catChip(q.cat), levelDots(q.level), topBadge(q),
      q.lesson ? h('a', { class: 'small', href: '../index.html#/learn/' + q.lesson }, '📘 related lesson') : null),
      h('h1', { class: 'iq-title' }, q.q));

    wrap.append(h('div', { class: 'card say-first' }, h('div', { class: 'r-label' }, '🗣️ Say this first (30 seconds)'), h('p', { html: q.short })));
    if (q.analogy) wrap.append(section('🖼️ Picture it', h('div', { class: 'card analogy' }, h('div', { class: 'a-emoji' }, q.analogy.e), h('p', null, q.analogy.t))));

    if (q.design) designSteps(wrap, q);
    else if (q.d) { const box = h('div'); wrap.append(section('🎮 See it work', box)); SD.diag.render(box, q.d); }

    if (q.points) {
      const chain = h('div', { class: 'chain' });
      let shown = 0;
      const more = h('button', { class: 'btn primary', type: 'button', onclick: () => reveal(1) }, 'Next point ↓');
      const all = h('button', { class: 'btn', type: 'button', onclick: () => reveal(q.points.length) }, 'Show all');
      const reveal = (k) => {
        for (let j = 0; j < k && shown < q.points.length; j++, shown++) {
          chain.append(h('div', { class: 'chain-step' }, h('div', { class: 'left' }, h('div', { class: 'dot' }, shown + 1), shown < q.points.length - 1 ? h('div', { class: 'bar' }) : null), h('div', { class: 'txt', html: q.points[shown] })));
        }
        if (shown >= q.points.length) { more.remove(); all.remove(); }
      };
      wrap.append(section('🧩 Explain it, point by point', h('div', { class: 'card' }, chain, h('div', { class: 'chain-actions' }, more, all))));
      reveal(1);
    }
    if (q.deep) deepDive(wrap, q.deep);
    if (q.compare) { const box = h('div'); wrap.append(section('⚖️ Side by side (hover a column)', box)); SD.diag.compare(box, q.compare); }
    if (q.pick) { const box = h('div'); wrap.append(section('🎯 Which would you pick?', box)); SD.diag.pick(box, q.pick.cols, q.pick.items); }
    if (q.followups) {
      wrap.append(section('🔥 Follow-ups the interviewer may ask (think first, then tap)', h('div', { class: 'followups' }, q.followups.map((f) =>
        h('details', { class: 'card fu' }, h('summary', null, f.q), h('p', { html: f.a }))))));
    }
    if (q.mistakes) wrap.append(section('🚩 Mistakes to avoid', h('div', { class: 'card catch' }, h('ul', { class: 'plain-list' }, q.mistakes.map((m) => h('li', { html: m }))))));
    if (q.keywords) wrap.append(section('🏷️ Words that show you know it', h('div', { class: 'kw' }, q.keywords.map((k) => h('span', { class: 'kw-chip' }, k)))));
    const rel = (q.related || []).map((r) => SD.iqById()[r]).filter(Boolean);
    if (rel.length) wrap.append(section('🔗 Related questions', h('div', { class: 'iq-grid' }, rel.map((r) => h('a', { class: 'iq-card', href: '#/q/' + r.id, 'data-cat': cats()[r.cat].color }, h('div', { class: 'iq-card-top' }, levelDots(r.level)), h('div', { class: 'iq-q' }, r.q))))));

    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = SD.iqDone.has(q.id); btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Practiced' : 'Mark as practiced ✓'; };
    btn.addEventListener('click', () => { SD.iqDone.toggle(q.id); paint(); });
    paint();
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Could you say the 30-second answer out loud without looking?'), btn));
    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/q/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.q)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/q/' + next.id }, h('div', { class: 'muted small' }, 'Next →'), h('b', null, next.q)) : h('a', { class: 'road-card next', href: '#/' }, h('div', { class: 'muted small' }, 'Done with this group →'), h('b', null, 'All questions'))));
  };

  // Long-form deep dive: numbered chapters { t, b }, where b is html or a list of html strings and diagram specs.
  // A chapter is drawn the first time it opens, so its widgets measure real sizes.
  function deepDive(wrap, chapters) {
    const list = h('div', { class: 'deep-list' });
    const items = chapters.map((c, i) => {
      const body = h('div', { class: 'deep-body' });
      const det = h('details', { class: 'card deep-ch' }, h('summary', null, h('span', { class: 'deep-n' }, i + 1), h('span', null, c.t)), body);
      let drawn = false;
      det.addEventListener('toggle', () => {
        if (!det.open || drawn) return;
        drawn = true;
        [].concat(c.b).forEach((part) => {
          if (typeof part === 'string') body.append(h('div', { class: 'deep-text', html: part }));
          else { const box = h('div', { class: 'deep-diag' }); body.append(box); SD.diag.render(box, part); }
        });
      });
      list.append(det);
      return det;
    });
    let allOpen = false;
    const allBtn = h('button', { class: 'btn', type: 'button', onclick: () => {
      allOpen = !allOpen;
      items.forEach((d) => { d.open = allOpen; });
      allBtn.textContent = allOpen ? 'Collapse all' : 'Open all';
    } }, 'Open all');
    const toc = h('div', { class: 'deep-toc' }, chapters.map((c, i) => h('button', { type: 'button', onclick: () => {
      items[i].open = true;
      items[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
    } }, `${i + 1}. ${c.t}`)));
    wrap.append(section(`🔬 Deep dive, chapter by chapter (${chapters.length})`, h('div', { class: 'deep-head' }, toc, allBtn), list));
    items[0].open = true;
  }

  // the 7 steps of a design interview, as clickable tabs
  const STEPS = [
    ['1', '📋', 'Requirements', 5], ['2', '🧮', 'Estimates', 5], ['3', '🔌', 'API', 5], ['4', '🗃️', 'Data model', 5],
    ['5', '🏗️', 'High-level design', 10], ['6', '🔬', 'Deep dives', 10], ['7', '⚖️', 'Trade-offs', 5],
  ];
  function designSteps(wrap, q) {
    const D = q.design;
    const tabs = h('div', { class: 'dstep-tabs' });
    const body = h('div', { class: 'card dstep-body' });
    let cur = 0;
    const nextBtn = h('button', { class: 'btn primary', type: 'button', onclick: () => show(Math.min(cur + 1, STEPS.length - 1)) }, 'Next interview step →');
    wrap.append(section('🏗️ Walk through it like the real interview', tabs, body, h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '10px' } }, nextBtn)));
    STEPS.forEach(([n, e, name, min], i) => tabs.append(h('button', { type: 'button', class: 'dstep', onclick: () => show(i) }, h('b', null, n), ' ', e, ' ', name, h('small', null, ` ${min} min`))));
    function show(i) {
      cur = i;
      [...tabs.children].forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); });
      nextBtn.style.visibility = i === STEPS.length - 1 ? 'hidden' : '';
      body.innerHTML = '';
      const tip = (t) => h('div', { class: 'sim-try' }, h('b', null, 'Say: '), t);
      if (i === 0) body.append(tip('“Before designing, let me check what we must support and how big it is.”'),
        h('div', { class: 'grid grid-2' },
          h('div', null, h('div', { class: 'mini-title' }, '✅ Functional — what it does'), h('ul', { class: 'plain-list' }, D.reqs.func.map((x) => h('li', null, x)))),
          h('div', null, h('div', { class: 'mini-title' }, '⚙️ Non-functional — how well'), h('ul', { class: 'plain-list' }, D.reqs.non.map((x) => h('li', null, x))))));
      if (i === 1) { body.append(tip('“Let me do a quick back-of-the-envelope estimate so the design fits the scale.” Drag the sliders.')); SD.widgets.estimate(body, D.est); }
      if (i === 2) body.append(tip('“Here are the main endpoints.”'), h('table', { class: 'cmp-table' }, D.api.map(([a, b]) => h('tr', null, h('td', null, h('code', null, a)), h('td', null, b)))));
      if (i === 3) body.append(tip('“Here’s what we store and why I picked this database.”'), h('table', { class: 'cmp-table' },
        h('tr', null, h('th', null, 'Table / store'), h('th', null, 'Fields'), h('th', null, 'Why')),
        D.data.map(([a, b, c]) => h('tr', null, h('td', null, h('b', null, a)), h('td', null, h('code', null, b)), h('td', null, c)))));
      if (i === 4) { body.append(tip('“Let me draw the big boxes and walk one request through them.” Press Next / Play.')); SD.diag.render(body, D.hld); }
      if (i === 5) body.append(tip('“Let me go deeper into the hardest parts.”'), h('div', { class: 'followups' }, D.deep.map(([t, b], k) => h('details', { class: 'card fu', open: k === 0 }, h('summary', null, t), h('p', { html: b })))));
      if (i === 6) body.append(tip('“Finally, the trade-offs and what I’d improve with more time.”'), h('ul', { class: 'plain-list' }, D.trade.map((x) => h('li', { html: x }))));
    }
    show(0);
  }

  // ================= Framework =================
  // ================= Cheat sheet =================
  SD.pages.cheatsheet = (app) => {
    const f = { cat: 'all', top: false };
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📄 Cheat sheet'),
      h('p', { class: 'lead' }, 'Every 30-second answer on one page — read it the night before. Click a question to open the full interactive version. Use your browser’s Print to save it as a PDF.')));
    const bar = h('div', { class: 'cat-filter no-print', style: { justifyContent: 'flex-start' } });
    const body = h('div', { class: 'cheat' });
    app.append(bar, body);
    function draw() {
      bar.innerHTML = '';
      bar.append(h('button', { type: 'button', class: f.cat === 'all' ? '' : 'off', onclick: () => { f.cat = 'all'; draw(); } }, '✨ All'),
        ...Object.keys(cats()).map((k) => h('button', { type: 'button', 'data-cat': cats()[k].color, class: f.cat === k ? '' : 'off', onclick: () => { f.cat = k; draw(); } }, cats()[k].emoji, ' ', cats()[k].name)),
        h('button', { type: 'button', class: f.top ? '' : 'off', onclick: () => { f.top = !f.top; draw(); } }, '⭐ Most asked only'),
        h('button', { type: 'button', onclick: () => window.print() }, '🖨️ Print / PDF'));
      body.innerHTML = '';
      Object.keys(cats()).filter((k) => f.cat === 'all' || f.cat === k).forEach((k) => {
        const qs = SD.iq.filter((q) => q.cat === k && (!f.top || SD.iqTop.has(q.id)));
        if (!qs.length) return;
        body.append(h('h2', { class: 'cheat-cat', 'data-cat': cats()[k].color }, cats()[k].emoji, ' ', cats()[k].name),
          ...qs.map((q) => h('div', { class: 'cheat-item', 'data-cat': cats()[q.cat].color },
            h('a', { class: 'cheat-q', href: '#/q/' + q.id }, q.q, ' ', topBadge(q)),
            h('div', { class: 'cheat-a', html: q.short }),
            q.keywords ? h('div', { class: 'cheat-kw' }, '🏷️ ', q.keywords.slice(0, 6).join(' · ')) : null)));
      });
    }
    draw();
  };

  SD.pages.framework = (app) => {
    const PH = [
      { n: 'Clarify requirements', min: 5, e: '📋', do: ['Ask what features are in scope (and which are not).', 'Ask about scale: users, requests, data size, read vs write.', 'Ask about non-functional needs: latency, availability, consistency.'], say: '“Who are the users, and what are the 2–3 most important things they do?”', avoid: 'Starting to draw boxes in minute one.' },
      { n: 'Estimate', min: 5, e: '🧮', do: ['Requests per second (average and peak).', 'Storage per day and for 5 years.', 'Bandwidth if media is involved.'], say: '“100M users × 10 requests ÷ ~100K seconds ≈ 10K requests/second.”', avoid: 'Exact maths. Round boldly.' },
      { n: 'API design', min: 5, e: '🔌', do: ['List 3–5 main endpoints with inputs and outputs.', 'Mention pagination, auth, idempotency keys where needed.'], say: '“POST /urls takes a long URL and returns the short one.”', avoid: 'Designing 20 endpoints.' },
      { n: 'Data model', min: 5, e: '🗃️', do: ['Main entities and their key fields.', 'Pick SQL vs NoSQL with a reason tied to the access pattern.', 'Name the primary/partition key.'], say: '“Reads are by chat id in time order, so a wide-column store partitioned by chat_id fits.”', avoid: 'Picking a database because it’s trendy.' },
      { n: 'High-level design', min: 10, e: '🏗️', do: ['Draw clients → LB → services → cache → DB (+ queues, CDN, object storage).', 'Walk ONE request through the diagram, end to end.'], say: '“Let me trace what happens when a user does X.”', avoid: 'Boxes with no data flow between them.' },
      { n: 'Deep dives', min: 10, e: '🔬', do: ['Pick the 2–3 hardest parts (ID generation, fan-out, hot keys, consistency).', 'Discuss scaling: caching, sharding, replication, async processing.', 'Discuss failures: what if this box dies?'], say: '“The bottleneck here is the database on reads, so I’d add a cache and read replicas.”', avoid: 'Waiting for the interviewer to find the problems for you.' },
      { n: 'Wrap-up', min: 5, e: '⚖️', do: ['Summarize the design in 3 sentences.', 'Name trade-offs you made and alternatives.', 'Mention monitoring, alerts, and future improvements.'], say: '“I chose availability over strict consistency here because…”', avoid: 'Claiming the design has no weaknesses.' },
    ];
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🪜 How to answer any system design question'),
      h('p', { class: 'lead' }, 'Interviews are ~45 minutes. Interviewers care less about the “right” answer and more about how you think: clarify, estimate, design, go deep, discuss trade-offs. Click each block of the timeline.')));
    const bar = h('div', { class: 'timeline-bar' });
    const detail = h('div', { class: 'card' });
    app.append(bar, detail);
    let cur = 0;
    PH.forEach((p, i) => bar.append(h('button', { type: 'button', class: 'tl-seg', style: { flexGrow: p.min }, onclick: () => show(i) }, h('span', null, p.e), h('b', null, p.n), h('small', null, p.min + ' min'))));
    function show(i) {
      cur = i;
      [...bar.children].forEach((b, k) => b.classList.toggle('on', k === i));
      const p = PH[i];
      detail.innerHTML = '';
      detail.append(h('h2', null, p.e, ' ', p.n, h('span', { class: 'muted small' }, ` · ~${p.min} min`)),
        h('div', { class: 'grid grid-2' },
          h('div', null, h('div', { class: 'mini-title' }, 'Do'), h('ul', { class: 'plain-list' }, p.do.map((x) => h('li', null, x)))),
          h('div', null, h('div', { class: 'mini-title' }, 'Say something like'), h('p', { class: 'say-quote' }, p.say), h('div', { class: 'mini-title' }, 'Avoid'), h('p', { class: 'small' }, '🚩 ', p.avoid))),
        h('div', { class: 'story-nav', style: { marginTop: '10px' } },
          h('button', { class: 'btn', type: 'button', disabled: i === 0, onclick: () => show(i - 1) }, '←'),
          h('button', { class: 'btn primary', type: 'button', disabled: i === PH.length - 1, onclick: () => show(i + 1) }, 'Next phase →')));
    }
    show(0);

    const est = h('div'); const lat = h('div');
    app.append(section('🧮 Estimation calculator (play with it)', est), section('⏱️ Latency numbers everyone should know', lat));
    SD.widgets.estimate(est, {});
    SD.widgets.latency(lat);
    app.append(section('🔢 Numbers to remember', h('div', { class: 'num-grid' }, [
      ['1 day', '86,400 s ≈ 100K s'], ['1M requests/day', '≈ 12 per second'], ['2¹⁰ / 2²⁰ / 2³⁰ / 2⁴⁰', '1K / 1M / 1G / 1T'],
      ['1 char (ASCII)', '1 byte'], ['int / long', '4 / 8 bytes'], ['UUID', '16 bytes'],
      ['One server', '~1K–10K simple req/s'], ['Redis', '~100K ops/s per node'], ['Base62, 7 chars', '3.5 trillion codes'],
    ].map(([a, b]) => h('div', { class: 'stat' }, h('span', null, a), h('b', null, b))))));
    app.append(section('🗝️ Phrases that make you sound senior', h('div', { class: 'card' }, h('ul', { class: 'plain-list' }, [
      '“It depends on the access pattern — let me check how this data is read.”',
      '“The trade-off here is consistency versus availability…”',
      '“This is a single point of failure; I’d add a replica / a second instance.”',
      '“This part is read-heavy, so caching gives the biggest win.”',
      '“I’d make this asynchronous with a queue so the user doesn’t wait.”',
      '“To keep retries safe I’d make the operation idempotent.”',
      '“Let’s measure p99 latency, not just the average.”',
    ].map((x) => h('li', null, x))))));
  };

  // ================= Practice =================
  SD.pages.practice = (app) => {
    const rate = SD.store.get('iq-rate', {});
    let cur = null, last = null, timer = null, left = 120;
    const sel = new Set(Object.keys(cats()));
    app.append(h('div', { class: 'page-head', style: { textAlign: 'center' } }, h('h1', null, '🎯 Practice mode'),
      h('p', { class: 'lead', style: { margin: '0 auto' } }, 'A random question appears. Answer it OUT LOUD as if the interviewer is listening (2 minutes). Then reveal and rate yourself — weak ones come back more often.')));
    const filter = h('div', { class: 'cat-filter' });
    Object.keys(cats()).forEach((k) => {
      const b = h('button', { type: 'button', 'data-cat': cats()[k].color, onclick: () => { if (sel.has(k) && sel.size > 1) sel.delete(k); else sel.add(k); b.classList.toggle('off', !sel.has(k)); deal(); } }, cats()[k].emoji, ' ', cats()[k].name);
      filter.append(b);
    });
    const box = h('div', { class: 'card recall-big' });
    const actions = h('div', { class: 'recall-actions' });
    app.append(filter, h('div', { class: 'recall-card' }, box, actions));
    const weight = (q) => ({ 0: 3, 1: 2, 2: 0.6 }[rate[q.id]] ?? 2.5);
    function deal() {
      clearInterval(timer);
      const pool = SD.iq.filter((q) => sel.has(q.cat) && q !== last);
      let r = Math.random() * pool.reduce((a, q) => a + weight(q), 0);
      cur = pool.find((q) => (r -= weight(q)) <= 0) || pool[0];
      last = cur; left = 120;
      const clock = h('div', { class: 'clock' }, '2:00');
      box.innerHTML = '';
      box.append(h('div', { class: 'kind' }, cats()[cur.cat].emoji, ' ', cats()[cur.cat].name, ' · ', levelName[cur.level]), h('div', { class: 'prompt' }, cur.q), clock);
      timer = SD.every(() => { left--; clock.textContent = `${Math.floor(Math.max(left, 0) / 60)}:${String(Math.max(left, 0) % 60).padStart(2, '0')}`; if (left <= 0) { clock.classList.add('over'); clearInterval(timer); } }, 1000);
      actions.innerHTML = '';
      actions.append(h('button', { class: 'btn primary big', type: 'button', onclick: show }, 'Reveal answer'), h('button', { class: 'btn big', type: 'button', onclick: deal }, 'Skip ↻'));
    }
    function show() {
      clearInterval(timer);
      box.append(h('div', { class: 'reveal', html: cur.short }), cur.keywords ? h('div', { class: 'kw', style: { justifyContent: 'center' } }, cur.keywords.map((k) => h('span', { class: 'kw-chip' }, k))) : null);
      actions.innerHTML = '';
      [['😅 Couldn’t', 0, 'bad'], ['🙂 Partly', 1, ''], ['😎 Nailed it', 2, 'good']].forEach(([l, v, c]) => actions.append(h('button', { class: 'btn big ' + c, type: 'button', onclick: () => { rate[cur.id] = v; SD.store.set('iq-rate', rate); if (v === 2 && !SD.iqDone.has(cur.id)) SD.iqDone.toggle(cur.id); deal(); } }, l)));
      actions.append(h('a', { class: 'btn big', href: '#/q/' + cur.id }, 'Full answer →'));
    }
    deal();
  };

  document.addEventListener('DOMContentLoaded', () => SD.iqPill());
})(window.SD);
