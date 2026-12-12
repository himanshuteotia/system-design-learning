// Python engine: stages, lesson registry, progress, code blocks with an in-browser Python runner (Pyodide), quiz, widget host.
(function (SD) {
  'use strict';
  const { h } = SD;

  // The learning path, in order. `weeks` is a suggested pace for the study plan.
  SD.pyStages = {
    basics: { name: 'First steps', emoji: '🌱', color: 'basics', weeks: 'Week 1', blurb: 'Run your first program. Variables, basic types, strings, numbers, if/else and loops.' },
    data: { name: 'Collections', emoji: '🧺', color: 'data', weeks: 'Week 2', blurb: 'Lists, tuples, dicts and sets: when to use which, and comprehensions to build them in one line.' },
    funcs: { name: 'Functions & errors', emoji: '🧩', color: 'comm', weeks: 'Week 3', blurb: 'Write functions, pass arguments, understand scope, handle errors, split code into modules.' },
    oop: { name: 'Classes & objects', emoji: '🏗️', color: 'scale', weeks: 'Week 4', blurb: 'Classes, methods, dataclasses, inheritance and the “dunder” methods that make objects feel built-in.' },
    pro: { name: 'Pythonic tools', emoji: '🧰', color: 'ops', weeks: 'Weeks 5–6', blurb: 'Files, virtual environments, generators, decorators, context managers, type hints, tests and async.' },
    work: { name: 'Python at work', emoji: '💼', color: 'ship', weeks: 'Weeks 7–9', blurb: 'Call APIs, write command-line scripts, CSV reports, logs, a small web API, SQL, regex, and dates & time zones.' },
  };
  SD.pyLevels = ['', 'Beginner', 'Intermediate', 'Advanced'];

  SD.py = [];
  // Lessons keep insertion order inside a stage unless they set `order` (a float lets a later file slot a lesson in between).
  SD.pyAdd = (list) => { list.forEach((l) => { l._i = SD.py.length; SD.py.push(l); }); };
  const pos = (l) => (l.order != null ? l.order : l._i);
  SD.pyStageLessons = (k) => SD.py.filter((l) => l.stage === k).sort((a, b) => pos(a) - pos(b));
  SD.pyOrdered = () => Object.keys(SD.pyStages).flatMap(SD.pyStageLessons);
  SD.pyById = () => Object.fromEntries(SD.py.map((l) => [l.id, l]));

  // Every graded answer, with its time: [ms, key, 1 = right / 0 = wrong]. Progress uses it for "this week" and the weekly chart.
  // py-rate only keeps the latest result per question; this keeps the history (the last 3000 answers).
  SD.pyLogAnswer = (key, v) => {
    if (v !== 0 && v !== 1) return;
    const log = SD.store.get('py-log', []);
    log.push([Date.now(), key, v]);
    SD.store.set('py-log', log.length > 3000 ? log.slice(-3000) : log);
  };

  SD.pyDone = {
    all() { return SD.store.get('py-done', {}); },
    has(id) { return !!this.all()[id]; },
    toggle(id) { const d = this.all(); if (d[id]) delete d[id]; else d[id] = Date.now(); SD.store.set('py-done', d); SD.pyPill(); return !!d[id]; },
    count() { return SD.py.filter((l) => this.has(l.id)).length; },
  };
  SD.pyPill = () => {
    const p = document.getElementById('py-pill');
    if (p) p.textContent = `✓ ${SD.pyDone.count()} / ${SD.py.length}`;
  };

  // ------------------------------------------------------------------
  // Code blocks: light JS/TS/Python highlighting + a copy button.
  // ------------------------------------------------------------------
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const JS_KW = new Set(('const let var function return if else for while do switch case break continue default new delete typeof instanceof in of ' +
    'class extends super this import export from as async await yield try catch finally throw null undefined true false void static get set').split(' '));
  const JS_GL = new Set(['console', 'process', 'require', 'module', 'exports', 'Promise', 'JSON', 'Math', 'Object', 'Array', 'Map', 'Set', 'fetch', 'Error', 'Date', 'server', 'client']);
  const PY_KW = new Set(('def class return if elif else for while in not and or is None True False import from as with try except finally raise lambda yield async await pass break continue global nonlocal del assert').split(' '));
  const PY_GL = new Set(['input', 'type', 'bool', 'round', 'abs', 'min', 'max', 'sum', 'id', 'repr', 'map', 'filter', 'any', 'all', 'print', 'len', 'range', 'str', 'int', 'float', 'dict', 'list', 'set', 'tuple', 'open', 'isinstance', 'self', 'Exception', 'super', 'enumerate', 'zip', 'sorted', 'json', 'time', 'os']);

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
  SD.pyHighlight = (code, lang) => {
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

  // ------------------------------------------------------------------
  // In-browser Python (Pyodide). Downloaded once, the first time you press ▶ Run.
  // ------------------------------------------------------------------
  const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/';
  let pyReady = null;
  SD.pyLoad = () => pyReady || (pyReady = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = PYODIDE + 'pyodide.js';
    sc.onload = () => window.loadPyodide({ indexURL: PYODIDE }).then(res, rej);
    sc.onerror = () => { pyReady = null; rej(new Error('Could not download Python. Are you offline?')); };
    document.head.append(sc);
  }));
  // Keep only the part of a traceback that points at YOUR code.
  const cleanTb = (msg) => {
    const lines = String(msg).split('\n');
    const i = lines.findIndex((l) => l.includes('File "<exec>"'));
    return i < 0 ? lines.filter((l) => !/_pyodide|\/lib\/python/.test(l)).join('\n') : ['Traceback (most recent call last):', ...lines.slice(i)].join('\n');
  };
  // The browser already runs an event loop, so asyncio.run(main()) cannot work there.
  // Top-level asyncio.run(x) becomes `await x` (Pyodide allows top-level await).
  SD.pyAsyncFix = (code) => code.replace(/^([ \t]*)(.*?)asyncio\.run\((.*)\)(\)?)([ \t]*(?:#.*)?)$/gm, (m, ind, pre, inner, close, rest) => `${ind}${pre}${pre ? '(' : ''}await ${inner}${pre ? ')' : ''}${close || ''}${rest}`);
  // Save code as a test file and run real pytest on it.
  SD.pyPytestWrap = (code) => `from pathlib import Path\nimport sys, pytest\nsys.dont_write_bytecode = True\nPath("test_lesson.py").write_text(${JSON.stringify(code)})\nsys.modules.pop("test_lesson", None)\npytest.main(["-q", "--no-header", "-p", "no:cacheprovider", "test_lesson.py"])`;
  let runLock = Promise.resolve();
  SD.pyRun = (code) => (runLock = runLock.then(async () => {
    code = SD.pyAsyncFix(code);
    const py = await SD.pyLoad();
    let out = '';
    // write() keeps text exactly as printed (pytest's dots, print(end=" ")); batched() would add newlines.
    const sink = () => { const dec = new TextDecoder(); return { write: (buf) => { out += dec.decode(buf, { stream: true }); return buf.length; } }; };
    py.setStdout(sink());
    py.setStderr(sink());
    py.runPython('import sys\nfor s in (sys.stdout, sys.stderr): s.reconfigure(line_buffering=True)');
    // Every run should behave like a fresh `python file.py`: undo logging set-up left by an earlier run.
    py.runPython(`import sys
if "logging" in sys.modules:
    import logging
    for lg in [logging.getLogger()] + [l for l in logging.Logger.manager.loggerDict.values() if isinstance(l, logging.Logger)]:
        for hd in lg.handlers[:]:
            lg.removeHandler(hd)
        lg.setLevel(logging.NOTSET)
        lg.propagate, lg.disabled = True, False
    logging.getLogger().setLevel(logging.WARNING)`);
    py.setStdin({ stdin: () => { const v = window.prompt('input() is waiting — type a value:'); return v == null ? '' : v; } });
    const ns = py.toPy({ __name__: '__main__' });
    let err = false, tb = '', imgs = [];
    const mpl = /\bmatplotlib\b/.test(code);
    try { await py.loadPackagesFromImports(code);
      // matplotlib: no screen here, so draw with Agg, make plt.show() a no-op, and turn open figures into PNGs after the run
      // pandas imported only inside exec() (guided projects) is not seen by loadPackagesFromImports (openpyxl: micropip, below)
      const extra = ['pandas'].filter((m) => new RegExp('(import|from)\\s+' + m + '\\b').test(code));   // no \b in front: in a JSON string a new line is the 2 characters \n
      if (extra.length) await py.loadPackage(extra);
      if (mpl) { await py.loadPackage('matplotlib'); py.runPython('import os as _o\n_png_before = {f: _o.stat(f).st_mtime for f in _o.listdir(".") if f.endswith(".png")}'); }  // also when the import is inside exec() (guided projects)
      if (mpl) py.runPython('import matplotlib\nmatplotlib.use("Agg")\nimport matplotlib.pyplot as _p\n_p.close("all")\n_p.show = lambda *a, **k: None');
 if (/zoneinfo/.test(code)) await py.loadPackage('tzdata'); /* time-zone data is a separate package */ if (/\bopenpyxl\b/.test(code) && !SD.pyXlsx) { await py.loadPackage('micropip'); await py.runPythonAsync('import micropip\nawait micropip.install("openpyxl")'); SD.pyXlsx = true; } /* not in Pyodide itself: installed once from PyPI */ await py.runPythonAsync(code, { globals: ns }); }
    catch (e) { tb = cleanTb(e.message); err = true; }
    finally {
      ns.destroy(); py.runPython('import sys\nsys.stdout.flush()\nsys.stderr.flush()');
      if (mpl) try {
        const p = py.runPython(`import sys, io, base64
_imgs = []
# 1) PNG files this run saved (new or changed); names starting with "_" are the site's own check files
import os as _o
for _f in sorted(_o.listdir(".")):
    if _f.endswith(".png") and not _f.startswith("_") and globals().get("_png_before", {}).get(_f) != _o.stat(_f).st_mtime:
        with open(_f, "rb") as _fh:
            _imgs.append(base64.b64encode(_fh.read()).decode())
# 2) figures still open (drawn but not saved and closed)
if "matplotlib.pyplot" in sys.modules:
    import matplotlib.pyplot as _p
    for _n in _p.get_fignums():
        _b = io.BytesIO()
        _p.figure(_n).savefig(_b, format="png", dpi=96, bbox_inches="tight")
        _imgs.append(base64.b64encode(_b.getvalue()).decode())
    _p.close("all")
_imgs`);
        imgs = p.toJs().slice(0, 4); p.destroy();
      } catch (e) { /* a broken figure should not hide the text output */ }
    }
    if (tb) out += (out && !out.endsWith('\n') ? '\n' : '') + tb;
    if (mpl) out = out.replace(/^Matplotlib is building the font cache[^\n]*\n?/m, '');  // one-time notice, not the learner's output
    return { out: out.replace(/\n+$/, ''), err, imgs };
  }, (e) => ({ out: String(e), err: true })));

  // a chart made by matplotlib (base64 PNG from SD.pyRun)
  SD.pyPlotImg = (b64) => h('img', { class: 'py-plot', src: 'data:image/png;base64,' + b64, alt: 'Chart drawn by your code' });

  // A code block. Python blocks get ▶ Run and ✏️ Edit (pass { norun: true } to turn that off).
  SD.pyCode = (code, lang = 'py', out, o = {}) => {
    const label = o.pytest ? 'pytest test file' : { py: 'Python', python: 'Python', pycon: 'Python shell', sh: 'shell', bash: 'shell', json: 'JSON', text: 'text', toml: 'TOML', yaml: 'YAML', csv: 'CSV', js: 'JavaScript' }[lang] || lang;
    const runnable = (lang === 'py' || lang === 'python') && !o.norun;
    let editing = false;
    const ta = h('textarea', { class: 'py-edit', spellcheck: 'false' });
    const pre = h('pre', null, h('code', { html: SD.pyHighlight(code, lang === 'pycon' ? 'py' : lang) }));
    const current = () => (editing ? ta.value : code);
    const copy = h('button', { class: 'nd-copy', type: 'button', title: 'Copy' }, 'Copy');
    copy.addEventListener('click', () => {
      const done = () => { copy.textContent = 'Copied ✓'; setTimeout(() => { copy.textContent = 'Copy'; }, 1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(current()).then(done, () => {});
    });
    const result = h('div', { class: 'nd-out py-result', hidden: true });
    const fit = () => { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 4) + 'px'; };
    ta.addEventListener('input', fit);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const p = ta.selectionStart; ta.setRangeText('    ', p, ta.selectionEnd, 'end'); }
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); }
    });
    const runBtn = h('button', { class: 'nd-copy py-run', type: 'button', title: 'Run this code in your browser (Ctrl/⌘ + Enter while editing)' }, '▶ Run');
    const editBtn = h('button', { class: 'nd-copy', type: 'button', title: 'Change the code, then run it' }, '✏️ Edit');
    async function run() {
      runBtn.disabled = true;
      result.hidden = false;
      result.innerHTML = '';
      result.append(h('div', { class: 'nd-out-label' }, pyReady ? 'Running…' : 'Loading Python (first time takes a few seconds)…'));
      const r = await SD.pyRun(o.pytest ? SD.pyPytestWrap(current()) : current());
      result.innerHTML = '';
      result.classList.toggle('py-err', r.err);
      result.append(h('div', { class: 'nd-out-label' }, r.err ? '⚠️ Error — read the last line first' : 'Your output'), h('pre', null, r.out || ((r.imgs || []).length ? '(no text output)' : '(no output — did you forget print()?)')));
      (r.imgs || []).forEach((b) => result.append(SD.pyPlotImg(b)));
      if (r.err && SD.pyErrHelp) { const help = SD.pyErrHelp(r.out); if (help) result.append(help); }
      runBtn.disabled = false;
    }
    runBtn.addEventListener('click', run);
    editBtn.addEventListener('click', () => {
      editing = !editing;
      if (editing) { ta.value = code; pre.replaceWith(ta); fit(); ta.focus(); editBtn.textContent = '↺ Reset'; }
      else { ta.replaceWith(pre); editBtn.textContent = '✏️ Edit'; }
    });
    return h('div', { class: 'nd-code' + (runnable ? ' py-runnable' : '') },
      h('div', { class: 'nd-code-bar' }, h('span', null, label), h('span', { class: 'py-btns' }, runnable ? runBtn : null, runnable ? editBtn : null, copy)),
      pre,
      out ? h('div', { class: 'nd-out' }, h('div', { class: 'nd-out-label' }, runnable ? 'Expected output' : 'Output'), h('pre', null, out)) : null,
      runnable ? result : null);
  };

  // ------------------------------------------------------------------
  // Multiple-choice quiz: [{ q, opts, a, why }]
  // ------------------------------------------------------------------
  SD.pyShuffle = (q) => {
    const order = q.opts.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return Object.assign({}, q, { opts: order.map((i) => q.opts[i]), a: order.indexOf(q.a) });
  };

  SD.pyQuiz = (root, items, onFinish) => {
    items = items.map(SD.pyShuffle);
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
  // Widget host. A widget is SD.pyWidgets[id] = (root, opts) => {...}; the DevOps
  // toolkit widgets (annotated, decide, stack) on SD.widgets work too.
  // spec: 'id' | { id, opts, title, try }
  // ------------------------------------------------------------------
  SD.pyWidgets = SD.pyWidgets || {};
  SD.pyWidget = (root, spec) => {
    const id = typeof spec === 'string' ? spec : spec.id;
    const opts = (typeof spec === 'object' && spec.opts) || {};
    const box = h('div', { class: 'card sim nd-widget' });
    if (typeof spec === 'object' && spec.title) root.append(h('div', { class: 'ag-widget-title' }, spec.title));
    root.append(box);
    const fn = SD.pyWidgets[id] || SD.widgets[id];
    if (typeof spec === 'object' && spec.try) box.append(h('div', { class: 'sim-try', html: '<b>Try: </b>' + spec.try }));
    if (fn) {
      try { fn(box, opts); } catch (e) { box.append(h('p', { class: 'muted' }, 'This playground failed to load: ' + e.message)); console.error(e); }
    } else box.append(h('p', { class: 'muted' }, 'Playground coming soon.'));
  };

  // ------------------------------------------------------------------
  // Hands-on lab: a checklist that remembers your ticks.
  // lesson.lab = { goal, cost?, steps: [string | { t, code, lang }], cleanup? }
  // ------------------------------------------------------------------
  SD.pyLabBox = (root, lesson) => {
    const L = lesson.lab;
    const key = 'py-lab-' + lesson.id;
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
        typeof st === 'object' && st.code ? SD.pyCode(st.code, st.lang || 'sh') : null);
      cb.addEventListener('change', () => { if (cb.checked) ticks[i] = 1; else delete ticks[i]; li.classList.toggle('ticked', cb.checked); SD.store.set(key, ticks); paintBar(); });
      return li;
    }));
    root.append(h('div', { class: 'card lab' },
      h('div', { class: 'lab-goal' }, h('b', null, '🎯 Goal: '), h('span', { html: L.goal })),
      L.cost ? h('div', { class: 'lab-cost' }, '💸 ', h('span', { html: L.cost })) : null,
      h('div', { class: 'lab-progress' }, bar, count),
      list,
      L.cleanup ? h('div', { class: 'lab-clean' }, h('b', null, '🧹 Clean up: '), SD.pyCode(L.cleanup, 'sh')) : null));
    paintBar();
  };

  // Raw template tag for code samples: keeps backslashes as typed.
  SD.pyR = (s, ...v) => String.raw(s, ...v).replace(/^\n/, '').replace(/\s+$/, '');

  document.addEventListener('DOMContentLoaded', () => SD.pyPill());
})(window.SD);
