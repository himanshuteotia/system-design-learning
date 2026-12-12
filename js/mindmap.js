// Interactive mind map: every concept is a bubble, every arrow is "this led to that".
(function (SD) {
  'use strict';
  const { h, s } = SD;
  const R = 34;

  SD.pages.map = (app, focusId) => {
    app.append(h('div', { class: 'page-head' },
      h('h1', null, '🗺️ Mind map'),
      h('p', { class: 'lead' }, 'Every bubble is an idea. Every arrow means “this problem led to that idea”. Tap a bubble to light up its friends, then walk the chain from the side panel. Drag bubbles around, scroll to zoom.')));

    const svg = s('svg', { class: 'mindmap' });
    const panel = h('aside', { class: 'card map-panel' });
    const tools = h('div', { class: 'map-tools' });
    const legend = h('div', { class: 'map-legend' });
    const canvas = h('div', { class: 'card map-canvas' }, svg, tools, legend);
    app.append(h('div', { class: 'map-layout' }, canvas, panel));

    // ----- build graph -----
    const nodes = SD.concepts.map((c) => ({ c, id: c.id, x: 0, y: 0, vx: 0, vy: 0 }));
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const links = SD.links.map((l) => ({ ...l, a: byId[l.from], b: byId[l.to] }));
    const hiddenCats = new Set();

    function layout() {
      const cats = Object.keys(SD.cats);
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      nodes.forEach((n) => {
        const ang = (cats.indexOf(n.c.cat) / cats.length) * Math.PI * 2;
        n.x = Math.cos(ang) * 300 + (rnd() - 0.5) * 120;
        n.y = Math.sin(ang) * 220 + (rnd() - 0.5) * 120;
        n.vx = n.vy = 0;
      });
      // A small force simulation: bubbles push apart, arrows pull together.
      for (let it = 0; it < 600; it++) {
        const alpha = Math.max(0.08, 1 - it / 600);
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j];
            let dx = b.x - a.x, dy = b.y - a.y;
            const d2 = Math.max(dx * dx + dy * dy, 400);
            const f = (15000 / d2) * alpha;
            const d = Math.sqrt(d2);
            dx /= d; dy /= d;
            a.vx -= dx * f; a.vy -= dy * f; b.vx += dx * f; b.vy += dy * f;
          }
        }
        links.forEach(({ a, b }) => {
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.max(Math.hypot(dx, dy), 1);
          const f = (d - 150) * 0.03 * alpha;
          a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
        });
        nodes.forEach((n) => {
          n.vx -= n.x * 0.003 * alpha; n.vy -= n.y * 0.005 * alpha;
          n.vx *= 0.6; n.vy *= 0.6;
          n.x += n.vx; n.y += n.vy;
        });
      }
    }

    const saved = SD.store.get('map-pos', null);
    if (saved && nodes.every((n) => saved[n.id])) nodes.forEach((n) => { [n.x, n.y] = saved[n.id]; });
    else layout();
    const savePos = () => SD.store.set('map-pos', Object.fromEntries(nodes.map((n) => [n.id, [Math.round(n.x), Math.round(n.y)]])));

    // ----- draw -----
    const defs = s('defs', null,
      s('marker', { id: 'mm-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
        s('path', { d: 'M0,0 L10,5 L0,10 z', style: { fill: 'var(--muted)' } })),
      s('marker', { id: 'mm-arrow-on', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' },
        s('path', { d: 'M0,0 L10,5 L0,10 z', style: { fill: 'var(--accent)' } })));
    const view = s('g');
    const gE = s('g'), gL = s('g'), gN = s('g');
    view.append(gE, gN, gL);
    svg.append(defs, view);

    links.forEach((l) => {
      l.el = s('path', { class: 'mm-edge', 'marker-end': 'url(#mm-arrow)' });
      l.lbl = s('text', { class: 'mm-elabel' }, l.label);
      gE.append(l.el); gL.append(l.lbl);
    });
    nodes.forEach((n) => {
      n.okG = s('g', { transform: `translate(${R * 0.72},${-R * 0.72})` }, s('circle', { r: 10, class: 'ok' }), s('text', { class: 'ok-t' }, '✓'));
      n.el = s('g', { class: 'mm-node', 'data-cat': n.c.cat, tabindex: 0 },
        s('circle', { r: R + 7, class: 'ring' }),
        s('circle', { r: R, class: 'body' }),
        s('text', { class: 'emo' }, n.c.emoji),
        s('text', { class: 'lbl', y: R + 18 }, n.c.title.replace('Databases: ', '').replace('Vertical vs Horizontal ', '')),
        n.okG);
      gN.append(n.el);
    });

    function draw() {
      nodes.forEach((n) => {
        n.el.setAttribute('transform', `translate(${n.x},${n.y})`);
        n.okG.style.display = SD.done.has(n.id) ? '' : 'none';
      });
      links.forEach((l) => {
        const { a, b } = l;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.max(Math.hypot(dx, dy), 1);
        const ux = dx / d, uy = dy / d;
        // slight curve so two-way arrows don't overlap
        const mx = (a.x + b.x) / 2 - uy * 18, my = (a.y + b.y) / 2 + ux * 18;
        const x1 = a.x + ux * (R + 3), y1 = a.y + uy * (R + 3);
        const x2 = b.x - ux * (R + 6), y2 = b.y - uy * (R + 6);
        l.el.setAttribute('d', `M${x1},${y1} Q${mx},${my} ${x2},${y2}`);
        l.lbl.setAttribute('x', mx * 0.5 + (a.x + b.x) / 4);
        l.lbl.setAttribute('y', my * 0.5 + (a.y + b.y) / 4);
      });
    }

    // ----- view box (pan / zoom) -----
    let vb = { x: 0, y: 0, w: 1000, h: 700 };
    const applyVB = () => svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    function fit() {
      const vis = nodes.filter((n) => !hiddenCats.has(n.c.cat));
      const xs = vis.map((n) => n.x), ys = vis.map((n) => n.y);
      const pad = 80;
      const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad + 20;
      const rect = svg.getBoundingClientRect();
      const aspect = rect.width / Math.max(rect.height, 1) || 1.4;
      let w = maxX - minX, hh = maxY - minY;
      if (w / hh < aspect) w = hh * aspect; else hh = w / aspect;
      vb = { x: (minX + maxX) / 2 - w / 2, y: (minY + maxY) / 2 - hh / 2, w, h: hh };
      applyVB();
    }
    function toSvg(e) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    function zoom(factor, cx, cy) {
      if (cx == null) { cx = vb.x + vb.w / 2; cy = vb.y + vb.h / 2; }
      const nw = Math.min(Math.max(vb.w * factor, 300), 4000);
      const k = nw / vb.w;
      vb = { x: cx - (cx - vb.x) * k, y: cy - (cy - vb.y) * k, w: nw, h: vb.h * k };
      applyVB();
    }
    svg.addEventListener('wheel', (e) => { e.preventDefault(); const p = toSvg(e); zoom(e.deltaY > 0 ? 1.12 : 0.89, p.x, p.y); }, { passive: false });

    // drag nodes / pan background
    let drag = null;
    svg.addEventListener('pointerdown', (e) => {
      const g = e.target.closest('.mm-node');
      const p = toSvg(e);
      drag = g ? { node: nodes.find((n) => n.el === g), ox: p.x, oy: p.y, moved: 0 } : { pan: true, sx: e.clientX, sy: e.clientY, vb0: { ...vb }, moved: 0 };
      if (drag.node) { drag.nx = drag.node.x; drag.ny = drag.node.y; }
      svg.setPointerCapture(e.pointerId);
      if (drag.pan) svg.classList.add('panning');
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) { // hover preview
        const g = e.target.closest && e.target.closest('.mm-node');
        if (!selected) highlight(g ? nodes.find((n) => n.el === g).id : null, true);
        return;
      }
      if (drag.node) {
        const p = toSvg(e);
        drag.moved += Math.abs(p.x - drag.ox) + Math.abs(p.y - drag.oy) > 6 ? 1 : 0;
        drag.node.x = drag.nx + (p.x - drag.ox); drag.node.y = drag.ny + (p.y - drag.oy);
        draw();
      } else {
        const rect = svg.getBoundingClientRect();
        const k = vb.w / rect.width;
        const dx = (e.clientX - drag.sx) * k, dy = (e.clientY - drag.sy) * k;
        if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = 1;
        vb = { ...drag.vb0, x: drag.vb0.x - dx, y: drag.vb0.y - dy };
        applyVB();
      }
    });
    svg.addEventListener('pointerup', () => {
      if (!drag) return;
      if (drag.node) { if (drag.moved) savePos(); else select(drag.node.id); }
      else if (!drag.moved) select(null);
      svg.classList.remove('panning');
      drag = null;
    });
    svg.addEventListener('keydown', (e) => {
      const g = e.target.closest('.mm-node');
      if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(nodes.find((n) => n.el === g).id); }
    });

    // ----- highlight / select -----
    let selected = null;
    function highlight(id) {
      const nb = new Set(id ? [id] : []);
      if (id) links.forEach((l) => { if (l.from === id) nb.add(l.to); if (l.to === id) nb.add(l.from); });
      nodes.forEach((n) => {
        const hidden = hiddenCats.has(n.c.cat);
        n.el.style.display = hidden ? 'none' : '';
        n.el.classList.toggle('dim', !!id && !nb.has(n.id));
        n.el.classList.toggle('sel', n.id === id);
      });
      links.forEach((l) => {
        const hidden = hiddenCats.has(l.a.c.cat) || hiddenCats.has(l.b.c.cat);
        l.el.style.display = l.lbl.style.display = hidden ? 'none' : '';
        const on = !!id && (l.from === id || l.to === id);
        l.el.classList.toggle('on', on); l.lbl.classList.toggle('on', on);
        l.el.setAttribute('marker-end', on ? 'url(#mm-arrow-on)' : 'url(#mm-arrow)');
        l.el.classList.toggle('dim', !!id && !on); l.lbl.classList.toggle('dim', !!id && !on);
      });
    }

    function linkItem(c, why, dir) {
      return h('a', { class: 'link-item', 'data-cat': c.cat, href: '#/map/' + c.id, onclick: (e) => { e.preventDefault(); select(c.id); } },
        h('span', { class: 'li-emoji' }, c.emoji),
        h('span', null, h('div', { class: 'li-title' }, (dir === 'in' ? '⬅ ' : '➡ ') + c.title), h('div', { class: 'li-why' }, why)));
    }

    function select(id) {
      selected = id;
      highlight(id);
      panel.innerHTML = '';
      if (!id) {
        panel.append(
          h('h2', null, '👆 Tap a bubble'),
          h('p', { class: 'muted' }, 'Arrows read like a sentence: “Client & Server → too many clients → Scaling”. Follow them and you are reading the story of why each thing exists.'),
          h('button', { class: 'btn primary', type: 'button', onclick: () => select('client-server') }, 'Start at 🖥️ Client & Server'),
          h('div', { class: 'sub' }, 'Colours'),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } }, Object.entries(SD.cats).map(([k, v]) =>
            h('div', { 'data-cat': k, class: 'small' }, h('span', { class: 'cat-dot' }), ' ', v.emoji, ' ', h('b', null, v.name)))),
          h('div', { class: 'sub' }, 'Tips'),
          h('p', { class: 'small muted' }, 'A green ✓ means you marked the lesson as understood. Click a colour at the bottom of the map to hide or show that group.'));
        return;
      }
      const c = SD.byId[id];
      const incoming = links.filter((l) => l.to === id);
      const outgoing = links.filter((l) => l.from === id);
      panel.append(
        h('h2', null, h('span', { class: 'mp-emoji' }, c.emoji), c.title),
        h('span', { class: 'cat-chip', 'data-cat': c.cat }, SD.cats[c.cat].emoji, ' ', SD.cats[c.cat].name),
        h('p', { style: { marginTop: '10px', fontWeight: 600 } }, c.oneLine),
        h('p', { class: 'small muted' }, c.analogy.emoji, ' ', c.analogy.text),
        incoming.length ? h('div', { class: 'sub' }, 'Exists because of') : '',
        h('div', null, incoming.map((l) => linkItem(SD.byId[l.from], l.label, 'in'))),
        outgoing.length ? h('div', { class: 'sub' }, 'Which leads to') : '',
        h('div', null, outgoing.map((l) => linkItem(SD.byId[l.to], l.label, 'out'))),
        h('div', { style: { display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' } },
          h('a', { class: 'btn primary', href: '#/learn/' + id }, 'Open lesson & play →')));
    }

    // ----- tools + legend -----
    tools.append(
      h('button', { class: 'icon-btn', type: 'button', title: 'Zoom in', onclick: () => zoom(0.8) }, '＋'),
      h('button', { class: 'icon-btn', type: 'button', title: 'Zoom out', onclick: () => zoom(1.25) }, '－'),
      h('button', { class: 'icon-btn', type: 'button', title: 'Fit to screen', onclick: fit }, '⤢'),
      h('button', { class: 'icon-btn', type: 'button', title: 'Show all arrow labels', onclick: () => svg.classList.toggle('show-labels') }, '🏷️'),
      h('button', { class: 'icon-btn', type: 'button', title: 'Re-arrange bubbles', onclick: () => { layout(); savePos(); draw(); fit(); } }, '🔀'));
    Object.entries(SD.cats).forEach(([k, v]) => {
      const b = h('button', { type: 'button', 'data-cat': k, onclick: () => {
        hiddenCats.has(k) ? hiddenCats.delete(k) : hiddenCats.add(k);
        b.classList.toggle('off', hiddenCats.has(k));
        highlight(selected);
      } }, h('span', { class: 'cat-dot' }), v.name);
      legend.append(b);
    });

    draw();
    requestAnimationFrame(fit);
    const onResize = () => fit();
    window.addEventListener('resize', onResize);
    SD.onLeave(() => window.removeEventListener('resize', onResize));
    select(focusId && SD.byId[focusId] ? focusId : null);
  };
})(window.SD);
