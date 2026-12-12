// #/revise/<stage> — a one-page revision sheet for a stage: each lesson's key rule (with Hindi),
// one short example, the most common mistake, and a mini self-test with an answer key. Made to be printed.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const st = () => SD.pyStages;

  // a small seeded random generator, so the same seed always gives the same test (and the same answer key)
  const seeded = (text) => {
    let x = 2166136261;
    for (const c of text) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
    return () => { x = Math.imul(x ^ (x >>> 15), 2246822507); x = Math.imul(x ^ (x >>> 13), 3266489909); x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  };
  // one quiz question per lesson, options shuffled; returns { L, q, opts, answer (letter), why }
  SD.pyReviseTest = (lessons, seed) => lessons.filter((L) => L.quiz && L.quiz.length).map((L) => {
    const rnd = seeded(L.id + ':' + seed);
    const q = L.quiz[Math.floor(rnd() * L.quiz.length)];
    const order = q.opts.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return { L, q: q.q, opts: order.map((i) => q.opts[i]), answer: 'ABCDEF'[order.indexOf(q.a)], why: q.why };
  }).concat(SD.pyReviseTraps(lessons, seed, 2));
  // 🚩 trap questions: show the WRONG snippet, ask what it really prints. Options: the real output, the output
  // people expect (the fixed version's), and one more plausible answer. Same seed → same questions.
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const asOpt = (out) => '<code>' + esc(out.split('\n').join(' / ')) + '</code>';
  SD.pyReviseTraps = (lessons, seed, n) => {
    const all = lessons.flatMap((L) => ((SD.pyWrongRight || {})[L.id] || []).map((x) => ({ L, x })));
    const rnd = seeded('traps:' + lessons.map((L) => L.id).join(',') + ':' + seed);
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    return all.slice(0, n).map(({ L, x }) => {
      const isErr = /^\w+(Error|Exception)\b/.test(x.wrongOut);
      const opts = [asOpt(x.wrongOut), asOpt(x.rightOut), isErr ? 'It runs and prints nothing' : 'It stops with an error'];
      const order = [0, 1, 2];
      for (let i = 2; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      return { L, trap: true, q: '🚩 What does this code really print?', code: (x.wrongShow || x.wrong).replace(/[ \t]+#[^\n"']*$/gm, ''),
        opts: order.map((i) => opts[i]), answer: 'ABC'[order.indexOf(0)],
        why: x.en + ' The fixed version prints ' + asOpt(x.rightOut) + '.' };
    });
  };
  // the shortest useful example: the first Python block of at most 12 lines
  SD.pyReviseCode = (L) => {
    const s = L.sections.find((x) => x.code && (!x.lang || x.lang === 'py') && x.code.trim().split('\n').length <= 12);
    return s ? s.code.trim() : null;
  };

  // ⚡ Quick review: shown at the top of a lesson you already finished — the rule, the top mistake,
  // one quiz question (it counts in Practice and Progress like any other answer) and where to practise next.
  SD.pyQuickReview = (L) => {
    if (SD.store.get('py-qr-off', false)) return null;
    const when = SD.pyDone.all()[L.id];
    const days = when ? Math.floor((Date.now() - when) / 86400000) : 0;
    const ago = days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
    const box = h('div', { class: 'card py-qr' });
    const close = h('button', { type: 'button', class: 'btn small', title: 'Hide it on this page', onclick: () => box.remove() }, '✕');
    box.append(h('div', { class: 'py-qr-head' }, h('b', null, '⚡ Quick review'), close), h('div', { class: 'muted small' }, `You finished this lesson ${ago}. One minute before you read it again:`));
    if (L.remember) box.append(h('p', { class: 'rv-rule', html: '📌 ' + L.remember }));
    const hi = (SD.pyRememberHi || {})[L.id];
    if (hi) box.append(h('p', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + hi }));
    if ((L.gotchas || [])[0]) box.append(h('p', { class: 'rv-gotcha', html: '⚠️ ' + L.gotchas[0] }));
    if (L.quiz && L.quiz.length) {
      const i = Math.floor(Math.random() * L.quiz.length), q = SD.pyShuffle(L.quiz[i]), key = `quiz:${L.id}:${i}`;
      const why = h('p', { class: 'small', hidden: true });
      const opts = h('div', { class: 'py-qr-opts' }, q.opts.map((o, n) => h('button', { type: 'button', class: 'btn', html: o, onclick: () => {
        [...opts.children].forEach((b, m) => { b.disabled = true; if (m === q.a) b.classList.add('good'); else if (m === n) b.classList.add('bad'); });
        const rate = SD.store.get('py-rate', {}); rate[key] = n === q.a ? 1 : 0; SD.store.set('py-rate', rate); SD.pyLogAnswer(key, rate[key]);
        why.hidden = false; why.innerHTML = (n === q.a ? '✅ Right. ' : '❌ Not quite. ') + (q.why || '');
      } })));
      box.append(h('p', { class: 'py-qr-q', html: '🧠 ' + q.q }), opts, why);
    }
    const fixes = (SD.pyFixTests || []).filter((x) => x.lesson === L.id);
    box.append(h('div', { class: 'py-qr-links' },
      ...fixes.map((x) => h('a', { class: 'tag', href: '#/practice/fix:' + x.id }, '🧪 ' + x.title)),
      h('a', { class: 'tag', href: '#/revise/' + L.stage }, '📝 Revision sheet for this stage'),
      h('button', { type: 'button', class: 'linklike small muted', onclick: () => { SD.store.set('py-qr-off', true); box.remove(); } }, 'Don’t show quick reviews')));
    return box;
  };

  SD.pages.revise = (app, k) => {
    if (!st()[k]) k = 'work';
    const S = st()[k], lessons = SD.pyStageLessons(k);
    let seed = 1;
    const opt = { hi: SD.store.get('py-revise-hi', true), code: SD.store.get('py-revise-code', true) };
    app.append(h('div', { class: 'page-head' }, h('h1', null, '📝 Revision sheet: ', S.emoji, ' ', S.name),
      h('p', { class: 'lead' }, `${lessons.length} lessons on one page: the rule to remember, one short example and the most common mistake — then a mini test. Read it the day before you start the next stage, or print it and keep it next to your desk.`)));
    const stages = h('div', { class: 'cat-filter no-print', style: { justifyContent: 'flex-start' } },
      Object.entries(st()).map(([key, x]) => h('a', { href: '#/revise/' + key, class: 'btn' + (key === k ? '' : ' off'), style: { textDecoration: 'none' } }, x.emoji, ' ', x.name)));
    const body = h('div', { class: 'rv' }), test = h('div', { class: 'rv-test' });
    const tools = h('div', { class: 'py-w-row no-print', style: { flexWrap: 'wrap', gap: '8px 18px', margin: '6px 0 14px' } },
      kit.toggle('🇮🇳 Hindi', (v) => { opt.hi = v; SD.store.set('py-revise-hi', v); draw(); }, opt.hi),
      kit.toggle('Short example', (v) => { opt.code = v; SD.store.set('py-revise-code', v); draw(); }, opt.code),
      h('button', { type: 'button', class: 'btn', onclick: () => window.print() }, '🖨️ Print / PDF'),
      h('a', { href: '#/stage/' + k, class: 'small' }, '← back to the stage'));
    app.append(stages, tools, body, test);

    function draw() {
      body.innerHTML = '';
      lessons.forEach((L, n) => {
        const code = opt.code && SD.pyReviseCode(L), hi = opt.hi && (SD.pyRememberHi || {})[L.id], g = (L.gotchas || [])[0];
        body.append(h('section', { class: 'rv-card' + (SD.pyDone.has(L.id) ? ' done' : '') },
          h('h3', null, h('span', { class: 'rv-n' }, n + 1), L.e, ' ', h('a', { href: '#/learn/' + L.id }, L.title), SD.pyDone.has(L.id) ? h('span', { class: 'rv-done', title: 'You finished this lesson' }, '✓') : null),
          L.remember ? h('p', { class: 'rv-rule', html: '📌 ' + L.remember }) : null,
          hi ? h('p', { class: 'py-rem-hi rv-hi', html: '🇮🇳 ' + hi }) : null,
          code ? SD.pyCode(code, 'py', null, { norun: true }) : null,
          g ? h('p', { class: 'rv-gotcha', html: '⚠️ ' + g }) : null));
      });
      // 🚩 this stage's wrong-vs-right traps, one line each: the rule and what the wrong code really prints
      const traps = lessons.flatMap((L) => ((SD.pyWrongRight || {})[L.id] || []).map((x) => ({ L, x })));
      if (traps.length) body.append(h('section', { class: 'rv-traps' },
        h('h2', null, `🚩 Don't fall for these (${traps.length})`),
        h('ul', null, traps.map(({ L, x }) => h('li', null,
          h('span', { html: x.en }), ' ',
          h('span', { class: 'rv-trap-out' }, '❌ ', h('code', null, x.wrongOut.split('\n')[0]), ' → ✅ ', h('code', null, x.rightOut.split('\n')[0])), ' ',
          h('a', { href: '#/learn/' + L.id, class: 'small' }, L.e, ' lesson'),
          opt.hi ? h('div', { class: 'py-rem-hi rv-hi', lang: 'hi', html: '🇮🇳 ' + x.hi }) : null))),
        h('p', { class: 'no-print small' }, h('a', { href: '#/practice/which:' + k }, '❌/✅ Quiz me on these traps'), ' · ', h('a', { href: '#/traps/' + k }, '🚩 Full trap sheet with code'))));
      drawTest();
    }
    function drawTest() {
      const qs = SD.pyReviseTest(lessons, seed);
      test.innerHTML = '';
      if (!qs.length) return;
      test.append(h('div', { class: 'rv-test-head' }, h('h2', null, '✍️ Mini test'),
        h('span', { class: 'muted small' }, `${qs.length} questions: one per lesson, plus ${qs.filter((x) => x.trap).length} 🚩 traps. Write your letters on paper first, then check.`),
        h('button', { type: 'button', class: 'btn no-print', onclick: () => { seed++; drawTest(); } }, '🔀 Other questions')));
      qs.forEach((x, n) => {
        const ans = h('p', { class: 'rv-ans', hidden: true, html: `✅ <b>${x.answer}</b> — ${x.why || ''} <a href="#/learn/${x.L.id}">${x.L.e} lesson</a>` });
        test.append(h('div', { class: 'rv-q' },
          h('p', { html: `<b>${n + 1}.</b> ${x.q}` }),
          x.code ? SD.pyCode(x.code, 'py', null, { norun: true }) : null,
          h('ol', { type: 'A' }, x.opts.map((o) => h('li', { html: o }))),
          h('button', { type: 'button', class: 'btn small no-print', onclick: (e) => { ans.hidden = false; e.target.remove(); } }, 'Show answer'), ans));
      });
      test.append(h('p', { class: 'rv-key' }, h('b', null, 'Answer key: '), qs.map((x, n) => `${n + 1} ${x.answer}`).join(' · ')));
    }
    draw();
  };
})(window.SD);
