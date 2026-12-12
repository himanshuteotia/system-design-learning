// Memory cards page: flip cards with spaced repetition (Leitner boxes), a browse/print grid and a name-it quiz.
(function (SD) {
  'use strict';
  const h = SD.h;
  const DAY = 86400000;
  // Box n comes back after BOX_DAYS[n] days. Box 4+ counts as mastered.
  const BOX_DAYS = [0, 1, 3, 7, 16, 35];
  const BOX_NAMES = ['Learning', '1 day', '3 days', '1 week', '2 weeks', '5 weeks'];

  const state = () => SD.store.get('cards', {});
  const saveState = (s) => SD.store.set('cards', s);
  const offDecks = () => new Set(SD.store.get('cards-off', []));

  function grade(id, how) {
    const s = state();
    const st = s[id] || { b: 0 };
    if (how === 'forgot') st.b = 0;
    else if (how === 'almost') st.b = Math.max(1, st.b - 1);
    else st.b = Math.min(BOX_DAYS.length - 1, st.b + 1);
    st.due = Date.now() + BOX_DAYS[st.b] * DAY;
    st.n = (st.n || 0) + 1;
    s[id] = st;
    saveState(s);
    return st;
  }

  function pool() {
    const off = offDecks();
    return SD.memoryCards.filter((c) => !off.has(c.deck));
  }

  // ---------- shared pieces ----------
  function deckFilter(onChange) {
    const wrap = h('div', { class: 'cat-filter mc-decks' });
    const all = Object.keys(SD.cardDecks);
    Object.entries(SD.cardDecks).forEach(([k, v]) => {
      const n = SD.memoryCards.filter((c) => c.deck === k).length;
      const b = h('button', { type: 'button', 'data-deck': k, class: offDecks().has(k) ? 'off' : '', onclick: () => {
        const off = offDecks();
        off.has(k) ? off.delete(k) : off.add(k);
        if (off.size === all.length) off.delete(k);
        SD.store.set('cards-off', [...off]);
        wrap.querySelectorAll('button').forEach((x) => x.classList.toggle('off', off.has(x.dataset.deck)));
        onChange();
      } }, h('span', { class: 'mc-dot' }), `${v.emoji} ${v.name}`, h('span', { class: 'mc-n' }, n));
      wrap.append(b);
    });
    const only = (show) => () => {
      SD.store.set('cards-off', show ? [] : all.slice(1));
      wrap.querySelectorAll('button[data-deck]').forEach((x) => x.classList.toggle('off', !show && x.dataset.deck !== all[0]));
      onChange();
    };
    wrap.append(h('button', { type: 'button', class: 'mc-all', onclick: only(true) }, 'All decks'));
    return wrap;
  }

  function face(card, side) {
    const deck = SD.cardDecks[card.deck];
    if (side === 'front') {
      return h('div', { class: 'mc-face mc-front' },
        h('div', { class: 'mc-tag' }, deck.emoji, ' ', deck.name),
        h('div', { class: 'mc-emoji' }, card.emoji),
        h('div', { class: 'mc-term' }, card.term),
        card.full ? h('div', { class: 'mc-full' }, card.full) : null,
        h('div', { class: 'mc-tap muted small' }, 'Say what it means out loud, then flip ↻'));
    }
    if (side === 'front-reverse') {
      return h('div', { class: 'mc-face mc-front' },
        h('div', { class: 'mc-tag' }, deck.emoji, ' ', deck.name, ' · name the term'),
        h('div', { class: 'mc-def big' }, card.def),
        h('div', { class: 'mc-pic' }, '🖼️ ', card.pic),
        h('div', { class: 'mc-tap muted small' }, 'Which term is this? Then flip ↻'));
    }
    return h('div', { class: 'mc-face mc-back' },
      h('div', { class: 'mc-back-head' }, h('span', { class: 'mc-emoji sm' }, card.emoji), h('b', null, card.term), card.full ? h('span', { class: 'muted small' }, ' · ', card.full) : null),
      h('div', { class: 'mc-def' }, card.def),
      h('div', { class: 'mc-hook' }, h('span', { class: 'mc-label' }, '🧠 Remember it'), card.hook),
      h('div', { class: 'mc-row' }, h('span', { class: 'mc-label' }, '🖼️ Picture it'), card.pic),
      h('div', { class: 'mc-row' }, h('span', { class: 'mc-label' }, '💬 Example'), card.ex),
      card.vs ? h('div', { class: 'mc-row mc-vs' }, h('span', { class: 'mc-label' }, '⚠️ Don’t mix up'), card.vs) : null,
      card.link ? h('a', { class: 'mc-link', href: card.link.href, onclick: (e) => e.stopPropagation() }, card.link.label, ' →') : null);
  }

  function flipCard(card, reverse) {
    const el = h('div', { class: 'mc-flip', 'data-deck': card.deck, tabindex: '0', role: 'button', 'aria-label': 'Flip card' },
      h('div', { class: 'mc-inner' }, face(card, reverse ? 'front-reverse' : 'front'), face(card, 'back')));
    el.addEventListener('click', () => el.classList.toggle('flipped'));
    return el;
  }

  function boxDots(st) {
    const b = st ? st.b : -1;
    return h('span', { class: 'mc-dots', title: st ? `Box ${b + 1} of ${BOX_DAYS.length}` : 'New' },
      BOX_DAYS.map((_, i) => h('i', { class: i <= b ? 'on' : '' })));
  }

  // ---------- page ----------
  SD.pages.cards = (app, mode) => {
    mode = ['study', 'browse', 'quiz'].includes(mode) ? mode : 'study';
    const total = SD.memoryCards.length;
    app.append(h('div', { class: 'page-head', style: { textAlign: 'center' } },
      h('h1', null, '🃏 Memory cards'),
      h('p', { class: 'lead', style: { margin: '0 auto' } }, `${total} system design terms. Each card has a meaning, a memory hook, a picture, an example and the term people mix it up with. Cards you know come back less often; the ones you miss come back soon.`)),
      h('div', { class: 'mc-tabs' },
        [['study', '🔁 Study'], ['browse', '🗂️ Browse all'], ['quiz', '🎯 Quiz']].map(([k, label]) =>
          h('a', { href: '#/cards/' + k, class: 'pill-btn' + (k === mode ? ' on' : '') }, label))));
    if (mode === 'study') study(app);
    else if (mode === 'browse') browse(app);
    else quiz(app);
  };

  // ---------- Study: spaced repetition ----------
  function study(app) {
    let reverse = SD.store.get('cards-reverse', false);
    let queue = [], current = null, ahead = false, done = 0;
    const stage = h('div', { class: 'mc-stage' });
    const actions = h('div', { class: 'mc-actions' });
    const info = h('div', { class: 'mc-info muted small' });
    const chart = h('div', { class: 'card section' });
    const revBtn = h('button', { type: 'button', class: 'btn', onclick: () => { reverse = !reverse; SD.store.set('cards-reverse', reverse); revBtn.textContent = label(); show(); } });
    const label = () => (reverse ? '🔄 Showing meaning first' : '🔄 Showing term first');
    revBtn.textContent = label();

    app.append(deckFilter(() => { build(); next(); }),
      h('div', { class: 'mc-toolbar' }, revBtn, h('span', { class: 'muted small' }, 'Keys: Space flip · 1 forgot · 2 almost · 3 knew it')),
      stage, actions, info, chart);

    function build() {
      const s = state(), now = Date.now();
      const p = pool();
      const due = p.filter((c) => s[c.id] && s[c.id].due <= now).sort((a, b) => s[a.id].b - s[b.id].b || s[a.id].due - s[b.id].due);
      const fresh = p.filter((c) => !s[c.id]);
      queue = ahead
        ? p.filter((c) => s[c.id] && s[c.id].due > now).sort((a, b) => s[a.id].due - s[b.id].due)
        : [...due, ...fresh];
    }
    function next() {
      current = queue.shift() || null;
      show();
      renderChart();
    }
    function show() {
      stage.innerHTML = ''; actions.innerHTML = '';
      if (!current) {
        const s = state();
        const later = pool().filter((c) => s[c.id]).map((c) => s[c.id].due).sort((a, b) => a - b)[0];
        stage.append(h('div', { class: 'card mc-empty' },
          h('div', { style: { fontSize: '2.4rem' } }, '🎉'),
          h('h2', null, 'All caught up'),
          h('p', { class: 'muted' }, later ? `Next card is due ${when(later)}. Coming back tomorrow beats cramming today.` : 'Nothing left in these decks.'),
          later ? h('button', { class: 'btn primary', type: 'button', onclick: () => { ahead = true; build(); next(); } }, 'Study ahead anyway') : null));
        info.textContent = done ? `${done} cards reviewed this session.` : '';
        return;
      }
      const card = flipCard(current, reverse);
      stage.append(card);
      const st = state()[current.id];
      info.innerHTML = '';
      info.append(boxDots(st), ' ', st ? `Box ${st.b + 1} · seen ${st.n || 0}×` : 'New card', ` · ${queue.length} more in this session`);
      const flipBtn = h('button', { class: 'btn primary big', type: 'button', onclick: () => { card.classList.add('flipped'); grades(); } }, 'Flip ↻');
      actions.append(flipBtn);
      card.addEventListener('click', () => { if (card.classList.contains('flipped')) grades(); });
      function grades() {
        actions.innerHTML = '';
        actions.append(
          h('button', { class: 'btn big bad', type: 'button', onclick: () => rate('forgot') }, '😅 Forgot'),
          h('button', { class: 'btn big', type: 'button', onclick: () => rate('almost') }, '🤔 Almost'),
          h('button', { class: 'btn big good', type: 'button', onclick: () => rate('knew') }, '😎 Knew it'));
      }
    }
    function rate(how) {
      const st = grade(current.id, how);
      done++;
      // A forgotten card comes back a few cards later in the same session.
      if (st.b === 0) queue.splice(Math.min(3, queue.length), 0, current);
      next();
    }
    function renderChart() {
      const s = state(), p = pool();
      const counts = [p.filter((c) => !s[c.id]).length, ...BOX_DAYS.map((_, i) => p.filter((c) => s[c.id] && s[c.id].b === i).length)];
      const max = Math.max(1, ...counts);
      const names = ['New', ...BOX_NAMES];
      const mastered = p.filter((c) => s[c.id] && s[c.id].b >= 4).length;
      chart.innerHTML = '';
      chart.append(
        h('div', { class: 'section-title' }, '📊 Where your cards are'),
        h('p', { class: 'muted small', style: { marginTop: 0 } }, `Every “knew it” moves a card one box right, so it waits longer before coming back. “Forgot” sends it back to Learning. ${mastered} of ${p.length} mastered (2+ weeks).`),
        h('div', { class: 'mc-bars' }, counts.map((n, i) => h('div', { class: 'mc-bar' + (i === 0 ? ' new' : i >= 5 ? ' gold' : '') },
          h('span', { class: 'mc-bar-n' }, n),
          h('i', { style: { height: Math.max(3, (n / max) * 120) + 'px' } }),
          h('span', { class: 'mc-bar-l' }, names[i])))),
        h('div', { class: 'section-title', style: { marginTop: '18px' } }, '🗂️ By deck'),
        h('div', { class: 'mc-deckprog' }, Object.entries(SD.cardDecks).map(([k, v]) => {
          const cs = SD.memoryCards.filter((c) => c.deck === k);
          const seen = cs.filter((c) => s[c.id]).length;
          const good = cs.filter((c) => s[c.id] && s[c.id].b >= 2).length;
          return h('div', { class: 'mc-dp', 'data-deck': k },
            h('span', null, v.emoji, ' ', v.name),
            h('div', { class: 'mc-dp-bar' }, h('i', { class: 'seen', style: { width: (seen / cs.length) * 100 + '%' } }), h('i', { class: 'good', style: { width: (good / cs.length) * 100 + '%' } })),
            h('span', { class: 'muted small' }, `${good}/${cs.length}`));
        })));
    }
    const onKey = (e) => {
      if (e.target.closest('input, select, textarea')) return;
      if (e.key === ' ' || e.key === 'Enter') { const b = actions.querySelector('.btn.primary'); if (b) { e.preventDefault(); b.click(); } }
      const map = { 1: '.btn.bad', 2: '.btn:not(.bad):not(.good):not(.primary)', 3: '.btn.good' };
      if (map[e.key]) { const b = actions.querySelector(map[e.key]); if (b) b.click(); }
    };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => document.removeEventListener('keydown', onKey));
    build();
    next();
  }

  function when(ts) {
    const d = Math.round((ts - Date.now()) / DAY);
    if (d <= 0) return 'later today';
    return d === 1 ? 'tomorrow' : `in ${d} days`;
  }

  // ---------- Browse: every card, searchable, printable ----------
  function browse(app) {
    const search = h('input', { type: 'search', class: 'mc-search', placeholder: 'Search terms, hooks, examples…', oninput: () => render() });
    const grid = h('div', { class: 'mc-grid' });
    const count = h('span', { class: 'muted small' });
    app.append(deckFilter(() => render()),
      h('div', { class: 'mc-toolbar' }, search, count,
        h('button', { type: 'button', class: 'btn', onclick: () => grid.querySelectorAll('.mc-flip').forEach((c) => c.classList.add('flipped')) }, 'Flip all'),
        h('button', { type: 'button', class: 'btn', onclick: () => grid.querySelectorAll('.mc-flip').forEach((c) => c.classList.remove('flipped')) }, 'Reset'),
        h('button', { type: 'button', class: 'btn', onclick: () => window.print() }, '🖨️ Print cards')),
      grid);
    function render() {
      const q = search.value.trim().toLowerCase();
      const s = state();
      const list = pool().filter((c) => !q || [c.term, c.full, c.def, c.hook, c.ex, c.pic].join(' ').toLowerCase().includes(q));
      count.textContent = `${list.length} cards`;
      grid.innerHTML = '';
      let deck = null;
      list.forEach((c) => {
        if (c.deck !== deck) {
          deck = c.deck;
          grid.append(h('h2', { class: 'mc-grid-head', 'data-deck': deck }, SD.cardDecks[deck].emoji, ' ', SD.cardDecks[deck].name));
        }
        const card = flipCard(c, false);
        card.querySelector('.mc-front').append(boxDots(s[c.id]));
        grid.append(card);
      });
      if (!list.length) grid.append(h('p', { class: 'muted' }, 'No card matches that search.'));
    }
    render();
  }

  // ---------- Quiz: read the meaning, pick the term ----------
  // Blank out the term's own words so the prompt doesn't give the answer away.
  function mask(text, card) {
    const words = (card.term + ' ' + card.full).split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 3 && !/^(and|the|for|per|time)$/i.test(w));
    // Match on a 6-letter stem so “Serialize” is hidden for “Serialization”.
    return words.reduce((t, w) => t.replace(new RegExp('\\b' + w.slice(0, 6) + '\\w*', 'gi'), '▢▢▢'), text);
  }

  function quiz(app) {
    let score = 0, asked = 0, streak = 0, last = null;
    const box = h('div', { class: 'card mc-quiz' });
    const meta = h('div', { class: 'mc-info muted small' });
    app.append(deckFilter(() => ask()), box, meta);

    function pick(list, n, not) {
      const out = [], copy = list.filter((x) => !not.includes(x));
      while (out.length < n && copy.length) out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
      return out;
    }
    function ask() {
      const p = pool();
      const s = state();
      // Weak and unseen cards are twice as likely to be asked.
      const weighted = p.flatMap((c) => (!s[c.id] || s[c.id].b < 2 ? [c, c] : [c])).filter((c) => c !== last);
      const card = weighted[Math.floor(Math.random() * weighted.length)];
      last = card;
      const sameDeck = SD.memoryCards.filter((c) => c.deck === card.deck);
      const wrong = pick(sameDeck.length >= 4 ? sameDeck : SD.memoryCards, 3, [card]);
      const options = pick([card, ...wrong], 4, []);
      const useHook = Math.random() < 0.35;
      box.innerHTML = '';
      box.append(
        h('div', { class: 'mc-tag', 'data-deck': card.deck }, SD.cardDecks[card.deck].emoji, ' ', SD.cardDecks[card.deck].name, useHook ? ' · which term does this hook belong to?' : ' · which term is this?'),
        h('div', { class: 'mc-q' }, useHook ? '🧠 ' + mask(card.hook, card) : mask(card.def, card)),
        h('div', { class: 'mc-opts' }, options.map((o, i) => h('button', { type: 'button', class: 'btn big mc-opt', onclick: (e) => answer(o, e.currentTarget) }, h('span', { class: 'mc-key' }, i + 1), o.emoji, ' ', o.term))));
      function answer(o, btn) {
        if (box.classList.contains('answered')) return;
        box.classList.add('answered');
        const ok = o === card;
        asked++; if (ok) { score++; streak++; } else streak = 0;
        grade(card.id, ok ? 'knew' : 'forgot');
        box.querySelectorAll('.mc-opt').forEach((b, i) => { if (options[i] === card) b.classList.add('right'); });
        if (!ok) btn.classList.add('wrong');
        box.append(h('div', { class: 'mc-explain' },
          h('b', null, ok ? '✅ Right! ' : '❌ It’s ', ok ? '' : card.term + '. '),
          h('div', { class: 'mc-hook' }, h('span', { class: 'mc-label' }, '🧠 Remember it'), card.hook),
          card.vs ? h('div', { class: 'mc-row mc-vs' }, h('span', { class: 'mc-label' }, '⚠️ Don’t mix up'), card.vs) : null,
          h('button', { class: 'btn primary', type: 'button', onclick: () => { box.classList.remove('answered'); ask(); } }, 'Next →')));
        meta.textContent = `Score ${score}/${asked}` + (streak >= 3 ? ` · 🔥 ${streak} in a row` : '');
      }
    }
    const onKey = (e) => {
      if (e.target.closest('input, select, textarea')) return;
      const n = +e.key;
      if (n >= 1 && n <= 4) { const b = box.querySelectorAll('.mc-opt')[n - 1]; if (b) b.click(); }
      if (e.key === 'Enter' || e.key === ' ') { const b = box.querySelector('.mc-explain .btn'); if (b) { e.preventDefault(); b.click(); } }
    };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => document.removeEventListener('keydown', onKey));
    ask();
  }
})(window.SD);
