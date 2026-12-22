// AI Agents engine: stages, lesson registry, progress, code blocks (JS + Python), quiz, widget host.
(function (SD) {
  'use strict';
  const { h } = SD;

  // The learning path, in order. `weeks` is a suggested pace for the study plan.
  SD.agStages = {
    found: { name: 'Foundations', emoji: '🧠', color: 'basics', weeks: 'Week 1', blurb: 'What an agent really is: one loop. Tool calling, the three tiers, context and memory, and where agents pay off.' },
    harness: { name: 'The harness', emoji: '🔧', color: 'scale', weeks: 'Weeks 2–3', blurb: 'Build the loop yourself in seven passes: tools, errors as feedback, stop conditions, tracing, permissions, context management.' },
    deep: { name: 'Harness engineering, in depth', emoji: '🧬', color: 'ops', weeks: 'Weeks 9–11', blurb: 'What the model really receives, cache-aware design, append-only history, streaming, parallel tools, a policy engine, hooks, errors, checkpoints and replay, a coding-agent harness, and how Claude Code is put together.' },
    safety: { name: 'Sandbox & security', emoji: '🛡️', color: 'safety', weeks: 'Week 4', blurb: 'Prompt injection, sandboxing, a real Docker sandbox, egress control and git worktrees.' },
    frame: { name: 'Frameworks', emoji: '🧩', color: 'comm', weeks: 'Week 5', blurb: 'LangChain and LangGraph: what a framework does for you, what it never will, and when to drop down a layer.' },
    mcp: { name: 'MCP', emoji: '🔌', color: 'data', weeks: 'Week 6', blurb: 'The Model Context Protocol: tools once, every client. Build a server and study a real one.' },
    ship: { name: 'Ship it', emoji: '🚢', color: 'ship', weeks: 'Weeks 7–8', blurb: 'Tool design, evals, cost and latency, first projects at work, and the anti-patterns to avoid.' },
  };
  SD.agLevels = ['', 'Beginner', 'Intermediate', 'Advanced'];

  SD.ag = [];
  // Lessons keep insertion order inside a stage unless they set `order` (a float lets a later file slot a lesson in between).
  SD.agAdd = (list) => { list.forEach((l) => { l._i = SD.ag.length; SD.ag.push(l); }); };
  const pos = (l) => (l.order != null ? l.order : l._i);
  SD.agStageLessons = (k) => SD.ag.filter((l) => l.stage === k).sort((a, b) => pos(a) - pos(b));
  SD.agOrdered = () => Object.keys(SD.agStages).flatMap(SD.agStageLessons);
  SD.agById = () => Object.fromEntries(SD.ag.map((l) => [l.id, l]));

  SD.agDone = {
    all() { return SD.store.get('ag-done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) { const d = this.all(); if (d[id]) delete d[id]; else d[id] = Date.now(); SD.store.set('ag-done', d); SD.agPill(); return !!d[id]; },
    count() { return SD.ag.filter((l) => this.has(l.id)).length; },
  };
  SD.agPill = () => {
    const p = document.getElementById('ag-pill');
    const core = (SD.agCore || []).flatMap((x) => x.ids);
    if (p) p.textContent = `✓ ${core.filter((id) => SD.agDone.has(id)).length} / ${core.length}`;
  };

  // ------------------------------------------------------------------
  // Code blocks: light JS/TS/Python highlighting + a copy button.
  // ------------------------------------------------------------------
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const JS_KW = new Set(('const let var function return if else for while do switch case break continue default new delete typeof instanceof in of ' +
    'class extends super this import export from as async await yield try catch finally throw null undefined true false void static get set').split(' '));
  const JS_GL = new Set(['console', 'process', 'require', 'module', 'exports', 'Promise', 'JSON', 'Math', 'Object', 'Array', 'Map', 'Set', 'fetch', 'Error', 'Date', 'server', 'client']);
  const PY_KW = new Set(('def class return if elif else for while in not and or is None True False import from as with try except finally raise lambda yield async await pass break continue global nonlocal del assert').split(' '));
  const PY_GL = new Set(['print', 'len', 'range', 'str', 'int', 'float', 'dict', 'list', 'set', 'tuple', 'open', 'isinstance', 'self', 'Exception', 'super', 'enumerate', 'zip', 'sorted', 'json', 'time', 'os']);

  function paintJs(code) {
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d[\d_]*(?:\.\d+)?n?\b)|([A-Za-z_$][\w$]*)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const [t] = m;
      if (m[1]) out += '<span class="tk-c">' + esc(t) + '</span>';
      else if (m[2]) out += '<span class="tk-s">' + esc(t) + '</span>';
      else if (m[3]) out += '<span class="tk-n">' + esc(t) + '</span>';
      else if (JS_KW.has(t)) out += '<span class="tk-k">' + esc(t) + '</span>';
      else if (JS_GL.has(t)) out += '<span class="tk-m">' + esc(t) + '</span>';
      else if (code[m.index + t.length] === '(') out += '<span class="tk-i">' + esc(t) + '</span>';
      else out += esc(t);
      last = m.index + t.length;
    }
    return out + esc(code.slice(last));
  }
  function paintPy(code) {
    const re = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:[^"\\\n]|\\.)*"|f?'(?:[^'\\\n]|\\.)*')|(@[A-Za-z_][\w.]*)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_][\w]*)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const [t] = m;
      if (m[1]) out += '<span class="tk-c">' + esc(t) + '</span>';
      else if (m[2]) out += '<span class="tk-s">' + esc(t) + '</span>';
      else if (m[3]) out += '<span class="tk-d">' + esc(t) + '</span>';
      else if (m[4]) out += '<span class="tk-n">' + esc(t) + '</span>';
      else if (PY_KW.has(t)) out += '<span class="tk-k">' + esc(t) + '</span>';
      else if (PY_GL.has(t)) out += '<span class="tk-m">' + esc(t) + '</span>';
      else if (code[m.index + t.length] === '(') out += '<span class="tk-i">' + esc(t) + '</span>';
      else out += esc(t);
      last = m.index + t.length;
    }
    return out + esc(code.slice(last));
  }
  SD.agHighlight = (code, lang) => {
    if (['sh', 'bash', 'text', 'conf', 'yaml', 'dockerfile', 'toml', 'scheme', 'jsonl'].includes(lang)) {
      return code.split('\n').map((line) => {
        const m = line.match(/^(\s*)(#.*)$/) || (lang === 'scheme' ? line.match(/^(\s*)(;.*)$/) : null);
        return m ? esc(m[1]) + '<span class="tk-c">' + esc(m[2]) + '</span>' : esc(line);
      }).join('\n');
    }
    if (lang === 'json') {
      return esc(code).replace(/("(?:[^"\\]|\\.)*")(\s*:)?|\b(-?\d+(?:\.\d+)?)\b|\b(true|false|null)\b/g, (m, s, colon, n, k) =>
        s ? (colon ? '<span class="tk-i">' + s + '</span>' + colon : '<span class="tk-s">' + s + '</span>') : n ? '<span class="tk-n">' + n + '</span>' : '<span class="tk-k">' + k + '</span>');
    }
    if (lang === 'py' || lang === 'python') return paintPy(code);
    return paintJs(code);
  };

  SD.agCode = (code, lang = 'py', out) => {
    const label = { js: 'JavaScript', mjs: 'JavaScript (ESM)', ts: 'TypeScript', py: 'Python', python: 'Python', sh: 'shell', bash: 'shell', json: 'JSON', jsonl: 'JSONL', text: 'text', conf: 'config', yaml: 'YAML', dockerfile: 'Dockerfile', toml: 'TOML', scheme: 'Seatbelt profile' }[lang] || lang;
    const copy = h('button', { class: 'nd-copy', type: 'button', title: 'Copy' }, 'Copy');
    copy.addEventListener('click', () => {
      const done = () => { copy.textContent = 'Copied ✓'; setTimeout(() => { copy.textContent = 'Copy'; }, 1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, () => {});
    });
    return h('div', { class: 'nd-code' },
      h('div', { class: 'nd-code-bar' }, h('span', null, label), copy),
      h('pre', null, h('code', { html: SD.agHighlight(code, lang) })),
      out ? h('div', { class: 'nd-out' }, h('div', { class: 'nd-out-label' }, 'Output'), h('pre', null, out)) : null);
  };

  // ------------------------------------------------------------------
  // Multiple-choice quiz: [{ q, opts, a, why }]
  // ------------------------------------------------------------------
  SD.agShuffle = (q) => {
    const order = q.opts.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return Object.assign({}, q, { opts: order.map((i) => q.opts[i]), a: order.indexOf(q.a) });
  };

  SD.agQuiz = (root, items, onFinish) => {
    items = items.map(SD.agShuffle);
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

  // ------------------------------------------------------------------
  // Widget host. A widget is SD.agWidgets[id] = (root, opts) => {...}; the DevOps
  // toolkit widgets (annotated, decide, stack) on SD.widgets work too.
  // spec: 'id' | { id, opts, title, try }
  // ------------------------------------------------------------------
  SD.agWidgets = SD.agWidgets || {};
  SD.agWidget = (root, spec) => {
    const id = typeof spec === 'string' ? spec : spec.id;
    const opts = (typeof spec === 'object' && spec.opts) || {};
    const box = h('div', { class: 'card sim nd-widget' });
    if (typeof spec === 'object' && spec.title) root.append(h('div', { class: 'ag-widget-title' }, spec.title));
    root.append(box);
    const fn = SD.agWidgets[id] || SD.widgets[id];
    if (typeof spec === 'object' && spec.try) box.append(h('div', { class: 'sim-try', html: '<b>Try: </b>' + spec.try }));
    if (fn) {
      try { fn(box, opts); } catch (e) { box.append(h('p', { class: 'muted' }, 'This playground failed to load: ' + e.message)); console.error(e); }
    } else box.append(h('p', { class: 'muted' }, 'Playground coming soon.'));
  };

  // ------------------------------------------------------------------
  // Hands-on lab: a checklist that remembers your ticks.
  // lesson.lab = { goal, cost?, steps: [string | { t, code, lang }], cleanup? }
  // ------------------------------------------------------------------
  SD.agLabBox = (root, lesson) => {
    const L = lesson.lab;
    const key = 'ag-lab-' + lesson.id;
    const ticks = SD.store.get(key, {});
    const bar = h('div', { class: 'lab-bar' }, h('i'));
    const count = h('span', { class: 'muted small' });
    const paintBar = () => {
      const n = L.steps.filter((_, i) => ticks[i]).length;
      bar.firstChild.style.width = (100 * n / L.steps.length) + '%';
      count.textContent = `${n} / ${L.steps.length} steps done`;
    };
    const list = h('ol', { class: 'lab-steps' }, L.steps.map((st, i) => {
      const cb = h('input', { type: 'checkbox', checked: !!ticks[i] });
      const li = h('li', { class: ticks[i] ? 'ticked' : '' }, h('label', null, cb, h('span', { html: typeof st === 'string' ? st : st.t })),
        typeof st === 'object' && st.code ? SD.agCode(st.code, st.lang || 'sh') : null);
      cb.addEventListener('change', () => { if (cb.checked) ticks[i] = 1; else delete ticks[i]; li.classList.toggle('ticked', cb.checked); SD.store.set(key, ticks); paintBar(); });
      return li;
    }));
    root.append(h('div', { class: 'card lab' },
      h('div', { class: 'lab-goal' }, h('b', null, '🎯 Goal: '), h('span', { html: L.goal })),
      L.cost ? h('div', { class: 'lab-cost' }, '💸 ', h('span', { html: L.cost })) : null,
      h('div', { class: 'lab-progress' }, bar, count),
      list,
      L.cleanup ? h('div', { class: 'lab-clean' }, h('b', null, '🧹 Clean up: '), SD.agCode(L.cleanup, 'sh')) : null));
    paintBar();
  };

  // Raw template tag for code samples: keeps backslashes as typed.
  SD.agR = (s, ...v) => String.raw(s, ...v).replace(/^\n/, '').replace(/\s+$/, '');

  document.addEventListener('DOMContentLoaded', () => SD.agPill());
})(window.SD);
