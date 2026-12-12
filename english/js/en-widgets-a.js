// Widgets A: generic building blocks (sort, flip, bars, scale, match), "how to learn" charts,
// parts of speech + word order, and the pronunciation tools.
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const en = SD.en;
  const W = en.W;
  const card = (root, ...kids) => { const c = h('div', { class: 'card wbox' }, ...kids); root.append(c); return c; };
  en.card = card;
  const seg = (opts, on, onPick) => {
    const box = h('div', { class: 'seg' });
    const paint = (v) => Array.from(box.children).forEach((b) => b.classList.toggle('on', b.dataset.v === String(v)));
    opts.forEach(([v, label]) => box.append(h('button', { type: 'button', 'data-v': v, onclick: () => { paint(v); onPick(v); } }, label)));
    paint(on);
    return box;
  };
  en.seg = seg;

  // =========================== Generic ===========================

  // sort: { bins: [label], items: [[text, binIndex, why?]], speak: bool, title }
  W.sort = (root, o) => {
    const c = card(root);
    if (o.title) c.append(h('div', { class: 'w-title' }, o.title));
    const pool = h('div', { class: 'sort-items' });
    const note = h('div', { class: 'w-note' }, 'Tap a card, then tap the box it belongs in (or drag it).');
    let sel = null, firstTry = 0, left = o.items.length;
    const tried = new Set();
    const bins = o.bins.map((b, k) => {
      const el = h('div', { class: 'sort-bin', 'data-k': k }, h('h4', { html: b }));
      el.addEventListener('click', () => drop(k, el));
      el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('armed'); });
      el.addEventListener('dragleave', () => el.classList.remove('armed'));
      el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('armed'); drop(k, el); });
      return el;
    });
    function drop(k, el) {
      if (!sel) return;
      const [text, ans, why] = sel.item;
      const tok = sel.el;
      if (k === ans) {
        if (!tried.has(text)) firstTry++;
        tok.classList.remove('sel'); tok.classList.add('right'); tok.draggable = false;
        el.append(tok);
        note.className = 'w-note good';
        note.innerHTML = '✅ <b>' + text + '</b> → ' + en.strip(o.bins[k]) + (why ? '. ' + why : '');
        left--;
        if (!left) {
          note.innerHTML += `<br>🎉 All sorted — ${firstTry} / ${o.items.length} right first time.`;
          en.xp.add(Math.max(2, firstTry));
        }
      } else {
        tried.add(text);
        tok.classList.add('wrong');
        setTimeout(() => tok.classList.remove('wrong'), 600);
        note.className = 'w-note bad';
        note.innerHTML = '❌ Not <b>' + en.strip(o.bins[k]) + '</b> — try another box.' + (why ? ' <span class="muted">Hint: ' + why + '</span>' : '');
      }
      bins.forEach((b) => b.classList.remove('armed'));
      sel = null;
    }
    en.shuffle(o.items).forEach((item) => {
      const tok = h('button', { class: 'tok', type: 'button', draggable: 'true', html: item[0] });
      const pick = () => {
        if (tok.classList.contains('right')) return;
        pool.querySelectorAll('.tok').forEach((t) => t.classList.remove('sel'));
        tok.classList.add('sel'); sel = { el: tok, item };
        bins.forEach((b) => b.classList.add('armed'));
        if (o.speak) en.say(item[0]);
      };
      tok.addEventListener('click', (e) => { e.stopPropagation(); pick(); });
      tok.addEventListener('dragstart', pick);
      pool.append(tok);
    });
    c.append(pool, h('div', { class: 'sort-bins' }, bins), h('div', { style: { marginTop: '10px' } }, note));
  };

  // flip: { cards: [[front, back]] }
  W.flip = (root, o) => {
    const c = card(root);
    if (o.title) c.append(h('div', { class: 'w-title' }, o.title));
    c.append(h('div', { class: 'flip-cards' }, o.cards.map(([f, b]) => {
      const el = h('div', { class: 'flip', tabindex: 0 }, h('div', { class: 'flip-inner' },
        h('div', { class: 'flip-face' }, h('span', { class: 'hint' }, 'tap to flip'), h('div', { html: f })),
        h('div', { class: 'flip-face back' }, h('div', { html: b }))));
      const go = () => el.classList.toggle('flipped');
      el.addEventListener('click', go);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      return el;
    })));
  };

  // bars: { title, data: [[label, value]], unit, note }
  W.bars = (root, o) => {
    const c = card(root);
    if (o.title) c.append(h('div', { class: 'w-title' }, o.title));
    const unit = o.unit || '';
    const colors = ['var(--c-basics)', 'var(--c-scale)', 'var(--c-speed)', 'var(--c-data)', 'var(--c-comm)', '#14b8a6', '#0ea5e9', 'var(--c-safety)'];
    const wide = o.data.some((d) => String(d[0]).length > 9) || o.data.length > 7;
    if (wide) {
      // horizontal bars read better with long labels
      const max = Math.max(...o.data.map((d) => d[1]));
      c.append(h('div', { class: 'hbars' }, o.data.map(([l, v], i) => h('div', { class: 'hbar' },
        h('span', { class: 'hb-l', html: l }),
        h('span', { class: 'hb-track' }, h('i', { style: { width: (100 * v / max) + '%', background: colors[i % colors.length] } })),
        h('b', null, v + unit)))));
    } else {
      c.append(h('div', { class: 'chart-card' }, en.chart.bars({ data: o.data.map(([l, v], i) => [l, v, colors[i % colors.length]]), fmt: (v) => v + unit })));
    }
    if (o.note) c.append(h('p', { class: 'small muted', style: { marginTop: '8px' }, html: o.note }));
  };

  // scale: { title, left, right, items: [[label, pct, example]] }
  W.scale = (root, o) => {
    const c = card(root);
    if (o.title) c.append(h('div', { class: 'w-title' }, o.title));
    const out = h('div', { class: 'w-note' }, 'Click a word on the scale to hear an example.');
    const track = h('div', { class: 'scale-track' }, h('div', { class: 'scale-line' }));
    const list = h('div', { class: 'scale-list' });
    const items = o.items.slice().sort((a, b) => a[1] - b[1]);
    const dots = [];
    const show = (it, k) => {
      dots.forEach((d, j) => d.classList.toggle('on', j === k));
      out.className = 'w-note';
      out.innerHTML = '';
      out.append(...[h('div', { class: 'w-row' }, h('b', { html: it[0] }), h('span', { class: 'muted small' }, `≈ ${it[1]}%`)), it[2] ? en.line(it[2]) : null].filter((n) => n != null));
      if (it[2]) en.say(it[2]);
    };
    items.forEach((it, k) => {
      const d = h('div', { class: 'scale-dot' + (k % 2 ? ' alt' : ''), style: { left: it[1] + '%' }, title: en.strip(it[0]) }, h('span', { html: it[0] }), h('i'));
      d.addEventListener('click', () => show(it, k));
      dots.push(d); track.append(d);
      list.append(h('button', { class: 'fchip', type: 'button', onclick: () => show(it, k), html: `${it[1]}% · ${it[0]}` }));
    });
    c.append(h('div', { class: 'scale-ends' }, h('span', { html: '◀ ' + (o.left || '0%') }), h('span', { html: (o.right || '100%') + ' ▶' })), track, list, out);
  };

  // match: { title, pairs: [[left, right]] }
  W.match = (root, o) => {
    const c = card(root);
    if (o.title) c.append(h('div', { class: 'w-title' }, o.title));
    const note = h('div', { class: 'w-note' }, 'Tap an item on the left, then its partner on the right.');
    let selL = null, done = 0, misses = 0;
    const L = o.pairs.map(([l], k) => h('button', { class: 'm-item', type: 'button', 'data-k': k, html: l }));
    const R = en.shuffle(o.pairs.map(([, r], k) => h('button', { class: 'm-item', type: 'button', 'data-k': k, html: r })));
    L.forEach((b) => b.addEventListener('click', () => { if (b.disabled) return; L.forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); selL = b; }));
    R.forEach((b) => b.addEventListener('click', () => {
      if (b.disabled || !selL) return;
      if (b.dataset.k === selL.dataset.k) {
        [b, selL].forEach((x) => { x.classList.remove('sel'); x.classList.add('done'); x.disabled = true; });
        done++;
        const [l, r] = o.pairs[+b.dataset.k];
        note.className = 'w-note good'; note.innerHTML = `✅ <b>${l}</b> = ${r}`;
        if (done === o.pairs.length) { note.innerHTML += `<br>🎉 All matched with ${misses} miss${misses === 1 ? '' : 'es'}.`; en.xp.add(Math.max(2, o.pairs.length - misses)); }
        selL = null;
      } else {
        misses++;
        b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 400);
        note.className = 'w-note bad'; note.textContent = '❌ Not a pair — try again.';
      }
    }));
    c.append(h('div', { class: 'match-cols' }, h('div', { class: 'match-col' }, L), h('div', { class: 'match-col' }, R)), h('div', { style: { marginTop: '10px' } }, note));
  };

  // =========================== How to learn ===========================

  W['cefr-ladder'] = (root) => {
    const c = card(root);
    const keys = en.levelKeys;
    const hours = { A1: 90, A2: 190, B1: 375, B2: 550, C1: 750, C2: 1100 };
    const info = h('div', { class: 'w-note' });
    const colors = { A1: '#22c55e', A2: '#14b8a6', B1: '#3b82f6', B2: '#8b5cf6', C1: '#ec4899', C2: '#ef4444' };
    let cur = 'B1';
    const chartBox = h('div', { class: 'chart-card' });
    const paint = () => {
      chartBox.innerHTML = '';
      chartBox.append(en.chart.bars({ data: keys.map((k) => [k, en.levels[k].words, colors[k]]), hi: keys.indexOf(cur), fmt: (v) => (v >= 1000 ? v / 1000 + 'k' : v), h: 200 }));
      const L = en.levels[cur];
      info.innerHTML = '';
      info.append(h('div', { class: 'w-row' }, en.lvlChip(cur), h('b', null, L.name), h('span', { class: 'muted small' }, `≈ ${L.words.toLocaleString()} words · ≈ ${hours[cur]} guided study hours in total`)), h('p', { style: { margin: '6px 0 0' } }, '✅ You can: ', L.can));
    };
    c.append(h('div', { class: 'w-title' }, 'Vocabulary you need at each level (approximate)'), chartBox,
      h('div', { class: 'w-row', style: { margin: '10px 0' } }, seg(keys.map((k) => [k, k]), cur, (v) => { cur = v; paint(); })), info);
    // quick self-check
    const checks = [
      ['A1', 'I can introduce myself and ask simple questions like “Where do you live?”'],
      ['A2', 'I can describe my job, my family and my daily routine in simple sentences.'],
      ['B1', 'I can handle most situations while travelling and explain why I like or dislike something.'],
      ['B2', 'I can take part in a work meeting, give my opinion and follow most of what natives say.'],
      ['C1', 'I can speak spontaneously and choose precise words, even on complex topics.'],
      ['C2', 'I understand almost everything I hear or read, including jokes and subtle tone.'],
    ];
    const res = h('div', { class: 'w-note' }, 'Tick every statement that is true for you.');
    const boxes = checks.map(([lv, t]) => {
      const cb = h('input', { type: 'checkbox' });
      cb.addEventListener('change', () => {
        let lvl = null;
        for (let i = 0; i < boxes.length; i++) { if (boxes[i].checked) lvl = checks[i][0]; else break; }
        res.className = 'w-note good';
        res.innerHTML = lvl ? `Your rough level: <b>${lvl} — ${en.levels[lvl].name}</b>. ${lvl === 'C2' ? 'Impressive!' : 'Next target: <b>' + keys[keys.indexOf(lvl) + 1] + '</b>.'}` : 'Start with A1 — everyone does. 🙂';
        cur = lvl || 'A1'; paint();
      });
      return cb;
    });
    c.append(h('div', { class: 'w-title', style: { marginTop: '16px' } }, '🧭 Quick self-check'),
      h('div', { class: 'plain-list', style: { listStyle: 'none', paddingLeft: 0 } }, checks.map(([lv, t], i) => h('label', { class: 'w-row', style: { alignItems: 'flex-start', flexWrap: 'nowrap' } }, boxes[i], en.lvlChip(lv), h('span', null, t)))),
      h('div', { style: { marginTop: '10px' } }, res));
    paint();
  };

  W['word-coverage'] = (root) => {
    const c = card(root);
    const conv = [[0, 0], [100, 55], [500, 78], [1000, 84], [2000, 89], [3000, 93], [4000, 95], [6000, 97.5], [8000, 98.3], [10000, 98.8]];
    const writ = [[0, 0], [100, 48], [500, 68], [1000, 75], [2000, 82], [3000, 87], [4000, 90], [5000, 92], [7000, 95], [9000, 98], [10000, 98.3]];
    const interp = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return pts[pts.length - 1][1]; };
    const box = h('div', { class: 'chart-card' });
    const out = h('div', { class: 'w-note' });
    const rng = h('input', { type: 'range', min: 100, max: 10000, step: 100, value: 2000, class: 'slider-wide' });
    const paint = () => {
      const n = +rng.value, a = interp(conv, n), b = interp(writ, n);
      box.innerHTML = '';
      box.append(en.chart.line({ series: [{ name: 'Conversation', color: 'var(--c-scale)', points: conv, area: true }, { name: 'Written text', color: 'var(--c-comm)', points: writ, dashed: true }], x: { min: 0, max: 10000, label: 'Word families you know', fmt: (v) => (v ? v / 1000 + 'k' : '0') }, y: { min: 0, max: 100, label: '% of words you’ll recognise', fmt: (v) => v + '%' }, marks: [{ x: n, label: n.toLocaleString() + ' words' }] }));
      const gap = (p) => Math.max(1, Math.round(100 / (100 - p)));
      out.innerHTML = `With <b>${n.toLocaleString()}</b> words you recognise about <b>${a.toFixed(0)}%</b> of everyday conversation (1 unknown word every ~${gap(a)} words) and <b>${b.toFixed(0)}%</b> of written text (1 unknown every ~${gap(b)} words). You need ~95–98% to understand comfortably.`;
    };
    rng.addEventListener('input', paint);
    c.append(h('div', { class: 'w-title' }, 'The top words do most of the work'), box, h('label', { class: 'slider', style: { width: '100%', margin: '10px 0' } }, 'Drag: how many words do you know?', rng), out,
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'Approximate figures from corpus research on word frequency (e.g. Paul Nation). Lesson: learn the most frequent 3,000 words really well before rare ones.'));
    paint();
  };

  W['forgetting-curve'] = (root) => {
    const c = card(root);
    const opts = [1, 2, 4, 7, 14, 21];
    const on = new Set([1, 4, 14]);
    const box = h('div', { class: 'chart-card' });
    const out = h('div', { class: 'w-note' });
    const model = (reviews) => {
      const pts = []; let S = 1.2, last = 0;
      for (let t = 0; t <= 30; t += 0.25) {
        if (reviews.some((r) => Math.abs(r - t) < 1e-9)) { last = t; S *= 2.6; }
        pts.push([t, 100 * Math.exp(-(t - last) / S)]);
      }
      return pts;
    };
    const paint = () => {
      const rv = [...on].sort((a, b) => a - b);
      const a = model([]), b = model(rv);
      box.innerHTML = '';
      box.append(en.chart.line({ series: [{ name: 'Learn once, never review', color: 'var(--bad)', points: a }, { name: 'With spaced reviews', color: 'var(--good)', points: b, area: true }], x: { min: 0, max: 30, label: 'Days after learning a word', ticks: 6 }, y: { min: 0, max: 100, label: 'Memory', fmt: (v) => v + '%' }, marks: rv.map((d) => ({ x: d })) }));
      const end = b[b.length - 1][1], endA = a[a.length - 1][1];
      out.innerHTML = `After 30 days: <b style="color:var(--good)">${end.toFixed(0)}%</b> remembered with ${rv.length} review${rv.length === 1 ? '' : 's'}, vs <b style="color:var(--bad)">${endA.toFixed(0)}%</b> with none. Each review takes seconds — and makes the memory last longer.`;
    };
    const chips = h('div', { class: 'chipset' }, opts.map((d) => {
      const b = h('button', { class: 'fchip' + (on.has(d) ? ' on' : ''), type: 'button' }, 'day ' + d);
      b.addEventListener('click', () => { if (on.has(d)) on.delete(d); else on.add(d); b.classList.toggle('on'); paint(); });
      return b;
    }));
    c.append(h('div', { class: 'w-title' }, 'Why you forget — and how reviews fix it'), box, h('div', { class: 'w-row', style: { margin: '10px 0' } }, h('span', { class: 'small muted' }, 'Review on:'), chips), out,
      h('p', { class: 'small muted', style: { marginTop: '8px' } }, 'A simplified model of Ebbinghaus’s forgetting curve. The 🃏 Flashcards page schedules these reviews for you automatically.'));
    paint();
  };

  // =========================== Sentence structure ===========================
  const POS = {
    n: ['noun', 'var(--c-basics)', 'A person, place, thing or idea: manager, office, idea.'],
    v: ['verb', 'var(--c-scale)', 'An action or state: answer, is, have, think.'],
    adj: ['adjective', 'var(--c-data)', 'Describes a noun: new, small, happy.'],
    adv: ['adverb', 'var(--c-speed)', 'Describes a verb, an adjective or a whole sentence: quickly, very, usually, not.'],
    pron: ['pronoun', 'var(--c-comm)', 'Replaces a noun: I, she, they, it.'],
    prep: ['preposition', '#14b8a6', 'Shows place, time or a relation before a noun: in, on, near, from.'],
    conj: ['conjunction', 'var(--c-safety)', 'Joins words or clauses: and, but, because.'],
    det: ['determiner', '#64748b', 'Comes before a noun to say which/how many: the, a, my, this, all. (my/our are also called possessive adjectives.)'],
  };
  en.POS = POS;
  const SENTS = [
    'The/det new/adj manager/n quickly/adv answered/v all/det our/det questions/n',
    'She/pron works/v from/prep home/n because/conj her/det car/n is/v old/adj',
    'We/pron usually/adv have/v lunch/n in/prep a/det small/adj café/n near/prep the/det office/n',
    'They/pron finished/v the/det project/n early/adv but/conj the/det client/n was/v not/adv happy/adj',
    'My/det brother/n and/conj I/pron often/adv play/v tennis/n on/prep Sundays/n',
    'This/det laptop/n is/v very/adv fast/adj and/conj surprisingly/adv cheap/adj',
  ].map((t) => t.split(' ').map((x) => x.split('/')));

  W['pos-tagger'] = (root) => {
    const c = card(root);
    let mode = 'explore', si = 0, target = null, score = 0, asked = 0;
    const sentBox = h('div', { class: 'sentence-out' });
    const out = h('div', { class: 'w-note' });
    const ask = h('div', { class: 'chipset' });
    const legend = h('div', { class: 'legend' }, Object.keys(POS).map((k) => h('span', { class: 'part', style: { background: `color-mix(in srgb, ${POS[k][1]} 18%, var(--surface))`, color: POS[k][1] } }, POS[k][0])));
    const paint = () => {
      sentBox.innerHTML = ''; ask.innerHTML = '';
      const S = SENTS[si];
      S.forEach(([w, p], k) => {
        const b = h('button', { class: 'tok', type: 'button' }, w);
        if (mode === 'explore') b.addEventListener('click', () => {
          b.style.background = `color-mix(in srgb, ${POS[p][1]} 20%, var(--surface))`; b.style.color = POS[p][1]; b.style.borderColor = POS[p][1];
          out.className = 'w-note'; out.innerHTML = `<b>${w}</b> is a <b style="color:${POS[p][1]}">${POS[p][0]}</b> — ${POS[p][2]}`;
          en.say(w);
        });
        if (mode === 'quiz' && k === target) { b.style.outline = '3px solid var(--accent)'; b.style.fontWeight = 800; }
        sentBox.append(b);
      });
      if (mode === 'quiz') {
        out.className = 'w-note'; out.innerHTML = `What is the highlighted word <b>“${S[target][0]}”</b>? <span class="muted small">(score ${score}/${asked})</span>`;
        Object.keys(POS).forEach((k) => ask.append(h('button', { class: 'fchip', type: 'button', onclick: () => {
          asked++;
          const right = S[target][1];
          if (k === right) { score++; en.xp.add(2); out.className = 'w-note good'; out.innerHTML = `✅ Yes — <b>${S[target][0]}</b> is a ${POS[right][0]}. ${POS[right][2]}`; }
          else { out.className = 'w-note bad'; out.innerHTML = `❌ It’s a <b>${POS[right][0]}</b>. ${POS[right][2]}`; }
          ask.innerHTML = '';
          ask.append(h('button', { class: 'btn primary', type: 'button', onclick: nextQ }, 'Next word →'));
        } }, POS[k][0])));
      } else out.innerHTML = 'Tap any word to see what job it does in the sentence.';
    };
    const nextQ = () => { si = Math.floor(Math.random() * SENTS.length); target = Math.floor(Math.random() * SENTS[si].length); paint(); };
    c.append(h('div', { class: 'w-row', style: { marginBottom: '10px' } },
      seg([['explore', '👆 Explore'], ['quiz', '🧪 Quiz me']], mode, (v) => { mode = v; if (v === 'quiz') nextQ(); else paint(); }),
      h('button', { class: 'btn', type: 'button', onclick: () => { si = (si + 1) % SENTS.length; if (mode === 'quiz') nextQ(); else paint(); } }, 'Another sentence ↻')),
    sentBox, h('div', { style: { margin: '10px 0' } }, out), ask, legend);
    paint();
  };

  W['sentence-builder'] = (root) => {
    const c = card(root);
    const slots = [
      ['subj', 'Who?', ['I', 'My sister', 'The team', 'Our customers']],
      ['verb', 'Did what?', ['met', 'called', 'visited', 'emailed']],
      ['obj', 'Whom / what?', ['the client', 'my manager', 'their friends', 'the supplier']],
      ['place', 'Where?', ['', 'at the office', 'in London', 'at the airport']],
      ['time', 'When?', ['yesterday', 'last week', 'on Monday', 'this morning']],
    ];
    const pick = { subj: 'The team', verb: 'met', obj: 'the client', place: 'at the office', time: 'on Monday' };
    const out = h('div', { class: 'sentence-out' });
    const paint = () => {
      out.innerHTML = '';
      const parts = slots.map(([k]) => [k, pick[k]]).filter(([, v]) => v);
      parts.forEach(([k, v], i) => out.append(h('span', { class: 'part k-' + k }, i === 0 ? v.charAt(0).toUpperCase() + v.slice(1) : v)));
      out.append(h('b', null, '.'), en.spk(parts.map((p) => p[1]).join(' ') + '.'));
    };
    const ctrls = h('div', { class: 'ctrl-grid' }, slots.map(([k, lab, opts]) => {
      const sel = h('select', null, opts.map((o) => h('option', { value: o, selected: o === pick[k] }, o || '(none)')));
      sel.addEventListener('change', () => { pick[k] = sel.value; paint(); });
      return h('label', null, h('span', { class: 'part k-' + k, style: { alignSelf: 'flex-start' } }, lab), sel);
    }));
    c.append(h('div', { class: 'w-title' }, 'English word order: S → V → O → Place → Time'), ctrls, out,
      h('div', { class: 'legend' }, h('span', { class: 'part k-subj' }, 'subject'), h('span', { class: 'part k-verb' }, 'verb'), h('span', { class: 'part k-obj' }, 'object'), h('span', { class: 'part k-place' }, 'place'), h('span', { class: 'part k-time' }, 'time')),
      h('p', { class: 'small muted', style: { marginTop: '10px' } }, '✗ Not: “The team yesterday met the client.” / “I met yesterday the client.” — keep the verb and its object together, and put time at the end (or at the very start: “On Monday, the team met…”).'));
    paint();
    // challenge
    const pool = [['The team', 'subj'], ['met', 'verb'], ['the client', 'obj'], ['at the office', 'place'], ['on Monday', 'time']];
    const chal = h('div');
    const runChal = () => {
      chal.innerHTML = '';
      const sets = [
        [['My sister', 'subj'], ['bought', 'verb'], ['a new phone', 'obj'], ['in town', 'place'], ['last weekend', 'time']],
        [['We', 'subj'], ['will meet', 'verb'], ['the designers', 'obj'], ['in Berlin', 'place'], ['next month', 'time']],
        [['He', 'subj'], ['left', 'verb'], ['his laptop', 'obj'], ['on the train', 'place'], ['this morning', 'time']],
        pool,
      ];
      const set = sets[Math.floor(Math.random() * sets.length)];
      const built = h('div', { class: 'order-slots' });
      const src = h('div', { class: 'tok-pool' });
      const msg = h('div', { class: 'w-note' }, 'Tap the blocks in the right order.');
      const order = [];
      en.shuffle(set).forEach(([t, k]) => {
        const b = h('button', { class: 'tok part k-' + k, type: 'button' }, t);
        b.addEventListener('click', () => {
          if (b.parentNode === src) { built.append(b); order.push(t); } else { src.append(b); order.splice(order.indexOf(t), 1); }
          if (order.length === set.length) {
            const ok = order.join('|') === set.map((x) => x[0]).join('|');
            msg.className = 'w-note ' + (ok ? 'good' : 'bad');
            msg.innerHTML = ok ? '✅ Perfect order! ' : '❌ Not quite. Remember: who → did what → to whom/what → where → when. ';
            if (ok) { en.xp.add(3); en.say(order.join(' ') + '.'); }
          }
        });
        src.append(b);
      });
      chal.append(built, src, msg, h('button', { class: 'btn', type: 'button', style: { marginTop: '8px' }, onclick: runChal }, 'New sentence ↻'));
    };
    c.append(h('div', { class: 'w-title', style: { marginTop: '18px' } }, '🧩 Challenge: put the blocks in order'), chal);
    runChal();
  };

  // =========================== Pronunciation ===========================
  const IPA = [
    // [symbol, kind (v = vowel, d = diphthong, c = consonant), example words, tip]
    ['iː', 'v', 'sheep, see, team, key', 'Long. Spread your lips in a smile and hold it.'],
    ['ɪ', 'v', 'ship, sit, busy, women', 'Short and relaxed — not a smile.'],
    ['ʊ', 'v', 'good, book, put, could', 'Short, lips a little round.'],
    ['uː', 'v', 'food, blue, two, shoe', 'Long, lips very round and pushed forward.'],
    ['e', 'v', 'bed, head, said, any', 'Mouth half open, short.'],
    ['ə', 'v', 'about, teacher, banana, the', 'The schwa — the most common sound in English. Totally relaxed, very short. Found in unstressed syllables.'],
    ['ɜː', 'v', 'bird, work, learn, turn', 'Long, lips neutral, tongue in the middle. (US adds an r: /ɝ/.)'],
    ['ɔː', 'v', 'door, law, walk, thought', 'Long, lips round. (US often /ɔːr/ or /ɑː/.)'],
    ['æ', 'v', 'cat, bad, black, happy', 'Open your mouth wide, jaw down — wider than /e/.'],
    ['ʌ', 'v', 'cup, cut, love, money', 'Short, relaxed “uh”, mouth slightly open.'],
    ['ɑː', 'v', 'car, father, start, half', 'Long, mouth wide open, tongue low and back.'],
    ['ɒ', 'v', 'hot, dog, watch, want', 'Short, lips slightly round (British). US uses /ɑː/ here.'],
    ['ɪə', 'd', 'here, ear, idea, beer', 'Glide from /ɪ/ to /ə/. (US: /ɪr/.)'],
    ['eɪ', 'd', 'day, say, great, eight', 'Glide from /e/ to /ɪ/.'],
    ['ʊə', 'd', 'tour, pure, cure', 'Glide from /ʊ/ to /ə/. Many speakers now say /ɔː/.'],
    ['ɔɪ', 'd', 'boy, toy, coin, noise', 'Glide from /ɔ/ to /ɪ/.'],
    ['əʊ', 'd', 'go, home, know, boat', 'Glide from /ə/ to /ʊ/. (US: /oʊ/.)'],
    ['eə', 'd', 'hair, where, care, bear', 'Glide from /e/ to /ə/. (US: /er/.)'],
    ['aɪ', 'd', 'my, time, fly, buy', 'Glide from /a/ to /ɪ/.'],
    ['aʊ', 'd', 'now, house, out, cow', 'Glide from /a/ to /ʊ/.'],
    ['p', 'c', 'pen, happy, stop', 'Lips together, burst of air (no voice).'],
    ['b', 'c', 'bad, rubber, job', 'Like /p/ but with voice.'],
    ['t', 'c', 'tea, better, cat', 'Tongue tip behind top teeth, burst of air.'],
    ['d', 'c', 'day, ladder, bed', 'Like /t/ but with voice.'],
    ['k', 'c', 'cat, key, back, school', 'Back of tongue up, burst of air.'],
    ['g', 'c', 'go, bigger, bag', 'Like /k/ but with voice.'],
    ['f', 'c', 'fish, phone, laugh', 'Top teeth on bottom lip, blow (no voice).'],
    ['v', 'c', 'van, very, love', 'Top teeth on bottom lip, with voice. Not /w/!'],
    ['θ', 'c', 'think, three, bath', 'Tongue tip between your teeth, blow (no voice). Not /s/ or /t/.'],
    ['ð', 'c', 'this, they, mother', 'Tongue between teeth, with voice. Not /d/ or /z/.'],
    ['s', 'c', 'see, city, bus', 'Tongue near top teeth, hiss.'],
    ['z', 'c', 'zoo, is, roses', 'Like /s/ with voice (a buzzing bee).'],
    ['ʃ', 'c', 'she, sure, nation', 'Lips forward, “shh”.'],
    ['ʒ', 'c', 'vision, measure, beige', 'Like /ʃ/ with voice.'],
    ['h', 'c', 'hat, who, ahead', 'Just breath.'],
    ['tʃ', 'c', 'chair, watch, nature', '/t/ + /ʃ/ together.'],
    ['dʒ', 'c', 'job, age, judge', '/d/ + /ʒ/ together.'],
    ['m', 'c', 'man, summer, come', 'Lips closed, hum.'],
    ['n', 'c', 'no, dinner, sun', 'Tongue tip up behind teeth, hum.'],
    ['ŋ', 'c', 'sing, think, long', 'Back of tongue up — no /g/ sound at the end of “sing”.'],
    ['l', 'c', 'leg, yellow, feel', 'Tongue tip touches behind top teeth.'],
    ['r', 'c', 'red, sorry, try', 'Tongue curls back and does NOT touch the roof. British drops r before consonants (car park = /kɑː pɑːk/).'],
    ['j', 'c', 'yes, use, you', 'Like the start of “yes”.'],
    ['w', 'c', 'wet, one, why', 'Round your lips like a kiss, then open. No teeth on lip.'],
  ];
  en.IPA = IPA;
  W['ipa-chart'] = (root) => {
    const c = card(root);
    const det = h('div', { class: 'w-note' }, 'Click a symbol to hear example words.');
    const groups = [['v', 'Short & long vowels (12)'], ['d', 'Diphthongs — gliding vowels (8)'], ['c', 'Consonants (24)']];
    let cells = [];
    groups.forEach(([k, name]) => {
      c.append(h('div', { class: 'mini-title', style: { marginTop: '10px' } }, name));
      c.append(h('div', { class: 'ipa-grid' }, IPA.filter((x) => x[1] === k).map((x) => {
        const b = h('button', { class: 'ipa-cell ' + k, type: 'button' }, h('span', { class: 'sym' }, x[0]), h('span', { class: 'ex' }, x[2].split(',')[0]));
        b.addEventListener('click', () => {
          cells.forEach((cc) => cc.classList.remove('on')); b.classList.add('on');
          const words = x[2].split(',').map((w) => w.trim());
          det.innerHTML = '';
          det.append(h('div', { class: 'w-row' }, h('span', { class: 'big-out' }, '/' + x[0] + '/'), words.map((w) => h('span', { class: 'word-chip', onclick: () => en.say(w) }, w, en.spk(w)))), h('p', { style: { margin: '6px 0 0' } }, '👄 ', x[3]));
          en.say(words.slice(0, 3).join(', '), { rate: 0.85 });
        });
        cells.push(b);
        return b;
      })));
    });
    c.append(h('div', { style: { marginTop: '12px' } }, det));
  };

  W['minimal-pairs'] = (root, o) => {
    const c = card(root);
    const all = en.data.pairs || [];
    const sets = o.sets ? all.filter((p) => o.sets.includes(p.id)) : all;
    if (!sets.length) { c.append(h('p', { class: 'muted' }, 'No minimal-pair data loaded.')); return; }
    let cur = sets[0], round = 0, score = 0, target = null, pair = null;
    const N = 8;
    const stage = h('div');
    const head = h('div', { class: 'w-row', style: { marginBottom: '10px' } });
    const pickSet = h('div', { class: 'chipset' }, sets.map((st) => {
      const b = h('button', { class: 'fchip', type: 'button', onclick: () => { cur = st; pickSet.querySelectorAll('.fchip').forEach((x) => x.classList.toggle('on', x === b)); start(); } }, `${st.s1} vs ${st.s2}`);
      if (st === cur) b.classList.add('on');
      return b;
    }));
    const start = () => { round = 0; score = 0; next(); };
    function next() {
      stage.innerHTML = '';
      if (round >= N) {
        en.stat('pairs', score, N);
        stage.append(h('div', { class: 'quiz-done' }, h('div', { class: 'quiz-score' }, `${score} / ${N}`), h('p', null, score >= 7 ? '👂 Great ears!' : 'These sounds take practice — replay the pairs below.'), h('button', { class: 'btn primary', type: 'button', onclick: start }, 'Play again ↺')));
        stage.append(h('div', { class: 'phrase-grid', style: { marginTop: '10px' } }, cur.pairs.map(([a, b]) => h('div', { class: 'phrase' }, en.spk(a), h('b', null, a), h('span', { class: 'muted' }, 'vs'), en.spk(b), h('b', null, b)))));
        return;
      }
      pair = cur.pairs[Math.floor(Math.random() * cur.pairs.length)];
      target = Math.random() < 0.5 ? 0 : 1;
      const out = h('div', { class: 'w-note' }, 'Which word did you hear?');
      const play = () => en.say(pair[target], { rate: 0.9 });
      let done = false;
      const btns = pair.map((w, k) => h('button', { class: 'btn big', type: 'button', onclick: () => {
        if (done) return; done = true;
        const ok = k === target;
        if (ok) { score++; en.xp.add(2); }
        btns[target].classList.add('good');
        out.className = 'w-note ' + (ok ? 'good' : 'bad');
        out.innerHTML = (ok ? '✅ Yes! ' : `❌ It was <b>${pair[target]}</b>. `) + `<span class="muted">${pair[0]} = ${cur.s1} · ${pair[1]} = ${cur.s2}</span>`;
        out.append(' ', h('button', { class: 'btn', type: 'button', onclick: () => en.say(pair[0]).then(() => en.say(pair[1])) }, '🔁 Hear both'), ' ', h('button', { class: 'btn primary', type: 'button', onclick: () => { round++; next(); } }, 'Next →'));
      } }, w, h('div', { class: 'small muted' }, k ? cur.s2 : cur.s1)));
      stage.append(...[h('div', { class: 'w-row', style: { justifyContent: 'center', margin: '10px 0' } }, h('button', { class: 'spk big', type: 'button', onclick: play, title: 'Play again' }, '🔊'), h('span', { class: 'muted small' }, `Round ${round + 1} / ${N} · score ${score}`)),
        h('div', { class: 'w-row', style: { justifyContent: 'center' } }, btns), h('div', { style: { marginTop: '10px' } }, out),
        cur.tip ? h('p', { class: 'small muted', style: { marginTop: '8px' } }, '💡 ', cur.k1 ? `${cur.k1} · ${cur.k2}. ` : '', cur.tip) : null].filter((n) => n != null));
      setTimeout(play, 250);
    }
    head.append(h('span', { class: 'small muted' }, 'Sound pair:'), pickSet);
    c.append(head, stage);
    start();
  };

  const STRESS = [
    ['PHO·to·graph', 0], ['pho·TOG·ra·phy', 1], ['pho·to·GRAPH·ic', 2], ['com·PU·ter', 1], ['de·VEL·op', 1], ['de·VEL·op·ment', 1],
    ['e·CON·o·my', 1], ['e·co·NOM·ic', 2], ['in·for·MA·tion', 2], ['ho·TEL', 1], ['ba·NA·na', 1], ['IN·ter·est·ing', 0],
    ['COM·for·ta·ble', 0], ['VEG·e·ta·ble', 0], ['CAL·en·dar', 0], ['MAN·a·ger', 0], ['de·CI·sion', 1], ['tech·NOL·o·gy', 1],
    ['tech·no·LOG·i·cal', 3], ['a·VAIL·a·ble', 1], ['AC·tu·al·ly', 0], ['de·VEL·op·er', 1], ['A·na·lyse', 0], ['a·NAL·y·sis', 1],
    ['AR·chi·tec·ture', 0], ['de·PLOY·ment', 1], ['re·SPON·si·ble', 1], ['op·por·TU·ni·ty', 2], ['Ja·PAN', 1], ['Jap·a·NESE', 2],
    ['REC·ord (noun)', 0], ['re·CORD (verb)', 1], ['PRES·ent (noun)', 0], ['pre·SENT (verb)', 1], ['IN·crease (noun)', 0], ['in·CREASE (verb)', 1],
    ['ho·RI·zon', 1], ['ca·PA·ci·ty', 1], ['e·VENT', 1], ['ca·NAL', 1], ['ad·VICE', 1], ['DES·ert (sand)', 0], ['des·SERT (sweet)', 1],
  ];
  const RULES = [
    [/·(tion|sion)\b/i, 'Words ending in -tion / -sion stress the syllable just before it.'],
    [/·ic\b/i, 'Words ending in -ic stress the syllable just before it.'],
    [/·(i·ty|ty)\b/i, 'Words ending in -ity / -ty: stress is usually two syllables before the end.'],
    [/·(o·gy|ra·phy|y·sis|o·my)\b/i, 'Words ending in -ogy / -graphy / -omy: stress the third syllable from the end.'],
    [/\((noun)\)/, 'Two-syllable noun/verb pairs: nouns stress the first syllable, verbs the second.'],
    [/\((verb)\)/, 'Two-syllable noun/verb pairs: nouns stress the first syllable, verbs the second.'],
    [/ese\b|NESE/i, 'Words ending in -ese stress the ending itself.'],
  ];
  W['stress-tapper'] = (root) => {
    const c = card(root);
    let i = 0, score = 0, asked = 0;
    const list = en.shuffle(STRESS);
    const stage = h('div', { style: { textAlign: 'center' } });
    const next = () => {
      const [raw, st] = list[i % list.length];
      const label = raw.replace(/\s*\(.*\)$/, '');
      const note = (raw.match(/\((.*)\)/) || [])[1];
      const syl = label.split('·');
      const plain = syl.join('').toLowerCase();
      stage.innerHTML = '';
      const out = h('div', { class: 'w-note' }, 'Tap the syllable that sounds STRONGEST (louder, longer, higher).');
      let done = false;
      const btns = syl.map((x, k) => h('button', { type: 'button', onclick: () => {
        if (done) return; done = true; asked++;
        const ok = k === st;
        if (ok) { score++; en.xp.add(2); } else btns[k].classList.add('bad');
        btns[st].classList.add('stress');
        btns.forEach((b, j) => { b.textContent = j === st ? syl[j].toUpperCase() : syl[j].toLowerCase(); });
        const rule = RULES.find(([re]) => re.test(raw));
        out.className = 'w-note ' + (ok ? 'good' : 'bad');
        out.innerHTML = (ok ? '✅ Right! ' : '❌ The stress is on <b>' + syl[st].toUpperCase() + '</b>. ') + (rule ? '📏 ' + rule[1] : '');
        out.append(' ', h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; next(); } }, 'Next word →'));
        en.say(plain);
      } }, x.toLowerCase()));
      stage.append(h('div', { class: 'w-row', style: { justifyContent: 'center' } }, en.spk(plain, { slow: true }), note ? h('span', { class: 'muted small' }, '(' + note + ')') : null, h('span', { class: 'muted small' }, `score ${score}/${asked}`)),
        h('div', { class: 'syl', style: { margin: '14px 0' } }, btns),
        h('div', { class: 'stress-dots' }, syl.map(() => h('i'))), h('div', { style: { marginTop: '12px', textAlign: 'left' } }, out));
    };
    c.append(h('div', { class: 'w-title' }, 'Find the stressed syllable'), stage);
    next();
  };

  W['ed-endings'] = (root) => {
    const items = [
      ['worked', 0], ['watched', 0], ['stopped', 0], ['laughed', 0], ['missed', 0], ['fixed', 0], ['finished', 0], ['helped', 0],
      ['played', 1], ['called', 1], ['opened', 1], ['lived', 1], ['cleaned', 1], ['changed', 1], ['used', 1], ['planned', 1],
      ['wanted', 2], ['needed', 2], ['started', 2], ['decided', 2], ['visited', 2], ['waited', 2], ['added', 2], ['ended', 2],
    ];
    const pick = [...en.pick(items.filter((x) => x[1] === 0), 4), ...en.pick(items.filter((x) => x[1] === 1), 4), ...en.pick(items.filter((x) => x[1] === 2), 4)];
    W.sort(root, {
      title: 'How does the -ed sound? Tap a verb to hear it, then choose its box.',
      bins: ['/t/ <span class="muted small">worked</span>', '/d/ <span class="muted small">played</span>', '/ɪd/ <span class="muted small">wanted</span> (extra syllable)'],
      items: pick.map(([w, k]) => [w, k, ['after a voiceless sound (p, k, f, s, sh, ch, x) → /t/', 'after a voiced sound (vowels, b, g, v, z, m, n, l, r) → /d/', 'after /t/ or /d/ → /ɪd/, an extra syllable'][k]]),
      speak: true,
    });
  };

  const CONNECTED = {
    reduce: [
      ['I want to go home.', 'I wanna go home.', 'want to → wanna'], ['I’m going to call her.', 'I’m gonna call her.', 'going to → gonna'], ['I’ve got to leave now.', 'I’ve gotta leave now.', 'got to → gotta'],
      ['Let me check.', 'Lemme check.', 'let me → lemme'], ['Give me a minute.', 'Gimme a minute.', 'give me → gimme'], ['I don’t know.', 'I dunno.', 'don’t know → dunno'],
      ['Did you see it?', 'Didja see it?', 'did you → didja'], ['What are you doing?', 'Whatcha doing?', 'what are you → whatcha'], ['It’s kind of late.', 'It’s kinda late.', 'kind of → kinda'],
      ['We have a lot of work.', 'We have a lotta work.', 'a lot of → a lotta'], ['Would you like some tea?', 'Wouldja like some tea?', 'would you → wouldja'],
    ],
    link: [
      ['Turn it off.', 'Tur-ni-toff.', 'consonant + vowel: the consonant jumps to the next word'], ['Pick it up.', 'Pi-ki-tup.', 'consonant + vowel linking'], ['Come on in.', 'Co-mo-nin.', 'consonant + vowel linking'],
      ['far away', 'fa-ra-way', 'linking /r/ between vowels'], ['Go on.', 'Go-won.', 'a little /w/ appears between vowels'], ['I agree.', 'I-yagree.', 'a little /j/ appears between vowels'],
      ['next day', 'nex-day', '/t/ between two consonants often disappears'], ['last night', 'las-night', '/t/ between consonants disappears'],
    ],
    weak: [
      ['I can swim.', '/aɪ kən swɪm/', 'can → /kən/ when not stressed (but “Yes, I CAN” = /kæn/)'], ['Tea for two.', '/tiː fə tuː/', 'for → /fə/'], ['bread and butter', '/bred ən ˈbʌtə/', 'and → /ən/ or just /n/'],
      ['a cup of coffee', '/ə kʌp əv ˈkɒfi/', 'of → /əv/ or /ə/'], ['I have to go.', '/aɪ hæf tə ɡəʊ/', 'to → /tə/, have to → /hæftə/'], ['Where was he?', '/weə wəz iː/', 'was → /wəz/, he loses its h'],
    ],
  };
  W['connected-speech'] = (root) => {
    const c = card(root);
    let mode = 'reduce';
    const list = h('div', { class: 'phrase-grid' });
    const paint = () => {
      list.innerHTML = '';
      CONNECTED[mode].forEach(([careful, natural, note]) => {
        list.append(h('div', { class: 'phrase', style: { flexDirection: 'column', gap: '6px' } },
          h('div', { class: 'w-row' }, h('button', { class: 'btn', type: 'button', onclick: () => en.say(careful, { rate: 0.7 }) }, '🐢 Careful'), h('b', null, careful)),
          h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => en.say(mode === 'weak' ? careful : natural, { rate: 1.15 }) }, '⚡ Natural'), h('span', { class: mode === 'weak' ? 'mono' : '' }, natural)),
          h('span', { class: 'p-u' }, '💡 ', note)));
      });
    };
    c.append(h('div', { class: 'w-row', style: { marginBottom: '10px' } }, seg([['reduce', '✂️ Reductions'], ['link', '🔗 Linking'], ['weak', '🪶 Weak forms']], mode, (v) => { mode = v; paint(); })),
      list, h('p', { class: 'small muted', style: { marginTop: '10px' } }, 'Native speakers don’t pronounce every word separately. Learn to UNDERSTAND these forms; in writing (emails, reports) always use the full form — “want to”, not “wanna”.'));
    paint();
  };

  const INTO = [
    { t: 'Where do you live?', p: [0.6, 0.5, 0.5, 0.95, 0.1], type: 'fall', why: 'Wh- questions (who, what, where…) usually FALL at the end.' },
    { t: 'Do you live near here?', p: [0.45, 0.4, 0.4, 0.4, 0.55, 0.95], type: 'rise', why: 'Yes/no questions usually RISE at the end.' },
    { t: 'I live in London.', p: [0.5, 0.5, 0.45, 0.9, 0.1], type: 'fall', why: 'Statements FALL — it sounds finished and confident.' },
    { t: 'We need eggs, milk, bread and cheese.', p: [0.5, 0.5, 0.7, 0.75, 0.75, 0.5, 0.9, 0.1], type: 'list', why: 'Lists: each item rises (“more is coming”), the last one falls (“that’s all”).' },
    { t: 'It’s a nice day, isn’t it?', p: [0.5, 0.5, 0.8, 0.5, 0.6, 0.15], type: 'fall', why: 'Question tag FALLING = you expect agreement (“I’m sure, just chatting”).' },
    { t: 'You’re coming tomorrow, aren’t you?', p: [0.5, 0.5, 0.75, 0.5, 0.5, 0.95], type: 'rise', why: 'Question tag RISING = a real question (“I’m not sure, please tell me”).' },
    { t: 'Really?', p: [0.3, 1], type: 'rise', why: 'A big rise shows surprise or interest.' },
    { t: 'Would you like tea or coffee?', p: [0.5, 0.5, 0.5, 0.8, 0.6, 0.85, 0.1], type: 'list', why: 'Choice questions: rise on the first option, FALL on the last (“these are the only choices”).' },
  ];
  W.intonation = (root) => {
    const c = card(root);
    c.append(h('div', { class: 'into-wrap' }, INTO.map((it) => {
      const words = it.t.split(' ');
      const n = it.p.length;
      const Wd = 560, Ht = 70;
      const xs = (k) => 20 + (k / (n - 1)) * (Wd - 40);
      const ys = (v) => 8 + (1 - v) * 34;
      let d = `M${xs(0)} ${ys(it.p[0])}`;
      for (let k = 1; k < n; k++) { const xm = (xs(k - 1) + xs(k)) / 2; d += ` C${xm} ${ys(it.p[k - 1])} ${xm} ${ys(it.p[k])} ${xs(k)} ${ys(it.p[k])}`; }
      const svg = s('svg', { viewBox: `0 0 ${Wd} ${Ht}`, class: 'into-svg', preserveAspectRatio: 'none' },
        s('path', { d }),
        s('polygon', { points: (() => { const x = xs(n - 1), y = ys(it.p[n - 1]); const up = it.p[n - 1] > it.p[n - 2]; return up ? `${x - 6},${y + 8} ${x + 6},${y + 8} ${x},${y - 2}` : `${x - 6},${y - 8} ${x + 6},${y - 8} ${x},${y + 2}`; })(), style: 'fill:var(--accent)' }),
        ...words.map((w, k) => s('text', { x: 20 + (k / Math.max(1, words.length - 1)) * (Wd - 40), y: Ht - 4, 'text-anchor': words.length === 1 ? 'start' : k === 0 ? 'start' : k === words.length - 1 ? 'end' : 'middle' }, w)));
      return h('div', { class: 'into-line' }, en.spk(it.t, { slow: true }),
        h('div', null, svg, h('div', { class: 'small' }, h('b', null, { fall: '↘ Fall', rise: '↗ Rise', list: '↗↗↘ List / choice' }[it.type]), ' — ', it.why)));
    })));
    c.append(h('p', { class: 'small muted', style: { marginTop: '10px' } }, 'The blue line shows the pitch of the voice. Listen, then copy the melody — exaggerate it at first. (Computer voices only approximate natural intonation.)'));
  };
})(window.SD);
