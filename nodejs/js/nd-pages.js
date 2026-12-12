// Node.js pages: roadmap, lesson, stage, study plan, event-loop lab, APIs catalog, cheat sheet, glossary, practice.
(function (SD) {
  'use strict';
  const { h } = SD;
  const st = () => SD.ndStages;
  const strip = (html) => String(html || '').replace(/<[^>]+>/g, '');
  const section = (title, ...kids) => h('div', { class: 'section' }, h('div', { class: 'section-title' }, title), ...kids);
  const lvl = (n) => h('span', { class: 'lvl lvl-' + n, title: SD.ndLevels[n] }, '●'.repeat(n) + '○'.repeat(3 - n), ' ', SD.ndLevels[n]);
  const stageChip = (k) => h('a', { class: 'cat-chip', href: '#/stage/' + k, 'data-cat': st()[k].color }, st()[k].emoji, ' ', st()[k].name);
  const verChip = (v) => (v ? h('span', { class: 'nd-ver', title: 'Needs this Node.js version or newer' }, v) : null);
  const stageLessons = (k) => SD.nd.filter((l) => l.stage === k);
  const stageDone = (k) => stageLessons(k).filter((l) => SD.ndDone.has(l.id)).length;

  const lessonCard = (l) => h('a', { class: 'iq-card nd-card' + (SD.ndDone.has(l.id) ? ' done' : ''), href: '#/learn/' + l.id, 'data-cat': st()[l.stage].color },
    h('div', { class: 'iq-card-top' }, h('span', { class: 'nd-card-e' }, l.e), lvl(l.level), verChip(l.ver), l.widget ? h('span', { class: 'toy', title: 'Has an interactive playground' }, '🎮') : null,
      SD.ndDone.has(l.id) ? h('span', { class: 'tick' }, '✓') : null),
    h('div', { class: 'iq-q' }, l.title),
    h('div', { class: 'iq-prev' }, strip(l.one)));

  // ================= Home: the roadmap =================
  SD.pages.home = (app) => {
    const total = SD.nd.length, done = SD.ndDone.count();
    const next = SD.ndOrdered().find((l) => !SD.ndDone.has(l.id));
    app.append(h('section', { class: 'hero' },
      h('h1', null, 'Learn Node.js, ', h('em', null, 'properly'), '.'),
      h('p', { class: 'lead' }, `From your first script to running Node in production — and everything in between: the event loop, microtasks, promises, in-flight promises, streams, libuv and V8. ${total} lessons in ${Object.keys(st()).length} stages, each with plain-English explanations, runnable code, exercises, a quiz, and interactive playgrounds for the tricky parts.`),
      h('div', { class: 'nd-progress' },
        h('div', { class: 'nd-bar' }, h('i', { style: { width: (total ? (100 * done) / total : 0) + '%' } })),
        h('span', { class: 'muted small' }, `${done} of ${total} lessons done`)),
      h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '14px' } },
        next ? h('a', { class: 'btn primary big', href: '#/learn/' + next.id }, done ? `Continue: ${next.title} →` : 'Start lesson 1 →') : null,
        h('a', { class: 'btn big', href: '#/plan' }, '🧭 How to learn it (study plan)'),
        h('a', { class: 'btn big', href: '#/eventloop' }, '🔁 How the event loop works'))));

    app.append(h('div', { class: 'mode-cards' },
      [['#/plan', '🧭', 'Study plan', '12-week plan, daily routine, projects to build.'],
        ['#/eventloop', '🔁', 'How the event loop works', 'The full story, with animations: a request arrives, and one thread handles it — and thousands more.'],
        ['#/lab', '🎮', 'Lab', 'All the playgrounds in one place: loop phases, microtasks, promises, in-flight, streams.'],
        ['#/features', '🗂️', 'Every API', 'A catalog of everything Node.js ships with, with links.'],
        ['#/cheatsheet', '📄', 'Cheat sheet', 'CLI, npm, async patterns, streams, http and prod snippets.'],
        ['#/practice', '🎯', 'Practice', 'Random quiz questions and coding drills across all lessons.'],
        ['#/glossary', '📖', 'Glossary', 'Every term — microtask, libuv, backpressure, thenable… — in one line.']]
        .map(([href, e, t, p]) => h('a', { class: 'mode-card', href }, h('div', { class: 'big-emoji' }, e), h('h3', null, t), h('p', null, p)))));

    // search + level filter
    const f = Object.assign({ text: '', level: 0, todo: false }, SD.store.get('nd-filter', {}));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Search lessons… e.g. event loop, promise, stream, express, worker', value: f.text });
    const lv = SD.kit.pills([['0', 'All levels'], ['1', '● Beginner'], ['2', '●● Intermediate'], ['3', '●●● Advanced']], String(f.level), (v) => { f.level = +v; draw(); });
    const todo = SD.kit.toggle('Only not done', (v) => { f.todo = v; draw(); }, f.todo);
    const list = h('div');
    app.append(h('div', { class: 'card iq-filters' }, search, h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' } }, lv, todo)), list);
    function draw() {
      SD.store.set('nd-filter', f);
      const t = f.text.trim().toLowerCase();
      list.innerHTML = '';
      let shown = 0;
      Object.keys(st()).forEach((k, i) => {
        const ls = stageLessons(k).filter((l) => (!f.level || l.level === f.level) && (!f.todo || !SD.ndDone.has(l.id)) &&
          (!t || (l.title + ' ' + strip(l.one) + ' ' + (l.keywords || []).join(' ') + ' ' + l.id).toLowerCase().includes(t)));
        if (!ls.length) return;
        shown += ls.length;
        const all = stageLessons(k).length, d = stageDone(k);
        list.append(h('div', { class: 'section nd-stage', 'data-cat': st()[k].color },
          h('div', { class: 'nd-stage-head' },
            h('div', { class: 'nd-stage-num' }, i + 1),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('a', { class: 'nd-stage-title', href: '#/stage/' + k }, st()[k].emoji, ' ', st()[k].name),
              h('div', { class: 'muted small' }, st()[k].blurb, ' · ', h('b', null, st()[k].weeks))),
            h('div', { class: 'nd-stage-count' }, `${d}/${all}`)),
          h('div', { class: 'iq-grid' }, ls.map(lessonCard))));
      });
      if (!shown) list.append(h('p', { class: 'muted' }, SD.nd.length ? 'No lessons match. Try another word.' : 'Lessons are loading…'));
    }
    search.addEventListener('input', () => { f.text = search.value; draw(); });
    draw();
  };

  // ================= One stage =================
  SD.pages.stage = (app, k) => {
    const S = st()[k];
    if (!S) { location.hash = '#/'; return; }
    const keys = Object.keys(st()), i = keys.indexOf(k);
    const wrap = h('div', { 'data-cat': S.color });
    app.append(wrap);
    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/' }, '← Roadmap'), h('span', { class: 'muted small' }, `Stage ${i + 1} of ${keys.length} · ${S.weeks}`)),
      h('div', { class: 'lesson-head', style: { marginTop: '10px' } }, h('div', { class: 'lesson-emoji' }, S.emoji),
        h('div', null, h('h1', null, S.name), h('p', { class: 'one-line' }, S.blurb))));
    const road = h('div', { class: 'road section' });
    stageLessons(k).forEach((l, n, arr) => {
      road.append(h('div', { class: 'road-stop' + (SD.ndDone.has(l.id) ? ' done' : '') },
        h('div', { class: 'road-num' }, l.e),
        h('a', { class: 'road-card', href: '#/learn/' + l.id },
          h('h3', null, `${n + 1}. ${l.title}`, lvl(l.level), verChip(l.ver), l.widget ? h('span', { class: 'toy' }, '🎮') : null),
          h('p', null, strip(l.one)))));
      if (n < arr.length - 1) road.append(h('div', { class: 'road-why' }, h('div', { class: 'line' }), h('div')));
    });
    wrap.append(road, h('div', { class: 'lesson-nav' },
      i > 0 ? h('a', { class: 'road-card', href: '#/stage/' + keys[i - 1] }, h('div', { class: 'muted small' }, '← Previous stage'), h('b', null, st()[keys[i - 1]].emoji, ' ', st()[keys[i - 1]].name)) : h('span'),
      i < keys.length - 1 ? h('a', { class: 'road-card next', href: '#/stage/' + keys[i + 1] }, h('div', { class: 'muted small' }, 'Next stage →'), h('b', null, st()[keys[i + 1]].emoji, ' ', st()[keys[i + 1]].name)) : h('span')));
  };

  // ================= One lesson =================
  SD.pages.learn = (app, id) => {
    const L = SD.ndById()[id];
    if (!L) { location.hash = '#/'; return; }
    const order = SD.ndOrdered();
    const idx = order.indexOf(L), prev = order[idx - 1], next = order[idx + 1];
    const inStage = stageLessons(L.stage);
    const wrap = h('div', { 'data-cat': st()[L.stage].color, class: 'nd-lesson' });
    app.append(wrap);

    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/' }, '← Roadmap'), stageChip(L.stage),
      h('span', { class: 'muted small' }, `Lesson ${inStage.indexOf(L) + 1} of ${inStage.length}`), lvl(L.level), verChip(L.ver)),
      h('div', { class: 'lesson-head', style: { marginTop: '10px' } }, h('div', { class: 'lesson-emoji' }, L.e),
        h('div', { style: { minWidth: 0 } }, h('h1', null, L.title), h('p', { class: 'one-line', html: L.one }))));

    // table of contents
    const toc = [];
    const anchor = (name) => { const a = 'sec-' + toc.length; toc.push([a, name]); return a; };
    const tocBox = h('nav', { class: 'nd-toc' });
    wrap.append(tocBox);

    if (L.why) wrap.append(h('div', { class: 'card say-first' }, h('div', { class: 'r-label' }, '💡 Why you should care'), h('p', { html: L.why })));
    if (L.analogy) wrap.append(section('🖼️ Picture it', h('div', { class: 'card analogy' }, h('div', { class: 'a-emoji' }, L.analogy.e), h('p', { html: L.analogy.t }))));

    (L.sections || []).forEach((s, n) => {
      const card = h('div', { class: 'card nd-sec', id: anchor(s.h) },
        h('h2', null, h('span', { class: 'nd-sec-n' }, n + 1), s.h),
        s.p ? h('div', { class: 'nd-prose', html: s.p }) : null,
        s.code ? SD.ndCode(s.code, s.lang || 'js', s.out) : null,
        s.tip ? h('div', { class: 'nd-tip', html: s.tip }) : null);
      wrap.append(card);
    });

    if (L.widget) { const box = h('div', { id: anchor('🎮 Playground') }); wrap.append(section('🎮 Playground — play with it', box)); SD.ndWidget(box, L.widget); }

    if (L.gotchas && L.gotchas.length) wrap.append(h('div', { class: 'section', id: anchor('🚩 Gotchas') }, h('div', { class: 'section-title' }, '🚩 Gotchas & common mistakes'),
      h('div', { class: 'card catch' }, h('ul', { class: 'plain-list' }, L.gotchas.map((g) => h('li', { html: g }))))));

    if (L.tryit && L.tryit.length) wrap.append(h('div', { class: 'section', id: anchor('🧑‍💻 Try it') }, h('div', { class: 'section-title' }, '🧑‍💻 Try it yourself (open your editor and terminal)'),
      h('div', { class: 'followups' }, L.tryit.map((t, n) => h('div', { class: 'card nd-try' },
        h('div', { class: 'nd-try-task' }, h('b', null, `Exercise ${n + 1}. `), h('span', { html: t.task })),
        t.hint ? h('details', { class: 'nd-hint' }, h('summary', null, '💭 Hint'), h('p', { html: t.hint })) : null,
        t.sol ? h('details', { class: 'nd-sol' }, h('summary', null, '✅ Show solution'), SD.ndCode(t.sol, t.lang || 'js')) : null)))));

    if (L.quiz && L.quiz.length) {
      const q = h('div', { class: 'card' });
      wrap.append(h('div', { class: 'section', id: anchor('🧠 Quiz') }, h('div', { class: 'section-title' }, '🧠 Check yourself'), q));
      SD.ndQuiz(q, L.quiz, (score, n) => { if (score === n && !SD.ndDone.has(L.id)) { SD.ndDone.toggle(L.id); paint(); } });
    }

    if (L.keywords && L.keywords.length) wrap.append(section('🏷️ Words you should now know', h('div', { class: 'kw' }, L.keywords.map((k) => h('span', { class: 'kw-chip' }, k)))));
    if (L.docs && L.docs.length) wrap.append(section('📘 Official docs', h('div', { class: 'card' }, h('ul', { class: 'plain-list' },
      L.docs.map(([t, u]) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener' }, t, ' ↗')))))));
    const rel = (L.related || []).map((r) => SD.ndById()[r]).filter(Boolean);
    if (rel.length) wrap.append(section('🔗 Related lessons', h('div', { class: 'iq-grid' }, rel.map(lessonCard))));

    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = SD.ndDone.has(L.id); btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Done' : 'Mark lesson as done ✓'; };
    btn.addEventListener('click', () => { SD.ndDone.toggle(L.id); paint(); });
    paint();
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Did the exercises work for you, and can you explain this to a teammate?'), btn));
    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/learn/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.e, ' ', prev.title)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/learn/' + next.id }, h('div', { class: 'muted small' }, next.stage !== L.stage ? `Next stage: ${st()[next.stage].name} →` : 'Next →'), h('b', null, next.e, ' ', next.title))
        : h('a', { class: 'road-card next', href: '#/' }, h('div', { class: 'muted small' }, 'You finished the path 🎉'), h('b', null, 'Back to the roadmap'))));

    if (toc.length > 2) {
      tocBox.append(h('span', { class: 'muted small' }, 'On this page:'), ...toc.map(([a, name]) => h('a', { href: 'javascript:void 0', onclick: () => document.getElementById(a).scrollIntoView({ behavior: 'smooth', block: 'start' }) }, strip(name))));
    }
  };

  // ================= Event loop lab: every playground on one page =================
  SD.pages.lab = (app) => {
    const LAB = [
      ['event-loop', 'event-loop', '🔁 The event loop, step by step', 'All six libuv phases, the call stack, both microtask queues, timers, the thread pool and setImmediate — with animations, CommonJS vs ES modules, promise chains, async/await, intervals, crashes, and a builder for your own programs.'],
      ['loop-order', 'microtasks', '🎯 Predict the output', 'Endless generated puzzles. Click the logs in the order you think they print.'],
      ['promise-states', 'promises', '🤝 Promise states', 'Pending → fulfilled / rejected. Attach handlers, settle it, try to settle it twice.'],
      ['inflight', 'inflight-promises', '✈️ In-flight promises', 'Share one in-flight DB call between many callers — and evict it when it fails.'],
      ['concurrency', 'concurrency-control', '🎛️ Concurrency limits', 'Sequential vs Promise.all vs a pool, against a DB with a connection limit.'],
      ['threadpool', 'libuv-threadpool', '🧵 libuv thread pool', 'Why 6 hashes finish in two waves, and why sockets don’t use the pool.'],
      ['blocking', 'blocking-loop', '🧱 Blocking the event loop', 'One slow synchronous request freezes every user. Fix it with chunking or a worker.'],
      ['backpressure', 'streams', '🚰 Stream backpressure', 'A fast producer and a slow consumer. What happens when you ignore write() === false.'],
      ['emitter', 'events', '📣 EventEmitter', 'Listeners run synchronously and in order; an unhandled error event crashes the process.'],
    ];
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🎮 Lab'),
      h('p', { class: 'lead' }, 'Every interactive playground in one place. Async Node clicks when you can predict what happens next — so poke these until you can. New here? Read ', h('a', { href: '#/eventloop' }, 'How the event loop works'), ' first.')));
    const jump = h('div', { class: 'cat-filter', style: { justifyContent: 'flex-start' } });
    app.append(jump);
    LAB.forEach(([w, lesson, title, blurb], i) => {
      const l = SD.ndById()[lesson];
      const box = h('div');
      jump.append(h('button', { type: 'button', onclick: () => document.getElementById('lab-' + i).scrollIntoView({ behavior: 'smooth' }) }, title.split(' ')[0], ' ', title.split(' ').slice(1).join(' ')));
      app.append(h('div', { class: 'lab-sec', id: 'lab-' + i },
        h('h2', null, title, l ? h('a', { href: '#/learn/' + lesson }, '→ lesson: ', l.title) : null),
        h('p', { class: 'muted' }, blurb), box));
      SD.ndWidget(box, w);
    });
  };

  // ================= Study plan =================
  SD.pages.plan = (app) => {
    const P = SD.ndPlan;
    const checks = SD.store.get('nd-plan', {});
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🧭 How to learn Node.js'),
      h('p', { class: 'lead' }, P.intro)));
    app.append(section('🔁 The learning loop (do this for every lesson)', h('div', { class: 'nd-loop' }, P.loop.map(([e, t, d], i) =>
      h('div', { class: 'card nd-loop-step' }, h('div', { class: 'nd-loop-n' }, i + 1), h('div', { class: 'big-emoji' }, e), h('b', null, t), h('p', { class: 'small muted' }, d))))));
    app.append(section('🛠️ Set up your practice lab (day 1)', h('div', { class: 'card' }, h('ol', { class: 'plain-list nd-ol' }, P.lab.map((x) => h('li', { html: x }))))));

    const weeks = h('div', { class: 'nd-weeks' });
    P.weeks.forEach((w, i) => {
      const key = 'w' + i;
      const box = h('input', { type: 'checkbox', checked: !!checks[key], onchange: () => { checks[key] = box.checked; SD.store.set('nd-plan', checks); card.classList.toggle('done', box.checked); } });
      const card = h('div', { class: 'card nd-week' + (checks[key] ? ' done' : '') },
        h('div', { class: 'nd-week-head' }, h('label', { class: 'nd-week-check' }, box, h('b', null, w.when)), h('span', { class: 'nd-week-title' }, w.title)),
        h('div', { class: 'nd-week-goal', html: '🎯 ' + w.goal }),
        h('div', { class: 'chain-strip' }, w.lessons.map((id) => { const l = SD.ndById()[id]; return l ? h('a', { class: 'chain-chip' + (SD.ndDone.has(id) ? ' is-done' : ''), href: '#/learn/' + id }, l.e, ' ', l.title.split(/ [—:(]/)[0]) : null; })),
        w.build ? h('div', { class: 'nd-week-build', html: '🔨 <b>Build:</b> ' + w.build }) : null);
      weeks.append(card);
    });
    app.append(section('🗓️ 12-week plan (tick weeks off as you go)', weeks));

    app.append(section('🏗️ Projects that make it stick', h('div', { class: 'grid grid-2' }, P.projects.map(([t, d, skills]) =>
      h('div', { class: 'card' }, h('h3', null, t), h('p', { class: 'small' }, d), h('div', { class: 'kw' }, skills.map((s) => h('span', { class: 'kw-chip' }, s))))))));
    app.append(section('✅ Milestones — you know Node.js when you can…', h('div', { class: 'grid grid-2' }, P.milestones.map(([lvlName, items]) =>
      h('div', { class: 'card' }, h('h3', null, lvlName), h('ul', { class: 'plain-list' }, items.map((x) => h('li', { html: x }))))))));
    app.append(section('💬 Learning tips', h('div', { class: 'card' }, h('ul', { class: 'plain-list' }, P.tips.map((x) => h('li', { html: x }))))));
    app.append(section('📚 The best resources', h('div', { class: 'grid grid-2' }, P.resources.map(([group, items]) =>
      h('div', { class: 'card' }, h('h3', null, group), h('ul', { class: 'plain-list' }, items.map(([t, u, d]) => h('li', null, u ? h('a', { href: u, target: '_blank', rel: 'noopener' }, t, ' ↗') : h('b', null, t), d ? h('span', { class: 'muted small' }, ' — ', d) : null))))))));
  };

  // ================= Feature catalog =================
  SD.pages.features = (app) => {
    const F = SD.ndFeatures;
    const total = F.reduce((a, g) => a + g.items.length, 0);
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🗂️ Everything Node.js ships with'),
      h('p', { class: 'lead' }, `${total} APIs and features in ${F.length} groups. Use this as a map: skim it once to know what exists, then click through to the lesson when you need it.`)));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Filter… e.g. stream, worker, fetch, test, crypto' });
    const body = h('div');
    app.append(h('div', { class: 'card iq-filters' }, search), body);
    function draw() {
      const t = search.value.trim().toLowerCase();
      body.innerHTML = '';
      F.forEach((g) => {
        const items = g.items.filter(([n, d]) => !t || (n + ' ' + d + ' ' + g.group).toLowerCase().includes(t));
        if (!items.length) return;
        body.append(section(`${g.e} ${g.group} · ${items.length}`, h('div', { class: 'card cmp-wrap' }, h('table', { class: 'cmp-table nd-feat' },
          items.map(([n, d, lesson, ver]) => {
            const l = lesson && SD.ndById()[lesson];
            return h('tr', null, h('td', { class: 'nd-feat-name' }, h('b', { html: n }), verChip(ver)), h('td', { html: d }),
              h('td', { class: 'nd-feat-link' }, l ? h('a', { href: '#/learn/' + l.id }, l.e, ' Lesson →') : ''));
          })))));
      });
      if (!body.children.length) body.append(h('p', { class: 'muted' }, 'Nothing matches.'));
    }
    search.addEventListener('input', draw);
    draw();
  };

  // ================= Cheat sheet =================
  SD.pages.cheatsheet = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📄 Node.js cheat sheet'),
      h('p', { class: 'lead' }, 'The commands and snippets you’ll reach for again and again. Click Copy on any block. Use your browser’s Print to save it as a PDF.')));
    const bar = h('div', { class: 'cat-filter no-print', style: { justifyContent: 'flex-start' } });
    const body = h('div', { class: 'nd-cheat' });
    app.append(bar, body);
    let cur = 'all';
    function draw() {
      bar.innerHTML = '';
      bar.append(h('button', { type: 'button', class: cur === 'all' ? '' : 'off', onclick: () => { cur = 'all'; draw(); } }, '✨ All'),
        ...SD.ndCheats.map((g, i) => h('button', { type: 'button', class: cur === i ? '' : 'off', onclick: () => { cur = i; draw(); } }, g.e, ' ', g.group)),
        h('button', { type: 'button', onclick: () => window.print() }, '🖨️ Print / PDF'));
      body.innerHTML = '';
      SD.ndCheats.forEach((g, i) => {
        if (cur !== 'all' && cur !== i) return;
        body.append(h('h2', { class: 'cheat-cat' }, g.e, ' ', g.group),
          h('div', { class: 'nd-cheat-grid' }, g.items.map(([t, code, lang]) => h('div', { class: 'nd-cheat-item' }, h('div', { class: 'nd-cheat-t', html: t }), SD.ndCode(code, lang || 'js')))));
      });
    }
    draw();
  };

  // ================= Glossary =================
  SD.pages.glossary = (app) => {
    const G = SD.ndGlossary || [];
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📖 Node.js glossary'),
      h('p', { class: 'lead' }, `${G.length} terms, each in a sentence or two. Click a lesson link to go deeper.`)));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Look up a term… e.g. microtask, libuv, thenable' });
    const letters = h('div', { class: 'nd-letters' });
    const body = h('div', { class: 'nd-gloss' });
    app.append(h('div', { class: 'card iq-filters' }, search, letters), body);
    const first = (t) => (/[a-z]/i.test(t[0]) ? t[0].toUpperCase() : '#');
    [...new Set(G.map(([t]) => first(t)))].forEach((c) => letters.append(h('a', { href: 'javascript:void 0', onclick: () => { const el = document.getElementById('g-' + c); if (el) el.scrollIntoView({ behavior: 'smooth' }); } }, c)));
    function draw() {
      const t = search.value.trim().toLowerCase();
      body.innerHTML = '';
      let letter = '';
      G.filter(([term, def]) => !t || (term + ' ' + strip(def)).toLowerCase().includes(t)).forEach(([term, def, lesson]) => {
        if (!t && first(term) !== letter) { letter = first(term); body.append(h('h2', { class: 'nd-gloss-letter', id: 'g-' + letter }, letter)); }
        const l = lesson && SD.ndById()[lesson];
        body.append(h('div', { class: 'nd-gloss-item' }, h('dt', null, term), h('dd', null, h('span', { html: def }), l ? h('a', { class: 'small', href: '#/learn/' + l.id }, ' → ', l.title) : null)));
      });
      if (!body.children.length) body.append(h('p', { class: 'muted' }, 'No term matches.'));
    }
    search.addEventListener('input', draw);
    draw();
  };

  // ================= Practice =================
  SD.pages.practice = (app) => {
    const rate = SD.store.get('nd-rate', {});
    const sel = new Set(Object.keys(st()));
    let mode = 'quiz', last = null;
    app.append(h('div', { class: 'page-head', style: { textAlign: 'center' } }, h('h1', null, '🎯 Practice'),
      h('p', { class: 'lead', style: { margin: '0 auto' } }, 'Random questions from every lesson. Questions you miss come back more often. Switch to coding drills to practise writing real Node code.')));
    const modes = SD.kit.pills([['quiz', '🧠 Quiz questions'], ['drill', '🧑‍💻 Coding drills']], mode, (v) => { mode = v; deal(); });
    const filter = h('div', { class: 'cat-filter' });
    Object.keys(st()).forEach((k) => {
      const b = h('button', { type: 'button', 'data-cat': st()[k].color, onclick: () => { if (sel.has(k) && sel.size > 1) sel.delete(k); else sel.add(k); b.classList.toggle('off', !sel.has(k)); deal(); } }, st()[k].emoji, ' ', st()[k].name);
      filter.append(b);
    });
    const box = h('div', { class: 'card recall-big nd-practice' });
    app.append(h('div', { style: { textAlign: 'center', marginBottom: '12px' } }, modes), filter, h('div', { class: 'recall-card' }, box));
    const pool = () => SD.nd.filter((l) => sel.has(l.stage)).flatMap((l) =>
      (mode === 'quiz' ? l.quiz || [] : l.tryit || []).map((x, i) => ({ l, x, key: `${mode}:${l.id}:${i}` })));
    const weight = (it) => ({ 0: 3, 1: 0.5 }[rate[it.key]] ?? 1.5);
    function pick() {
      const p = pool().filter((it) => it.key !== last);
      if (!p.length) return null;
      let r = Math.random() * p.reduce((a, it) => a + weight(it), 0);
      return p.find((it) => (r -= weight(it)) <= 0) || p[0];
    }
    function deal() {
      const it = pick();
      box.innerHTML = '';
      if (!it) { box.append(h('p', { class: 'muted' }, 'No questions yet.')); return; }
      last = it.key;
      const head = h('div', { class: 'kind' }, st()[it.l.stage].emoji, ' ', h('a', { href: '#/learn/' + it.l.id }, it.l.title));
      const nextBtn = h('button', { class: 'btn primary', type: 'button', onclick: deal }, 'Next question →');
      if (mode === 'quiz') {
        const q = SD.ndShuffle(it.x);
        const why = h('div', { class: 'nd-q-why' });
        const opts = h('div', { class: 'nd-q-opts' });
        q.opts.forEach((o, k) => opts.append(h('button', { type: 'button', class: 'nd-q-opt', html: o, onclick: () => {
          if (opts.dataset.done) return;
          opts.dataset.done = '1';
          rate[it.key] = k === q.a ? 1 : 0; SD.store.set('nd-rate', rate);
          [...opts.children].forEach((b, j) => { b.classList.toggle('right', j === q.a); b.classList.toggle('wrong', j === k && k !== q.a); });
          why.innerHTML = (k === q.a ? '✅ ' : '❌ ') + (q.why || '');
          why.append(h('div', { style: { marginTop: '12px' } }, nextBtn));
        } })));
        box.append(head, h('div', { class: 'prompt', html: q.q }), opts, why);
      } else {
        const t = it.x;
        const actions = h('div', { class: 'recall-actions' });
        const sol = h('div');
        actions.append(h('button', { class: 'btn primary', type: 'button', onclick: () => {
          sol.append(SD.ndCode(t.sol || '// no solution', t.lang || 'js'));
          actions.innerHTML = '';
          [['😅 Couldn’t', 0], ['😎 Got it', 1]].forEach(([l, v]) => actions.append(h('button', { class: 'btn big ' + (v ? 'good' : 'bad'), type: 'button', onclick: () => { rate[it.key] = v; SD.store.set('nd-rate', rate); deal(); } }, l)));
        } }, 'Show solution'), h('button', { class: 'btn', type: 'button', onclick: deal }, 'Skip ↻'));
        box.append(head, h('div', { class: 'prompt nd-drill', html: t.task }), t.hint ? h('details', { class: 'nd-hint' }, h('summary', null, '💭 Hint'), h('p', { html: t.hint })) : null, sol, actions);
      }
    }
    deal();
  };
})(window.SD);
