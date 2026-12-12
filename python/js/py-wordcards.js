// 🃏 Word cards: the glossary (SD.pyGlossary + SD.pyGlossaryHi) as spaced flashcards.
// State in py-gloss: { term: { box, due: 'YYYY-MM-DD', first: 'YYYY-MM-DD' } }, same 1/3/7/21/60-day gaps as rule cards.
(function (SD) {
  'use strict';
  const { h } = SD;
  const NEW_PER_DAY = 15;   // new words per day, so a beginner is not given 236 cards at once

  // cards for the chosen stages; terms without a lesson are always in. Order: due reviews (weakest first), then new words in lesson order.
  SD.pyGlossDeck = (stages) => {
    const state = SD.store.get('py-gloss', {}), t = SD.pyToday(), by = SD.pyById(), order = {};
    SD.pyOrdered().forEach((l, i) => { order[l.id] = i; });
    const cards = (SD.pyGlossary || []).map(([term, def, lesson]) => ({ term, def, l: by[lesson], hi: (SD.pyGlossaryHi || {})[term], state: state[term] || {} }))
      .filter((c) => !c.l || stages.includes(c.l.stage))
      .map((c) => ({ ...c, due: !c.state.due || c.state.due <= t }));
    const rank = (c) => (c.state.due ? [0, c.state.box, c.state.due] : [1, c.l ? order[c.l.id] : 999, c.term.toLowerCase()]);
    cards.sort((a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; });
    const newToday = Object.values(state).filter((s) => s.first === t).length;
    return { cards, newToday, newLeft: Math.max(0, NEW_PER_DAY - newToday) };
  };
  SD.pyGlossGrade = (term, g) => {
    const state = SD.store.get('py-gloss', {}), s = state[term] || {}, b = SD.pyNextBox(s, g);
    state[term] = { box: b, due: SD.pyAddDays(SD.pyGaps[b]), first: s.first || SD.pyToday() };
    SD.store.set('py-gloss', state);
  };
  const when = (n) => (n === 1 ? 'tomorrow' : `in ${n} days`);

  // draws one card into box; `stages` = the practice page's stage filter
  SD.pyWordCards = (box, stages) => {
    let extra = 0;   // "learn more anyway" raises today's new-word limit
    let mode = SD.store.get('py-wc-mode', 'flip'), lastTerm = null;
    const top = () => h('div', { class: 'py-wc-top' },
      SD.kit.pills([['flip', '🔄 Flip cards'], ['type', '⌨️ Type the word']], mode, (v) => { mode = v; SD.store.set('py-wc-mode', v); draw(); }),
      mode === 'type' ? SD.kit.toggle('Hindi meaning only', (v) => { SD.store.set('py-wc-hionly', v); draw(); }, SD.store.get('py-wc-hionly', false)) : null);
    function draw(forceTerm) {
      if (mode === 'type') { typeOne(); return; }
      box.innerHTML = '';
      const { cards, newToday, newLeft } = SD.pyGlossDeck(stages);
      const reviews = cards.filter((c) => c.state.due && c.due), fresh = cards.filter((c) => !c.state.due);
      const n = { new: 0, weak: 0, learning: 0, strong: 0 };
      cards.forEach((c) => n[SD.pyRuleLevel(c.state)]++);
      const head = h('div', null, top(),
        h('div', { class: 'muted small' }, `🃏 ${cards.length} words · ${reviews.length} to review · ${fresh.length} new (${newToday} started today) · ${n.strong} strong`),
        h('div', { class: 'py-deck-bar', title: SD.pyRuleLevels.map(([k]) => `${n[k]} ${k}`).join(' · ') }, SD.pyRuleLevels.filter(([k]) => n[k]).map(([k]) => h('i', { class: 'lv-' + k, style: { flex: n[k] } }))));
      const c = forceTerm ? cards.find((x) => x.term === forceTerm) : reviews[0] || (newLeft + extra > 0 ? fresh[0] : null);
      if (!c) {
        box.append(head, h('div', { class: 'prompt' }, fresh.length ? `🎉 Done for today: ${newToday} new word${newToday === 1 ? '' : 's'} and every review.` : '🎉 All caught up!'),
          h('p', { class: 'muted' }, fresh.length ? 'New words come in small groups so they stick. Come back tomorrow, or:' : 'Reviewed words come back just before you would forget them.'),
          h('div', { class: 'recall-actions' },
            fresh.length ? h('button', { class: 'btn primary', type: 'button', onclick: () => { extra += 5; draw(); } }, '➕ 5 more new words') : null,
            h('button', { class: 'btn', type: 'button', onclick: () => draw(cards[Math.floor(Math.random() * cards.length)].term) }, 'Practise one anyway ↻'),
            h('a', { class: 'btn', href: '#/glossary' }, '📖 Glossary')));
        return;
      }
      const back = h('div', { class: 'py-wc-back', hidden: true },
        h('p', { class: 'py-wc-def', html: c.def }),
        c.hi ? h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + c.hi }) : null,
        c.l ? h('p', { class: 'small' }, '→ ', h('a', { href: '#/learn/' + c.l.id }, c.l.e, ' ', c.l.title)) : null);
      const actions = h('div', { class: 'recall-actions' });
      const grade = (g) => { if (!c.state.due) extra = Math.max(0, extra - 1); SD.pyGlossGrade(c.term, g); draw(); };
      actions.append(h('button', { class: 'btn primary', type: 'button', onclick: () => {
        back.hidden = false; actions.innerHTML = '';
        [['😅 Forgot', 0, 'bad'], ['🙂 Almost', 1, ''], ['😎 Knew it', 2, 'good']].forEach(([t, g, cls]) =>
          actions.append(h('button', { class: 'btn big ' + cls, type: 'button', onclick: () => grade(g) }, t, h('span', { class: 'muted small' }, ' · ' + when(SD.pyGaps[SD.pyNextBox(c.state, g)])))));
      } }, 'Flip the card ↻'));
      box.append(head,
        h('div', { class: 'kind' }, c.state.due ? '🔁 Review' : '✨ New word', c.l ? [' · ', SD.pyStages[c.l.stage].emoji, ' ', c.l.title] : ''),
        h('div', { class: 'prompt py-wc-term' }, c.term),
        h('p', { class: 'muted small' }, 'What does it mean? Say it in your own words (English or Hindi), then flip.'), back, actions);
    }
    // ⌨️ Type the word: read the meaning (the word is blanked), type the term. Only words you have met in flip mode.
    function typeOne() {
      box.innerHTML = '';
      const { cards } = SD.pyGlossDeck(stages);
      const met = cards.filter((c) => c.state.due), due = met.filter((c) => c.due && c.term !== lastTerm);
      const head = h('div', null, top(), h('div', { class: 'muted small' }, `⌨️ ${met.length} word${met.length === 1 ? '' : 's'} you have met · ${met.filter((c) => c.due).length} due today`));
      if (met.length < 3) {
        box.append(head, h('div', { class: 'prompt' }, 'Meet a few words first.'),
          h('p', { class: 'muted' }, 'Typing a word is harder than recognising it, so this mode uses only words you have already seen with 🔄 Flip cards. Learn at least 3 there, then come back.'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => { mode = 'flip'; SD.store.set('py-wc-mode', 'flip'); draw(); } }, '🔄 Go to Flip cards'));
        return;
      }
      const pool = met.filter((c) => c.term !== lastTerm);
      const c = due[0] || pool[Math.floor(Math.random() * pool.length)];
      lastTerm = c.term;
      const { parts, either } = SD.pyWordParts(c.term), pair = parts.length > 1 && !either;
      const hiOnly = SD.store.get('py-wc-hionly', false) && c.hi;
      let hinted = false, done = false;
      const input = h('input', { class: 'py-wt-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: pair ? 'two words, like:  one / two' : 'type the Python word' });
      const hintBox = h('div', { class: 'muted small' }), result = h('div');
      const check = (giveUp) => {
        if (done) return;
        const res = giveUp ? 'wrong' : SD.pyWordCheck(c.term, input.value);
        if (res === 'wrong' && !giveUp && !input.value.trim()) { input.focus(); return; }
        done = true; input.disabled = true; actions.innerHTML = '';
        // graded only when the card is due; extra practice can only send a forgotten word back to tomorrow
        const g = { right: 2, typo: 2, half: 1, wrong: 0 }[res];
        if (c.due) SD.pyGlossGrade(c.term, hinted ? Math.min(g, 1) : g); else if (g === 0) SD.pyGlossGrade(c.term, 0);
        const head2 = { right: '✅ Right!', typo: '✅ Nearly — check the spelling:', half: '🟡 Half right. The full answer:', wrong: giveUp ? '👀 The answer:' : '❌ Not this time. The answer:' }[res];
        result.append(h('p', { class: 'py-wt-res ' + res }, h('b', null, head2), ' ', h('code', null, c.term)),
          h('p', { class: 'py-wc-def', html: c.def }), c.hi ? h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + c.hi }) : null,
          c.l ? h('p', { class: 'small' }, '→ ', h('a', { href: '#/learn/' + c.l.id }, c.l.e, ' ', c.l.title)) : null,
          h('div', { class: 'recall-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: typeOne }, 'Next word →')));
        result.querySelector('.btn.primary').focus();
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(false); } });
      const actions = h('div', { class: 'recall-actions' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => check(false) }, 'Check ✓'),
        h('button', { class: 'btn', type: 'button', onclick: () => { hinted = true; hintBox.textContent = '💡 ' + SD.pyWordHint(c.term) + '  (a hint makes it count as “Almost”)'; input.focus(); } }, '💡 Hint'),
        h('button', { class: 'btn', type: 'button', onclick: () => check(true) }, 'Show the answer'));
      box.append(head,
        h('div', { class: 'kind' }, c.due ? '🔁 Due today' : '🎲 Extra practice', c.l ? [' · ', SD.pyStages[c.l.stage].emoji, ' ', c.l.title] : ''),
        h('p', { class: 'muted small' }, pair ? 'Which two Python words does this describe?' : 'Which Python word does this describe?'),
        hiOnly ? h('div', { class: 'py-rem-hi py-wt-meaning', lang: 'hi', html: '🇮🇳 ' + SD.pyWordBlank(c.term, c.hi) })
          : h('div', { class: 'py-wt-meaning' }, h('p', { html: SD.pyWordBlank(c.term, c.def) }), c.hi ? h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + SD.pyWordBlank(c.term, c.hi) }) : null),
        input, hintBox, actions, result);
      input.focus();
    }
    draw();
  };
})(window.SD);
