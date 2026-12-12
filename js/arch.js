// The big architecture diagram used by "The Story" and "The Journey".
(function (SD) {
  'use strict';
  const { h, s } = SD;

  // Every box that can appear. `from` = the story chapter where it first shows up.
  const NODES = {
    users: { x: 70, y: 240, e: '👥', l: 'Users', c: 'client-server', from: 0 },
    dns: { x: 230, y: 70, e: '📖', l: 'DNS', c: 'dns', from: 0 },
    cdn: { x: 230, y: 410, e: '🌍', l: 'CDN', c: 'cdn', from: 5 },
    rl: { x: 370, y: 240, e: '🪣', l: 'Rate limiter', c: 'rate-limiting', from: 9 },
    lb: { x: 510, y: 240, e: '🚦', l: 'Load balancer', c: 'load-balancer', from: 2 },
    s1: { x: 670, y: 240, e: '🖥️', l: 'Server 1', c: 'stateless', from: 0 },
    s2: { x: 670, y: 125, e: '🖥️', l: 'Server 2', c: 'stateless', from: 2 },
    s3: { x: 670, y: 355, e: '🖥️', l: 'Server 3', c: 'stateless', from: 2 },
    cache: { x: 850, y: 80, e: '⚡', l: 'Cache', c: 'caching', from: 3 },
    db: { x: 850, y: 240, e: '🗄️', l: 'Database', c: 'database', from: 1 },
    r1: { x: 985, y: 190, e: '🗄️', l: 'Replica', c: 'replication', from: 6 },
    r2: { x: 985, y: 290, e: '🗄️', l: 'Replica', c: 'replication', from: 6 },
    queue: { x: 850, y: 410, e: '📬', l: 'Queue', c: 'message-queue', from: 8 },
    worker: { x: 985, y: 410, e: '👷', l: 'Workers', c: 'message-queue', from: 8 },
  };

  // Labels that change as the story goes on.
  function labelAt(id, step) {
    if (id === 's1' && step === 0) return 'Server (app+DB)';
    if (id === 's1' && step === 1) return 'Server';
    if (id === 'cache') return step === 3 ? 'Session store' : 'Cache';
    if (id === 'db') return step >= 7 ? 'Sharded DB' : step >= 6 ? 'Primary DB' : 'Database';
    return NODES[id].l;
  }

  // [a, b, firstStep, lastStep?, dashed?]
  const EDGES = [
    ['users', 'dns', 0], ['users', 's1', 0, 1], ['s1', 'db', 1],
    ['users', 'lb', 2, 8], ['lb', 's1', 2], ['lb', 's2', 2], ['lb', 's3', 2],
    ['s2', 'db', 2], ['s3', 'db', 2],
    ['s1', 'cache', 3], ['s2', 'cache', 3], ['s3', 'cache', 3],
    ['users', 'cdn', 5],
    ['db', 'r1', 6, null, true], ['db', 'r2', 6, null, true],
    ['s1', 'queue', 8], ['s3', 'queue', 8], ['queue', 'worker', 8, null, true],
    ['users', 'rl', 9], ['rl', 'lb', 9],
  ];

  SD.arch = function (container) {
    const alive = SD.alive();
    const svg = s('svg', { viewBox: '0 0 1060 480', class: 'arch', role: 'img', 'aria-label': 'Architecture diagram' });
    const gE = s('g'), gN = s('g'), gFx = s('g');
    svg.append(gE, gN, gFx);
    container.append(svg);

    const edgeEls = EDGES.map(([a, b, f, t, dashed]) => {
      const A = NODES[a], B = NODES[b];
      const el = s('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'arch-edge' + (dashed ? ' dashed' : '') });
      gE.append(el);
      return { a, b, f, t: t == null ? 99 : t, el };
    });

    const nodeEls = {};
    for (const id in NODES) {
      const n = NODES[id];
      const lbl = s('text', { class: 'lbl', y: 18 }, n.l);
      // outer <g> places the box; inner <g> is free to animate (CSS transforms would override the placement)
      const g = s('g', { class: 'arch-node', transform: `translate(${n.x},${n.y})` },
        s('title', null, `${SD.byId[n.c].title} — click to open the lesson`),
        s('g', { class: 'inner' },
          s('rect', { x: -58, y: -28, width: 116, height: 56, rx: 13 }),
          s('text', { class: 'emo', y: -2 }, n.e),
          lbl));
      g.addEventListener('click', () => { location.hash = '#/learn/' + n.c; });
      gN.append(g);
      nodeEls[id] = { g, lbl, n };
    }

    let step = 99;
    const api = {
      svg,
      setStep(st, fresh = true) {
        step = st;
        for (const id in nodeEls) {
          const { g, lbl, n } = nodeEls[id];
          g.classList.toggle('hidden', n.from > st);
          g.classList.toggle('fresh', fresh && n.from === st && st > 0);
          lbl.textContent = labelAt(id, st);
        }
        edgeEls.forEach((e) => e.el.classList.toggle('hidden', e.f > st || e.t < st));
      },
      highlight(ids = [], path = []) {
        for (const id in nodeEls) nodeEls[id].g.classList.toggle('hl', ids.includes(id));
        const pairs = new Set();
        for (let i = 0; i < path.length - 1; i++) { pairs.add(path[i] + '|' + path[i + 1]); pairs.add(path[i + 1] + '|' + path[i]); }
        edgeEls.forEach((e) => e.el.classList.toggle('on', pairs.has(e.a + '|' + e.b)));
      },
      // Animate a glowing dot along a list of node ids.
      async flow(path, label = '') {
        gFx.innerHTML = '';
        if (path.length < 2) return;
        const dot = s('circle', { r: 9, class: 'arch-dot' });
        const txt = s('text', { class: 'arch-dot-label' }, label);
        gFx.append(dot, txt);
        for (let i = 0; i < path.length - 1; i++) {
          const A = NODES[path[i]], B = NODES[path[i + 1]];
          const len = Math.hypot(B.x - A.x, B.y - A.y);
          const dur = Math.max(450, len * 2.2);
          const t0 = performance.now();
          await new Promise((res) => {
            function frame(now) {
              if (!alive()) return res();
              const k = Math.min(1, (now - t0) / dur);
              const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
              const x = A.x + (B.x - A.x) * e, y = A.y + (B.y - A.y) * e;
              dot.setAttribute('cx', x); dot.setAttribute('cy', y);
              txt.setAttribute('x', x); txt.setAttribute('y', y - 14);
              if (k < 1) requestAnimationFrame(frame); else res();
            }
            requestAnimationFrame(frame);
          });
          if (!alive()) return;
        }
        await SD.sleep(250);
        dot.remove(); txt.remove();
      },
    };
    return api;
  };

  // ================= The Story page =================
  SD.pages.story = (app) => {
    const total = SD.story.length;
    let i = Math.min(Math.max(SD.store.get('story-ch', 0), 0), total - 1);
    let seen = SD.store.get('story-seen', 0);

    app.append(h('div', { class: 'page-head' },
      h('h1', null, '📖 The Story: how a tiny app becomes a giant system'),
      h('p', { class: 'lead' }, 'System design is not a list of random tools. Each piece exists because something before it broke. Click through the chapters and watch the picture grow — new pieces glow green.')));

    const dots = h('div', { class: 'chapter-dots' });
    const diagramCard = h('div', { class: 'card arch-wrap' });
    const textCard = h('div', { class: 'card' });
    app.append(dots, h('div', { class: 'story-layout' }, diagramCard, textCard));
    const arch = SD.arch(diagramCard);

    function set(n) {
      i = n; seen = Math.max(seen, n);
      SD.store.set('story-ch', i); SD.store.set('story-seen', seen);
      const ch = SD.story[i];
      arch.setStep(i);
      dots.innerHTML = '';
      SD.story.forEach((c, k) => dots.append(h('button', {
        class: 'chapter-dot' + (k === i ? ' on' : k <= seen ? ' seen' : ''), title: c.title, type: 'button', onclick: () => set(k),
      }, k + 1)));
      textCard.innerHTML = '';
      textCard.append(
        h('div', { class: 'mini-title' }, `Chapter ${i + 1} of ${total}`),
        h('h2', null, ch.title),
        h('div', { class: 'story-card' },
          h('div', { class: 'pb' }, h('div', { class: 'lbl' }, '😫 What broke'), h('p', { html: ch.problem })),
          h('div', { class: 'fx' }, h('div', { class: 'lbl' }, '💡 The fix'), h('p', { html: ch.fix }))),
        h('div', { class: 'section-title', style: { marginTop: '16px' } }, 'Play with it →'),
        h('div', { class: 'chain-strip' }, ch.concepts.map((id) => {
          const c = SD.byId[id];
          return h('a', { class: 'chain-chip', 'data-cat': c.cat, href: '#/learn/' + id }, c.emoji, ' ', c.title);
        })),
        h('div', { class: 'story-nav', style: { marginTop: '18px' } },
          h('button', { class: 'btn', type: 'button', disabled: i === 0, onclick: () => set(i - 1) }, '← Back'),
          h('span', { class: 'muted small' }, 'Tip: use ← → keys'),
          i < total - 1
            ? h('button', { class: 'btn primary big', type: 'button', onclick: () => set(i + 1) }, 'What breaks next? →')
            : h('a', { class: 'btn primary big', href: '#/journey' }, '🎉 Now follow one request →')));
    }

    const onKey = (e) => {
      if (e.key === 'ArrowRight' && i < total - 1) set(i + 1);
      if (e.key === 'ArrowLeft' && i > 0) set(i - 1);
    };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => document.removeEventListener('keydown', onKey));
    set(i);
  };

  // ================= The Journey page =================
  SD.pages.journey = (app) => {
    const steps = SD.journey;
    let i = 0, playing = false;
    const alive = SD.alive();

    app.append(h('div', { class: 'page-head' },
      h('h1', null, '🚶 Journey of one request'),
      h('p', { class: 'lead' }, 'What happens — in order — when you open your feed? Each step depends on the one before it. Press Next and follow the glowing dot.')));

    const diagramCard = h('div', { class: 'card arch-wrap' });
    const textBox = h('div', { class: 'journey-text' });
    const list = h('ol', { class: 'step-list' });
    const playBtn = h('button', { class: 'btn', type: 'button', onclick: () => playAll() }, '▶ Play all');
    const prevBtn = h('button', { class: 'btn', type: 'button', onclick: () => go(i - 1) }, '←');
    const nextBtn = h('button', { class: 'btn primary', type: 'button', onclick: () => go(i + 1) }, 'Next step →');
    const main = h('div', null, diagramCard,
      h('div', { class: 'card', style: { marginTop: '16px' } }, textBox,
        h('div', { class: 'story-nav', style: { marginTop: '14px' } }, h('div', { style: { display: 'flex', gap: '8px' } }, prevBtn, playBtn), nextBtn)));
    app.append(h('div', { class: 'journey-layout' }, main, h('div', { class: 'card' }, h('div', { class: 'mini-title' }, 'The steps'), list)));

    const arch = SD.arch(diagramCard);
    arch.setStep(99, false);

    steps.forEach((st, k) => list.append(h('li', { onclick: () => go(k) }, h('span', { class: 'n' }, k + 1), st.title)));

    async function go(n, fromPlay) {
      if (n < 0 || n >= steps.length) return;
      if (!fromPlay) playing = false;
      i = n;
      const st = steps[i];
      [...list.children].forEach((li, k) => { li.className = k === i ? 'on' : k < i ? 'past' : ''; });
      const c = SD.byId[st.concept];
      textBox.innerHTML = '';
      textBox.append(
        h('div', { class: 'mini-title' }, `Step ${i + 1} of ${steps.length}`),
        h('div', { class: 'jt-title' }, st.title),
        h('p', null, st.text),
        h('a', { class: 'chain-chip', 'data-cat': c.cat, href: '#/learn/' + c.id }, c.emoji, ' Deep dive: ', c.title, ' →'));
      prevBtn.disabled = i === 0;
      nextBtn.disabled = i === steps.length - 1;
      arch.highlight(st.hl, st.path);
      await arch.flow(st.path, i >= 9 && i <= 9 ? '200 OK' : '');
    }

    async function playAll() {
      if (playing) { playing = false; playBtn.textContent = '▶ Play all'; return; }
      playing = true; playBtn.textContent = '⏸ Pause';
      for (let k = i === steps.length - 1 ? 0 : i; k < steps.length; k++) {
        if (!playing || !alive()) break;
        await go(k, true);
        await SD.sleep(1600);
      }
      playing = false; playBtn.textContent = '▶ Play all';
    }

    const onKey = (e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); };
    document.addEventListener('keydown', onKey);
    SD.onLeave(() => document.removeEventListener('keydown', onKey));
    go(0);
  };
})(window.SD);
