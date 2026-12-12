// Pages: home, lesson path, one lesson, recall game.
(function (SD) {
  'use strict';
  const { h } = SD;
  const C = () => SD.concepts;

  const catChip = (c) => h('span', { class: 'cat-chip', 'data-cat': c.cat }, SD.cats[c.cat].emoji, ' ', SD.cats[c.cat].name);
  const nextUnfinished = () => C().find((c) => !SD.done.has(c.id)) || C()[0];

  // ================= Home =================
  SD.pages.home = (app) => {
    const next = nextUnfinished();
    const done = SD.done.count();
    app.append(
      h('section', { class: 'hero' },
        h('h1', null, 'Learn system design like a ', h('em', null, 'story'), ', not a textbook.'),
        h('p', { class: 'lead' }, 'Every piece of a big system exists because something before it broke. Follow the chain, play with each piece with your own hands, and it sticks.')),
      h('div', { class: 'mode-cards' },
        modeCard('#/story', '📖', 'Start here', 'The Story', 'Watch a tiny app grow into a giant system, one broken thing at a time.'),
        modeCard('#/map', '🗺️', 'See it all', 'Mind map', 'Every idea as a bubble. Arrows show what leads to what.'),
        modeCard('#/journey', '🚶', 'In order', 'Request journey', 'Follow one tap on your phone through every piece, step by step.'),
        modeCard('#/path', '🧭', 'Go deep', 'Lessons + playgrounds', `16 tiny lessons, each with a toy you can poke. ${done}/${C().length} done.`),
        modeCard('#/recall', '🧠', 'Keep it', 'Recall game', 'Quick flash-cards. The ones you miss come back more often.'),
        modeCard('#/cards', '🃏', 'Make it stick', 'Memory cards', 'Every system design term as a flip card with a memory hook, picture and example — spaced repetition built in.'),
        modeCard('#/terms', '🕸️', 'Connect the words', 'Latency, availability & co.', 'How every quality word relates, what raises or lowers it, and how to say it.'),
        modeCard('#/handbook', '📚', 'Look it up', 'The Handbook', 'Every term and acronym, how to calculate it, trade-offs and mitigations — with calculators.'),
        modeCard('postgres/index.html', '🐘', 'Deep dive', 'PostgreSQL, all of it', 'A full path from install to internals to production ops — lessons, SQL, exercises, playgrounds.'),
        modeCard('devops/index.html', '⚙️', 'Ship it', 'DevOps: Azure first', 'How Azure works, onboarding, core services, and deploying code with pipelines and IaC.'),
        modeCard('react/index.html', '⚛️', 'Front end', 'React, how it works', 'Components, state, effects, rendering and hooks — interactive diagrams, quizzes and interview prep.'),
        modeCard('agents/index.html', '🤖', 'Build it', 'AI agents, without the magic', 'The loop by hand, a real harness, sandboxing and egress, LangChain and MCP — 30 lessons with playgrounds.'),
        modeCard('python/index.html', '🐍', 'Code it', 'Python, step by step', 'From print() to a small web API in simple English — every example runs in your browser, with playgrounds and quizzes.')),
      h('div', { class: 'card section' },
        h('div', { class: 'section-title' }, '⛓️ The whole subject in one chain'),
        h('p', { class: 'muted small' }, 'Read left to right. Each one is the answer to a problem created by the one before. Click any.'),
        h('div', { class: 'chain-strip' }, C().map((c, i) => [
          i ? h('span', { class: 'chain-arrow' }, '→') : null,
          h('a', { class: 'chain-chip', 'data-cat': c.cat, href: '#/learn/' + c.id }, c.emoji, ' ', c.title.replace('Databases: ', '').replace('Vertical vs Horizontal ', ''), SD.done.has(c.id) ? ' ✓' : ''),
        ]))),
      h('div', { class: 'grid grid-2 section' },
        h('div', { class: 'card' },
          h('div', { class: 'section-title' }, '🪜 How to use this'),
          h('p', null, h('b', null, '1. '), 'Click through ', h('a', { href: '#/story' }, 'The Story'), ' once. It takes 3 minutes and gives you the “why”.'),
          h('p', null, h('b', null, '2. '), 'Open each lesson. Read the picture, ', h('b', null, 'play with the toy'), ', reveal the logic chain one step at a time.'),
          h('p', null, h('b', null, '3. '), 'Press “I get it ✓” when you could explain it to a friend.'),
          h('p', { style: { margin: 0 } }, h('b', null, '4. '), 'Come back and play ', h('a', { href: '#/recall' }, 'Recall'), ' for 2 minutes a day.')),
        h('div', { class: 'card', 'data-cat': next.cat },
          h('div', { class: 'section-title' }, done ? '▶️ Continue where you left off' : '▶️ Your first lesson'),
          h('div', { style: { display: 'flex', gap: '14px', alignItems: 'center' } },
            h('div', { class: 'lesson-emoji', style: { width: '60px', height: '60px', fontSize: '2rem' } }, next.emoji),
            h('div', null, h('h2', { style: { margin: 0 } }, next.title), h('p', { class: 'muted', style: { margin: 0 } }, next.oneLine))),
          h('a', { class: 'btn primary', href: '#/learn/' + next.id, style: { display: 'inline-block', marginTop: '14px' } }, 'Open lesson →'))));
  };
  function modeCard(href, emoji, tag, title, text) {
    return h('a', { class: 'mode-card', href }, h('div', { class: 'big-emoji' }, emoji), h('div', { class: 'tag' }, tag), h('h3', null, title), h('p', null, text));
  }

  // ================= Lesson path =================
  SD.pages.path = (app) => {
    app.append(h('div', { class: 'page-head' },
      h('h1', null, '🧭 Lessons, in order'),
      h('p', { class: 'lead' }, 'Each stop builds on the one before. The grey lines tell you why you need the next one.')));
    const road = h('div', { class: 'road' });
    C().forEach((c, i) => {
      if (i) {
        const prevIds = C().slice(0, i).map((x) => x.id);
        const why = SD.links.find((l) => l.to === c.id && l.from === C()[i - 1].id) || SD.links.find((l) => l.to === c.id && prevIds.includes(l.from));
        road.append(h('div', { class: 'road-why' }, h('div', { class: 'line' }),
          h('div', { class: 'why' }, why ? ['because ', h('b', null, SD.byId[why.from].title), ': “', why.label, '”'] : '')));
      }
      road.append(h('div', { class: 'road-stop' + (SD.done.has(c.id) ? ' done' : ''), 'data-cat': c.cat },
        h('div', { class: 'road-num' }, c.emoji),
        h('a', { class: 'road-card', href: '#/learn/' + c.id },
          h('h3', null, h('span', { class: 'muted small' }, (i + 1) + '.'), c.title, catChip(c)),
          h('p', null, c.oneLine))));
    });
    app.append(road);
  };

  // ================= One lesson =================
  SD.pages.learn = (app, id) => {
    const c = SD.byId[id];
    if (!c) { location.hash = '#/path'; return; }
    const i = C().indexOf(c);
    const prev = C()[i - 1], next = C()[i + 1];
    const wrap = h('div', { 'data-cat': c.cat });
    app.append(wrap);

    // header
    wrap.append(h('div', { class: 'lesson-head' },
      h('div', { class: 'lesson-emoji' }, c.emoji),
      h('div', { style: { flex: 1, minWidth: '240px' } },
        h('div', { class: 'lesson-meta' }, catChip(c), h('span', { class: 'muted small' }, `Lesson ${i + 1} of ${C().length}`),
          h('a', { class: 'small', href: '#/map/' + c.id }, '🗺️ see on mind map')),
        h('h1', null, c.title),
        h('p', { class: 'one-line' }, c.oneLine))));

    // picture it
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'section-title' }, '🖼️ Picture it'),
      h('div', { class: 'card analogy' }, h('div', { class: 'a-emoji' }, c.analogy.emoji), h('p', null, c.analogy.text))));

    // the pain
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'section-title' }, '😫 The problem it solves'),
      h('div', { class: 'card problem' }, h('p', { html: c.problem }))));

    // play
    const simRoot = h('div');
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'section-title' }, '🎮 Play with it'),
      h('div', { class: 'card sim' }, c.tryIt ? h('div', { class: 'sim-try', html: '<b>Try this:</b> ' + c.tryIt }) : null, simRoot)));
    if (SD.sims[c.id]) {
      try { SD.sims[c.id](simRoot); } catch (e) { simRoot.append(h('p', { class: 'muted' }, 'This playground hit an error: ' + e.message)); console.error(e); }
    } else simRoot.append(h('p', { class: 'muted' }, 'No playground yet.'));

    // logic chain, revealed step by step
    const chain = h('div', { class: 'chain' });
    let shown = 0;
    const moreBtn = h('button', { class: 'btn primary', type: 'button', onclick: () => reveal(1) }, 'And then? ↓');
    const allBtn = h('button', { class: 'btn', type: 'button', onclick: () => reveal(c.chain.length) }, 'Show all');
    function reveal(k) {
      for (let j = 0; j < k && shown < c.chain.length; j++, shown++) {
        chain.append(h('div', { class: 'chain-step' },
          h('div', { class: 'left' }, h('div', { class: 'dot' }, shown + 1), shown < c.chain.length - 1 ? h('div', { class: 'bar' }) : null),
          h('div', { class: 'txt', html: c.chain[shown] })));
      }
      if (shown >= c.chain.length) { moreBtn.remove(); allBtn.remove(); }
    }
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'section-title' }, '🧩 The logic, one step at a time'),
      h('div', { class: 'card' }, chain, h('div', { class: 'chain-actions' }, moreBtn, allBtn))));
    reveal(1);

    // remember
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'card remember' }, h('div', { class: 'r-label' }, '🔑 Remember it as'), h('div', { class: 'r-text' }, c.remember))));

    // the catch
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'section-title' }, '⚠️ The catch (nothing is free)'),
      h('div', { class: 'card catch' }, h('p', { html: c.catch }))));

    // connections
    const inc = SD.links.filter((l) => l.to === c.id), out = SD.links.filter((l) => l.from === c.id);
    const li = (o, why, arrow) => h('a', { class: 'link-item', 'data-cat': o.cat, href: '#/learn/' + o.id },
      h('span', { class: 'li-emoji' }, o.emoji), h('span', null, h('div', { class: 'li-title' }, arrow + ' ' + o.title), h('div', { class: 'li-why' }, why)));
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'section-title' }, '🔗 How it connects'),
      h('div', { class: 'links-grid' },
        h('div', { class: 'card' }, h('div', { class: 'mini-title' }, 'Exists because of'),
          inc.length ? inc.map((l) => li(SD.byId[l.from], l.label, '⬅')) : h('p', { class: 'muted small' }, 'This is where it all starts.')),
        h('div', { class: 'card' }, h('div', { class: 'mini-title' }, 'Which leads to'),
          out.length ? out.map((l) => li(SD.byId[l.to], l.label, '➡')) : h('p', { class: 'muted small' }, 'An end point — for now.')))));

    // quiz flip cards
    wrap.append(h('div', { class: 'section' },
      h('div', { class: 'section-title' }, '🃏 Test yourself (tap to flip)'),
      h('div', { class: 'flip-cards' }, c.quiz.map((q) => {
        const card = h('div', { class: 'flip', tabindex: 0, role: 'button' },
          h('div', { class: 'flip-inner' },
            h('div', { class: 'flip-face' }, h('div', { class: 'hint' }, 'Question'), h('div', { class: 'q' }, q.q)),
            h('div', { class: 'flip-face back' }, h('div', { class: 'hint' }, 'Answer'), h('div', null, q.a))));
        const flip = () => card.classList.toggle('flipped');
        card.addEventListener('click', flip);
        card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
        return card;
      }))));

    // got it
    const doneBtn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = SD.done.has(c.id); doneBtn.classList.toggle('is-done', d); doneBtn.textContent = d ? '✓ I get it!' : 'I get it ✓'; };
    doneBtn.addEventListener('click', () => { SD.done.toggle(c.id); paint(); });
    paint();
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Could you explain this to a friend in one sentence?'), doneBtn));

    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/learn/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.emoji + ' ' + prev.title)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/learn/' + next.id }, h('div', { class: 'muted small' }, 'Next →'), h('b', null, next.emoji + ' ' + next.title))
        : h('a', { class: 'road-card next', href: '#/recall' }, h('div', { class: 'muted small' }, 'All done →'), h('b', null, '🧠 Test your memory'))));
  };

  // ================= Recall game =================
  SD.pages.recall = (app) => {
    const cards = [];
    C().forEach((c) => {
      c.quiz.forEach((q, k) => cards.push({ key: `${c.id}:q${k}`, c, kind: `❓ Question · ${c.emoji} ${c.title}`, prompt: q.q, answer: q.a }));
      cards.push({ key: `${c.id}:an`, c, kind: '🖼️ Which concept is this picture?', prompt: c.analogy.emoji + ' ' + c.analogy.text, answer: `${c.emoji} ${c.title} — ${c.remember}` });
      cards.push({ key: `${c.id}:ol`, c, kind: '🔤 Name it', prompt: '“' + c.oneLine + '”', answer: `${c.emoji} ${c.title}` });
      cards.push({ key: `${c.id}:pb`, c, kind: '😫 What fixes this problem?', prompt: c.problem.replace(/<[^>]+>/g, ''), answer: `${c.emoji} ${c.title}: ${c.oneLine}` });
    });
    const stats = SD.store.get('recall', {});
    const off = new Set();
    let current = null, last = null, streak = 0;

    app.append(h('div', { class: 'page-head', style: { textAlign: 'center' } },
      h('h1', null, '🧠 Recall'),
      h('p', { class: 'lead', style: { margin: '0 auto' } }, 'Think of the answer first, then reveal. Be honest — the cards you miss come back more often.')));
    const filter = h('div', { class: 'cat-filter' });
    Object.entries(SD.cats).forEach(([k, v]) => {
      const b = h('button', { type: 'button', 'data-cat': k, onclick: () => { off.has(k) ? off.delete(k) : off.add(k); if (off.size === Object.keys(SD.cats).length) off.delete(k); b.classList.toggle('off', off.has(k)); deal(); } },
        h('span', { class: 'cat-dot' }), v.name);
      filter.append(b);
    });
    const box = h('div', { class: 'card recall-big' });
    const actions = h('div', { class: 'recall-actions' });
    const streakEl = h('div', { class: 'muted small', style: { textAlign: 'center', marginTop: '10px' } });
    const mastery = h('div', { class: 'mastery' });
    app.append(filter, h('div', { class: 'recall-card' }, box, actions, streakEl),
      h('div', { class: 'card section' }, h('div', { class: 'section-title' }, '📊 How well you know each one'), mastery));

    function weight(card) {
      const st = stats[card.key] || { r: 0, w: 0 };
      return (1 + st.w * 2) / (1 + st.r);
    }
    function deal() {
      const pool = cards.filter((x) => !off.has(x.c.cat) && x !== last);
      const total = pool.reduce((a, x) => a + weight(x), 0);
      let r = Math.random() * total;
      current = pool.find((x) => (r -= weight(x)) <= 0) || pool[0];
      last = current;
      box.innerHTML = '';
      box.append(h('div', { class: 'kind' }, current.kind), h('div', { class: 'prompt' }, current.prompt));
      actions.innerHTML = '';
      actions.append(h('button', { class: 'btn primary big', type: 'button', onclick: show }, 'Show answer'));
    }
    function show() {
      box.append(h('div', { class: 'reveal' }, current.answer));
      actions.innerHTML = '';
      actions.append(
        h('button', { class: 'btn big bad', type: 'button', onclick: () => grade(false) }, '😅 Didn’t know'),
        h('button', { class: 'btn big good', type: 'button', onclick: () => grade(true) }, '😎 Knew it'),
        h('a', { class: 'btn big', href: '#/learn/' + current.c.id }, 'Open lesson'));
    }
    function grade(ok) {
      const st = stats[current.key] || { r: 0, w: 0 };
      ok ? st.r++ : st.w++;
      stats[current.key] = st;
      SD.store.set('recall', stats);
      streak = ok ? streak + 1 : 0;
      renderStats();
      deal();
    }
    function renderStats() {
      streakEl.textContent = streak >= 2 ? `🔥 ${streak} in a row!` : '';
      mastery.innerHTML = '';
      C().forEach((c) => {
        let r = 0, w = 0;
        cards.filter((x) => x.c === c).forEach((x) => { const st = stats[x.key]; if (st) { r += st.r; w += st.w; } });
        const pct = r + w ? Math.round((r / (r + w)) * 100) : 0;
        mastery.append(h('div', { class: 'mastery-row', 'data-cat': c.cat },
          h('span', null, c.emoji),
          h('div', null, h('div', { class: 'small' }, c.title), h('div', { class: 'bar' + (r + w && pct < 50 ? ' hot' : '') }, h('i', { style: { width: (r + w ? pct : 0) + '%' } }))),
          h('span', { class: 'small muted' }, r + w ? pct + '%' : '–')));
      });
    }
    const onKey = (e) => {
      if (e.target.closest('input, select, textarea')) return;
      if (e.key === ' ' || e.key === 'Enter') { const b = actions.querySelector('.btn.primary'); if (b) { e.preventDefault(); b.click(); } }
      if (e.key === '1') { const b = actions.querySelector('.btn.bad'); if (b) b.click(); }
      if (e.key === '2') { const b = actions.querySelector('.btn.good'); if (b) b.click(); }
    };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => document.removeEventListener('keydown', onKey));
    renderStats();
    deal();
  };
})(window.SD);
