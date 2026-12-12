// English pages 2: word bank (+ phrasal verbs, idioms, confusing words, roots, irregular verbs),
// flashcards, pronunciation lab, phrasebook, grammar sheet, progress.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const section = en.section;
  const tabs = (list, cur, href) => h('div', { class: 'tabs' }, list.map(([k, l]) => h('a', { class: 'tab' + (k === cur ? ' on' : ''), href: href + k }, l)));
  const chips = (opts, isOn, onTap) => h('div', { class: 'chipset' }, opts.map(([k, l]) => h('button', { class: 'fchip' + (isOn(k) ? ' on' : ''), type: 'button', onclick: (e) => onTap(k, e.currentTarget) }, l)));

  // ================= Words =================
  // ---------- 📅 your week: last 7 days vs the 7 days before, from data the site already saves ----------
  const dayOfTs = (ts) => Math.floor((ts - new Date().getTimezoneOffset() * 60000) / 86400000);
  en.weekStats = () => {
    const t = en.today();
    const inWeek = (d, back) => d <= t - back * 7 && d > t - (back + 1) * 7;
    const count = (days, back) => days.filter((d) => inWeek(d, back)).length;
    const xpLog = en.xp.log();
    const xpDays = Object.keys(xpLog).map(Number).filter((d) => xpLog[d] > 0);
    const sumXp = (back) => Object.entries(xpLog).filter(([d]) => inWeek(+d, back)).reduce((a, [, v]) => a + v, 0);
    const srsAdds = Object.values(en.srs.all()).filter((c) => c.add).map((c) => dayOfTs(c.add));
    const doneDays = Object.values(en.done.all()).map(dayOfTs);
    const daily = (SD.store.get('en-daily', {}).done || []);
    const phrases = (en.myPhrases ? en.myPhrases.all() : []).map((x) => dayOfTs(x.at));
    const looks = (en.lookups ? en.lookups.all() : []).map((x) => dayOfTs(x.at));
    const row = (e, label, f) => ({ e, label, now: f(0), before: f(1) });
    return [
      row('📆', 'days you practised', (b) => count(xpDays, b)),
      row('⭐', 'points (XP)', sumXp),
      row('▶️', 'Daily 10 sessions', (b) => count(daily, b)),
      row('✅', 'lessons finished', (b) => count(doneDays, b)),
      row('📚', 'new words added', (b) => count(srsAdds, b)),
      row('📒', 'own phrases saved', (b) => count(phrases, b)),
      row('🔎', 'words looked up', (b) => count(looks, b)),
      row('✍️', 'messages you checked', (b) => count((SD.store.get('en-weak', {}).h || []).map((r) => r.d), b)),
    ];
  };

  // every English key (sd-en-*) — new features are included automatically
  en.backupData = () => { const out = {}; try { for (let k = 0; k < localStorage.length; k++) { const key = localStorage.key(k); if (/^sd-en-/.test(key)) out[key] = localStorage.getItem(key); } } catch (e) { /* ignore */ } return out; };
  // remind on Home once there is real progress and no backup in the last 14 days
  en.backupDue = () => en.xp.total() >= 300 && Date.now() - SD.store.get('en-last-backup', 0) > 14 * 86400000;
  const TOPIC_E = { everyday: '🏠', people: '👥', feelings: '💗', home: '🛋️', food: '🍲', travel: '✈️', time: '⏰', nature: '🌿', health: '🩺', work: '💼', business: '📊', tech: '💻', money: '💰', communication: '💬', thinking: '🧠', describing: '🎨', academic: '🎓', society: '🏛️', office: '🏢', dev: '🧑‍💻', devops: '☁️', project: '📅', meetings: '🗣️', career: '📈', grammar: '📐' };
  const wordCard = (w) => h('div', { class: 'card wcard', onclick: () => en.wordModal(w) },
    h('div', { class: 'w-top' }, h('span', { class: 'w-w' }, w.w), en.spk(w.w), h('span', { class: 'w-pos' }, w.pos), h('span', { style: { marginLeft: 'auto' } }, en.lvlChip(w.lvl))),
    w.ipa ? h('div', { class: 'w-ipa' }, w.ipa) : null, h('div', { class: 'w-m' }, w.m), en.hiLine ? en.hiLine(w.id) : null, h('div', { class: 'w-ex' }, w.ex),
    h('div', { class: 'w-foot' }, h('span', { class: 'small muted' }, TOPIC_E[w.topic] || '', ' ', w.topic), en.starBtn(w.id)));

  SD.pages.words = (app, tab) => {
    tab = tab || 'bank';
    app.append(h('section', { class: 'hero' }, h('h1', null, '📚 ', h('em', null, 'Words'), ' & expressions'),
      h('p', { class: 'lead' }, `${en.words.length} carefully chosen words with meanings, examples, audio and collocations — plus ${(en.data.phrasal || []).length} phrasal verbs, ${(en.data.idioms || []).length} idioms, ${(en.data.confusing || []).length} confusing pairs and ${en.g.irregular.length} irregular verbs. ⭐ any word to add it to your flashcards.`)));
    app.append(tabs([['bank', '📖 Word bank'], ['connectors', '🔗 Connectors'], ['phrasal', '🧲 Phrasal verbs'], ['idioms', '🦜 Idioms'], ['confusing', '⚔️ Confusing words'], ['roots', '🧱 Roots & affixes'], ['irregular', '🔁 Irregular verbs'], ['lookedup', '🔎 Looked up']], tab, '#/words/'));
    const body = h('div');
    app.append(body);
    ({ bank, connectors, phrasal, idioms, confusing, roots, irregular, lookedup }[tab] || bank)(body);
  };

  // 🔎 everything you looked up with tap-a-word (newest first)
  function lookedup(body) {
    const list = en.lookups ? en.lookups.all() : [];
    body.append(h('p', { class: 'muted' }, 'Words you double-clicked (or long-pressed) to see their meaning. Daily 10 teaches the new ones first. Tap ☆ to add a word to your flashcards now.'));
    if (!list.length) { body.append(h('div', { class: 'card' }, '🔎 Nothing yet. In any lesson, double-click a word you don’t know (long-press on a phone).')); return; }
    const grid = h('div', { class: 'word-grid' });
    list.forEach((x) => {
      const [kind, ...rest] = x.key.split(':'); const id = rest.join(':');
      const w = kind === 'w' ? en.word(id) : null;
      if (w) { grid.append(wordCard(w)); return; }
      const t = id;
      const it = kind === 'phrasal' ? (en.data.phrasal || []).find((p) => p.v === t) : kind === 'idiom' ? (en.data.idioms || []).find((i) => i.i === t) : (en.data.connectors || []).find((c) => c.w === t);
      if (!it) return;
      const hi = kind === 'phrasal' ? en.phrasalHiLine && en.phrasalHiLine(it) : kind === 'idiom' ? en.idiomHiLine && en.idiomHiLine(it) : en.connHiLine && en.connHiLine(it);
      grid.append(h('div', { class: 'card wcard', style: { cursor: 'default' } }, h('div', { class: 'w-top' }, h('span', { class: 'w-w' }, t), en.spk(t), h('span', { class: 'w-pos' }, kind)),
        h('div', { class: 'w-m', html: it.m || it.g || '' }), hi || null, it.ex ? h('div', { class: 'w-ex' }, it.ex) : null));
    });
    body.append(grid, h('div', { class: 'w-row', style: { marginTop: '12px' } }, h('button', { class: 'btn', type: 'button', onclick: () => { if (window.confirm('Clear the list of looked-up words?')) { en.lookups.clear(); SD.render(); } } }, '🗑️ Clear this list')));
  }

  function bank(body) {
    const f = Object.assign({ q: '', lv: [], topic: '', mine: false }, SD.store.get('en-wfilter', {}));
    const save = () => SD.store.set('en-wfilter', f);
    const search = h('input', { class: 'search', type: 'search', placeholder: '🔍 Search words, meanings, examples…', value: f.q });
    const grid = h('div', { class: 'word-grid' }), count = h('div', { class: 'count-line' });
    let shown = 60;
    const list = () => {
      const q = f.q.toLowerCase().trim();
      return en.words.filter((w) => (!f.lv.length || f.lv.includes(w.lvl)) && (!f.topic || w.topic === f.topic) && (!f.mine || en.srs.has(w.id))
        && (!q || (w.w + ' ' + w.m + ' ' + w.ex + ' ' + (w.syn || []).join(' ')).toLowerCase().includes(q)));
    };
    const paint = () => {
      const L = list();
      grid.innerHTML = '';
      L.slice(0, shown).forEach((w) => grid.append(wordCard(w)));
      count.innerHTML = '';
      const notIn = L.filter((w) => !en.srs.has(w.id));
      count.append(...[`${L.length} word${L.length === 1 ? '' : 's'}`, notIn.length && notIn.length <= 60 ? h('button', { class: 'btn', type: 'button', style: { marginLeft: '10px' }, onclick: () => { const n = en.srs.add(notIn.map((w) => w.id)); en.toast(`★ Added ${n} words to your flashcards`); en.pill(); paint(); } }, `☆ Add these ${notIn.length} to flashcards`) : null].filter(Boolean));
      more.style.display = L.length > shown ? '' : 'none';
    };
    const more = h('button', { class: 'btn more-btn', type: 'button', onclick: () => { shown += 60; paint(); } }, 'Show more ↓');
    search.addEventListener('input', () => { f.q = search.value; shown = 60; save(); paint(); });
    const lvChips = chips(en.levelKeys.slice(0, 5).map((k) => [k, k]), (k) => f.lv.includes(k), (k, b) => { f.lv = f.lv.includes(k) ? f.lv.filter((x) => x !== k) : [...f.lv, k]; b.classList.toggle('on'); save(); paint(); });
    const topics = [...new Set(en.words.map((w) => w.topic))];
    const tSel = h('select', null, h('option', { value: '' }, 'All topics'), topics.map((t) => h('option', { value: t, selected: t === f.topic }, `${TOPIC_E[t] || ''} ${t}`)));
    tSel.addEventListener('change', () => { f.topic = tSel.value; save(); paint(); });
    const mine = h('input', { type: 'checkbox', checked: f.mine });
    mine.addEventListener('change', () => { f.mine = mine.checked; save(); paint(); });
    body.append(h('div', { class: 'filters' }, search, tSel), h('div', { class: 'filters' }, h('span', { class: 'small muted' }, 'Level:'), lvChips, h('label', { class: 'switch' }, mine, h('span', { class: 'switch-track' }), '★ Only my deck')), count, grid, more);
    paint();
  }

  function connectors(body) {
    body.append(h('div', { class: 'w-row', style: { marginBottom: '12px' } }, h('a', { class: 'btn primary', href: '#/games/connectors' }, '🔗 Play the connector challenge'), h('a', { class: 'btn', href: '#/l/office-connectors' }, '📖 Lesson: connectors'), h('a', { class: 'btn', href: '#/path/office' }, '🏢 All Office English lessons')));
    en.widget(body, 'connector-map');
    const lab = h('div', { style: { marginTop: '14px' } });
    en.widget(lab, 'connector-lab');
    body.append(lab);
  }

  function phrasal(body) {
    const P = en.data.phrasal || [];
    let q = '', part = '';
    const grid = h('div', { class: 'phrase-grid' });
    const paint = () => {
      grid.innerHTML = '';
      P.filter((p) => (!part || p.p === part) && (!q || (p.v + ' ' + p.m + ' ' + p.ex).toLowerCase().includes(q))).forEach((p) => grid.append(h('div', { class: 'phrase' }, en.spk(p.ex),
        h('div', null, h('div', { class: 'p-t' }, p.v, ' ', en.lvlChip(p.lvl), ' ', h('span', { class: 'reg ' + (p.sep ? 'reg-n' : 'reg-f') }, p.sep ? 'separable' : 'inseparable')), h('div', { class: 'p-u' }, p.m, p.syn ? ` (≈ ${p.syn})` : ''), en.phrasalHiLine ? en.phrasalHiLine(p) : null, h('div', { class: 'small', style: { fontStyle: 'italic' } }, p.ex)))));
    };
    const search = h('input', { class: 'search', type: 'search', placeholder: '🔍 Search phrasal verbs…' });
    search.addEventListener('input', () => { q = search.value.toLowerCase(); paint(); });
    const parts = [...new Set(P.map((p) => p.p))];
    body.append(h('div', { class: 'filters' }, search), h('div', { class: 'filters' }, chips([['', 'all'], ...parts.map((x) => [x, x])], (k) => k === part, (k, b) => { part = k; b.parentNode.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); })),
      h('div', { class: 'w-row', style: { marginBottom: '12px' } }, h('a', { class: 'btn primary', href: '#/games/phrasal' }, '🧲 Play phrasal verb match'), h('a', { class: 'btn', href: '#/l/vocab-phrasal' }, '📖 Lesson: phrasal verbs')), grid);
    paint();
  }

  function idioms(body) {
    const I = en.data.idioms || [];
    let topic = '';
    const grid = h('div', { class: 'word-grid' });
    const paint = () => {
      grid.innerHTML = '';
      I.filter((x) => !topic || x.topic === topic).forEach((x) => grid.append(h('div', { class: 'card wcard', style: { cursor: 'default' } },
        h('div', { class: 'w-top' }, h('span', { style: { fontSize: '1.6rem' } }, x.lit || '💬'), h('span', { style: { marginLeft: 'auto' } }, en.lvlChip(x.lvl))),
        h('div', { class: 'w-w' }, x.i, ' ', en.spk(x.i)), h('div', { class: 'w-m' }, x.m), en.idiomHiLine ? en.idiomHiLine(x) : null, en.line(x.ex), h('span', { class: 'small muted' }, x.topic))));
    };
    const topics = [...new Set(I.map((x) => x.topic))];
    body.append(h('div', { class: 'filters' }, chips([['', 'all'], ...topics.map((t) => [t, t])], (k) => k === topic, (k, b) => { topic = k; b.parentNode.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); }), h('a', { class: 'btn primary', href: '#/games/idiom' }, '🦜 Play idiom guess')), grid);
    paint();
  }

  function confusing(body) {
    const C = en.data.confusing || [];
    body.append(h('div', { class: 'w-row', style: { marginBottom: '12px' } }, h('a', { class: 'btn primary', href: '#/games/confusing' }, '⚔️ Play the duel (mixed pairs)')));
    body.append(h('div', { class: 'word-grid' }, C.map((c) => {
      const quiz = h('div');
      return h('div', { class: 'card wcard', style: { cursor: 'default' } },
        h('div', { class: 'w-w' }, c.a, ' ', en.spk(c.a), ' vs ', c.b, ' ', en.spk(c.b)),
        h('div', { class: 'w-m', html: c.ra }), h('div', { class: 'w-m', html: c.rb }), c.tip ? h('div', { class: 'small muted' }, '💡 ', c.tip) : null,
        h('button', { class: 'btn', type: 'button', onclick: (e) => { e.currentTarget.remove(); en.practice(quiz, c.q.map(([sent, ans]) => ({ t: 'mcq', q: sent.replace(/_{2,}/, '_____'), o: [c.a, c.b], a: ans, why: ans ? c.rb : c.ra })), { title: `${c.a} / ${c.b}`, xp: 2, kind: 'confusing' }); } }, '🧪 Test me (4)'), quiz);
    })));
  }

  function roots(body) {
    const D = en.data;
    const tbl = (title, rows, cols) => h('div', { class: 'card', style: { padding: '12px' } }, h('div', { class: 'w-title' }, title), h('div', { class: 'cmp-wrap' }, h('table', { class: 'cmp-table' }, h('tr', null, cols.map((c) => h('th', null, c))),
      rows.map((r) => h('tr', null, h('td', null, h('b', null, r.p)), h('td', null, r.m + (r.o ? ` (${r.o})` : '') + (r.pos ? ` → ${r.pos}` : '')), h('td', null, (r.ex || []).map((x, i) => [i ? ', ' : '', h('span', { class: 'word-chip', style: { padding: '2px 8px' }, onclick: () => en.say(x) }, x)])))))));
    const wb = h('div');
    en.widget(wb, 'word-builder');
    body.append(wb, h('div', { class: 'grid', style: { gap: '14px', marginTop: '14px' } },
      tbl('Prefixes (at the start)', D.prefixes || [], ['Prefix', 'Meaning', 'Examples']), tbl('Suffixes (at the end)', D.suffixes || [], ['Suffix', 'Meaning / makes a…', 'Examples']), tbl('Latin & Greek roots', D.roots || [], ['Root', 'Meaning', 'Examples'])));
  }

  function irregular(body) {
    const V = en.g.irregular;
    const counts = { AAA: 0, ABB: 0, ABA: 0, ABC: 0 };
    V.forEach((v) => counts[v.pattern]++);
    const names = { AAA: 'all the same (cut–cut–cut)', ABB: 'past = participle (buy–bought–bought)', ABA: 'participle = base (come–came–come)', ABC: 'all different (go–went–gone)' };
    let pat = '', q = '';
    const tb = h('tbody');
    const paint = () => {
      tb.innerHTML = '';
      V.filter((v) => (!pat || v.pattern === pat) && (!q || (v.base + v.past + v.pp).includes(q))).forEach((v) => tb.append(h('tr', null,
        h('td', null, h('span', { class: 'w-row', style: { gap: '6px', flexWrap: 'nowrap' } }, en.spk(`${v.base}, ${v.past.split('/')[0]}, ${v.pp.split('/')[0]}`), h('b', null, v.base))), h('td', null, v.past), h('td', null, v.pp), h('td', null, en.lvlChip(v.lvl)), h('td', { class: 'small muted' }, v.pattern))));
    };
    const search = h('input', { class: 'search', type: 'search', placeholder: '🔍 Find a verb…' });
    search.addEventListener('input', () => { q = search.value.toLowerCase().trim(); paint(); });
    const chart = h('div', { class: 'card' }, h('div', { class: 'w-title' }, `${V.length} irregular verbs, grouped by pattern`), h('div', { class: 'chart-card' }, en.chart.bars({ data: Object.keys(counts).map((k, i) => [k, counts[k], ['#14b8a6', 'var(--c-scale)', 'var(--c-speed)', 'var(--c-comm)'][i]]), h: 180 })),
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Learn them in pattern groups — it’s much easier than alphabetically. ABB is the biggest group: learn one form, get two.'));
    body.append(chart, h('div', { class: 'filters', style: { marginTop: '14px' } }, search, chips([['', 'all'], ...Object.keys(counts).map((k) => [k, `${k}: ${names[k]}`])], (k) => k === pat, (k, b) => { pat = k; b.parentNode.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); })),
      h('div', { class: 'w-row', style: { marginBottom: '10px' } }, h('a', { class: 'btn primary', href: '#/games/irregular' }, '🏃 Irregular verb race')),
      h('div', { class: 'cmp-wrap card', style: { padding: 0 } }, h('table', { class: 'cmp-table' }, h('thead', null, h('tr', null, ['Base', 'Past simple', 'Past participle', 'Level', 'Pattern'].map((x) => h('th', null, x)))), tb)));
    paint();
  }

  // ================= Flashcards =================
  SD.pages.review = (app, arg) => {
    const boxes = en.srs.boxes();
    const due = en.srs.due();
    const head = h('section', { class: 'hero' }, h('h1', null, '🃏 ', h('em', null, 'Flashcards')),
      h('p', { class: 'lead' }, 'Spaced repetition: words you know come back rarely, words you forget come back soon. A few minutes a day keeps thousands of words alive.'),
      h('p', null, h('a', { class: 'btn', href: '#/cards' }, '🧠 Go through ALL words as memory cards →')));
    app.append(head);
    const boxRow = h('div', { class: 'box-row' }, boxes.map((n, k) => h('div', { class: 'box-cell' }, h('b', null, n), h('span', null, k === 0 ? 'new' : `box ${k} · ${en.BOX_DAYS[k]}d`))));
    app.append(section(`Your deck: ${en.srs.count()} words · ${en.srs.mastered()} mastered`, null, boxRow));
    const stage = h('div', { class: 'fc-stage' });
    app.append(stage);

    if (arg === 'new' || (!due.length && arg !== 'cram')) { newWords(stage, !due.length && arg !== 'new'); return; }
    const mode = SD.store.get('en-fc-mode', 'meaning');
    const modeBar = h('div', { class: 'w-row', style: { justifyContent: 'center', marginBottom: '12px' } }, en.seg([['meaning', '👀 Word → meaning'], ['recall', '🧠 Meaning → word'], ['listen', '🎧 Listen & spell']], mode, (v) => { SD.store.set('en-fc-mode', v); SD.render(); }));
    stage.append(modeBar);
    const ids = arg === 'cram' ? en.pick(Object.keys(en.srs.all()).filter((id) => en.word(id)), 15) : en.shuffle(due).slice(0, 30);
    run(stage, ids, mode, arg === 'cram');
  };

  function newWords(stage, caughtUp) {
    const lv = SD.store.get('en-new-lvl', 'B1');
    let topic = '';
    const out = h('div');
    const paint = () => {
      const fresh = en.words.filter((w) => w.lvl === cur.lv && (!topic || w.topic === topic) && !en.srs.has(w.id));
      out.innerHTML = '';
      const pick = fresh.slice(0, 200).sort(() => 0).slice(0, 5);
      const sample = en.pick(fresh, 5);
      out.append(h('p', { class: 'small muted' }, `${fresh.length} new ${cur.lv} words${topic ? ' about ' + topic : ''} left.`),
        h('div', { class: 'word-grid' }, sample.map((w) => wordCard(w))),
        h('div', { class: 'w-row', style: { justifyContent: 'center', marginTop: '14px' } },
          h('button', { class: 'btn primary big', type: 'button', disabled: !sample.length, onclick: () => { en.srs.add(sample.map((w) => w.id)); en.xp.add(5); en.pill(); location.hash = '#/review/go'; } }, `★ Learn these ${sample.length}`),
          h('button', { class: 'btn', type: 'button', onclick: paint }, '🎲 Show others')));
      void pick;
    };
    const cur = { lv };
    stage.append(h('div', { class: 'card' },
      h('h2', null, caughtUp ? (en.srs.count() ? '🎉 All caught up! Learn some new words?' : '👋 Start your deck with 5 words') : '📚 Learn new words'),
      h('div', { class: 'filters' }, h('span', { class: 'small muted' }, 'Level:'), chips(en.levelKeys.slice(0, 5).map((k) => [k, k]), (k) => k === cur.lv, (k, b) => { cur.lv = k; SD.store.set('en-new-lvl', k); b.parentNode.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); }),
        (() => { const sel = h('select', null, h('option', { value: '' }, 'Any topic'), [...new Set(en.words.map((w) => w.topic))].map((t) => h('option', { value: t }, `${TOPIC_E[t] || ''} ${t}`))); sel.addEventListener('change', () => { topic = sel.value; paint(); }); return sel; })()),
      out,
      en.srs.count() ? h('p', { class: 'small muted', style: { textAlign: 'center', marginTop: '14px' } }, h('a', { href: '#/review/cram' }, 'Or practise 15 random cards from your deck anyway →')) : null));
    paint();
  }

  function run(stage, ids, mode, cram) {
    let i = 0, right = 0;
    const again = [];
    const box = h('div');
    const prog = h('div', { class: 'progress', style: { margin: '0 0 12px' } }, h('i'));
    stage.append(prog, box);
    const keyH = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === ' ') { e.preventDefault(); box.querySelector('.fc')?.click(); }
      const b = box.querySelectorAll('.fc-grades .btn')[+e.key - 1];
      if (b && /^[1-4]$/.test(e.key)) b.click();
    };
    document.addEventListener('keydown', keyH);
    SD.onLeave(() => document.removeEventListener('keydown', keyH));
    const next = () => {
      const total = ids.length + again.length;
      prog.firstChild.style.width = (100 * i / total) + '%';
      const id = i < ids.length ? ids[i] : again[i - ids.length];
      if (!id) { done(); return; }
      const w = en.word(id);
      box.innerHTML = '';
      const grades = h('div', { class: 'fc-grades', style: { visibility: 'hidden' } }, [['Again', 'g-again', 0], ['Hard', 'g-hard', 1], ['Good', 'g-good', 2], ['Easy', 'g-easy', 3]].map(([l, cls, q]) => {
        const c = en.srs.get(id) || { b: 0 };
        const nb = q === 0 ? 0 : Math.min(6, c.b + (q === 1 ? 0 : q === 2 ? 1 : 2));
        const days = q === 0 ? 'now' : q === 1 ? Math.max(1, Math.floor(en.BOX_DAYS[Math.max(1, nb)] / 2)) + 'd' : en.BOX_DAYS[nb] + 'd';
        return h('button', { class: 'btn ' + cls, type: 'button', onclick: () => {
          if (!cram) en.srs.grade(id, q); else if (q === 0) en.srs.grade(id, 0);
          if (q === 0) again.push(id); else right++;
          en.xp.add(q === 0 ? 1 : 2);
          i++; next();
        } }, l, h('small', null, `${q + 1} · ${cram ? '' : days}`));
      }));
      const back = h('div', { class: 'fc-face back' },
        h('div', { class: 'fc-w', style: { fontSize: '1.8rem' } }, w.w, ' ', en.spk(w.w)), h('div', { class: 'mono muted small' }, w.ipa, ' · ', w.pos),
        h('div', { class: 'fc-m' }, w.m), h('div', { class: 'small', style: { fontStyle: 'italic' } }, w.ex),
        w.col && w.col.length ? h('div', { class: 'small muted' }, 'Goes with: ', w.col.join(' · ')) : null);
      const reveal = () => { fc.classList.add('flipped'); grades.style.visibility = 'visible'; en.say(w.w); };
      let front;
      if (mode === 'recall') front = h('div', { class: 'fc-face' }, h('div', { class: 'fc-hint' }, 'What’s the word?'), h('div', { class: 'fc-m' }, w.m), h('div', { class: 'small muted' }, `${w.pos} · starts with “${w.w[0]}” · ${w.w.length} letters`), h('div', { class: 'fc-hint' }, 'tap / space to reveal'));
      else if (mode === 'listen') {
        const inp = h('input', { class: 'fill-in', style: { width: '12em', fontSize: '1.2rem' }, placeholder: 'type it', autocomplete: 'off', autocapitalize: 'off', onclick: (e) => e.stopPropagation() });
        const res = h('div', { class: 'small' });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const ok = inp.value.trim().toLowerCase() === w.w.toLowerCase(); res.innerHTML = ok ? '✅ Correct spelling' : `❌ <b>${w.w}</b>`; back.prepend(res); reveal(); } });
        front = h('div', { class: 'fc-face' }, h('div', { class: 'fc-hint' }, 'Listen and type the word'), h('button', { class: 'spk big', type: 'button', onclick: (e) => { e.stopPropagation(); en.say(w.w, { rate: 0.85 }); } }, '🔊'), inp, h('div', { class: 'fc-hint' }, 'Enter to check'));
        setTimeout(() => { en.say(w.w, { rate: 0.85 }); inp.focus(); }, 300);
      } else front = h('div', { class: 'fc-face' }, h('div', { class: 'fc-hint' }, 'Do you know it?'), h('div', { class: 'fc-w' }, w.w), en.spk(w.w, { slow: true }), h('div', { class: 'fc-hint' }, 'tap / space to reveal'));
      const fc = h('div', { class: 'fc' }, h('div', { class: 'fc-inner' }, front, back));
      fc.addEventListener('click', () => { if (!fc.classList.contains('flipped')) reveal(); });
      box.append(h('div', { class: 'small muted', style: { textAlign: 'center', marginBottom: '6px' } }, `${Math.min(i + 1, total)} / ${total}${cram ? ' · practice mode (doesn’t change your schedule)' : ''}`), fc, grades,
        h('p', { class: 'small muted', style: { textAlign: 'center' } }, 'Keys: space = flip · 1 Again · 2 Hard · 3 Good · 4 Easy'));
    };
    const done = () => {
      prog.firstChild.style.width = '100%';
      en.stat('flashcards', right, right + again.length);
      box.innerHTML = '';
      box.append(h('div', { class: 'card quiz-done' }, h('div', { class: 'quiz-score' }, '🎉'), h('h2', null, 'Session complete!'), h('p', null, `${ids.length} cards reviewed · ${again.length} to relearn. See you tomorrow!`),
        h('div', { class: 'w-row', style: { justifyContent: 'center' } }, h('a', { class: 'btn primary', href: '#/review/new' }, '📚 Learn new words'), h('a', { class: 'btn', href: '#/' }, '🏠 Today'))));
      en.pill();
    };
    next();
  }

  // ================= Pronunciation lab =================
  SD.pages.sounds = (app, tab) => {
    tab = tab || 'ipa';
    app.append(h('section', { class: 'hero' }, h('h1', null, '👂 Pronunciation ', h('em', null, 'lab')),
      h('p', { class: 'lead' }, 'Hear every sound, train your ear with minimal pairs, find the stress, and check your own pronunciation with the 🎙️ microphone.'),
      !en.canListen ? h('p', { class: 'small muted' }, '🎙️ Speech recognition isn’t available in this browser — speaking tasks will ask you to rate yourself. Try Chrome, Edge or Safari for automatic checking.') : null));
    app.append(tabs([['ipa', '🔤 44 sounds'], ['pairs', '👂 Minimal pairs'], ['stress', '🎯 Word stress'], ['connected', '🔗 Connected speech'], ['intonation', '🎵 Intonation'], ['shadow', '🎙️ Shadowing'], ['twisters', '👅 Tongue twisters']], tab, '#/sounds/'));
    const body = h('div');
    app.append(body);
    const W = { ipa: 'ipa-chart', pairs: 'minimal-pairs', stress: 'stress-tapper', connected: 'connected-speech', intonation: 'intonation' }[tab];
    if (W) { en.widget(body, W); return; }
    if (tab === 'twisters') {
      body.append(h('div', { class: 'grid', style: { gap: '12px' } }, (en.data.twisters || []).map((t) => h('div', null, h('div', { class: 'small muted', style: { margin: '0 0 4px 4px' } }, '🎯 ', t.focus), en.speakCheck(t.t, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(3); })))));
      return;
    }
    // shadowing
    const sents = en.lessons.flatMap((l) => (l.speak || []).map((t) => [t, l]));
    const box = h('div');
    const nextS = () => {
      box.innerHTML = '';
      const set = en.pick(sents, 3);
      box.append(h('div', { class: 'card', style: { marginBottom: '12px' } }, h('b', null, 'How to shadow: '), '1) listen 🔊  2) listen slowly 🐢  3) say it WITH the voice, copying rhythm and melody  4) 🎙️ record and check. Repeat 3 times.'),
        h('div', { class: 'grid', style: { gap: '12px' } }, set.map(([t, l]) => h('div', null, h('a', { class: 'small muted', href: '#/l/' + l.id, style: { margin: '0 0 4px 4px', display: 'block' } }, 'from: ', l.title), en.speakCheck(t, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(3); })))),
        h('div', { class: 'w-row', style: { justifyContent: 'center', marginTop: '14px' } }, h('button', { class: 'btn primary', type: 'button', onclick: nextS }, '🎲 New sentences')));
    };
    body.append(box);
    nextS();
  };

  // ================= Phrasebook =================
  SD.pages.phrases = (app, id) => {
    const S = en.data.situations || [];
    if (id === 'talk') {
      app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/phrases' }, '← Phrasebook')), h('h1', null, '💬 Conversation simulator'), h('p', { class: 'lead' }, 'Choose your replies. You get feedback on every choice: natural, OK or awkward.'));
      en.widget(app, 'small-talk-sim');
      return;
    }
    const sit = S.find((x) => x.id === id);
    if (sit) {
      let reg = '';
      const body = h('div');
      const paint = () => {
        body.innerHTML = '';
        sit.groups.forEach((g) => {
          const items = g.items.filter((it) => !reg || it[1] === reg);
          if (!items.length) return;
          body.append(section(g.h, null, en.hiTextLine ? en.hiTextLine((en.hiSit || {})[sit.id + '|' + g.h]) : null, h('div', { class: 'phrase-grid' }, items.map(([t, r, note]) => {
            const extra = h('div');
            return h('div', { class: 'phrase', style: { flexWrap: 'wrap' } }, en.spk(t, { slow: true }), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'p-t' }, t, en.regChip(r)), note ? h('div', { class: 'p-u', html: note }) : null),
              h('button', { class: 'spk', type: 'button', title: 'Practise saying it', onclick: (e) => { e.currentTarget.remove(); extra.append(en.speakCheck(t, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(2); })); } }, '🎙️'), h('div', { style: { flexBasis: '100%' } }, extra));
          }))));
        });
      };
      app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/phrases' }, '← Phrasebook')),
        h('div', { class: 'lesson-head', style: { margin: '12px 0' } }, h('div', { class: 'lesson-emoji' }, sit.e), h('div', null, h('h1', null, sit.title), h('p', { class: 'one-line' }, sit.desc))),
        h('div', { class: 'filters' }, h('span', { class: 'small muted' }, 'Register:'), chips([['', 'all'], ['f', '🎩 formal'], ['n', '👔 neutral'], ['i', '😎 informal']], (k) => k === reg, (k, b) => { reg = k; b.parentNode.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); paint(); })), body);
      paint();
      return;
    }
    app.append(h('section', { class: 'hero' }, h('h1', null, '💬 ', h('em', null, 'Phrasebook')), h('p', { class: 'lead' }, 'Ready-made phrases for real situations at work and in daily life — with audio, register labels and a microphone to practise.'),
      h('a', { class: 'btn primary', href: '#/phrases/talk' }, `🗨️ Conversation simulator (${(en.data.dialogues || []).length} scenarios)`)));
    app.append(h('div', { class: 'game-grid' }, S.map((x) => h('a', { class: 'game-card', href: '#/phrases/' + x.id }, h('div', { class: 'g-e' }, x.e), h('h3', null, x.title), h('p', null, x.desc), h('span', { class: 'small muted' }, `${x.groups.reduce((a, g) => a + g.items.length, 0)} phrases`)))));
  };

  // ================= Grammar sheet =================
  SD.pages.grammar = (app) => {
    const g = en.g;
    const T = (cols, rows) => h('div', { class: 'cmp-wrap' }, h('table', { class: 'cmp-table' }, h('tr', null, cols.map((c) => h('th', { html: c }))), rows.map((r) => h('tr', null, r.map((c, j) => h('td', { html: j === 0 ? '<b>' + c + '</b>' : c }))))));
    const blocks = [
      ['tenses', '⏳ The 12 tenses (+ going to)', () => {
        const box = h('div');
        box.append(T(['Tense', 'Form', 'Example', 'Use'], g.tenseKeys.map((k) => [g.tenses[k].name, `<span class="mono">${g.tenses[k].form}</span>`, en.TENSE_EX[k][0], g.tenses[k].use])));
        const tl = h('div', { style: { marginTop: '12px' } }); en.widget(tl, 'tense-timeline'); box.append(tl);
        return box;
      }],
      ['questions', '❓ Questions', () => T(['Pattern', 'Example'], [['Q-word + aux + subject + verb', 'Where <b>do</b> you work? What <b>did</b> she say?'], ['Yes/no: aux + subject + verb', '<b>Have</b> you finished? <b>Can</b> you help?'], ['Subject question (no do)', '<b>Who called</b> you? <b>What happened</b>?'], ['Indirect (polite): no inversion', 'Could you tell me where <b>the station is</b>?'], ['Question tags: opposite polarity', 'It’s nice, <b>isn’t it</b>? You don’t smoke, <b>do you</b>?']])],
      ['articles', '🔤 Articles', () => T(['Use', 'When', 'Example'], [['a / an', 'singular countable, first mention, any one, jobs', 'I need <b>a</b> laptop. She’s <b>an</b> engineer.'], ['the', 'specific / known / unique / mentioned before', '<b>The</b> meeting starts at ten.'], ['∅ (none)', 'plural or uncountable in general; most names, cities, countries', 'I love coffee. Dogs are loyal. She lives in Dubai.'], ['an', 'before a vowel SOUND', 'an hour, an MBA, but a university, a user']])],
      ['prepositions', '📍 Prepositions of time & place', () => T(['', 'Time', 'Place'], [['in', 'months, years, seasons, parts of the day: in July, in 2020, in the morning', 'enclosed spaces, cities, countries: in the room, in Dubai, in a car'], ['on', 'days and dates: on Monday, on 5 May, on my birthday', 'surfaces, floors, public transport: on the table, on the 3rd floor, on the bus'], ['at', 'clock times and moments: at 5 pm, at night, at the weekend (UK)', 'points, addresses, events: at the door, at work, at the airport'], ['none', 'this / next / last / every / today / tomorrow', 'home: go home, at home']])],
      ['modals', '🔍 Modal verbs', () => T(['Meaning', 'Modals', 'Example'], [['Ability', 'can, could, be able to', 'I can swim. I could swim when I was five.'], ['Permission / requests', 'can, could, may', 'Could I leave early? May I come in?'], ['Advice', 'should, ought to', 'You should back up your files.'], ['Obligation', 'must, have to, need to', 'We have to wear a badge.'], ['No obligation', 'don’t have to, don’t need to', 'You don’t have to come.'], ['Prohibition', 'mustn’t, can’t', 'You mustn’t share your password.'], ['Certainty (now)', 'must, might, may, could, can’t', 'He must be tired. It can’t be true.'], ['Certainty (past)', 'must / might / can’t + have + V3', 'She must have left already.']])],
      ['conditionals', '🔀 Conditionals', () => T(['Type', 'If-clause', 'Result', 'Example'], [['Zero', 'present', 'present', 'If you heat ice, it melts.'], ['First', 'present', 'will + verb', 'If it rains, we’ll stay in.'], ['Second', 'past simple', 'would + verb', 'If I had time, I would help.'], ['Third', 'past perfect', 'would have + V3', 'If I had known, I would have come.'], ['Mixed', 'past perfect', 'would + verb', 'If I had taken the job, I’d be in London now.']])],
      ['passive', '🔄 Passive', () => T(['Tense', 'Passive form', 'Example'], [['Present simple', 'am/is/are + V3', 'English is spoken here.'], ['Present continuous', 'is being + V3', 'The road is being repaired.'], ['Present perfect', 'has/have been + V3', 'The bug has been fixed.'], ['Past simple', 'was/were + V3', 'The app was released in May.'], ['Future', 'will be + V3', 'You will be contacted soon.'], ['Modal', 'modal + be + V3', 'It must be done today.']])],
      ['reported', '🗣️ Reported speech', () => T(['Direct', 'Reported'], [['present simple', 'past simple'], ['present continuous', 'past continuous'], ['present perfect / past simple', 'past perfect'], ['will / can / may / must', 'would / could / might / had to'], ['today / tomorrow / yesterday', 'that day / the next day / the day before'], ['“Do you…?”', 'asked if I…'], ['“Please…” / “Don’t…”', 'asked me to… / told me not to…']])],
      ['comparatives', '📈 Comparatives', () => T(['Adjective', 'Rule', 'Example'], [['1 syllable', '+er / the +est (double CVC)', 'cheap → cheaper; big → bigger → the biggest'], ['2 syllables ending -y', 'y → ier / iest', 'happy → happier → the happiest'], ['2+ syllables', 'more / the most', 'expensive → more expensive'], ['Irregular', 'learn them', 'good–better–best, bad–worse–worst, far–further–furthest'], ['Equal', 'as … as', 'It’s as fast as the old one. / not as fast as']])],
      ['verbpatterns', '🧩 Verb + -ing or to', () => T(['Pattern', 'Verbs'], [['+ -ing', 'enjoy, avoid, finish, mind, suggest, consider, keep, practise, miss, can’t help, look forward to'], ['+ to', 'want, decide, plan, hope, agree, refuse, promise, need, expect, manage, offer, afford, learn'], ['both, same meaning', 'like, love, hate, start, begin, continue'], ['both, different meaning', 'stop, remember, forget, try, regret'], ['after a preposition', 'always -ing: interested in learning, good at solving']])],
      ['linking', '🔗 Linking words', () => T(['Job', 'Words'], [['Add', 'and, also, in addition, moreover, as well as'], ['Contrast', 'but, however, although, despite, whereas, on the other hand'], ['Cause', 'because, since, as, due to, because of'], ['Result', 'so, therefore, as a result, that’s why'], ['Sequence', 'first, then, after that, finally, meanwhile'], ['Example', 'for example, such as, for instance']])],
    ];
    app.append(h('section', { class: 'hero' }, h('h1', null, '📐 Grammar ', h('em', null, 'cheat sheet')), h('p', { class: 'lead' }, 'Every key grammar pattern on one page. Print it (Ctrl/Cmd + P) or keep it open while you write.'),
      h('div', { class: 'chipset no-print' }, blocks.map(([k, t]) => h('a', { class: 'fchip', onclick: () => document.getElementById('g-' + k).scrollIntoView({ behavior: 'smooth' }) }, t)))));
    blocks.forEach(([k, t, fn]) => app.append(section(t, 'g-' + k, h('div', { class: 'card', style: { padding: '12px' } }, fn()))));
    app.append(h('p', { class: 'small muted' }, 'Irregular verbs: see ', h('a', { href: '#/words/irregular' }, 'Words → Irregular verbs'), '.'));
  };

  // ================= Progress =================
  SD.pages.stats = (app) => {
    const lg = en.xp.log(), days = en.xp.lastDays(84), goal = en.settings.get().goal;
    const last14 = en.xp.lastDays(14);
    const dn = (d) => { const dt = new Date(d * 86400000); return dt.getUTCDate() + '/' + (dt.getUTCMonth() + 1); };
    const all = en.ordered();
    app.append(h('section', { class: 'hero' }, h('h1', null, '📈 Your ', h('em', null, 'progress')),
      h('p', { class: 'lead' }, 'Progress is saved in this browser. Make a backup (📋 copy a code, or download a file) to move it to another phone or to the home-screen app.')));
    app.append(h('div', { class: 'today-grid' },
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '🔥 ', en.xp.streak()), h('div', { class: 'lab' }, 'day streak')),
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '⭐ ', en.xp.total()), h('div', { class: 'lab' }, 'total XP')),
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '📚 ', en.srs.count()), h('div', { class: 'lab' }, `words in deck · ${en.srs.mastered()} mastered`)),
      h('div', { class: 'stat-card' }, h('div', { class: 'big' }, '✅ ', en.done.count()), h('div', { class: 'lab' }, `of ${all.length} lessons`))));
    // 🧭 one focus for this week (en-coach.js)
    if (en.coachCard) app.append(h('div', { class: 'section' }, en.coachCard()));
    // 📅 your week
    const wk = en.weekStats();
    const daysNow = wk[0].now;
    app.append(section('📅 Your week (last 7 days vs the week before)', null, h('div', { class: 'card week-card' },
      h('p', { class: 'week-msg' }, daysNow >= 6 ? '🏆 Amazing — almost every day! This is how English sticks.' : daysNow >= 4 ? '👍 Strong week. Keep the rhythm going.' : daysNow >= 1 ? '🌱 Good start. Try for one more day than last week.' : '👋 New week, fresh start — one Daily 10 today is enough.'),
      h('div', { class: 'week-grid' }, wk.map((r) => {
        const diff = r.now - r.before;
        return h('div', { class: 'week-item' }, h('div', { class: 'week-n' }, r.e, ' ', r.now), h('div', { class: 'small muted' }, r.label),
          h('div', { class: 'small ' + (diff > 0 ? 'good' : diff < 0 ? 'bad' : 'muted') }, diff > 0 ? `▲ ${diff} more than last week` : diff < 0 ? `▼ ${-diff} fewer than last week` : r.now ? '= same as last week' : '—'));
      })))));
    // ✍️ writing accuracy: mistakes per 100 words in YOUR texts (My work English, Reply, Stand-up, Explain, Checker)
    const tr = en.weak ? en.weak.trend(14) : null;
    if (tr && tr.texts) {
      const cmp = tr.week != null && tr.before != null ? (tr.week < tr.before ? `▼ down from ${tr.before} last week — your writing is getting cleaner! 🎉` : tr.week > tr.before ? `▲ up from ${tr.before} last week — read the 🎯 patterns on My mistakes.` : '= same as last week') : '';
      app.append(section('✍️ Your writing accuracy', null, h('div', { class: 'card' },
        h('p', { class: 'week-msg' }, tr.week != null ? h('span', null, h('b', null, tr.week), ' mistakes per 100 words this week ', h('span', { class: 'small muted' }, cmp)) : 'No writing checked this week yet.'),
        h('div', { class: 'chart-card' }, en.chart.bars({ data: tr.days.map((x) => [dn(x.d), x.rate || 0.35, x.rate <= 2 ? 'var(--good)' : x.rate <= 5 ? 'var(--warn)' : 'var(--bad)']), fmt: (v) => (v === 0.35 ? '0 ✓' : String(v)), h: 200 }) /* 0.35 = a visible stub for a clean day (real rates are rounded to 0.1) */),
        h('p', { class: 'small muted', style: { marginTop: '6px' } }, `Mistakes per 100 words in the ${tr.texts} message${tr.texts === 1 ? '' : 's'} you checked (${tr.words} words) — lower is better. Green = 2 or fewer. It counts what you check in My work English, Reply practice, the Stand-up builder, Explain and the Checker.`),
        h('div', { class: 'w-row' }, h('a', { class: 'btn', href: '#/mistakes' }, '🎯 My writing patterns'), h('a', { class: 'btn', href: '#/reply' }, '💬 Practise a reply')))));
    }
    app.append(section('⭐ XP — last 14 days', null, h('div', { class: 'card' }, h('div', { class: 'chart-card' }, en.chart.bars({ data: last14.map(([d, v]) => [dn(d), v, v >= goal ? 'var(--good)' : 'var(--accent)']), fmt: (v) => String(v), h: 220, max: Math.max(goal, ...last14.map((x) => x[1])) })),
      h('p', { class: 'small muted', style: { marginTop: '6px' } }, `Green = daily goal (${goal} XP) reached.`))));
    const heat = h('div', { class: 'heat' });
    // 12 weeks × 7 days, column-major
    for (let r = 0; r < 7; r++) for (let c = 0; c < 12; c++) {
      const [d, v] = days[c * 7 + r];
      heat.append(h('i', { class: v >= goal ? 'l3' : v >= goal / 2 ? 'l2' : v > 0 ? 'l1' : '', title: `${dn(d)}: ${v} XP` }));
    }
    heat.style.gridTemplateColumns = 'repeat(12, 1fr)';
    app.append(section('🗓️ Last 12 weeks', null, h('div', { class: 'card', style: { maxWidth: '520px' } }, heat)));
    const bx = en.srs.boxes();
    app.append(section('🃏 Flashcard boxes', null, h('div', { class: 'card' }, h('div', { class: 'chart-card' }, en.chart.bars({ data: bx.map((n, k) => [k ? `box ${k}` : 'new', n, k >= 5 ? 'var(--good)' : k >= 3 ? 'var(--c-scale)' : 'var(--warn)']), h: 200 })),
      h('p', { class: 'small muted', style: { marginTop: '6px' } }, 'Cards move right each time you remember them. Box 5+ = mastered (reviewed only every 2–4 weeks).'))));
    app.append(section('🧭 Lessons by module', null, h('div', { class: 'card hbars' }, Object.keys(en.mods).map((k) => {
      const ls = all.filter((l) => l.mod === k); if (!ls.length) return null;
      const d = ls.filter((l) => en.done.has(l.id)).length;
      return h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, en.mods[k].e, ' ', en.mods[k].name.split(':')[0]), h('span', { class: 'hb-track' }, h('i', { style: { width: (100 * d / ls.length) + '%', background: 'var(--good)' } })), h('b', null, `${d}/${ls.length}`));
    }))));
    const st = SD.store.get('en-stats', {});
    const names = Object.assign({ lesson: 'Lesson practice', flashcards: 'Flashcards', pairs: 'Minimal pairs', dialogue: 'Conversations', countable: 'Countable check', hear: '🎧 Voice messages', 'hear-numbers': '🔢 Numbers & times', hindisounds: '👂 Ear training', 'hindi-map': '🇮🇳 From Hindi quiz', sayit: '🇮🇳 Say it in English', roleplay: '🎭 Role-play', mistakes: '📓 My mistakes', 'tense-hindi': '🇮🇳 Hindi → English tense' }, Object.fromEntries(Object.entries(en.games).map(([k, g]) => [k, g.name])));
    const rows = Object.entries(st).filter(([, r]) => r.n);
    if (rows.length) app.append(section('🎯 Accuracy by activity', null, h('div', { class: 'card hbars' }, rows.map(([k, r]) => h('div', { class: 'hbar' }, h('span', { class: 'hb-l' }, names[k] || k), h('span', { class: 'hb-track' }, h('i', { style: { width: (100 * r.r / r.n) + '%', background: 'var(--accent)' } })), h('b', null, `${Math.round(100 * r.r / r.n)}% · ${r.plays}×`))))));
    // backup: a file, or a copy/paste code (works in the installed iPhone app, where downloads often fail)
    const restore = (data) => {
      const keys = Object.keys(data || {}).filter((k) => /^sd-en-/.test(k));
      if (!keys.length) { en.toast('❌ That isn’t a valid backup'); return; }
      if (!window.confirm(`Restore ${keys.length} saved items? Progress in this browser will be replaced by the backup.`)) return;
      keys.forEach((k) => { try { localStorage.setItem(k, data[k]); } catch (e) { /* ignore */ } });
      en.toast('✅ Progress restored'); SD.render(); en.pill();
    };
    const file = h('input', { type: 'file', accept: '.json', style: { display: 'none' } });
    file.addEventListener('change', () => {
      const f = file.files[0]; if (!f) return;
      f.text().then((t) => restore(JSON.parse(t))).catch(() => en.toast('❌ That file isn’t a valid backup'));
    });
    const last = SD.store.get('en-last-backup', 0);
    const lastTxt = last ? `Last backup: ${new Date(last).toLocaleDateString()}` : 'No backup yet.';
    app.append(section('💾 Backup', null, h('div', { class: 'card' },
      h('p', { class: 'small muted', style: { marginTop: 0 } }, `${lastTxt} Your progress lives only in this browser. Make a backup before you change phone, clear your browser, or move between Safari and the home-screen app.`),
      h('div', { class: 'w-row' },
        h('button', { class: 'btn primary', type: 'button', onclick: async (ev) => {
          const code = JSON.stringify(en.backupData());
          try { await navigator.clipboard.writeText(code); SD.store.set('en-last-backup', Date.now()); ev.target.textContent = '✓ Copied — paste it into a note or chat to yourself'; }
          catch (e) { en.modal(h('div', null, h('h3', null, '📋 Your backup code'), h('p', { class: 'small muted' }, 'Select all and copy it, then save it in a note.'), h('textarea', { class: 'fix-in', rows: 8, readonly: true }, code))); SD.store.set('en-last-backup', Date.now()); }
        } }, '📋 Copy backup code'),
        h('button', { class: 'btn', type: 'button', onclick: () => {
          const ta = h('textarea', { class: 'fix-in', rows: 8, placeholder: 'Paste your backup code here…' });
          const close = en.modal(h('div', null, h('h3', null, '📥 Paste backup code'), ta,
            h('div', { class: 'w-row', style: { marginTop: '10px' } }, h('button', { class: 'btn primary', type: 'button', onclick: () => {
              try { const data = JSON.parse(ta.value.trim()); close(); restore(data); } catch (e) { en.toast('❌ That code isn’t complete — copy it again'); }
            } }, 'Restore'))));
          setTimeout(() => ta.focus(), 30);
        } }, '📥 Paste backup code')),
      h('div', { class: 'w-row', style: { marginTop: '10px' } },
        h('button', { class: 'btn', type: 'button', onclick: () => {
          const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(en.backupData(), null, 1)], { type: 'application/json' })), download: `english-progress-${new Date().toISOString().slice(0, 10)}.json` });
          document.body.append(a); a.click(); a.remove(); SD.store.set('en-last-backup', Date.now());
        } }, '⬇️ Download backup file'),
        h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, '⬆️ Restore from file'), file,
        h('button', { class: 'btn bad', type: 'button', onclick: () => {
          if (!window.confirm('Delete ALL English progress (XP, streak, flashcards, lessons) from this browser? This cannot be undone.')) return;
          try { Object.keys(localStorage).filter((k) => /^sd-en-/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
          en.pill(); SD.render();
        } }, '🗑️ Reset progress')))));
    void lg;
  };
})(window.SD);
