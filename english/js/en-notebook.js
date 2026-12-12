// Mistake notebook: every practice question you get wrong (anywhere on the site) is saved here.
// It comes back in Daily 10 and on #/mistakes until you answer it right twice in a row.
// State: SD.store 'en-notebook' = { items: { key: { it: practice item, n: times wrong, ok: right in a row, last } }, fixed: count }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const MAX = 200, FIX_AFTER = 2;

  const key = (it) => (it.t || 'mcq') + '|' + en.strip(it.q || '') + '|' + JSON.stringify(it.a);
  const load = () => Object.assign({ items: {}, fixed: 0 }, SD.store.get('en-notebook', {}));
  const save = (s) => SD.store.set('en-notebook', s);
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  en.notebook = {
    log(it, ok) {
      if ((it.t || 'mcq') === 'say') return; // speech scores depend on the mic, not on knowledge
      const s = load(), k = key(it), e = s.items[k];
      if (!ok) {
        s.items[k] = { it, n: (e ? e.n : 0) + 1, ok: 0, last: Date.now() };
        const keys = Object.keys(s.items);
        if (keys.length > MAX) keys.sort((a, b) => s.items[a].last - s.items[b].last).slice(0, keys.length - MAX).forEach((x) => delete s.items[x]);
      } else if (e) {
        e.ok++; e.last = Date.now();
        if (e.ok >= FIX_AFTER) { delete s.items[k]; s.fixed++; en.toast('📓 Mistake fixed — removed from your notebook'); }
      } else return;
      save(s);
    },
    // the questions you missed most often (and longest ago) first
    list() { const s = load(); return Object.values(s.items).sort((a, b) => b.n - a.n || a.last - b.last); },
    count() { return Object.keys(load().items).length; },
    fixed() { return load().fixed; },
    clear() { save({ items: {}, fixed: load().fixed }); },
    // Your OWN writing (My work English, Explain): each sentence the auto-fixer corrected becomes a
    // “fix the sentence” card (src 'mine'). Only when the fixed sentence has no other known problem,
    // so the answer is really correct. Already-saved sentences are not counted again. Returns how many are new.
    fromWriting(text) {
      if (!en.autoFix) return 0;
      const s = load();
      let added = 0;
      text.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter((x) => x && !/[<>]/.test(x) && x.split(/\s+/).length <= 25).forEach((snt) => {
        const fx = en.autoFix(snt);
        if (!fx.changes.length || fx.text === snt) return;
        if (en.checkMessage && en.checkMessage(fx.text).issues.length) return;
        const whys = [...new Set(fx.changes.map((c) => c.why))];
        const hi = whys.map((w) => (en.checkHi ? en.checkHi(w) : null)).filter(Boolean);
        const it = { t: 'fix', src: 'mine', q: esc(snt), a: [fx.text], why: fx.changes.map((c) => `<s>${esc(c.from)}</s> → <b>${esc(c.to)}</b>`).join(' · ') + ' — ' + esc(whys.join('; ')) + (hi.length ? ' · ' + hi.join('; ') : '') };
        const k = key(it);
        if (s.items[k]) return;
        s.items[k] = { it, n: 1, ok: 0, last: Date.now() };
        added++;
      });
      if (added) save(s);
      return added;
    },
  };

  // 🎯 Your writing patterns: every checker hit in YOUR text (My work English, Explain, the checker button)
  // is counted per rule, so the site can say which mistake you repeat and send you to its lesson.
  // State: SD.store 'en-weak' = { p: { msg: { n, ex, last } }, seen: ['msg|text', …], h: [{ d, w, n, k }] } — the same
  // mistake in the same words is counted once, so checking one message twice does not inflate it. h = one row per
  // checked text (day, words, mistakes) for the “writing accuracy” trend on #/stats.
  const loadW = () => Object.assign({ p: {}, seen: [], h: [] }, SD.store.get('en-weak', {}));
  const hash = (t) => { let x = 0; for (let i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) | 0; return x; };
  en.weak = {
    log(text) {
      if (!en.checkMessage || !String(text || '').trim()) return;
      const s = loadW();
      let changed = false;
      const r = en.checkMessage(text);
      // trend row: words and learnable mistakes in this text (the same text twice in a row counts once)
      const k = hash(en.norm(text)), learnable = r.issues.filter((x) => !(x.cat === 'clarity' || x.start < 0 && x.cat !== 'natural'));
      if (r.words >= 5 && !(s.h.length && s.h[s.h.length - 1].k === k)) { s.h.push({ d: en.today(), w: r.words, n: learnable.length, k }); s.h = s.h.slice(-300); changed = true; }
      r.issues.forEach((x) => {
        if (x.cat === 'clarity' || x.start < 0 && x.cat !== 'natural') return; // long sentences etc. are not a rule you can learn
        const k = x.msg + '|' + en.norm(x.str);
        if (s.seen.includes(k)) return;
        s.seen.push(k);
        const e = s.p[x.msg] || { n: 0 };
        s.p[x.msg] = { n: e.n + 1, ex: x.str.trim(), last: Date.now(), cat: x.cat, better: x.better || '' };
        changed = true;
      });
      if (s.seen.length > 400) s.seen = s.seen.slice(-400);
      if (changed) SD.store.set('en-weak', s);
    },
    // most repeated first; min = how many times it must have appeared
    top(n, min) { return Object.entries(loadW().p).map(([msg, e]) => Object.assign({ msg }, e)).filter((e) => e.n >= (min || 1)).sort((a, b) => b.n - a.n || b.last - a.last).slice(0, n || 5); },
    done(msg) { const s = loadW(); delete s.p[msg]; SD.store.set('en-weak', s); },
    // mistakes per 100 words: by day (last `days` days that have writing) and this week vs last week
    trend(days) {
      const H = loadW().h, t = en.today(), by = {};
      H.forEach((r) => { const e = by[r.d] || (by[r.d] = { w: 0, n: 0, c: 0 }); e.w += r.w; e.n += r.n; e.c++; });
      const rate = (rows) => { const w = rows.reduce((a, r) => a + r.w, 0); return w ? Math.round(1000 * rows.reduce((a, r) => a + r.n, 0) / w) / 10 : null; };
      return {
        days: Object.keys(by).map(Number).sort((a, b) => a - b).slice(-(days || 14)).map((d) => ({ d, rate: Math.round(1000 * by[d].n / by[d].w) / 10, w: by[d].w, c: by[d].c })),
        week: rate(H.filter((r) => r.d > t - 7)), before: rate(H.filter((r) => r.d <= t - 7 && r.d > t - 14)),
        texts: H.length, words: H.reduce((a, r) => a + r.w, 0),
      };
    },
  };

  // ---------- page ----------
  const label = { mcq: 'Choose', fill: 'Fill the gap', fix: 'Fix the sentence', order: 'Word order', tf: 'True / false', listen: 'Listening' };
  const answer = (it) => (it.t === 'mcq' || !it.t ? en.strip(it.o[it.a]) : it.t === 'tf' ? (it.a ? 'True' : 'False') : [].concat(it.a)[0]);

  SD.pages.mistakes = (app) => {
    const list = en.notebook.list();
    app.append(h('section', { class: 'hero' },
      h('h1', null, '📓 My ', h('em', null, 'mistakes')),
      h('p', { class: 'lead' }, 'Every question you get wrong is saved here automatically — and sentences from your own messages that ✍️ My work English corrected. Mistakes are the fastest way to learn: practise them until you get each one right twice in a row — then it leaves the notebook.')));

    app.append(h('div', { class: 'today-grid' },
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '📓 ', list.length), h('div', { class: 'lab' }, 'mistakes to fix')),
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '✅ ', en.notebook.fixed()), h('div', { class: 'lab' }, 'mistakes fixed so far'))));

    // 🎯 the rules you break most in your own writing
    const pats = en.weak.top(5);
    if (pats.length) app.append(en.section('🎯 Your writing patterns', null,
      h('p', { class: 'small muted' }, 'Mistakes the checker found in YOUR messages, most repeated first. Learn the rule once — it fixes all of them.'),
      (() => { const tr = en.weak.trend(); return tr.week != null ? h('p', { class: 'small' }, '✍️ This week: ', h('b', null, tr.week), ' mistakes per 100 words', tr.before != null ? ` (last week ${tr.before})` : '', ' · ', h('a', { href: '#/stats' }, 'see the trend')) : null; })(),
      h('div', { class: 'nb-list' }, pats.map((p) => {
        const learn = en.checkLearnLink ? en.checkLearnLink(p.msg, p.cat) : null;
        return h('div', { class: 'nb-item' },
          h('div', { class: 'nb-head' }, h('span', { class: 'kw-chip' }, `${p.n}×`), h('span', { class: 'small muted' }, 'you wrote: ', h('b', null, '“', p.ex, '”'))),
          h('div', null, p.msg), en.checkHiLine ? en.checkHiLine(p.msg) : null,
          p.better ? h('div', { class: 'small', style: { color: 'var(--good)', fontWeight: 600 } }, '✓ Try: ', p.better) : null,
          h('div', { class: 'w-row' }, learn, h('button', { class: 'btn small-btn', type: 'button', title: 'Remove from this list', onclick: () => { en.weak.done(p.msg); SD.render(); } }, '✓ I’ve got it')));
      }))));

    if (!list.length) {
      app.append(h('div', { class: 'card', style: { marginTop: '16px' } }, h('h3', null, '🎉 Your notebook is empty'),
        h('p', null, 'Do a lesson or your Daily 10. Any question you miss will appear here, ready to practise.'),
        h('a', { class: 'btn primary', href: '#/daily' }, '▶️ Start Daily 10')));
      return;
    }

    const holder = h('div', { style: { marginTop: '16px' } });
    const top = list.slice(0, 10).map((e) => e.it);
    app.append(h('div', { class: 'w-row', style: { marginTop: '16px' } },
      h('button', { class: 'btn primary big-btn', type: 'button', onclick: (ev) => { ev.target.remove(); holder.innerHTML = ''; en.practice(holder, top, { title: 'My mistakes', xp: 3, kind: 'mistakes', shuffle: true, onFinish: () => holder.append(h('div', { class: 'w-row', style: { justifyContent: 'center', marginTop: '12px' } }, h('button', { class: 'btn', type: 'button', onclick: () => SD.render() }, '↻ Refresh the list'))) }); } },
        `▶️ Practise my top ${top.length}`)), holder);

    app.append(en.section('All saved mistakes', null, h('div', { class: 'nb-list' }, list.map((e) => h('div', { class: 'nb-item' },
      h('div', { class: 'nb-head' }, h('span', { class: 'kw-chip' }, e.it.src === 'mine' ? '✍️ From your writing' : label[e.it.t || 'mcq'] || e.it.t), h('span', { class: 'small muted' }, `wrong ${e.n}× · ${e.ok ? e.ok + ' right in a row' : 'not fixed yet'}`)),
      h('div', { class: 'nb-q', html: e.it.t === 'listen' ? '🎧 (listening)' : e.it.q || 'Put the words in order.' }),
      h('details', null, h('summary', null, 'Show answer'), h('div', null, h('b', null, answer(e.it))), e.it.why ? h('div', { class: 'small muted', html: e.it.why }) : null))))));

    app.append(h('div', { class: 'w-row', style: { marginTop: '16px' } }, h('button', { class: 'btn', type: 'button', onclick: () => { if (confirm('Remove every saved mistake?')) { en.notebook.clear(); SD.render(); } } }, '🗑️ Clear notebook')));
  };
})(window.SD);
