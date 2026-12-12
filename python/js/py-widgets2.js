// Python playgrounds (stage 2 — collections): list ops, dict drawers, set Venn, comprehension builder, lookup-speed chart, tuple unpacking.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;
  const W = SD.pyWidgets;
  const q = (v) => (typeof v === 'string' ? `'${v}'` : String(v));
  const fmtList = (a) => '[' + a.map(q).join(', ') + ']';

  // ------------------------------------------------------------------
  // 1. List operations: see what moves, and what it costs
  // ------------------------------------------------------------------
  W.listops = (root) => {
    let L = ['tea', 'milk', 'eggs', 'rice'];
    const pool = ['bread', 'jam', 'salt', 'oil', 'figs', 'nuts', 'kiwi', 'soap'];
    let k = 0;
    const nextItem = () => pool[k++ % pool.length];
    const row = h('div', { class: 'py-slice' });
    const code = h('div', { class: 'py-big-code', style: { display: 'block' } });
    const note = h('div', { class: 'w-note' });
    const moved = kit.stat('items moved');
    const len = kit.stat('len(lst)');
    function draw(hot = [], shift = [], msg = '') {
      row.innerHTML = '';
      L.forEach((v, i) => row.append(h('div', { class: 'py-cell' + (hot.includes(i) ? ' on' : '') + (shift.includes(i) ? ' py-shift' : ''), style: { width: 'auto', minWidth: '56px', padding: '0 6px' } }, h('b', { style: { fontSize: '.95rem' } }, v), h('i', null, i))));
      if (!L.length) row.append(h('span', { class: 'muted' }, '[] — empty list'));
      len.set(L.length);
      if (msg) note.innerHTML = msg;
    }
    function op(c, fn) { const r = fn(); code.textContent = `lst = ${fmtList(r.before)}\n${c}` + (r.ret !== undefined ? `\n# → ${r.ret}` : ''); moved.set(r.moved ?? 0); draw(r.hot || [], r.shift || [], r.msg); }
    const ops = [
      ['append(x)', () => { const before = [...L], x = nextItem(); L.push(x); return { before, hot: [L.length - 1], moved: 0, msg: `<code>append</code> adds to the <b>end</b>. Nothing else moves → fast (O(1)).` }; }, 'lst.append'],
      ['insert(0, x)', () => { const before = [...L], x = nextItem(); L.unshift(x); return { before, hot: [0], shift: L.map((_, i) => i).slice(1), moved: L.length - 1, msg: `<code>insert(0, x)</code> puts it at the <b>front</b>. Every other item shifts one place right → slow for big lists (O(n)). Need a fast front? Use <code>collections.deque</code>.` }; }, 'lst.insert'],
      ['pop()', () => { const before = [...L]; if (!L.length) return { before, ret: 'IndexError: pop from empty list', msg: '❌ You cannot pop from an empty list.' }; const x = L.pop(); return { before, ret: q(x), moved: 0, msg: `<code>pop()</code> removes and <b>returns</b> the last item. Fast.` }; }, 'lst.pop'],
      ['pop(0)', () => { const before = [...L]; if (!L.length) return { before, ret: 'IndexError: pop from empty list', msg: '❌ Empty list.' }; const x = L.shift(); return { before, ret: q(x), shift: L.map((_, i) => i), moved: L.length, msg: `<code>pop(0)</code> removes the first item, then all the others shift left. O(n).` }; }, 'lst.pop'],
      ['remove(x)', () => { const before = [...L]; const x = L[Math.floor(L.length / 2)]; if (x === undefined) return { before, ret: 'ValueError', msg: '❌ Nothing to remove.' }; const i = L.indexOf(x); L.splice(i, 1); return { before, ret: 'None', shift: L.map((_, j) => j).slice(i), moved: L.length - i, msg: `<code>remove(${q(x)})</code> searches for the <b>first</b> match, deletes it and shifts the rest. If the value is missing you get a <b>ValueError</b>.`, code: x }; }, 'lst.remove'],
      ['sort()', () => { const before = [...L]; L.sort(); return { before, ret: 'None', hot: L.map((_, i) => i), msg: '<code>sort()</code> changes the list <b>in place</b> and returns <code>None</code>. Use <code>sorted(lst)</code> to get a <b>new</b> sorted list and keep the old one.' }; }, 'lst.sort'],
      ['reverse()', () => { const before = [...L]; L.reverse(); return { before, ret: 'None', hot: L.map((_, i) => i), msg: '<code>reverse()</code> flips in place. <code>lst[::-1]</code> makes a reversed <b>copy</b>.' }; }, 'lst.reverse'],
      ["'eggs' in lst", () => { const before = [...L]; const i = L.indexOf('eggs'); return { before, ret: String(i >= 0).replace(/^./, (c) => c.toUpperCase()), hot: i >= 0 ? [i] : [], moved: 0, msg: `<code>in</code> checks items one by one from the start (${i >= 0 ? i + 1 : L.length} checks here). Fine for small lists; for many lookups use a <b>set</b>.` }; }, ''],
    ];
    const label = (c) => {
      if (c === 'remove(x)') return `lst.remove(${q(L[Math.floor(L.length / 2)])})`;
      if (c === 'append(x)' || c === 'insert(0, x)') return 'lst.' + c.replace('x', q(pool[k % pool.length]));
      return c.startsWith("'") ? c : 'lst.' + c;
    };
    const btns = h('div', { class: 'py-chips' }, ops.map(([c, fn]) => h('button', { type: 'button', class: 'py-chip', onclick: () => op(label(c), fn) }, c)));
    root.append(btns, row, h('div', { class: 'py-w-row' }, len, moved, kit.btn('↺ Reset', () => { L = ['tea', 'milk', 'eggs', 'rice']; k = 0; code.textContent = ''; moved.set(0); draw([], [], 'Click an operation.'); })), code, note);
    draw([], [], 'Click an operation. Watch which items <b>move</b> — moving costs time on big lists.');
  };

  // ------------------------------------------------------------------
  // 2. Dict: labelled drawers. Set, get, .get with default, delete, KeyError.
  // ------------------------------------------------------------------
  W.dictbox = (root) => {
    const D = new Map([['name', "'Asha'"], ['city', "'Dubai'"], ['age', '29']]);
    const keyIn = h('input', { type: 'text', value: 'role', class: 'iq-search py-mono', style: { width: '120px' } });
    const valIn = h('input', { type: 'text', value: "'dev'", class: 'iq-search py-mono', style: { width: '120px' } });
    const grid = h('div', { class: 'py-drawers' });
    const code = h('div', { class: 'py-big-code', style: { display: 'block' } });
    const note = h('div', { class: 'w-note' });
    const key = () => keyIn.value.trim() || 'x';
    function draw(hot, bad) {
      grid.innerHTML = '';
      [...D].forEach(([k, v]) => grid.append(h('div', { class: 'py-drawer' + (k === hot ? ' on' : '') }, h('span', { class: 'py-drawer-k' }, `'${k}'`), h('span', { class: 'py-drawer-v' }, v))));
      if (bad) grid.append(h('div', { class: 'py-drawer bad' }, h('span', { class: 'py-drawer-k' }, `'${bad}'`), h('span', { class: 'py-drawer-v' }, '❓ no drawer')));
    }
    const act = (c, out, msg, hot, bad) => { code.textContent = c + (out != null ? `\n# → ${out}` : ''); note.innerHTML = msg; draw(hot, bad); };
    const ops = [
      ['d[key] = value', () => { const k = key(), had = D.has(k); D.set(k, valIn.value.trim() || 'None'); act(`d['${k}'] = ${D.get(k)}`, null, had ? `The key existed, so its value is <b>replaced</b>. A dict never has two equal keys.` : `New key → a new drawer at the end. Dicts keep insertion order (Python 3.7+).`, k); }],
      ['d[key]', () => { const k = key(); if (D.has(k)) act(`d['${k}']`, D.get(k), 'Direct lookup by key. Fast, no matter how big the dict is.', k); else act(`d['${k}']`, `KeyError: '${k}'`, '❌ <b>KeyError</b>: square brackets crash when the key is missing. Use <code>.get()</code> or check with <code>in</code> first.', null, k); }],
      ['d.get(key, "?")', () => { const k = key(); act(`d.get('${k}', '?')`, D.has(k) ? D.get(k) : "'?'", D.has(k) ? '<code>.get()</code> works like <code>d[key]</code> when the key exists…' : '…and gives the <b>default</b> instead of crashing when it does not. Without a default it gives <code>None</code>.', D.has(k) ? k : null, D.has(k) ? null : k); }],
      ['key in d', () => { const k = key(); act(`'${k}' in d`, D.has(k) ? 'True' : 'False', '<code>in</code> checks the <b>keys</b>, not the values. Also fast.', D.has(k) ? k : null); }],
      ['del d[key]', () => { const k = key(); if (D.has(k)) { D.delete(k); act(`del d['${k}']`, null, 'The drawer is gone. <code>d.pop(key, None)</code> does the same but returns the value and never crashes.'); } else act(`del d['${k}']`, `KeyError: '${k}'`, '❌ You cannot delete a key that is not there.', null, k); }],
      ['for k, v in d.items()', () => { act('for k, v in d.items():\n    print(k, v)', [...D].map(([k, v]) => `${k} ${v.replace(/^'|'$/g, '')}`).join(' | '), 'Loop over pairs with <code>.items()</code>. <code>.keys()</code> and <code>.values()</code> give one side only.'); }],
    ];
    root.append(h('div', { class: 'py-w-row' }, h('label', { class: 'small' }, 'key ', keyIn), h('label', { class: 'small' }, 'value ', valIn)),
      h('div', { class: 'py-chips' }, ops.map(([c, fn]) => h('button', { type: 'button', class: 'py-chip', onclick: fn }, c))),
      h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'd = { … }  (each drawer: key → value)'), grid, code, note);
    act("d = {'name': 'Asha', 'city': 'Dubai', 'age': 29}", null, 'Type a key, then click an operation. Try a key that does <b>not</b> exist with <code>d[key]</code> and with <code>.get()</code>.');
  };

  // ------------------------------------------------------------------
  // 3. Sets: a Venn diagram for | & - ^
  // ------------------------------------------------------------------
  W.venn = (root) => {
    const aIn = h('input', { type: 'text', value: 'python, sql, git, docker', class: 'iq-search py-mono' });
    const bIn = h('input', { type: 'text', value: 'git, docker, react, figma', class: 'iq-search py-mono' });
    let op = '&';
    const svgBox = h('div');
    const code = h('div', { class: 'py-big-code', style: { display: 'block' } });
    const note = h('div', { class: 'w-note' });
    const parse = (el) => [...new Set(el.value.split(',').map((x) => x.trim()).filter(Boolean))];
    const NOTES = { '|': '<b>Union</b> <code>a | b</code>: everything in either set. Duplicates appear once.', '&': '<b>Intersection</b> <code>a &amp; b</code>: only items in <b>both</b> sets.', '-': '<b>Difference</b> <code>a - b</code>: in a, but not in b. Order matters: <code>b - a</code> is different.', '^': '<b>Symmetric difference</b> <code>a ^ b</code>: in one set or the other, but <b>not both</b>.' };
    function draw() {
      const A = parse(aIn), B = parse(bIn);
      const both = A.filter((x) => B.includes(x)), onlyA = A.filter((x) => !B.includes(x)), onlyB = B.filter((x) => !A.includes(x));
      const on = { '|': [1, 1, 1], '&': [0, 1, 0], '-': [1, 0, 0], '^': [1, 0, 1] }[op];
      const res = [...(on[0] ? onlyA : []), ...(on[1] ? both : []), ...(on[2] ? onlyB : [])];
      const fill = (yes) => (yes ? 'color-mix(in srgb, var(--accent) 45%, transparent)' : 'transparent');
      const svg = s('svg', { viewBox: '0 0 520 240', class: 'py-venn' },
        s('defs', null, s('clipPath', { id: 'vA' }, s('circle', { cx: 200, cy: 120, r: 105 })), s('clipPath', { id: 'vB' }, s('circle', { cx: 320, cy: 120, r: 105 }))),
        s('circle', { cx: 200, cy: 120, r: 105, style: `fill:${fill(on[0])}` }),
        s('circle', { cx: 320, cy: 120, r: 105, style: `fill:${fill(on[2])}` }),
        s('circle', { cx: 320, cy: 120, r: 105, 'clip-path': 'url(#vA)', style: `fill:${on[1] ? 'color-mix(in srgb, var(--accent) 70%, transparent)' : 'var(--surface)'}` }),
        s('circle', { cx: 200, cy: 120, r: 105, style: 'fill:none;stroke:var(--text);stroke-width:2' }),
        s('circle', { cx: 320, cy: 120, r: 105, style: 'fill:none;stroke:var(--text);stroke-width:2' }),
        s('text', { x: 110, y: 26, style: 'font-weight:800;fill:var(--text)' }, 'a'), s('text', { x: 405, y: 26, style: 'font-weight:800;fill:var(--text)' }, 'b'));
      const put = (items, x) => items.forEach((t, i) => svg.append(s('text', { x, y: 120 - (items.length - 1) * 11 + i * 22, 'text-anchor': 'middle', style: 'font:600 14px var(--mono);fill:var(--text)' }, t)));
      put(onlyA, 145); put(both, 260); put(onlyB, 375);
      svgBox.innerHTML = ''; svgBox.append(svg);
      const fmt = (arr) => (arr.length ? '{' + arr.map((x) => `'${x}'`).join(', ') + '}' : 'set()');
      code.textContent = `a = ${fmt(A)}\nb = ${fmt(B)}\na ${op} b\n# → ${fmt(res)}`;
      note.innerHTML = NOTES[op] + ' <span class="muted">(Sets have no order — Python may print the items in a different order.)</span>';
    }
    [aIn, bIn].forEach((el) => el.addEventListener('input', draw));
    root.append(h('div', { class: 'grid grid-2' }, h('label', { class: 'small' }, 'a = ', aIn), h('label', { class: 'small' }, 'b = ', bIn)),
      kit.pills([['|', 'a | b  union'], ['&', 'a & b  both'], ['-', 'a - b  only a'], ['^', 'a ^ b  not both']], op, (v) => { op = v; draw(); }), svgBox, code, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 4. Comprehension builder: pick source, transform, filter → code + loop + result
  // ------------------------------------------------------------------
  W.compbuild = (root) => {
    const SRC = { nums: ['range(1, 11)', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]], words: ['words', ['sun', 'planet', 'moon', 'galaxy', 'star']], prices: ['prices', [12.5, 99, 3, 45.25, 8]] };
    const MAP = {
      nums: [['x', (x) => x], ['x * x', (x) => x * x], ['x * 10', (x) => x * 10], ['str(x)', (x) => `'${x}'`]],
      words: [['w', (x) => `'${x}'`], ['w.upper()', (x) => `'${x.toUpperCase()}'`], ['len(w)', (x) => x.length], ['w[0]', (x) => `'${x[0]}'`]],
      prices: [['p', (x) => x], ['round(p * 1.05, 2)', (x) => Math.round(x * 105) / 100], ['int(p)', (x) => Math.trunc(x)]],
    };
    const FIL = {
      nums: [['', null], ['if x % 2 == 0', (x) => x % 2 === 0], ['if x > 5', (x) => x > 5]],
      words: [['', null], ['if len(w) > 4', (x) => x.length > 4], ["if 'a' in w", (x) => x.includes('a')]],
      prices: [['', null], ['if p < 20', (x) => x < 20], ['if p >= 10', (x) => x >= 10]],
    };
    const VAR = { nums: 'x', words: 'w', prices: 'p' };
    let src = 'nums', m = 1, f = 1, kind = 'list';
    const body = h('div');
    function draw() {
      const [srcName, data] = SRC[src], v = VAR[src];
      const [mc, mf] = MAP[src][m], [fc, ff] = FIL[src][f];
      const keep = data.filter((x) => !ff || ff(x));
      const res = keep.map(mf);
      const pre = src === 'words' ? "words = ['sun', 'planet', 'moon', 'galaxy', 'star']\n" : src === 'prices' ? 'prices = [12.5, 99, 3, 45.25, 8]\n' : '';
      const fmtNum = (x) => (typeof x === 'number' && !Number.isInteger(x) ? String(x) : String(x));
      let comp, result;
      if (kind === 'list') { comp = `[${mc} for ${v} in ${srcName}${fc ? ' ' + fc : ''}]`; result = '[' + res.map(fmtNum).join(', ') + ']'; }
      else if (kind === 'set') { comp = `{${mc} for ${v} in ${srcName}${fc ? ' ' + fc : ''}}`; const u = [...new Set(res.map(String))]; result = u.length ? '{' + u.join(', ') + '}' : 'set()'; }
      else { comp = `{${v}: ${mc} for ${v} in ${srcName}${fc ? ' ' + fc : ''}}`; result = '{' + keep.map((x, i) => `${src === 'words' ? `'${x}'` : x}: ${fmtNum(res[i])}`).join(', ') + '}'; }
      const loop = kind === 'list' ? `result = []\nfor ${v} in ${srcName}:\n${fc ? `    ${fc}:\n        result.append(${mc})` : `    result.append(${mc})`}`
        : kind === 'set' ? `result = set()\nfor ${v} in ${srcName}:\n${fc ? `    ${fc}:\n        result.add(${mc})` : `    result.add(${mc})`}`
          : `result = {}\nfor ${v} in ${srcName}:\n${fc ? `    ${fc}:\n        result[${v}] = ${mc}` : `    result[${v}] = ${mc}`}`;
      body.innerHTML = '';
      const chips = h('div', { class: 'py-chips' }, data.map((x) => h('span', { class: 'py-chip ' + (ff && !ff(x) ? 'dim' : 'good') }, src === 'words' ? x : x)));
      body.append(h('div', { class: 'mini-title' }, `Items from ${srcName} (grey = filtered out)`), chips,
        h('div', { class: 'grid grid-2', style: { marginTop: '10px' } },
          h('div', null, h('div', { class: 'mini-title' }, 'Comprehension — one line'), SD.pyCode(pre + 'result = ' + comp + '\nprint(result)', 'py', result)),
          h('div', null, h('div', { class: 'mini-title' }, 'Same thing as a loop'), SD.pyCode(pre + loop + '\nprint(result)', 'py', result))),
        h('div', { class: 'w-note', html: 'Read it as: <b>what to keep</b> · <b>for each item</b> · <b>only if…</b>. ' + (kind === 'set' ? 'A set comprehension removes duplicates.' : kind === 'dict' ? 'A dict comprehension makes key: value pairs.' : 'Square brackets → a list.') }));
    }
    const mPills = h('span'), fPills = h('span');
    function controls() {
      mPills.innerHTML = ''; fPills.innerHTML = '';
      mPills.append(kit.pills(MAP[src].map(([c], i) => [String(i), c]), String(m), (v) => { m = +v; draw(); }));
      fPills.append(kit.pills(FIL[src].map(([c], i) => [String(i), c || 'no filter']), String(f), (v) => { f = +v; draw(); }));
    }
    root.append(
      h('div', { class: 'py-w-row' }, h('b', { class: 'small' }, 'Make a'), kit.pills([['list', '[ list ]'], ['set', '{ set }'], ['dict', '{ k: v }']], kind, (v) => { kind = v; draw(); })),
      h('div', { class: 'py-w-row' }, h('b', { class: 'small' }, 'From'), kit.pills([['nums', 'range(1, 11)'], ['words', 'words'], ['prices', 'prices']], src, (v) => { src = v; m = 1; f = 1; controls(); draw(); })),
      h('div', { class: 'py-w-row' }, h('b', { class: 'small' }, 'Keep'), mPills),
      h('div', { class: 'py-w-row' }, h('b', { class: 'small' }, 'Only if'), fPills), body);
    controls(); draw();
  };

  // ------------------------------------------------------------------
  // 5. Lookup speed: `x in list` vs `x in set` as data grows (chart + race)
  // ------------------------------------------------------------------
  W.lookup = (root) => {
    let n = 100000, look = 1000;
    const chart = h('div');
    const stats = h('div', { class: 'py-w-row' });
    const note = h('div', { class: 'w-note' });
    const fmt = (x) => (x >= 1e9 ? (x / 1e9).toFixed(1) + ' billion' : x >= 1e6 ? (x / 1e6).toFixed(1) + ' million' : x >= 1e3 ? Math.round(x / 1e3) + 'k' : String(Math.round(x)));
    function draw() {
      const xs = [10, 100, 1000, 10000, 100000, 1000000];
      const pts = (f) => xs.map((x) => [Math.log10(x), f(x)]);
      chart.innerHTML = '';
      chart.append(SD.chart.line({ h: 230, x: { min: 1, max: 6, label: 'items in the collection (log scale: 10 → 1,000,000)', fmt: (v) => fmt(Math.pow(10, v)) }, y: { min: 0, max: 500000, label: 'checks per lookup (avg)', fmt: fmt },
        series: [{ name: 'list: x in lst', points: pts((x) => x / 2), color: SD.chart.colors.bad }, { name: 'set / dict: x in s', points: pts(() => 1), color: SD.chart.colors.good }],
        vlines: [{ x: Math.log10(n), label: 'you', color: SD.chart.colors.accent }] }));
      stats.innerHTML = '';
      stats.append(kit.stat('list: total checks', fmt((n / 2) * look)), kit.stat('set: total checks', fmt(look)), kit.stat('set is faster by', '~' + fmt(n / 2) + '×'));
      note.innerHTML = `A list checks items <b>one by one</b> (on average half of them). A set or dict jumps straight to the right place using a <b>hash</b> — about one check, whatever the size. With ${fmt(n)} items and ${fmt(look)} lookups, that is ${fmt((n / 2) * look)} checks vs ${fmt(look)}. <b>Rule:</b> many “is it in there?” questions → use a set (or dict).`;
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.slider('items', 1, 6, 1, Math.log10(n), (v) => { n = Math.pow(10, v); draw(); }, (v) => fmt(Math.pow(10, v))),
      kit.slider('lookups', 1, 5, 1, 3, (v) => { look = Math.pow(10, v); draw(); }, (v) => fmt(Math.pow(10, v)))), stats, chart, note,
    SD.pyCode(SD.pyR`
import time
n = 200_000
lst = list(range(n))
st = set(lst)

t = time.perf_counter()
for _ in range(200):
    (n - 1) in lst          # worst case: at the end
list_ms = (time.perf_counter() - t) * 1000

t = time.perf_counter()
for _ in range(200):
    (n - 1) in st
set_ms = (time.perf_counter() - t) * 1000

print(f"list: {list_ms:.1f} ms   set: {set_ms:.3f} ms")`, 'py'));
    draw();
  };

  // ------------------------------------------------------------------
  // 6. Tuple unpacking: drag-free matcher of names to values
  // ------------------------------------------------------------------
  W.unpack = (root) => {
    const CASES = [
      ['x, y = (3, 4)', [['x', '3'], ['y', '4']], 'One name per item. The brackets on the right are optional: <code>x, y = 3, 4</code> works too.'],
      ['name, age, city = ("Asha", 29, "Dubai")', [['name', "'Asha'"], ['age', '29'], ['city', "'Dubai'"]], 'Great for functions that return several values.'],
      ['first, *rest = [1, 2, 3, 4]', [['first', '1'], ['rest', '[2, 3, 4]']], 'A <code>*name</code> collects “all the rest” into a <b>list</b>.'],
      ['*start, last = [1, 2, 3, 4]', [['start', '[1, 2, 3]'], ['last', '4']], 'The star can be at the start too.'],
      ['a, _, c = ("keep", "skip", "keep")', [['a', "'keep'"], ['_', "'skip'"], ['c', "'keep'"]], '<code>_</code> is a normal name, but by habit it means “I do not need this”.'],
      ['(lat, lon), label = ((25.2, 55.3), "office")', [['lat', '25.2'], ['lon', '55.3'], ['label', "'office'"]], 'Unpacking works on nested shapes too.'],
      ['x, y = (1, 2, 3)', null, '❌ <b>ValueError: too many values to unpack (expected 2)</b>. The count must match (or use <code>*</code>).'],
      ['a, b, c = [1, 2]', null, '❌ <b>ValueError: not enough values to unpack (expected 3, got 2)</b>.'],
    ];
    let i = 0;
    const box = h('div');
    function draw() {
      const [c, pairs, msg] = CASES[i];
      box.innerHTML = '';
      box.append(h('div', { class: 'py-big-code' }, c),
        pairs ? h('div', { class: 'py-unpack' }, pairs.map(([n, v], k) => h('div', { class: 'py-unpack-pair', style: { animationDelay: k * 120 + 'ms' } }, h('span', { class: 'py-name' }, n), h('span', { class: 'muted' }, '→'), h('span', { class: 'py-obj' }, v))))
          : h('div', { class: 'py-unpack' }, h('span', { class: 'py-chip bad' }, 'Error')),
        h('div', { class: 'w-note', html: msg }));
    }
    root.append(h('div', { class: 'py-chips' }, CASES.map((c, k) => h('button', { type: 'button', class: 'py-chip', onclick: () => { i = k; draw(); } }, k + 1 + (c[1] ? '' : ' ⚠️')))), box);
    draw();
  };
})(window.SD);
