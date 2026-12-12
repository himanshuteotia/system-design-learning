// Memory cards (#/cards): every word, phrasal verb, idiom, connector and confusing pair on the site as one flip-card
// deck you can study straight away — no need to add words first. Office-useful cards come first at each
// level. "I know it" retires a card; "Still learning" brings it back later in the session and (for word-bank
// words) puts it in the 🃏 Flashcards deck so spaced repetition keeps it alive.
//
// State: SD.store 'en-mc' = { cardId: 1 (known) | 0 (still learning) }, 'en-mc-opt' = filters & mode.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const LV = ['A1', 'A2', 'B1', 'B2', 'C1'];
  const OFFICE_TOPICS = { office: 1, work: 1, business: 1, tech: 1, communication: 1, dev: 1, devops: 1, project: 1, meetings: 1, career: 1 };
  const FN = { add: 'adds another idea', cause: 'gives a reason', condition: 'sets a condition', contrast: 'shows a contrast', example: 'gives an example', purpose: 'says why (purpose)', result: 'shows a result', spoken: 'spoken linker', structure: 'orders your points', time: 'shows time / sequence' };
  const REG = { f: 'formal', n: 'neutral', i: 'informal' };
  const KINDS = {
    all: ['🗂️', 'Everything'], office: ['🏢', 'Office pack'], word: ['📚', 'Words'], phrasal: ['🧲', 'Phrasal verbs'], idiom: ['🦜', 'Idioms'], connector: ['🔗', 'Connectors'], pair: ['⚔️', 'Confusing pairs'],
  };

  // ---------- one normalised deck from all the data ----------
  let DECK = null;
  const deck = () => {
    if (DECK) return DECK;
    const D = en.data, out = [];
    en.words.forEach((w) => out.push({ id: 'w:' + w.id, kind: 'word', front: w.w, tag: [w.pos, w.ipa].filter(Boolean).join(' · '), m: w.m, ex: w.ex, lvl: w.lvl, topic: w.topic,
      office: !!OFFICE_TOPICS[w.topic], extra: [w.syn && w.syn.length ? ['≈', w.syn.join(', ')] : null, w.col && w.col.length ? ['Goes with', w.col.join(' · ')] : null, w.note ? ['💡', w.note] : null], wordId: w.id }));
    (D.phrasal || []).forEach((p) => out.push({ id: 'pv:' + en.slug(p.v), kind: 'phrasal', pv: p, front: p.v, tag: 'phrasal verb · ' + (p.sep ? 'separable' : 'inseparable'), m: p.m, ex: p.ex, lvl: p.lvl || 'B1', topic: 'phrasal verbs',
      office: false, extra: [p.syn ? ['≈', p.syn] : null] }));
    (D.idioms || []).forEach((x) => out.push({ id: 'id:' + en.slug(x.i), kind: 'idiom', idm: x, front: x.i, tag: 'idiom ' + (x.lit || ''), m: x.m, ex: x.ex, lvl: x.lvl || 'B2', topic: x.topic,
      office: x.topic === 'work' || x.topic === 'business', extra: [] }));
    (D.connectors || []).forEach((c) => out.push({ id: 'cn:' + en.slug(c.w), kind: 'connector', conn: c, front: c.w, tag: 'connector · ' + (REG[c.reg] || 'neutral'), m: FN[c.fn] || c.fn, ex: c.ex, lvl: c.reg === 'f' ? 'B2' : 'B1', topic: 'connectors',
      office: true, extra: [c.g ? ['How', c.g] : null, c.note ? ['💡', c.note] : null] }));
    (D.confusing || []).forEach((c) => {
      const first = (c.q || [])[0];
      out.push({ id: 'cp:' + en.slug(c.a + ' ' + c.b), kind: 'pair', front: `${c.a} vs ${c.b}`, tag: 'confusing pair', m: en.strip(c.ra || ''), lvl: c.lvl || 'B1', topic: 'confusing pairs',
        ex: first ? first[0].replace(/_{2,}/, first[1] ? c.b : c.a) : '', office: false, extra: [c.rb ? ['and', en.strip(c.rb)] : null, c.tip ? ['💡', c.tip] : null] });
    });
    // de-duplicate ids, then the "should learn" order: level first, office-useful cards first inside each level
    const seen = {};
    DECK = out.filter((c) => (seen[c.id] ? false : (seen[c.id] = 1)))
      .map((c, i) => Object.assign(c, { n: i, extra: c.extra.filter(Boolean) }))
      .sort((a, b) => LV.indexOf(a.lvl) - LV.indexOf(b.lvl) || (b.office - a.office) || a.n - b.n);
    return DECK;
  };

  // ---------- state ----------
  const mc = {
    all() { return SD.store.get('en-mc', {}); },
    set(id, v) { const a = this.all(); a[id] = v; SD.store.set('en-mc', a); },
    clear(id) { const a = this.all(); delete a[id]; SD.store.set('en-mc', a); },
    known() { const a = this.all(); return deck().filter((c) => a[c.id] === 1).length; },
  };
  en.mc = mc;
  const opt = () => Object.assign({ kind: 'all', lvl: '', show: 'todo', view: 'study', dir: 'word', order: 'smart', auto: true }, SD.store.get('en-mc-opt', {}));
  const setOpt = (k, v) => { const o = opt(); o[k] = v; SD.store.set('en-mc-opt', o); };

  const inKind = (c, k) => k === 'all' || (k === 'office' ? c.office : c.kind === k);
  const filtered = (o, st) => deck().filter((c) => inKind(c, o.kind) && (!o.lvl || c.lvl === o.lvl) &&
    (o.show === 'all' || (o.show === 'todo' ? st[c.id] !== 1 : o.show === 'learning' ? st[c.id] === 0 : st[c.id] === 1)));

  const markKnown = (c) => { mc.set(c.id, 1); en.xp.add(1); };
  const markLearning = (c) => {
    mc.set(c.id, 0); en.xp.add(1);
    if (c.wordId && !en.srs.has(c.wordId)) { en.srs.add(c.wordId); en.pill(); }
  };

  // ---------- page ----------
  SD.pages.cards = (app) => {
    const o = opt(), st = mc.all(), D = deck();
    const known = D.filter((c) => st[c.id] === 1).length, learning = D.filter((c) => st[c.id] === 0).length;

    app.append(h('section', { class: 'hero' }, h('h1', null, '🧠 ', h('em', null, 'Memory cards')),
      h('p', { class: 'lead' }, `All ${D.length} things worth learning on this site — ${en.words.length} words, ${(en.data.phrasal || []).length} phrasal verbs, ${(en.data.idioms || []).length} idioms, ${(en.data.connectors || []).length} connectors and ${(en.data.confusing || []).length} confusing pairs — as flip cards, in the order you should learn them. No setup: just start.`)));

    // progress: overall bar + one bar per level
    const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
    const lvRows = LV.map((l) => { const all = D.filter((c) => c.lvl === l), k = all.filter((c) => st[c.id] === 1).length; return [l, k, all.length]; });
    app.append(en.section(`Your progress: ${known} of ${D.length} known · ${learning} still learning`, null,
      h('div', { class: 'card mc-prog' },
        h('div', { class: 'mc-bar big', title: `${pct(known, D.length)}% known` }, h('i', { class: 'k', style: { width: pct(known, D.length) + '%' } }), h('i', { class: 'l', style: { width: pct(learning, D.length) + '%' } })),
        h('div', { class: 'small muted', style: { margin: '6px 0 12px' } }, h('span', { class: 'mc-dot k' }), ' known  ', h('span', { class: 'mc-dot l' }), ' still learning  ', h('span', { class: 'mc-dot' }), ' not seen yet'),
        h('div', { class: 'mc-levels' }, lvRows.map(([l, k, n]) => h('div', { class: 'mc-lv' }, en.lvlChip(l),
          h('div', { class: 'mc-bar' }, h('i', { class: 'k', style: { width: pct(k, n) + '%' } })), h('span', { class: 'small muted mono' }, `${k}/${n}`)))))));

    // filters
    const reflow = (k, v) => { setOpt(k, v); SD.render(); };
    const chipRow = (label, list, cur, key) => h('div', { class: 'filters' }, h('span', { class: 'small muted' }, label),
      h('div', { class: 'chipset' }, list.map(([v, l]) => h('button', { class: 'fchip' + (v === cur ? ' on' : ''), type: 'button', onclick: () => reflow(key, v) }, l))));
    const count = (k) => D.filter((c) => inKind(c, k)).length;
    app.append(h('div', { class: 'card mc-filters' },
      chipRow('Deck:', Object.keys(KINDS).map((k) => [k, `${KINDS[k][0]} ${KINDS[k][1]} · ${count(k)}`]), o.kind, 'kind'),
      chipRow('Level:', [['', 'All levels'], ...LV.map((l) => [l, l])], o.lvl, 'lvl'),
      chipRow('Show:', [['todo', '🆕 Not known yet'], ['learning', '😕 Still learning'], ['known', '✅ Known'], ['all', 'All']], o.show, 'show'),
      h('div', { class: 'filters' },
        en.seg([['study', '🃏 One by one'], ['grid', '🔲 Card wall']], o.view, (v) => reflow('view', v)),
        en.seg([['word', '👀 Word → meaning'], ['meaning', '🧠 Meaning → word']], o.dir, (v) => reflow('dir', v)),
        en.seg([['smart', '🎯 Best order'], ['shuffle', '🎲 Shuffle']], o.order, (v) => reflow('order', v)),
        h('label', { class: 'switch' }, (() => { const i = h('input', { type: 'checkbox' }); i.checked = o.auto; i.addEventListener('change', () => setOpt('auto', i.checked)); return i; })(), h('span', { class: 'switch-track' }), '🔊 Auto-play'))));

    let list = filtered(o, st);
    if (o.order === 'shuffle') list = en.shuffle(list);
    const stage = h('div', { class: 'section' });
    app.append(stage);
    if (!list.length) {
      stage.append(h('div', { class: 'card quiz-done' }, h('div', { class: 'quiz-score' }, o.show === 'todo' ? '🎉' : '🗂️'),
        h('h2', null, o.show === 'todo' ? 'You know every card in this deck!' : 'No cards here yet'),
        h('p', null, o.show === 'todo' ? 'Pick another deck or level, or review the ones you are still learning.' : 'Change the filters above.'),
        o.show === 'todo' ? h('button', { class: 'btn primary', type: 'button', onclick: () => reflow('show', 'learning') }, '😕 Review “still learning”') : null));
      return;
    }
    if (o.view === 'grid') wall(stage, list, o); else study(stage, list, o);
  };

  // ---------- the card faces ----------
  const backFace = (c) => h('div', { class: 'fc-face back mc-back' },
    h('div', { class: 'mc-head' }, h('span', { class: 'fc-w mc-w' }, c.front), en.spk(c.front, { slow: true })),
    h('div', { class: 'mono muted small' }, c.tag, ' · ', c.lvl),
    h('div', { class: 'fc-m' }, c.m),
    en.hiLine && c.wordId ? en.hiLine(c.wordId) : null,
    en.connHiLine && c.conn ? en.connHiLine(c.conn) : null,
    en.phrasalHiLine && c.pv ? en.phrasalHiLine(c.pv) : null,
    en.idiomHiLine && c.idm ? en.idiomHiLine(c.idm) : null,
    c.ex ? h('div', { class: 'mc-ex' }, en.spk(c.ex), h('i', null, c.ex)) : null,
    c.extra.map(([k, v]) => h('div', { class: 'small mc-extra' }, h('b', null, k, ' '), v)));
  const frontFace = (c, dir) => dir === 'meaning'
    ? h('div', { class: 'fc-face' }, h('div', { class: 'fc-hint' }, 'What’s the ', c.kind === 'word' ? 'word' : c.kind === 'phrasal' ? 'phrasal verb' : c.kind === 'pair' ? 'pair' : c.kind, '?'), h('div', { class: 'fc-m' }, c.m),
      h('div', { class: 'small muted' }, `starts with “${c.front[0]}” · ${c.front.length} letters`), c.ex ? h('div', { class: 'small muted mc-gap' }, c.ex.replace(new RegExp(c.front.split(/[ /]/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), '_____')) : null, h('div', { class: 'fc-hint' }, 'tap / space to reveal'))
    : h('div', { class: 'fc-face' }, h('div', { class: 'fc-hint' }, KINDS[c.kind][0], ' Do you know it?'), h('div', { class: 'fc-w' }, c.front), en.spk(c.front, { slow: true }), h('div', { class: 'small muted' }, c.tag), h('div', { class: 'fc-hint' }, 'tap / space to reveal'));

  // ---------- one by one ----------
  function study(stage, list, o) {
    const queue = list.slice(0, 400);
    let i = 0, knew = 0, again = 0;
    const prog = h('div', { class: 'progress', style: { margin: '0 0 10px' } }, h('i'));
    const box = h('div', { class: 'fc-stage' });
    stage.append(h('div', { class: 'fc-stage' }, prog), box);
    let current = null;
    const keyH = (e) => {
      if (!current || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === ' ') { e.preventDefault(); current.flip(); }
      else if (e.key === 'ArrowLeft' || e.key === '1') current.grade(0);
      else if (e.key === 'ArrowRight' || e.key === '2') current.grade(1);
      else if (e.key.toLowerCase() === 's') en.say(current.c.front);
    };
    document.addEventListener('keydown', keyH);
    SD.onLeave(() => document.removeEventListener('keydown', keyH));

    const next = () => {
      prog.firstChild.style.width = (100 * i) / queue.length + '%';
      box.innerHTML = '';
      if (i >= queue.length) { done(); return; }
      const c = queue[i];
      const fc = h('div', { class: 'fc' }, h('div', { class: 'fc-inner' }, frontFace(c, o.dir), backFace(c)));
      const btns = h('div', { class: 'mc-grades', style: { visibility: 'hidden' } },
        h('button', { class: 'btn g-again', type: 'button', onclick: () => grade(0) }, '😕 Still learning', h('small', null, '← or 1 · comes back soon')),
        h('button', { class: 'btn g-good', type: 'button', onclick: () => grade(1) }, '✅ I know it', h('small', null, '→ or 2 · retire this card')));
      const flip = () => { if (fc.classList.contains('flipped')) return; fc.classList.add('flipped'); btns.style.visibility = 'visible'; if (o.auto) en.say(c.front); };
      const grade = (q) => {
        if (!fc.classList.contains('flipped')) { flip(); return; }
        if (q) { markKnown(c); knew++; } else {
          markLearning(c); again++;
          if (queue.indexOf(c, i + 1) < 0) queue.splice(Math.min(queue.length, i + 6), 0, c); // see it again in ~5 cards
        }
        i++; next();
      };
      current = { c, flip, grade };
      fc.addEventListener('click', flip);
      box.append(h('div', { class: 'small muted', style: { textAlign: 'center', marginBottom: '6px' } }, `${i + 1} / ${queue.length} · ${KINDS[c.kind][0]} ${c.topic} · ${c.lvl}`),
        fc, btns, h('p', { class: 'small muted', style: { textAlign: 'center' } }, 'Keys: space = flip · ← still learning · → I know it · S = say it'));
      if (o.auto && o.dir === 'word') SD.after(() => en.say(c.front), 250);
    };
    const done = () => {
      current = null;
      prog.firstChild.style.width = '100%';
      box.append(h('div', { class: 'card quiz-done' }, h('div', { class: 'quiz-score' }, '🎉'), h('h2', null, 'Deck finished!'),
        h('p', null, `${knew} known · ${again} marked “still learning”. Words you are still learning are now in your 🃏 Flashcards, so spaced repetition will bring them back at the right time.`),
        h('div', { class: 'w-row', style: { justifyContent: 'center' } }, h('button', { class: 'btn primary', type: 'button', onclick: SD.render }, '🔁 Next cards'), h('a', { class: 'btn', href: '#/review' }, '🃏 Flashcards'))));
    };
    next();
  }

  // ---------- card wall: many small flip cards at once ----------
  function wall(stage, list, o) {
    let shown = 0;
    const grid = h('div', { class: 'mc-wall' });
    const more = h('button', { class: 'btn', type: 'button', style: { display: 'block', margin: '14px auto 0' } });
    const tile = (c) => {
      const t = h('div', { class: 'mc-tile', 'data-s': String(mc.all()[c.id] ?? '') });
      const face = () => {
        t.innerHTML = '';
        const flipped = t.classList.contains('flipped');
        if (!flipped) t.append(h('div', { class: 'mc-t-top' }, h('span', null, KINDS[c.kind][0]), en.lvlChip(c.lvl)), h('div', { class: 'mc-t-w' }, o.dir === 'meaning' ? c.m : c.front), h('div', { class: 'small muted' }, 'tap to flip'));
        else t.append(...[h('div', { class: 'mc-t-top' }, h('b', null, c.front), en.spk(c.front)), h('div', { class: 'mc-t-m' }, c.m), c.ex ? h('div', { class: 'small mc-t-ex' }, c.ex) : null,
          h('div', { class: 'mc-t-btns' },
            h('button', { class: 'btn small-btn', type: 'button', title: 'Still learning', onclick: (e) => { e.stopPropagation(); markLearning(c); t.dataset.s = '0'; } }, '😕'),
            h('button', { class: 'btn small-btn', type: 'button', title: 'I know it', onclick: (e) => { e.stopPropagation(); markKnown(c); t.dataset.s = '1'; } }, '✅'))].filter((n) => n != null));
      };
      t.addEventListener('click', () => { t.classList.toggle('flipped'); if (t.classList.contains('flipped') && o.auto) en.say(c.front); face(); });
      face();
      return t;
    };
    const paint = () => {
      list.slice(shown, shown + 60).forEach((c) => grid.append(tile(c)));
      shown = Math.min(list.length, shown + 60);
      more.textContent = `Show more (${list.length - shown} left)`;
      more.style.display = shown < list.length ? 'block' : 'none';
    };
    more.addEventListener('click', paint);
    stage.append(h('p', { class: 'small muted' }, `${list.length} cards. Tap a card to see the meaning, then ✅ if you know it or 😕 if you are still learning it.`), grid, more);
    paint();
  }
})(window.SD);
