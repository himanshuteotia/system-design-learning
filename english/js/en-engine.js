// English engine: modules, lesson + data registries, progress, XP & streak, speech (listen + speak),
// spaced-repetition flashcards, small SVG charts, and the shared practice runner.
//
// ============================== DATA SHAPES ==============================
// Lesson (SD.en.add([...])):
//   { id, mod, e, lvl: 'A1'|'A2'|'B1'|'B2'|'C1', mins, title, sub,
//     plain: [html],                     // the idea in simple English
//     remember: html,                    // one-line rule to remember
//     analogy: { e, t },                 // a picture to remember it by
//     w: [{ id, title, try, opts }],     // interactive widgets (see en-widgets*.js for ids)
//     rules: [{ t: html, ex: [sentence], no: [wrong sentence] }],   // point by point, examples get 🔊
//     table: { title, cols: [], rows: [[]] }  (or tables: [ ...same ])
//     dialog: { title, lines: [[who, text]] }  // model conversation, playable
//     phrases: [[text, use, reg]]        // reg: 'f' formal | 'n' neutral | 'i' informal
//     mistakes: [[wrong, right, why]],
//     tips: [html],
//     practice: [item],                  // see en.practice below
//     speak: [sentence],                 // shadowing / read-aloud practice
//     words: [word],                     // vocabulary chips (looked up in the word bank when present)
//     keywords: [string] }
//
// Practice item:
//   { t: 'mcq', q, o: [options], a: index, why }
//   { t: 'fill', q: 'She ___ (go) to work.', a: ['goes'], why }      // one blank, typed answer
//   { t: 'order', a: 'Full correct sentence.', x: ['distractor'], why } // tap words into order
//   { t: 'fix', q: 'Wrong sentence.', a: ['Corrected sentence.'], why }
//   { t: 'tf', q, a: true|false, why }
//   { t: 'listen', a: 'Sentence to dictate.', why }                  // hear it, type it
//   { t: 'say', a: 'Sentence to say aloud.' }                         // speech check
//
// Reading (SD.en.addData('readings', [...])):
//   { id, lvl, e, title, topic, mins, intro, paras: [text], gloss: [[word or phrase as it appears, meaning]], q: [practice item], words: [word] }
//
// Placement question (SD.en.addData('placement', [...])): { lvl, skill: 'grammar'|'vocab'|'use', q, o: [4 options], a }
// Writing task (SD.en.addData('writing', [...])):
//   { id, e, lvl, type, title, task, words: [min, max], tips: [html], phrases: [text], model: 'text with \n', check: [self-check item] }
//
// Word (SD.en.addWords([...])):
//   { w, pos: 'n'|'v'|'adj'|'adv'|'phr'|'prep'|'conj'|'det', ipa, lvl, topic, m, ex, syn: [], ant: [], fam, col: [], note }
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const en = (SD.en = {});

  // ---------- Modules, in learning order ----------
  en.mods = {
    start: { name: 'Start here: how English works', e: '🧭', color: 'basics', why: 'How to learn a language efficiently, the CEFR levels, and the building blocks of every sentence.' },
    sounds: { name: 'Pronunciation & listening', e: '👂', color: 'speed', why: 'The sounds of English, stress, rhythm and connected speech — so people understand you and you understand them.' },
    core: { name: 'Grammar foundations', e: '🧱', color: 'scale', why: 'The everyday grammar: be/have, present tenses, articles, nouns, questions, prepositions, adjectives.' },
    tense: { name: 'Tenses & advanced grammar', e: '⏳', color: 'comm', why: 'All the tenses on one timeline, then conditionals, modals, passive, reported speech and clauses.' },
    vocab: { name: 'Vocabulary power', e: '📚', color: 'data', why: 'How to learn words that stick: word families, roots, collocations, phrasal verbs, idioms and register.' },
    speak: { name: 'Speaking with confidence', e: '🗣️', color: 'ship', why: 'Small talk, opinions, meetings, calls, interviews and presentations — the phrases natives actually use.' },
    write: { name: 'Writing clearly', e: '✍️', color: 'ops', why: 'Sentences, punctuation, linking words, emails and a professional tone.' },
    office: { name: 'Office English: connectors & vocabulary', e: '🏢', color: 'speed', why: 'How people really join sentences at work, the words and phrases used every day in offices, and how to write clear updates.' },
    fix: { name: 'Fix common mistakes', e: '🩹', color: 'safety', why: 'The errors learners make most often — and the quick rule that fixes each one.' },
  };
  en.levels = {
    A1: { name: 'Beginner', words: 500, can: 'Introduce yourself, ask and answer simple questions about very familiar things.' },
    A2: { name: 'Elementary', words: 1000, can: 'Handle routine tasks: shopping, directions, describing your job and background simply.' },
    B1: { name: 'Intermediate', words: 2000, can: 'Deal with most travel situations, describe experiences and give short reasons for opinions.' },
    B2: { name: 'Upper-intermediate', words: 4000, can: 'Talk fluently with native speakers without strain, argue a point, follow most TV and meetings.' },
    C1: { name: 'Advanced', words: 8000, can: 'Express yourself spontaneously and precisely, use language flexibly at work and in study.' },
    C2: { name: 'Proficient', words: 16000, can: 'Understand virtually everything; express fine shades of meaning even in complex situations.' },
  };
  en.levelKeys = Object.keys(en.levels);
  en.lvlChip = (l) => h('span', { class: 'lvl-chip lvl-' + (l || 'A1') }, l || 'A1');

  // ---------- Registries ----------
  en.lessons = [];
  en.add = (list) => list.forEach((l) => en.lessons.push(l));
  en.byId = () => Object.fromEntries(en.lessons.map((l) => [l.id, l]));
  en.ordered = () => Object.keys(en.mods).flatMap((k) => en.lessons.filter((l) => l.mod === k));

  en.slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  en.words = [];
  const wordIndex = {};
  en.addWords = (list) => list.forEach((w) => {
    let id = en.slug(w.w);
    if (wordIndex[id]) id += '-' + (w.pos || 'x');
    if (wordIndex[id]) return; // true duplicate: keep the first
    w.id = id; wordIndex[id] = w; en.words.push(w);
  });
  en.word = (key) => wordIndex[key] || wordIndex[en.slug(key)];

  // Other datasets: phrasal, idioms, confusing, prefixes, suffixes, roots, build, situations, pairs, twisters, dialogues, irregular
  en.data = {};
  en.addData = (kind, list) => { (en.data[kind] = en.data[kind] || []).push(...list); };

  // ---------- Small helpers ----------
  en.shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  en.pick = (a, n) => en.shuffle(a).slice(0, n);
  en.strip = (t) => String(t).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  const CONTRACTIONS = {
    "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
    "haven't": 'have not', "hasn't": 'has not', "hadn't": 'had not', "won't": 'will not', "wouldn't": 'would not', "can't": 'cannot', "cannot": 'cannot',
    "couldn't": 'could not', "shouldn't": 'should not', "mustn't": 'must not', "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are',
    "it's": 'it is', "he's": 'he is', "she's": 'she is', "that's": 'that is', "there's": 'there is', "what's": 'what is', "i've": 'i have', "you've": 'you have',
    "we've": 'we have', "they've": 'they have', "i'll": 'i will', "you'll": 'you will', "he'll": 'he will', "she'll": 'she will', "we'll": 'we will',
    "they'll": 'they will', "it'll": 'it will', "i'd": 'i would', "you'd": 'you would', "he'd": 'he would', "she'd": 'she would', "we'd": 'we would', "they'd": 'they would',
    "let's": 'let us',
  };
  // Normalise an answer for comparison: case, curly quotes, punctuation, spacing, contractions.
  en.norm = (t) => en.strip(t).toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”]/g, '"')
    .replace(/[^a-z0-9' -]+/g, ' ').replace(/\s+/g, ' ').trim()
    .split(' ').map((w) => CONTRACTIONS[w] || w).join(' ').replace(/can not/g, 'cannot');
  en.same = (a, b) => en.norm(a) === en.norm(b);
  en.today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

  // ---------- Lesson progress ----------
  en.done = {
    all() { return SD.store.get('en-done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) { const d = this.all(); if (d[id]) delete d[id]; else { d[id] = Date.now(); en.xp.add(20, 'lesson'); } SD.store.set('en-done', d); en.pill(); return !!d[id]; },
    count() { return en.lessons.filter((l) => this.has(l.id)).length; },
  };

  // ---------- XP, daily goal & streak ----------
  en.xp = {
    log() { return SD.store.get('en-xp', {}); },
    add(n, why) {
      if (!n) return;
      const lg = this.log(), d = en.today();
      const before = lg[d] || 0;
      lg[d] = before + n;
      SD.store.set('en-xp', lg);
      const goal = en.settings.get().goal;
      toast(`+${n} XP` + (before < goal && lg[d] >= goal ? ' · 🎯 Daily goal reached!' : ''));
      en.pill();
    },
    total() { return Object.values(this.log()).reduce((a, b) => a + b, 0); },
    todayXp() { return this.log()[en.today()] || 0; },
    streak() {
      const lg = this.log();
      let d = en.today();
      if (!lg[d]) d--; // today not started yet: the streak is still alive from yesterday
      let n = 0;
      while (lg[d] > 0) { n++; d--; }
      return n;
    },
    lastDays(k) { const lg = this.log(), t = en.today(); return Array.from({ length: k }, (_, i) => [t - k + 1 + i, lg[t - k + 1 + i] || 0]); },
  };

  // stats per game / practice kind
  en.stat = (kind, right, total) => {
    const st = SD.store.get('en-stats', {});
    const r = st[kind] || { r: 0, n: 0, best: 0, plays: 0 };
    r.r += right; r.n += total; r.plays++; r.best = Math.max(r.best, right);
    st[kind] = r; SD.store.set('en-stats', st);
  };

  // ---------- Settings ----------
  en.settings = {
    get() { return Object.assign({ accent: 'en-US', rate: 0.95, goal: 50 }, SD.store.get('en-settings', {})); },
    set(p) { SD.store.set('en-settings', Object.assign(this.get(), p)); },
  };
  en.accents = { 'en-US': '🇺🇸 American', 'en-GB': '🇬🇧 British', 'en-AU': '🇦🇺 Australian', 'en-IN': '🇮🇳 Indian' };

  // ---------- Toast ----------
  function toast(msg) {
    let box = document.getElementById('en-toasts');
    if (!box) { box = h('div', { id: 'en-toasts' }); document.body.append(box); }
    const t = h('div', { class: 'en-toast' }, msg);
    box.append(t);
    setTimeout(() => t.classList.add('out'), 1600);
    setTimeout(() => t.remove(), 2100);
  }
  en.toast = toast;

  // ---------- Speech out (text-to-speech) ----------
  en.canSpeak = 'speechSynthesis' in window;
  let voices = [];
  const loadVoices = () => { try { voices = speechSynthesis.getVoices() || []; } catch (e) { voices = []; } };
  if (en.canSpeak) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  en.voiceFor = (lang) => {
    if (!voices.length) loadVoices();
    const same = voices.filter((v) => v.lang.replace('_', '-') === lang);
    const good = /(natural|neural|premium|enhanced|google|samantha|daniel|karen|rishi|serena|ava|allison|aria|jenny|libby|sonia)/i;
    return same.find((v) => good.test(v.name)) || same[0] || voices.find((v) => /^en[-_]/.test(v.lang));
  };
  en.say = (text, opts = {}) => {
    if (!en.canSpeak) { toast('🔇 Your browser has no speech voice'); return Promise.resolve(); }
    const st = en.settings.get();
    const u = new SpeechSynthesisUtterance(en.strip(text));
    u.lang = opts.lang || st.accent;
    const v = en.voiceFor(u.lang);
    if (v) u.voice = v;
    u.rate = (opts.rate || 1) * st.rate;
    speechSynthesis.cancel();
    return new Promise((res) => { u.onend = res; u.onerror = res; speechSynthesis.speak(u); });
  };
  en.stopSpeech = () => { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } };
  // 🔊 button. Click = normal speed; the 🐢 twin plays it slowly.
  en.spk = (text, opts = {}) => {
    const b = h('button', { class: 'spk' + (opts.big ? ' big' : ''), type: 'button', title: 'Listen' }, '🔊');
    b.addEventListener('click', (ev) => { ev.stopPropagation(); b.classList.add('on'); en.say(text).then(() => b.classList.remove('on')); });
    if (!opts.slow) return b;
    const sl = h('button', { class: 'spk slow', type: 'button', title: 'Listen slowly' }, '🐢');
    sl.addEventListener('click', (ev) => { ev.stopPropagation(); sl.classList.add('on'); en.say(text, { rate: 0.6 }).then(() => sl.classList.remove('on')); });
    return h('span', { class: 'spk-pair' }, b, sl);
  };
  // A sentence line with its speaker button
  en.line = (text, cls) => h('div', { class: 'say-line ' + (cls || '') }, en.spk(text, { slow: true }), h('span', { html: text }));
  window.addEventListener('hashchange', () => en.stopSpeech());

  // ---------- Speech in (speech recognition) ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  en.canListen = !!SR;
  // the accent the speech checker LISTENS for (⚙️ “My accent”) — separate from the voice you hear; Indian English
  // by default, so a correct sentence is not marked wrong just because of the speaker’s accent
  en.listenLang = () => en.settings.get().listenLang || 'en-IN';
  en.listen = () => {
    if (!SR) return { promise: Promise.reject(new Error('unsupported')), stop() {} };
    const r = new SR();
    r.lang = en.listenLang(); r.interimResults = false; r.maxAlternatives = 3;
    let stop = () => r.stop();
    const promise = new Promise((res, rej) => {
      let got = false;
      r.onresult = (e) => { got = true; res(Array.from(e.results[0]).map((a) => a.transcript)); };
      r.onerror = (e) => rej(new Error(e.error || 'error'));
      r.onend = () => { if (!got) rej(new Error('no-speech')); };
      try { r.start(); } catch (e) { rej(e); }
    });
    return { promise, stop };
  };
  // Word-level match between what you should say and what was heard.
  en.diff = (target, heard) => {
    const T = en.norm(target).split(' ').filter(Boolean);
    const H = en.norm(heard).split(' ').filter(Boolean);
    // LCS so the score tolerates an extra or missing word
    const dp = Array.from({ length: T.length + 1 }, () => new Array(H.length + 1).fill(0));
    for (let i = T.length - 1; i >= 0; i--) for (let j = H.length - 1; j >= 0; j--) dp[i][j] = T[i] === H[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ok = new Array(T.length).fill(false);
    let i = 0, j = 0;
    while (i < T.length && j < H.length) { if (T[i] === H[j]) { ok[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
    const score = T.length ? Math.round(100 * ok.filter(Boolean).length / T.length) : 0;
    return { words: T.map((w, k) => ({ w, ok: ok[k] })), score };
  };
  // 💡 Hint for a “fix the sentence” question: which words of the wrong sentence change, or that a word is
  // missing, or that only the order is wrong. Returns { html: the sentence with <mark>s, tip }.
  en.fixHint = (wrong, right) => {
    const toks = en.strip(wrong).split(/\s+/).filter(Boolean);
    const flat = []; // normalised words, each remembering which original token it came from
    toks.forEach((tk, k) => en.norm(tk).split(' ').filter(Boolean).forEach((w) => flat.push({ w, k })));
    const R = en.norm(right).split(' ').filter(Boolean);
    const d = en.diff(flat.map((x) => x.w).join(' '), right);
    const bad = new Set(d.words.map((x, i) => (x.ok ? -1 : flat[i] && flat[i].k)).filter((k) => k != null && k >= 0));
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const sameWords = flat.map((x) => x.w).sort().join(' ') === R.slice().sort().join(' ');
    if (sameWords && bad.size) return { html: toks.map((tk, k) => (bad.has(k) ? `<mark>${esc(tk)}</mark>` : esc(tk))).join(' '), tip: 'All the words are right — the ORDER is wrong. Move the marked word.' };
    if (bad.size) return { html: toks.map((tk, k) => (bad.has(k) ? `<mark>${esc(tk)}</mark>` : esc(tk))).join(' '), tip: bad.size === 1 ? 'The mistake is in the marked word.' : `Look at the ${bad.size} marked words.` };
    const miss = en.diff(right, flat.map((x) => x.w).join(' ')).words;
    const k = miss.findIndex((x) => !x.ok);
    if (k < 0) return { html: toks.map(esc).join(' '), tip: 'Read it again slowly — check small words (a, the, to, -s, -ed).' };
    const n = miss.filter((x) => !x.ok).length;
    const next = miss.slice(k + 1).find((x) => x.ok);
    return { html: toks.map(esc).join(' '), tip: `${n === 1 ? 'One word is' : n + ' words are'} missing${next ? ` — before “${next.w}”` : ' at the end'}.` };
  };
  // the original words of `text`, with <mark class="cls"> on the ones that are not in `other` (word-level LCS)
  en.markWords = (text, other, cls) => {
    const toks = en.strip(text).split(/\s+/).filter(Boolean);
    const flat = [];
    toks.forEach((tk, k) => en.norm(tk).split(' ').filter(Boolean).forEach((w) => flat.push(k)));
    const d = en.diff(toks.join(' '), other);
    const bad = new Set(d.words.map((x, i) => (x.ok ? -1 : flat[i])).filter((k) => k != null && k >= 0));
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return { html: toks.map((tk, k) => (bad.has(k) ? `<mark${cls ? ` class="${cls}"` : ''}>${esc(tk)}</mark>` : esc(tk))).join(' '), bad: bad.size };
  };
  // ✍️ Small spelling slips in a typed answer: [[typed, right], …] when the ONLY differences are 1–2 typos in
  // longer words; null otherwise. A slip is never accepted when it is the grammar point itself: the typed word
  // must not be (or be as close to) a word of the wrong sentence, and must not be a real different word.
  // edit distance where swapping two neighbour letters (ofifce → office) counts as one slip
  const lev = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(new Array(b.length).fill(0)));
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  };
  const REAL = new Set('then than were where wear quite quiet lose loose its affect effect advice advise accept except their there then though through thought tough form from sent send spent went want lead led live leave life chose choose fell feel fill'.split(' '));
  en.typoMatch = (answer, typed, wrong) => {
    const A = en.norm(answer).split(' ').filter(Boolean), U = en.norm(typed).split(' ').filter(Boolean);
    if (A.length !== U.length) return null;
    const Q = en.norm(wrong || '').split(' ').filter(Boolean);
    const slips = [];
    for (let i = 0; i < A.length; i++) {
      const a = A[i], u = U[i];
      if (a === u) continue;
      const d = lev(a, u);
      if (a.length < 4 || d > (a.length >= 7 ? 2 : 1)) return null;
      if (REAL.has(u) || (en.word && en.word(u)) || Q.includes(u) || Q.some((w) => w !== a && lev(u, w) <= d)) return null;
      slips.push([u, a]);
    }
    return slips.length && slips.length <= 2 ? slips : null;
  };
  // 🎙️ Say-it checker for one sentence. onScore(pct) is called after each attempt.
  en.speakCheck = (target, onScore) => {
    const out = h('div', { class: 'sc-out' });
    const btn = h('button', { class: 'btn mic', type: 'button' }, '🎙️ Say it');
    const box = h('div', { class: 'speak-check' }, h('div', { class: 'sc-target' }, en.spk(target, { slow: true }), h('span', { html: target })), h('div', { class: 'w-row' }, btn), out);
    if (!en.canListen) {
      btn.textContent = '🎙️ Read it aloud, then rate yourself';
      btn.addEventListener('click', () => {
        out.innerHTML = '';
        out.append(h('div', { class: 'small muted' }, 'Speech recognition needs Chrome, Edge or Safari. Listen 🔊, repeat aloud, and be honest:'),
          h('div', { class: 'w-row' }, ['😬 Struggled', '🙂 Mostly right', '😎 Nailed it'].map((t, k) => h('button', { class: 'btn', type: 'button', onclick: () => { out.append(h('div', { class: 'small' }, 'Logged ✓')); onScore && onScore([40, 75, 100][k]); } }, t))));
      });
      return box;
    }
    let busy = null;
    btn.addEventListener('click', () => {
      if (busy) { busy.stop(); return; }
      en.stopSpeech();
      btn.classList.add('rec'); btn.textContent = '⏺ Listening… (tap to stop)';
      out.innerHTML = '';
      busy = en.listen();
      busy.promise.then((alts) => {
        const best = alts.map((a) => ({ a, d: en.diff(target, a) })).sort((x, y) => y.d.score - x.d.score)[0];
        out.append(h('div', { class: 'sc-words' }, best.d.words.map((x) => h('span', { class: x.ok ? 'ok' : 'miss' }, x.w))),
          h('div', { class: 'small muted' }, 'I heard: “', best.a, '”'),
          h('div', { class: 'sc-score ' + (best.d.score >= 85 ? 'good' : best.d.score >= 60 ? 'mid' : 'low') }, best.d.score + '% ' + (best.d.score >= 85 ? '— excellent!' : best.d.score >= 60 ? '— close, try the red words again' : '— listen 🐢 and try again')));
        onScore && onScore(best.d.score);
      }, (err) => {
        out.append(h('div', { class: 'small muted' }, err.message === 'not-allowed' ? '🎙️ Microphone blocked — allow it in the browser to use this.' : err.message === 'no-speech' ? 'I didn’t hear anything — try again a bit louder.' : 'Couldn’t listen (' + err.message + ').'));
      }).finally(() => { busy = null; btn.classList.remove('rec'); btn.textContent = '🎙️ Say it again'; });
    });
    return box;
  };

  // ---------- Spaced repetition (Leitner boxes) ----------
  // box 0 = new/forgotten … box 6 = long-term. Interval in days per box:
  en.BOX_DAYS = [0, 1, 2, 4, 8, 16, 32];
  en.srs = {
    all() { return SD.store.get('en-srs', {}); },
    save(a) { SD.store.set('en-srs', a); },
    get(id) { return this.all()[id]; },
    has(id) { return !!this.all()[id]; },
    add(ids) { const a = this.all(); let n = 0; [].concat(ids).forEach((id) => { if (!a[id]) { a[id] = { b: 0, due: en.today(), r: 0, x: 0, add: Date.now() }; n++; } }); this.save(a); return n; },
    remove(id) { const a = this.all(); delete a[id]; this.save(a); },
    // q: 0 again, 1 hard, 2 good, 3 easy
    grade(id, q) {
      const a = this.all(); const c = a[id] || { b: 0, r: 0, x: 0 };
      if (q === 0) { c.b = 0; c.x++; } else { c.r++; c.b = Math.min(6, c.b + (q === 1 ? 0 : q === 2 ? 1 : 2)); if (q === 1) c.b = Math.max(1, c.b); }
      c.due = en.today() + (q === 0 ? 0 : q === 1 ? Math.max(1, Math.floor(en.BOX_DAYS[c.b] / 2)) : en.BOX_DAYS[c.b]);
      c.last = Date.now();
      a[id] = c; this.save(a);
      return c;
    },
    due() { const a = this.all(), t = en.today(); return Object.keys(a).filter((id) => a[id].due <= t && en.word(id)); },
    boxes() { const a = this.all(); const n = new Array(7).fill(0); Object.keys(a).forEach((id) => { if (en.word(id)) n[a[id].b]++; }); return n; },
    count() { return Object.keys(this.all()).filter((id) => en.word(id)).length; },
    mastered() { const a = this.all(); return Object.keys(a).filter((id) => a[id].b >= 5).length; },
  };
  // ⭐ toggle: add / remove a word from your flashcard deck
  en.starBtn = (id) => {
    const b = h('button', { class: 'star-btn', type: 'button' });
    const paint = () => { const on = en.srs.has(id); b.classList.toggle('on', on); b.textContent = on ? '★ In my deck' : '☆ Learn this'; };
    b.addEventListener('click', (ev) => { ev.stopPropagation(); if (en.srs.has(id)) en.srs.remove(id); else { en.srs.add(id); toast('★ Added to your flashcards'); } paint(); en.pill(); });
    paint();
    return b;
  };

  // ---------- Top-bar pill ----------
  en.pill = () => {
    const p = document.getElementById('en-pill');
    if (p) p.textContent = `🔥 ${en.xp.streak()} · ${en.xp.todayXp()}/${en.settings.get().goal} XP`;
    const d = document.getElementById('en-due');
    if (d) { const n = en.srs.due().length; d.textContent = n ? `🃏 ${n} due` : '🃏 0 due'; d.classList.toggle('hot', n > 0); }
  };

  // ---------- Charts (themed SVG) ----------
  en.chart = {};
  // Vertical bars. spec: { data: [[label, value, color?]], w, h, fmt, max, title, hi: index, labelEvery }
  en.chart.bars = (spec) => {
    const W = spec.w || 640, H = spec.h || 220, P = { l: 40, r: 10, t: 18, b: 34 };
    const max = spec.max || Math.max(1, ...spec.data.map((d) => d[1]));
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
    const bw = (W - P.l - P.r) / spec.data.length;
    const fmt = spec.fmt || ((v) => String(v));
    [0, 0.5, 1].forEach((f) => {
      const y = H - P.b - f * (H - P.t - P.b);
      svg.append(s('line', { x1: P.l, x2: W - P.r, y1: y, y2: y, class: 'ch-gridline' }), s('text', { x: P.l - 6, y: y + 4, class: 'ch-tick ch-tick-y' }, fmt(Math.round(max * f))));
    });
    spec.data.forEach(([lab, v, col], i) => {
      const bh = (v / max) * (H - P.t - P.b);
      const x = P.l + i * bw + bw * 0.15, y = H - P.b - bh;
      const r = s('rect', { x, y, width: bw * 0.7, height: Math.max(0, bh), rx: 4, style: `fill:${col || 'var(--accent)'};opacity:${spec.hi == null || spec.hi === i ? 1 : 0.45}` });
      r.append(s('title', null, `${lab}: ${fmt(v)}`));
      svg.append(r);
      if (v && spec.values !== false) svg.append(s('text', { x: x + bw * 0.35, y: y - 4, class: 'ch-val ch-val-c' }, fmt(v)));
      if (!spec.labelEvery || i % spec.labelEvery === 0) svg.append(s('text', { x: x + bw * 0.35, y: H - P.b + 16, class: 'ch-tick' }, lab));
    });
    return svg;
  };
  // Lines. spec: { series: [{ name, color, points: [[x,y]], area, dashed }], x: {min,max,fmt,label}, y: {min,max,fmt,label}, w, h, marks: [{x, label}] }
  en.chart.line = (spec) => {
    const W = spec.w || 640, H = spec.h || 240, P = { l: 44, r: 14, t: 16, b: spec.x.label ? 42 : 28 };
    const pts = spec.series.flatMap((r) => r.points);
    const xmin = spec.x.min ?? Math.min(...pts.map((p) => p[0])), xmax = spec.x.max ?? Math.max(...pts.map((p) => p[0]));
    const ymin = spec.y.min ?? 0, ymax = spec.y.max ?? Math.max(...pts.map((p) => p[1]));
    const X = (v) => P.l + ((v - xmin) / (xmax - xmin || 1)) * (W - P.l - P.r);
    const Y = (v) => H - P.b - ((v - ymin) / (ymax - ymin || 1)) * (H - P.t - P.b);
    const fx = spec.x.fmt || String, fy = spec.y.fmt || String;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart' });
    const yt = spec.y.ticks || 4, xt = spec.x.ticks || 6;
    for (let k = 0; k <= yt; k++) { const v = ymin + (ymax - ymin) * k / yt; svg.append(s('line', { x1: P.l, x2: W - P.r, y1: Y(v), y2: Y(v), class: 'ch-gridline' }), s('text', { x: P.l - 6, y: Y(v) + 4, class: 'ch-tick ch-tick-y' }, fy(Math.round(v)))); }
    for (let k = 0; k <= xt; k++) { const v = xmin + (xmax - xmin) * k / xt; svg.append(s('text', { x: X(v), y: H - P.b + 16, class: 'ch-tick' }, fx(Math.round(v)))); }
    if (spec.x.label) svg.append(s('text', { x: (P.l + W - P.r) / 2, y: H - 6, class: 'ch-label' }, spec.x.label));
    if (spec.y.label) svg.append(s('text', { x: 12, y: (P.t + H - P.b) / 2, class: 'ch-label', transform: `rotate(-90 12 ${(P.t + H - P.b) / 2})` }, spec.y.label));
    (spec.marks || []).forEach((m) => svg.append(...[s('line', { x1: X(m.x), x2: X(m.x), y1: P.t, y2: H - P.b, style: 'stroke:var(--muted);stroke-dasharray:4 4;opacity:.7' }), m.label ? s('text', { x: X(m.x) + 4, y: P.t + 10, class: 'ch-band-label', style: 'fill:var(--muted)' }, m.label) : null].filter((n) => n != null)));
    spec.series.forEach((r) => {
      const col = r.color || 'var(--accent)';
      const d = r.points.map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join(' ');
      if (r.area) svg.append(s('path', { d: d + ` L${X(r.points[r.points.length - 1][0])} ${Y(ymin)} L${X(r.points[0][0])} ${Y(ymin)} Z`, style: `fill:${col};opacity:.14` }));
      svg.append(s('path', { d, style: `fill:none;stroke:${col};stroke-width:${r.width || 2.6};${r.dashed ? 'stroke-dasharray:6 5;' : ''}stroke-linejoin:round` }));
      (r.dots ? r.points : []).forEach(([x, y]) => svg.append(s('circle', { cx: X(x), cy: Y(y), r: 3.5, style: `fill:${col}` })));
    });
    if (spec.series.length > 1) {
      let lx = P.l + 8;
      spec.series.forEach((r) => {
        svg.append(s('rect', { x: lx, y: P.t - 2, width: 12, height: 4, rx: 2, style: `fill:${r.color || 'var(--accent)'}` }));
        const t = s('text', { x: lx + 16, y: P.t + 3, class: 'ch-legend-text' }, r.name);
        svg.append(t); lx += 26 + r.name.length * 6.6;
      });
    }
    return svg;
  };

  // which lesson a practice item comes from (also for copies saved in the notebook / Daily 10)
  let ITEM_LESSON = null;
  const itemKey = (it) => (it.t || 'mcq') + '|' + en.strip(it.q || '') + '|' + JSON.stringify(it.a);
  en.itemLesson = (it) => {
    if (!ITEM_LESSON) { ITEM_LESSON = {}; en.lessons.forEach((l) => (l.practice || []).forEach((p) => { ITEM_LESSON[itemKey(p)] = l; })); }
    return ITEM_LESSON[itemKey(it)] || null;
  };
  // 🇮🇳 Hindi help under a wrong answer: the checker's Hindi reason for YOUR wrong sentence if a rule matches,
  // otherwise the Hindi “remember this” line (or Hindi summary) of the lesson the question comes from.
  en.wrongHi = (item, wrongText) => {
    if (en.settings.get().hindi === false) return null;
    const w = en.strip(wrongText || '');
    if (w.split(/\s+/).length >= 2 && en.checkMessage && en.CHECK_HI) {
      const x = en.checkMessage(w).issues.find((i) => ['grammar', 'natural', 'regional'].includes(i.cat) && en.CHECK_HI[i.msg]);
      if (x) return h('div', { class: 'prac-hi' }, en.checkHiLine(x.msg), en.checkLearnLink ? en.checkLearnLink(x.msg, x.cat) : null);
    }
    const L = en.itemLesson(item);
    const hiTxt = L && (L.hiRem || L.hi); // the Hindi “remember this” line, or the lesson’s Hindi summary
    if (hiTxt) return h('div', { class: 'prac-hi' }, h('div', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'याद रखो'), ' ', hiTxt), h('a', { class: 'ck-learn', href: '#/l/' + L.id + '/short' }, `⚡ 2-min lesson: ${L.e || ''} ${L.title}`));
    return null;
  };

  // ---------- Practice runner (one item at a time) ----------
  // items: practice items (see top). opts: { title, xp (per correct, default 5), kind (stats key), onFinish(score, n), shuffle }
  en.practice = (root, items, opts = {}) => {
    const xpEach = opts.xp ?? 5;
    let list = opts.shuffle ? en.shuffle(items) : items.slice();
    let i = 0, score = 0, wrong = [];
    const box = h('div', { class: 'card prac' });
    root.append(box);
    const dots = () => h('div', { class: 'prac-dots' }, list.map((_, k) => h('i', { class: k < i ? 'past' : k === i ? 'now' : '' })));
    function next(ok, item) {
      if (ok) { score++; if (xpEach) en.xp.add(xpEach); } else wrong.push(item);
      if (en.notebook) en.notebook.log(item, ok); // mistake notebook (en-notebook.js)
      const last = i === list.length - 1;
      return h('button', { class: 'btn primary', type: 'button', onclick: () => { if (last) finish(); else { i++; render(); } } }, last ? 'See score' : 'Next →');
    }
    function feedback(out, ok, item, extra, wrongText) {
      out.innerHTML = '';
      out.className = 'prac-why ' + (ok ? 'good' : 'bad');
      out.append(h('span', { html: (ok ? '✅ <b>Correct!</b> ' : '❌ <b>Not quite.</b> ') + (extra || '') + (item.why ? ' ' + item.why : '') }), ' ', next(ok, item));
      const hiHelp = ok ? null : en.wrongHi(item, wrongText);
      if (hiHelp) out.append(hiHelp);
      const nb = out.querySelector('.btn.primary');
      if (nb) setTimeout(() => nb.focus(), 30);
    }
    const answerText = (item) => [].concat(item.a)[0];
    function render() {
      const item = list[i];
      box.innerHTML = '';
      const out = h('div', { class: 'prac-why' });
      const head = h('div', { class: 'prac-head' }, h('span', { class: 'mini-title' }, (opts.title || 'Practice') + ` · ${i + 1} / ${list.length}`), h('span', { class: 'muted small' }, `score ${score}`));
      box.append(head, dots());
      const t = item.t || 'mcq';
      if (t === 'mcq' || t === 'tf') {
        const choices = t === 'tf' ? ['True', 'False'] : item.o;
        const ans = t === 'tf' ? (item.a ? 0 : 1) : item.a;
        box.append(h('div', { class: 'quiz-q', html: item.q }));
        let done = false;
        const btns = choices.map((c, k) => h('button', {
          class: 'quiz-opt', type: 'button', html: c, onclick: () => {
            if (done) return; done = true;
            btns.forEach((b, j) => { b.classList.toggle('right', j === ans); b.classList.toggle('wrong', j === k && k !== ans); b.disabled = true; });
            feedback(out, k === ans, item, '', t === 'mcq' ? (/_{2,}/.test(item.q) ? en.strip(item.q).replace(/_{2,}/, en.strip(c)) : c) : '');
          },
        }));
        box.append(h('div', { class: 'quiz-opts' }, btns), out);
      } else if (t === 'fill') {
        const [before, after] = item.q.split(/_{2,}/);
        const inp = h('input', { class: 'fill-in', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'answer' });
        const go = h('button', { class: 'btn primary', type: 'button' }, 'Check');
        let done = false;
        const check = () => {
          if (done || !inp.value.trim()) return; done = true;
          const ok = [].concat(item.a).some((a) => en.same(a, inp.value));
          inp.classList.add(ok ? 'right' : 'wrong'); inp.disabled = true; go.remove();
          feedback(out, ok, item, ok ? '' : `Answer: <b>${[].concat(item.a).join(' / ')}</b>.`, en.strip(item.q).replace(/_{2,}/, inp.value));
        };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
        go.addEventListener('click', check);
        box.append(h('div', { class: 'quiz-q fill-q' }, h('span', { html: before || '' }), inp, h('span', { html: after || '' })), h('div', { class: 'w-row' }, go, en.spk(item.q.replace(/_{2,}/, [].concat(item.a)[0]))), out);
        setTimeout(() => inp.focus(), 30);
      } else if (t === 'order') {
        const target = answerText(item);
        const toks = target.split(/\s+/).concat(item.x || []);
        const pool = h('div', { class: 'tok-pool' }), built = h('div', { class: 'tok-built' });
        const placed = [];
        let done = false;
        const paint = () => { built.classList.toggle('empty', !placed.length); };
        en.shuffle(toks.map((w, k) => ({ w, k }))).forEach((tk) => {
          const b = h('button', { class: 'tok', type: 'button' }, tk.w);
          b.addEventListener('click', () => {
            if (done) return;
            if (b.parentNode === pool) { built.append(b); placed.push(tk); } else { pool.append(b); placed.splice(placed.indexOf(tk), 1); }
            paint();
          });
          pool.append(b);
        });
        const go = h('button', { class: 'btn primary', type: 'button', onclick: () => {
          if (done || !placed.length) return; done = true;
          const said = Array.from(built.children).map((b) => b.textContent).join(' ');
          const ok = [].concat(item.a).some((a) => en.same(a, said));
          built.classList.add(ok ? 'right' : 'wrong'); go.remove();
          feedback(out, ok, item, ok ? '' : `Correct order: <b>${target}</b>`, placed.join(' '));
        } }, 'Check');
        paint();
        box.append(h('div', { class: 'quiz-q' }, item.q || 'Tap the words to build the sentence.'), built, pool, h('div', { class: 'w-row' }, go, h('button', { class: 'btn', type: 'button', onclick: () => { if (done) return; Array.from(built.children).forEach((b) => pool.append(b)); placed.length = 0; paint(); } }, '↺ Reset')), out);
      } else if (t === 'fix' || t === 'listen') {
        const inp = h('textarea', { class: 'fix-in', rows: 2, spellcheck: 'false', autocapitalize: 'sentences', placeholder: t === 'listen' ? 'Type exactly what you hear…' : 'Type the corrected sentence…' });
        const go = h('button', { class: 'btn primary', type: 'button' }, 'Check');
        const fixQ = h('div', { class: 'fix-q', html: item.q || '' });
        const tip = h('div', { class: 'fix-tip small' });
        // 💡 hint: mark the wrong words (or say a word is missing) without giving the answer
        const hintBtn = t === 'fix' ? h('button', { class: 'btn', type: 'button', onclick: () => {
          const hn = en.fixHint(item.q || '', answerText(item));
          fixQ.innerHTML = hn.html; tip.textContent = '💡 ' + hn.tip; hintBtn.remove(); inp.focus();
        } }, '💡 Hint') : null;
        let done = false;
        const check = () => {
          if (done || !inp.value.trim()) return; done = true;
          let ok = [].concat(item.a).some((a) => en.same(a, inp.value));
          // a spelling slip in a long word is not the grammar point — accept it, but show the right spelling
          const slips = ok ? null : [].concat(item.a).map((a) => en.typoMatch(a, inp.value, item.q)).find(Boolean);
          if (slips) ok = true;
          inp.classList.add(ok ? 'right' : 'wrong'); inp.disabled = true; go.remove(); if (hintBtn) hintBtn.remove();
          let extra = '';
          if (slips) extra = '✍️ Small spelling slip: ' + slips.map(([u, a]) => `<s>${u.replace(/</g, '&lt;')}</s> → <b>${a}</b>`).join(', ') + '. ';
          if (!ok) {
            // show exactly which words were wrong: red in yours, green in the answer
            const you = en.markWords(inp.value, answerText(item), 'mw-bad'), right = en.markWords(answerText(item), inp.value, 'mw-good');
            extra = `<div class="ans-diff"><div><span class="small muted">You wrote:</span> ${you.html}</div><div><span class="small muted">Correct:</span> ${right.html}</div></div>`;
          }
          feedback(out, ok, item, extra, t === 'fix' ? inp.value : '');
        };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); check(); } });
        go.addEventListener('click', check);
        if (t === 'fix') box.append(h('div', { class: 'quiz-q' }, item.src === 'mine' ? '✍️ You wrote this at work — fix the mistake:' : '✏️ Fix the mistake:'), fixQ, tip);
        else {
          box.append(h('div', { class: 'quiz-q' }, '🎧 Listen and type the sentence.'), h('div', { class: 'w-row' }, en.spk(item.a, { big: true, slow: true })));
          setTimeout(() => en.say(answerText(item)), 300);
        }
        box.append(inp, h('div', { class: 'w-row' }, go, hintBtn), out);
        setTimeout(() => inp.focus(), 30);
      } else if (t === 'say') {
        let done = false;
        box.append(h('div', { class: 'quiz-q' }, '🎙️ Say this sentence out loud:'), en.speakCheck(answerText(item), (pct) => {
          if (done) return; done = true;
          feedback(out, pct >= 70, item, pct >= 70 ? '' : 'Keep practising this one.');
        }), out);
      }
    }
    function finish() {
      box.innerHTML = '';
      const pct = Math.round(100 * score / list.length);
      if (opts.kind) en.stat(opts.kind, score, list.length);
      box.append(h('div', { class: 'quiz-done' },
        h('div', { class: 'quiz-score' }, `${score} / ${list.length}`),
        h('p', null, pct === 100 ? '🏆 Perfect!' : pct >= 70 ? '👍 Good work — review the ones you missed.' : '📚 Worth another round. Mistakes are how it sticks.'),
        h('div', { class: 'w-row', style: { justifyContent: 'center' } },
          wrong.length ? h('button', { class: 'btn primary', type: 'button', onclick: () => { list = wrong; wrong = []; i = 0; score = 0; render(); } }, `↺ Retry the ${wrong.length} I missed`) : null,
          h('button', { class: 'btn', type: 'button', onclick: () => { list = opts.shuffle ? en.shuffle(items) : items.slice(); wrong = []; i = 0; score = 0; render(); } }, 'Start over'))));
      if (opts.onFinish) opts.onFinish(score, list.length);
    }
    if (!list.length) return;
    render();
  };

  // ---------- Widget registry ----------
  en.W = {};
  en.widget = (root, id, opts) => {
    const fn = en.W[id];
    if (!fn) { root.append(h('div', { class: 'card muted small' }, `(widget “${id}” not found)`)); return; }
    try { fn(root, opts || {}); } catch (e) { console.error('widget', id, e); root.append(h('div', { class: 'card muted small' }, `(widget “${id}” failed: ${e.message})`)); }
  };

  document.addEventListener('DOMContentLoaded', () => en.pill());
})(window.SD);
