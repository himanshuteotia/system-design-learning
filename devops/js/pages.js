// DevOps pages: track hub, Azure roadmap, one lesson, CLI cheat sheet, quiz, glossary.
(function (SD) {
  'use strict';
  const { h } = SD;
  const dv = SD.dv;
  const mods = dv.mods;
  const levelName = ['', 'Beginner', 'Intermediate', 'Advanced'];
  const levelDots = (n) => h('span', { class: 'lvl lvl-' + n, title: levelName[n] }, '●'.repeat(n) + '○'.repeat(3 - n), ' ', levelName[n]);
  const modChip = (k) => h('span', { class: 'cat-chip', 'data-cat': mods[k].color }, mods[k].e, ' ', mods[k].name);
  const section = (title, id, ...kids) => h('div', { class: 'section', id }, h('div', { class: 'section-title' }, title), ...kids);
  const strip = (t) => String(t).replace(/<[^>]+>/g, '');

  // ================= Hub: all DevOps tracks =================
  SD.pages.home = (app) => {
    const core = SD.dvCore.flatMap((p) => p.ids), n = core.filter((id) => dv.done.has(id)).length, total = core.length;
    app.append(h('section', { class: 'hero' },
      h('h1', null, 'DevOps, ', h('em', null, 'step by step'), '.'),
      h('p', { class: 'lead' }, 'DevOps is how a team gets code from a laptop to real users quickly and safely — and keeps it running. It is a loop, not a job title: every change goes round it, and automation makes each lap faster and less scary.'),
      h('div', { class: 'devops-loop' }, ['📋 Plan', '💻 Code', '🔨 Build', '🧪 Test', '📦 Release', '🚀 Deploy', '⚙️ Operate', '📈 Monitor'].map((x, i, a) =>
        [h('span', { class: 'chain-chip' }, x), i < a.length - 1 ? h('span', { class: 'chain-arrow' }, '→') : h('span', { class: 'chain-arrow' }, '↺')]))));

    app.append(section('🧭 Tracks', null, h('div', { class: 'track-grid' }, dv.tracks.map((t) => {
      const live = t.live;
      const kids = [
        h('span', { class: 'track-tag' }, live ? 'Start here' : 'Coming next'),
        h('div', { class: 't-emoji' }, t.e), h('h3', null, t.name), h('p', null, t.blurb),
      ];
      if (live) kids.push(h('div', { class: 'progress' }, h('i', { style: { width: (total ? 100 * n / total : 0) + '%' } })), h('span', { class: 'small muted' }, `${n} of ${total} core lessons done`));
      return live ? h('a', { class: 'track-card live', href: '#/' + t.id }, kids) : h('div', { class: 'track-card soon' }, kids);
    }))));

    app.append(section('🗺️ Why Azure first, and how the track is built', null, h('div', { class: 'grid grid-2' },
      h('div', { class: 'card' }, h('h3', null, '☁️ Cloud before tools'), h('p', { class: 'muted' }, 'Pipelines, containers and Terraform all deploy to somewhere. Learning one cloud properly — its identity model, networking and deployment options — makes every later DevOps tool make sense.')),
      h('div', { class: 'card' }, h('h3', null, '🧩 Every lesson has the same shape'), h('ul', { class: 'plain-list' },
        h('li', null, '🎬 A situation from a small lamp shop, and a first guess'),
        h('li', null, '✋ One idea per screen, with a question after each'),
        h('li', null, '🗣️ Say it in your own words, then do a small task'),
        h('li', null, '📚 Full notes below, with commands, labs and playgrounds'))))));
  };

  // ================= Guided lessons (js/guide.js) =================
  SD.guide.setup({
    site: 'dv', homeHref: '#/azure', href: (id) => '#/l/' + id, core: SD.dvCore,
    done: { has: (id) => dv.done.has(id), set: (id) => dv.done.toggle(id) },
    code: (c, lang, title) => dv.code(title || '', c, lang),
    // v.from = show that lesson's own diagram; otherwise a playground by id
    play: (box, v) => SD.diag.render(box, v.from ? dv.byId()[v.from].d : { type: 'widget', id: v.id, opts: v.opts }),
  });
  SD.pages.review = SD.guide.review;

  // ================= Azure: the next step and the core path =================
  SD.pages.azure = (app) => SD.guide.home(app, {
    title: 'Learn Azure, <em>one small step at a time</em>.',
    lead: 'Short lessons, one idea per screen, a question after each idea. You move a small lamp shop to Azure, and then you give it an AI agent. An Azure account helps, but you can learn without one.',
    moreLabel: `Show everything: all ${dv.lessons.length} lessons, notes, quiz and more`,
    moreNote: 'You don’t need this to learn the basics. Use it later, when you look for something.',
    more: everything,
  });

  // ================= The full roadmap (behind the button) =================
  function everything(app) {
    const all = dv.ordered();
    const n = dv.done.count();
    app.append(h('div', { class: 'section' }, h('h2', null, 'Everything'),
      h('p', { class: 'muted' }, `${all.length} lessons in ${Object.keys(mods).length} modules. ${n} done.`),
      h('div', { class: 'w-row' }, [['#/map', '🗺️ Big picture'], ['#/notes', '📝 Notes'], ['#/cli', '⌨️ CLI cheat sheet'], ['#/quiz', '🧪 Quiz'], ['#/recall', '🧠 Recall cards'], ['#/changes', '📰 What changed'], ['#/glossary', '📖 Glossary']].map(([href, t]) => h('a', { class: 'btn', href }, t)))));

    let num = 0;
    Object.keys(mods).forEach((k) => {
      const ls = all.filter((l) => l.mod === k);
      if (!ls.length) return;
      const m = mods[k];
      const d = ls.filter((l) => dv.done.has(l.id)).length;
      app.append(h('div', { class: 'mod-block', 'data-cat': m.color },
        h('div', { class: 'mod-head' }, h('div', { class: 'mod-emoji' }, m.e), h('div', null, h('h2', null, m.name), h('p', null, m.why)), h('span', { class: 'mod-count' }, `${d} / ${ls.length}`)),
        h('div', { class: 'lesson-grid' }, ls.map((l) => {
          num++;
          return h('a', { class: 'lesson-card' + (dv.done.has(l.id) ? ' done' : ''), href: '#/l/' + l.id },
            h('span', { class: 'l-num' }, dv.done.has(l.id) ? '✓' : num),
            h('div', null, h('div', { class: 'l-title' }, l.e, ' ', l.title), h('div', { class: 'l-sub' }, l.sub)));
        }))));
    });

    app.append(section('🎓 Certification path (optional, but a good structure)', null,
      h('div', { class: 'cert-path' },
        [['AZ-900', 'Azure Fundamentals — modules 1–2 of this track'], ['AZ-104', 'Azure Administrator — identity, networking, compute, storage, monitoring'],
          ['AZ-204', 'Developing Solutions for Azure — App Service, Functions, Cosmos DB, messaging'], ['AZ-400', 'DevOps Engineer Expert — pipelines, IaC, release strategy, monitoring (needs AZ-104 or AZ-204)']]
          .map(([a, b]) => h('div', { class: 'cert' }, h('b', null, a), h('span', null, b)))),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Exam codes and requirements change — confirm on Microsoft Learn before booking.')));
  }

  // ================= One lesson =================
  SD.pages.l = (app, id) => {
    const all = dv.ordered();
    const L = dv.byId()[id];
    if (!L) { location.hash = '#/azure'; return; }
    const i = all.indexOf(L), prev = all[i - 1], next = all[i + 1];
    const m = mods[L.mod];
    const guide = SD.guide.data[id];
    if (guide) {
      const place = SD.guide.place(id);
      const page = h('div', { class: 'gd-page', 'data-cat': m.color });
      app.append(page);
      page.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/azure' }, '← All lessons'),
        h('span', { class: 'muted small' }, (place ? `Lesson ${place.n} of ${place.of} · ` : '') + `about ${guide.mins} minutes`)),
        h('h1', { class: 'gd-title' }, guide.title));
      SD.guide.render(page, id);
      SD.guide.reference(page, (box) => notes(box));
      return;
    }
    const outer = h('div', { 'data-cat': m.color });
    app.append(outer);
    notes(outer);

    // The full notes: shown directly for look-up lessons, and inside "Full notes" for guided ones.
    function notes(wrap) {
    const toc = h('div', { class: 'lesson-toc no-print' });
    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/azure' }, '← Azure roadmap'), modChip(L.mod), levelDots(L.level || 1),
      h('span', { class: 'small muted' }, `⏱ ~${L.mins || 10} min · lesson ${i + 1} of ${all.length}`)));
    wrap.append(h('div', { class: 'lesson-head', style: { marginTop: '12px' } }, h('div', { class: 'lesson-emoji' }, L.e),
      h('div', null, h('h1', null, L.title), h('p', { class: 'one-line' }, L.sub))), toc);
    if (!guide) wrap.append(h('div', { class: 'gd-lookup' }, '📚 This is a longer page for looking things up. New to Azure? Start with the ', h('a', { href: '#/azure' }, 'core path'), ' first.'));

    const add = (key, title, el) => { wrap.append(section(title, 'sec-' + key, el)); toc.append(h('a', { href: 'javascript:void 0', onclick: () => document.getElementById('sec-' + key).scrollIntoView({ behavior: 'smooth', block: 'start' }) }, title.replace(/\s*\(.*\)$/, ''))); };

    wrap.append(h('div', { class: 'card plain-eng section' }, h('div', { class: 'r-label' }, '🗣️ In plain English'),
      [].concat(L.plain).map((p) => h('p', { html: p }))));
    if (L.remember) wrap.append(h('div', { class: 'card remember' }, h('div', { class: 'r-label' }, '🧠 Remember this'), h('div', { class: 'r-text', html: L.remember })));
    if (L.analogy) add('pic', '🖼️ Picture it', h('div', { class: 'card analogy' }, h('div', { class: 'a-emoji' }, L.analogy.e), h('p', { html: L.analogy.t })));
    if (L.d) {
      const box = h('div');
      if (L.dTry) box.append(h('div', { class: 'sim-try', html: '<b>Try: </b>' + L.dTry }));
      add('see', '🎮 See it work', box);
      SD.diag.render(box, L.d);
    }
    if (L.points) {
      const chain = h('div', { class: 'chain' });
      let shown = 0;
      const more = h('button', { class: 'btn primary', type: 'button', onclick: () => reveal(1) }, 'Next point ↓');
      const allBtn = h('button', { class: 'btn', type: 'button', onclick: () => reveal(L.points.length) }, 'Show all');
      const reveal = (k) => {
        for (let j = 0; j < k && shown < L.points.length; j++, shown++) {
          chain.append(h('div', { class: 'chain-step' }, h('div', { class: 'left' }, h('div', { class: 'dot' }, shown + 1), shown < L.points.length - 1 ? h('div', { class: 'bar' }) : null), h('div', { class: 'txt', html: L.points[shown] })));
        }
        if (shown >= L.points.length) { more.remove(); allBtn.remove(); }
      };
      add('points', '🧩 How it works, point by point', h('div', { class: 'card' }, chain, h('div', { class: 'chain-actions' }, more, allBtn)));
      reveal(L.points.length <= 3 ? L.points.length : 2);
    }
    (L.extra || []).forEach((ex, k) => {
      const box = h('div');
      if (ex.try) box.append(h('div', { class: 'sim-try', html: '<b>Try: </b>' + ex.try }));
      add('x' + k, ex.title, box);
      SD.diag.render(box, ex.d);
    });
    if (L.compare) { const box = h('div'); add('cmp', '⚖️ Side by side (hover a column)', box); SD.diag.compare(box, L.compare); }
    if (L.pick) { const box = h('div'); add('pick', '🎯 Which would you pick?', box); SD.diag.pick(box, L.pick.cols, L.pick.items); }
    if (L.code) {
      add('code', '⌨️ Commands & config you can copy', h('div', { class: 'code-stack' }, L.code.map((c) =>
        h('div', null, c.note ? h('p', { class: 'code-note', html: c.note }) : null, dv.code(c.t, c.c, c.lang || 'bash')))));
    }
    if (L.lab) { const box = h('div'); add('lab', '🧪 Hands-on lab', box); dv.lab(box, L); }
    if (L.gotchas) add('gotchas', '🚩 Gotchas people hit', h('div', { class: 'card catch' }, SD.guide.shortList(L.gotchas, 3)));
    if (L.quiz) { const box = h('div'); add('quiz', '✅ Quick check', box); dv.quiz(box, L.quiz); }
    if (L.keywords) wrap.append(section('🏷️ Words to know', null, h('div', { class: 'kw' }, L.keywords.map((k) => h('span', { class: 'kw-chip' }, k)))));
    if (L.docs) wrap.append(h('p', { class: 'small muted' }, '📘 Go deeper on Microsoft Learn: search for ', L.docs.map((d, k) => [k ? ', ' : '', h('b', null, '“' + d + '”')])));

    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = dv.done.has(L.id); btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Understood' : 'Mark as understood ✓'; };
    btn.addEventListener('click', () => { dv.done.toggle(L.id); paint(); });
    paint();
    if (guide) return;
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Could you explain this lesson to a teammate in two minutes?'), btn));
    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/l/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.e, ' ', prev.title)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/l/' + next.id }, h('div', { class: 'muted small' }, next.mod !== L.mod ? `Next module: ${mods[next.mod].name} →` : 'Next →'), h('b', null, next.e, ' ', next.title))
        : h('a', { class: 'road-card next', href: '#/azure' }, h('div', { class: 'muted small' }, 'Track complete →'), h('b', null, 'Back to the roadmap'))));
    }
  };

  // ================= Azure CLI cheat sheet =================
  SD.pages.cli = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '⌨️ Azure CLI cheat sheet'),
      h('p', { class: 'lead' }, 'The commands you will actually type, grouped by job. Replace the <angle-bracket> parts. Tip: add --help to any command, and -o table to make output readable.')));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Filter… e.g. webapp, role, acr, slot' });
    const body = h('div');
    app.append(h('div', { class: 'no-print' }, search), body);
    function draw() {
      const t = search.value.trim().toLowerCase();
      body.innerHTML = '';
      dv.cli.forEach((g) => {
        const rows = g.rows.filter(([c, w]) => !t || (c + ' ' + w + ' ' + g.group).toLowerCase().includes(t));
        if (!rows.length) return;
        body.append(h('div', { class: 'cli-group' }, h('div', { class: 'section-title' }, g.e, ' ', g.group),
          h('div', { class: 'card', style: { padding: '6px 16px' } }, rows.map(([c, w]) => h('div', { class: 'cli-row' }, dv.code('', c, 'bash'), h('div', { class: 'cli-what', html: w }))))));
      });
      if (!body.children.length) body.append(h('p', { class: 'muted' }, 'Nothing matches. Try a shorter word.'));
    }
    search.addEventListener('input', draw);
    draw();
  };

  // ================= Quiz across lessons =================
  SD.pages.quiz = (app) => {
    const sel = new Set(Object.keys(mods));
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🧪 Azure quiz'),
      h('p', { class: 'lead' }, 'Ten random questions from the lessons you pick. Every answer explains itself, so a wrong answer still teaches you something.')));
    const filter = h('div', { class: 'cat-filter', style: { justifyContent: 'flex-start' } });
    const box = h('div');
    const bestEl = h('p', { class: 'small muted' });
    app.append(filter, bestEl, box);
    Object.keys(mods).forEach((k) => {
      const b = h('button', { type: 'button', 'data-cat': mods[k].color, onclick: () => { if (sel.has(k) && sel.size > 1) sel.delete(k); else sel.add(k); b.classList.toggle('off', !sel.has(k)); deal(); } }, mods[k].e, ' ', mods[k].name);
      filter.append(b);
    });
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function deal() {
      const best = SD.store.get('dv-quiz-best', null);
      bestEl.textContent = best ? `Best so far: ${best.s} / ${best.n}` : '';
      const pool = [];
      dv.lessons.filter((l) => sel.has(l.mod) && l.quiz).forEach((l) => l.quiz.forEach((q) => pool.push(Object.assign(q.slice(), { lesson: l }))));
      const items = shuffle(pool).slice(0, 10);
      box.innerHTML = '';
      if (!items.length) { box.append(h('p', { class: 'muted' }, 'No questions yet for that selection.')); return; }
      dv.quiz(box, items, {
        label: (q) => `${items.indexOf(q) + 1} / ${items.length} · from “${q.lesson.title}”`,
        reshuffle: (arr) => shuffle(arr),
        onFinish: (s, n) => { const b = SD.store.get('dv-quiz-best', null); if (!b || s / n > b.s / b.n) SD.store.set('dv-quiz-best', { s, n }); },
      });
    }
    deal();
  };

  // ================= Printable notes =================
  SD.pages.notes = (app) => {
    const all = dv.ordered();
    let sel = 'all';
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📝 Azure notes'),
      h('p', { class: 'lead' }, 'Every lesson condensed: the plain-English idea, the one line to remember, the key points and the words to know. Read it like a book, or Print → Save as PDF. Click a title for the full interactive lesson.')));
    const bar = h('div', { class: 'cat-filter no-print', style: { justifyContent: 'flex-start' } });
    const body = h('div');
    app.append(bar, body);
    function draw() {
      bar.innerHTML = '';
      bar.append(h('button', { type: 'button', class: sel === 'all' ? '' : 'off', onclick: () => { sel = 'all'; draw(); } }, '✨ All modules'),
        ...Object.keys(mods).map((k) => h('button', { type: 'button', 'data-cat': mods[k].color, class: sel === k ? '' : 'off', onclick: () => { sel = k; draw(); } }, mods[k].e, ' ', mods[k].name)),
        h('button', { type: 'button', onclick: () => window.print() }, '🖨️ Print / PDF'));
      body.innerHTML = '';
      let num = 0;
      Object.keys(mods).filter((k) => sel === 'all' || sel === k).forEach((k) => {
        const ls = all.filter((l) => l.mod === k);
        if (!ls.length) return;
        body.append(h('div', { class: 'notes-mod', 'data-cat': mods[k].color }, h('div', { class: 'mod-head' }, h('div', { class: 'mod-emoji' }, mods[k].e), h('div', null, h('h2', null, mods[k].name), h('p', null, mods[k].why)))));
        ls.forEach((l) => {
          num = all.indexOf(l) + 1;
          body.append(h('div', { class: 'notes-lesson', 'data-cat': mods[k].color },
            h('h2', null, h('a', { href: '#/l/' + l.id }, `${num}. ${l.e} ${l.title}`)), h('p', { class: 'one-line' }, l.sub),
            [].concat(l.plain).map((p) => h('p', { html: p })),
            l.remember ? h('div', { class: 'card remember', style: { padding: '14px' } }, h('div', { class: 'r-label' }, '🧠 Remember'), h('div', { class: 'r-text', style: { fontSize: '1.1rem' }, html: l.remember })) : null,
            l.points ? h('ul', { class: 'plain-list', style: { marginTop: '12px' } }, l.points.map((p) => h('li', { html: p }))) : null,
            l.gotchas ? h('div', { class: 'card catch', style: { marginTop: '12px', padding: '12px 14px' } }, h('div', { class: 'mini-title' }, '🚩 Gotchas'), h('ul', { class: 'plain-list' }, l.gotchas.map((g) => h('li', { html: g })))) : null,
            l.keywords ? h('p', { class: 'notes-kw', style: { marginTop: '10px' } }, '🏷️ ', l.keywords.join(' · ')) : null));
        });
      });
    }
    draw();
  };

  // ================= Glossary =================
  SD.pages.glossary = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📖 Azure & DevOps glossary'),
      h('p', { class: 'lead' }, 'Every term from the track in one place, A to Z. Click “lesson →” to see the term in context.')));
    const search = h('input', { class: 'iq-search', type: 'search', placeholder: '🔎 Find a term… e.g. RBAC, slot, RPO' });
    const body = h('div', { class: 'gloss-grid', style: { marginTop: '14px' } });
    app.append(search, body);
    const byId = dv.byId();
    const terms = dv.glossary.slice().sort((a, b) => a[0].localeCompare(b[0]));
    function draw() {
      const t = search.value.trim().toLowerCase();
      body.innerHTML = '';
      terms.filter(([a, b]) => !t || (a + ' ' + strip(b)).toLowerCase().includes(t)).forEach(([term, def, lid]) => body.append(h('div', { class: 'gloss' },
        h('b', null, term), h('p', { html: def }), lid && byId[lid] ? h('a', { href: '#/l/' + lid }, 'lesson →') : null)));
      if (!body.children.length) body.append(h('p', { class: 'muted' }, 'No term matches.'));
    }
    search.addEventListener('input', draw);
    draw();
  };

  // Lesson pages belong to the Azure roadmap tab.
  const markNav = () => {
    const page = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0];
    if (page === 'l') document.querySelector('#nav a[data-r="azure"]')?.classList.add('active');
  };
  window.addEventListener('hashchange', markNav);
  document.addEventListener('DOMContentLoaded', markNav);
})(window.SD);
