// AI Agents pages: roadmap, lesson, stage, study plan, the loop explainer, lab, cheat sheet, glossary, practice.
(function (SD) {
  'use strict';
  const { h } = SD;
  const st = () => SD.agStages;
  const strip = (html) => String(html || '').replace(/<[^>]+>/g, '');
  const section = (title, ...kids) => h('div', { class: 'section' }, h('div', { class: 'section-title' }, title), ...kids);
  const lvl = (n) => h('span', { class: 'lvl lvl-' + n, title: SD.agLevels[n] }, '●'.repeat(n) + '○'.repeat(3 - n), ' ', SD.agLevels[n]);
  const stageChip = (k) => h('a', { class: 'cat-chip', href: '#/stage/' + k, 'data-cat': st()[k].color }, st()[k].emoji, ' ', st()[k].name);
  const stageLessons = (k) => SD.agStageLessons(k);
  const stageDone = (k) => stageLessons(k).filter((l) => SD.agDone.has(l.id)).length;
  const hasToy = (l) => !!(l.widget || (l.sections || []).some((s) => s.widget));

  const lessonCard = (l) => h('a', { class: 'iq-card nd-card' + (SD.agDone.has(l.id) ? ' done' : ''), href: '#/learn/' + l.id, 'data-cat': st()[l.stage].color },
    h('div', { class: 'iq-card-top' }, h('span', { class: 'nd-card-e' }, l.e), lvl(l.level), hasToy(l) ? h('span', { class: 'toy', title: 'Has an interactive playground' }, '🎮') : null,
      SD.agDone.has(l.id) ? h('span', { class: 'tick' }, '✓') : null),
    h('div', { class: 'iq-q' }, l.title),
    h('div', { class: 'iq-prev' }, strip(l.one)));

  // ================= Guided lessons (js/guide.js) =================
  SD.guide.setup({
    site: 'ag', homeHref: '#/', href: (id) => '#/learn/' + id, core: SD.agCore,
    done: { has: (id) => SD.agDone.has(id), set: (id) => SD.agDone.toggle(id) },
    code: (c, lang) => SD.agCode(c, lang),
    play: (box, v) => SD.agWidget(box, { id: v.id, opts: v.opts }),
  });
  SD.pages.review = SD.guide.review;

  // ================= Home: the next step and the core path =================
  SD.pages.home = (app) => SD.guide.home(app, {
    title: 'Learn AI agents, <em>one small step at a time</em>.',
    lead: 'Short lessons, one idea per screen, a question after each idea. You build one agent for a small lamp shop and run the code here in the page. No account or API key needed.',
    moreLabel: `Show everything: all ${SD.ag.length} lessons, the lab, checklists and more`,
    moreNote: 'You don’t need this to learn the basics. Use it later, when you look for something.',
    more: everything,
  });

  // ================= The full roadmap (behind the button on Home) =================
  function everything(app) {
    const total = SD.ag.length, done = SD.agDone.count();
    const toys = SD.ag.filter(hasToy).length;
    app.append(h('div', { class: 'section' }, h('h2', null, 'Everything'),
      h('p', { class: 'muted' }, `${total} lessons in ${Object.keys(st()).length} stages and ${toys} playgrounds. ${done} lessons done.`)));

    app.append(h('div', { class: 'mode-cards' },
      [['#/loop', '🔁', 'The agent loop, animated', 'Watch a real run step by step: goal → model → tool → result → model → answer. Then break it.'],
        ['#/motions', '🎬', 'Motions', 'Sixteen animated stories: one run start to finish, inside a tool call, errors, stop conditions, the gate, egress, injection, sub-agents, production, MCP, streaming, LangGraph, evals, the cache.'],
        ['#/plan', '🧭', 'Study plan', '11-week plan, three first projects, milestones, what to build each week.'],
        ['#/capstone', '🏗️', 'Capstone: your own harness', 'Nine milestones from the loop to shipped-at-work, each with a “done when” list.'],
        ['#/checklists', '☑️', 'Every checklist', 'Harness, sandbox, egress, guardrails, tools, deploy — one page, ticks saved, printable.'],
        ['#/lab', '🎮', 'Lab', 'Every playground on one page: budgets, context bloat, permission gates, sandbox flags, egress tests, prompt injection.'],
        ['#/cheatsheet', '📄', 'Cheat sheet', 'The loop, tool schema, Docker sandbox flags, egress tests, LangChain and MCP snippets.'],
        ['#/practice', '🎯', 'Practice', 'Random quiz questions and build drills from every lesson.'],
        ['#/recall', '🧠', 'Recall', 'Spaced-repetition cards: every lesson’s “remember this” line and every glossary term.'],
        ['#/glossary', '📖', 'Glossary', 'Harness, tool_use, compaction, egress, MCP, checkpointer… one line each.']]
        .map(([href, e, t, p]) => h('a', { class: 'mode-card', href }, h('div', { class: 'big-emoji' }, e), h('h3', null, t), h('p', null, p)))));

    const f = Object.assign({ text: '', level: 0, todo: false }, SD.store.get('ag-filter', {}));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Search lessons… e.g. tool calling, sandbox, egress, LangChain, MCP, evals', value: f.text });
    const lv = SD.kit.pills([['0', 'All levels'], ['1', '● Beginner'], ['2', '●● Intermediate'], ['3', '●●● Advanced']], String(f.level), (v) => { f.level = +v; draw(); });
    const todo = SD.kit.toggle('Only not done', (v) => { f.todo = v; draw(); }, f.todo);
    const list = h('div');
    app.append(h('div', { class: 'card iq-filters' }, search, h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' } }, lv, todo)), list);
    function draw() {
      SD.store.set('ag-filter', f);
      const t = f.text.trim().toLowerCase();
      list.innerHTML = '';
      let shown = 0;
      Object.keys(st()).forEach((k, i) => {
        const ls = stageLessons(k).filter((l) => (!f.level || l.level === f.level) && (!f.todo || !SD.agDone.has(l.id)) &&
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
      if (!shown) list.append(h('p', { class: 'muted' }, SD.ag.length ? 'No lessons match. Try another word.' : 'Lessons are loading…'));
    }
    search.addEventListener('input', () => { f.text = search.value; draw(); });
    draw();
  }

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
      road.append(h('div', { class: 'road-stop' + (SD.agDone.has(l.id) ? ' done' : '') },
        h('div', { class: 'road-num' }, l.e),
        h('a', { class: 'road-card', href: '#/learn/' + l.id },
          h('h3', null, `${n + 1}. ${l.title}`, lvl(l.level), hasToy(l) ? h('span', { class: 'toy' }, '🎮') : null),
          h('p', null, strip(l.one)))));
      if (n < arr.length - 1) road.append(h('div', { class: 'road-why' }, h('div', { class: 'line' }), h('div')));
    });
    wrap.append(road, h('div', { class: 'lesson-nav' },
      i > 0 ? h('a', { class: 'road-card', href: '#/stage/' + keys[i - 1] }, h('div', { class: 'muted small' }, '← Previous stage'), h('b', null, st()[keys[i - 1]].emoji, ' ', st()[keys[i - 1]].name)) : h('span'),
      i < keys.length - 1 ? h('a', { class: 'road-card next', href: '#/stage/' + keys[i + 1] }, h('div', { class: 'muted small' }, 'Next stage →'), h('b', null, st()[keys[i + 1]].emoji, ' ', st()[keys[i + 1]].name)) : h('span')));
  };

  // ================= One lesson =================
  SD.pages.learn = (app, id) => {
    const L = SD.agById()[id];
    if (!L) { location.hash = '#/'; return; }
    const order = SD.agOrdered();
    const idx = order.indexOf(L), prev = order[idx - 1], next = order[idx + 1];
    const inStage = stageLessons(L.stage);
    const guide = SD.guide.data[id], place = guide && SD.guide.place(id);
    const wrap = h('div', { 'data-cat': st()[L.stage].color, class: 'nd-lesson' });
    app.append(wrap);

    if (guide) {
      wrap.className = 'gd-page';
      wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/' }, '← All lessons'),
        h('span', { class: 'muted small' }, (place ? `Lesson ${place.n} of ${place.of} · ` : '') + `about ${guide.mins} minutes`)),
        h('h1', { class: 'gd-title' }, guide.title));
      SD.guide.render(wrap, id);
      SD.guide.reference(wrap, (box) => { box.classList.add('nd-lesson'); notes(box); });
      return;
    }
    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/' }, '← Roadmap'), stageChip(L.stage),
      h('span', { class: 'muted small' }, `Lesson ${inStage.indexOf(L) + 1} of ${inStage.length}`), lvl(L.level)),
      h('div', { class: 'lesson-head', style: { marginTop: '10px' } }, h('div', { class: 'lesson-emoji' }, L.e),
        h('div', { style: { minWidth: 0 } }, h('h1', null, L.title), h('p', { class: 'one-line', html: L.one }))));
    wrap.append(h('div', { class: 'gd-lookup' }, '📚 This is a longer page for looking things up. New to agents? Start with the ', h('a', { href: '#/' }, 'core path'), ' first.'));
    notes(wrap);

    // The full notes: shown directly for look-up lessons, and inside "Full notes" for guided ones.
    function notes(wrap) {

    const toc = [];
    const anchor = (name) => { const a = 'sec-' + toc.length; toc.push([a, name]); return a; };
    const tocBox = h('nav', { class: 'nd-toc' });
    wrap.append(tocBox);

    if (L.why) wrap.append(h('div', { class: 'card say-first' }, h('div', { class: 'r-label' }, '💡 Why you should care'), h('p', { html: L.why })));
    if (L.remember) wrap.append(h('div', { class: 'ag-remember' }, h('span', { class: 'r-label' }, '📌 Remember'), h('p', { html: L.remember })));
    if (L.analogy) wrap.append(section('🖼️ Picture it', h('div', { class: 'card analogy' }, h('div', { class: 'a-emoji' }, L.analogy.e), h('p', { html: L.analogy.t }))));

    (L.sections || []).forEach((s, n) => {
      const card = h('div', { class: 'card nd-sec', id: anchor(s.h) },
        h('h2', null, h('span', { class: 'nd-sec-n' }, n + 1), s.h),
        s.p ? h('div', { class: 'nd-prose', html: s.p }) : null,
        s.code ? SD.agCode(s.code, s.lang || 'py', s.out) : null,
        s.code2 ? SD.agCode(s.code2, s.lang2 || s.lang || 'py', s.out2) : null,
        s.tip ? h('div', { class: 'nd-tip', html: s.tip }) : null);
      if (s.widget) { const box = h('div', { class: 'ag-sec-widget' }); card.append(box); SD.agWidget(box, s.widget); }
      wrap.append(card);
    });

    if (L.widget) { const box = h('div', { id: anchor('🎮 Playground') }); wrap.append(section('🎮 Playground — play with it', box)); SD.agWidget(box, L.widget); }

    if (L.gotchas && L.gotchas.length) wrap.append(h('div', { class: 'section', id: anchor('🚩 Gotchas') }, h('div', { class: 'section-title' }, '🚩 Gotchas & common mistakes'),
      h('div', { class: 'card catch' }, SD.guide.shortList(L.gotchas, 3))));

    if (L.tryit && L.tryit.length) wrap.append(h('div', { class: 'section', id: anchor('🧑‍💻 Try it') }, h('div', { class: 'section-title' }, '🧑‍💻 Try it yourself (open your editor and terminal)'),
      h('div', { class: 'followups' }, L.tryit.map((t, n) => h('div', { class: 'card nd-try' },
        h('div', { class: 'nd-try-task' }, h('b', null, `Exercise ${n + 1}. `), h('span', { html: t.task })),
        t.hint ? h('details', { class: 'nd-hint' }, h('summary', null, '💭 Hint'), h('p', { html: t.hint })) : null,
        t.sol ? h('details', { class: 'nd-sol' }, h('summary', null, '✅ Show solution'), SD.agCode(t.sol, t.lang || 'py')) : null)))));

    if (L.lab) { const box = h('div', { id: anchor('🧪 Lab') }); wrap.append(section('🧪 Hands-on lab (tick the steps as you go)', box)); SD.agLabBox(box, L); }

    if (L.quiz && L.quiz.length) {
      const q = h('div', { class: 'card' });
      wrap.append(h('div', { class: 'section', id: anchor('🧠 Quiz') }, h('div', { class: 'section-title' }, '🧠 Check yourself'), q));
      SD.agQuiz(q, L.quiz, (score, n) => { if (score === n && !SD.agDone.has(L.id)) { SD.agDone.toggle(L.id); paint(); } });
    }

    if (L.keywords && L.keywords.length) wrap.append(section('🏷️ Words you should now know', h('div', { class: 'kw' }, L.keywords.map((k) => h('span', { class: 'kw-chip' }, k)))));
    if (L.docs && L.docs.length) wrap.append(section('📘 Go deeper', h('div', { class: 'card' }, h('ul', { class: 'plain-list' },
      L.docs.map(([t, u]) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener' }, t, ' ↗')))))));
    const rel = (L.related || []).map((r) => SD.agById()[r]).filter(Boolean);
    if (rel.length) wrap.append(section('🔗 Related lessons', h('div', { class: 'iq-grid' }, rel.map(lessonCard))));

    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    function paint() { const d = SD.agDone.has(L.id); btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Done' : 'Mark lesson as done ✓'; }
    btn.addEventListener('click', () => { SD.agDone.toggle(L.id); paint(); });
    paint();
    if (!guide) wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Did the exercises work for you, and can you explain this to a teammate?'), btn));
    if (!guide) wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/learn/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.e, ' ', prev.title)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/learn/' + next.id }, h('div', { class: 'muted small' }, next.stage !== L.stage ? `Next stage: ${st()[next.stage].name} →` : 'Next →'), h('b', null, next.e, ' ', next.title))
        : h('a', { class: 'road-card next', href: '#/' }, h('div', { class: 'muted small' }, 'You finished the path 🎉'), h('b', null, 'Back to the roadmap'))));

    if (toc.length > 2) {
      tocBox.append(h('span', { class: 'muted small' }, 'On this page:'), ...toc.map(([a, name]) => h('a', { href: 'javascript:void 0', onclick: () => document.getElementById(a).scrollIntoView({ behavior: 'smooth', block: 'start' }) }, strip(name))));
    }
    }
  };
  SD.pages.l = SD.pages.learn; // alias used by the shared decision-tree widget

  // ================= The loop explainer =================
  SD.pages.loop = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🔁 The agent loop, animated'),
      h('p', { class: 'lead' }, 'Strip the marketing away and every agent is this: the model reads the conversation, either asks for a tool or answers; the harness runs the tool and appends the result; repeat. Watch one run, then break it on purpose.')));
    const box1 = h('div');
    app.append(section('1 · A healthy run', box1));
    SD.agWidget(box1, { id: 'loop-sim', try: 'press <b>▶ Run</b> and watch the message list grow on the right. Then switch the scenario to see a tool error, a loop, and a step cap.' });
    const box2 = h('div');
    app.append(section('2 · Model vs harness — who does what', box2));
    SD.agWidget(box2, 'harness-anatomy');
    const box3 = h('div');
    app.append(section('3 · Prompt, workflow or agent?', box3));
    SD.agWidget(box3, 'tier-decide');
    app.append(section('More motions', h('div', { class: 'card' }, h('p', null, 'Seven more animated stories — inside a tool call, the context window, injection, sub-agents, production, MCP, streaming — on the ', h('a', { href: '#/motions' }, '🎬 Motions page'), '.'))));
    app.append(section('Next', h('div', { class: 'card' }, h('p', null, 'Now build it: ', h('a', { href: '#/learn/loop-by-hand' }, 'The loop, by hand'), ' is the first lesson of the harness stage.'))));
  };

  // ================= Lab =================
  SD.pages.lab = (app) => {
    const LAB = SD.agLab || [];
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🎮 Lab'),
      h('p', { class: 'lead' }, 'Every interactive playground in one place. Agents click when you can predict what the harness will do next — so poke these until you can. New here? Read ', h('a', { href: '#/loop' }, 'the loop'), ' first.')));
    const jump = h('div', { class: 'cat-filter', style: { justifyContent: 'flex-start' } });
    app.append(jump);
    LAB.forEach(([w, lesson, title, blurb], i) => {
      const l = SD.agById()[lesson];
      const box = h('div');
      jump.append(h('button', { type: 'button', onclick: () => document.getElementById('lab-' + i).scrollIntoView({ behavior: 'smooth' }) }, title));
      app.append(h('div', { class: 'lab-sec', id: 'lab-' + i },
        h('h2', null, title, l ? h('a', { href: '#/learn/' + lesson }, '→ lesson: ', l.title) : null),
        h('p', { class: 'muted' }, blurb), box));
      SD.agWidget(box, w);
    });
  };

  // ================= Study plan =================
  SD.pages.plan = (app) => {
    const P = SD.agPlan;
    const checks = SD.store.get('ag-plan', {});
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🧭 How to learn agents'),
      h('p', { class: 'lead' }, P.intro)));
    app.append(section('🔁 The learning loop (do this for every lesson)', h('div', { class: 'nd-loop' }, P.loop.map(([e, t, d], i) =>
      h('div', { class: 'card nd-loop-step' }, h('div', { class: 'nd-loop-n' }, i + 1), h('div', { class: 'big-emoji' }, e), h('b', null, t), h('p', { class: 'small muted' }, d))))));
    app.append(section('🛠️ Set up your lab (day 1)', h('div', { class: 'card' }, h('ol', { class: 'plain-list nd-ol' }, P.lab.map((x) => h('li', { html: x }))))));

    const weeks = h('div', { class: 'nd-weeks' });
    P.weeks.forEach((w, i) => {
      const key = 'w' + i;
      const box = h('input', { type: 'checkbox', checked: !!checks[key], onchange: () => { checks[key] = box.checked; SD.store.set('ag-plan', checks); card.classList.toggle('done', box.checked); } });
      const card = h('div', { class: 'card nd-week' + (checks[key] ? ' done' : '') },
        h('div', { class: 'nd-week-head' }, h('label', { class: 'nd-week-check' }, box, h('b', null, w.when)), h('span', { class: 'nd-week-title' }, w.title)),
        h('div', { class: 'nd-week-goal', html: '🎯 ' + w.goal }),
        h('div', { class: 'chain-strip' }, w.lessons.map((id) => { const l = SD.agById()[id]; return l ? h('a', { class: 'chain-chip' + (SD.agDone.has(id) ? ' is-done' : ''), href: '#/learn/' + id }, l.e, ' ', l.title.split(/ [—:(]/)[0]) : null; })),
        w.build ? h('div', { class: 'nd-week-build', html: '🔨 <b>Build:</b> ' + w.build }) : null);
      weeks.append(card);
    });
    app.append(section(`🗓️ ${P.weeks.length}-week plan (tick weeks off as you go)`, weeks));
    app.append(section('🏗️ Projects that make it stick (in this order)', h('div', { class: 'grid grid-2' }, P.projects.map(([t, d, skills]) =>
      h('div', { class: 'card' }, h('h3', null, t), h('p', { class: 'small' }, d), h('div', { class: 'kw' }, skills.map((s) => h('span', { class: 'kw-chip' }, s))))))));
    app.append(section('✅ Milestones — you know agents when you can…', h('div', { class: 'grid grid-2' }, P.milestones.map(([lvlName, items]) =>
      h('div', { class: 'card' }, h('h3', null, lvlName), h('ul', { class: 'plain-list' }, items.map((x) => h('li', { html: x }))))))));
    app.append(section('💬 Learning tips', h('div', { class: 'card' }, h('ul', { class: 'plain-list' }, P.tips.map((x) => h('li', { html: x }))))));
    app.append(section('📚 The best resources', h('div', { class: 'grid grid-2' }, P.resources.map(([group, items]) =>
      h('div', { class: 'card' }, h('h3', null, group), h('ul', { class: 'plain-list' }, items.map(([t, u, d]) => h('li', null, u ? h('a', { href: u, target: '_blank', rel: 'noopener' }, t, ' ↗') : h('b', null, t), d ? h('span', { class: 'muted small' }, ' — ', d) : null))))))));
  };

  // ================= Motions =================
  SD.pages.motions = (app, which) => {
    const S = SD.agScenes || [];
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🎬 Motions: how it works, animated'),
      h('p', { class: 'lead' }, 'Step-by-step stories. Boxes are the parts, flying packets are the calls between them, and every step has one sentence saying what just happened. Play one, then read the lesson it comes from.')));
    const jump = h('div', { class: 'cat-filter', style: { justifyContent: 'flex-start' } });
    app.append(jump);
    S.forEach((sc, i) => {
      jump.append(h('button', { type: 'button', onclick: () => document.getElementById('mo-' + sc.id).scrollIntoView({ behavior: 'smooth' }) }, sc.e, ' ', sc.title));
      const box = h('div', { class: 'card sim' });
      const l = SD.agById()[sc.lesson];
      app.append(h('div', { class: 'lab-sec', id: 'mo-' + sc.id }, h('h2', null, sc.e, ' ', sc.title, l ? h('a', { href: '#/learn/' + l.id }, '→ lesson: ', l.title) : null), box));
      SD.agMotion(box, sc);
    });
    if (which) { const el = document.getElementById('mo-' + which); if (el) SD.after(() => el.scrollIntoView({ behavior: 'smooth' }), 100); }
  };

  // ================= Checklists =================
  SD.pages.checklists = (app) => {
    const ticks = SD.store.get('ag-checks', {});
    const groups = SD.agChecklists || [];
    const total = groups.reduce((a, g) => a + g.items.length, 0);
    const doneCount = () => groups.reduce((a, g) => a + g.items.filter((_, i) => ticks[g.id + ':' + i]).length, 0);
    const pill = h('span', { class: 'muted small' });
    const bar = h('div', { class: 'nd-bar' }, h('i'));
    const paint = () => { const d = doneCount(); pill.textContent = `${d} of ${total} ticked`; bar.firstChild.style.width = (100 * d / total) + '%'; };
    app.append(h('div', { class: 'page-head' }, h('h1', null, '☑️ Every checklist'),
      h('p', { class: 'lead' }, 'The checklists from all the lessons on one page. Tick what is true for the agent you are building; it is saved in this browser. Print it before a review.'),
      h('div', { class: 'nd-progress' }, bar, pill)));
    const jump = h('div', { class: 'cat-filter no-print', style: { justifyContent: 'flex-start' } });
    jump.append(...groups.map((g, i) => h('button', { type: 'button', onclick: () => document.getElementById('ck-' + g.id).scrollIntoView({ behavior: 'smooth' }) }, g.e, ' ', g.name.split(' (')[0])), h('button', { type: 'button', onclick: () => window.print() }, '🖨️ Print / PDF'),
      h('button', { type: 'button', onclick: () => { if (confirm('Clear every tick on this page?')) { Object.keys(ticks).forEach((k) => delete ticks[k]); SD.store.set('ag-checks', ticks); SD.render(); } } }, '↺ Clear all'));
    app.append(jump);
    groups.forEach((g) => {
      const L = SD.agById()[g.lesson];
      const list = h('ol', { class: 'lab-steps' }, g.items.map((it, i) => {
        const key = g.id + ':' + i;
        const cb = h('input', { type: 'checkbox', checked: !!ticks[key] });
        const li = h('li', { class: ticks[key] ? 'ticked' : '' }, h('label', null, cb, h('span', { html: it })));
        cb.addEventListener('change', () => { if (cb.checked) ticks[key] = 1; else delete ticks[key]; li.classList.toggle('ticked', cb.checked); SD.store.set('ag-checks', ticks); paint(); });
        return li;
      }));
      app.append(h('div', { class: 'section', id: 'ck-' + g.id }, h('div', { class: 'section-title' }, g.e, ' ', g.name, L ? h('a', { class: 'small', href: '#/learn/' + L.id, style: { marginLeft: '10px', fontWeight: 500 } }, '→ ', L.title) : null), h('div', { class: 'card lab' }, list)));
    });
    paint();
  };

  // ================= Capstone =================
  SD.pages.capstone = (app) => {
    const P = SD.agCapstone;
    const st8 = SD.store.get('ag-capstone', {});
    const n = P.milestones.length, doneN = () => P.milestones.filter((_, i) => st8['m' + i]).length;
    const bar = h('div', { class: 'nd-bar' }, h('i'));
    const pill = h('span', { class: 'muted small' });
    const paint = () => { bar.firstChild.style.width = (100 * doneN() / n) + '%'; pill.textContent = `${doneN()} of ${n} milestones`; };
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🏗️ Capstone: build your own harness'), h('p', { class: 'lead' }, P.intro), h('div', { class: 'nd-progress' }, bar, pill)));
    const road = h('div', { class: 'road section' });
    P.milestones.forEach((m, i) => {
      const key = 'm' + i;
      const cb = h('input', { type: 'checkbox', checked: !!st8[key] });
      const card = h('div', { class: 'road-card ag-cap' + (st8[key] ? ' done' : '') },
        h('h3', null, h('label', { class: 'nd-week-check' }, cb, h('span', null, `${i + 1}. ${m.title}`))),
        h('div', { class: 'chain-strip', style: { margin: '6px 0 10px' } }, m.lessons.map((id) => { const l = SD.agById()[id]; return l ? h('a', { class: 'chain-chip' + (SD.agDone.has(id) ? ' is-done' : ''), href: '#/learn/' + id }, l.e, ' ', l.title.split(/ [—:(]/)[0]) : null; })),
        h('div', { class: 'small muted', style: { marginBottom: '4px' } }, 'Done when:'),
        h('ul', { class: 'plain-list' }, m.done.map((d) => h('li', { html: d }))));
      cb.addEventListener('change', () => { if (cb.checked) st8[key] = Date.now(); else delete st8[key]; SD.store.set('ag-capstone', st8); card.classList.toggle('done', cb.checked); paint(); });
      road.append(h('div', { class: 'road-stop' + (st8[key] ? ' done' : '') }, h('div', { class: 'road-num' }, m.e), card));
      if (i < n - 1) road.append(h('div', { class: 'road-why' }, h('div', { class: 'line' }), h('div')));
    });
    app.append(road, section('When you are done', h('div', { class: 'card' }, h('p', null, 'Compare your harness with the ', h('a', { href: '#/learn/claude-code-harness' }, 'Claude Code case study'), ': which components did you build the same way, and which did you skip? Then tick the full ', h('a', { href: '#/checklists' }, 'checklists page'), ' before the agent touches anything real.'))));
    paint();
  };

  // ================= Cheat sheet =================
  SD.pages.cheatsheet = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📄 Agents cheat sheet'),
      h('p', { class: 'lead' }, 'The snippets you’ll reach for again and again: the loop, a tool schema, sandbox flags, egress tests, LangChain and MCP. Click Copy on any block; use Print to save a PDF.')));
    const bar = h('div', { class: 'cat-filter no-print', style: { justifyContent: 'flex-start' } });
    const body = h('div', { class: 'nd-cheat' });
    app.append(bar, body);
    let cur = 'all';
    function draw() {
      bar.innerHTML = '';
      bar.append(h('button', { type: 'button', class: cur === 'all' ? '' : 'off', onclick: () => { cur = 'all'; draw(); } }, '✨ All'),
        ...SD.agCheats.map((g, i) => h('button', { type: 'button', class: cur === i ? '' : 'off', onclick: () => { cur = i; draw(); } }, g.e, ' ', g.group)),
        h('button', { type: 'button', onclick: () => window.print() }, '🖨️ Print / PDF'));
      body.innerHTML = '';
      SD.agCheats.forEach((g, i) => {
        if (cur !== 'all' && cur !== i) return;
        body.append(h('h2', { class: 'cheat-cat' }, g.e, ' ', g.group),
          h('div', { class: 'nd-cheat-grid' }, g.items.map(([t, code, lang]) => h('div', { class: 'nd-cheat-item' }, h('div', { class: 'nd-cheat-t', html: t }), SD.agCode(code, lang || 'py')))));
      });
    }
    draw();
  };

  // ================= Glossary =================
  SD.pages.glossary = (app) => {
    const G = SD.agGlossary || [];
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📖 Agents glossary'),
      h('p', { class: 'lead' }, `${G.length} terms, each in a sentence or two. Click a lesson link to go deeper.`)));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Look up a term… e.g. harness, compaction, egress, MCP' });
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
        const l = lesson && SD.agById()[lesson];
        body.append(h('div', { class: 'nd-gloss-item' }, h('dt', null, term), h('dd', null, h('span', { html: def }), l ? h('a', { class: 'small', href: '#/learn/' + l.id }, ' → ', l.title) : null)));
      });
      if (!body.children.length) body.append(h('p', { class: 'muted' }, 'No term matches.'));
    }
    search.addEventListener('input', draw);
    draw();
  };

  // ================= Practice =================
  SD.pages.practice = (app) => {
    const rate = SD.store.get('ag-rate', {});
    const sel = new Set(Object.keys(st()));
    let mode = 'quiz', last = null;
    app.append(h('div', { class: 'page-head', style: { textAlign: 'center' } }, h('h1', null, '🎯 Practice'),
      h('p', { class: 'lead', style: { margin: '0 auto' } }, 'Random questions from every lesson. Questions you miss come back more often. Switch to build drills to practise writing real harness code.')));
    const modes = SD.kit.pills([['quiz', '🧠 Quiz questions'], ['drill', '🧑‍💻 Build drills']], mode, (v) => { mode = v; deal(); });
    const filter = h('div', { class: 'cat-filter' });
    Object.keys(st()).forEach((k) => {
      const b = h('button', { type: 'button', 'data-cat': st()[k].color, onclick: () => { if (sel.has(k) && sel.size > 1) sel.delete(k); else sel.add(k); b.classList.toggle('off', !sel.has(k)); deal(); } }, st()[k].emoji, ' ', st()[k].name);
      filter.append(b);
    });
    const box = h('div', { class: 'card recall-big nd-practice' });
    app.append(h('div', { style: { textAlign: 'center', marginBottom: '12px' } }, modes), filter, h('div', { class: 'recall-card' }, box));
    const pool = () => SD.ag.filter((l) => sel.has(l.stage)).flatMap((l) =>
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
        const q = SD.agShuffle(it.x);
        const why = h('div', { class: 'nd-q-why' });
        const opts = h('div', { class: 'nd-q-opts' });
        q.opts.forEach((o, k) => opts.append(h('button', { type: 'button', class: 'nd-q-opt', html: o, onclick: () => {
          if (opts.dataset.done) return;
          opts.dataset.done = '1';
          rate[it.key] = k === q.a ? 1 : 0; SD.store.set('ag-rate', rate);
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
          sol.append(SD.agCode(t.sol || '# no solution', t.lang || 'py'));
          actions.innerHTML = '';
          [['😅 Couldn’t', 0], ['😎 Got it', 1]].forEach(([l, v]) => actions.append(h('button', { class: 'btn big ' + (v ? 'good' : 'bad'), type: 'button', onclick: () => { rate[it.key] = v; SD.store.set('ag-rate', rate); deal(); } }, l)));
        } }, 'Show solution'), h('button', { class: 'btn', type: 'button', onclick: deal }, 'Skip ↻'));
        box.append(head, h('div', { class: 'prompt nd-drill', html: t.task }), t.hint ? h('details', { class: 'nd-hint' }, h('summary', null, '💭 Hint'), h('p', { html: t.hint })) : null, sol, actions);
      }
    }
    deal();
  };
})(window.SD);
