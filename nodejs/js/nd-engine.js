// Node.js engine: stages, lesson registry, progress, code blocks, quiz, widget host.
(function (SD) {
  'use strict';
  const { h } = SD;

  // The learning path, in order. `weeks` is a suggested pace for the study plan.
  SD.ndStages = {
    start: { name: 'Onboarding', emoji: '🚀', color: 'basics', weeks: 'Week 1', blurb: 'What Node is, install it, run scripts, npm and modules.' },
    js: { name: 'JavaScript you need for Node', emoji: '🧱', color: 'scale', weeks: 'Weeks 1–2', blurb: 'Modern JS, closures, this & classes, errors, iterators and generators.' },
    async: { name: 'Async & the event loop', emoji: '🔁', color: 'speed', weeks: 'Weeks 2–5', blurb: 'The heart of Node: event loop phases, microtasks, promises, async/await, in-flight promises, concurrency.' },
    core: { name: 'Core modules', emoji: '🧰', color: 'comm', weeks: 'Weeks 5–7', blurb: 'fs, path, events, Buffer, streams, process, child_process, crypto and friends.' },
    internals: { name: 'How Node works inside', emoji: '🔬', color: 'data', weeks: 'Weeks 7–8', blurb: 'V8, libuv, the thread pool, memory & GC, worker threads, cluster, profiling.' },
    web: { name: 'Servers & APIs', emoji: '🌐', color: 'safety', weeks: 'Weeks 8–10', blurb: 'http, Express, Fastify, REST, auth, databases, WebSockets, calling other services.' },
    quality: { name: 'Testing, debugging & tooling', emoji: '🧪', color: 'ops', weeks: 'Weeks 10–11', blurb: 'node:test, Vitest/Jest, the debugger, TypeScript, linting, logging.' },
    prod: { name: 'Production & scale', emoji: '🚢', color: 'eco', weeks: 'Week 12+', blurb: 'Config, security, graceful shutdown, deploys, observability, scaling, performance.' },
  };
  SD.ndLevels = ['', 'Beginner', 'Intermediate', 'Advanced'];

  SD.nd = [];
  SD.ndAdd = (list) => { list.forEach((l) => SD.nd.push(l)); };
  // Lessons in path order (stage order first, then file order).
  SD.ndOrdered = () => Object.keys(SD.ndStages).flatMap((k) => SD.nd.filter((l) => l.stage === k));
  SD.ndById = () => Object.fromEntries(SD.nd.map((l) => [l.id, l]));

  SD.ndDone = {
    all() { return SD.store.get('nd-done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) { const d = this.all(); if (d[id]) delete d[id]; else d[id] = Date.now(); SD.store.set('nd-done', d); SD.ndPill(); return !!d[id]; },
    count() { return SD.nd.filter((l) => this.has(l.id)).length; },
  };
  SD.ndPill = () => {
    const p = document.getElementById('nd-pill');
    if (p) p.textContent = `✓ ${SD.ndDone.count()} / ${SD.nd.length}`;
  };

  // ------------------------------------------------------------------
  // Code blocks: light JS/TS highlighting + a copy button.
  // ------------------------------------------------------------------
  const KW = ('const let var function return if else for while do switch case break continue default new delete typeof instanceof in of ' +
    'class extends super this import export from as async await yield try catch finally throw null undefined true false void ' +
    'static get set with debugger enum interface type implements private public protected readonly declare namespace satisfies keyof').split(' ');
  const KWS = new Set(KW);
  const GLOBALS = new Set(['console', 'process', 'require', 'module', 'exports', 'Promise', 'Buffer', 'setTimeout', 'setInterval', 'setImmediate',
    'clearTimeout', 'clearInterval', 'clearImmediate', 'queueMicrotask', 'globalThis', 'fetch', 'AbortController', 'AbortSignal', 'Error', 'JSON',
    'Math', 'Object', 'Array', 'Map', 'Set', 'WeakMap', 'Symbol', 'Date', 'URL', '__dirname', '__filename', 'structuredClone']);
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  SD.ndHighlight = (code, lang) => {
    if (lang === 'sh' || lang === 'text' || lang === 'conf' || lang === 'yaml' || lang === 'dockerfile') {
      // shell / config: just colour comments
      return code.split('\n').map((line) => {
        const m = line.match(/^(\s*)(#.*)$/);
        return m ? esc(m[1]) + '<span class="tk-c">' + esc(m[2]) + '</span>' : esc(line);
      }).join('\n');
    }
    if (lang === 'json') {
      return esc(code).replace(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?)\b|\b(true|false|null)\b/g, (m, s, colon, n, k) =>
        s ? (colon ? '<span class="tk-i">' + s + '</span>' + colon : '<span class="tk-s">' + s + '</span>') : n ? '<span class="tk-n">' + n + '</span>' : '<span class="tk-k">' + k + '</span>');
    }
    // js / ts
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d[\d_]*(?:\.\d+)?n?\b)|([A-Za-z_$][\w$]*)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const [t] = m;
      if (m[1]) out += '<span class="tk-c">' + esc(t) + '</span>';
      else if (m[2]) out += '<span class="tk-s">' + esc(t) + '</span>';
      else if (m[3]) out += '<span class="tk-n">' + esc(t) + '</span>';
      else if (KWS.has(t)) out += '<span class="tk-k">' + esc(t) + '</span>';
      else if (GLOBALS.has(t)) out += '<span class="tk-m">' + esc(t) + '</span>';
      else if (code[m.index + t.length] === '(') out += '<span class="tk-i">' + esc(t) + '</span>';
      else out += esc(t);
      last = m.index + t.length;
    }
    return out + esc(code.slice(last));
  };

  SD.ndCode = (code, lang = 'js', out) => {
    const label = { js: 'JavaScript', mjs: 'JavaScript (ESM)', ts: 'TypeScript', sh: 'shell', json: 'JSON', text: 'text', conf: 'config', yaml: 'YAML', dockerfile: 'Dockerfile' }[lang] || lang;
    const copy = h('button', { class: 'nd-copy', type: 'button', title: 'Copy' }, 'Copy');
    copy.addEventListener('click', () => {
      const done = () => { copy.textContent = 'Copied ✓'; setTimeout(() => { copy.textContent = 'Copy'; }, 1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, () => {});
    });
    return h('div', { class: 'nd-code' },
      h('div', { class: 'nd-code-bar' }, h('span', null, label), copy),
      h('pre', null, h('code', { html: SD.ndHighlight(code, lang) })),
      out ? h('div', { class: 'nd-out' }, h('div', { class: 'nd-out-label' }, 'Output'), h('pre', null, out)) : null);
  };

  // ------------------------------------------------------------------
  // Multiple-choice quiz: [{ q, opts, a, why }]
  // ------------------------------------------------------------------
  // Shuffle the options so the right answer isn't always in the same slot.
  SD.ndShuffle = (q) => {
    const order = q.opts.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return Object.assign({}, q, { opts: order.map((i) => q.opts[i]), a: order.indexOf(q.a) });
  };

  SD.ndQuiz = (root, items, onFinish) => {
    items = items.map(SD.ndShuffle);
    let score = 0, answered = 0;
    const tally = h('div', { class: 'mini-title' });
    const paint = () => { tally.textContent = `Score ${score} / ${items.length}`; };
    root.append(tally);
    items.forEach((it, n) => {
      const why = h('div', { class: 'nd-q-why' });
      const opts = h('div', { class: 'nd-q-opts' });
      it.opts.forEach((o, k) => opts.append(h('button', {
        type: 'button', class: 'nd-q-opt', html: o,
        onclick: () => {
          if (opts.dataset.done) return;
          opts.dataset.done = '1';
          answered++;
          if (k === it.a) score++;
          [...opts.children].forEach((b, j) => { b.classList.toggle('right', j === it.a); b.classList.toggle('wrong', j === k && k !== it.a); });
          why.innerHTML = (k === it.a ? '✅ ' : '❌ ') + (it.why || '');
          paint();
          if (answered === items.length && onFinish) onFinish(score, items.length);
        },
      })));
      root.append(h('div', { class: 'nd-q' }, h('div', { class: 'nd-q-text' }, h('b', null, `${n + 1}. `), h('span', { html: it.q })), opts, why));
    });
    paint();
  };

  SD.ndWidgets = SD.ndWidgets || {};
  SD.ndWidget = (root, id) => {
    const box = h('div', { class: 'card sim nd-widget' });
    root.append(box);
    if (SD.ndWidgets[id]) {
      try { SD.ndWidgets[id](box); } catch (e) { box.textContent = 'This playground failed to load: ' + e.message; }
    } else box.append(h('p', { class: 'muted' }, 'Playground coming soon.'));
  };

  document.addEventListener('DOMContentLoaded', () => SD.ndPill());
})(window.SD);
