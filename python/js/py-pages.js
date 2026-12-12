// Python pages: roadmap, stage, lesson, playground, cheat sheet, glossary, practice.
(function (SD) {
  'use strict';
  const { h } = SD;
  const st = () => SD.pyStages;
  const strip = (html) => String(html || '').replace(/<[^>]+>/g, '');
  const section = (title, ...kids) => h('div', { class: 'section' }, h('div', { class: 'section-title' }, title), ...kids);
  const lvl = (n) => h('span', { class: 'lvl lvl-' + n, title: SD.pyLevels[n] }, '●'.repeat(n) + '○'.repeat(3 - n), ' ', SD.pyLevels[n]);
  const stageChip = (k) => h('a', { class: 'cat-chip', href: '#/stage/' + k, 'data-cat': st()[k].color }, st()[k].emoji, ' ', st()[k].name);
  const stageLessons = (k) => SD.pyStageLessons(k);
  const stageDone = (k) => stageLessons(k).filter((l) => SD.pyDone.has(l.id)).length;
  const hasToy = (l) => !!(l.widget || (l.sections || []).some((s) => s.widget));

  const lessonCard = (l) => h('a', { class: 'iq-card nd-card' + (SD.pyDone.has(l.id) ? ' done' : ''), href: '#/learn/' + l.id, 'data-cat': st()[l.stage].color },
    h('div', { class: 'iq-card-top' }, h('span', { class: 'nd-card-e' }, l.e), lvl(l.level), hasToy(l) ? h('span', { class: 'toy', title: 'Has an interactive playground' }, '🎮') : null,
      SD.pyDone.has(l.id) ? h('span', { class: 'tick' }, '✓') : null),
    h('div', { class: 'iq-q' }, l.title),
    h('div', { class: 'iq-prev' }, strip(l.one)));

  // ================= Home: the roadmap =================
  // "📌 N rule cards due" — only once the learner has finished a lesson
  const dueBox = () => {
    if (!SD.pyRuleDeck || !SD.pyDone.count()) return null;
    const due = SD.pyRuleDeck(Object.keys(st())).cards.filter((c) => c.due).length;
    const link = h('a', { class: 'card py-due', href: '#/practice/rules' }, due
      ? [h('b', null, `📌 ${due} rule card${due === 1 ? '' : 's'} due today`), h('span', { class: 'muted small' }, ' · 2-minute review before the next lesson →')]
      : [h('b', null, '📌 Rule cards: all caught up ✓'), h('span', { class: 'muted small' }, ' · come back tomorrow')]);
    const weak = SD.pyRuleWeakest ? SD.pyRuleWeakest(3) : [];
    if (!weak.length) return link;
    return [link, h('div', { class: 'py-due-weak small' }, h('span', { class: 'muted' }, 'Review first: '),
      weak.map((w) => h('a', { class: 'tag', href: '#/practice/rules:' + w.l.id, title: `${w.weak} weak · ${w.due} due · ${w.cards} cards` },
        w.weak ? '🔴 ' : '🟠 ', w.l.title.split(':')[0], h('span', { class: 'muted' }, w.weak ? ` · ${w.weak} weak` : ` · ${w.due} due`))))];
  };
  // "☀️ Today's 5 minutes" — shown once the learner has finished a few lessons (needs questions to mix)
  const dailyBox = () => {
    if (SD.pyDone.count() < 3 || !SD.pyDailyInfo) return null;
    const d = SD.pyDailyInfo();
    return h('a', { class: 'card py-due', href: '#/practice/daily' }, d.today
      ? [h('b', null, `☀️ Today’s 5 minutes: done ✓ (${d.today.right}/${d.today.total})`), h('span', { class: 'muted small' }, d.streak > 1 ? ` · 🔥 ${d.streak} days in a row` : ' · see you tomorrow')]
      : [h('b', null, '☀️ Today’s 5 minutes'), h('span', { class: 'muted small' }, ` · ${SD.pyDailyMix(SD.pyDailyPlanNow())}${d.streak ? ` · keep your ${d.streak}-day streak` : ''} →`)]);
  };
  // "📝 Wrong ideas to fix" — Spot-the-mistake answers you missed this week, next to the right idea
  const fixBox = () => {
    const items = SD.pyIdeasToFix ? SD.pyIdeasToFix() : [];
    if (!items.length) return null;
    const of = (kind) => items.filter((x) => x.kind === kind).map((x) => x.id);
    const spot = of('spot'), prove = of('proveit');
    const n = (k) => (k === 1 ? 'it' : `these ${k}`);
    return h('div', { class: 'card py-fixbox' },
      h('b', null, '📝 Wrong ideas to fix'), h('span', { class: 'muted small' }, ' · they fooled you in the last 7 days'),
      h('ul', { class: 'plain-list py-revisit' }, items.map(({ id, kind }) => h('li', null,
        h('div', { class: 'muted small' }, kind === 'spot' ? '🔍 in Spot the mistake' : '🧪 in Prove it (you guessed the output wrong)'),
        h('div', { class: 'small py-fix-wrong' }, '❌ ', h('span', { html: SD.pyExplainWrong[id][0] })),
        h('div', { class: 'small' }, '✅ ', h('span', { html: SD.pyExplainRight[id] }))))),
      h('div', { class: 'recall-actions', style: { justifyContent: 'flex-start' } },
        spot.length ? h('a', { class: 'btn primary', href: '#/practice/spot:' + spot.join(',') }, `🔍 Re-check ${n(spot.length)}`) : null,
        prove.length ? h('a', { class: 'btn ' + (spot.length ? '' : 'primary'), href: '#/practice/proveit:' + prove.join(',') }, `🧪 Guess and run ${n(prove.length)} again`) : null));
  };
  SD.pages.home = (app) => {
    const total = SD.py.length, done = SD.pyDone.count();
    const next = SD.pyOrdered().find((l) => !SD.pyDone.has(l.id));
    const toys = SD.py.filter(hasToy).length;
    app.append(h('section', { class: 'hero' },
      h('h1', null, 'Python, ', h('em', null, 'step by step'), '.'),
      h('p', { class: 'lead' }, `Python is a simple language that reads almost like English. You use it for scripts, data, web APIs, automation and AI. ${total} lessons in ${Object.keys(st()).length} stages, from your first print() to a small web API. ${toys} playgrounds, quizzes, and every code example runs right here in your browser — press ▶ Run.`),
      h('div', { class: 'nd-progress' },
        h('div', { class: 'nd-bar' }, h('i', { style: { width: (total ? (100 * done) / total : 0) + '%' } })),
        h('span', { class: 'muted small' }, `${done} of ${total} lessons done`)),
      h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '14px' } },
        next ? h('a', { class: 'btn primary big', href: '#/learn/' + next.id }, done ? `Continue: ${next.title} →` : 'Start lesson 1 →') : null,
        h('a', { class: 'btn big', href: '#/play' }, '🐍 Open the playground'),
        h('a', { class: 'btn big', href: '#/build' }, '🛠️ Guided projects'),
        h('a', { class: 'btn big', href: '#/plan' }, '🧭 Study plan'),
        h('a', { class: 'btn big', href: '#/guide' }, done < 3 ? '🗺️ New here? How to use this site' : '🗺️ How to use this site')),
      dailyBox(),
      fixBox(),
      dueBox(),
      SD.pyTrapOfDay ? SD.pyTrapOfDay() : null,
      h('p', { class: 'ag-source' }, 'Simple English on purpose: short sentences, one idea at a time. Each lesson: why it matters → a picture → small code you can run → a playground → mistakes to avoid → exercises → quiz.')));

    app.append(h('div', { class: 'mode-cards' },
      [['#/guide', '🗺️', 'How to use this site', 'The daily loop, what each tool is for, a plan for the time you have today, and a normal week — with Hindi help.'],
       ['#/plan', '🧭', 'Study plan', 'A 9-week plan: the daily learning loop, setup, one project per stage, milestones and the best free resources.'],
        ['#/play', '🐍', 'Playground', 'Write any Python and run it in the browser. No install. Starter examples to load and change.'],
        ['#/build', '🛠️', 'Guided projects', 'Build 14 real scripts step by step — one for every stage, from a week-1 bill splitter to an Excel report, a weekly chart email, a cleaned export, a pandas summary and invoices found with regex. Your code is checked automatically, even with other inputs.'],
        ['#/cheatsheet', '📄', 'Cheat sheet', 'The syntax you look up again and again, grouped by topic. Copy or print.'],
        ['#/practice/hub', '🎯', 'Practice', '14 kinds: quiz, coding drills, 📌 rule cards, 🔮 predict, 🧪 prove it, ✏️ change it, spot the bug, fix the test, charts… See what each trains and get a ⭐ suggestion. Missed ones come back more.'],
        ['#/errors', '🩺', 'Error helper', 'Paste an error message and get a simple explanation (with Hindi), the usual causes, and broken + fixed code.'],
        ['#/progress', '📈', 'My progress', 'Lessons, projects and quiz results in one place: this week’s review, a 🔥 12-week calendar, weak spots and what to do next.'],
        ['#/talk', '🧾', 'Talk about your code', 'Office English for scripts, bugs, code reviews and stand-ups: 36 sentences with Hindi, 🔊 listening and a fill-the-gap drill.'],
        ['#/glossary', '📖', 'Glossary', 'Variable, mutable, f-string, iterable, slice… one or two simple lines each.']]
        .map(([href, e, t, p]) => h('a', { class: 'mode-card', href }, h('div', { class: 'big-emoji' }, e), h('h3', null, t), h('p', null, p)))));

    const f = Object.assign({ text: '', level: 0, todo: false }, SD.store.get('py-filter', {}));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Search lessons… e.g. list, dict, f-string, loop, class, error', value: f.text });
    const lv = SD.kit.pills([['0', 'All levels'], ['1', '● Beginner'], ['2', '●● Intermediate'], ['3', '●●● Advanced']], String(f.level), (v) => { f.level = +v; draw(); });
    const todo = SD.kit.toggle('Only not done', (v) => { f.todo = v; draw(); }, f.todo);
    const list = h('div');
    app.append(h('div', { class: 'card iq-filters' }, search, h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' } }, lv, todo)), list);
    function draw() {
      SD.store.set('py-filter', f);
      const t = f.text.trim().toLowerCase();
      list.innerHTML = '';
      let shown = 0;
      Object.keys(st()).forEach((k, i) => {
        const ls = stageLessons(k).filter((l) => (!f.level || l.level === f.level) && (!f.todo || !SD.pyDone.has(l.id)) &&
          (!t || (l.title + ' ' + strip(l.one) + ' ' + (l.keywords || []).join(' ') + ' ' + l.id).toLowerCase().includes(t)));
        if (!ls.length) return;
        shown += ls.length;
        const all = stageLessons(k).length, d = stageDone(k);
        list.append(h('div', { class: 'section nd-stage', 'data-cat': st()[k].color },
          h('div', { class: 'nd-stage-head' },
            h('div', { class: 'nd-stage-num' }, i + 1),
            h('div', { style: { flex: 1, minWidth: 0 } },
              h('a', { class: 'nd-stage-title', href: '#/stage/' + k }, st()[k].emoji, ' ', st()[k].name),
              h('div', { class: 'muted small' }, st()[k].blurb, ' · ', h('b', null, st()[k].weeks)),
              stageChips(k)),
            h('div', { class: 'nd-stage-count' }, `${d}/${all}`)),
          h('div', { class: 'iq-grid' }, ls.map(lessonCard))));
      });
      if (!shown) list.append(h('p', { class: 'muted' }, SD.py.length ? 'No lessons match. Try another word.' : 'Lessons are loading…'));
    }
    search.addEventListener('input', () => { f.text = search.value; draw(); });
    draw();
  };

  // ✏️ / 🧪 results of one stage as two small links (Roadmap stage heads)
  function stageChips(k) {
    if (!SD.pyStagePractice) return null;
    const P = SD.pyStagePractice(stageLessons(k));
    const rate = SD.store.get('py-rate', {}), pairs = stageLessons(k).filter((l) => (SD.pyWrongRight || {})[l.id]).map((l) => l.id);
    const trapsRight = pairs.filter((id) => rate['which:' + id] === 1).length;
    if (!P.chal.length && !P.prove.length && !pairs.length) return null;
    return h('div', { class: 'py-stage-chips small' },
      P.chal.length ? h('a', { class: 'tag', href: '#/practice/change' + (P.next ? ':' + P.next.id : ''), title: 'Change-it challenges solved' }, `✏️ ${P.solved}/${P.chal.length} challenges`) : null,
      P.prove.length ? h('a', { class: 'tag', href: '#/practice/proveit' + (P.notYet.length ? ':' + P.notYet.map((l) => l.id).join(',') : ''), title: 'Prove-it snippets right' }, `🧪 ${P.right}/${P.prove.length} proved`) : null,
      pairs.length ? h('a', { class: 'tag', href: '#/practice/which:' + k, title: 'Wrong-vs-right traps picked right' }, `❌/✅ ${trapsRight}/${pairs.length} traps`) : null);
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
        h('div', null, h('h1', null, S.name), h('p', { class: 'one-line' }, S.blurb),
          h('a', { class: 'btn', href: '#/revise/' + k, style: { textDecoration: 'none', marginTop: '6px', display: 'inline-block' } }, '📝 Revision sheet + mini test'), ' ',
          (() => { const n = stageLessons(k).reduce((a, l) => a + ((SD.pyWrongRight || {})[l.id] || []).length, 0);
            return n ? h('a', { class: 'btn', href: '#/traps/' + k, style: { textDecoration: 'none', marginTop: '6px', display: 'inline-block' } }, `🚩 ${n} traps to avoid`) : null; })())));
    if (SD.pyStagePracticeLine) wrap.append(SD.pyStagePracticeLine(stageLessons(k), { hindi: false }));
    const road = h('div', { class: 'road section' });
    stageLessons(k).forEach((l, n, arr) => {
      road.append(h('div', { class: 'road-stop' + (SD.pyDone.has(l.id) ? ' done' : '') },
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
    const jump = /:explain$/.test(id || ''); id = (id || '').replace(/:explain$/, '');   // #/learn/<id>:explain → open at 🗣️ Explain it back
    const L = SD.pyById()[id];
    if (!L) { location.hash = '#/'; return; }
    const order = SD.pyOrdered();
    const idx = order.indexOf(L), prev = order[idx - 1], next = order[idx + 1];
    const inStage = stageLessons(L.stage);
    const wrap = h('div', { 'data-cat': st()[L.stage].color, class: 'nd-lesson' });
    app.append(wrap);

    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/' }, '← Roadmap'), stageChip(L.stage),
      h('span', { class: 'muted small' }, `Lesson ${inStage.indexOf(L) + 1} of ${inStage.length}`), lvl(L.level)),
      h('div', { class: 'lesson-head', style: { marginTop: '10px' } }, h('div', { class: 'lesson-emoji' }, L.e),
        h('div', { style: { minWidth: 0 } }, h('h1', null, L.title), h('p', { class: 'one-line', html: L.one }),
          SD.pySayBtn ? h('div', { class: 'py-say-row' }, SD.pySayBtn(() => L.one, 'Listen to the summary'), SD.pySaySpeed(), SD.pyCanSay ? h('span', { class: 'muted small' }, 'listen, then read along') : null) : null,
          (SD.pyOneHi || {})[L.id] ? h('p', { class: 'py-rem-hi py-one-hi', lang: 'hi', html: '🇮🇳 ' + SD.pyOneHi[L.id] }) : null)));

    if (SD.pyDone.has(L.id) && SD.pyQuickReview) { const qr = SD.pyQuickReview(L); if (qr) wrap.append(qr); }

    const toc = [];
    const anchor = (name) => { const a = 'sec-' + toc.length; toc.push([a, name]); return a; };
    const tocBox = h('nav', { class: 'nd-toc' });
    wrap.append(tocBox);

    if (L.why) wrap.append(h('div', { class: 'card say-first' }, h('div', { class: 'r-label' }, '💡 Why you should care ', SD.pySayBtn && SD.pySayBtn(() => L.why)), h('p', { html: L.why }),
      (SD.pyWhyHi || {})[L.id] ? h('p', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + SD.pyWhyHi[L.id] }) : null));
    const remHi = (SD.pyRememberHi || {})[L.id];
    if (L.remember) wrap.append(h('div', { class: 'ag-remember' }, h('span', { class: 'r-label' }, '📌 Remember ', SD.pySayBtn && SD.pySayBtn(() => L.remember)), h('div', { class: 'py-rem-body' }, h('p', { html: L.remember }),
      remHi ? h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + remHi }) : null,
      (() => { const n = (SD.pyRuleExtra || []).filter((x) => x.lesson === L.id).length;   // lessons with extra 📌 cards link to them
        return n ? h('p', { class: 'small' }, h('a', { href: '#/practice/rules:' + L.id }, `📌 Review this lesson’s ${n + 1} rule cards →`), h('span', { class: 'muted' }, ' (spaced review)')) : null; })())));
    if (L.analogy) wrap.append(section('🖼️ Picture it', h('div', { class: 'card analogy' }, h('div', { class: 'a-emoji' }, L.analogy.e), h('p', { html: L.analogy.t }, ' ', SD.pySayBtn && SD.pySayBtn(() => L.analogy.t)))));

    (L.sections || []).forEach((s, n) => {
      const card = h('div', { class: 'card nd-sec', id: anchor(s.h) },
        h('h2', null, h('span', { class: 'nd-sec-n' }, n + 1), s.h),
        s.p ? h('div', { class: 'nd-prose', html: s.p }) : null,
        s.code ? SD.pyCode(s.code, s.lang || 'py', s.out, { norun: s.norun, pytest: s.pytest }) : null,
        s.code2 ? SD.pyCode(s.code2, s.lang2 || s.lang || 'py', s.out2, { norun: s.norun }) : null,
        s.tip ? h('div', { class: 'nd-tip', html: s.tip }) : null);
      if (s.widget) { const box = h('div', { class: 'ag-sec-widget' }); card.append(box); SD.pyWidget(box, s.widget); }
      wrap.append(card);
    });

    if (L.widget) { const box = h('div', { id: anchor('🎮 Playground') }); wrap.append(section('🎮 Playground — play with it', box)); SD.pyWidget(box, L.widget); }

    if (L.gotchas && L.gotchas.length) wrap.append(h('div', { class: 'section', id: anchor('🚩 Gotchas') }, h('div', { class: 'section-title' }, '🚩 Gotchas & common mistakes'),
      h('div', { class: 'card catch' }, h('ul', { class: 'plain-list' }, L.gotchas.map((g) => h('li', { html: g }))),
        SD.pyWrongRightBox ? SD.pyWrongRightBox(L.id) : null,   // ❌ → ✅ a mistake as real code, next to the fix
        ...(() => { const errs = (SD.pyErrors || []).filter((x) => x.lesson === L.id); return errs.length ? [h('div', { class: 'py-errlinks' }, h('b', null, '🩺 Errors you may meet here: '), ...errs.map((x) => h('a', { class: 'tag', href: '#/errors/' + x.id }, x.e + ' ' + (x.title.length > 40 ? x.title.slice(0, 38) + '…' : x.title))))] : []; })())));

    (SD.pyThreeWaysFor ? SD.pyThreeWaysFor(L.id) : []).forEach((p) => wrap.append(SD.pyThreeWaysCard(p)));   // 🔁 same problem, 3 ways
    if (L.tryit && L.tryit.length) wrap.append(h('div', { class: 'section', id: anchor('🧑‍💻 Try it') }, h('div', { class: 'section-title' }, '🧑‍💻 Try it yourself (open your editor and terminal)'),
      h('div', { class: 'followups' }, L.tryit.map((t, n) => h('div', { class: 'card nd-try' },
        h('div', { class: 'nd-try-task' }, h('b', null, `Exercise ${n + 1}. `), h('span', { html: t.task })),
        t.hint ? h('details', { class: 'nd-hint' }, h('summary', null, '💭 Hint'), h('p', { html: t.hint })) : null,
        t.sol ? h('details', { class: 'nd-sol' }, h('summary', null, '✅ Show solution'), SD.pyCode(t.sol, t.lang || 'py')) : null)))));

    const say = (SD.pySayIt || {})[L.id];
    if (say) wrap.append(h('div', { class: 'card tk-sayit' }, h('div', { class: 'r-label' }, '🧾 Say it at work ', SD.pySayBtn && SD.pySayBtn(() => say[0], 'Listen')),
      h('p', { class: 'tk-en' }, '“' + say[0] + '”'), h('p', { class: 'py-rem-hi', lang: 'hi' }, '🇮🇳 ', say[1]),
      h('p', { class: 'muted small' }, 'Read it out loud twice, then change it to describe your own script. ', h('a', { href: '#/talk' }, 'More sentences for stand-ups, bugs and reviews →'))));
    if (SD.pyExplainCard) { const ex = SD.pyExplainCard(L); if (ex) wrap.append(ex); }   // 🗣️ Explain it back (work lessons)
    if ((SD.pyProveGuess || {})[L.id] && (SD.pyExplainProve || {})[L.id]) {   // 🧪 Prove it: this lesson's guess-the-output snippet
      const r = SD.store.get('py-rate', {})['proveit:' + L.id];
      wrap.append(h('div', { class: 'py-errlinks' }, h('b', null, '🧪 Prove it: '),
        h('a', { class: 'tag', href: '#/practice/proveit:' + L.id }, 'What does this code print? Guess, then ▶ Run'),
        h('span', { class: 'muted small' }, r === 1 ? ' ✅ right last time' : r === 0 ? ' 🔴 it fooled you last time' : ' · new')));
    }
    if ((SD.pyChallenge || {})[L.id]) {   // ✏️ Change it: fix this lesson's snippet yourself
      const r = SD.store.get('py-rate', {})['chal:' + L.id];
      wrap.append(h('div', { class: 'py-errlinks' }, h('b', null, '✏️ Change it: '),
        h('a', { class: 'tag', href: '#/practice/change:' + L.id }, r === 1 ? 'Do it again' : 'Fix the code until it prints the target'),
        h('span', { class: 'muted small' }, r === 1 ? ' ✅ solved' : r === 0 ? ' 🔴 tried, not solved yet' : ' · new')));
    }
    const fixes = (SD.pyFixTests || []).filter((x) => x.lesson === L.id);
    if (fixes.length) wrap.append(h('div', { class: 'py-errlinks' }, h('b', null, '🧪 Fix the failing test: '),
      ...fixes.map((x) => h('a', { class: 'tag', href: '#/practice/fix:' + x.id }, x.title))));

    if (L.lab) { const box = h('div', { id: anchor('🧪 Lab') }); wrap.append(section('🧪 Hands-on lab (tick the steps as you go)', box)); SD.pyLabBox(box, L); }

    if (L.quiz && L.quiz.length) {
      const q = h('div', { class: 'card' });
      wrap.append(h('div', { class: 'section', id: anchor('🧠 Quiz') }, h('div', { class: 'section-title' }, '🧠 Check yourself'), q));
      SD.pyQuiz(q, L.quiz, (score, n) => { if (score === n && !SD.pyDone.has(L.id)) { SD.pyDone.toggle(L.id); paint(); } });
    }

    if (L.keywords && L.keywords.length) wrap.append(section('🏷️ Words you should now know', h('div', { class: 'kw' }, L.keywords.map((k) => h('span', { class: 'kw-chip' }, k)))));
    if (L.docs && L.docs.length) wrap.append(section('📘 Go deeper', h('div', { class: 'card' }, h('ul', { class: 'plain-list' },
      L.docs.map(([t, u]) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener' }, t, ' ↗')))))));
    const rel = (L.related || []).map((r) => SD.pyById()[r]).filter(Boolean);
    if (rel.length) wrap.append(section('🔗 Related lessons', h('div', { class: 'iq-grid' }, rel.map(lessonCard))));

    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = SD.pyDone.has(L.id); btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Done' : 'Mark lesson as done ✓'; };
    btn.addEventListener('click', () => { SD.pyDone.toggle(L.id); paint(); });
    paint();
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Did the exercises work for you, and can you explain this to a teammate?'), btn));
    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/learn/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.e, ' ', prev.title)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/learn/' + next.id }, h('div', { class: 'muted small' }, next.stage !== L.stage ? `Next stage: ${st()[next.stage].name} →` : 'Next →'), h('b', null, next.e, ' ', next.title))
        : h('a', { class: 'road-card next', href: '#/' }, h('div', { class: 'muted small' }, 'You finished the path 🎉'), h('b', null, 'Back to the roadmap'))));

    if (SD.pyWordHelp) SD.pyWordHelp(wrap, wrap.querySelector('.got-it'));
    if (jump) setTimeout(() => { const ex = wrap.querySelector('.py-explain'); if (ex) { ex.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); const t = ex.querySelector('textarea'); if (t) t.focus({ preventScroll: true }); } }, 60);
    if (toc.length > 2) {
      tocBox.append(h('span', { class: 'muted small' }, 'On this page:'), ...toc.map(([a, name]) => h('a', { href: 'javascript:void 0', onclick: () => document.getElementById(a).scrollIntoView({ behavior: 'smooth', block: 'start' }) }, strip(name))));
    }
  };
  SD.pages.l = SD.pages.learn; // alias used by the shared decision-tree widget

  // ================= Playground: free editor =================
  SD.pages.play = (app) => {
    const ex = SD.pyExamples || [];
    const saved = SD.store.get('py-play', null);
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🐍 Python playground'),
      h('p', { class: 'lead' }, 'Real Python 3, running inside your browser. Nothing to install. Your code is saved on this device. Press Ctrl/⌘ + Enter to run.')));
    const ta = h('textarea', { class: 'py-edit py-play-edit', spellcheck: 'false' });
    ta.value = saved != null ? saved : (ex[0] ? ex[0][2] : 'print("Hello, Python!")');
    const out = h('pre', { class: 'py-play-out' }, 'Output appears here.');
    const status = h('span', { class: 'muted small' });
    async function run() {
      runBtn.disabled = true; status.textContent = 'Running… (the first run downloads Python, ~10 MB)';
      const t0 = performance.now();
      const r = await SD.pyRun(ta.value);
      out.textContent = r.out || '(no output — use print() to show something)';
      out.classList.toggle('py-err', r.err);
      status.textContent = (r.err ? '⚠️ Error. Read the last line of the message first. ' : '✓ Done ') + `in ${Math.round(performance.now() - t0)} ms`;
      while (out.nextElementSibling && /py-errhelp|py-plot/.test(out.nextElementSibling.className)) out.nextElementSibling.remove();
      [...(r.imgs || [])].reverse().forEach((b) => out.after(SD.pyPlotImg(b)));
      if (r.err && SD.pyErrHelp) { const help = SD.pyErrHelp(r.out); if (help) out.after(help); }
      runBtn.disabled = false;
    }
    const runBtn = h('button', { class: 'btn primary', type: 'button', onclick: run }, '▶ Run');
    ta.addEventListener('input', () => SD.store.set('py-play', ta.value));
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const p = ta.selectionStart; ta.setRangeText('    ', p, ta.selectionEnd, 'end'); }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); }
    });
    const picks = h('div', { class: 'cat-filter', style: { justifyContent: 'flex-start' } },
      ex.map(([e, name, code]) => h('button', { type: 'button', onclick: () => { ta.value = code; SD.store.set('py-play', code); out.textContent = 'Press ▶ Run.'; } }, e, ' ', name)));
    app.append(section('📚 Load an example', picks),
      h('div', { class: 'py-play' },
        h('div', { class: 'card' }, h('div', { class: 'w-row', style: { marginBottom: '8px', alignItems: 'center' } }, runBtn,
          h('button', { class: 'btn', type: 'button', onclick: () => { ta.value = ''; SD.store.set('py-play', ''); ta.focus(); } }, '🧹 Clear'), status), ta),
        h('div', { class: 'card' }, h('div', { class: 'mini-title' }, 'Output'), out)),
      section('💡 Good to know', h('div', { class: 'card' }, h('ul', { class: 'plain-list' }, [
        'This is the real CPython interpreter compiled to WebAssembly (Pyodide). Almost all of the standard library works.',
        '<code>input()</code> opens a small box at the top of the page to ask you for a value.',
        'There is no internet access from here, so <code>requests</code> will not work. Lessons in the “Python at work” stage show that code without a Run button.',
        'Each run starts fresh: variables from the last run are gone.',
      ].map((x) => h('li', { html: x }))))));
  };

  // ================= Cheat sheet =================
  SD.pages.cheatsheet = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📄 Python cheat sheet'),
      h('p', { class: 'lead' }, 'The syntax you look up again and again. Click Copy on any block; use Print to save a PDF.')));
    const bar = h('div', { class: 'cat-filter no-print', style: { justifyContent: 'flex-start' } });
    const body = h('div', { class: 'nd-cheat' });
    app.append(bar, body);
    let cur = 'all';
    function draw() {
      bar.innerHTML = '';
      bar.append(h('button', { type: 'button', class: cur === 'all' ? '' : 'off', onclick: () => { cur = 'all'; draw(); } }, '✨ All'),
        ...SD.pyCheats.map((g, i) => h('button', { type: 'button', class: cur === i ? '' : 'off', onclick: () => { cur = i; draw(); } }, g.e, ' ', g.group)),
        h('a', { class: 'btn', href: '#/traps' }, '🚩 Python traps'),
        h('button', { type: 'button', onclick: () => window.print() }, '🖨️ Print / PDF'));
      body.innerHTML = '';
      SD.pyCheats.forEach((g, i) => {
        if (cur !== 'all' && cur !== i) return;
        body.append(h('h2', { class: 'cheat-cat' }, g.e, ' ', g.group),
          h('div', { class: 'nd-cheat-grid' }, g.items.map(([t, code, lang, o]) => h('div', { class: 'nd-cheat-item' }, h('div', { class: 'nd-cheat-t', html: t }), SD.pyCode(code, lang || 'py', undefined, o || {})))));   // o.norun: a lookup table, not a program
      });
    }
    draw();
  };

  // ================= Glossary =================
  SD.pages.glossary = (app) => {
    const G = SD.pyGlossary || [];
    const HI = SD.pyGlossaryHi || {};
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📖 Python glossary'),
      h('p', { class: 'lead' }, `${G.length} terms, each in a sentence or two. Click a lesson link to go deeper. 🇮🇳 ${Object.keys(HI).length} terms also have a Hindi line.`),
      h('a', { class: 'btn primary', href: '#/practice/words' }, '🃏 Learn these words as flashcards →')));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Look up a term… e.g. mutable, slice, f-string, iterable' });
    const letters = h('div', { class: 'nd-letters' });
    const body = h('div', { class: 'nd-gloss' });
    app.append(h('div', { class: 'card iq-filters' }, search, letters), body);
    const first = (t) => (/[a-z]/i.test(t[0]) ? t[0].toUpperCase() : '#');
    [...new Set(G.map(([t]) => first(t)))].forEach((c) => letters.append(h('a', { href: 'javascript:void 0', onclick: () => { const el = document.getElementById('g-' + c); if (el) el.scrollIntoView({ behavior: 'smooth' }); } }, c)));
    function draw() {
      const t = search.value.trim().toLowerCase();
      body.innerHTML = '';
      let letter = '';
      G.filter(([term, def]) => !t || (term + ' ' + strip(def) + ' ' + strip(HI[term] || '')).toLowerCase().includes(t)).forEach(([term, def, lesson]) => {
        if (!t && first(term) !== letter) { letter = first(term); body.append(h('h2', { class: 'nd-gloss-letter', id: 'g-' + letter }, letter)); }
        const l = lesson && SD.pyById()[lesson];
        body.append(h('div', { class: 'nd-gloss-item' }, h('dt', null, term), h('dd', null, h('span', { html: def }), l ? h('a', { class: 'small', href: '#/learn/' + l.id }, ' → ', l.title) : null,
          HI[term] ? h('div', { class: 'py-rem-hi py-gloss-hi', lang: 'hi', html: '🇮🇳 ' + HI[term] }) : null)));
      });
      if (!body.children.length) body.append(h('p', { class: 'muted' }, 'No term matches.'));
    }
    search.addEventListener('input', draw);
    draw();
  };

  // ================= Practice =================
  // ☀️ Today's 5 minutes: a short mixed session. Results per day in py-daily {"2026-12-12": {right, total}}.
  SD.pyDailyPlan = ['quiz', 'proveit', 'bugs', 'spot', 'predict'];   // step 2: 🧪 prove it (guess, then run) · step 4: 🔍 spot the mistake
  // with a 📌 rule card due in your deck (lessons marked done), the round starts with it: a quick recall warm-up.
  // The last step is 🗣️ Explain it back (one colleague question) whenever there is one to pick.
  SD.pyDailyPlanNow = (stages = Object.keys(st())) => {
    const deck = SD.pyRuleDeck ? SD.pyRuleDeck(stages) : null;
    const plan = deck && deck.mine && deck.cards.some((c) => c.due) ? ['rule', 'quiz', 'predict', 'bugs', 'quiz'] : SD.pyDailyPlan.slice();
    if (SD.pyDailyExplainPick && SD.pyDailyExplainPick(stages)) plan[plan.length - 1] = 'explain';
    // ✏️ an unsolved Change-it challenge from a lesson you finished takes the 🐞 bug step (until you've solved them all)
    if (SD.pyDailyChangePick && SD.pyDailyChangePick(stages) && plan.includes('bugs')) plan[plan.indexOf('bugs')] = 'change';
    // ❌/✅ a wrong-vs-right pair from a finished lesson that you have not got right yet takes the 🔍 spot step (or 🔮 predict)
    if (SD.pyDailyWhichPick && SD.pyDailyWhichPick(stages)) { const at = plan.includes('spot') ? plan.indexOf('spot') : plan.indexOf('predict'); if (at >= 0) plan[at] = 'which'; }   // the rule-card plan has no spot step: take predict
    return plan;
  };
  // ❌/✅ which pair for today: from a lesson marked done, not answered right yet; missed ones first
  SD.pyDailyWhichPick = (stages, skip = []) => {
    const WR = SD.pyWrongRight || {}, byId = SD.pyById(), rate = SD.store.get('py-rate', {}), done = SD.pyDone || new Set();
    const ids = Object.keys(WR).filter((id) => byId[id] && stages.includes(byId[id].stage) && done.has(id) && rate['which:' + id] !== 1 && !skip.includes(id));
    const missed = ids.filter((id) => rate['which:' + id] === 0), pool = missed.length ? missed : ids;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  };
  // ✏️ which challenge for today: unsolved, from a lesson marked done; tried-but-not-solved ones first
  SD.pyDailyChangePick = (stages, skip = []) => {
    const C = SD.pyChallenge || {}, byId = SD.pyById(), rate = SD.store.get('py-rate', {}), done = SD.pyDone || new Set();
    const ids = Object.keys(C).filter((id) => byId[id] && stages.includes(byId[id].stage) && done.has(id) && rate['chal:' + id] !== 1 && !skip.includes(id));
    const tried = ids.filter((id) => rate['chal:' + id] === 0), pool = tried.length ? tried : ids;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  };
  // which question to explain today: an open (or half-done) one from a lesson you finished; else one you answered (practise saying it again);
  // with no finished lesson, the first open question in lesson order
  SD.pyDailyExplainPick = (stages, skip = []) => {
    if (!SD.pyExplainProgress) return null;
    const items = SD.pyExplainProgress().items.filter((i) => stages.includes(i.l.stage) && !skip.includes(i.l.id));
    const done = items.filter((i) => i.lessonDone), open = (i) => i.state !== 'full';
    const rnd = (a) => a[Math.floor(Math.random() * a.length)];
    return (done.find((i) => i.state === 'part') || rnd(done.filter(open)) || rnd(done) || items.find(open) || null);
  };
  SD.pyDailyMix = (plan) => {
    const n = (k) => plan.filter((x) => x === k).length, part = (k, one, many) => (n(k) ? `${n(k)} ${n(k) === 1 ? one : many}` : null);
    return [part('rule', 'rule card', 'rule cards'), part('quiz', 'quiz question', 'quiz questions'), part('predict', 'predict-the-output', 'predict-the-output'), part('proveit', 'prove-it', 'prove-it'), part('bugs', 'bug', 'bugs'), part('change', 'change-it challenge', 'change-it challenges'), part('which', 'which-is-right', 'which-is-right'), part('spot', 'spot-the-mistake', 'spot-the-mistake'), part('explain', 'explain-it-back', 'explain-it-back')].filter(Boolean).join(', ');
  };
  SD.pyDailyInfo = () => {
    const d = SD.store.get('py-daily', {}), key = (t) => new Date(t).toLocaleDateString('en-CA');
    const today = key(Date.now());
    let streak = 0;
    for (let i = d[today] ? 0 : 1; d[key(Date.now() - i * 86400000)]; i++) streak++;   // today not done yet does not break it
    return { today: d[today] || null, streak, days: Object.keys(d).length };
  };
  SD.pages.practice = (app, arg) => {
    const rate = SD.store.get('py-rate', {});
    const sel = new Set(Object.keys(st()));
    let pin = null;
    const hubOpen = arg === 'hub';   // #/practice/hub opens the 🗂️ panel
    if (/^fix:/.test(arg || '')) { pin = arg.slice(4); arg = 'fix'; }   // #/practice/fix:<id> opens one task
    let ruleFocus = null, ruleExtra = 0;
    if (/^rules:/.test(arg || '')) { ruleFocus = arg.slice(6); arg = 'rules'; }
    let spotFocus = null; const spotSeen = [];
    if (/^spot:/.test(arg || '')) { spotFocus = arg.slice(5).split(',').filter(Boolean); arg = 'spot'; }
    let changeFocus = null;   // #/practice/change:<id> opens that challenge first
    if (/^change:/.test(arg || '')) { changeFocus = arg.slice(7); arg = 'change'; }
    let proveFocus = null; const proveSeen = [];
    if (/^proveit:/.test(arg || '')) { proveFocus = arg.slice(8).split(',').filter(Boolean); arg = 'proveit'; }   // #/practice/proveit:<id,id> runs only these again   // #/practice/spot:<id,id> re-checks only these   // #/practice/rules:<lesson> reviews one lesson's cards
    if (/^which:/.test(arg || '')) { const k = arg.slice(6); if (st()[k]) { sel.clear(); sel.add(k); } arg = 'which'; }   // #/practice/which:<stage> quizzes one stage's traps
    let mode = ['daily', 'quiz', 'drill', 'rules', 'bugs', 'spot', 'proveit', 'change', 'which', 'predict', 'fix', 'listen', 'chart', 'rebuild', 'words'].includes(arg) ? arg : 'daily', last = null;
    const newDaily = () => ({ plan: SD.pyDailyPlanNow([...sel]), i: 0, shown: false, keys: [], got: {} });
    let daily = newDaily();
    // in the daily round every step ends with the same button: "Next ›", and "Finish ✓" on the last step
    const nextLabel = (other) => (mode === 'daily' ? (daily.i + 1 < daily.plan.length ? 'Next ›' : 'Finish ✓') : other);
    const kind = () => (mode === 'daily' ? daily.plan[daily.i] : mode);
    const fresh = (it) => it.key !== last && !(mode === 'daily' && daily.keys.includes(it.key));   // no repeats inside one daily round
    const mark = (key, v) => { rate[key] = v; SD.store.set('py-rate', rate); SD.pyLogAnswer(key, v); if (mode === 'daily') daily.got[key] = v; };
    app.append(h('div', { class: 'page-head', style: { textAlign: 'center' } }, h('h1', null, '🎯 Practice'),
      h('p', { class: 'lead', style: { margin: '0 auto' } }, '☀️ Short on time? Do Today’s 5 minutes: a mix of everything below. Random questions from every lesson. Questions you miss come back more often. Coding drills practise writing real Python. 📌 Rule cards bring back each lesson’s key rule on a spaced schedule (1, 3, 7, 21, 60 days). 🐞 Spot the bug: guess the error before Python shows it. 🔮 Predict: write what the code prints. 🧪 Fix the test: change buggy code until real pytest tests pass. 🎧 Listen: hear a rule, type the missing word. 🃏 Word cards: the glossary terms as flashcards, in English and Hindi.')));
    const modes = SD.kit.pills([['daily', '☀️ Today’s 5 minutes'], ['quiz', '🧠 Quiz questions'], ['drill', '🧑‍💻 Coding drills'], ['rules', '📌 Rule cards'], ['bugs', '🐞 Spot the bug'], ['spot', '🔍 Spot the mistake'], ['proveit', '🧪 Prove it'], ['change', '✏️ Change it'], ['which', '❌/✅ Which is right?'], ['predict', '🔮 Predict the output'], ['fix', '🧪 Fix the test'], ['listen', '🎧 Listen and fill'], ['chart', '📊 Which chart?'], ['rebuild', '🧩 Rebuild a chart'], ['words', '🃏 Word cards']], mode, (v) => { mode = v; daily = newDaily(); deal(); });
    const filter = h('div', { class: 'cat-filter' });
    Object.keys(st()).forEach((k) => {
      const b = h('button', { type: 'button', 'data-cat': st()[k].color, onclick: () => { if (sel.has(k) && sel.size > 1) sel.delete(k); else sel.add(k); b.classList.toggle('off', !sel.has(k)); daily.shown = false; deal(); } }, st()[k].emoji, ' ', st()[k].name);
      b.classList.toggle('off', !sel.has(k));   // a focus route can start with one stage selected
      filter.append(b);
    });
    const box = h('div', { class: 'card recall-big nd-practice' });
    app.append(SD.pyPracticeHub ? SD.pyPracticeHub(hubOpen, mode) : '', h('div', { style: { textAlign: 'center', marginBottom: '12px' } }, modes), filter, h('div', { class: 'recall-card' }, box));
    const pool = () => SD.py.filter((l) => sel.has(l.stage)).flatMap((l) =>
      (kind() === 'quiz' ? l.quiz || [] : l.tryit || []).map((x, i) => ({ l, x, key: `${kind()}:${l.id}:${i}` })));
    const weight = (it) => ({ 0: 3, 1: 0.5 }[rate[it.key]] ?? 1.5);
    function pick() {
      const p = pool().filter(fresh);
      if (!p.length) return null;
      let r = Math.random() * p.reduce((a, it) => a + weight(it), 0);
      return p.find((it) => (r -= weight(it)) <= 0) || p[0];
    }
    function deal() {
      if (mode === 'daily') {
        if (daily.shown) { daily.keys.push(last); daily.i++; }
        if (daily.i >= daily.plan.length) { dailyDone(); return; }
        daily.shown = true;
        last = null;
        one();
        const n = daily.i + 1, total = daily.plan.length;
        box.prepend(h('div', { class: 'py-daily-bar' }, h('b', null, `☀️ ${n} / ${total}`),
          h('div', { class: 'nd-bar' }, h('i', { style: { width: (100 * (n - 1)) / total + '%' } })),
          h('button', { class: 'btn small', type: 'button', onclick: deal, title: 'Skip this one' }, 'Skip ›')));
        return;
      }
      one();
    }
    function dailyDone() {
      const right = daily.keys.filter((k) => daily.got[k] === 1).length, total = daily.keys.length;
      const d = SD.store.get('py-daily', {}); d[new Date().toLocaleDateString('en-CA')] = { right, total }; SD.store.set('py-daily', d);
      const info = SD.pyDailyInfo();
      const icon = { quiz: '🧠', predict: '🔮', bugs: '🐞', rule: '📌', explain: '🗣️', spot: '🔍', proveit: '🧪', change: '✏️', chal: '✏️', which: '❌' };
      const byId = SD.pyById();
      box.innerHTML = '';
      box.append(h('div', { class: 'big-emoji' }, right === total ? '🏆' : '☀️'),
        h('h2', null, `Done for today: ${right} of ${total} right`),
        h('p', { class: 'muted' }, info.streak > 1 ? `🔥 ${info.streak} days in a row. Small and regular wins.` : 'Come back tomorrow — short daily practice beats one long session.'),
        h('ul', { class: 'plain-list py-daily-list' }, daily.keys.map((k, i) => { const [kk, id] = k ? k.split(':') : [daily.plan[i]]; const L = byId[id] || (SD.pyErrors || []).filter((x) => x.id === id).map((x) => byId[x.lesson])[0];
          return h('li', null, k == null || daily.got[k] == null ? '⏭️ ' : daily.got[k] === 1 ? '✅ ' : '❌ ', icon[kk] || icon[daily.plan[i]] || '', ' ', L ? h('a', { href: '#/learn/' + L.id }, L.title) : h('span', { class: 'muted' }, 'skipped')); })),
        // 📌 a trap you fell for today: its rule once more, while it still stings
        (() => {
          const missed = daily.keys.filter((k) => k && k.startsWith('which:') && daily.got[k] === 0).map((k) => k.split(':')[1]);
          if (!missed.length) return null;
          return h('div', { class: 'card py-daily-remember' }, h('div', { class: 'mini-title' }, '📌 Remember this trap'),
            missed.map((id) => { const x = (SD.pyWrongRight[id] || [])[(daily.whichShown || {})[id] || 0]; if (!x) return null;
              return h('div', null, h('p', { html: x.en }), h('p', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + x.hi }),
                h('p', { class: 'small' }, '❌ ', h('code', null, x.wrongOut.split('\n').join(' / ')), ' → ✅ ', h('code', null, x.rightOut.split('\n').join(' / ')), ' · ',
                  h('a', { href: '#/traps/' + byId[id].stage }, '🚩 more traps like this'))); }));
        })(),
        h('div', { class: 'recall-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: () => { daily = newDaily(); deal(); } }, '↻ Another round'), h('a', { class: 'btn', href: '#/progress' }, '📈 My progress')));
    }
    function one() {
      if (kind() === 'rule') { dailyRule(); return; }
      if (kind() === 'explain') { dailyExplain(); return; }
      if (kind() === 'rules') { rules(); return; }
      if (kind() === 'bugs') { bugs(); return; }
      if (kind() === 'spot') { spot(); return; }
      if (kind() === 'proveit') { proveit(); return; }
      if (kind() === 'change') { changeit(); return; }
      if (kind() === 'which') { which(); return; }
      if (kind() === 'predict') { predict(); return; }
      if (kind() === 'fix') { fixtest(); return; }
      if (kind() === 'listen') { listen(); return; }
      if (kind() === 'chart') { chartq(); return; }
      if (kind() === 'rebuild') { rebuild(); return; }
      if (kind() === 'words') { SD.pyWordCards(box, [...sel]); return; }
      const it = pick();
      box.innerHTML = '';
      if (!it) { box.append(h('p', { class: 'muted' }, 'No questions yet.')); return; }
      last = it.key;
      const head = h('div', { class: 'kind' }, st()[it.l.stage].emoji, ' ', h('a', { href: '#/learn/' + it.l.id }, it.l.title));
      const nextBtn = h('button', { class: 'btn primary', type: 'button', onclick: deal }, nextLabel('Next question →'));
      if (kind() === 'quiz') {
        const q = SD.pyShuffle(it.x);
        const why = h('div', { class: 'nd-q-why' });
        const opts = h('div', { class: 'nd-q-opts' });
        q.opts.forEach((o, k) => opts.append(h('button', { type: 'button', class: 'nd-q-opt', html: o, onclick: () => {
          if (opts.dataset.done) return;
          opts.dataset.done = '1';
          mark(it.key, k === q.a ? 1 : 0);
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
          sol.append(SD.pyCode(t.sol || '# no solution', t.lang || 'py'));
          actions.innerHTML = '';
          [['😅 Couldn’t', 0], ['😎 Got it', 1]].forEach(([l, v]) => actions.append(h('button', { class: 'btn big ' + (v ? 'good' : 'bad'), type: 'button', onclick: () => { mark(it.key, v); deal(); } }, l)));
        } }, 'Show solution'), h('button', { class: 'btn', type: 'button', onclick: deal }, 'Skip ↻'));
        box.append(head, h('div', { class: 'prompt nd-drill', html: t.task }), t.hint ? h('details', { class: 'nd-hint' }, h('summary', null, '💭 Hint'), h('p', { html: t.hint })) : null, sol, actions);
      }
    }
    // ---- 🐞 Spot the bug: broken code from the Error helper; guess the error, then see it and the fix ----
    // 🔍 Spot the mistake: a colleague's question, two answers (one right, one the common mistake) in random order
    function spot() {
      box.innerHTML = '';
      const byId = SD.pyById(), R = SD.pyExplainRight || {}, W = SD.pyExplainWrong || {};
      const focus = mode === 'spot' && spotFocus;
      const items = Object.keys(R).filter((id) => W[id] && byId[id] && (focus ? spotFocus.includes(id) && !spotSeen.includes(id) : sel.has(byId[id].stage))).map((id) => ({ id, key: 'spot:' + id }));
      if (focus && !items.length) {   // focused re-check finished
        const rate = SD.store.get('py-rate', {}), ok = spotFocus.filter((id) => rate['spot:' + id] === 1).length;
        box.append(h('div', { class: 'big-emoji' }, ok === spotFocus.length ? '🎉' : '🔍'), h('h2', null, `Re-checked: ${ok} of ${spotFocus.length} right now`),
          h('p', { class: 'muted' }, ok === spotFocus.length ? 'Those wrong ideas are fixed. They leave your Home page.' : 'The ones you missed stay on Home. Read why, then try again tomorrow.'),
          h('div', { class: 'recall-actions' }, h('a', { class: 'btn primary', href: '#/' }, '🏠 Home'), h('button', { class: 'btn', type: 'button', onclick: () => { spotFocus = null; deal(); } }, '🔍 All questions')));
        return;
      }
      const p = focus ? items : items.filter(fresh);
      if (!p.length) { if (mode === 'daily') { daily.plan[daily.i] = 'quiz'; one(); return; } box.append(h('p', { class: 'muted' }, 'Nothing to spot for these stages yet.')); return; }
      let r = Math.random() * p.reduce((a, it) => a + weight(it), 0);
      const it = p.find((t) => (r -= weight(t)) <= 0) || p[0];
      last = it.key; if (focus) spotSeen.push(it.id);
      const L = byId[it.id], w = W[it.id], x = (SD.pyExplain || {})[it.id];
      const rightFirst = Math.random() < 0.5;
      const ans = rightFirst ? [[R[it.id], true], [w[0], false]] : [[w[0], false], [R[it.id], true]];
      const names = ['🧑‍💼 Asha', '👨‍💻 Ravi'];
      const why = h('div', { class: 'nd-q-why' });
      const opts = h('div', { class: 'nd-q-opts' });
      ans.forEach(([text, ok], k) => opts.append(h('button', { type: 'button', class: 'nd-q-opt', onclick: () => {
        if (opts.dataset.done) return;
        opts.dataset.done = '1';
        mark(it.key, ok ? 1 : 0);
        [...opts.children].forEach((b, j) => { b.classList.toggle('right', ans[j][1]); b.classList.toggle('wrong', j === k && !ok); });
        why.innerHTML = '';
        why.append(h('div', null, ok ? '✅ Right! ' : '❌ Not this time. ', h('b', null, `${names[ans.findIndex((a) => !a[1])]} is wrong: `), h('span', { html: w[1] })),
          h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + w[2] }),
          h('div', { style: { marginTop: '12px' } },
            h('button', { class: 'btn primary', type: 'button', onclick: deal }, nextLabel('Next one →')), ' ',
            h('a', { class: 'btn', href: '#/learn/' + L.id + ':explain' }, '🗣️ Explain it yourself')));
      } }, h('b', null, names[k] + ': '), '“', h('span', { html: text }), '”')));
      box.append(h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)),
        h('div', { class: 'prompt', html: '🔍 ' + (x ? x.q : 'Which answer is right?') }),
        h('p', { class: 'muted small' }, focus ? `Re-check ${spotSeen.length} of ${spotFocus.length} · two colleagues answer. Which one is right?` : 'Two colleagues answer. Which one is right?'), opts, why);
    }
    // 🧪 Prove it: a snippet from a wrong-answer note, output hidden; pick what it prints, then ▶ Run it to see
    function proveit() {
      box.innerHTML = '';
      const byId = SD.pyById(), P = SD.pyExplainProve || {}, G = SD.pyProveGuess || {}, W = SD.pyExplainWrong || {};
      const focus = mode === 'proveit' && proveFocus;
      const items = Object.keys(G).filter((id) => P[id] && W[id] && byId[id] && (focus ? proveFocus.includes(id) && !proveSeen.includes(id) : sel.has(byId[id].stage))).map((id) => ({ id, key: 'proveit:' + id }));
      if (focus && !items.length) {   // focused re-run finished
        const rate = SD.store.get('py-rate', {}), ok = proveFocus.filter((id) => rate['proveit:' + id] === 1).length;
        box.append(h('div', { class: 'big-emoji' }, ok === proveFocus.length ? '🎉' : '🧪'), h('h2', null, `Proved again: ${ok} of ${proveFocus.length} right now`),
          h('p', { class: 'muted' }, ok === proveFocus.length ? 'You read that code right this time. Those leave your Home page.' : 'The ones you missed stay on Home. Press ▶ Run on them and read the output line by line.'),
          h('div', { class: 'recall-actions' }, h('a', { class: 'btn primary', href: '#/' }, '🏠 Home'), h('button', { class: 'btn', type: 'button', onclick: () => { proveFocus = null; deal(); } }, '🧪 All snippets')));
        return;
      }
      const p = focus ? items : items.filter(fresh);
      if (!p.length) { if (mode === 'daily') { daily.plan[daily.i] = 'predict'; one(); return; } box.append(h('p', { class: 'muted' }, 'Nothing to prove for these stages yet.')); return; }
      let r = Math.random() * p.reduce((a, it) => a + weight(it), 0);
      const it = p.find((t) => (r -= weight(t)) <= 0) || p[0];
      last = it.key; if (focus) proveSeen.push(it.id);
      const L = byId[it.id], [code, out] = P[it.id], w = W[it.id];
      const ans = SD.pyShuffle({ q: '', opts: [out, ...G[it.id]], a: 0 });
      const why = h('div', { class: 'nd-q-why' });
      const opts = h('div', { class: 'nd-q-opts' });
      ans.opts.forEach((o, k) => opts.append(h('button', { type: 'button', class: 'nd-q-opt', onclick: () => {
        if (opts.dataset.done) return;
        opts.dataset.done = '1';
        mark(it.key, k === ans.a ? 1 : 0);
        [...opts.children].forEach((b, j) => { b.classList.toggle('right', j === ans.a); b.classList.toggle('wrong', j === k && k !== ans.a); });
        why.innerHTML = '';
        why.append(h('div', null, k === ans.a ? '✅ Right! ' : '❌ Not this time. ', h('b', null, 'The wrong idea: '), h('span', { html: w[0] })),
          h('div', { style: { marginTop: '6px' }, html: w[1] }),
          h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + w[2] }),
          h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '▶ Run it and see for yourself'), SD.pyCode(code, 'py', out), SD.pyChallengeBox ? SD.pyChallengeBox(it.id) : null,
          h('div', { style: { marginTop: '12px' } },
            h('button', { class: 'btn primary', type: 'button', onclick: deal }, nextLabel('Next one →')), ' ',
            h('a', { class: 'btn', href: '#/learn/' + L.id + ':explain' }, '🗣️ Explain it yourself')));
      } }, h('pre', { class: 'py-guess-out' }, o === '' ? '(nothing is printed)' : o))));
      box.append(h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)),
        h('div', { class: 'prompt' }, '🧪 What does this code print?'), SD.pyCode(code.replace(/[ \t]+#[^\n"']*$/gm, ''), 'py', null, { norun: true }),   // end-of-line comments give the answer away: shown after you pick
        h('p', { class: 'muted small' }, focus ? `Again ${proveSeen.length} of ${proveFocus.length} · pick one, then run it for real.` : 'Pick one. Then run it for real.'), opts, why);
    }
    // ❌/✅ Which is right? Two snippets (a common mistake and its fix) in random order: pick the correct one, then see both outputs and why.
    function which() {
      box.innerHTML = '';
      const byId = SD.pyById(), WR = SD.pyWrongRight || {};
      const doneOnly = mode !== 'daily' && SD.store.get('py-which-done', false);   // "Only lessons I've finished" (the daily round always is)
      const items = Object.keys(WR).filter((id) => byId[id] && sel.has(byId[id].stage) && (!doneOnly || SD.pyDone.has(id))).map((id) => ({ id, key: 'which:' + id }));
      const doneSwitch = mode === 'daily' ? null : h('div', { class: 'py-which-switch small' },
        SD.kit.toggle('Only lessons I’ve finished', (v) => { SD.store.set('py-which-done', v); last = null; deal(); }, doneOnly),
        h('span', { class: 'muted' }, ` · ${items.length} of ${Object.keys(WR).filter((id) => byId[id] && sel.has(byId[id].stage)).length} lessons with traps`));
      const todays = mode === 'daily' ? SD.pyDailyWhichPick([...sel], daily.keys.filter(Boolean).map((k) => k.split(':')[1])) : null;
      if (mode === 'daily' && !todays) { daily.plan[daily.i] = 'spot'; one(); return; }   // nothing left for today: the spot step instead
      const p = items.filter(fresh);
      if (!p.length && !todays) {
        box.append(doneSwitch, h('p', { class: 'muted' }, doneOnly ? 'No finished lesson with traps in these stages yet. Finish a lesson, pick other stages, or switch this off.' : 'No wrong-vs-right pairs for these stages yet.'));
        return;
      }
      let r = Math.random() * p.reduce((a, it) => a + weight(it), 0);
      const it = todays ? { id: todays, key: 'which:' + todays } : p.find((t) => (r -= weight(t)) <= 0) || p[0];
      last = it.key;
      const L = byId[it.id], list = WR[it.id], seen = (SD._whichLast = SD._whichLast || {});
      let pi = Math.floor(Math.random() * list.length);
      if (list.length > 1 && pi === seen[it.id]) pi = (pi + 1) % list.length;   // a lesson with 2+ pairs: not the same one twice in a row
      seen[it.id] = pi;
      const x = list[pi];
      if (mode === 'daily') (daily.whichShown = daily.whichShown || {})[it.id] = pi;   // the end screen repeats a missed trap's rule
      const clean = (c) => c.replace(/[ \t]+#[^\n"']*$/gm, '');   // end-of-line comments give the answer away
      const rightFirst = Math.random() < 0.5, order = rightFirst ? ['right', 'wrong'] : ['wrong', 'right'];
      const why = h('div', { class: 'nd-q-why' });
      const cols = h('div', { class: 'py-wr-cols py-which', 'data-pair': pi });
      const pick = (k) => {
        if (cols.dataset.done) return;
        cols.dataset.done = '1';
        const ok = order[k] === 'right';
        mark(it.key, ok ? 1 : 0);
        [...cols.children].forEach((c, j) => { c.classList.add(order[j] === 'right' ? 'right' : 'wrong'); c.querySelector('button').disabled = true;
          c.append(h('div', { class: 'py-wr-tag' }, order[j] === 'right' ? '✅ Right — it prints:' : /^\w+(Error|Exception)\b/.test(x.wrongOut) ? '❌ Wrong — Python stops with:' : '❌ Wrong — it prints:'), h('pre', { class: 'py-wr-out' }, order[j] === 'right' ? x.rightOut : x.wrongOut)); });
        why.innerHTML = '';
        why.append(h('div', null, ok ? '✅ Yes! ' : '❌ Not this time. ', h('span', { html: x.en })),
          h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + x.hi }),
          h('div', { style: { marginTop: '12px' } },
            h('button', { class: 'btn primary', type: 'button', onclick: deal }, nextLabel('Next pair →')), ' ',
            h('a', { class: 'btn', href: '#/learn/' + L.id }, '📗 Open the lesson')));
      };
      order.forEach((side, k) => cols.append(h('div', { class: 'py-which-opt' },
        h('div', { class: 'mini-title' }, k ? 'B' : 'A'),
        SD.pyCode(clean(side === 'right' ? x.right : x.wrongShow || x.wrong), 'py', null, { norun: true }),
        h('button', { class: 'btn', type: 'button', onclick: () => pick(k) }, `This one is right (${k ? 'B' : 'A'})`))));
      box.append(doneSwitch, h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)),
        h('div', { class: 'prompt' }, '❌/✅ One of these has a common mistake. Which one is right?'),
        h('p', { class: 'muted small' }, 'Read both carefully. Think about what each one prints.'), cols, why);
    }
    // ✏️ Change it: one challenge at a time — edit the code until it prints the target. Unsolved ones first.
    // 📋 every challenge, grouped by stage, with your status: pick one yourself
    function changeList(all, current) {
      const byId = SD.pyById(), rate = SD.store.get('py-rate', {});
      const st0 = (id) => rate['chal:' + id];
      const done = all.filter((id) => st0(id) === 1).length;
      const groups = Object.keys(st()).map((k) => [k, SD.py.filter((l) => l.stage === k && all.includes(l.id))]).filter(([, ls]) => ls.length);
      return h('details', { class: 'py-chal-list' },
        h('summary', null, `📋 All ${all.length} challenges · ${done} solved — pick one yourself`),
        h('p', { class: 'muted small' }, '✅ solved · 🔴 tried, not solved yet · ⚪ new. ', h('span', { lang: 'hi' }, '🇮🇳 कोई भी challenge खुद चुनिए।')),
        ...groups.map(([k, ls]) => h('div', { class: 'py-chal-group' },
          h('div', { class: 'mini-title' }, `${st()[k].emoji} ${st()[k].name} · ${ls.filter((l) => st0(l.id) === 1).length}/${ls.length}`),
          h('div', { class: 'py-errlinks' }, ...ls.map((l) => h('a', { class: 'tag' + (l.id === current ? ' on' : ''), href: '#/practice/change:' + l.id, 'aria-current': l.id === current ? 'true' : null,
            title: st0(l.id) === 1 ? 'solved' : st0(l.id) === 0 ? 'tried, not solved yet' : 'new' },
            (st0(l.id) === 1 ? '✅ ' : st0(l.id) === 0 ? '🔴 ' : '⚪ ') + l.title.split(':')[0]))))));
    }
    function changeit() {
      box.innerHTML = '';
      const byId = SD.pyById(), C = SD.pyChallenge || {}, rate = SD.store.get('py-rate', {});
      const all = Object.keys(C).filter((id) => byId[id] && sel.has(byId[id].stage));
      const inDaily = mode === 'daily', todays = inDaily ? SD.pyDailyChangePick([...sel], daily.keys.filter(Boolean).map((k) => k.split(':')[1])) : null;
      if (inDaily && !todays) { daily.plan[daily.i] = 'bugs'; one(); return; }   // nothing left to change today: the bug step instead
      if (!all.length) { box.append(h('p', { class: 'muted' }, 'No challenges for these stages yet.')); return; }
      const open = all.filter((id) => rate['chal:' + id] !== 1), pool = (open.length ? open : all).filter((id) => 'chal:' + id !== last);
      const focus = !inDaily && changeFocus && all.includes(changeFocus) ? changeFocus : null; changeFocus = null;
      const id = todays || focus || (pool.length ? pool : all)[Math.floor(Math.random() * (pool.length || all.length))];
      last = 'chal:' + id;
      const L = byId[id], solved = all.length - open.length;
      const next = h('div', { class: 'recall-actions', style: { justifyContent: 'flex-start' } },
        inDaily ? null : h('button', { class: 'btn', type: 'button', onclick: deal }, open.length > 1 || !open.length ? 'Another challenge ↻' : 'Skip ↻'));
      box.append(h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)),
        h('p', { class: 'muted small' }, inDaily ? '✏️ Change it: you finished this lesson — now fix the code yourself. Stuck? Use 💭 Hint, or Skip ›.' : open.length ? `✏️ ${solved} of ${all.length} solved · change the code until it prints the target.` : `🎉 All ${all.length} solved. Practise any of them again.`),
        SD.pyChallengeBox(id, { onDone: (ok) => { if (inDaily && daily.got[last] !== 1) daily.got[last] = ok ? 1 : 0;
          if (ok && !next.querySelector('.primary')) next.prepend(h('button', { class: 'btn primary', type: 'button', onclick: deal }, nextLabel('Next challenge →'))); } }),
        next,
        inDaily ? null : changeList(all, id));
    }
    function bugs() {
      box.innerHTML = '';
      const byId = SD.pyById();
      const items = (SD.pyErrors || []).filter((x) => byId[x.lesson] && sel.has(byId[x.lesson].stage)).map((x) => ({ x, key: 'bug:' + x.id }));
      const p = items.filter(fresh);
      if (!p.length) { box.append(h('p', { class: 'muted' }, 'No bugs for these stages yet.')); return; }
      let r = Math.random() * p.reduce((a, it) => a + weight(it), 0);
      const it = p.find((t) => (r -= weight(t)) <= 0) || p[0];
      last = it.key;
      const x = it.x, L = byId[x.lesson];
      const q = SD.pyBugQuestion(x);
      const why = h('div', { class: 'nd-q-why' });
      const opts = h('div', { class: 'nd-q-opts' });
      q.opts.forEach((o, k) => opts.append(h('button', { type: 'button', class: 'nd-q-opt', html: `<code>${o.title}</code>`, onclick: async () => {
        if (opts.dataset.done) return;
        opts.dataset.done = '1';
        mark(it.key, k === q.a ? 1 : 0);
        [...opts.children].forEach((b, j) => { b.classList.toggle('right', j === q.a); b.classList.toggle('wrong', j === k && k !== q.a); });
        why.innerHTML = '';
        const real = h('pre', { class: 'py-err' }, 'Running it in Python…');
        why.append(h('div', null, k === q.a ? '✅ Right! ' : '❌ Not this time. ', h('span', { html: x.means })),
          h('div', { class: 'py-rem-hi', html: '🇮🇳 ' + x.hi }),
          h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'What Python really says (last line)'), real,
          h('div', { class: 'mini-title' }, '✅ The fix'), SD.pyCode(x.fix, 'py'),
          h('div', { style: { marginTop: '12px' } }, h('button', { class: 'btn primary', type: 'button', onclick: deal }, nextLabel('Next bug →')), ' ', h('a', { class: 'btn', href: '#/errors/' + x.id }, '🩺 More about this error')));
        const res = await SD.pyRun(x.bad);
        real.textContent = SD.pyErrLine(res.out) || res.out;
      } })));
      box.append(h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)),
        h('div', { class: 'prompt' }, '🐞 This code crashes. Which error will Python show?'),
        SD.pyCode(x.bad, 'py', null, { norun: true }), opts, why);
    }
    // ---- 🔮 Predict the output: read short code, type what it prints, compare line by line ----
    function predict() {
      box.innerHTML = '';
      const p = SD.pyPredictPool([...sel]).filter(fresh);
      if (!p.length) { box.append(h('p', { class: 'muted' }, 'No examples for these stages yet.')); return; }
      let r = Math.random() * p.reduce((a, it) => a + weight(it), 0);
      const it = p.find((t) => (r -= weight(t)) <= 0) || p[0];
      last = it.key;
      const ta = h('textarea', { class: 'py-edit py-pred-in', rows: Math.max(2, it.out.split('\n').length), spellcheck: 'false', placeholder: 'Type the output here, one line per print()…' });
      const after = h('div');
      const grade = (v) => { mark(it.key, v); deal(); };
      const check = h('button', { class: 'btn primary', type: 'button', onclick: () => {
        const cmp = SD.pyPredictCompare(ta.value, it.out);
        top.remove(); ta.readOnly = true;
        after.append(h('p', null, cmp.exact ? '✅ Exactly right!' : `${cmp.right} of ${cmp.total} line${cmp.total === 1 ? '' : 's'} right. Look at the ❌ lines — quotes, spaces and brackets count.`),
          SD.pyPredictTable(cmp),
          h('div', { class: 'recall-actions' }, cmp.exact
            ? h('button', { class: 'btn primary', type: 'button', onclick: () => grade(1) }, nextLabel('Next →'))
            : [h('button', { class: 'btn big bad', type: 'button', onclick: () => grade(0) }, '😅 I missed it'), h('button', { class: 'btn big good', type: 'button', onclick: () => grade(1) }, '😎 Close enough')]),
          it.why ? h('p', { class: 'py-pred-why', html: '💡 ' + it.why }) : null,
          it.why && (SD.pyPredictWhyHi || {})[it.h] ? h('p', { class: 'py-rem-hi', html: '🇮🇳 ' + SD.pyPredictWhyHi[it.h] }) : null,
          h('p', { class: 'small muted' }, 'Want to see it run? Open the lesson: ', h('a', { href: '#/learn/' + it.l.id }, it.l.e + ' ' + it.l.title)));
      } }, 'Check');
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); check.click(); } });
      const top = h('div', { class: 'recall-actions' }, check, h('button', { class: 'btn', type: 'button', onclick: deal }, 'Skip ↻'));
      box.append(h('div', { class: 'kind' }, st()[it.l.stage].emoji, ' ', h('a', { href: '#/learn/' + it.l.id }, it.l.title), h('span', { class: 'muted' }, ' · ', it.h)),
        h('div', { class: 'prompt' }, '🔮 What does this code print?'),
        SD.pyCode(it.code, 'py', null, { norun: true }), ta, top, after);
      ta.focus();
    }
    // ---- 🧪 Fix the failing test: edit buggy code until pytest passes (runs real pytest in the browser) ----
    function fixtest() {
      box.innerHTML = '';
      const by = SD.pyById();
      const items = (SD.pyFixTests || []).map((x) => ({ x, l: by[x.lesson], key: `fix:${x.lesson}:${x.id}` })).filter((it) => it.l && sel.has(it.l.stage)).filter(fresh);
      if (!items.length) { box.append(h('p', { class: 'muted' }, 'No fix-the-test tasks for these stages yet — try 🌱 First steps, 🧺 Collections, 🧩 Functions or 💼 Python at work.')); return; }
      let r = Math.random() * items.reduce((a, it) => a + weight(it), 0);
      const it = (pin && items.find((t) => t.x.id === pin)) || items.find((t) => (r -= weight(t)) <= 0) || items[0];
      pin = null; last = it.key;
      box.append(h('div', { class: 'kind' }, st()[it.l.stage].emoji, ' ', h('a', { href: '#/learn/' + it.l.id }, it.l.title), h('span', { class: 'muted' }, ' · ', it.x.title)));
      SD.pyFixView(box, it.x, (v) => { if (v != null) mark(it.key, v); deal(); });
    }
    // ---- 🎧 Listen and fill: hear a lesson's Remember line, type the missing word ----
    function listen() {
      box.innerHTML = '';
      const items = SD.pyOrdered().filter((l) => sel.has(l.stage) && l.remember).map((l) => ({ l, key: 'listen:' + l.id })).filter(fresh);
      if (!items.length) { box.append(h('p', { class: 'muted' }, 'No rules for these stages yet.')); return; }
      let r = Math.random() * items.reduce((a, it) => a + weight(it), 0);
      const it = items.find((t) => (r -= weight(t)) <= 0) || items[0];
      last = it.key;
      const L = it.l, cz = SD.pyCloze(L.remember);
      if (!cz) { deal(); return; }
      const say = SD.pySayBtn ? SD.pySayBtn(() => L.remember, 'Listen to the rule') : null;
      const after = h('div');
      const check = h('button', { class: 'btn primary', type: 'button', onclick: () => {
        const ok = cz.input.value.trim().toLowerCase() === cz.answer.toLowerCase();
        cz.input.readOnly = true; cz.input.size = Math.max(cz.input.size, cz.input.value.length + 1); cz.input.classList.add(ok ? 'ok' : 'bad'); top.remove();
        const hi = (SD.pyRememberHi || {})[L.id];
        after.append(h('p', null, ok ? '✅ Right: ' : '❌ The word is: ', h('b', null, cz.answer), ok ? '' : cz.input.value.trim() ? ` (you wrote “${cz.input.value.trim()}”)` : ''),
          hi ? h('p', { class: 'py-rem-hi', html: '🇮🇳 ' + hi }) : null,
          h('div', { class: 'recall-actions' }, ok ? h('button', { class: 'btn primary', type: 'button', onclick: () => mark(it.key, 1) || deal() }, 'Next →')
            : [h('button', { class: 'btn big bad', type: 'button', onclick: () => { mark(it.key, 0); deal(); } }, '😅 I missed it'), h('button', { class: 'btn big good', type: 'button', onclick: () => { mark(it.key, 1); deal(); } }, '😎 Only a typo')]));
      } }, 'Check');
      cz.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check.click(); } });
      const top = h('div', { class: 'recall-actions' }, check, h('button', { class: 'btn', type: 'button', onclick: deal }, 'Skip ↻'));
      box.append(h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)),
        h('div', { class: 'prompt' }, '🎧 ', SD.pyCanSay ? 'Listen to the rule, then type the missing word.' : 'Type the missing word.', ' ', say),
        h('div', { class: 'ag-remember py-listen' }, cz.node), top, after);
      if (SD.pyCanSay && SD.store.get('py-listen-auto', true)) setTimeout(() => { if (box.contains(say)) say.click(); }, 300);
      cz.input.focus();
    }
    // ---- 📊 Which chart?: read matplotlib code, pick the picture (py-chartquiz.js) ----
    function chartq() {
      box.innerHTML = '';
      const L = SD.pyById().charts;
      if (!L || !sel.has(L.stage)) { box.append(h('p', { class: 'muted' }, 'Chart questions belong to the ', st().work ? st().work.emoji + ' ' + st().work.name : 'work', ' stage — switch it on above.')); return; }
      const items = SD.pyChartQs.filter(fresh);
      let r = Math.random() * items.reduce((a, it) => a + weight(it), 0);
      const it = items.find((t) => (r -= weight(t)) <= 0) || items[0];
      last = it.key;
      box.append(h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/charts' }, L.title)),
        h('div', { class: 'prompt' }, '📊 Which picture does this code draw? Read it line by line: chart type, order, numbers, title.'));
      SD.pyChartQView(box, it, (v, after) => { mark(it.key, v); after.append(h('div', { class: 'recall-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: deal }, 'Next →'))); });
    }
    // ---- 🧩 Rebuild a chart: order code tiles to draw the target (py-rebuild.js) ----
    function rebuild() {
      box.innerHTML = '';
      const L = SD.pyById().charts;
      if (!L || !sel.has(L.stage)) { box.append(h('p', { class: 'muted' }, 'Chart drills belong to the ', st().work ? st().work.emoji + ' ' + st().work.name : 'work', ' stage — switch it on above.')); return; }
      const items = SD.pyRebuildQs().filter(fresh);
      let r = Math.random() * items.reduce((a, it) => a + weight(it), 0);
      const it = items.find((t) => (r -= weight(t)) <= 0) || items[0];
      last = it.key;
      box.append(h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/charts' }, L.title)),
        h('div', { class: 'prompt' }, '🧩 Rebuild the target chart: click the code tiles in the right order. Careful — some tiles are traps.'));
      const v = SD.pyRebuildView(box, it, (g) => mark(it.key, g));
      v.setNext(() => h('button', { class: 'btn primary', type: 'button', onclick: deal }, 'Next →'));
      box.append(h('div', { class: 'recall-actions' }, h('button', { class: 'btn', type: 'button', onclick: deal }, 'Skip ↻')));
    }
    // ---- 📌 Rule cards: spaced review of each lesson's Remember line ----
    function rules() {
      box.innerHTML = '';
      const deck = SD.pyRuleDeck([...sel], ruleExtra);
      if (ruleFocus && !deck.cards.some((c) => c.l.id === ruleFocus)) ruleFocus = null;
      // one lesson picked on purpose: all its new cards are open, whatever today's limit
      const cards = ruleFocus ? deck.cards.filter((c) => c.l.id === ruleFocus).map((c) => (c.fresh ? { ...c, due: true } : c)) : deck.cards;
      const due = cards.filter((c) => c.due).sort((a, b) => (a.fresh ? 1 : 0) - (b.fresh ? 1 : 0)), fl = ruleFocus && cards[0].l;   // reviews first, then new
      const held = ruleFocus ? 0 : deck.held;
      const head = h('div', null,
        h('div', { class: 'py-rule-count muted small' }, fl ? `Only ${fl.e} ${fl.title}: ${cards.length} card${cards.length === 1 ? '' : 's'} · ${due.length} due today`
          : (deck.mine ? `Your deck: ${deck.cards.length} rule${deck.cards.length === 1 ? '' : 's'} from lessons you marked done · ${due.length} due today` : `No lessons marked done yet, so all rules are shown · ${due.length} due today. Mark lessons done to build your own deck.`)
            + (held ? ` · ${held} new card${held === 1 ? '' : 's'} wait for the next days (${RULES_NEW_PER_DAY} new a day)` : '')),
        SD.pyRuleDeckView(deck.cards, ruleFocus, (id) => { ruleFocus = id; rules(); }));
      if (!due.length) {
        const next = cards.map((c) => c.state.due).filter(Boolean).sort()[0];
        box.append(head, h('div', { class: 'prompt' }, fl ? `🎉 No ${fl.title} cards due.` : held ? `🎉 Done for today: ${deck.newToday} new card${deck.newToday === 1 ? '' : 's'} and every review.` : '🎉 All caught up!'),
          h('p', { class: 'muted' }, held ? 'New cards come in small groups so they stick. Come back tomorrow, or:' : next ? `The next card is due on ${next}.` : ''),
          h('div', { class: 'recall-actions' },
            held ? h('button', { class: 'btn primary', type: 'button', onclick: () => { ruleExtra += 5; rules(); } }, '➕ 5 more new cards') : null,
            h('button', { class: 'btn', type: 'button', onclick: () => show(cards[Math.floor(Math.random() * cards.length)], head) }, 'Practise one anyway ↻')));
        return;
      }
      show(due[0], head);
    }
    // ☀️ daily step: one due rule card (reviews first); graded into the normal spaced schedule. Knew it / Almost count as right.
    function dailyRule() {
      const due = SD.pyRuleDeck([...sel]).cards.filter((c) => c.due && !daily.keys.includes(`rule:${c.l.id}:${c.id}`)).sort((a, b) => (a.fresh ? 1 : 0) - (b.fresh ? 1 : 0));
      if (!due.length) { daily.plan[daily.i] = 'predict'; one(); return; }   // nothing due any more (e.g. a stage switched off): a predict question instead
      const c = due[0], key = `rule:${c.l.id}:${c.id}`;
      show(c, h('div', { class: 'muted small' }, c.fresh ? '📌 A new rule card from your lessons.' : '📌 A rule card due for review.'),
        (g) => { last = key; daily.got[key] = g >= 1 ? 1 : 0; SD.pyLogAnswer(key, daily.got[key]); deal(); });
    }
    // ☀️ daily step: answer one colleague question in your own words. Right = all key ideas, or all but one.
    function dailyExplain() {
      const it = SD.pyDailyExplainPick([...sel], daily.keys.filter(Boolean).map((k) => k.split(':')[1]));
      if (!it) { daily.plan[daily.i] = 'predict'; one(); return; }
      const L = it.l, key = `explain:${L.id}`;
      box.innerHTML = '';
      const next = h('div', { class: 'recall-actions' });
      const card = SD.pyExplainCard(L, { onCheck: (hit, total) => {
        const first = daily.got[key] == null;
        daily.got[key] = hit >= Math.max(1, total - 1) ? 1 : 0;
        if (first) SD.pyLogAnswer(key, daily.got[key]);
        if (!next.firstChild) next.append(h('button', { class: 'btn primary', type: 'button', onclick: () => { last = key; deal(); } }, nextLabel('Next ›')));
      } });
      box.append(h('div', { class: 'muted small' }, it.state === 'part' ? `🗣️ You covered ${it.hit} of ${it.total} key ideas last time. Try to say all of them.` : it.state === 'full' ? '🗣️ You answered this before. Can you say it again without looking?' : '🗣️ Explain it back: answer like you are talking to a colleague.'),
        h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)), card, next);
      const ta = card.querySelector('textarea'); if (ta) ta.focus({ preventScroll: true });
    }
    function show(c, head, after) {
      box.innerHTML = '';
      const L = c.l, x = c.x, hi = x ? x.hi : (SD.pyRememberHi || {})[L.id];
      const back = h('div', { class: 'py-rule-back', hidden: true }, h('div', { class: 'ag-remember' + (x ? ' py-rule-x' : '') }, h('span', { class: 'r-label' }, '📌 Remember'),
        h('div', { class: 'py-rem-body' }, h('p', { html: x ? x.rule : L.remember }),
          x && (SD.pyRuleExtraSetup || {})[L.id] ? h('details', { class: 'small' }, h('summary', { class: 'muted' }, 'The data in the example'), h('pre', null, SD.pyRuleExtraSetup[L.id].trim())) : null,
          x ? SD.pyCode(x.code, 'py', x.out, { norun: true }) : null,
          hi ? h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + hi }) : null)));
      const actions = h('div', { class: 'recall-actions' });
      const grade = (g) => { SD.pyRuleGrade(c.id, g); (after || rules)(g); };
      actions.append(h('button', { class: 'btn primary', type: 'button', onclick: () => {
        back.hidden = false; actions.innerHTML = '';
        [['😅 Forgot', 0, 'bad'], ['🙂 Almost', 1, ''], ['😎 Knew it', 2, 'good']].forEach(([t, g, cls]) => actions.append(h('button', { class: 'btn big ' + cls, type: 'button', onclick: () => grade(g) }, t, h('span', { class: 'muted small' }, ' · ' + SD.pyRuleNextText(c.id, g)))));
      } }, 'Show the rule'));
      box.append(head, h('div', { class: 'kind' }, st()[L.stage].emoji, ' ', h('a', { href: '#/learn/' + L.id }, L.title)),
        x ? h('div', { class: 'prompt', html: L.e + ' ' + x.q }) : h('div', { class: 'prompt' }, L.e, ' What is the key rule of this lesson?'),
        h('p', { class: 'muted small' }, 'Say it out loud, or write it down, in your own words (English or Hindi). Then check.'), back, actions);
    }
    deal();
  };

  // Spaced review state for rule cards: { lessonId: { box, due: 'YYYY-MM-DD' } }
  const GAPS = [1, 3, 7, 21, 60];
  const RULES_NEW_PER_DAY = 10;   // new rule cards per day, so finishing many lessons does not bring 50+ cards at once
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const nextBox = (s, g) => (g === 0 ? 0 : g === 1 ? (s.box || 0) : Math.min((s.box ?? 0) + 1, GAPS.length - 1));
  Object.assign(SD, { pyGaps: GAPS, pyToday: today, pyAddDays: addDays, pyNextBox: nextBox });   // shared with 🃏 word cards
  SD.pyRuleDeck = (stages, extra = 0) => {   // extra: "➕ 5 more" raises today's new-card limit
    const state = SD.store.get('py-rules', {});
    let ls = SD.pyOrdered().filter((l) => l.remember && stages.includes(l.stage));
    const mine = ls.some((l) => SD.pyDone.has(l.id));
    const t = today();
    const card = (l, id, x) => ({ l, x, id, state: state[id] || {}, due: !state[id] || state[id].due <= t });
    // each lesson's own card, then its extra cards (SD.pyRuleExtra), keyed x:<lesson>:<id>
    let cards = ls.flatMap((l) => [card(l, l.id), ...(SD.pyRuleExtra || []).filter((x) => x.lesson === l.id).map((x) => card(l, `x:${l.id}:${x.id}`, x))]);
    if (mine) cards = cards.filter((c) => SD.pyDone.has(c.l.id) || state[c.id]);
    // new cards come in small groups: only the first few never-reviewed cards (lesson order) count as due today
    const newToday = Object.values(state).filter((s) => s.first === t).length;
    const newLeft = Math.max(0, RULES_NEW_PER_DAY + extra - newToday);
    let left = newLeft, held = 0;
    cards.forEach((c) => { if (!c.state.due) { c.fresh = true; c.due = left-- > 0; if (!c.due) held++; } });
    return { mine, cards, newToday, newLeft, held };
  };
  SD.pyRuleGrade = (id, g) => {
    const state = SD.store.get('py-rules', {});
    const s = state[id] || {}, b = nextBox(s, g);
    state[id] = { box: b, due: addDays(GAPS[b]), first: s.first || (s.due ? undefined : today()) };   // first: counts toward today's new cards
    SD.store.set('py-rules', state);
  };
  // how well a card is known, from its review box (gaps 1, 3, 7, 21, 60 days)
  SD.pyRuleLevels = [['new', 'new', 'never reviewed'], ['weak', 'weak', 'forgot last time (back tomorrow)'], ['learning', 'learning', 'gap of 3–7 days'], ['strong', 'strong', 'gap of 21–60 days']];
  SD.pyRuleLevel = (s) => (!s || !s.due ? 'new' : s.box >= 3 ? 'strong' : s.box >= 1 ? 'learning' : 'weak');
  // 🗂️ My deck: one row per lesson — cards, due today, and a bar of new / weak / learning / strong. Tap a row to review only that lesson.
  SD.pyRuleDeckView = (cards, focus, pick) => {
    const by = new Map();
    cards.forEach((c) => { if (!by.has(c.l.id)) by.set(c.l.id, { l: c.l, cards: [] }); by.get(c.l.id).cards.push(c); });
    const rows = [...by.values()];
    const total = { new: 0, weak: 0, learning: 0, strong: 0 };
    cards.forEach((c) => total[SD.pyRuleLevel(c.state)]++);
    const bar = (cs) => { const n = { new: 0, weak: 0, learning: 0, strong: 0 }; cs.forEach((c) => n[SD.pyRuleLevel(c.state)]++);
      return h('div', { class: 'py-deck-bar', title: SD.pyRuleLevels.map(([k]) => `${n[k]} ${k}`).join(' · ') }, SD.pyRuleLevels.filter(([k]) => n[k]).map(([k]) => h('i', { class: 'lv-' + k, style: { flex: n[k] } }))); };
    return h('details', { class: 'py-deck', open: !!focus },
      h('summary', null, h('b', null, '🗂️ My deck'), h('span', { class: 'muted small' }, ` · ${rows.length} lesson${rows.length === 1 ? '' : 's'}, ${cards.length} cards · ${total.strong} strong, ${total.weak} weak, ${total.new} new`)),
      h('div', { class: 'py-deck-legend small' }, SD.pyRuleLevels.map(([k, label, what]) => h('span', { title: what }, h('i', { class: 'lv-' + k }), ' ', label))),
      focus ? h('button', { class: 'btn small', type: 'button', onclick: () => pick(null) }, '← All lessons') : null,
      h('div', { class: 'py-deck-rows' }, rows.map((r) => {
        const due = r.cards.filter((c) => c.due).length;
        return h('button', { class: 'py-deck-row' + (r.l.id === focus ? ' on' : ''), type: 'button', onclick: () => pick(r.l.id), title: 'Review only these cards' },
          h('span', { class: 'py-deck-name' }, r.l.e, ' ', r.l.title),
          h('span', { class: 'muted small' }, `${r.cards.length} card${r.cards.length === 1 ? '' : 's'}`),
          h('span', { class: 'py-deck-due' + (due ? ' has' : '') }, due ? `${due} due` : '✓'),
          bar(r.cards));
      })));
  };
  // the lessons to review first: most weak cards (forgot last time), then most reviewed cards that are due again.
  // Never-reviewed cards do not count — a topic is only "weak" after you tried it.
  SD.pyRuleWeakest = (n = 3) => {
    const by = new Map();
    SD.pyRuleDeck(Object.keys(SD.pyStages)).cards.forEach((c) => {
      if (!by.has(c.l.id)) by.set(c.l.id, { l: c.l, cards: 0, weak: 0, due: 0 });
      const r = by.get(c.l.id); r.cards++;
      if (SD.pyRuleLevel(c.state) === 'weak') r.weak++;
      if (c.state.due && c.due) r.due++;
    });
    return [...by.values()].filter((r) => r.weak || r.due).sort((a, b) => b.weak - a.weak || b.due - a.due).slice(0, n);
  };
  SD.pyRuleNextText = (id, g) => { const n = GAPS[nextBox(SD.store.get('py-rules', {})[id] || {}, g)]; return n === 1 ? 'tomorrow' : `in ${n} days`; };
})(window.SD);
