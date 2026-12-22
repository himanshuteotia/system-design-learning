// Guided lessons: one small idea per screen, a question after each idea, then say it, do it, recap.
// Shared by agents/ and devops/. Each site calls SD.guide.setup({...}) and SD.guide.add([...]).
//
// guide = { id, mins, title, story, guess: Q, steps: [{ h, t, see?, q?: Q }], say: [ask, answer],
//           do: { t, code?, lang?, run?, done }, recap: [..], hi }
// Q     = [question, [options], rightIndex, why]
// see   = one visual or a list. Types: trace, two, table, code, tree, bars, order, sort, play, flow (see `draw`).
// In any text, {{word}} or {{word|shown text}} becomes a tap-for-meaning word from SD.guide.words.
(function (SD) {
  'use strict';
  const { h } = SD;
  const G = (SD.guide = { data: {}, words: {}, core: [] });
  const DAY = 86400000;
  const GAPS = [0, 1, 3, 7, 21, 60]; // days until a question comes back, by box
  let cfg = null;

  G.setup = (c) => { cfg = c; };
  G.add = (list) => list.forEach((g) => { G.data[g.id] = g; });
  G.has = (id) => !!G.data[id];
  const key = (k) => 'gd-' + cfg.site + '-' + k;
  const get = (k, d) => SD.store.get(key(k), d);
  const put = (k, v) => SD.store.set(key(k), v);

  // ---------- Text with tap-for-meaning words ----------
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const rich = (t) => String(t).replace(/\{\{([^|}]+)(?:\|([^}]+))?\}\}/g, (m, w, shown) => {
    const def = G.words[w.toLowerCase()];
    return def ? `<button type="button" class="gd-word" data-w="${esc(w.toLowerCase())}" aria-expanded="false">${shown || w}</button>` : (shown || w);
  });
  const plain = (t) => String(t).replace(/\{\{([^|}]+)(?:\|([^}]+))?\}\}/g, (m, w, s) => s || w).replace(/<[^>]+>/g, '');
  const div = (cls, html) => h('div', { class: cls, html: rich(html) });
  const paras = (t) => [].concat(t).map((x) => h('p', { html: rich(x) }));

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.gd-word');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const host = b.closest('p, li, td, .gd-line, .gd-q-text, .gd-story') || b.parentElement;
    const open = host.nextElementSibling && host.nextElementSibling.classList.contains('gd-meaning') ? host.nextElementSibling : host.querySelector(':scope > .gd-meaning');
    const same = open && open.dataset.w === b.dataset.w;
    if (open) open.remove();
    document.querySelectorAll('.gd-word[aria-expanded="true"]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
    if (same) return;
    const [en, hi] = G.words[b.dataset.w];
    const box = h('div', { class: 'gd-meaning', 'data-w': b.dataset.w, role: 'note' }, h('b', null, b.dataset.w), ' — ', h('span', { html: en }), hi ? h('span', { class: 'gd-hi', lang: 'hi' }, hi) : null);
    if (/^(LI|TD)$/.test(host.tagName)) host.append(box); else host.after(box);
    b.setAttribute('aria-expanded', 'true');
  });

  // ---------- Question memory (missed questions come back) ----------
  const allQs = () => Object.values(G.data).flatMap((g) => g.steps.map((s, i) => s.q && { key: g.id + '#' + i, id: g.id, q: s.q }).filter(Boolean));
  const mark = (k, ok) => {
    const m = get('srs', {});
    const s = m[k] || { box: 0 };
    s.box = ok ? Math.min(5, s.box + 1) : 0;
    s.due = ok ? Date.now() + GAPS[s.box] * DAY : Date.now() + 10 * 60000;
    m[k] = s; put('srs', m);
  };
  const dueQs = (notId) => {
    const m = get('srs', {});
    return allQs().filter((x) => x.id !== notId && m[x.key] && m[x.key].due <= Date.now()).sort((a, b) => m[a.key].box - m[b.key].box || m[a.key].due - m[b.key].due);
  };
  G.dueCount = () => dueQs().length;

  // ---------- One question ----------
  function question(Q, onDone, label) {
    const [text, opts, right, why] = Q;
    const order = opts.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const out = h('div', { class: 'gd-why', 'aria-live': 'polite' });
    const box = h('div', { class: 'gd-opts' }, order.map((k) => h('button', {
      type: 'button', class: 'gd-opt', html: opts[k], 'data-k': k,
      onclick: () => {
        if (box.dataset.done) return;
        box.dataset.done = '1';
        const ok = k === right;
        [...box.children].forEach((b) => { const bk = +b.dataset.k; b.disabled = true; b.classList.toggle('right', bk === right); b.classList.toggle('wrong', bk === k && !ok); });
        out.append(h('p', { html: rich((ok ? '<b>✅ Right.</b> ' : '<b>❌ Not this one.</b> ') + why) }));
        if (onDone) onDone(ok);
      },
    })));
    return h('div', { class: 'gd-q' }, label ? h('div', { class: 'gd-q-label' }, label) : null, h('p', { class: 'gd-q-text', html: rich(text) }), box, out);
  }

  // Python you can run in the page. The output stays hidden, so you can guess it first.
  const runnable = (code, out) => (SD.pyCode ? h('div', null,
    h('p', { class: 'gd-cap' }, 'Read the code. What will it print? Then press ▶ Run.'),
    SD.pyCode(code, 'py'),
    out ? h('details', { class: 'gd-peek' }, h('summary', null, 'Can’t run it? See the output'), h('pre', null, out)) : null) : cfg.code(code, 'py'));

  // ---------- Visuals ----------
  const WHO = { you: ['🧑‍💻', 'You'], customer: ['🙋', 'Customer'], asha: ['👩‍💼', 'Asha'], model: ['🧠', 'Model'], code: ['⚙️', 'Your code'], tool: ['🔧', 'Tool result'], human: ['🙋‍♀️', 'Human check'], bad: ['🦹', 'Attacker’s text'], azure: ['☁️', 'Azure'], app: ['📦', 'Your app'], guard: ['🛡️', 'Guardrail'], pipe: ['🔁', 'Pipeline'] };
  const draw = {
    // rows: [who, text, tone?] — shown one line at a time, so you can guess the next line
    trace(v, all) {
      const list = h('div', { class: 'gd-trace' });
      const row = ([who, text, tone]) => { const [e, n] = WHO[who] || ['•', who]; return h('div', { class: 'gd-line who-' + who + (tone ? ' tone-' + tone : '') }, h('span', { class: 'gd-who' }, e, ' ', n), h('span', { class: 'gd-says', html: rich(text) })); };
      let n = 0;
      const next = h('button', { class: 'btn primary', type: 'button', onclick: () => add(1) }, '▶ Next line');
      const rest = h('button', { class: 'btn', type: 'button', onclick: () => add(99) }, 'Show all');
      const bar = h('div', { class: 'gd-row' }, next, rest, h('span', { class: 'muted small' }, 'Guess the next line before you tap.'));
      const add = (k) => { while (k-- && n < v.rows.length) list.append(row(v.rows[n++])); if (n >= v.rows.length) bar.remove(); };
      add(all ? 99 : 1);
      return h('div', null, list, n < v.rows.length ? bar : null);
    },
    two(v) {
      const side = (s, cls) => h('div', { class: 'gd-side ' + (s.tone || cls) }, h('b', { html: rich(s.h) }), h('ul', null, s.items.map((x) => h('li', { html: rich(x) }))));
      return h('div', { class: 'gd-two' }, side(v.a, ''), side(v.b, ''));
    },
    table(v) {
      return h('div', { class: 'gd-scroll' }, h('table', { class: 'gd-table' }, h('thead', null, h('tr', null, v.head.map((x) => h('th', { html: rich(x) })))), h('tbody', null, v.rows.map((r) => h('tr', null, r.map((x) => h('td', { html: rich(x) })))))));
    },
    code(v) {
      const el = v.run ? runnable(v.c, v.out) : cfg.code(v.c, v.lang || 'py', v.title);
      return h('div', null, el, v.notes ? h('ul', { class: 'gd-notes' }, v.notes.map(([a, b]) => h('li', null, h('code', null, a), h('span', { html: ' — ' + rich(b) })))) : null);
    },
    tree(v) {
      return h('div', { class: 'gd-tree' }, v.rows.map(([d, e, name, note]) => h('div', { class: 'gd-node', style: { '--d': d } }, h('span', { class: 'gd-node-e' }, e), h('b', { html: name }), note ? h('span', { class: 'muted', html: ' ' + rich(note) }) : null)));
    },
    flow(v) {
      return h('div', { class: 'gd-flow' }, v.nodes.map((n, i) => [i ? h('span', { class: 'gd-arrow', 'aria-hidden': 'true' }, '→') : null, h('span', { class: 'gd-box', html: rich(n) })]), v.note ? h('p', { class: 'muted small', html: rich(v.note) }) : null);
    },
    // uses the site's chart kit (devops/js/az-charts.js)
    bars(v) {
      const C = SD.chart;
      return h('div', { class: 'gd-chart' }, h('div', { class: 'gd-chart-t', html: v.title }),
        C.bars({ horizontal: true, w: 640, h: 40 + v.rows.length * 40, labelWidth: v.labelWidth || 170, valueLabels: true, cats: v.rows.map((r) => r[0]), series: [{ values: v.rows.map((r) => r[1]) }], y: { min: 0, fmt: v.fmt || String } }),
        v.note ? h('p', { class: 'muted small', html: rich(v.note) }) : null);
    },
    // tap the items in the right order
    order(v, all) {
      if (all) return h('ol', { class: 'gd-done-list' }, v.items.map((x) => h('li', { html: rich(x) })));
      const mix = v.items.map((x, i) => i);
      do { mix.sort(() => Math.random() - 0.5); } while (mix.every((x, i) => x === i));
      let at = 0;
      const msg = h('p', { class: 'gd-msg', 'aria-live': 'polite' }, 'Tap the steps in the right order.');
      const done = h('ol', { class: 'gd-done-list' });
      const pool = h('div', { class: 'gd-pool' }, mix.map((k) => {
        const b = h('button', { type: 'button', class: 'gd-opt', html: v.items[k], onclick: () => {
          if (k === at) { at++; done.append(h('li', { html: v.items[k] })); b.remove(); msg.textContent = at === v.items.length ? '✅ That is the full order.' : 'Good. What comes next?'; } else { b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); msg.textContent = 'Not yet. Something has to happen before that.'; }
        } });
        return b;
      }));
      return h('div', { class: 'gd-act' }, msg, done, pool);
    },
    // put each item in the right group. items: [text, binIndex, why]
    sort(v, all) {
      if (all) return h('ul', { class: 'gd-notes' }, v.items.map(([t, b, w]) => h('li', { html: rich(`${t} → <b>${v.bins[b]}</b>. ${w}`) })));
      let score = 0, left = v.items.length;
      const tally = h('p', { class: 'gd-msg', 'aria-live': 'polite' }, v.ask || 'Pick the right group for each one.');
      return h('div', { class: 'gd-act' }, tally, v.items.map(([t, b, w]) => {
        const why = h('div', { class: 'gd-why' });
        const btns = h('div', { class: 'gd-bins' }, v.bins.map((name, k) => h('button', { type: 'button', class: 'gd-bin', onclick: () => {
          if (btns.dataset.done) return;
          btns.dataset.done = '1'; left--;
          if (k === b) score++;
          [...btns.children].forEach((x, i) => { x.disabled = true; x.classList.toggle('right', i === b); x.classList.toggle('wrong', i === k && k !== b); });
          why.append(h('p', { html: rich((k === b ? '✅ ' : '❌ ') + w) }));
          if (!left) tally.textContent = `${score} of ${v.items.length} right.`;
        } }, name)));
        return h('div', { class: 'gd-sort' }, h('div', { html: rich(t) }), btns, why);
      }));
    },
    play(v) { const box = h('div', { class: 'gd-play' }); if (v.try) box.append(h('div', { class: 'sim-try', html: '<b>Try: </b>' + v.try })); cfg.play(box, v); return box; },
  };
  const visual = (see, all) => [].concat(see || []).map((v) => h('div', { class: 'gd-see' }, v.cap ? h('div', { class: 'gd-cap', html: rich(v.cap) }) : null, draw[v.type](v, all)));

  // ---------- One guided lesson ----------
  G.render = (root, id, opts = {}) => {
    const g = G.data[id];
    const missed = [];
    const asked = (k) => (ok) => { mark(k, ok); if (!ok) missed.push(k); unlock(); };
    const panels = [];
    const warm = dueQs(id).slice(0, 2);
    if (warm.length) {
      panels.push({ n: 'Warm-up', e: '🔁', waits: true, make: () => {
        let left = warm.length;
        return [h('p', { class: 'muted' }, 'First, a quick look back at earlier lessons.'), warm.map((x) => question(x.q, (ok) => { mark(x.key, ok); if (!--left) unlock(); }, '↩︎ ' + plain(G.data[x.id].title)))];
      } });
    }
    panels.push({ n: 'Start', e: '🎬', waits: true, make: () => [h('div', { class: 'gd-story', html: rich(g.story) }), question(g.guess, unlock, '🤔 Guess first. It’s fine to be wrong.')] });
    g.steps.forEach((s, i) => panels.push({ n: 'Step ' + (i + 1), e: String(i + 1), waits: !!s.q, title: s.h, make: (all) => [paras(s.t), visual(s.see, all), s.after ? paras(s.after) : null, s.q ? question(s.q, asked(id + '#' + i), '✋ Quick check') : null] }));
    panels.push({ n: 'Say it', e: '🗣️', title: 'Say it in your own words', make: (all) => {
      const ta = h('textarea', { class: 'gd-say', rows: 4, placeholder: 'Write 2–3 simple sentences, or say them out loud.', 'aria-label': 'Your own words' });
      ta.value = (get('say', {})[id]) || '';
      ta.addEventListener('input', () => { const s = get('say', {}); s[id] = ta.value; put('say', s); });
      const ans = h('div', { class: 'gd-answer', hidden: !all }, h('b', null, 'A good answer: '), h('span', { html: rich(g.say[1]) }), h('p', { class: 'muted small' }, 'Did you miss a part? Add it to your text above. Your text is saved in this browser.'));
      return [h('p', { html: rich(g.say[0]) }), ta, all ? null : h('div', { class: 'gd-row' }, h('button', { class: 'btn', type: 'button', onclick: () => { ans.hidden = false; } }, 'Compare with a good answer')), ans];
    } });
    panels.push({ n: 'Do it', e: '🛠️', title: 'Now do it', make: () => [paras(g.do.t), g.do.code ? (g.do.run ? runnable(g.do.code) : cfg.code(g.do.code, g.do.lang || 'py', g.do.title)) : null, g.do.after ? paras(g.do.after) : null, h('div', { class: 'gd-done-when', html: '<b>Done when:</b> ' + rich(g.do.done) })] });
    panels.push({ n: 'Recap', e: '📌', title: 'Remember this', last: true, make: () => {
      const again = [...new Set(missed)];
      const next = G.next(id);
      const fin = h('div', { class: 'gd-row' });
      const paint = () => {
        fin.innerHTML = '';
        const d = cfg.done.has(id);
        fin.append(h('button', { class: 'btn big' + (d ? ' done-btn is-done' : ' primary'), type: 'button', onclick: () => { if (!cfg.done.has(id)) cfg.done.set(id); paint(); } }, d ? '✓ Lesson done' : 'Finish lesson ✓'),
          next ? h('a', { class: 'btn big' + (d ? ' primary' : ''), href: cfg.href(next) }, 'Next: ', plain(G.data[next].title), ' →') : h('a', { class: 'btn big', href: cfg.homeHref }, 'Back to the path'));
      };
      paint();
      return [
        h('ol', { class: 'gd-recap' }, g.recap.map((x) => h('li', { html: rich(x) }))),
        g.hi ? h('p', { class: 'gd-hindi', lang: 'hi' }, g.hi) : null,
        again.length ? h('div', null, h('div', { class: 'gd-cap' }, 'One more time: you missed ' + (again.length === 1 ? 'this one' : 'these')), again.map((k) => question(g.steps[+k.split('#')[1]].q, (ok) => { if (ok) mark(k, true); }))) : null,
        fin,
      ];
    } });

    // ---------- the shell: progress, one panel at a time, or everything on one page ----------
    let at = Math.min(get('pos', {})[id] || 0, panels.length - 1);
    if (cfg.done.has(id)) at = 0;
    let all = get('all', false);
    const steps = h('div', { class: 'gd-steps', role: 'group', 'aria-label': 'Lesson steps' });
    const stage = h('div', { class: 'gd-stage' });
    const nav = h('div', { class: 'gd-nav' });
    const mode = h('button', { class: 'gd-mode', type: 'button', onclick: () => { all = !all; put('all', all); paint(); } });
    const box = h('section', { class: 'card gd', 'aria-label': 'Guided lesson' }, h('div', { class: 'gd-top' }, steps, mode), stage, nav);
    root.append(box);
    let nextBtn = null;
    function unlock() { if (nextBtn) { nextBtn.textContent = 'Next →'; nextBtn.classList.add('primary'); } }
    function panelEl(p) {
      return h('div', { class: 'gd-panel' }, h('h2', { tabindex: '-1' }, p.title ? [h('span', { class: 'gd-n' }, p.e), ' ', p.title] : [p.e, ' ', p.n === 'Start' ? 'The situation' : p.n]), p.make(all));
    }
    function go(i) {
      at = i;
      const pos = get('pos', {}); pos[id] = i; put('pos', pos);
      paint();
      const head = stage.querySelector('h2');
      if (head) head.focus({ preventScroll: true });
      const top = box.getBoundingClientRect().top + window.scrollY - 76;
      if (window.scrollY > top) window.scrollTo({ top, behavior: 'auto' });
    }
    function paint() {
      stage.innerHTML = ''; nav.innerHTML = ''; steps.innerHTML = ''; nextBtn = null;
      mode.textContent = all ? 'One step at a time' : 'All on one page';
      steps.hidden = all;
      if (all) { panels.filter((p) => p.n !== 'Warm-up').forEach((p) => stage.append(panelEl(p))); return; }
      panels.forEach((p, i) => steps.append(h('button', { type: 'button', class: 'gd-dot' + (i === at ? ' on' : i < at ? ' past' : ''), title: p.title ? plain(p.title) : p.n, 'aria-label': p.title ? `${p.n}: ${plain(p.title)}` : p.n, 'aria-current': i === at ? 'step' : null, onclick: () => go(i) }, p.e)));
      const p = panels[at];
      stage.append(panelEl(p));
      if (at > 0) nav.append(h('button', { class: 'btn', type: 'button', onclick: () => go(at - 1) }, '← Back'));
      nav.append(h('span', { class: 'muted small gd-count' }, `${at + 1} of ${panels.length}`));
      if (!p.last) { nextBtn = h('button', { class: 'btn' + (p.waits ? '' : ' primary'), type: 'button', onclick: () => go(at + 1) }, p.waits ? 'Skip →' : 'Next →'); nav.append(nextBtn); }
    }
    paint();
  };

  // ---------- Order and home ----------
  // cfg.core = [{ name, e, why, ids: [...] }]
  const coreIds = () => cfg.core.flatMap((p) => p.ids).filter(G.has);
  G.next = (id) => { const ids = coreIds(); const i = ids.indexOf(id); return ids.slice(i + 1).find((x) => !cfg.done.has(x)) || ids[i + 1]; };
  G.place = (id) => { const ids = coreIds(); const i = ids.indexOf(id); return i < 0 ? null : { n: i + 1, of: ids.length, prev: ids[i - 1] }; };

  G.home = (app, o) => {
    const ids = coreIds();
    const done = ids.filter((x) => cfg.done.has(x)).length;
    const next = ids.find((x) => !cfg.done.has(x));
    const due = G.dueCount();
    const started = next && (get('pos', {})[next] || 0) > 0;
    app.append(h('section', { class: 'hero gd-hero' }, h('h1', { html: o.title }), h('p', { class: 'lead', html: o.lead })));
    app.append(h('div', { class: 'gd-today' },
      next ? h('a', { class: 'gd-next', href: cfg.href(next) },
        h('span', { class: 'gd-next-k' }, done || started ? 'Continue here' : 'Start here'),
        h('b', null, plain(G.data[next].title)),
        h('span', { class: 'gd-next-m' }, `Lesson ${ids.indexOf(next) + 1} of ${ids.length} · about ${G.data[next].mins} minutes`))
        : h('div', { class: 'gd-next' }, h('span', { class: 'gd-next-k' }, 'Core path finished 🎉'), h('b', null, 'Use the review, or open the full list below.')),
      h('div', { class: 'card gd-review' },
        due ? [h('b', null, `${due} question${due > 1 ? 's' : ''} to review`), h('p', { class: 'muted small' }, 'Questions come back after 1, 3, 7, 21 and 60 days, so you don’t forget.'), h('a', { class: 'btn primary', href: '#/review' }, '🔁 Review now')]
          : [h('b', null, 'Nothing to review today'), h('p', { class: 'muted small' }, done ? 'Questions you answered come back here on later days.' : 'After your first lesson, its questions come back here so you don’t forget them.')])));
    const wrap = h('div', { class: 'gd-path' });
    let n = 0;
    cfg.core.forEach((p) => {
      const list = p.ids.filter(G.has);
      wrap.append(h('div', { class: 'gd-part' }, h('div', { class: 'gd-part-h' }, h('h2', null, p.e, ' ', p.name), h('p', { class: 'muted', html: p.why })),
        h('ol', { class: 'gd-list', start: n + 1 }, list.map((x) => {
          const isDone = cfg.done.has(x); n++;
          return h('li', null, h('a', { href: cfg.href(x), class: (isDone ? 'done' : '') + (x === next ? ' now' : '') }, h('span', { class: 'gd-li-n' }, isDone ? '✓' : n), h('span', { class: 'gd-li-t' }, plain(G.data[x].title)), h('span', { class: 'muted small' }, G.data[x].mins + ' min')));
        }))));
    });
    app.append(wrap);
    // Everything else stays, behind one button.
    const more = h('div', { hidden: !get('more', false) });
    const btn = h('button', { class: 'btn big', type: 'button', onclick: () => { more.hidden = !more.hidden; put('more', !more.hidden); label(); if (!more.hidden && !more.childNodes.length) o.more(more); } });
    const label = () => { btn.textContent = more.hidden ? '📋 ' + o.moreLabel : '▲ Hide the full list'; btn.setAttribute('aria-expanded', String(!more.hidden)); };
    label();
    app.append(h('div', { class: 'section gd-more' }, btn, h('p', { class: 'muted small' }, o.moreNote)), more);
    if (!more.hidden) o.more(more);
  };

  // ---------- Review page ----------
  G.review = (app) => {
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🔁 Review'), h('p', { class: 'lead' }, 'Answer from memory. If you miss one, it comes back in 10 minutes. If you know it, it comes back later and later.')));
    const box = h('div', { class: 'card gd' });
    app.append(box);
    let n = 0, ok = 0;
    const deal = () => {
      box.innerHTML = '';
      const list = dueQs();
      if (!list.length || n >= 12) {
        box.append(h('h2', null, n ? `Done: ${ok} of ${n} right` : 'Nothing to review now'), h('p', { class: 'muted' }, n ? 'Enough for today. A short review every day works better than a long one.' : 'Finish a guided lesson first. Its questions will come back here on later days.'), h('a', { class: 'btn primary', href: cfg.homeHref }, 'Back to the path'));
        return;
      }
      const x = list[0];
      const nav = h('div', { class: 'gd-nav' }, h('span', { class: 'muted small gd-count' }, `${Math.min(list.length, 12 - n)} left today`));
      box.append(question(x.q, (good) => { n++; if (good) ok++; mark(x.key, good); nav.append(h('a', { class: 'btn', href: cfg.href(x.id) }, 'Open the lesson'), h('button', { class: 'btn primary', type: 'button', onclick: deal }, 'Next →')); }, plain(G.data[x.id].title)), nav);
    };
    deal();
  };

  // ---------- The long notes under a guided lesson ----------
  G.reference = (root, make) => {
    const body = h('div', { class: 'gd-ref-body' });
    const d = h('details', { class: 'gd-ref' }, h('summary', null, h('b', null, '📚 Full notes'), h('span', { class: 'muted' }, ' All the details, code and warnings. Use it to look things up, not to learn from zero.')), body);
    d.addEventListener('toggle', () => { if (d.open && !body.childNodes.length) make(body); });
    root.append(d);
  };

  // Long bullet lists: show the first few, then a button.
  G.shortList = (items, n = 4, cls = 'plain-list') => {
    const ul = h('ul', { class: cls }, items.slice(0, n).map((x) => h('li', { html: x })));
    if (items.length <= n + 1) { items.slice(n).forEach((x) => ul.append(h('li', { html: x }))); return ul; }
    const b = h('button', { class: 'btn', type: 'button', onclick: () => { items.slice(n).forEach((x) => ul.append(h('li', { html: x }))); b.remove(); } }, `Show ${items.length - n} more`);
    return h('div', null, ul, b);
  };
})(window.SD);
