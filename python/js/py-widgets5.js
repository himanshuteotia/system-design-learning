// Python playgrounds (stage 5 — Pythonic tools): file modes, pathlib explorer, lazy generators,
// decorator stacking, with/context-manager order, type hints vs runtime. Each shows a runnable program
// whose expected output is computed here (checked against real Python in the browser).
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const pyStr = (t) => "'" + t.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";

  // ------------------------------------------------------------------
  // 1. open() modes: what happens to the file?
  // ------------------------------------------------------------------
  const MODES = {
    r: ['read', 'Read only. The file must exist.'],
    w: ['write', '<b>Wipes</b> the file first (or creates it), then writes.'],
    a: ['append', 'Adds to the <b>end</b>. Creates the file if needed. Old content is safe.'],
    x: ['create', 'Creates a <b>new</b> file. Fails if it already exists — safe from overwriting.'],
    'r+': ['read + write', 'Opens an existing file; writing starts at the <b>beginning</b> and overwrites characters.'],
  };
  SD.pyFileExpect = (mode, exists) => {
    const start = 'line 1\n';
    const name = "'notes.txt'";
    if (mode === 'r' || mode === 'r+') {
      if (!exists) return `FileNotFoundError: [Errno 2] No such file or directory: ${name}`;
      if (mode === 'r') return pyStr(start) + '\n' + pyStr(start);
      return pyStr('NEW' + start.slice(3));
    }
    if (mode === 'x' && exists) return `FileExistsError: [Errno 17] File exists: ${name}`;
    const after = mode === 'a' && exists ? start + 'new line\n' : 'new line\n';
    return pyStr(after);
  };
  W.filemodes = (root) => {
    let mode = 'w', exists = true;
    const before = h('pre', { class: 'py-file' }), after = h('pre', { class: 'py-file' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const setup = exists ? 'p.write_text("line 1\\n")          # the file exists' : 'p.unlink(missing_ok=True)          # make sure it does NOT exist';
      const body = mode === 'r' ? '    print(repr(f.read()))' : mode === 'r+' ? '    f.write("NEW")' : '    f.write("new line\\n")';
      const code = `from pathlib import Path\np = Path("notes.txt")\n${setup}\n\nwith open(p, "${mode}") as f:\n${body}\n\nprint(repr(p.read_text()))`;
      const exp = SD.pyFileExpect(mode, exists);
      before.textContent = exists ? 'notes.txt\n────────\nline 1' : '(no file)';
      const err = /Error/.test(exp);
      after.textContent = err ? '💥 ' + exp.split(':')[0] : 'notes.txt\n────────\n' + JSON.parse('"' + exp.split('\n').pop().slice(1, -1).replace(/"/g, '\\"') + '"').replace(/\n$/, '');
      after.classList.toggle('bad', err);
      box.innerHTML = '';
      box.append(SD.pyCode(code, 'py', exp));
      note.innerHTML = `<b>"${mode}" — ${MODES[mode][0]}.</b> ${MODES[mode][1]} Always open files with <code>with</code>: the file is closed for you, even after an error.`;
    }
    root.append(h('div', { class: 'py-w-row' }, kit.pills(Object.keys(MODES).map((m) => [m, `"${m}" ${MODES[m][0]}`]), mode, (v) => { mode = v; draw(); }), kit.toggle('file already exists', (v) => { exists = v; draw(); }, true)),
      h('div', { class: 'py-w-row', style: { alignItems: 'stretch' } }, h('div', null, h('div', { class: 'mini-title' }, 'Before'), before), h('div', { class: 'big-emoji', style: { alignSelf: 'center' } }, '→'), h('div', null, h('div', { class: 'mini-title' }, 'After'), after)), box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 2. pathlib explorer (POSIX rules)
  // ------------------------------------------------------------------
  SD.pyPathInfo = (s) => {
    const abs = s.startsWith('/');
    const segs = s.split('/').filter((x) => x && x !== '.');
    const parts = (abs ? ['/'] : []).concat(segs);
    const name = segs.length ? segs[segs.length - 1] : '';
    const dot = name.lastIndexOf('.');
    const suffix = dot > 0 && dot < name.length - 1 ? name.slice(dot) : '';
    const stem = suffix ? name.slice(0, dot) : name;
    const suffixes = [];
    if (!name.endsWith('.')) { const bits = name.replace(/^\.+/, '').split('.'); bits.slice(1).forEach((b) => suffixes.push('.' + b)); }
    const parentSegs = segs.slice(0, -1);
    const parent = abs ? '/' + parentSegs.join('/') : parentSegs.join('/') || '.';
    return { name, stem, suffix, suffixes, parent, parts, csv: (parentSegs.length || abs ? parent.replace(/\/$/, '') + '/' : '') + stem + '.csv' };
  };
  W.pathplay = (root) => {
    const input = h('input', { type: 'text', value: 'reports/2026/sales.csv', class: 'iq-search py-mono' });
    const box = h('div');
    function draw() {
      const s = input.value.trim() || '.';
      const P = SD.pyPathInfo(s);
      const tup = (a) => '(' + a.map(pyStr).join(', ') + (a.length === 1 ? ',' : '') + ')';
      const exp = [P.name, pyStr(P.stem), pyStr(P.suffix), '[' + P.suffixes.map(pyStr).join(', ') + ']', P.parent, tup(P.parts), P.name ? P.csv : '(n/a)'].join('\n');
      box.innerHTML = '';
      const code = `from pathlib import PurePosixPath as Path\n\np = Path(${pyStr(s)})\nprint(p.name)\nprint(repr(p.stem))\nprint(repr(p.suffix))\nprint(p.suffixes)\nprint(p.parent)\nprint(p.parts)\nprint(p.with_suffix(".csv") if p.name else "(n/a)")`;
      box.append(SD.pyCode(code, 'py', exp));
    }
    input.addEventListener('input', draw);
    root.append(h('div', { class: 'py-w-row' }, h('label', { class: 'small', style: { flex: 1 } }, 'path = ', input)),
      h('div', { class: 'py-chips' }, ['reports/2026/sales.csv', 'archive.tar.gz', '.bashrc', '/home/asha/notes', 'photos/IMG_0042.JPG'].map((v) => h('button', { type: 'button', class: 'py-chip', onclick: () => { input.value = v; draw(); } }, v))), box,
      h('div', { class: 'w-note', html: 'A <code>Path</code> understands the parts of a path, so you never cut strings by hand. Join paths with <code>/</code>: <code>Path("reports") / "2026" / "sales.csv"</code>. On Windows, real code uses <code>Path</code> (here we use the POSIX version so the result is the same everywhere).' }));
    draw();
  };

  // ------------------------------------------------------------------
  // 3. Lazy generators: pull one item at a time
  // ------------------------------------------------------------------
  W.lazy = (root) => {
    const N = 20;
    let pos = 0, found = [], log = [], work = 0;
    const src = h('div', { class: 'py-chips' }), out = h('div', { class: 'py-chips' }), logBox = h('pre', { class: 'py-big-code', style: { display: 'block', fontSize: '.85rem', maxHeight: '220px', overflow: 'auto' } });
    const statG = kit.stat('generator: items touched'), statL = kit.stat('list version: items touched');
    const note = h('div', { class: 'w-note' });
    function draw() {
      src.innerHTML = '';
      for (let i = 1; i <= N; i++) src.append(h('span', { class: 'py-chip' + (i <= pos ? (i * i % 2 === 0 && found.includes(i * i) ? ' good' : ' dim') : '') }, i));
      out.innerHTML = '';
      found.forEach((v) => out.append(h('span', { class: 'py-chip good' }, v)));
      logBox.textContent = log.join('\n') || 'Press “next()” to pull one value through the pipeline.';
      statG.set(work); statL.set(N + N + N / 2 + ' (all of them, 3 times)');
      note.innerHTML = found.length >= 3
        ? `Done after touching <b>${work}</b> items. The list version built three full lists (${N} squares, ${N / 2} even ones) and then threw most away. With <code>range(10_000_000)</code> the generator still touches ${work}; the list version would need millions — and lots of memory.`
        : 'Nothing runs until something asks for a value. Each <code>next()</code> pulls <b>one</b> number through every step, then everything pauses.';
    }
    function pull() {
      if (found.length >= 3) return;
      while (pos < N) {
        pos++; work++;
        const sq = pos * pos;
        if (sq % 2 === 0) { found.push(sq); log.push(`numbers yields ${pos} → squares yields ${sq} → even ✓ → you get ${sq}`); break; }
        log.push(`numbers yields ${pos} → squares yields ${sq} → odd, skipped`);
      }
      draw();
    }
    const reset = () => { pos = 0; found = []; log = []; work = 0; draw(); };
    root.append(SD.pyCode(`numbers = range(1, ${N + 1})\nsquares = (n * n for n in numbers)          # nothing runs yet\nevens = (s for s in squares if s % 2 == 0)  # still nothing\nfirst3 = [next(evens) for _ in range(3)]    # now it pulls 3 values\nprint(first3)`, 'py', '[4, 16, 36]'),
      h('div', { class: 'py-w-row' }, kit.btn('next(evens) ▸', pull, 'primary'), kit.btn('↺ Reset', reset), statG, statL),
      h('div', { class: 'mini-title' }, 'numbers'), src, h('div', { class: 'mini-title' }, 'values you received'), out, logBox, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 4. Decorators: stack them and watch the order
  // ------------------------------------------------------------------
  const DECOS = {
    log_calls: 'def log_calls(func):\n    @wraps(func)\n    def wrapper(*args):\n        print(f"→ {func.__name__}{args}")\n        result = func(*args)\n        print(f"← {result}")\n        return result\n    return wrapper',
    double: 'def double(func):\n    @wraps(func)\n    def wrapper(*args):\n        return func(*args) * 2\n    return wrapper',
    add_one: 'def add_one(func):\n    @wraps(func)\n    def wrapper(*args):\n        return func(*args) + 1\n    return wrapper',
  };
  SD.pyDecoExpect = (stack) => {
    const out = [];
    const call = (i) => {
      if (i === stack.length) return 5;
      const d = stack[i];
      if (d === 'log_calls') { out.push('→ add(2, 3)'); const v = call(i + 1); out.push('← ' + v); return v; }
      return d === 'double' ? call(i + 1) * 2 : call(i + 1) + 1;
    };
    const r = call(0);
    out.push('result: ' + r);
    return out.join('\n');
  };
  W.decostack = (root) => {
    let stack = ['log_calls', 'double'];
    const list = h('div', { class: 'py-deco-stack' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      list.innerHTML = '';
      stack.forEach((d, i) => list.append(h('div', { class: 'py-deco', style: { marginLeft: i * 18 + 'px' } }, `@${d}`, h('button', { type: 'button', class: 'nd-copy', onclick: () => { stack.splice(i, 1); draw(); } }, '✕'))));
      list.append(h('div', { class: 'py-deco core', style: { marginLeft: stack.length * 18 + 'px' } }, 'def add(a, b): return a + b   → 5'));
      const used = [...new Set(stack)];
      const code = 'from functools import wraps\n\n' + used.map((d) => DECOS[d]).join('\n\n') + '\n\n' + stack.map((d) => '@' + d).join('\n') + (stack.length ? '\n' : '') + 'def add(a, b):\n    return a + b\n\nprint("result:", add(2, 3))';
      box.innerHTML = '';
      box.append(SD.pyCode(code, 'py', SD.pyDecoExpect(stack)));
      note.innerHTML = stack.length
        ? 'Decorators apply <b>bottom-up</b> (the one nearest <code>def</code> wraps first) but run <b>top-down</b> when you call: the top decorator is the outermost layer, like the skin of an onion. Swap <code>double</code> and <code>add_one</code> to see the result change.'
        : 'No decorators: <code>add</code> is just itself. Add some above.';
    }
    root.append(h('div', { class: 'py-w-row' }, h('b', { class: 'small' }, 'Add on top:'), ...Object.keys(DECOS).map((d) => kit.btn('@' + d, () => { if (stack.length < 5) { stack.unshift(d); draw(); } })), kit.btn('↺ Reset', () => { stack = ['log_calls', 'double']; draw(); })),
      h('div', { class: 'grid grid-2', style: { alignItems: 'start' } }, h('div', null, h('div', { class: 'mini-title' }, 'Layers (outermost on top)'), list), box), note);
    draw();
  };

  // ------------------------------------------------------------------
  // 5. with: enter/exit order, errors and suppression
  // ------------------------------------------------------------------
  SD.pyWithExpect = (o) => {
    const L = ['open A', 'open B', 'work'];
    if (!o.err) { L.push('after', 'close B', 'close A', 'program continues'); return L.join('\n'); }
    L.push('close B (saw ValueError)');
    if (o.bSw) { L.push('close A', 'program continues'); return L.join('\n'); }
    L.push('close A (saw ValueError)');
    if (o.aSw) L.push('program continues');
    else L.push('Traceback (most recent call last):\n  ...\nValueError: boom');
    return L.join('\n');
  };
  W.withflow = (root) => {
    const o = { err: false, bSw: false, aSw: false };
    const box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      const code = `class Resource:\n    def __init__(self, name, swallow=False):\n        self.name = name\n        self.swallow = swallow\n\n    def __enter__(self):\n        print(f"open {self.name}")\n        return self\n\n    def __exit__(self, exc_type, exc, tb):\n        extra = f" (saw {exc_type.__name__})" if exc_type else ""\n        print(f"close {self.name}{extra}")\n        return self.swallow        # True = the error stops here\n\nwith Resource("A", swallow=${o.aSw ? 'True' : 'False'}) as a:\n    with Resource("B", swallow=${o.bSw ? 'True' : 'False'}) as b:\n        print("work")\n${o.err ? '        raise ValueError("boom")\n' : ''}        print("after")\nprint("program continues")`;
      box.innerHTML = '';
      box.append(SD.pyCode(code, 'py', SD.pyWithExpect(o)));
      note.innerHTML = 'Resources close in <b>reverse</b> order (last opened, first closed) — and they close <b>even when an error happens</b>. ' +
        (o.err ? (o.bSw ? 'B returned True from <code>__exit__</code>, so the error is swallowed there; A never sees it. (Swallowing errors is rare — <code>contextlib.suppress</code> does it on purpose.)' : o.aSw ? 'The error passed through B, and A swallowed it.' : 'Nobody swallowed the error, so after both close it continues up and the program stops.') : 'Turn on the error.');
    }
    root.append(h('div', { class: 'py-w-row' }, kit.toggle('raise an error inside', (v) => { o.err = v; draw(); }), kit.toggle('B swallows errors', (v) => { o.bSw = v; draw(); }), kit.toggle('A swallows errors', (v) => { o.aSw = v; draw(); })), box, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 6. Type hints: what the checker says vs what Python does
  // ------------------------------------------------------------------
  const HINT_CALLS = [
    ['total([10.0, 20.0])', 'ok', '31.5', 'Matches the hints.'],
    ['total([10, 20])', 'ok', '31.5', 'An <code>int</code> is accepted where a <code>float</code> is expected.'],
    ['total([10.0], tax=0)', 'ok', '10.0', 'Keyword argument, right type.'],
    ['total((10.0, 20.0))', 'error: a tuple is not a list[float]', '31.5', 'Runs fine — but the checker is strict. Hint <code>Sequence[float]</code> (or <code>Iterable[float]</code>) if any sequence is OK.'],
    ['total("12")', 'error: str is not list[float]', "TypeError: unsupported operand type(s) for +: 'int' and 'str'", 'The checker catches it <b>before</b> you run. At runtime it crashes deep inside <code>sum()</code>.'],
    ['total([10.0], tax="5%")', 'error: str is not float', "TypeError: unsupported operand type(s) for +: 'int' and 'str'", 'Same: a clear warning in your editor vs a confusing crash later.'],
    ['total(None)', 'error: None is not list[float]', "TypeError: 'NoneType' object is not iterable", 'A classic: a value that “should never be None” — until it is.'],
  ];
  W.hintcheck = (root) => {
    let k = 0;
    const box = h('div'), verdict = h('div', { class: 'py-w-row' }), note = h('div', { class: 'w-note' });
    function draw() {
      const [call, chk, run, msg] = HINT_CALLS[k];
      const code = `def total(prices: list[float], tax: float = 0.05) -> float:\n    return round(sum(prices) * (1 + tax), 2)\n\nprint(${call})`;
      box.innerHTML = '';
      box.append(SD.pyCode(code, 'py', run));
      verdict.innerHTML = '';
      verdict.append(h('div', { class: 'py-verdict ' + (chk === 'ok' ? 'good' : 'bad') }, h('small', null, '🔍 type checker (before running)'), h('b', null, chk === 'ok' ? '✓ no problems' : '✗ ' + chk.replace('error: ', ''))),
        h('div', { class: 'py-verdict ' + (/Error/.test(run) ? 'bad' : 'good') }, h('small', null, '▶ Python (when running)'), h('b', null, /Error/.test(run) ? '💥 ' + run.split(':')[0] : '✓ prints ' + run)));
      note.innerHTML = msg + ' <b>Python ignores hints when it runs</b>; tools like mypy, pyright or your editor read them.';
      [...pills.children].forEach((b, j) => b.classList.toggle('on', j === k));
    }
    const pills = h('div', { class: 'py-chips' }, HINT_CALLS.map(([c], j) => h('button', { type: 'button', class: 'py-chip', onclick: () => { k = j; draw(); } }, c)));
    root.append(pills, verdict, box, note);
    draw();
  };
})(window.SD);
