// English pages 1: Today (home), lesson roadmap, one lesson, word details modal, settings.
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const en = SD.en;
  const mods = en.mods;
  const section = (title, id, ...kids) => h('div', { class: 'section', id }, h('div', { class: 'section-title' }, title), ...kids);
  en.section = section;
  const modChip = (k) => h('span', { class: 'cat-chip', 'data-cat': mods[k].color }, mods[k].e, ' ', mods[k].name);

  // ---------- 🔊 read it to me: reading while listening, the current paragraph highlighted ----------
  // container: an element whose direct <p> children are read in order (Hindi lines with lang="hi" are skipped);
  // sel picks other parts instead (e.g. the rule and key points of a 2-minute version)
  let readRun = 0;
  en.readBtn = (container, sel = ':scope > p') => {
    const go = (rate) => async () => {
      const my = ++readRun;
      const paras = [...container.querySelectorAll(sel)].filter((p) => !p.closest('[lang="hi"]') && !p.getAttribute('lang') && p.innerText.trim());
      norm.textContent = '⏹ Stop';
      for (const p of paras) {
        if (my !== readRun) break;
        p.classList.add('reading');
        p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        await en.say(p.innerText.replace(/\n/g, '. '), { rate });
        p.classList.remove('reading');
      }
      if (my === readRun) { readRun++; norm.textContent = '🔊 Read it to me'; }
    };
    const stop = () => { readRun++; en.stopSpeech(); container.querySelectorAll('.reading').forEach((p) => p.classList.remove('reading')); norm.textContent = '🔊 Read it to me'; };
    const norm = h('button', { class: 'btn small-btn', type: 'button' }, '🔊 Read it to me');
    const slow = h('button', { class: 'btn small-btn', type: 'button', title: 'Read slowly' }, '🐢');
    norm.addEventListener('click', () => (norm.textContent.startsWith('⏹') ? stop() : go(1)()));
    slow.addEventListener('click', () => { stop(); go(0.75)(); });
    SD.onLeave(stop);
    return h('span', { class: 'read-btns' }, norm, slow);
  };

  // ---------- 🔠 text size (⚙️ Settings) ----------
  const SIZES = { n: '100%', l: '112.5%', xl: '125%' };
  en.applySize = () => { document.documentElement.style.fontSize = SIZES[en.settings.get().size] || '100%'; };
  en.applySize();

  // ---------- today's activity flags ----------
  en.todayFlags = () => { const t = SD.store.get('en-today', {}); return t.d === en.today() ? t : { d: en.today() }; };
  en.mark = (k) => { const t = en.todayFlags(); t[k] = (t[k] || 0) + 1; SD.store.set('en-today', t); };

  // ---------- modal ----------
  en.modal = (content) => {
    const close = () => { back.remove(); document.removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    const back = h('div', { class: 'modal-back', onclick: (e) => { if (e.target === back) close(); } },
      h('div', { class: 'card modal' }, h('button', { class: 'icon-btn x', type: 'button', onclick: close, title: 'Close' }, '✕'), content));
    document.body.append(back);
    document.addEventListener('keydown', esc);
    SD.onLeave(close);
    return close;
  };

  // ---------- word details ----------
  en.wordModal = (w) => {
    const row = (lab, val) => (val && (!Array.isArray(val) || val.length) ? h('div', { class: 'wd-row' }, h('b', null, lab), h('div', null, Array.isArray(val) ? val.map((x, i) => [i ? ', ' : '', x]) : h('span', { html: val }))) : null);
    const srs = en.srs.get(w.id);
    en.modal(h('div', { class: 'word-detail' },
      h('h2', null, w.w, en.spk(w.w, { slow: true }), en.lvlChip(w.lvl)),
      h('div', { class: 'w-row', style: { margin: '4px 0 12px' } }, h('span', { class: 'mono muted' }, w.ipa || ''), h('i', { class: 'muted' }, { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', phr: 'phrase', prep: 'preposition', conj: 'conjunction', det: 'determiner' }[w.pos] || w.pos), h('span', { class: 'kw-chip' }, w.topic)),
      h('div', { class: 'wd-row' }, h('b', null, 'Meaning'), h('div', null, h('div', { style: { fontSize: '1.08rem', fontWeight: 600 } }, w.m), en.hiLine ? en.hiLine(w.id) : null)),
      h('div', { class: 'wd-row' }, h('b', null, 'Example'), en.line(w.ex)),
      row('Synonyms', w.syn), row('Opposites', w.ant), row('Word family', w.fam), row('Collocations', w.col), row('Note', w.note),
      h('div', { class: 'wd-row' }, h('b', null, 'Say it'), en.speakCheck(w.ex, (p) => { if (p >= 70) en.xp.add(2); en.mark('speak'); })),
      h('div', { class: 'w-row', style: { marginTop: '12px' } }, en.starBtn(w.id), srs ? h('span', { class: 'small muted' }, `Box ${srs.b} of 6 · next review ${srs.due <= en.today() ? 'today' : 'in ' + (srs.due - en.today()) + ' day(s)'}`) : null)));
  };

  // ---------- settings ----------
  const openSettings = () => {
    const st = en.settings.get();
    const acc = h('select', null, Object.entries(en.accents).map(([k, v]) => h('option', { value: k, selected: k === st.accent }, v)));
    const rate = h('input', { type: 'range', min: 0.6, max: 1.3, step: 0.05, value: st.rate, class: 'slider-wide' });
    const rateLab = h('b', null, st.rate + '×');
    const goal = h('select', null, [20, 50, 100, 150, 250].map((g) => h('option', { value: g, selected: g === st.goal }, `${g} XP / day${g === 50 ? ' (recommended)' : ''}`)));
    const mine = h('select', null, [['en-IN', '🇮🇳 Indian English (recommended)'], ['en-US', '🇺🇸 American'], ['en-GB', '🇬🇧 British']].map(([k, t]) => h('option', { value: k, selected: (st.listenLang || 'en-IN') === k }, t)));
    const hi = h('input', { type: 'checkbox', checked: st.hindi !== false });
    const size = h('select', null, [['n', 'Normal'], ['l', 'Large'], ['xl', 'Extra large']].map(([k, t]) => h('option', { value: k, selected: (st.size || 'n') === k }, t)));
    const save = () => { en.settings.set({ accent: acc.value, rate: +rate.value, goal: +goal.value, hindi: hi.checked, size: size.value, listenLang: mine.value }); rateLab.textContent = rate.value + '×'; en.applySize(); en.pill(); };
    [acc, rate, goal, hi, size, mine].forEach((x) => x.addEventListener('change', save));
    rate.addEventListener('input', () => { rateLab.textContent = rate.value + '×'; });
    const voices = en.canSpeak ? speechSynthesis.getVoices().filter((v) => /^en/.test(v.lang)).length : 0;
    en.modal(h('div', null, h('h2', null, '⚙️ Settings'),
      h('div', { class: 'set-grid' },
        h('label', null, '🗣️ Accent of the voice you hear', acc),
        h('label', null, '🎙️ My accent (the speaking check listens for this)', mine),
        h('label', null, h('span', null, '🐢 Speaking speed ', rateLab), rate),
        h('div', { class: 'w-row' }, h('button', { class: 'btn', type: 'button', onclick: () => { save(); en.say('Hello! This is how I sound. Is this speed comfortable for you?'); } }, '🔊 Test the voice'),
          h('span', { class: 'small muted' }, en.canSpeak ? `${voices} English voice(s) found on this device.` : 'No speech voices in this browser.')),
        h('label', null, '🎯 Daily goal', goal),
        h('label', null, '🔠 Text size', size),
        h('label', { class: 'w-row' }, hi, ' 🇮🇳 Show Hindi meanings (हिंदी अर्थ) next to hard words'),
        h('p', { class: 'small muted' }, '🎙️ Speaking checks use your browser’s speech recognition (works in Chrome, Edge and Safari; it needs microphone permission). ', en.canListen ? '✅ Available here.' : '❌ Not available in this browser — you can still rate yourself.'),
        h('div', { class: 'w-row' }, h('a', { class: 'btn', href: '#/stats' }, '📈 Progress & backup')))));
  };

  // ================= Today (home) =================
  const ring = (pct) => {
    const r = 26, C = 2 * Math.PI * r;
    return s('svg', { class: 'goal-ring', viewBox: '0 0 64 64' }, s('circle', { class: 'bg', cx: 32, cy: 32, r }), s('circle', { class: 'fg', cx: 32, cy: 32, r, 'stroke-dasharray': C, 'stroke-dashoffset': C * (1 - Math.min(1, pct)), transform: 'rotate(-90 32 32)' }));
  };
  en.wordOfDay = () => {
    const pool = en.words.filter((w) => w.lvl !== 'A1');
    return pool.length ? pool[(en.today() * 7919) % pool.length] : null;
  };
  // 💡 one common Hindi-speaker mistake per day (From Hindi rows + Say-it sentences that have a known mistake)
  en.dailyTip = () => {
    const rows = (en.hindiMapRows ? en.hindiMapRows() : []).map((r) => ({ hi: r.hx, x: r.x, e: r.e, why: `${r.tense}: ${r.w}`, href: '#/l/' + r.lesson + '/short', label: 'Learn it in 2 min' }))
      .concat((en.data.sayit || []).filter((s) => s.x).map((s) => ({ hi: s.h, x: s.x, e: s.e, why: s.w || '', href: '#/sayit', label: 'More like this' })));
    return rows.length ? rows[(en.today() * 7907) % rows.length] : null;
  };
  // Simple Home (default): three steps and nothing else, so there is nothing to decide.
  // "Show everything" switches to the full Home (fullHome) and is remembered in sd-en-home-full.
  SD.pages.home = (app) => {
    const full = SD.store.get('en-home-full', false);
    const toggle = (on) => h('button', { class: 'btn', type: 'button', onclick: () => { SD.store.set('en-home-full', on); SD.render(); } }, on ? '📋 Show everything' : '✨ Back to the simple Home');
    if (full) { fullHome(app); app.append(h('div', { class: 'w-row section', style: { justifyContent: 'center' } }, toggle(false))); return; }

    const st = en.settings.get();
    const all = en.ordered(), nDone = en.done.count();
    const nextL = en.nextLesson ? en.nextLesson() : all.find((l) => !en.done.has(l.id)) || all[0];
    const hour = new Date().getHours();
    const dd = en.daily ? en.daily.doneToday() : false;
    const step = (n, done, body) => h('div', { class: 'home-step' + (done ? ' done' : '') }, h('div', { class: 'hs-n' }, done ? '✓' : n), h('div', { class: 'hs-body' }, body));

    app.append(h('section', { class: 'hero' },
      h('h1', null, hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening', '! ', h('em', null, 'Two steps'), ' today.'),
      h('p', { class: 'lead' }, 'Do them in order. That is enough for one day. Small steps every day work better than a lot on one day.')));

    // 1 — Daily 10
    app.append(step(1, dd, [
      h('div', { class: 'hs-t' }, dd ? 'Daily 10 — done ✅' : 'Do your Daily 10'),
      h('p', { class: 'hs-s' }, dd ? 'Great work. You can open it again to see your summary.' : 'New words, your cards, a short quiz, and speaking. About 10 minutes. Just follow the steps.'),
      h('a', { class: 'btn ' + (dd ? '' : 'primary big-btn'), href: '#/daily' }, dd ? 'Open' : '▶️ Start'),
    ]));

    // 2 — one lesson (short version first)
    if (nextL) app.append(step(2, false, [
      h('div', { class: 'hs-t' }, nDone ? 'Continue your lesson' : 'Start your first lesson'),
      h('p', { class: 'hs-s' }, h('b', null, nextL.e, ' ', nextL.title), h('br'), 'Read the 2-minute version first. If you have time, do the full lesson.'),
      en.pathProgress ? (() => { const pp = en.pathProgress(), office = en.pathMode() === 'office';
        return h('p', { class: 'small muted', style: { margin: '-6px 0 10px' } }, office ? `🏢 Office-first path · ${pp.done} of ${pp.total} done · ` : `📚 Full course order · ${pp.done} of ${pp.total} done · `,
          h('a', { href: '#/path' }, 'see the path'), ' · ',
          h('a', { href: 'javascript:void 0', onclick: () => { en.setPath(office ? 'course' : 'office'); SD.render(); } }, office ? 'use course order' : 'use office-first')); })() : null,
      h('div', { class: 'w-row' },
        h('a', { class: 'btn primary', href: '#/l/' + nextL.id + '/short' }, '⚡ 2-minute version'),
        h('a', { class: 'btn', href: '#/l/' + nextL.id }, `Full lesson (~${nextL.mins || 12} min)`)),
    ]));

    // 💡 today's mistake to avoid — 10 seconds, no decision needed
    const tip = en.dailyTip();
    if (tip) app.append(h('div', { class: 'card home-tip section' },
      h('div', { class: 'r-label' }, '💡 Today’s mistake to avoid'),
      en.hiTextLine ? en.hiTextLine(tip.hi) : null,
      h('div', { class: 'tip-no' }, '❌ ', h('s', null, tip.x)),
      h('div', { class: 'tip-yes' }, '✅ ', h('b', null, tip.e), ' ', en.spk(tip.e, { slow: true })),
      tip.why ? h('div', { class: 'small muted' }, tip.why) : null,
      h('a', { class: 'small', href: tip.href }, tip.label, ' →')));

    // only if something is waiting: due cards, a lesson to revise, saved mistakes
    const due = en.srs.due().length;
    const rv = en.revise ? en.revise.due() : [];
    const nMist = en.notebook ? en.notebook.count() : 0;
    const waiting = [
      due ? ['🃏', `${due} word card${due === 1 ? '' : 's'} to review`, '#/review'] : null,
      rv.length ? ['🔁', `Revise: ${rv[0].title}`, '#/l/' + rv[0].id + '/short'] : null,
      nMist ? ['📓', `${nMist} mistake${nMist === 1 ? '' : 's'} to fix`, '#/mistakes'] : null,
      (() => { // 🧭 the coach’s focus for this week (not when it is just “do your Daily 10” — step 1 says that already)
        const c = en.coach ? en.coach().focus : null;
        return c && c.href !== '#/daily' ? ['🧭', `This week’s focus: ${c.t}`, c.href] : null; })(),
      (() => { // your most repeated writing mistake → its 2-minute lesson
        const p = en.weak && !(en.coach && /^Fix one rule/.test(en.coach().focus.t)) ? en.weak.top(1, 2)[0] : null; // the coach line already shows it
        const id = p && en.CHECK_LESSON ? en.CHECK_LESSON[p.msg] : null;
        return p ? ['🎯', `You often write “${p.ex}” (${p.n}×) — learn this rule in 2 min`, id ? '#/l/' + id + '/short' : '#/mistakes'] : null; })(),
      en.backupDue && en.backupDue() ? ['💾', 'Save a backup of your progress (30 seconds)', '#/stats'] : null,
    ].filter(Boolean);
    if (waiting.length) app.append(h('div', { class: 'section' }, h('div', { class: 'mini-title' }, 'Extra, if you have time'),
      h('div', { class: 'plan-list' }, waiting.map(([e, t, href]) => h('a', { class: 'plan-item', href }, h('span', { class: 'pi-e' }, e), h('div', { class: 'pi-t' }, t), h('span', { class: 'muted' }, '›'))))));

    // my progress, in one line
    const known = en.mc ? en.mc.known() : 0;
    app.append(h('a', { class: 'home-progress section', href: '#/stats' },
      h('span', null, h('b', null, '🔥 ', en.xp.streak()), ' day streak'),
      h('span', null, h('b', null, en.xp.todayXp(), ' / ', st.goal), ' points today'),
      h('span', null, h('b', null, '✅ ', nDone), ' lessons done'),
      h('span', null, h('b', null, '🧠 ', known), ' words known'),
      en.weekStats ? h('span', null, h('b', null, '📅 ', en.weekStats()[0].now, '/7'), ' days this week') : null));

    app.append(h('div', { class: 'w-row section', style: { justifyContent: 'center' } },
      h('a', { class: 'btn', href: '#/menu' }, '🧰 All tools'), toggle(true)));
  };

  const fullHome = (app) => {
    const st = en.settings.get();
    const xpT = en.xp.todayXp(), streak = en.xp.streak();
    const due = en.srs.due().length, deck = en.srs.count();
    const all = en.ordered(), nDone = en.done.count();
    const nextL = en.nextLesson ? en.nextLesson() : all.find((l) => !en.done.has(l.id)) || all[0];
    const flags = en.todayFlags();
    const hour = new Date().getHours();
    app.append(h('section', { class: 'hero' },
      h('h1', null, hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening', '! Let’s get ', h('em', null, 'fluent'), '.'),
      h('p', { class: 'lead' }, `${all.length} interactive lessons, ${en.words.length} words with audio, flashcards that remember what you forget, games, a pronunciation lab and a phrasebook for work — all in one place. 20 minutes a day is enough.`)));

    // the one button: a guided 10-minute session, so there is nothing to choose
    if (en.daily) {
      const dd = en.daily.doneToday();
      app.append(h('a', { class: 'daily-cta' + (dd ? ' done' : ''), href: '#/daily' },
        h('span', { class: 'dc-e' }, dd ? '✅' : '▶️'),
        h('span', null, h('b', null, dd ? 'Daily 10 done — see you tomorrow!' : 'Start today’s Daily 10'),
          h('small', null, dd ? 'Open it again to see your summary.' : '3 office words · your due cards · connector practice · say one sentence. ~10 minutes, no decisions.')),
        h('span', { class: 'btn primary' }, dd ? 'Open' : 'Start →')));
    }

    app.append(h('div', { class: 'today-grid' },
      h('a', { class: 'stat-card', href: '#/stats' }, h('div', { class: 'w-row' }, ring(xpT / st.goal), h('div', null, h('div', { class: 'big' }, `${xpT}`), h('div', { class: 'lab' }, `of ${st.goal} XP today`)))),
      h('a', { class: 'stat-card', href: '#/stats' }, h('div', { class: 'big' }, '🔥 ', streak), h('div', { class: 'lab' }, `day streak${streak ? '' : ' — start one today!'}`)),
      h('a', { class: 'stat-card', href: '#/review' }, h('div', { class: 'big' }, '🃏 ', due), h('div', { class: 'lab' }, `cards due · ${deck} in your deck`)),
      h('a', { class: 'stat-card', href: '#/path' }, h('div', { class: 'big' }, '✅ ', nDone), h('div', { class: 'lab' }, `of ${all.length} lessons done`))));

    // featured: the how-to-learn guide (read it first)
    const gDone = en.guideDone ? en.guideDone() : 0;
    app.append(h('a', { class: 'feature-card section', href: gDone ? '#/guide' : '#/guide/1', style: { '--c-speed': '#f59e0b' } },
      h('div', { class: 'f-e' }, '📖'),
      h('div', null, h('h3', null, gDone ? `How to learn English — ${gDone} / 10 chapters read` : 'New here? Read this first: how to learn English'), h('p', null, 'Why you feel stuck, how to explain anything in 3 sentences, what to do every day, and a 30-day plan. Written for someone who feels “bad at English”.')),
      h('span', { class: 'btn primary' }, gDone ? 'Continue →' : 'Read →')));

    // featured: Office English
    const off = all.filter((l) => l.mod === 'office');
    if (off.length) {
      const nxt = off.find((l) => !en.done.has(l.id)) || off[0];
      app.append(h('a', { class: 'feature-card section', href: '#/l/' + nxt.id },
        h('div', { class: 'f-e' }, '🏢'),
        h('div', null, h('h3', null, 'Office English: connectors & everyday office vocabulary'), h('p', null, `${off.length} lessons · ${(en.data.connectors || []).length} connectors · ${en.words.filter((w) => w.topic === 'office').length} office words — how people really join sentences, run meetings and write updates at work.`)),
        h('span', { class: 'btn primary' }, off.some((l) => en.done.has(l.id)) ? 'Continue →' : 'Start →')));
    }

    const tdone = all.filter((l) => l.mod === 'tense' && en.done.has(l.id)).length, tall = all.filter((l) => l.mod === 'tense').length;
    app.append(h('a', { class: 'feature-card section', href: '#/tenses', style: { '--c-speed': '#8b5cf6' } },
      h('div', { class: 'f-e' }, '⏳'),
      h('div', null, h('h3', null, `Tense Lab — ${tdone} / ${tall} tense lessons done`), h('p', null, 'The 3 × 4 grid, a block builder, a decision tree, real office texts with every verb coloured, side-by-side comparisons, a speed drill that remembers your weak tenses, and a printable one-page map.')),
      h('span', { class: 'btn primary' }, 'Open →')));

    app.append(h('a', { class: 'feature-card section', href: '#/cards', style: { '--c-speed': '#15a34a' } },
      h('div', { class: 'f-e' }, '🧠'),
      h('div', null, h('h3', null, 'Memory cards: every word you should learn'), h('p', null, `${en.mc ? en.mc.known() : 0} known so far · words, phrasal verbs, idioms and connectors as flip cards, office words first. No setup — just tap “I know it” or “Still learning”.`)),
      h('span', { class: 'btn primary' }, 'Study →')));

    if ((en.data.behave || []).length) app.append(h('a', { class: 'feature-card section', href: '#/behave', style: { '--c-speed': '#0ea5e9' } },
      h('div', { class: 'f-e' }, '🎤'),
      h('div', null, h('h3', null, 'Behavioural interview prep'), h('p', null, `${en.data.behave.length} “Tell me about a time…” questions with picture stories, model answers, a coach for your own answers, a story bank and a timed mock interview.`)),
      h('span', { class: 'btn primary' }, 'Prepare →')));

    // word of the day
    const w = en.wordOfDay();
    if (w) app.append(section('🌟 Word of the day', null, h('div', { class: 'card wotd' },
      h('div', null, h('div', { class: 'w-big' }, w.w, en.spk(w.w, { slow: true }), en.lvlChip(w.lvl)), h('div', { class: 'ipa' }, w.ipa, ' · ', w.pos),
        h('p', { style: { fontSize: '1.1rem', margin: '8px 0 4px', fontWeight: 600 } }, w.m), en.line(w.ex),
        w.syn && w.syn.length ? h('div', { class: 'small muted' }, 'Similar: ', w.syn.join(', ')) : null),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' } }, en.starBtn(w.id), h('button', { class: 'btn', type: 'button', onclick: () => en.wordModal(w) }, 'More ›')))));

    // today's plan
    const learnedToday = Object.values(en.srs.all()).some((c) => c.add && Math.floor((c.add - new Date().getTimezoneOffset() * 60000) / 86400000) === en.today());
    const lessonToday = Object.values(en.done.all()).some((t) => Math.floor((t - new Date().getTimezoneOffset() * 60000) / 86400000) === en.today());
    const item = (ok, e, t, sub, href, onclick) => h(href ? 'a' : 'div', { class: 'plan-item' + (ok ? ' ok' : ''), href, onclick, style: onclick ? { cursor: 'pointer' } : null },
      h('span', { class: 'pi-e' }, ok ? '✅' : e), h('div', null, h('div', { class: 'pi-t' }, t), h('div', { class: 'pi-s' }, sub)), h('span', { class: 'muted' }, '›'));
    const gameIds = Object.keys(en.games || {});
    const g = gameIds.length ? en.games[gameIds[en.today() % gameIds.length]] : null;
    app.append(section('📅 Today’s 20-minute plan', null, h('div', { class: 'plan-list' },
      item(due === 0 && deck > 0, '🃏', due ? `Review ${due} flashcard${due === 1 ? '' : 's'}` : deck ? 'Flashcards: all caught up' : 'Start your flashcard deck', due ? '~' + Math.ceil(due / 4) + ' min · spaced repetition beats cramming' : 'Add words you want to remember', '#/review'),
      nextL ? item(lessonToday, nextL.e, (nDone ? 'Continue: ' : 'Start: ') + nextL.title, `${mods[nextL.mod].name} · ~${nextL.mins || 12} min`, '#/l/' + nextL.id) : null,
      item(learnedToday, '📚', 'Learn 5 new words', 'From the word bank, at your level', '#/review/new'),
      g ? item(!!flags.game, g.e, 'Play: ' + g.name, g.desc, '#/games/' + gameIds[en.today() % gameIds.length]) : null,
      item(!!flags.speak, '🎙️', 'Say 3 sentences out loud', 'Shadowing in the pronunciation lab', '#/sounds/shadow'),
      (() => { const rv = en.revise ? en.revise.due() : []; return rv.length ? item(false, '🔁', `Revise: ${rv[0].title}`, `2-minute recap of a lesson you finished earlier${rv.length > 1 ? ` · ${rv.length} lessons due` : ''}`, '#/l/' + rv[0].id + '/short') : null; })(),
      en.notebook && en.notebook.count() ? item(false, '📓', `Fix your mistakes (${en.notebook.count()} saved)`, 'Questions you got wrong before — right twice in a row and they leave', '#/mistakes') : null)));

    // modules
    app.append(section('🧭 The course', null, h('div', { class: 'mod-grid' }, Object.keys(mods).map((k) => {
      const ls = all.filter((l) => l.mod === k);
      if (!ls.length) return null;
      const d = ls.filter((l) => en.done.has(l.id)).length;
      const m = mods[k];
      return h('a', { class: 'mod-card', 'data-cat': m.color, href: '#/path/' + k },
        h('div', { class: 'm-e' }, m.e), h('h3', null, m.name), h('p', null, m.why),
        h('div', { class: 'progress', style: { marginTop: 'auto' } }, h('i', { style: { width: (100 * d / ls.length) + '%' } })), h('span', { class: 'small muted' }, `${d} / ${ls.length} lessons`));
    }))));

    app.append(section('🧠 How to use this site', null, h('div', { class: 'grid grid-2' },
      h('div', { class: 'card' }, h('h3', null, '🔁 The daily loop'), h('ul', { class: 'plain-list' },
        h('li', null, '🃏 Review due flashcards first (5 min)'), h('li', null, '📖 One lesson, or half a lesson (10 min)'), h('li', null, '🎮 One game or the phrasebook (5 min)'), h('li', null, '🎙️ Say things OUT LOUD — every 🔊 has a 🐢 slow twin, and 🎙️ checks your pronunciation'))),
      h('div', { class: 'card' }, h('h3', null, '🧩 Every lesson has the same shape'), h('ul', { class: 'plain-list' },
        h('li', null, '🗣️ The idea in simple English + a picture to remember it'), h('li', null, '🎮 Interactive diagrams and playgrounds'), h('li', null, '📏 Rules with examples you can listen to'), h('li', null, '🩹 Common mistakes, then 10+ practice questions'))))));
  };

  // ================= Roadmap =================
  SD.pages.path = (app, focus) => {
    const all = en.ordered(), n = en.done.count();
    const nextUp = en.nextLesson ? en.nextLesson() : all.find((l) => !en.done.has(l.id)) || all[0];
    app.append(h('section', { class: 'hero' },
      h('h1', null, 'The ', h('em', null, 'English'), ' course'),
      h('p', { class: 'lead' }, `${all.length} lessons in ${Object.keys(mods).length} modules, from the sounds of English to writing professional emails. Do “Start here” first; after that, jump to whatever you need most.`),
      h('div', { class: 'progress', style: { maxWidth: '520px', margin: '12px 0' } }, h('i', { style: { width: (all.length ? 100 * n / all.length : 0) + '%' } })),
      h('div', { class: 'w-row' }, nextUp ? h('a', { class: 'btn primary', href: '#/l/' + nextUp.id }, n ? '▶ Continue: ' : '▶ Start: ', nextUp.title) : null,
        h('a', { class: 'btn', href: '#/grammar' }, '📐 Grammar sheet'), h('a', { class: 'btn', href: '#/games' }, '🎮 Games')),
      h('div', { class: 'chipset', style: { marginTop: '12px' } }, Object.keys(mods).map((k) => h('a', { class: 'fchip', href: '#/path/' + k, 'data-cat': mods[k].color }, mods[k].e, ' ', mods[k].name.split(':')[0])))));
    // 🎯 your path (office-first by default): the order Home suggests
    if (en.pathProgress && !focus) {
      const pp = en.pathProgress(), office = en.pathMode() === 'office';
      app.append(section(office ? `🎯 Your path: Office first · ${pp.done} / ${pp.total} done` : `🎯 Your path: full course order · ${pp.done} / ${pp.total} done`, 'my-path',
        h('div', { class: 'w-row', style: { marginBottom: '10px' } },
          h('button', { class: 'tab' + (office ? ' on' : ''), type: 'button', onclick: () => { en.setPath('office'); SD.render(); } }, '🏢 Office first (recommended)'),
          h('button', { class: 'tab' + (!office ? ' on' : ''), type: 'button', onclick: () => { en.setPath('course'); SD.render(); } }, '📚 Course order')),
        office ? h('ol', { class: 'path-list' }, pp.list.map((l) => h('li', { class: en.done.has(l.id) ? 'ok' : l === nextUp ? 'now' : '' },
          h('a', { href: '#/l/' + l.id }, en.done.has(l.id) ? '✅ ' : l === nextUp ? '▶️ ' : '', l.e, ' ', l.title)))) :
          h('p', { class: 'small muted' }, 'Lessons follow the modules below, from the sounds of English to writing.')));
    }
    let num = 0;
    Object.keys(mods).forEach((k) => {
      const ls = all.filter((l) => l.mod === k);
      if (!ls.length) return;
      const m = mods[k], d = ls.filter((l) => en.done.has(l.id)).length;
      const block = h('div', { class: 'mod-block', 'data-cat': m.color, id: 'mod-' + k },
        h('div', { class: 'mod-head' }, h('div', { class: 'mod-emoji' }, m.e), h('div', null, h('h2', null, m.name), h('p', null, m.why)), h('span', { class: 'mod-count' }, `${d} / ${ls.length}`)),
        h('div', { class: 'lesson-grid' }, ls.map((l) => {
          num++;
          const done = en.done.has(l.id);
          return h('a', { class: 'lesson-card' + (done ? ' done' : ''), href: '#/l/' + l.id }, h('span', { class: 'l-num' }, done ? '✓' : num),
            h('div', null, h('div', { class: 'l-title' }, l.e, ' ', l.title), h('div', { class: 'l-sub' }, l.sub), h('div', { class: 'l-meta' }, en.lvlChip(l.lvl), `⏱ ${l.mins || 12} min`, l.practice ? ` · ${l.practice.length} exercises` : '')));
        })));
      app.append(block);
    });
    if (focus) SD.after(() => { const el = document.getElementById('mod-' + focus); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  };

  // ================= One lesson =================
  const REG = { f: 'formal', n: 'neutral', i: 'informal' };
  en.regChip = (r) => (r ? h('span', { class: 'reg reg-' + r }, REG[r] || r) : null);
  SD.pages.l = (app, id) => {
    const all = en.ordered();
    const L = en.byId()[id];
    if (!L) { location.hash = '#/path'; return; }
    const i = all.indexOf(L);
    // ← Previous / Next → follow your learning path (office-first by default), not only the book order
    const seq = en.pathList ? en.pathList() : all, pi = seq.indexOf(L), prev = seq[pi - 1], next = seq[pi + 1];
    const inPath = en.pathMode && en.pathMode() === 'office' && next && pi + 1 < (en.PATH_OFFICE || []).length;
    const m = mods[L.mod];
    const wrap = h('div', { 'data-cat': m.color });
    app.append(wrap);
    const toc = h('div', { class: 'lesson-toc no-print' });
    wrap.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/path/' + L.mod }, '← Course'), modChip(L.mod), en.lvlChip(L.lvl),
      h('span', { class: 'small muted' }, `⏱ ~${L.mins || 12} min · lesson ${i + 1} of ${all.length}` + (en.pathMode && en.pathMode() === 'office' && pi < (en.PATH_OFFICE || []).length ? ` · 🏢 path ${pi + 1}/${en.PATH_OFFICE.length}` : ''))));
    wrap.append(h('div', { class: 'lesson-head', style: { marginTop: '12px' } }, h('div', { class: 'lesson-emoji' }, L.e),
      h('div', null, h('h1', null, L.title), h('p', { class: 'one-line' }, L.sub),
        en.shortVersion ? h('button', { class: 'btn short-btn', type: 'button', onclick: () => en.shortVersion(L) }, '⚡ Short version (2 min)') : null)), toc);
    const add = (key, title, el) => {
      wrap.append(section(title, 'sec-' + key, el));
      toc.append(h('a', { onclick: () => document.getElementById('sec-' + key).scrollIntoView({ behavior: 'smooth', block: 'start' }) }, title.replace(/\s*\(.*\)$/, '')));
    };

    // the intro card, with 🔊 Read it to me (reads its <p> paragraphs; the Hindi line and the long version are skipped)
    const plainCard = h('div', { class: 'card plain-eng section' },
      h('div', { class: 'r-label read-head' }, h('span', null, '🗣️ In simple English')),
      [].concat(L.plain).map((p) => h('p', { html: p })),
      L.hi && en.settings.get().hindi !== false ? h('p', { class: 'hi-m hi-sum', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' ', L.hi) : null,
      L.plainLong ? h('details', { class: 'plain-long' }, h('summary', null, '📖 Read the longer explanation'), [].concat(L.plainLong).map((p) => h('p', { html: p }))) : null);
    if (en.canSpeak) plainCard.querySelector('.read-head').append(en.readBtn(plainCard));
    wrap.append(plainCard);
    if (L.remember) wrap.append(h('div', { class: 'card remember' }, h('div', { class: 'r-label' }, '🧠 Remember this'), h('div', { class: 'r-text', html: L.remember }),
      L.hiRem && en.settings.get().hindi !== false ? h('div', { class: 'hi-m hi-rem', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' ', L.hiRem) : null));
    // the Hindi you think in → this lesson’s English (tenses, से / में / पर, a / the — en-tense-hindi.js)
    const thRows = (en.hindiMapRows ? en.hindiMapRows() : []).filter((r) => r.lesson === L.id);
    if (thRows.length && en.settings.get().hindi !== false) wrap.append(h('div', { class: 'card th-lesson' }, h('div', { class: 'r-label' }, '🇮🇳 When you think it in Hindi'),
      thRows.map((r) => h('div', { class: 'th-mini' }, h('span', { lang: 'hi' }, h('b', null, r.hp), ' · ', r.hx), h('div', null, '→ ', h('b', null, r.e), h('span', { class: 'small muted' }, '  ❌ ', h('s', null, r.x))))),
      h('a', { class: 'small', href: '#/fromhindi' }, 'All “From Hindi” maps →')));
    // sound lessons: the Hindi-speaker sound habits for this lesson (en-sounds-hindi.js)
    const sndG = (en.SOUNDS_HI || []).filter((g) => g.lesson === L.id);
    if (sndG.length) wrap.append(h('a', { class: 'card th-lesson', href: '#/hindisounds', style: { textDecoration: 'none', color: 'inherit' } }, h('div', { class: 'r-label' }, '🇮🇳 Hindi speakers: practise these sounds'),
      h('div', null, sndG.map((g) => `${g.e} ${g.t}`).join(' · ')), h('span', { class: 'small' }, 'Ear training + mic test →')));
    if (L.analogy) add('pic', '🖼️ Picture it', h('div', { class: 'card analogy' }, h('div', { class: 'a-emoji' }, L.analogy.e), h('p', { html: L.analogy.t })));
    (L.w || []).forEach((x, k) => {
      const box = h('div');
      if (x.try) box.append(h('div', { class: 'sim-try', html: '<b>Try: </b>' + x.try }));
      add('w' + k, '🎮 ' + (x.title || 'Play with it'), box);
      en.widget(box, x.id, x.opts);
    });
    if (L.rules && L.rules.length) {
      add('rules', '📏 The rules, one by one', h('div', { class: 'rule-list' }, L.rules.map((r, k) => h('div', { class: 'card rule' },
        h('div', { class: 'r-n' }, k + 1),
        h('div', null, h('div', { class: 'r-t', html: r.t }),
          r.ex && r.ex.length ? h('div', { class: 'r-ex' }, r.ex.map((x) => en.line(x))) : null,
          r.no && r.no.length ? h('div', { class: 'r-no' }, r.no.map((x) => en.line(x, 'no'))) : null)))));
    }
    const tables = [].concat(L.table || [], L.tables || []);
    if (tables.length) {
      add('table', '📋 Reference table', h('div', { class: 'grid', style: { gap: '14px' } }, tables.map((t) => h('div', { class: 'card', style: { padding: '12px' } },
        t.title ? h('div', { class: 'w-title' }, t.title) : null,
        h('div', { class: 'cmp-wrap' }, h('table', { class: 'cmp-table' }, h('tr', null, t.cols.map((c) => h('th', { html: c }))), t.rows.map((r) => h('tr', null, r.map((c, j) => h('td', { html: j === 0 ? '<b>' + c + '</b>' : c }))))))))));
    }
    if (L.dialog && L.dialog.lines) {
      const who = [...new Set(L.dialog.lines.map((x) => x[0]))];
      const bubbles = L.dialog.lines.map(([w, t]) => h('div', { class: 'bubble' + (who.indexOf(w) % 2 ? ' b' : '') }, en.spk(t), h('div', null, h('div', { class: 'who' }, w), h('div', { html: t }))));
      let playing = false;
      const playAll = h('button', { class: 'btn primary', type: 'button' }, '▶ Play the whole conversation');
      playAll.addEventListener('click', async () => {
        if (playing) { playing = false; en.stopSpeech(); playAll.textContent = '▶ Play the whole conversation'; return; }
        playing = true; playAll.textContent = '⏹ Stop';
        const alive = SD.alive();
        for (let k = 0; k < bubbles.length && playing && alive(); k++) {
          bubbles.forEach((b, j) => b.classList.toggle('playing', j === k));
          bubbles[k].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          await en.say(L.dialog.lines[k][1]);
          await SD.sleep(250);
        }
        bubbles.forEach((b) => b.classList.remove('playing'));
        playing = false; playAll.textContent = '▶ Play the whole conversation';
      });
      add('dialog', '💬 ' + (L.dialog.title || 'Listen to a real conversation'), h('div', { class: 'card' }, h('div', { class: 'w-row', style: { marginBottom: '10px' } }, playAll, new Set(L.dialog.lines.map((x) => x[0])).size >= 2 ? h('a', { class: 'btn', href: '#/roleplay/' + L.id }, '🎭 Role-play: say one part yourself') : null), h('div', { class: 'dialog' }, bubbles)));
    }
    if (L.phrases && L.phrases.length) {
      add('phrases', '💬 Useful phrases', h('div', { class: 'phrase-grid' }, L.phrases.map(([t, use, reg]) => h('div', { class: 'phrase' }, en.spk(t, { slow: true }),
        h('div', null, h('div', { class: 'p-t' }, h('span', { html: t }), en.regChip(reg)), use ? h('div', { class: 'p-u', html: use }) : null)))));
    }
    if (L.mistakes && L.mistakes.length) {
      add('mistakes', '🩹 Common mistakes', h('div', { class: 'mistake-list' }, L.mistakes.map(([bad, good, why]) => h('div', { class: 'mistake' },
        h('div', { class: 'm-wrong' }, '✗', h('span', { html: bad })), h('div', { class: 'm-right' }, '✓', en.spk(good), h('span', { html: good })), why ? h('div', { class: 'm-why', html: '💡 ' + why }) : null))));
    }
    if (L.tips && L.tips.length) add('tips', '💡 Tips', h('div', { class: 'card tips' }, h('ul', { class: 'plain-list' }, L.tips.map((t) => h('li', { html: t })))));
    if (L.practice && L.practice.length) {
      const box = h('div');
      add('practice', `✅ Practice (${L.practice.length} questions)`, box);
      en.practice(box, L.practice, { title: L.title, kind: 'lesson', onFinish: (sc, n) => { const best = SD.store.get('en-lbest', {}); best[L.id] = Math.max(best[L.id] || 0, Math.round(100 * sc / n)); SD.store.set('en-lbest', best); } });
    }
    if (L.speak && L.speak.length) {
      add('speak', '🎙️ Say it out loud', h('div', { class: 'grid', style: { gap: '10px' } }, L.speak.map((t) => en.speakCheck(t, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(2); }))));
    }
    if (L.words && L.words.length) {
      add('words', '📚 Words from this lesson', h('div', { class: 'word-chips' }, L.words.map((x) => {
        const w = en.word(x);
        return h('span', { class: 'word-chip', title: w ? w.m : '', onclick: () => (w ? en.wordModal(w) : en.say(x)) }, x, en.spk(x), w ? h('span', { class: 'small muted' }, 'ⓘ') : null);
      })));
    }
    if (L.keywords && L.keywords.length) wrap.append(section('🏷️ Key terms', null, h('div', { class: 'kw' }, L.keywords.map((k) => h('span', { class: 'kw-chip' }, k)))));

    const btn = h('button', { class: 'btn big done-btn', type: 'button' });
    const paint = () => { const d = en.done.has(L.id); btn.classList.toggle('is-done', d); btn.textContent = d ? '✓ Done' : 'Mark lesson as done ✓ (+20 XP)'; };
    btn.addEventListener('click', () => { en.done.toggle(L.id); paint(); });
    paint();
    wrap.append(h('div', { class: 'card section got-it' }, h('span', null, 'Could you explain this to a friend — and use it in a sentence of your own?'), btn));
    wrap.append(h('div', { class: 'lesson-nav' },
      prev ? h('a', { class: 'road-card', href: '#/l/' + prev.id }, h('div', { class: 'muted small' }, '← Previous'), h('b', null, prev.e, ' ', prev.title)) : h('span'),
      next ? h('a', { class: 'road-card next', href: '#/l/' + next.id }, h('div', { class: 'muted small' }, inPath ? `Next in your 🏢 office path (${pi + 2} of ${en.PATH_OFFICE.length}) →` : en.pathMode && en.pathMode() === 'office' && pi === (en.PATH_OFFICE || []).length - 1 ? '🎉 Office path finished — continue with the full course →' : next.mod !== L.mod ? `Next module: ${mods[next.mod].name} →` : 'Next →'), h('b', null, next.e, ' ', next.title))
        : h('a', { class: 'road-card next', href: '#/path' }, h('div', { class: 'muted small' }, 'Course complete →'), h('b', null, 'Back to the course'))));
    // #/l/<id>/short opens the 2-minute short version (used by revision links)
    if (/\/short$/.test(location.hash) && en.shortVersion) setTimeout(() => { history.replaceState(null, '', '#/l/' + L.id); en.shortVersion(L); }, 50);
  };

  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('en-settings-btn');
    if (b) b.addEventListener('click', openSettings);
  });
  // core.js only highlights nav for exact routes; also mark Lessons when inside a lesson
  const navFix = () => setTimeout(() => {
    const [page, arg] = (location.hash || '#/').replace(/^#\/?/, '').split('/');
    const L = page === 'l' ? en.byId()[arg] : null;
    const office = (page === 'path' && arg === 'office') || (L && L.mod === 'office');
    document.querySelector('#nav a[data-r="path"]')?.classList.toggle('active', !office && (page === 'path' || page === 'l'));
    document.querySelector('#nav a[data-r="office"]')?.classList.toggle('active', !!office);
    // pages that are not in the short top bar live under "All tools"
    const inBar = ['', 'home', 'daily', 'path', 'l', 'cards', 'mistakes'];
    document.querySelector('#nav a[data-r="menu"]')?.classList.toggle('active', page === 'menu' || !inBar.includes(page));
    en.pill();
  }, 0);
  window.addEventListener('hashchange', navFix);
  document.addEventListener('DOMContentLoaded', navFix);
})(window.SD);
