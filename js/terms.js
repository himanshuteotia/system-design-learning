// The Terms pages: how latency, availability, consistency … relate.
// Tabs: map · story · lab · pairs · say · quiz. All built from SD.terms.
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const T = () => SD.terms;
  const Q = () => SD.terms.qualities;
  const M = () => SD.terms.measures;
  const K = () => SD.terms.techniques;

  const TABS = [
    ['map', '🕸️ Map'], ['story', '🍽️ Story'], ['lab', '⚖️ Trade-off lab'],
    ['pairs', '🧩 Easily confused'], ['say', '🗣️ Say it right'], ['quiz', '🧠 Quiz'],
  ];
  const MNEMONIC = [
    ['👤 Users want it', [['FAST', ['latency', 'throughput']], ['RIGHT', ['consistency', 'reliability']], ['UP', ['availability', 'fault-tolerance', 'resilience']], ['SAFE', ['durability']]]],
    ['🏢 The business wants it to', [['GROW', ['scalability', 'elasticity']], ['CHEAPLY', ['cost']]]],
    ['👩‍💻 Engineers want it', [['SIMPLE', ['simplicity']], ['VISIBLE', ['observability']]]],
  ];

  // ---------- small helpers ----------
  const qChip = (id, onPick) => {
    const q = Q()[id];
    return h('button', { type: 'button', class: 'tchip q', 'data-cat': T().groups[q.group].color, onclick: () => onPick('q', id) }, q.emoji, ' ', q.name);
  };
  const kChip = (id, onPick) => h('button', { type: 'button', class: 'tchip k', onclick: () => onPick('t', id) }, K()[id].emoji, ' ', K()[id].name);
  const mChip = (id, onPick) => h('button', { type: 'button', class: 'tchip m', onclick: () => onPick('m', id) }, M()[id].emoji, ' ', M()[id].name);
  const sec = (title, ...kids) => h('div', { class: 'td-sec' }, h('div', { class: 'td-title' }, title), ...kids);
  const HBQ = { latency: 'speed', throughput: 'speed', availability: 'availability', reliability: 'availability', 'fault-tolerance': 'availability', resilience: 'resilience', durability: 'dr', consistency: 'consistency', scalability: 'scaling', elasticity: 'scaling', observability: 'resilience', cost: 'tradeoffs', simplicity: 'tradeoffs' };
  const HBM = { percentiles: 'speed', qps: 'speed', bandwidth: 'speed', nines: 'availability', 'error-rate': 'availability', mtbf: 'availability', mttr: 'resilience', rpo: 'dr', rto: 'dr', lag: 'consistency', 'n-plus-one': 'availability', 'time-to-scale': 'scaling', 'cost-per-req': 'scaling', slo: 'slo' };
  const effectsOn = (qid) => Object.entries(K()).filter(([, t]) => t.effects[qid]).map(([id, t]) => ({ id, d: t.effects[qid][0], why: t.effects[qid][1] }));

  // ================= page =================
  SD.pages.terms = (app, tab) => {
    if (!TABS.some(([id]) => id === tab)) tab = 'map';
    app.append(h('div', { class: 'page-head' },
      h('h1', null, '🕸️ The words of system design'),
      h('p', { class: 'lead' }, 'Latency, throughput, availability, reliability, resilience, durability, consistency… These words are all connected: every tool you add pushes some of them up and others down. Explore how, remember it with one restaurant, and learn to say it like an engineer.'),
      h('p', { class: 'small' }, '📚 Need the formulas and every acronym (RPO, RTO, MTTR, SLO, CAP, ACID…)? ', h('a', { href: '#/handbook' }, 'Open the Handbook →'))));

    // mnemonic banner
    const mn = h('div', { class: 'card tm-mnemonic' });
    MNEMONIC.forEach(([who, words]) => mn.append(h('div', { class: 'mn-row' }, h('span', { class: 'mn-who' }, who),
      ...words.map(([w, ids], i) => [i ? h('span', { class: 'mn-sep' }, i === words.length - 1 ? ' and ' : ', ') : null,
        h('button', { type: 'button', class: 'mn-word', title: ids.map((x) => Q()[x].name).join(', '), onclick: () => { if (tab !== 'map') location.hash = '#/terms/map'; setTimeout(() => SD.termsSelect && SD.termsSelect('set', ids, w), 80); } }, w)]).flat(),
      h('span', null, '.'))));
    mn.append(h('div', { class: 'small muted' }, '🔑 Memory trick: these 8 capital words cover every quality on this page. Click one.'));
    app.append(mn);

    const bar = h('div', { class: 'pills tm-tabs' }, TABS.map(([id, label]) => h('button', { type: 'button', class: 'pill-btn' + (id === tab ? ' on' : ''), onclick: () => { location.hash = '#/terms/' + id; } }, label)));
    const body = h('div', { class: 'tm-body' });
    app.append(bar, body);

    const drawer = makeDrawer(app);
    const pick = (kind, id) => { if (tab === 'map' && SD.termsSelect) SD.termsSelect(kind, id); else drawer.show(kind, id, pick); };
    SD.termsPick = pick;
    SD.onLeave(() => { SD.termsSelect = null; SD.termsPick = null; });

    ({ map: renderMap, story: renderStory, lab: renderLab, pairs: renderPairs, say: renderSay, quiz: renderQuiz })[tab](body, pick, drawer);
  };

  // ================= detail drawer =================
  function makeDrawer(app) {
    const inner = h('div', { class: 'td-inner' });
    const el = h('aside', { class: 'tm-drawer', 'aria-live': 'polite' }, h('button', { type: 'button', class: 'icon-btn td-close', title: 'Close', onclick: () => api.hide() }, '✕'), inner);
    app.append(el);
    const onKey = (e) => { if (e.key === 'Escape') api.hide(); };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => { document.removeEventListener('keydown', onKey); document.body.classList.remove('drawer-open'); });
    const api = {
      hide() { el.classList.remove('open'); document.body.classList.remove('drawer-open'); if (api.onHide) api.onHide(); },
      show(kind, id, pick, title) {
        inner.innerHTML = '';
        if (kind === 'q') qualityView(inner, id, pick);
        if (kind === 't') techniqueView(inner, id, pick);
        if (kind === 'm') measureView(inner, id, pick);
        if (kind === 'set') setView(inner, id, pick, title);
        el.classList.add('open');
        document.body.classList.add('drawer-open');
        inner.scrollTop = 0;
      },
    };
    return api;
  }

  function qualityView(box, id, pick) {
    const q = Q()[id];
    const g = T().groups[q.group];
    const ups = effectsOn(id).filter((e) => e.d > 0).sort((a, b) => b.d - a.d);
    const downs = effectsOn(id).filter((e) => e.d < 0).sort((a, b) => a.d - b.d);
    const meas = Object.entries(M()).filter(([, m]) => m.q.includes(id)).map(([mid]) => mid);
    const tens = T().tensions.filter(([a, b]) => a === id || b === id).map(([a, b, why]) => ({ other: a === id ? b : a, why }));
    const helps = T().helps.filter(([a, b]) => a === id || b === id).map(([a, b, why]) => ({ other: a === id ? b : a, dir: a === id ? 'helps' : 'is helped by', why }));
    box.append(
      h('div', { class: 'td-head', 'data-cat': g.color }, h('span', { class: 'td-emoji' }, q.emoji), h('div', null, h('h2', null, q.name), h('span', { class: 'cat-chip', 'data-cat': g.color }, g.emoji, ' ', g.name), h('span', { class: 'small muted' }, q.better === 'lower' ? ' · lower number is better' : ''))),
      h('p', { class: 'td-short' }, q.short),
      h('div', { class: 'td-hook' }, '🔑 ', q.hook),
      h('div', { class: 'td-analogy' }, '🍽️ ', h('b', null, 'In the restaurant: '), q.analogy),
      sec('📖 What it really means', h('ul', { class: 'plain-list' }, q.detail.map((d) => h('li', null, d)))),
      meas.length ? sec('📏 How you measure it', h('div', { class: 'tchips' }, meas.map((m) => mChip(m, pick)))) : '',
      ups.length ? sec('🟢 What improves it', h('div', { class: 'td-effects' }, ups.map((e) => effectRow(e, pick, 't')))) : '',
      downs.length ? sec('🔴 What hurts it', h('div', { class: 'td-effects' }, downs.map((e) => effectRow(e, pick, 't')))) : '',
      tens.length ? sec('⚖️ Pulls against (trade-offs)', h('div', { class: 'td-effects' }, tens.map((t) => h('div', { class: 'td-eff tension' }, qChip(t.other, pick), h('span', null, t.why))))) : '',
      helps.length ? sec('🤝 Works together with', h('div', { class: 'td-effects' }, helps.map((t) => h('div', { class: 'td-eff help' }, h('span', { class: 'small muted' }, t.dir), qChip(t.other, pick), h('span', null, t.why))))) : '',
      sec('🗣️ Say it like an engineer', h('div', { class: 'td-say' }, q.say.map((x) => h('div', { class: 'say-line' }, x)))),
      q.confuse.length ? sec('🧩 Don’t confuse it with', ...q.confuse.map((c) => h('div', { class: 'td-confuse' }, c.id ? qChip(c.id, pick) : h('b', null, c.name), h('p', null, c.diff)))) : '',
      h('div', { class: 'td-links' },
        q.lesson ? h('a', { class: 'btn', href: '#/learn/' + q.lesson }, '📘 Lesson') : '',
        h('a', { class: 'btn', href: '#/handbook/' + HBQ[id] }, '📚 How to calculate it'),
        q.iq ? h('a', { class: 'btn', href: 'interview/index.html#/q/' + q.iq }, '🎤 Interview question') : ''));
  }
  function effectRow(e, pick, kind) {
    const label = kind === 't' ? kChip(e.id, pick) : qChip(e.id, pick);
    return h('div', { class: 'td-eff ' + (e.d > 0 ? 'up' : 'down') }, h('b', { class: 'td-delta' }, (e.d > 0 ? '+' : '') + e.d), label, h('span', null, e.why));
  }
  function techniqueView(box, id, pick) {
    const t = K()[id];
    const eff = Object.entries(t.effects).map(([qid, [d, why]]) => ({ id: qid, d, why })).sort((a, b) => b.d - a.d);
    const best = eff[0], worst = eff.filter((e) => e.d < 0).sort((a, b) => a.d - b.d)[0];
    box.append(
      h('div', { class: 'td-head' }, h('span', { class: 'td-emoji' }, t.emoji), h('div', null, h('h2', null, t.name), h('span', { class: 'cat-chip' }, '🧰 a technique you build'))),
      h('p', { class: 'td-short' }, t.short),
      sec('🟢 Pushes up', h('div', { class: 'td-effects' }, eff.filter((e) => e.d > 0).map((e) => effectRow(e, pick, 'q')))),
      eff.some((e) => e.d < 0) ? sec('🔴 Costs you', h('div', { class: 'td-effects' }, eff.filter((e) => e.d < 0).map((e) => effectRow(e, pick, 'q')))) : '',
      sec('🛠️ How to soften the cost', h('p', null, 'In practice, ', t.mitigate, '.')),
      sec('🗣️ Say it in a design review', h('div', { class: 'say-line' }, sentence(id, best && best.id))),
      worst ? h('p', { class: 'small muted' }, `Notice the pattern: nothing is free. ${t.name} buys ${Q()[best.id].name.toLowerCase()} and pays with ${Q()[worst.id].name.toLowerCase()}.`) : '',
      h('div', { class: 'td-links' },
        t.lesson ? h('a', { class: 'btn', href: '#/learn/' + t.lesson }, '📘 Lesson with playground') : '',
        t.iq ? h('a', { class: 'btn', href: 'interview/index.html#/q/' + t.iq }, '🎤 Interview question') : ''));
  }
  function measureView(box, id, pick) {
    const m = M()[id];
    box.append(
      h('div', { class: 'td-head' }, h('span', { class: 'td-emoji' }, m.emoji), h('div', null, h('h2', null, m.name), h('span', { class: 'cat-chip' }, '📏 a way to measure'))),
      h('p', { class: 'td-short' }, m.short),
      h('div', { class: 'td-hook' }, '📌 Example: ', m.example),
      sec('🎯 Tells you about', h('div', { class: 'tchips' }, m.q.map((q) => qChip(q, pick)))),
      sec('🗣️ Say it', h('div', { class: 'say-line' }, m.say)),
      h('div', { class: 'td-links' }, h('a', { class: 'btn', href: '#/handbook/' + HBM[id] }, '📚 Formula & calculator')));
  }
  function setView(box, ids, pick, title) {
    box.append(h('div', { class: 'td-head' }, h('span', { class: 'td-emoji' }, '🔑'), h('div', null, h('h2', null, `“${title}”`), h('span', { class: 'cat-chip' }, 'memory word'))),
      h('p', { class: 'td-short' }, `“${title}” stands for:`),
      ...ids.map((qid) => h('div', { class: 'td-confuse' }, qChip(qid, pick), h('p', null, Q()[qid].short), h('p', { class: 'small muted' }, '🍽️ ', Q()[qid].analogy))));
  }

  // “To improve X, I’d add Y because…, the trade-off is Z…, I’d soften it by …”
  function sentence(tid, qid) {
    const t = K()[tid];
    const eff = Object.entries(t.effects);
    const target = qid ? [qid, t.effects[qid]] : eff.sort((a, b) => b[1][0] - a[1][0])[0];
    const cost = eff.filter(([, [d]]) => d < 0).sort((a, b) => a[1][0] - b[1][0])[0];
    const txt = `“To improve ${Q()[target[0]].name.toLowerCase()}, I’d add ${t.name.toLowerCase()} — ${target[1][1]}.`;
    return cost
      ? `${txt} The trade-off is ${Q()[cost[0]].name.toLowerCase()}: ${cost[1][1]}. To soften that, I’d ${t.mitigate}.”`
      : `${txt} To get the most from it, I’d ${t.mitigate}.”`;
  }
  SD.termsSentence = sentence;

  // ================= MAP =================
  function renderMap(body, pick, drawer) {
    body.append(h('div', { class: 'tm-legend small' },
      h('span', null, h('i', { class: 'lg up' }), ' improves'), h('span', null, h('i', { class: 'lg down' }), ' hurts'),
      h('span', null, h('i', { class: 'lg meas' }), ' measured by'), h('span', null, h('i', { class: 'lg ten' }), ' pulls against'), h('span', null, h('i', { class: 'lg help' }), ' helps'),
      h('span', { class: 'muted' }, '· Tap any word. Tap it again (or Esc) to clear.')));
    const wrap = h('div', { class: 'card tm-wrap' });
    const svg = s('svg', { class: 'tm-svg' });
    const colT = h('div', { class: 'tm-col' }, h('div', { class: 'tm-head' }, '🧰 Things you build'));
    const colQ = h('div', { class: 'tm-col tm-mid' }, h('div', { class: 'tm-head' }, '🎯 Qualities you want'));
    const colM = h('div', { class: 'tm-col' }, h('div', { class: 'tm-head' }, '📏 How you measure them'));
    wrap.append(svg, colT, colQ, colM);
    body.append(wrap);

    const items = {}; // key "q:id" → element
    const add = (col, kind, id, label, extra = {}) => {
      const el = h('button', Object.assign({ type: 'button', class: 'tm-item tm-' + kind, 'data-k': kind + ':' + id }, extra), label);
      el.addEventListener('click', () => (sel && sel.kind === kind && sel.id === id ? clear() : select(kind, id)));
      el.addEventListener('mouseenter', () => preview(kind, id));
      el.addEventListener('mouseleave', () => preview(null));
      col.append(el);
      items[kind + ':' + id] = el;
    };
    Object.entries(K()).forEach(([id, t]) => add(colT, 't', id, [t.emoji, ' ', t.name]));
    Object.entries(T().groups).forEach(([gid, g]) => {
      colQ.append(h('div', { class: 'tm-group', 'data-cat': g.color }, g.emoji, ' ', g.name));
      Object.entries(Q()).filter(([, q]) => q.group === gid).forEach(([id, q]) => add(colQ, 'q', id, [h('span', { class: 'tm-qe' }, q.emoji), h('span', null, h('b', null, q.name), h('small', null, q.short))], { 'data-cat': g.color }));
    });
    Object.entries(M()).forEach(([id, m]) => add(colM, 'm', id, [m.emoji, ' ', m.name]));

    // every connection on the page
    const links = [];
    Object.entries(K()).forEach(([tid, t]) => Object.entries(t.effects).forEach(([qid, [d]]) => links.push({ a: 't:' + tid, b: 'q:' + qid, type: d > 0 ? 'up' : 'down' })));
    Object.entries(M()).forEach(([mid, m]) => m.q.forEach((qid) => links.push({ a: 'q:' + qid, b: 'm:' + mid, type: 'meas' })));
    const arcs = [...T().tensions.map(([a, b]) => ({ a: 'q:' + a, b: 'q:' + b, type: 'ten' })), ...T().helps.map(([a, b]) => ({ a: 'q:' + a, b: 'q:' + b, type: 'help' }))];

    let sel = null;
    const wide = () => wrap.clientWidth >= 860;
    function draw() {
      svg.innerHTML = '';
      if (!wide()) return;
      const W = wrap.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${W.width} ${W.height}`);
      const pos = (k) => { const r = items[k].getBoundingClientRect(); return { l: r.left - W.left, r: r.right - W.left, y: r.top - W.top + r.height / 2 }; };
      links.forEach((ln) => {
        const A = pos(ln.a), B = pos(ln.b);
        const x1 = A.r, x2 = B.l, mx = (x1 + x2) / 2;
        ln.el = s('path', { d: `M${x1},${A.y} C${mx},${A.y} ${mx},${B.y} ${x2},${B.y}`, class: 'tm-link ' + ln.type });
        svg.append(ln.el);
      });
      arcs.forEach((ar) => {
        const A = pos(ar.a), B = pos(ar.b);
        const x = Math.max(A.r, B.r), bulge = 26 + Math.abs(A.y - B.y) * 0.18;
        ar.el = s('path', { d: `M${A.r},${A.y} C${x + bulge},${A.y} ${x + bulge},${B.y} ${B.r},${B.y}`, class: 'tm-arc ' + ar.type });
        svg.append(ar.el);
      });
      paint(sel);
    }
    // which items/links are "on" for a selection
    function related(kind, id) {
      const on = new Set(), lit = new Set(), tag = {};
      if (kind === 'set') { id.forEach((q) => { const r = related('q', q); r.on.forEach((x) => on.add(x)); r.lit.forEach((x) => lit.add(x)); Object.assign(tag, r.tag); }); id.forEach((q) => { tag['q:' + q] = 'self'; }); return { on, lit, tag }; }
      const key = kind + ':' + id;
      on.add(key); tag[key] = 'self';
      links.forEach((ln) => { if (ln.a === key || ln.b === key) { lit.add(ln); const o = ln.a === key ? ln.b : ln.a; on.add(o); tag[o] = tag[o] || ln.type; } });
      if (kind === 'q') arcs.forEach((ar) => { if (ar.a === key || ar.b === key) { lit.add(ar); const o = ar.a === key ? ar.b : ar.a; on.add(o); tag[o] = ar.type; } });
      return { on, lit, tag };
    }
    function paint(state) {
      const any = !!state;
      const r = any ? related(state.kind, state.id) : null;
      Object.entries(items).forEach(([k, el]) => {
        el.classList.toggle('dim', any && !r.on.has(k));
        el.classList.remove('t-self', 't-up', 't-down', 't-meas', 't-ten', 't-help');
        if (any && r.tag[k]) el.classList.add('t-' + r.tag[k]);
      });
      [...links, ...arcs].forEach((ln) => { if (!ln.el) return; ln.el.classList.toggle('lit', any && r.lit.has(ln)); ln.el.classList.toggle('dim', any && !r.lit.has(ln)); });
      wrap.classList.toggle('has-sel', any);
    }
    function preview(kind, id) { if (!kind) { paint(sel); return; } paint({ kind, id }); }
    function select(kind, id, title) {
      sel = { kind, id };
      paint(sel);
      drawer.show(kind, id, (k2, id2) => select(k2, id2), title);
      if (kind !== 'set') items[kind + ':' + id].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function clear() { sel = null; paint(null); drawer.hide(); }
    drawer.onHide = () => { sel = null; paint(null); };
    SD.termsSelect = select;

    const ro = new ResizeObserver(() => draw());
    ro.observe(wrap);
    SD.onLeave(() => ro.disconnect());
    requestAnimationFrame(draw);

    body.append(h('div', { class: 'card tm-howto' },
      h('div', { class: 'section-title' }, '👀 How to read this map'),
      h('ul', { class: 'plain-list' },
        h('li', null, h('b', null, 'Middle'), ' = the qualities people care about. ', h('b', null, 'Left'), ' = the things you can build. ', h('b', null, 'Right'), ' = the numbers that prove it.'),
        h('li', null, 'Tap a quality (e.g. ', h('b', null, 'Consistency'), '): green tools raise it, red tools lower it, orange arcs show the qualities it fights with.'),
        h('li', null, 'Tap a tool (e.g. ', h('b', null, 'Caching'), '): see everything it buys and everything it costs. Every tool has a red line somewhere — nothing is free.'),
        h('li', null, 'That’s the heart of system design: ', h('i', null, 'pick the qualities this product needs, then pick tools whose costs you can live with.')))));
  }

  // ================= STORY =================
  function renderStory(body, pick) {
    const steps = T().story;
    let i = 0;
    const dots = h('div', { class: 'chapter-dots' });
    const card = h('div', { class: 'card st-card' });
    body.append(h('p', { class: 'muted' }, 'One Friday night in a restaurant explains every word. Each step happens because of the one before — just like in a real system.'), dots, card);
    function show(k) {
      i = k;
      const st = steps[i];
      dots.innerHTML = '';
      steps.forEach((x, j) => dots.append(h('button', { type: 'button', class: 'chapter-dot' + (j === i ? ' on' : j < i ? ' seen' : ''), title: x.title, onclick: () => show(j) }, j + 1)));
      card.innerHTML = '';
      card.append(
        h('div', { class: 'st-top' }, h('span', { class: 'st-emoji' }, st.e), h('div', null, h('div', { class: 'mini-title' }, st.time), h('h2', null, st.title))),
        h('div', { class: 'st-grid' },
          h('div', { class: 'st-place' }, h('div', { class: 'lbl' }, '🍽️ In the restaurant'), h('p', null, st.place)),
          h('div', { class: 'st-app' }, h('div', { class: 'lbl' }, '💻 In your system'), h('p', null, st.app))),
        h('div', { class: 'st-terms' }, h('span', { class: 'small muted' }, 'Words in this scene: '), st.terms.map((q) => qChip(q, pick)), (st.tech || []).map((t) => kChip(t, pick))),
        h('div', { class: 'story-nav' },
          h('button', { class: 'btn', type: 'button', disabled: i === 0, onclick: () => show(i - 1) }, '← Back'),
          i < steps.length - 1 ? h('button', { class: 'btn primary big', type: 'button', onclick: () => show(i + 1) }, 'What happens next? →') : h('a', { class: 'btn primary big', href: '#/terms/lab' }, 'Try the trade-off lab →')));
    }
    show(0);
    const onKey = (e) => { if (e.target.closest('input')) return; if (e.key === 'ArrowRight' && i < steps.length - 1) show(i + 1); if (e.key === 'ArrowLeft' && i > 0) show(i - 1); };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => document.removeEventListener('keydown', onKey));

    // flip-card memory game: restaurant → word
    body.append(h('div', { class: 'section-title', style: { marginTop: '28px' } }, '🃏 Memory cards — guess the word, then tap to flip'));
    body.append(h('div', { class: 'flip-cards' }, Object.entries(Q()).map(([id, q]) => {
      const c = h('div', { class: 'flip', tabindex: 0, role: 'button', 'data-cat': T().groups[q.group].color },
        h('div', { class: 'flip-inner' },
          h('div', { class: 'flip-face' }, h('div', { class: 'hint' }, '🍽️ Which word is this?'), h('div', null, q.analogy)),
          h('div', { class: 'flip-face back' }, h('div', { class: 'q' }, q.emoji, ' ', q.name), h('div', { class: 'small' }, q.short), h('div', { class: 'small muted' }, '🔑 ', q.hook))));
      c.addEventListener('click', () => c.classList.toggle('flipped'));
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.classList.toggle('flipped'); } });
      return c;
    })));
  }

  // ================= LAB =================
  function renderLab(body, pick) {
    const on = new Set(SD.store.get('terms-lab', []));
    let needs = null, presetWhy = '';
    const toggles = h('div', { class: 'lab-toggles' });
    const meters = h('div', { class: 'lab-meters' });
    const log = SD.kit.log();
    const presetBar = h('div', { class: 'lab-presets' });
    const presetNote = h('div', { class: 'small' });
    body.append(
      h('p', { class: 'muted' }, 'You start with one server and one database. Switch tools on and watch the qualities move. Then pick a product and see which tools it needs.'),
      h('div', { class: 'card' }, h('div', { class: 'mini-title' }, '🎯 Design for…'), presetBar, presetNote),
      h('div', { class: 'lab-grid' },
        h('div', { class: 'card' }, h('div', { class: 'mini-title' }, '🧰 Tools (switch on/off)'), toggles),
        h('div', { class: 'card' }, h('div', { class: 'mini-title' }, '🎚️ Qualities (more bar = better)'), meters, h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '📝 What just changed'), log)));

    let prev = values();
    function values() {
      const v = { ...T().base };
      on.forEach((tid) => Object.entries(K()[tid].effects).forEach(([q, [d]]) => { v[q] += d; }));
      for (const k in v) v[k] = Math.max(0, Math.min(10, v[k]));
      return v;
    }
    function renderToggles() {
      toggles.innerHTML = '';
      Object.entries(K()).forEach(([id, t]) => {
        const sw = SD.kit.toggle(h('span', null, t.emoji, ' ', t.name), (v) => { if (v) on.add(id); else on.delete(id); changed(id, v); }, on.has(id));
        const info = h('button', { type: 'button', class: 'lab-info', title: 'What does this do?', onclick: () => pick('t', id) }, 'ⓘ');
        toggles.append(h('div', { class: 'lab-toggle' }, sw, info));
      });
    }
    function renderMeters(deltas = {}) {
      const v = values();
      meters.innerHTML = '';
      Object.entries(Q()).forEach(([id, q]) => {
        const need = needs && needs[id];
        const ok = need ? v[id] >= need : null;
        const d = deltas[id];
        meters.append(h('button', { type: 'button', class: 'lab-meter' + (need ? (ok ? ' ok' : ' miss') : ''), onclick: () => pick('q', id) },
          h('span', { class: 'lm-name' }, q.emoji, ' ', q.name),
          h('div', { class: 'lm-bar' }, h('i', { style: { width: v[id] * 10 + '%' }, class: v[id] >= 7 ? 'hi' : v[id] >= 4 ? 'mid' : 'lo' }), need ? h('b', { class: 'lm-need', style: { left: need * 10 + '%' }, title: 'needed: ' + need }) : ''),
          h('span', { class: 'lm-val' }, v[id], d ? h('em', { class: d > 0 ? 'up' : 'down' }, (d > 0 ? ' +' : ' ') + d) : '')));
      });
      if (needs) {
        const miss = Object.entries(needs).filter(([k, n]) => v[k] < n);
        presetNote.innerHTML = '';
        presetNote.append(h('p', { style: { margin: '8px 0 0' } }, presetWhy),
          h('p', { style: { margin: '6px 0 0', fontWeight: 700, color: miss.length ? 'var(--warn)' : 'var(--good)' } },
            miss.length ? `Still short on: ${miss.map(([k]) => Q()[k].name).join(', ')} — try switching more tools on.` : '✅ This design meets every need (marked with ▮ on the bars).'));
      }
    }
    function changed(id, v) {
      SD.store.set('terms-lab', [...on]);
      const now = values();
      const deltas = {};
      for (const k in now) if (now[k] !== prev[k]) deltas[k] = now[k] - prev[k];
      prev = now;
      const t = K()[id];
      const parts = Object.entries(t.effects).map(([q, [d, why]]) => `<b>${Q()[q].name}</b> ${v ? (d > 0 ? '+' : '') + d : (d > 0 ? '−' : '+') + Math.abs(d)} <span class="muted">(${why})</span>`);
      log.add(`${v ? '➕ Added' : '➖ Removed'} ${t.emoji} <b>${t.name}</b>: ${parts.join(' · ')}`, v ? 'good' : '');
      renderMeters(deltas);
      SD.after(() => renderMeters(), 1600);
    }
    T().presets.forEach((p) => presetBar.append(h('button', { type: 'button', class: 'btn', onclick: () => {
      on.clear(); p.on.forEach((x) => on.add(x));
      needs = p.needs; presetWhy = p.why;
      SD.store.set('terms-lab', [...on]);
      prev = values();
      renderToggles(); renderMeters();
      log.add(`🎯 Loaded “${p.name}”. Bars with ▮ show what this product needs.`, 'good');
    } }, p.name)));
    presetBar.append(h('button', { type: 'button', class: 'btn', onclick: () => { on.clear(); needs = null; presetNote.innerHTML = ''; prev = values(); SD.store.set('terms-lab', []); renderToggles(); renderMeters(); log.add('↺ Back to one server + one database.'); } }, '↺ Start over'));
    renderToggles(); renderMeters();
    log.add('Tip: tap a bar or ⓘ to read about it. Notice how almost every tool lowers Simplicity or Cost.');
  }

  // ================= PAIRS =================
  function renderPairs(body, pick) {
    const FAM = [
      { title: 'Availability · Reliability · Durability · Resilience · Fault tolerance', sub: 'The “it didn’t break” family — five different promises.', w: 'sorter', ids: ['availability', 'reliability', 'durability', 'resilience', 'fault-tolerance', 'consistency'] },
      { title: 'Latency · Throughput · Bandwidth', sub: 'The “speed” family — how long vs how many vs how wide.', w: 'pipe', ids: ['latency', 'throughput'] },
      { title: 'Performance · Scalability · Elasticity', sub: 'Fast today vs can grow vs grows and shrinks by itself.', w: 'elastic', ids: ['scalability', 'elasticity', 'cost'] },
      { title: 'Redundancy · Replication · Failover · Backups', sub: 'Four safety nets that catch different falls.', w: 'disaster', ids: ['fault-tolerance', 'availability', 'durability'] },
      { title: 'RPO · RTO · MTTR · MTBF', sub: 'The clock words of an outage.', w: 'incident', ids: ['durability', 'resilience', 'reliability'] },
      { title: 'SLI · SLO · SLA (and error budgets)', sub: 'What you measure, what you aim for, what you promise.', w: 'sla', ids: ['availability', 'reliability'] },
      { title: 'Consistency (CAP) vs Consistency (ACID)', sub: 'Same word, two different meanings.', w: 'cap-acid', ids: ['consistency'] },
    ];
    FAM.forEach((f, i) => {
      const box = h('div');
      const det = h('details', { class: 'card pair-card', open: i === 0 },
        h('summary', null, h('span', { class: 'pair-n' }, i + 1), h('span', null, h('b', null, f.title), h('div', { class: 'small muted' }, f.sub))),
        h('div', { class: 'tchips', style: { margin: '10px 0' } }, f.ids.map((q) => qChip(q, pick))), box);
      body.append(det);
      let built = false;
      const build = () => { if (built || !det.open) return; built = true; SD.termWidgets[f.w](box); };
      det.addEventListener('toggle', build);
      build();
    });
  }

  // ================= SAY IT =================
  function renderSay(body, pick) {
    // sentence builder
    let qid = 'latency', tid = null;
    const qBar = h('div', { class: 'tchips' });
    const tBar = h('div', { class: 'tchips' });
    const out = h('div', { class: 'say-out' });
    body.append(h('div', { class: 'card' },
      h('h2', null, '🧱 Build a design-review sentence'),
      h('p', { class: 'muted' }, 'The golden pattern for interviews and meetings: “To improve X, I’d add Y because…; the trade-off is Z; I’d soften it by…”.'),
      h('div', { class: 'mini-title' }, '1. What do you want to improve?'), qBar,
      h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '2. Pick a tool that improves it'), tBar,
      out));
    function draw() {
      qBar.innerHTML = '';
      Object.entries(Q()).forEach(([id, q]) => { if (!effectsOn(id).some((e) => e.d > 0)) return; qBar.append(h('button', { type: 'button', class: 'tchip q' + (id === qid ? ' on' : ''), 'data-cat': T().groups[q.group].color, onclick: () => { qid = id; tid = null; draw(); } }, q.emoji, ' ', q.name)); });
      const ups = effectsOn(qid).filter((e) => e.d > 0).sort((a, b) => b.d - a.d);
      if (!tid || !ups.some((e) => e.id === tid)) tid = ups[0].id;
      tBar.innerHTML = '';
      ups.forEach((e) => tBar.append(h('button', { type: 'button', class: 'tchip k' + (e.id === tid ? ' on' : ''), onclick: () => { tid = e.id; draw(); } }, K()[e.id].emoji, ' ', K()[e.id].name, ' ', h('small', null, '+' + e.d))));
      out.innerHTML = '';
      out.append(h('div', { class: 'mini-title', style: { marginTop: '14px' } }, '3. Say this 👇'), h('div', { class: 'say-big' }, sentence(tid, qid)));
    }
    draw();

    body.append(h('div', { class: 'section-title', style: { marginTop: '28px' } }, '❌ → ✅ Common mix-ups (and how seniors say it)'),
      h('div', { class: 'wr-list' }, T().wrongRight.map(([w, r]) => h('div', { class: 'card wr' }, h('div', { class: 'wr-w' }, '❌ ', w), h('div', { class: 'wr-r' }, '✅ ', r)))));

    body.append(h('div', { class: 'section-title', style: { marginTop: '28px' } }, '📒 Phrasebook — real sentences for every word'),
      h('div', { class: 'followups' }, Object.entries(Q()).map(([id, q]) => h('details', { class: 'card fu' },
        h('summary', null, q.emoji, ' ', q.name, h('span', { class: 'muted small' }, ' — ', q.hook)),
        h('div', { style: { padding: '0 16px 14px' } }, q.say.map((x) => h('div', { class: 'say-line' }, x)),
          h('button', { type: 'button', class: 'btn', style: { marginTop: '8px' }, onclick: () => pick('q', id) }, 'Open details'))))));
  }

  // ================= QUIZ =================
  function renderQuiz(body) {
    const qs = Object.entries(Q());
    const ts = Object.entries(K());
    const ms = Object.entries(M());
    const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    const opts = (right, pool) => shuffle([right, ...shuffle(pool.filter((x) => x !== right)).slice(0, 3)]);
    const qNames = qs.map(([, q]) => q.name);
    function make() {
      const kind = Math.floor(Math.random() * 5);
      if (kind === 0) { const [, q] = qs[Math.floor(Math.random() * qs.length)]; return { p: `Which word means: “${q.short}”`, a: q.name, o: opts(q.name, qNames), why: q.hook }; }
      if (kind === 1) { const [, q] = qs[Math.floor(Math.random() * qs.length)]; return { p: `🍽️ In the restaurant: “${q.analogy}” — which word is that?`, a: q.name, o: opts(q.name, qNames), why: q.short }; }
      if (kind === 2) { const [, t] = ts[Math.floor(Math.random() * ts.length)]; const best = Object.entries(t.effects).sort((a, b) => b[1][0] - a[1][0])[0]; const a = Q()[best[0]].name; return { p: `Adding ${t.emoji} ${t.name} MOST improves…`, a, o: opts(a, qNames.filter((n) => !Object.keys(t.effects).some((k) => Q()[k].name === n && t.effects[k][0] >= best[1][0]))), why: `${t.name}: ${best[1][1]}.` }; }
      if (kind === 3) { const cands = ts.filter(([, t]) => Object.values(t.effects).some(([d]) => d < 0)); const [, t] = cands[Math.floor(Math.random() * cands.length)]; const worst = Object.entries(t.effects).filter(([, [d]]) => d < 0).sort((a, b) => a[1][0] - b[1][0])[0]; const a = Q()[worst[0]].name; return { p: `What does ${t.emoji} ${t.name} usually COST you?`, a, o: opts(a, qNames.filter((n) => !Object.keys(t.effects).some((k) => Q()[k].name === n))), why: `${worst[1][1]} — ${t.mitigate}.` }; }
      const [, m] = ms[Math.floor(Math.random() * ms.length)]; const a = Q()[m.q[0]].name; return { p: `“${m.name}” (${m.short}) mainly tells you about…`, a, o: opts(a, qNames.filter((n) => !m.q.some((k) => Q()[k].name === n))), why: `Example: ${m.example}.` };
    }
    let n = 0, score = 0, cur = null, streak = 0;
    const card = h('div', { class: 'card recall-big' });
    const status = h('div', { class: 'muted small', style: { textAlign: 'center', marginTop: '8px' } });
    body.append(h('div', { class: 'recall-card' }, card, status));
    function next() {
      cur = make(); n++;
      card.innerHTML = '';
      const res = h('div');
      card.append(h('div', { class: 'kind' }, `Question ${n}`), h('div', { class: 'prompt' }, cur.p),
        h('div', { class: 'quiz-opts' }, cur.o.map((o) => h('button', { type: 'button', class: 'btn big', onclick: (e) => {
          if (res.childNodes.length) return;
          const ok = o === cur.a;
          if (ok) { score++; streak++; } else streak = 0;
          e.currentTarget.classList.add(ok ? 'good' : 'bad');
          card.querySelectorAll('.quiz-opts .btn').forEach((b) => { if (b.textContent === cur.a) b.classList.add('right'); });
          res.append(h('div', { class: 'reveal' }, ok ? '✅ Right! ' : `❌ It’s ${cur.a}. `, cur.why), h('button', { type: 'button', class: 'btn primary', style: { marginTop: '10px' }, onclick: next }, 'Next →'));
          status.textContent = `Score ${score} / ${n}` + (streak >= 3 ? ` · 🔥 ${streak} in a row` : '');
        } }, o))), res);
    }
    next();
  }
})(window.SD);
