// Interview engine: question registry + reusable interactive diagrams.
(function (SD) {
  'use strict';
  const { h, s } = SD;

  SD.iqCats = {
    fundamentals: { name: 'Fundamentals', emoji: '🌱', color: 'basics' },
    scaling: { name: 'Scaling & Traffic', emoji: '📈', color: 'scale' },
    caching: { name: 'Caching', emoji: '⚡', color: 'speed' },
    data: { name: 'Databases & Storage', emoji: '🗄️', color: 'data' },
    messaging: { name: 'Messaging & Events', emoji: '📬', color: 'comm' },
    distributed: { name: 'Distributed Systems & Reliability', emoji: '🛡️', color: 'safety' },
    design: { name: 'Design a System', emoji: '🏗️', color: 'design' },
  };
  SD.iq = [];
  SD.iqAdd = (list) => { list.forEach((q) => SD.iq.push(q)); };
  SD.iqById = () => Object.fromEntries(SD.iq.map((q) => [q.id, q]));

  SD.iqDone = {
    all() { return SD.store.get('iq-done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) { const d = this.all(); if (d[id]) delete d[id]; else d[id] = Date.now(); SD.store.set('iq-done', d); SD.iqPill(); return !!d[id]; },
  };
  SD.iqPill = () => {
    const p = document.getElementById('iq-pill');
    if (p) p.textContent = `✓ ${SD.iq.filter((q) => SD.iqDone.has(q.id)).length} / ${SD.iq.length}`;
  };

  // ------------------------------------------------------------------
  // Diagrams. A spec is plain data, so questions stay easy to write:
  //   { type: 'flow', w, h, nodes: { id: {x, y, e, l} }, edges: [[a, b, label?, dashed?]], steps: [{ t, hl, path }] }
  //   { type: 'tabs', tabs: [{ name, d: <spec> }] }
  //   { type: 'sim', id: '<notes playground id>' }
  //   { type: 'widget', id: '<widget id>', opts }
  //   { type: 'svg', svg: '<svg …>', cap: 'caption html' }   (static figure, colours from CSS tokens)
  // ------------------------------------------------------------------
  SD.diag = {};
  SD.widgets = {};

  SD.diag.render = (root, spec) => {
    if (!spec) return;
    if (spec.type === 'flow') return flow(root, spec);
    if (spec.type === 'tabs') return tabs(root, spec);
    if (spec.type === 'svg') {
      root.append(h('figure', { class: 'card tx-fig' }, h('div', { class: 'tx-scroll', html: spec.svg }), spec.cap ? h('figcaption', { html: spec.cap }) : null));
      return;
    }
    if (spec.type === 'sim') {
      const box = h('div', { class: 'card sim' });
      root.append(box);
      if (SD.sims[spec.id]) SD.sims[spec.id](box);
      return;
    }
    if (spec.type === 'widget') {
      const box = h('div', { class: 'card sim' });
      root.append(box);
      if (SD.widgets[spec.id]) SD.widgets[spec.id](box, spec.opts || {});
      else box.append('Missing widget: ' + spec.id);
    }
  };

  function tabs(root, spec) {
    const body = h('div');
    let cur = 0;
    const bar = h('div', { class: 'pills', style: { marginBottom: '10px' } });
    spec.tabs.forEach((t, i) => bar.append(h('button', { type: 'button', class: 'pill-btn' + (i === 0 ? ' on' : ''), onclick: () => show(i) }, t.name)));
    root.append(bar, body);
    function show(i) {
      cur = i;
      [...bar.children].forEach((b, k) => b.classList.toggle('on', k === cur));
      body.innerHTML = '';
      SD.diag.render(body, spec.tabs[i].d);
    }
    show(0);
  }

  function flow(root, spec) {
    const alive = SD.alive();
    const W = spec.w || 900, H = spec.h || 360;
    const card = h('div', { class: 'card flow-card' });
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'arch flow-svg' });
    const gE = s('g'), gL = s('g'), gN = s('g'), gFx = s('g');
    svg.append(gE, gL, gN, gFx);
    const text = h('div', { class: 'flow-text' });
    const counter = h('span', { class: 'mini-title', style: { margin: 0 } });
    const prev = h('button', { class: 'btn', type: 'button', onclick: () => go(i - 1) }, '←');
    const next = h('button', { class: 'btn primary', type: 'button', onclick: () => go(i + 1) }, 'Next →');
    const play = h('button', { class: 'btn', type: 'button', onclick: () => playAll() }, '▶ Play');
    const steps = spec.steps || [];
    card.append(svg, steps.length ? h('div', { class: 'flow-bottom' }, text,
      h('div', { class: 'flow-ctrl' }, counter, h('span', { style: { flex: 1 } }), prev, play, next)) : '');
    root.append(card);

    const N = spec.nodes;
    const edges = (spec.edges || []).map(([a, b, label, dashed]) => {
      const A = N[a], B = N[b];
      const el = s('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'arch-edge' + (dashed ? ' dashed' : '') });
      gE.append(el);
      if (label) gL.append(s('text', { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - 6, class: 'flow-elabel' }, label));
      return { a, b, el };
    });
    const nodes = {};
    for (const id in N) {
      const n = N[id];
      const w = n.w || 120, hh = n.h || 56;
      const g = s('g', { class: 'arch-node' + (n.ghost ? ' ghost' : ''), transform: `translate(${n.x},${n.y})` },
        s('g', { class: 'inner' },
          s('rect', { x: -w / 2, y: -hh / 2, width: w, height: hh, rx: 13 }),
          n.e ? s('text', { class: 'emo', y: -3 }, n.e) : null,
          s('text', { class: 'lbl', y: n.e ? 17 : 5 }, n.l)));
      gN.append(g);
      nodes[id] = g;
    }

    let i = 0, playing = false;
    async function go(k, fromPlay) {
      if (!steps.length || k < 0 || k >= steps.length) return;
      if (!fromPlay) playing = false;
      i = k;
      const st = steps[i];
      for (const id in nodes) {
        nodes[id].classList.toggle('hl', (st.hl || []).includes(id));
        nodes[id].classList.toggle('broken', (st.bad || []).includes(id));
      }
      const pairs = new Set();
      const p = st.path || [];
      for (let j = 0; j < p.length - 1; j++) { pairs.add(p[j] + '|' + p[j + 1]); pairs.add(p[j + 1] + '|' + p[j]); }
      edges.forEach((e) => e.el.classList.toggle('on', pairs.has(e.a + '|' + e.b)));
      text.innerHTML = st.t;
      counter.textContent = `Step ${i + 1} / ${steps.length}`;
      prev.disabled = i === 0; next.disabled = i === steps.length - 1;
      await dot(p, st.label || '');
    }
    async function dot(path, label) {
      gFx.innerHTML = '';
      if (path.length < 2) return;
      const c = s('circle', { r: 8, class: 'arch-dot' });
      const tx = s('text', { class: 'arch-dot-label' }, label);
      gFx.append(c, tx);
      for (let j = 0; j < path.length - 1; j++) {
        const A = N[path[j]], B = N[path[j + 1]];
        const dur = Math.max(420, Math.hypot(B.x - A.x, B.y - A.y) * 2.2);
        const t0 = performance.now();
        await new Promise((res) => {
          (function frame(now) {
            if (!alive() || !c.isConnected) return res();
            const k = Math.min(1, (now - t0) / dur);
            const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            const x = A.x + (B.x - A.x) * e, y = A.y + (B.y - A.y) * e;
            c.setAttribute('cx', x); c.setAttribute('cy', y);
            tx.setAttribute('x', x); tx.setAttribute('y', y - 13);
            if (k < 1) requestAnimationFrame(frame); else res();
          })(performance.now());
        });
        if (!alive() || !c.isConnected) return;
      }
    }
    async function playAll() {
      if (playing) { playing = false; play.textContent = '▶ Play'; return; }
      playing = true; play.textContent = '⏸ Pause';
      for (let k = i === steps.length - 1 ? 0 : i; k < steps.length && playing && alive(); k++) {
        await go(k, true);
        await SD.sleep(1500);
      }
      playing = false; play.textContent = '▶ Play';
    }
    if (steps.length) go(0);
  }

  // ------------------------------------------------------------------
  // Side-by-side comparison table. Hover/tap a column to focus it.
  // ------------------------------------------------------------------
  SD.diag.compare = (root, cmp) => {
    const table = h('table', { class: 'cmp-table' });
    table.append(h('tr', null, h('th', null, ''), cmp.cols.map((c, i) => h('th', { 'data-col': i }, c))));
    cmp.rows.forEach(([label, ...vals]) => table.append(h('tr', null,
      h('td', { class: 'cmp-label' }, label),
      vals.map((v, i) => h('td', { 'data-col': i, html: v })))));
    table.addEventListener('mouseover', (e) => {
      const cell = e.target.closest('[data-col]');
      table.querySelectorAll('[data-col]').forEach((c) => c.classList.toggle('focus', !!cell && c.dataset.col === cell.dataset.col));
    });
    table.addEventListener('mouseleave', () => table.querySelectorAll('.focus').forEach((c) => c.classList.remove('focus')));
    root.append(h('div', { class: 'card cmp-wrap' }, table));
  };

  // "Which would you pick?" mini game: [[scenario, answerIndex, why], ...]
  SD.diag.pick = (root, cols, items) => {
    let i = 0, score = 0, done = false;
    const box = h('div', { class: 'card game-card' });
    root.append(box);
    function render() {
      const [sc, ans, why] = items[i];
      box.innerHTML = '';
      const out = h('div', { class: 'answer' });
      box.append(
        h('div', { class: 'mini-title' }, `Scenario ${i + 1} / ${items.length} · score ${score}`),
        h('div', { class: 'scenario' }, sc),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, cols.map((c, k) => h('button', {
          class: 'btn', type: 'button', onclick: () => {
            if (done) return;
            done = true;
            if (k === ans) score++;
            out.innerHTML = `${k === ans ? '✅ Yes —' : '❌ Better: <b>' + cols[ans] + '</b> —'} ${why} `;
            out.append(h('button', { class: 'btn', type: 'button', onclick: () => { i = (i + 1) % items.length; if (!i) score = 0; done = false; render(); } }, i < items.length - 1 ? 'Next →' : 'Again ↺'));
          },
        }, c))),
        out);
    }
    render();
  };
})(window.SD);
