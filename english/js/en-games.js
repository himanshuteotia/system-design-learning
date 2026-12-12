// Games: memory match, spelling bee, synonym sprint, meaning quiz, gap fill, phrasal match, idiom guess,
// confusing-words duel, irregular-verb race, sentence scramble, word guess (hangman), dictation.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  const G = (en.games = {});

  // pool of words for the chosen level filter
  en.gameLevels = () => SD.store.get('en-game-lvls', ['A2', 'B1', 'B2']);
  const pool = (need) => {
    const lv = en.gameLevels();
    let p = en.words.filter((w) => lv.includes(w.lvl) && (!need || need(w)));
    if (p.length < 12) p = en.words.filter((w) => !need || need(w));
    return p;
  };
  const short = (m) => (m.length > 60 ? m.slice(0, 58).replace(/\s+\S*$/, '') + '…' : m);
  const finish = (root, kind, score, total, again, extra) => {
    en.stat(kind, score, total);
    en.mark('game');
    en.xp.add(Math.max(2, score * 2));
    const pct = total ? Math.round(100 * score / total) : 0;
    root.append(h('div', { class: 'card quiz-done' }, h('div', { class: 'quiz-score' }, `${score} / ${total}`),
      h('p', null, pct === 100 ? '🏆 Perfect!' : pct >= 70 ? '👍 Great job!' : '📚 Keep going — every round helps.'), extra || null,
      h('div', { class: 'w-row', style: { justifyContent: 'center' } }, h('button', { class: 'btn primary', type: 'button', onclick: again }, 'Play again ↺'), h('a', { class: 'btn', href: '#/games' }, 'All games'))));
  };
  // a timed bar; returns { stop }
  const timer = (bar, secs, onEnd) => {
    const t0 = Date.now();
    const id = SD.every(() => {
      const left = secs - (Date.now() - t0) / 1000;
      bar.firstChild.style.width = Math.max(0, 100 * left / secs) + '%';
      bar.classList.toggle('low', left < 10);
      if (left <= 0) { clearInterval(id); onEnd(); }
    }, 250);
    return { stop: () => clearInterval(id) };
  };
  // generic multiple-choice rounds
  const mcqRounds = (root, kind, rounds, opts = {}) => {
    let i = 0, score = 0, tm = null, over = false;
    const top = h('div', { class: 'game-top' });
    const stage = h('div', { class: 'card' });
    root.append(top, stage);
    const status = h('span', { class: 'small muted' });
    top.append(status);
    if (opts.secs) {
      const bar = h('div', { class: 'timer-bar' }, h('i'));
      top.append(bar);
      tm = timer(bar, opts.secs, () => end());
    }
    const end = () => { if (over) return; over = true; if (tm) tm.stop(); stage.remove(); top.remove(); finish(root, kind, score, opts.secs ? i : rounds.length, opts.again); };
    const show = () => {
      if (over) return;
      if (i >= rounds.length) { end(); return; }
      const r = rounds[i];
      status.textContent = opts.secs ? `score ${score}` : `Round ${i + 1} / ${rounds.length} · score ${score}`;
      stage.innerHTML = '';
      const msg = h('div', { class: 'prac-why' });
      let done = false;
      const btns = r.o.map((o, k) => h('button', { class: 'quiz-opt', type: 'button', html: o, onclick: () => {
        if (done) return; done = true;
        const ok = k === r.a;
        if (ok) score++;
        btns.forEach((b, j) => { b.classList.toggle('right', j === r.a); b.classList.toggle('wrong', j === k && !ok); b.disabled = true; });
        if (r.say) en.say(r.say);
        if (opts.secs) { setTimeout(() => { i++; show(); }, ok ? 350 : 1100); return; }
        msg.className = 'prac-why ' + (ok ? 'good' : 'bad');
        msg.append(h('span', { html: (ok ? '✅ ' : '❌ ') + (r.why || '') }), h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, i === rounds.length - 1 ? 'Finish' : 'Next →'));
      } }));
      stage.append(...[r.head ? r.head : null, h('div', { class: 'big-prompt', html: r.q }), h('div', { class: 'quiz-opts' }, btns), msg].filter((n) => n != null));
    };
    show();
  };

  // ---------------- 1. Memory match ----------------
  G.memory = { e: '🧠', name: 'Memory match', desc: 'Flip cards and match each word to its meaning.', run(root) {
    const words = en.pick(pool(), 6);
    const cards = en.shuffle(words.flatMap((w, k) => [{ k, t: w.w, word: true }, { k, t: short(w.m) }]));
    let open = [], got = 0, moves = 0;
    const status = h('div', { class: 'small muted', style: { marginBottom: '8px' } }, 'Find the 6 pairs.');
    const grid = h('div', { class: 'mem-grid' });
    const els = cards.map((c) => {
      const b = h('button', { class: 'mem', type: 'button' }, c.t);
      b.addEventListener('click', () => {
        if (b.classList.contains('open') || b.classList.contains('got') || open.length === 2) return;
        b.classList.add('open'); open.push([b, c]);
        if (c.word) en.say(c.t);
        if (open.length === 2) {
          moves++;
          const [[b1, c1], [b2, c2]] = open;
          if (c1.k === c2.k && c1.word !== c2.word) {
            [b1, b2].forEach((x) => { x.classList.add('got'); }); open = []; got++;
            if (got === words.length) { status.textContent = ''; finish(root, 'memory', Math.max(0, 12 - (moves - 6)), 12, () => { root.innerHTML = ''; G.memory.run(root); }, h('p', { class: 'muted' }, `${moves} moves`)); }
          } else { [b1, b2].forEach((x) => x.classList.add('bad')); setTimeout(() => { [b1, b2].forEach((x) => x.classList.remove('open', 'bad')); open = []; }, 900); }
          status.textContent = `${got} / 6 pairs · ${moves} moves`;
        }
      });
      return b;
    });
    grid.append(...els);
    root.append(h('div', { class: 'card' }, status, grid));
  } };

  // ---------------- 2. Spelling bee ----------------
  G.spell = { e: '🐝', name: 'Spelling bee', desc: 'Hear a word, type it correctly. The meaning is your clue.', run(root) {
    const words = en.pick(pool((w) => /^[a-z]+$/i.test(w.w) && w.w.length >= 4), 10);
    let i = 0, score = 0;
    const box = h('div', { class: 'card', style: { textAlign: 'center' } });
    root.append(box);
    const show = () => {
      if (i >= words.length) { box.remove(); finish(root, 'spell', score, words.length, () => { root.innerHTML = ''; G.spell.run(root); }); return; }
      const w = words[i];
      box.innerHTML = '';
      const inp = h('input', { class: 'fill-in', style: { width: '14em', fontSize: '1.3rem' }, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
      const letters = h('div', { class: 'letters' });
      const msg = h('div');
      let done = false;
      const check = () => {
        if (done || !inp.value.trim()) return; done = true;
        const ok = inp.value.trim().toLowerCase() === w.w.toLowerCase();
        if (ok) score++;
        letters.innerHTML = '';
        const typed = inp.value.trim().toLowerCase();
        w.w.split('').forEach((ch, k) => letters.append(h('span', { class: typed[k] === ch.toLowerCase() ? 'ok' : 'no' }, ch)));
        inp.disabled = true;
        msg.className = 'prac-why ' + (ok ? 'good' : 'bad');
        msg.append(h('span', { html: (ok ? '✅ Correct!' : `❌ It’s spelled <b>${w.w}</b>.`) + ` <span class="muted">${w.ipa || ''}</span>` }), h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; show(); } }, 'Next →'));
        setTimeout(() => msg.querySelector('.btn').focus(), 30);
      };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
      box.append(h('div', { class: 'small muted' }, `Word ${i + 1} / ${words.length} · score ${score}`),
        h('div', { class: 'w-row', style: { justifyContent: 'center', margin: '14px 0' } }, h('button', { class: 'spk big', type: 'button', onclick: () => en.say(w.w, { rate: 0.8 }) }, '🔊'), h('button', { class: 'btn', type: 'button', onclick: () => en.say(w.ex) }, '🗣️ In a sentence')),
        h('p', { class: 'muted' }, '💡 ', w.m, ` (${w.pos})`), inp, letters, h('div', null, h('button', { class: 'btn primary', type: 'button', onclick: check }, 'Check')), msg);
      setTimeout(() => { en.say(w.w, { rate: 0.8 }); inp.focus(); }, 250);
    };
    show();
  } };

  // ---------------- 3. Synonym sprint (timed) ----------------
  G.synonym = { e: '⚡', name: 'Synonym sprint', desc: '60 seconds: pick the word with the closest meaning.', run(root) {
    const P = pool((w) => w.syn && w.syn.length);
    const others = en.words.filter((w) => w.syn && w.syn.length);
    const rounds = en.shuffle(P).slice(0, 40).map((w) => {
      const right = w.syn[0];
      const wrong = en.pick(others.filter((x) => x !== w && !w.syn.includes(x.syn[0]) && x.syn[0] !== w.w), 3).map((x) => x.syn[0]);
      const o = en.shuffle([right, ...wrong]);
      return { q: w.w, o, a: o.indexOf(right), say: w.w };
    });
    mcqRounds(root, 'synonym', rounds, { secs: 60, again: () => { root.innerHTML = ''; G.synonym.run(root); } });
  } };

  // ---------------- 4. Meaning quiz ----------------
  G.meaning = { e: '🎯', name: 'What does it mean?', desc: 'See a word, choose its meaning. 10 rounds.', run(root) {
    const P = pool();
    const rounds = en.pick(P, 10).map((w) => {
      const o = en.shuffle([w, ...en.pick(P.filter((x) => x !== w && x.pos === w.pos), 3)]);
      return { q: `${w.w} <span class="muted small">(${w.pos})</span>`, o: o.map((x) => short(x.m)), a: o.indexOf(w), why: `<b>${w.w}</b>: ${w.m}<br><i>${w.ex}</i>`, say: w.w };
    });
    mcqRounds(root, 'meaning', rounds, { again: () => { root.innerHTML = ''; G.meaning.run(root); } });
  } };

  // ---------------- 5. Gap fill ----------------
  G.gap = { e: '🧩', name: 'Fill the gap', desc: 'Which word completes the real example sentence?', run(root) {
    const P = pool((w) => new RegExp('\\b' + w.w.split(' ')[0].slice(0, Math.max(3, w.w.length - 2)), 'i').test(w.ex));
    const rounds = en.pick(P, 10).map((w) => {
      const re = new RegExp('\\b' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, Math.max(3, w.w.length - 2)) + '[a-z]*', 'i');
      const q = w.ex.replace(re, '_____');
      const o = en.shuffle([w, ...en.pick(P.filter((x) => x !== w && x.pos === w.pos), 3)]);
      return { q: `<span style="font-size:.8em;font-weight:600">${q}</span>`, o: o.map((x) => x.w), a: o.indexOf(w), why: `<i>${w.ex}</i>`, say: w.ex };
    });
    mcqRounds(root, 'gap', rounds, { again: () => { root.innerHTML = ''; G.gap.run(root); } });
  } };

  // ---------------- 6. Phrasal verb match ----------------
  G.phrasal = { e: '🧲', name: 'Phrasal verb match', desc: 'Match 6 phrasal verbs to their meanings.', run(root) {
    const P = en.data.phrasal || [];
    const lv = en.gameLevels();
    let p = P.filter((x) => lv.includes(x.lvl)); if (p.length < 6) p = P;
    const set = en.pick(p, 6);
    en.W.match(root, { title: 'Match the phrasal verb to its meaning', pairs: set.map((x) => [x.v, x.m]) });
    root.append(h('div', { class: 'card', style: { marginTop: '12px' } }, h('div', { class: 'w-title' }, 'Examples'), set.map((x) => en.line(`<b>${x.v}</b> — ${x.ex}`))),
      h('div', { class: 'w-row', style: { marginTop: '12px' } }, h('button', { class: 'btn primary', type: 'button', onclick: () => { en.mark('game'); root.innerHTML = ''; G.phrasal.run(root); } }, 'New set ↻')));
  } };

  // ---------------- 7. Idiom guess ----------------
  G.idiom = { e: '🦜', name: 'Idiom guess', desc: 'A picture and an idiom — what does it really mean?', run(root) {
    const P = en.data.idioms || [];
    const rounds = en.pick(P, 10).map((x) => {
      const o = en.shuffle([x, ...en.pick(P.filter((y) => y !== x), 3)]);
      return { q: `<div style="font-size:2rem">${x.lit || '💬'}</div>“${x.i}”`, o: o.map((y) => y.m), a: o.indexOf(x), why: `<i>${x.ex}</i>`, say: x.ex };
    });
    mcqRounds(root, 'idiom', rounds, { again: () => { root.innerHTML = ''; G.idiom.run(root); } });
  } };

  // ---------------- 8. Confusing words duel ----------------
  G.confusing = { e: '⚔️', name: 'Confusing words duel', desc: 'affect or effect? lose or loose? 12 quick sentences.', run(root) {
    const C = en.data.confusing || [];
    const rounds = en.shuffle(C.flatMap((c) => c.q.map(([sent, ans]) => ({ c, sent, ans })))).slice(0, 12).map(({ c, sent, ans }) => ({
      q: `<span style="font-size:.8em">${sent.replace(/_{2,}/, '_____')}</span>`, o: [c.a, c.b], a: ans,
      why: `${ans ? c.rb : c.ra}${c.tip ? '<br>💡 ' + c.tip : ''}`, say: sent.replace(/_{2,}/, ans ? c.b : c.a),
    }));
    mcqRounds(root, 'confusing', rounds, { again: () => { root.innerHTML = ''; G.confusing.run(root); } });
  } };

  // ---------------- 8b. Connector challenge ----------------
  G.connectors = { e: '🔗', name: 'Connector challenge', desc: 'however, despite, unless, which is why… 12 office sentences.', run(root) {
    const Q = en.data.connQuiz || [];
    const rounds = en.pick(Q, 12).map(([q, o, a, why]) => {
      const idx = en.shuffle(o.map((_, k) => k));
      const opts = idx.map((k) => o[k]);
      return { q: `<span style="font-size:.8em">${q.replace(/_{2,}/, '_____')}</span>`, o: opts, a: idx.indexOf(a), why, say: /_{2,}/.test(q) ? q.replace(/_{2,}/, o[a]) : o[a] };
    });
    mcqRounds(root, 'connectors', rounds, { again: () => { root.innerHTML = ''; G.connectors.run(root); } });
  } };

  // ---------------- 8c. Make it professional ----------------
  G.professional = { e: '🎩', name: 'Make it professional', desc: 'Turn blunt or old-fashioned messages into natural office English.', run(root) {
    const P = en.data.proRewrite || [];
    const rounds = en.pick(P, 10).map(([orig, o, a, why]) => {
      const idx = en.shuffle(o.map((_, k) => k));
      return { q: `<span class="small muted">Make this professional:</span><br><span style="font-size:.85em">“${orig}”</span>`, o: idx.map((k) => o[k]), a: idx.indexOf(a), why, say: o[a] };
    });
    mcqRounds(root, 'professional', rounds, { again: () => { root.innerHTML = ''; G.professional.run(root); } });
  } };

  // ---------------- 9. Irregular verb race ----------------
  G.irregular = { e: '🏃', name: 'Irregular verb race', desc: '90 seconds: type the past simple and past participle.', run(root) {
    const V = en.shuffle(en.g.irregular.filter((v) => v.base !== 'be'));
    let i = 0, score = 0, asked = 0, over = false;
    const bar = h('div', { class: 'timer-bar' }, h('i'));
    const status = h('span', { class: 'small muted' });
    const box = h('div', { class: 'card', style: { textAlign: 'center' } });
    root.append(h('div', { class: 'game-top' }, status, bar), box);
    const tm = timer(bar, 90, () => { over = true; box.remove(); bar.parentNode.remove(); finish(root, 'irregular', score, asked, () => { root.innerHTML = ''; G.irregular.run(root); }); });
    const ok = (typed, forms) => forms.split('/').some((f) => f === typed.trim().toLowerCase());
    const show = () => {
      if (over) return;
      const v = V[i % V.length];
      status.textContent = `score ${score} / ${asked}`;
      box.innerHTML = '';
      const a = h('input', { class: 'fill-in', placeholder: 'past simple', autocapitalize: 'off', autocomplete: 'off' });
      const b = h('input', { class: 'fill-in', placeholder: 'past participle', autocapitalize: 'off', autocomplete: 'off' });
      const msg = h('div', { style: { minHeight: '2em', marginTop: '10px' } });
      const check = () => {
        if (!a.value.trim() || !b.value.trim()) { (a.value.trim() ? b : a).focus(); return; }
        asked++;
        const good = ok(a.value, v.past) && ok(b.value, v.pp);
        if (good) score++;
        msg.innerHTML = (good ? '✅ ' : '❌ ') + `<b>${v.base} – ${v.past} – ${v.pp}</b>`;
        en.say(`${v.base}, ${v.past.split('/')[0]}, ${v.pp.split('/')[0]}`, { rate: 1.1 });
        i++; setTimeout(show, good ? 700 : 1600);
      };
      [a, b].forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') { if (x === a && !b.value) b.focus(); else check(); } }));
      box.append(h('div', { class: 'big-prompt' }, v.base), h('div', { class: 'w-row', style: { justifyContent: 'center' } }, a, b, h('button', { class: 'btn primary', type: 'button', onclick: check }, '↵')), msg);
      setTimeout(() => a.focus(), 30);
    };
    show();
    SD.onLeave(() => tm.stop());
  } };

  // ---------------- 10. Sentence scramble ----------------
  G.scramble = { e: '🔀', name: 'Sentence scramble', desc: 'Put real sentences back in the right order.', run(root) {
    const sents = [...en.lessons.flatMap((l) => l.speak || []), ...pool().map((w) => w.ex)].map(en.strip).filter((t) => { const n = t.split(/\s+/).length; return n >= 5 && n <= 11; });
    const items = en.pick(sents, 8).map((a) => ({ t: 'order', a }));
    en.practice(root, items, { title: 'Sentence scramble', kind: 'scramble', xp: 3, onFinish: () => en.mark('game') });
  } };

  // ---------------- 11. Word guess (hangman) ----------------
  G.hangman = { e: '🔤', name: 'Word guess', desc: 'Guess the word letter by letter. 6 lives.', run(root) {
    const w = en.pick(pool((x) => /^[a-z]+$/.test(x.w) && x.w.length >= 5), 1)[0];
    const got = new Set(); let lives = 6, over = false;
    const word = h('div', { class: 'hangman-word' }), info = h('div', { class: 'small muted', style: { textAlign: 'center' } });
    const kb = h('div', { class: 'kbd-grid' });
    const paint = () => {
      word.textContent = w.w.split('').map((c) => (got.has(c) || over ? c : '_')).join('');
      info.textContent = `❤️ ${'♥'.repeat(lives)}${'♡'.repeat(6 - lives)}`;
    };
    const end = (won) => {
      over = true; paint();
      kb.innerHTML = '';
      en.say(w.w);
      finish(root, 'hangman', won ? 1 : 0, 1, () => { root.innerHTML = ''; G.hangman.run(root); }, h('div', null, h('p', null, won ? '🎉 You got it: ' : '😅 The word was: ', h('b', null, w.w), ' — ', w.m), en.line(w.ex)));
    };
    'abcdefghijklmnopqrstuvwxyz'.split('').forEach((ch) => {
      const b = h('button', { type: 'button' }, ch);
      b.addEventListener('click', () => {
        if (over) return;
        b.disabled = true;
        if (w.w.includes(ch)) { got.add(ch); if (w.w.split('').every((c) => got.has(c))) return end(true); } else if (--lives <= 0) return end(false);
        paint();
      });
      kb.append(b);
    });
    root.append(h('div', { class: 'card' }, h('p', { style: { textAlign: 'center' } }, '💡 ', h('b', null, w.m), ` (${w.pos}, ${w.w.length} letters)`), word, info, kb));
    paint();
  } };

  // ---------------- 12. Dictation ----------------
  G.dictation = { e: '🎧', name: 'Dictation', desc: 'Listen to a sentence and type exactly what you hear.', run(root) {
    const sents = pool().map((w) => w.ex).filter((t) => t.split(/\s+/).length <= 12);
    en.practice(root, en.pick(sents, 6).map((a) => ({ t: 'listen', a })), { title: 'Dictation', kind: 'dictation', xp: 4, onFinish: () => en.mark('game') });
  } };

  // ================= Arcade page =================
  SD.pages.games = (app, id) => {
    const lvBox = h('div', { class: 'chipset' });
    const paintLv = () => {
      const lv = en.gameLevels();
      lvBox.innerHTML = '';
      en.levelKeys.slice(0, 5).forEach((k) => lvBox.append(h('button', { class: 'fchip' + (lv.includes(k) ? ' on' : ''), type: 'button', onclick: () => {
        const cur = en.gameLevels(); const nx = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k];
        SD.store.set('en-game-lvls', nx.length ? nx : [k]); paintLv();
      } }, k)));
    };
    paintLv();
    if (id && G[id]) {
      const g = G[id];
      const root = h('div');
      app.append(h('div', { class: 'lesson-meta' }, h('a', { href: '#/games' }, '← All games')),
        h('div', { class: 'lesson-head', style: { margin: '12px 0 18px' } }, h('div', { class: 'lesson-emoji', style: { '--c': 'var(--accent)' } }, g.e), h('div', null, h('h1', null, g.name), h('p', { class: 'one-line' }, g.desc))), root);
      g.run(root);
      return;
    }
    const st = SD.store.get('en-stats', {});
    app.append(h('section', { class: 'hero' }, h('h1', null, '🎮 ', h('em', null, 'Games')), h('p', { class: 'lead' }, 'Short, replayable games that drill vocabulary, spelling, listening and grammar. Each one earns XP.'),
      h('div', { class: 'w-row' }, h('span', { class: 'small muted' }, 'Word levels:'), lvBox)));
    app.append(h('div', { class: 'game-grid' }, Object.entries(G).map(([k, g]) => {
      const r = st[k];
      return h('a', { class: 'game-card', href: '#/games/' + k }, h('div', { class: 'g-e' }, g.e), h('h3', null, g.name), h('p', null, g.desc),
        r ? h('div', { class: 'g-best' }, `Played ${r.plays}× · accuracy ${r.n ? Math.round(100 * r.r / r.n) : 0}%`) : h('div', { class: 'small muted' }, 'Not played yet'));
    })));
  };
})(window.SD);
