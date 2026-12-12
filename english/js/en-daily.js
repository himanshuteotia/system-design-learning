// Daily 10: one button, one guided 10-minute session — no choosing what to study.
// Steps: 3 new office words → due flashcards → connector + mistake practice → say one sentence out loud.
// The session is seeded by the date, so reloading the page gives the same session.
// Progress lives under sd-en-daily: { d: day, step, done: [days] }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;

  // small seeded random so "today's session" stays the same all day
  const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seededPick = (arr, n, r) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b.slice(0, n); };

  const state = {
    get() { const s = SD.store.get('en-daily', { done: [] }); if (s.d !== en.today()) { s.d = en.today(); s.step = 0; } s.done = s.done || []; return s; },
    set(p) { SD.store.set('en-daily', Object.assign(this.get(), p)); },
  };
  en.daily = {
    doneToday: () => state.get().done.includes(en.today()),
    daysDone: () => state.get().done.length,
  };

  // ---------- build today's session ----------
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function connectorQs(r, n) {
    const all = (en.data.connectors || []).filter((c) => !/[/(]/.test(c.w) && c.ex);
    const usable = all.filter((c) => new RegExp('(^|[^a-z])' + esc(c.w) + '($|[^a-z])', 'i').test(c.ex));
    return seededPick(usable, n, r).map((c) => {
      const others = seededPick(all.filter((o) => o.fn !== c.fn && o.w.toLowerCase() !== c.w.toLowerCase()), 3, r).map((o) => o.w);
      const opts = seededPick([c.w, ...others], 4, r);
      const q = c.ex.replace(new RegExp('(^|[^a-z])' + esc(c.w) + '(?=$|[^a-z])', 'i'), (m, pre) => pre + '_____');
      return { t: 'mcq', q: '🔗 Which connector fits?<br><b>' + q + '</b>', o: opts.map((o) => (/(^|[.!?]\s+)_____/.test(q) ? o[0].toUpperCase() + o.slice(1) : o.toLowerCase())), a: opts.indexOf(c.w), why: c.g };
    });
  }
  function lessonQs(r, n) {
    const pool = [];
    en.lessons.filter((l) => ['office', 'fix', 'write'].includes(l.mod)).forEach((l) => (l.practice || []).forEach((p) => {
      if (['mcq', 'fill', 'fix', 'order'].includes(p.t || 'mcq')) pool.push(p);
    }));
    return seededPick(pool, n, r);
  }
  function build() {
    const r = rng(en.today() * 2654435761);
    const mcs = en.mc ? en.mc.all() : {};
    const unseen = (w) => !en.srs.has(w.id) && mcs['w:' + w.id] === undefined;
    // words YOU looked up while reading come first (newest first), then office words fill the set to 3
    const looked = en.lookups ? en.lookups.words().filter(unseen).slice(0, 3) : [];
    const fresh = en.words.filter((w) => w.topic === 'office' && w.lvl !== 'A1' && unseen(w) && !looked.includes(w));
    const words = looked.concat(seededPick(fresh.length >= 3 ? fresh : en.words.filter((w) => unseen(w) && !looked.includes(w)), 3 - looked.length, r));
    words.lookedUp = new Set(looked);
    const due = en.srs.due().slice(0, 5).map(en.word).filter(Boolean);
    // up to 3 of your own past mistakes come back first, then fresh questions fill the set to 7
    const old = en.notebook ? en.notebook.list().slice(0, 3).map((e) => e.it) : [];
    // one “Hindi sentence → which English?” question (tense, preposition or article — en-tense-hindi.js) instead of a third connector question
    const tenseHi = en.tenseHiItems ? en.tenseHiItems(seededPick(en.hindiMapRows(), 1, r)) : [];
    const qs = old.concat(connectorQs(r, 3 - tenseHi.length), tenseHi, lessonQs(r, 4 - old.length));
    const sayPool = en.lessons.filter((l) => l.mod === 'office').flatMap((l) => l.speak || []);
    const say = sayPool.length ? seededPick(sayPool, 1, r)[0] : (words[0] && words[0].ex);
    const mine = en.myPhrases ? en.myPhrases.due().slice(0, 2) : [];
    // say days: two “think in Hindi → say it in English” sentences (en-sayit-data.js)
    const sayit = seededPick(en.data.sayit || [], 2, r);
    return { words, due, qs, say, mine, sayit };
  }

  // ---------- page ----------
  const STEPS = [
    { e: '📚', t: '3 new office words', m: 2 },
    { e: '🃏', t: 'Review your cards', m: 2 },
    { e: '🔗', t: 'Connectors & mistakes', m: 4 },
    { e: '🎙️', t: 'Say it out loud', m: 2 },
  ];
  // the last step rotates day by day, so you meet every kind of practice without choosing:
  // explain in 3 sentences → say it in English (Hindi first) → reply to a work message → ear training (sounds) → a voice message → speak for 1 minute
  const LAST = [
    ['explain', () => !!en.explainChallenge, { e: '🗣️', t: 'Explain in 3 sentences', m: 3 }],
    ['sayit', () => !!(en.data.sayit || []).length, { e: '🇮🇳', t: 'Say it in English', m: 2 }],
    ['reply', () => !!(en.replyTask && en.REPLIES), { e: '💬', t: 'Reply to a message', m: 3 }],
    ['sounds', () => !!(en.earQuiz && en.SOUNDS_HI), { e: '👂', t: 'Train your ear', m: 2 }],
    ['hear', () => !!(en.hearTask && en.HEAR), { e: '🎧', t: 'Understand a voice message', m: 2 }],
    ['speak1', () => !!en.speak1Task, { e: '🎙️', t: 'Speak for 1 minute', m: 2 }],
  ];
  const lastKind = () => { const ok = LAST.filter((x) => x[1]()); return ok.length ? ok[en.today() % ok.length][0] : 'say'; };
  const explainDay = () => lastKind() === 'explain';

  SD.pages.daily = (app) => {
    // label of the last step (here, not at load time: en-reply.js / en-sounds-hindi.js load after this file)
    { const k = LAST.find((x) => x[0] === lastKind()); Object.assign(STEPS[3], k ? k[2] : { e: '🎙️', t: 'Say it out loud', m: 2 }); }
    const sess = build();
    const st = state.get();
    let step = Math.min(st.step || 0, STEPS.length);

    app.append(h('section', { class: 'hero' },
      h('h1', null, '▶️ Your ', h('em', null, 'Daily 10')),
      h('p', { class: 'lead' }, 'Ten minutes, four short steps, no decisions. Just press the big button and follow along. Do it every day — small and often beats long and rare.')));

    const bar = h('div', { class: 'daily-steps' });
    const stage = h('div', { class: 'daily-stage' });
    app.append(bar, stage);

    const paintBar = () => {
      bar.innerHTML = '';
      STEPS.forEach((s, k) => bar.append(h('div', { class: 'daily-step' + (k < step ? ' ok' : k === step ? ' now' : '') },
        h('span', { class: 'ds-e' }, k < step ? '✅' : s.e), h('span', null, h('b', null, s.t), h('small', null, `~${s.m} min`)))));
    };
    const go = (n) => { step = n; state.set({ step }); paintBar(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    const nextBtn = (label) => h('button', { class: 'btn primary big-btn', type: 'button', onclick: () => go(step + 1) }, label || 'Next step →');

    function wordsStep() {
      if (!sess.words.length) return go(step + 1);
      let i = 0;
      const box = h('div', { class: 'card daily-card' });
      const show = () => {
        const w = sess.words[i];
        box.innerHTML = '';
        box.append(...[
          h('div', { class: 'mini-title' }, `Word ${i + 1} of ${sess.words.length}`, sess.words.lookedUp && sess.words.lookedUp.has(w) ? ' · 🔎 you looked this up' : ''),
          h('div', { class: 'w-big' }, w.w, en.spk(w.w, { slow: true }), en.lvlChip(w.lvl)),
          h('div', { class: 'ipa' }, w.ipa || '', w.pos ? ' · ' + w.pos : ''),
          h('p', { class: 'daily-mean' }, w.m),
          en.hiLine ? en.hiLine(w.id) : null,
          en.line(w.ex),
          w.note ? h('p', { class: 'small muted' }, '💡 ', h('span', { html: w.note })) : null,
          h('p', { class: 'small muted' }, 'Read the example out loud once. Then tell me honestly:'),
          h('div', { class: 'w-row' },
            h('button', { class: 'btn', type: 'button', onclick: () => advance(false) }, '👍 I already knew it'),
            h('button', { class: 'btn primary', type: 'button', onclick: () => advance(true) }, '🆕 New to me — add to my cards'))].filter(Boolean));
        setTimeout(() => en.say(w.w), 200);
      };
      const advance = (isNew) => {
        const w = sess.words[i];
        if (isNew) en.srs.add(w.id);
        if (en.mc) en.mc.set('w:' + w.id, isNew ? 0 : 1); // shared with Memory cards
        en.xp.add(2);
        if (++i < sess.words.length) show(); else go(step + 1);
      };
      stage.append(h('p', { class: 'daily-why' }, 'Words used every day at work. Listen, read the example, decide if it is new.'), box);
      show();
    }

    // 📒 one of your own saved sentences: type the missing word, then hear it and say it
    function phraseCard(box, p, done) {
      const words = p.t.split(/\s+/);
      // hide the longest real word (not the first one), so you have to remember your own English
      let k = -1;
      words.forEach((w, j) => { const c = w.replace(/[^A-Za-z’'-]/g, ''); if (j && c.length >= 4 && (k < 0 || c.length > words[k].replace(/[^A-Za-z’'-]/g, '').length)) k = j; });
      if (k < 0) k = words.length - 1;
      const answer = words[k].replace(/[^A-Za-z’'-]/g, '');
      const inp = h('input', { class: 'fill-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'missing word' });
      const out = h('div');
      let checked = false;
      const check = () => {
        if (checked || !inp.value.trim()) return; checked = true;
        const ok = en.same(inp.value, answer);
        inp.classList.add(ok ? 'right' : 'wrong'); inp.disabled = true;
        en.myPhrases.reviewed(p.t, ok);
        if (ok) en.xp.add(2);
        out.append(h('p', { class: 'prac-why ' + (ok ? 'good' : 'bad') }, ok ? '✅ Yes — your own words!' : `❌ The word was “${answer}”. It will come back tomorrow.`),
          en.speakCheck(p.t, (pct) => { en.mark('speak'); if (pct >= 70) en.xp.add(2); }),
          h('div', { class: 'w-row', style: { marginTop: '10px' } }, h('button', { class: 'btn primary', type: 'button', onclick: done }, 'Next →')));
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
      box.innerHTML = '';
      box.append(h('div', { class: 'mini-title' }, '📒 Your own sentence — from My phrases'),
        h('div', { class: 'quiz-q fill-q' }, words.slice(0, k).join(' ') + ' ', inp, ' ' + words.slice(k + 1).join(' ')),
        h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: check }, 'Check'), h('span', { class: 'small muted' }, 'Type the missing word from a sentence you saved.')),
        out);
      setTimeout(() => inp.focus(), 30);
    }

    function reviewStep() {
      const cards = sess.due.filter((w) => en.srs.get(w.id) && en.srs.get(w.id).due <= en.today());
      const mine = sess.mine.slice();
      const box = h('div', { class: 'card daily-card' });
      // after the word cards (or instead of them): your saved sentences
      const nextMine = () => { if (mine.length) phraseCard(box, mine.shift(), nextMine); else go(step + 1); };
      if (!cards.length && mine.length) {
        stage.append(h('p', { class: 'daily-why' }, 'Your own work sentences come back so they stay in your memory.'), box);
        nextMine();
        return;
      }
      if (!cards.length) {
        stage.append(h('div', { class: 'card daily-card' }, h('h3', null, '🎉 No cards due right now'), h('p', null, 'Your flashcards are all caught up. The words you added today will come back tomorrow.'), nextBtn()));
        return;
      }
      let i = 0;
      const show = () => {
        const w = cards[i];
        box.innerHTML = '';
        const back = h('div', { class: 'daily-back', hidden: true }, h('p', { class: 'daily-mean' }, w.m), en.hiLine ? en.hiLine(w.id) : null, en.line(w.ex),
          h('div', { class: 'w-row' },
            h('button', { class: 'btn', type: 'button', onclick: () => grade(0) }, '😕 Forgot'),
            h('button', { class: 'btn', type: 'button', onclick: () => grade(1) }, '🤔 Hard'),
            h('button', { class: 'btn primary', type: 'button', onclick: () => grade(2) }, '🙂 Knew it')));
        const flip = h('button', { class: 'btn primary', type: 'button', onclick: () => { back.hidden = false; flip.remove(); en.say(w.w); } }, 'Show meaning');
        box.append(h('div', { class: 'mini-title' }, `Card ${i + 1} of ${cards.length}`),
          h('div', { class: 'w-big' }, w.w, en.spk(w.w, { slow: true })),
          h('p', { class: 'small muted' }, 'Say the meaning in your head first — then check.'), flip, back);
      };
      const grade = (q) => { en.srs.grade(cards[i].id, q); en.xp.add(1); en.pill(); if (++i < cards.length) show(); else nextMine(); };
      stage.append(h('p', { class: 'daily-why' }, 'Cards that are due today. Remembering is what makes a word stay.'), box);
      show();
    }

    function practiceStep() {
      const nOld = en.notebook ? Math.min(3, en.notebook.count()) : 0;
      stage.append(h('p', { class: 'daily-why' }, (nOld ? `First, ${nOld} question${nOld === 1 ? '' : 's'} you got wrong before (📓 from your mistake notebook). Then ` : '') + 'connectors that join your sentences, and the mistakes learners make most. Read the explanation after each answer — that is where you learn.'));
      const holder = h('div');
      stage.append(holder);
      en.practice(holder, sess.qs, { title: 'Daily practice', xp: 3, kind: 'daily', onFinish: () => holder.append(h('div', { class: 'w-row', style: { justifyContent: 'center', marginTop: '12px' } }, nextBtn('Last step →'))) });
    }

    // 🇮🇳→🇬🇧 two sentences you would think in Hindi: try the English in your head, reveal, say it out loud
    function sayitStep() {
      stage.append(h('p', { class: 'daily-why' }, 'You often think in Hindi first. Read the Hindi, say the English in your head, then check — and say it out loud.'));
      const box = h('div', { class: 'card daily-card' });
      stage.append(box);
      let i = 0;
      const show = () => {
        const x = sess.sayit[i];
        const last = i === sess.sayit.length - 1;
        const back = h('div', { class: 'daily-back', hidden: true },
          h('div', { class: 'sayit-en' }, en.spk(x.e, { slow: true }), h('b', null, x.e)),
          x.x ? h('div', { class: 'sayit-no' }, '❌ Not: ', h('s', null, x.x)) : null,
          x.w ? h('div', { class: 'small muted' }, '💡 ', x.w) : null,
          en.speakCheck(x.e, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(3); }),
          h('div', { class: 'w-row', style: { marginTop: '10px' } },
            last ? nextBtn('✅ Finish today') : h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, 'Next sentence →'),
            en.myPhrases ? h('button', { class: 'btn small-btn', type: 'button', onclick: (ev) => { en.myPhrases.add(x.e); ev.target.textContent = '★ Saved'; } }, '☆ Save to My phrases') : null));
        const reveal = h('button', { class: 'btn primary', type: 'button', onclick: () => { back.hidden = false; reveal.remove(); en.say(x.e); en.mark('sayit'); } }, 'Show the English');
        box.innerHTML = '';
        box.append(h('div', { class: 'mini-title' }, `🇮🇳 Say it in English · ${i + 1} of ${sess.sayit.length}`),
          h('div', { class: 'sayit-hi big', lang: 'hi' }, x.h), reveal, back);
      };
      show();
    }

    function sayStep() {
      if (explainDay()) {
        stage.append(h('p', { class: 'daily-why' }, 'Today: explain something from work in 3 short sentences. Use the 3 starters — that structure is what makes people understand you.'));
        const finish = h('div', { class: 'w-row', style: { marginTop: '12px' } });
        en.explainChallenge(stage, { onDone: () => { if (!finish.firstChild) finish.append(nextBtn('✅ Finish today')); } });
        stage.append(finish, h('p', { class: 'small muted' }, 'Stuck? ', h('button', { class: 'btn small-btn', type: 'button', onclick: () => go(step + 1) }, 'Skip for today')));
        return;
      }
      const kind = lastKind();
      if (kind === 'reply') {
        // the first message you have not answered yet (then they come round again)
        const done = SD.store.get('en-reply', {});
        const it = en.REPLIES.find((x) => !done[x.id]) || en.REPLIES[en.today() % en.REPLIES.length];
        stage.append(h('p', { class: 'daily-why' }, 'Today: answer a real work message. Read the Hindi idea if you need it, use two of the useful phrases, then compare with the model reply.'));
        en.replyTask(stage, it, () => go(step + 1), '✅ Finish today');
        stage.append(h('p', { class: 'small muted' }, 'Stuck? ', h('button', { class: 'btn small-btn', type: 'button', onclick: () => go(step + 1) }, 'Skip for today')));
        return;
      }
      if (kind === 'sounds') {
        stage.append(h('p', { class: 'daily-why' }, 'Today: train your ear. You hear one word of a pair (vest / west, live / leave) — choose it. Your mouth can only make the sounds your ear can hear. More on ', h('a', { href: '#/hindisounds' }, '🔊 Sounds for Hindi speakers'), '.'));
        const box = h('div');
        stage.append(box);
        en.earQuiz(box, en.SOUNDS_HI, 5, () => nextBtn('✅ Finish today'));
        return;
      }
      if (kind === 'speak1') {
        stage.append(h('p', { class: 'daily-why' }, 'Today: talk for one minute about a work topic — don’t stop for mistakes. Then look at your speed, fillers and grammar, and try once more if you like.'));
        en.speak1Task(stage, () => go(step + 1));
        stage.append(h('p', { class: 'small muted' }, 'Can’t speak out loud right now? ', h('button', { class: 'btn small-btn', type: 'button', onclick: () => go(step + 1) }, 'Skip for today')));
        return;
      }
      if (kind === 'hear') {
        // the first voice message you have not done yet (then they come round again)
        const done = SD.store.get('en-hear', {});
        const m = en.HEAR.find((x) => done[x.id] == null) || en.HEAR[en.today() % en.HEAR.length];
        stage.append(h('p', { class: 'daily-why' }, 'Today: understand a real voice message. Listen without the text first, answer two questions, then read what they said.'));
        en.hearTask(stage, m, () => go(step + 1), '✅ Finish today');
        stage.append(h('p', { class: 'small muted' }, 'No sound right now? ', h('button', { class: 'btn small-btn', type: 'button', onclick: () => go(step + 1) }, 'Skip for today')));
        return;
      }
      if (sess.sayit && sess.sayit.length) return sayitStep();
      if (!sess.say) return go(step + 1);
      stage.append(h('p', { class: 'daily-why' }, 'Speaking is a muscle. Listen first (🐢 is slow), then say the sentence out loud — even if nobody is listening.'),
        h('div', { class: 'card daily-card' },
          en.line(sess.say),
          en.speakCheck(sess.say, (p) => { if (p >= 70) en.xp.add(5); en.mark('speak'); }),
          h('div', { class: 'w-row', style: { marginTop: '12px' } }, nextBtn('✅ Finish today'))));
      setTimeout(() => en.say(sess.say), 300);
    }

    function doneStep() {
      const s = state.get();
      if (!s.done.includes(en.today())) { s.done.push(en.today()); state.set({ done: s.done }); en.xp.add(10, 'daily'); en.mark('daily'); }
      const n = state.get().done.length;
      stage.append(h('div', { class: 'card daily-card daily-done' },
        h('div', { style: { fontSize: '3rem' } }, '🏆'),
        h('h2', null, 'Done for today!'),
        h('p', null, `You have finished ${n} Daily 10 session${n === 1 ? '' : 's'}. 🔥 ${en.xp.streak()} day streak.`),
        h('p', { class: 'muted' }, 'Come back tomorrow — new words, new questions, and your cards will be waiting. Want more now? Pick one:'),
        h('div', { class: 'w-row', style: { justifyContent: 'center' } },
          en.revise && en.revise.due().length ? h('a', { class: 'btn primary', href: '#/l/' + en.revise.due()[0].id + '/short' }, '🔁 Revise an old lesson (2 min)') : null,
          h('a', { class: 'btn', href: '#/listen' }, '🎧 Listen & repeat (hands-free)'),
          h('a', { class: 'btn', href: '#/mistakes' }, `📓 My mistakes (${en.notebook ? en.notebook.count() : 0})`),
          (() => { const L = en.nextLesson && en.nextLesson(); return L ? h('a', { class: 'btn', href: '#/l/' + L.id + '/short' }, `${L.e} Next lesson (2 min)`) : h('a', { class: 'btn', href: '#/path/office' }, '🏢 An office lesson'); })(),
          h('a', { class: 'btn', href: '#/games' }, '🎮 A game'),
          h('a', { class: 'btn', href: '#/' }, '🏠 Home'))));
    }

    function render() {
      stage.innerHTML = '';
      [wordsStep, reviewStep, practiceStep, sayStep, doneStep][step]();
    }
    paintBar();
    render();
  };
})(window.SD);
