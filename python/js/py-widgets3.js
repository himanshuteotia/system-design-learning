// Python playgrounds (stage 3 — functions & errors): call stack, argument matcher, mutable-default trap,
// LEGB scope rings, map/filter/sorted pipeline, try/except path, retry backoff chart.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  // A code panel with one highlighted line.
  const codePanel = (code) => {
    const lines = code.split('\n');
    const pre = h('pre', { class: 'py-lines' });
    const rows = lines.map((t, i) => { const r = h('div', { class: 'py-line' }, h('span', { class: 'py-ln' }, i + 1), h('code', { html: SD.pyHighlight(t || ' ', 'py') })); pre.append(r); return r; });
    pre.mark = (ln, cls = 'on') => rows.forEach((r, i) => { r.classList.toggle('on', i + 1 === ln && cls === 'on'); r.classList.toggle('err', i + 1 === ln && cls === 'err'); });
    pre.marks = (map) => rows.forEach((r, i) => { r.className = 'py-line' + (map[i + 1] ? ' ' + map[i + 1] : ''); });
    return pre;
  };

  // ------------------------------------------------------------------
  // 1. Call stack: frames pile up on each call and come off on return
  // ------------------------------------------------------------------
  const STACKS = {
    two: {
      label: '📐 Two functions',
      code: 'def area(w, h):\n    return w * h\n\ndef describe(w, h):\n    a = area(w, h)\n    return f"{w}x{h} = {a}"\n\nprint(describe(3, 4))',
      steps: [
        { ln: 1, st: [['module', { area: 'function' }]], note: '<code>def</code> does <b>not</b> run the body. It only makes a function object and names it <code>area</code>.' },
        { ln: 4, st: [['module', { area: 'function', describe: 'function' }]], note: 'Same for <code>describe</code>. Nothing has run yet.' },
        { ln: 8, st: [['module', { area: 'function', describe: 'function' }], ['describe', { w: '3', h: '4' }]], note: 'Calling <code>describe(3, 4)</code> creates a new <b>frame</b> (a box for its local variables) on top of the stack.' },
        { ln: 5, st: [['module', { area: 'function', describe: 'function' }], ['describe', { w: '3', h: '4' }], ['area', { w: '3', h: '4' }]], note: '<code>describe</code> calls <code>area</code> → another frame on top. It has its <b>own</b> <code>w</code> and <code>h</code>: same names, different boxes.' },
        { ln: 2, st: [['module', { area: 'function', describe: 'function' }], ['describe', { w: '3', h: '4' }], ['area', { w: '3', h: '4' }]], ret: '12', note: '<code>return w * h</code> sends <b>12</b> back to the caller…' },
        { ln: 5, st: [['module', { area: 'function', describe: 'function' }], ['describe', { w: '3', h: '4', a: '12' }]], note: '…and the <code>area</code> frame is thrown away. Its local variables are gone. <code>a</code> gets 12.' },
        { ln: 6, st: [['module', { area: 'function', describe: 'function' }], ['describe', { w: '3', h: '4', a: '12' }]], ret: "'3x4 = 12'", note: '<code>describe</code> returns its string.' },
        { ln: 8, st: [['module', { area: 'function', describe: 'function' }]], out: '3x4 = 12', note: 'Back at the top level, <code>print</code> shows the result. The stack is back to one frame.' },
      ],
    },
    rec: {
      label: '🪆 Recursion',
      code: 'def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\n\nprint(fact(3))',
      steps: [
        { ln: 6, st: [['module', { fact: 'function' }], ['fact', { n: '3' }]], note: '<code>fact(3)</code> → a frame with n = 3.' },
        { ln: 4, st: [['module', { fact: 'function' }], ['fact', { n: '3' }], ['fact', { n: '2' }]], note: 'It needs <code>fact(2)</code> first, so it <b>waits</b> and a new frame starts.' },
        { ln: 4, st: [['module', { fact: 'function' }], ['fact', { n: '3' }], ['fact', { n: '2' }], ['fact', { n: '1' }]], note: 'Again: <code>fact(1)</code>. Three frames of the same function, each with its own <code>n</code>.' },
        { ln: 3, st: [['module', { fact: 'function' }], ['fact', { n: '3' }], ['fact', { n: '2' }], ['fact', { n: '1' }]], ret: '1', note: 'The <b>base case</b>: n ≤ 1 returns 1 without calling again. Without a base case this would never stop.' },
        { ln: 4, st: [['module', { fact: 'function' }], ['fact', { n: '3' }], ['fact', { n: '2' }]], ret: '2 * 1 = 2', note: 'The n = 2 frame can now finish: 2 × 1.' },
        { ln: 4, st: [['module', { fact: 'function' }], ['fact', { n: '3' }]], ret: '3 * 2 = 6', note: 'Then n = 3: 3 × 2.' },
        { ln: 6, st: [['module', { fact: 'function' }]], out: '6', note: 'Done. Python stops you at about 1000 frames deep: <code>RecursionError</code>. For deep problems, use a loop.' },
      ],
    },
    none: {
      label: '🕳️ Forgot return',
      code: 'def add(a, b):\n    total = a + b\n\nx = add(2, 3)\nprint(x)',
      steps: [
        { ln: 4, st: [['module', { add: 'function' }], ['add', { a: '2', b: '3' }]], note: 'Call <code>add(2, 3)</code>.' },
        { ln: 2, st: [['module', { add: 'function' }], ['add', { a: '2', b: '3', total: '5' }]], note: '<code>total</code> is 5 — but only inside this frame.' },
        { ln: 2, st: [['module', { add: 'function' }], ['add', { a: '2', b: '3', total: '5' }]], ret: 'None', note: 'The body ends with no <code>return</code>, so the function returns <b>None</b>. <code>total</code> is lost with the frame.' },
        { ln: 5, st: [['module', { add: 'function', x: 'None' }]], out: 'None', note: 'A classic bug: the result was computed but never <b>returned</b>. Add <code>return total</code>.' },
      ],
    },
  };
  W.callstack = (root) => {
    let sc = 'two', i = 0;
    const left = h('div'), stack = h('div', { class: 'py-stack' }), note = h('div', { class: 'w-note' }), out = h('pre', { class: 'py-big-code', style: { display: 'block', minHeight: '1.5em' } });
    let pre;
    const back = kit.btn('← Back', () => { if (i > 0) { i--; draw(); } });
    const next = kit.btn('Next step →', () => { if (i < STACKS[sc].steps.length - 1) { i++; draw(); } }, 'primary');
    function load() { left.innerHTML = ''; pre = codePanel(STACKS[sc].code); left.append(pre); i = 0; draw(); }
    function draw() {
      const S = STACKS[sc].steps, st = S[i];
      pre.mark(st.ln);
      stack.innerHTML = '';
      st.st.slice().reverse().forEach(([fn, vars], k) => stack.append(h('div', { class: 'py-frame' + (k === 0 ? ' top' : '') },
        h('div', { class: 'py-frame-h' }, fn === 'module' ? '🌍 module (global)' : `📦 ${fn}()`, k === 0 && st.ret ? h('span', { class: 'py-ret' }, '↩ return ' + st.ret) : null),
        h('div', { class: 'py-chips' }, Object.entries(vars).map(([n, v]) => h('span', { class: 'py-chip' }, `${n} = ${v}`))))));
      let shown = []; S.slice(0, i + 1).forEach((x) => { if (x.out) shown.push(x.out); });
      out.textContent = shown.join('\n') || ' ';
      note.innerHTML = st.note;
      back.disabled = i === 0; next.disabled = i === S.length - 1;
    }
    root.append(kit.pills(Object.keys(STACKS).map((k) => [k, STACKS[k].label]), sc, (v) => { sc = v; load(); }),
      h('div', { class: 'grid grid-2', style: { marginTop: '12px', alignItems: 'start' } },
        h('div', null, left, h('div', { class: 'py-w-row' }, back, next)),
        h('div', null, h('div', { class: 'mini-title' }, 'Call stack (newest on top)'), stack, h('div', { class: 'mini-title', style: { marginTop: '8px' } }, 'Output'), out)), note);
    load();
  };

  // ------------------------------------------------------------------
  // 2. Which argument goes to which parameter? (bindings computed with real Python)
  // ------------------------------------------------------------------
  const ARGS = [
    ['order("tea")', { item: "'tea'", qty: '1', extras: '()', gift: 'False', notes: '{}' }, 'Only the required one. Everything else uses its <b>default</b>.'],
    ['order("tea", 3)', { item: "'tea'", qty: '3', extras: '()', gift: 'False', notes: '{}' }, 'Positional: first value → first parameter, second → second.'],
    ['order("tea", qty=3)', { item: "'tea'", qty: '3', extras: '()', gift: 'False', notes: '{}' }, 'Keyword: say the name. Clearer, and order does not matter.'],
    ['order(qty=3, item="tea")', { item: "'tea'", qty: '3', extras: '()', gift: 'False', notes: '{}' }, 'With keywords you can use any order.'],
    ['order("tea", 2, "milk", "sugar")', { item: "'tea'", qty: '2', extras: "('milk', 'sugar')", gift: 'False', notes: '{}' }, 'Extra positional values go into <code>*extras</code> as a <b>tuple</b>.'],
    ['order("tea", gift=True)', { item: "'tea'", qty: '1', extras: '()', gift: 'True', notes: '{}' }, '<code>gift</code> comes after <code>*extras</code>, so it is <b>keyword-only</b>: you must write <code>gift=</code>.'],
    ['order("tea", 2, gift=True, note="no ice", table=4)', { item: "'tea'", qty: '2', extras: '()', gift: 'True', notes: "{'note': 'no ice', 'table': 4}" }, 'Unknown keywords go into <code>**notes</code> as a <b>dict</b>.'],
    ['order("tea", 2, True)', { item: "'tea'", qty: '2', extras: '(True,)', gift: 'False', notes: '{}' }, '⚠️ Surprise! <code>True</code> is positional, so it lands in <code>extras</code> — <code>gift</code> stays False. That is exactly why keyword-only parameters exist.'],
    ['order()', null, "❌ <b>TypeError: order() missing 1 required positional argument: 'item'</b>"],
    ['order("tea", item="cake")', null, "❌ <b>TypeError: order() got multiple values for argument 'item'</b> — \"tea\" already filled <code>item</code>."],
    ['order(item="tea", 2)', null, '❌ <b>SyntaxError: positional argument follows keyword argument</b>. Positional values always come first.'],
  ];
  W.argmatch = (root) => {
    const PARAMS = [['item', 'required'], ['qty', 'default 1'], ['*extras', 'tuple of extra positionals'], ['gift', 'keyword-only, default False'], ['**notes', 'dict of extra keywords']];
    const sig = h('div', { class: 'py-big-code', style: { display: 'block' } }, 'def order(item, qty=1, *extras, gift=False, **notes):');
    const grid = h('div', { class: 'py-params' });
    const call = h('div', { class: 'py-big-code' });
    const note = h('div', { class: 'w-note' });
    function show(k) {
      const [c, b, msg] = ARGS[k];
      call.textContent = c;
      grid.innerHTML = '';
      PARAMS.forEach(([p, d]) => {
        const key = p.replace(/\*/g, '');
        const v = b ? b[key] : '—';
        const isDefault = b && ((key === 'qty' && v === '1' && !/, *\d|qty=/.test(c)) || (key === 'gift' && !/gift=/.test(c)) || v === '()' || v === '{}');
        grid.append(h('div', { class: 'py-param' + (b ? (isDefault ? ' dflt' : ' set') : ' err') }, h('b', null, p), h('span', { class: 'py-mono' }, v), h('small', null, isDefault ? 'default' : d)));
      });
      note.innerHTML = msg;
      [...btns.children].forEach((x, j) => x.classList.toggle('on', j === k));
    }
    const btns = h('div', { class: 'py-chips' }, ARGS.map(([c, b], k) => h('button', { type: 'button', class: 'py-chip', style: { fontSize: '.8rem' }, onclick: () => show(k) }, (b ? '' : '⚠️ ') + c)));
    root.append(sig, h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'Pick a call'), btns, h('div', { class: 'py-w-row' }, call), grid, note);
    show(0);
  };

  // ------------------------------------------------------------------
  // 3. The mutable default argument trap
  // ------------------------------------------------------------------
  W.mutdefault = (root) => {
    let bad = [], calls = 0;
    const left = h('pre', { class: 'py-big-code', style: { display: 'block', fontSize: '.9rem' } });
    const right = h('pre', { class: 'py-big-code', style: { display: 'block', fontSize: '.9rem' } });
    const items = ['pen', 'cup', 'map', 'key', 'hat'];
    const draw = () => {
      left.textContent = 'def add(item, bag=[]):      # ❌\n    bag.append(item)\n    return bag\n\n' + (calls ? items.slice(0, calls).map((it, i) => `add("${it}") → [${bad.slice(0, i + 1).map((x) => `'${x}'`).join(', ')}]`).join('\n') : '(press the button)');
      right.textContent = 'def add(item, bag=None):    # ✅\n    if bag is None:\n        bag = []\n    bag.append(item)\n    return bag\n\n' + (calls ? items.slice(0, calls).map((it) => `add("${it}") → ['${it}']`).join('\n') : '(press the button)');
    };
    const note = h('div', { class: 'w-note', html: 'The default <code>[]</code> is made <b>once</b>, when <code>def</code> runs — not on every call. Every call without a bag shares that one list, so it keeps growing. Use <code>None</code> and make a new list inside.' });
    root.append(h('div', { class: 'py-w-row' }, kit.btn('Call add() again', () => { if (calls < items.length) { bad.push(items[calls]); calls++; draw(); } }, 'primary'), kit.btn('↺ Reset', () => { bad = []; calls = 0; draw(); })),
      h('div', { class: 'grid grid-2' }, left, right), note);
    draw();
  };

  // ------------------------------------------------------------------
  // 4. LEGB scope rings
  // ------------------------------------------------------------------
  W.legb = (root) => {
    const has = { L: true, E: true, G: true };
    let name = 'x';
    const rings = h('div');
    const code = h('div');
    const note = h('div', { class: 'w-note' });
    function draw() {
      const order = name === 'x' ? ['L', 'E', 'G', 'B'].filter((k) => k === 'B' ? false : has[k]) : ['B'];
      const hit = name === 'len' ? 'B' : order[0] || null;
      const lbl = { L: 'Local — inside inner()', E: 'Enclosing — inside outer()', G: 'Global — the module', B: 'Built-in — print, len, int…' };
      const val = { L: '"local"', E: '"enclosing"', G: '"global"', B: '&lt;built-in function len&gt;' };
      const ring = (k, kid) => h('div', { class: 'py-ring' + (hit === k ? ' hit' : '') + (name === 'x' && k !== 'B' && !has[k] ? ' empty' : '') },
        h('div', { class: 'py-ring-h', html: `<b>${k}</b> ${lbl[k]}` + (name === 'x' ? (k === 'B' ? '' : has[k] ? ` · has <code>x = ${val[k]}</code>` : ' · no x here') : k === 'B' ? ' · has <code>len</code>' : '') }), kid);
      rings.innerHTML = '';
      rings.append(ring('B', ring('G', ring('E', ring('L', h('div', { class: 'py-ring-q' }, `🔎 print(${name})`))))));
      const L = has.L ? '        x = "local"\n' : '', E = has.E ? '    x = "enclosing"\n' : '', G = has.G ? 'x = "global"\n' : '';
      code.innerHTML = '';
      const out = name === 'len' ? '<built-in function len>' : hit ? { L: 'local', E: 'enclosing', G: 'global' }[hit] : "NameError: name 'x' is not defined";
      code.append(SD.pyCode(`${G}def outer():\n${E}    def inner():\n${L}        print(${name})\n    inner()\n\nouter()`, 'py', out));
      note.innerHTML = name === 'len'
        ? 'Python searches <b>L → E → G → B</b>. Nobody defined <code>len</code>, so it is found in Built-in. (If you write <code>len = 5</code> at the top, you <b>hide</b> the built-in — a common bug.)'
        : hit ? `Python searches <b>L → E → G → B</b> and stops at the <b>first</b> ring that has <code>x</code>: here <b>${hit}</b>.` : 'No ring has <code>x</code> → <b>NameError</b>. Turn a checkbox back on.';
    }
    root.append(h('div', { class: 'py-w-row' }, kit.pills([['x', 'look up x'], ['len', 'look up len']], name, (v) => { name = v; draw(); }),
      kit.toggle('local x', (v) => { has.L = v; draw(); }, true), kit.toggle('enclosing x', (v) => { has.E = v; draw(); }, true), kit.toggle('global x', (v) => { has.G = v; draw(); }, true)),
    h('div', { class: 'grid grid-2', style: { alignItems: 'start' } }, rings, code), note);
    draw();
  };

  // ------------------------------------------------------------------
  // 5. Functions as values: filter → map → sorted pipeline
  // ------------------------------------------------------------------
  W.pipeline = (root) => {
    const words = ['kiwi', 'Apple', 'fig', 'banana', 'Cherry'];
    const F = [['(no filter)', null], ['lambda w: len(w) > 3', (w) => w.length > 3], ['str.istitle', (w) => /^[A-Z][a-z]*$/.test(w)]];
    const M = [['(no map)', null], ['str.lower', (w) => w.toLowerCase()], ['len', (w) => w.length], ['lambda w: w[::-1]', (w) => [...w].reverse().join('')]];
    const K = [['(natural order)', null], ['len', 'len'], ['str.lower', 'lower']];
    let f = 1, m = 1, k = 0, rev = false;
    const out = h('div');
    const pyv = (v) => (typeof v === 'number' ? String(v) : `'${v}'`);
    function draw() {
      let data = words.filter((w) => !F[f][1] || F[f][1](w));
      if (M[m][1]) data = data.map(M[m][1]);
      let err = null;
      const key = K[k][1];
      if (key === 'lower' && data.some((x) => typeof x === 'number')) err = "TypeError: descriptor 'lower' for 'str' objects doesn't apply to a 'int' object";
      else if (key === 'len' && data.some((x) => typeof x === 'number')) err = "TypeError: object of type 'int' has no len()";
      let res = data.slice();
      if (!err) {
        const kf = key === 'len' ? (x) => x.length : key === 'lower' ? (x) => x.toLowerCase() : (x) => x;
        // Python's sort is stable even with reverse=True: ties keep their original order.
        const dir = rev ? -1 : 1;
        res.sort((a, b) => { const A = kf(a), B = kf(b); return A < B ? -dir : A > B ? dir : 0; });
      }
      const chain = (inner) => {
        let s = 'words';
        if (F[f][1]) s = `filter(${F[f][0]}, ${s})`;
        if (M[m][1]) s = `map(${M[m][0]}, ${s})`;
        return `sorted(${s}${key ? `, key=${K[k][0]}` : ''}${rev ? ', reverse=True' : ''})`;
      };
      const expr = M[m][1] ? (M[m][0].startsWith('lambda') ? 'w[::-1]' : M[m][0] === 'len' ? 'len(w)' : 'w.lower()') : 'w';
      const cond = F[f][1] ? (F[f][0].startsWith('lambda') ? ' if len(w) > 3' : ' if w.istitle()') : '';
      const comp = `sorted([${expr} for w in words${cond}]${key ? `, key=${K[k][0]}` : ''}${rev ? ', reverse=True' : ''})`;
      const src = `words = ['kiwi', 'Apple', 'fig', 'banana', 'Cherry']\n`;
      const result = err || '[' + res.map(pyv).join(', ') + ']';
      out.innerHTML = '';
      out.append(h('div', { class: 'grid grid-2' },
        h('div', null, h('div', { class: 'mini-title' }, 'Passing functions in'), SD.pyCode(src + `print(${chain()})`, 'py', result)),
        h('div', null, h('div', { class: 'mini-title' }, 'Same with a comprehension'), SD.pyCode(src + `print(${comp})`, 'py', result))),
      h('div', { class: 'w-note', html: err ? '❌ The key function gets each <b>item</b>. After <code>map(len, …)</code> the items are ints, and ints have no <code>.lower()</code> or <code>len()</code>.'
        : 'Notice: we pass <code>len</code> and <code>str.lower</code> <b>without brackets</b>. We hand over the function itself; <code>sorted</code> calls it on each item. Capital letters sort before small ones unless you use <code>key=str.lower</code>.' }));
    }
    const row = (lbl, opts, cur, set) => h('div', { class: 'py-w-row' }, h('b', { class: 'small', style: { minWidth: '70px' } }, lbl), kit.pills(opts.map(([c], i) => [String(i), c]), String(cur), (v) => { set(+v); draw(); }));
    root.append(row('filter', F, f, (v) => { f = v; }), row('map', M, m, (v) => { m = v; }), row('sort key', K, k, (v) => { k = v; }),
      h('div', { class: 'py-w-row' }, kit.toggle('reverse=True', (v) => { rev = v; draw(); })), out);
    draw();
  };

  // ------------------------------------------------------------------
  // 6. try / except / else / finally: which blocks run?
  // ------------------------------------------------------------------
  W.tryflow = (root) => {
    const input = h('input', { type: 'text', value: '4', class: 'iq-search py-mono', style: { width: '140px' } });
    let catchValue = true;
    const box = h('div'), out = h('pre', { class: 'py-big-code', style: { display: 'block', minHeight: '2.5em', fontSize: '.92rem' } }), note = h('div', { class: 'w-note' });
    const pyFloat = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
    function draw() {
      const t = input.value;
      const code = 'text = ' + JSON.stringify(t) + '\ntry:\n    n = int(text)\n    r = 100 / n\n' + (catchValue ? 'except ValueError:\n    print("not a whole number")\n' : '') + 'except ZeroDivisionError:\n    print("cannot divide by 0")\nelse:\n    print("result", r)\nfinally:\n    print("done")';
      const L = code.split('\n');
      const at = (s) => L.findIndex((l) => l.trim().startsWith(s)) + 1;
      const isInt = /^\s*[+-]?\d+(_\d+)*\s*$/.test(t);
      const n = isInt ? parseInt(t.replace(/_/g, ''), 10) : NaN;
      const marks = {}, lines = [];
      marks[at('n = int')] = 'on';
      let err = null, what;
      if (!isInt) { err = 'ValueError'; marks[at('n = int')] = 'err'; }
      else { marks[at('r = 100')] = n === 0 ? 'err' : 'on'; if (n === 0) err = 'ZeroDivisionError'; }
      const skip = (from, to) => { for (let i = from; i <= to; i++) if (!marks[i]) marks[i] = 'skip'; };
      if (!err) {
        skip(at('except'), at('else') - 1);
        marks[at('else')] = 'on'; marks[at('else') + 1] = 'on'; lines.push('result ' + pyFloat(100 / n));
        what = 'No error → every <code>except</code> is skipped, <code>else</code> runs, then <code>finally</code>.';
      } else if (err === 'ValueError' && catchValue) {
        marks[at('r = 100')] = 'skip'; marks[at('except ValueError')] = 'on'; marks[at('except ValueError') + 1] = 'on'; lines.push('not a whole number');
        skip(at('except ZeroDivisionError'), at('else') + 1);
        what = '<code>int()</code> fails → Python jumps <b>straight</b> to the matching <code>except</code>. The rest of the <code>try</code> block never runs. <code>else</code> is skipped.';
      } else if (err === 'ZeroDivisionError') {
        marks[at('except ZeroDivisionError')] = 'on'; marks[at('except ZeroDivisionError') + 1] = 'on'; lines.push('cannot divide by 0');
        if (catchValue) skip(at('except ValueError'), at('except ValueError') + 1);
        skip(at('else'), at('else') + 1);
        what = 'Python checks each <code>except</code> from the top and runs the <b>first one that matches</b> the error type.';
      } else {
        marks[at('r = 100')] = 'skip'; skip(at('except'), at('else') + 1);
        what = 'No <code>except</code> matches <code>ValueError</code>, so the error is <b>not handled</b>: <code>finally</code> still runs, then the program crashes with a traceback.';
      }
      marks[at('finally')] = 'on'; marks[at('finally') + 1] = 'on'; lines.push('done');
      if (err === 'ValueError' && !catchValue) lines.push('Traceback (most recent call last):\n  ...\nValueError: invalid literal for int() with base 10: ' + JSON.stringify(t).replace(/^"|"$/g, "'"));
      box.innerHTML = '';
      const pre = codePanel(code); pre.marks(marks); box.append(pre);
      out.textContent = lines.join('\n');
      note.innerHTML = what + ' <b>finally</b> runs in every case — use it to close files or connections.';
    }
    input.addEventListener('input', draw);
    root.append(h('div', { class: 'py-w-row' }, h('label', { class: 'small' }, 'text = ', input),
      h('div', { class: 'py-chips' }, ['4', '8', 'abc', '0', '2.5', ' 7 '].map((v) => h('button', { type: 'button', class: 'py-chip', onclick: () => { input.value = v; draw(); } }, JSON.stringify(v)))),
      kit.toggle('catch ValueError', (v) => { catchValue = v; draw(); }, true)),
    h('div', { class: 'grid grid-2', style: { alignItems: 'start' } }, box, h('div', null, h('div', { class: 'mini-title' }, 'Output'), out)), note,
    h('div', { class: 'muted small' }, 'Green = runs · red = the error happens here · faded = skipped.'));
    draw();
  };

  // ------------------------------------------------------------------
  // 7. Retry with exponential backoff (bars)
  // ------------------------------------------------------------------
  W.backoff = (root) => {
    let base = 0.5, tries = 5, jitter = false, seed = 1;
    const chart = h('div'), stats = h('div', { class: 'py-w-row' }), note = h('div', { class: 'w-note' });
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    function draw() {
      seed = 7;
      const waits = [];
      for (let i = 0; i < tries - 1; i++) { const d = base * Math.pow(2, i); waits.push(jitter ? +(d * (0.5 + rnd() / 2)).toFixed(2) : d); }
      chart.innerHTML = '';
      if (waits.length) chart.append(SD.chart.bars({ h: 220, cats: waits.map((_, i) => `after try ${i + 1}`), series: [{ name: 'wait (s)', values: waits, color: SD.chart.colors.accent }], y: { min: 0, label: 'seconds to wait', fmt: (v) => v + 's' }, valueLabels: true }));
      const total = waits.reduce((a, b) => a + b, 0);
      stats.innerHTML = '';
      stats.append(kit.stat('attempts', tries), kit.stat('total waiting', total.toFixed(1) + ' s'), kit.stat('last wait', (waits[waits.length - 1] || 0) + ' s'));
      note.innerHTML = `Each wait is <b>double</b> the one before. Early retries are quick (most errors are short blips); later ones give a struggling server time to recover. ${jitter ? '<b>Jitter</b> makes each client wait a slightly different time, so 1,000 clients do not all retry at the same second.' : 'Turn on <b>jitter</b> to see why real systems add randomness.'}`;
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.slider('first wait', 0.25, 2, 0.25, base, (v) => { base = v; draw(); }, (v) => v + ' s'),
      kit.slider('attempts', 2, 8, 1, tries, (v) => { tries = v; draw(); }),
      kit.toggle('jitter', (v) => { jitter = v; draw(); })), stats, chart, note);
    draw();
  };
})(window.SD);
