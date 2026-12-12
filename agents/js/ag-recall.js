// Recall: spaced repetition over every lesson's "remember" line and every glossary term (Leitner boxes).
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const DAY = 86400000;
  const GAP = [0, 1, 3, 7, 14, 30]; // days until due, by box

  SD.agCards = () => {
    const cards = [];
    SD.agOrdered().forEach((l) => { if (l.remember) cards.push({ key: 'r:' + l.id, kind: 'remember', stage: l.stage, front: `${l.e} <b>${l.title}</b><br><span class="muted small">What is the one thing to remember?</span>`, back: l.remember, lesson: l.id }); });
    (SD.agGlossary || []).forEach(([term, def, lesson]) => { const l = lesson && SD.agById()[lesson]; cards.push({ key: 'g:' + term, kind: 'term', stage: l ? l.stage : 'found', front: `<b>${term}</b><br><span class="muted small">Define it in one sentence.</span>`, back: def, lesson }); });
    return cards;
  };

  SD.pages.recall = (app) => {
    const srs = SD.store.get('ag-srs', {});
    const st = () => SD.agStages;
    const sel = new Set(Object.keys(st()));
    let kinds = 'all', current = null, shown = false;
    const all = SD.agCards();
    const state = (c) => srs[c.key] || { box: 0, due: 0, seen: 0 };
    const pool = () => all.filter((c) => sel.has(c.stage) && (kinds === 'all' || c.kind === kinds));
    const due = () => pool().filter((c) => state(c).due <= Date.now());
    app.append(h('div', { class: 'page-head', style: { textAlign: 'center' } }, h('h1', null, '🧠 Recall'),
      h('p', { class: 'lead', style: { margin: '0 auto' } }, `${all.length} cards: one “remember this” per lesson and every glossary term. Say the answer out loud, flip, then rate yourself. Cards you miss come back tomorrow; cards you know move out to 3, 7, 14 and 30 days.`)));
    const kindPills = kit.pills([['all', '✨ All'], ['remember', '📌 Remember lines'], ['term', '📖 Terms']], kinds, (v) => { kinds = v; deal(); });
    const filter = h('div', { class: 'cat-filter' });
    Object.keys(st()).forEach((k) => { const b = h('button', { type: 'button', 'data-cat': st()[k].color, onclick: () => { if (sel.has(k) && sel.size > 1) sel.delete(k); else sel.add(k); b.classList.toggle('off', !sel.has(k)); deal(); } }, st()[k].emoji, ' ', st()[k].name.split(',')[0]); filter.append(b); });
    const stats = h('div', { class: 'stats', style: { justifyContent: 'center' } });
    const box = h('div', { class: 'card recall-big nd-practice' });
    app.append(h('div', { style: { textAlign: 'center', marginBottom: '12px' } }, kindPills), filter, stats, h('div', { class: 'recall-card' }, box));
    function paintStats() {
      const p = pool(); const boxes = [0, 0, 0, 0, 0, 0]; p.forEach((c) => boxes[state(c).box]++);
      stats.innerHTML = '';
      stats.append(kit.stat('Due now', due().length), kit.stat('New', boxes[0]), kit.stat('Learning (1–3 d)', boxes[1] + boxes[2]), kit.stat('Known (7–30 d)', boxes[3] + boxes[4] + boxes[5]));
    }
    function pick() {
      const d = due(); if (!d.length) return null;
      const news = d.filter((c) => state(c).seen === 0), old = d.filter((c) => state(c).seen > 0);
      const from = old.length && (Math.random() < 0.7 || !news.length) ? old : news;
      return from[Math.floor(Math.random() * from.length)];
    }
    function rate(c, grade) {
      const s = state(c); s.seen++;
      if (grade === 0) s.box = 0; else if (grade === 1) s.box = Math.min(5, s.box + 1); else s.box = Math.min(5, s.box + 2);
      s.due = Date.now() + GAP[s.box] * DAY + (grade === 0 ? 0 : 0);
      if (grade === 0) s.due = Date.now() + 10 * 60000; // again: 10 minutes
      srs[c.key] = s; SD.store.set('ag-srs', srs); deal();
    }
    function deal() {
      paintStats(); box.innerHTML = ''; shown = false;
      current = pick();
      if (!current) { box.append(h('div', { class: 'prompt' }, '🎉 Nothing due. Come back tomorrow, or widen the filter.'), h('div', { class: 'recall-actions' }, kit.btn('Practise anyway (random card)', () => { current = pool()[Math.floor(Math.random() * pool().length)]; if (current) show(current); }))); return; }
      show(current);
    }
    function show(c) {
      box.innerHTML = '';
      const l = c.lesson && SD.agById()[c.lesson];
      const head = h('div', { class: 'kind' }, st()[c.stage].emoji, ' ', c.kind === 'term' ? 'glossary term' : 'remember this', ' · box ', String(state(c).box), l ? h('span', null, ' · ', h('a', { href: '#/learn/' + l.id }, l.title)) : null);
      const back = h('div', { class: 'ag-back', style: { display: 'none' }, html: c.back });
      const actions = h('div', { class: 'recall-actions' });
      const flip = kit.btn('Show answer', () => { back.style.display = ''; shown = true; actions.innerHTML = ''; actions.append(kit.btn('😅 Again', () => rate(c, 0), 'bad'), kit.btn('🙂 Good', () => rate(c, 1)), kit.btn('😎 Easy', () => rate(c, 2), 'good')); }, 'primary');
      actions.append(flip, kit.btn('Skip ↻', deal));
      box.append(head, h('div', { class: 'prompt', html: c.front }), back, actions);
    }
    deal();
  };
})(window.SD);
