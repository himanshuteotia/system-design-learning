// Python playgrounds (stage 1): names → objects, type game, slicing lab, operators, if/elif flow, loop stepper, savings chart.
(function (SD) {
  'use strict';
  const { h, s, kit } = SD;
  const W = SD.pyWidgets;

  // ------------------------------------------------------------------
  // 1. Variables are name tags: names on the left, objects on the right, arrows between.
  // ------------------------------------------------------------------
  const MEM = {
    nums: {
      label: '🔢 Numbers (immutable)',
      steps: [
        { code: 'x = 5', names: { x: 'a' }, objs: { a: ['5', 'int'] }, hot: 'a', note: 'Python makes the object <b>5</b>, then sticks the name tag <code>x</code> on it.' },
        { code: 'y = x', names: { x: 'a', y: 'a' }, objs: { a: ['5', 'int'] }, hot: 'a', note: '<code>y = x</code> does <b>not</b> copy. It puts a second tag on the <b>same</b> object.' },
        { code: 'y = y + 1', names: { x: 'a', y: 'b' }, objs: { a: ['5', 'int'], b: ['6', 'int'] }, hot: 'b', note: 'Numbers can never change. So <code>y + 1</code> makes a <b>new</b> object 6, and the tag <code>y</code> moves to it. <code>x</code> still points to 5.' },
        { code: 'print(x, y)', names: { x: 'a', y: 'b' }, objs: { a: ['5', 'int'], b: ['6', 'int'] }, out: '5 6', note: 'Output: <code>5 6</code>. Changing <code>y</code> did not touch <code>x</code>.' },
      ],
    },
    lists: {
      label: '📋 Lists (mutable)',
      steps: [
        { code: 'a = [1, 2]', names: { a: 'l' }, objs: { l: ['[1, 2]', 'list'] }, hot: 'l', note: 'A list object is made, and the tag <code>a</code> goes on it.' },
        { code: 'b = a', names: { a: 'l', b: 'l' }, objs: { l: ['[1, 2]', 'list'] }, hot: 'l', note: 'Again, no copy. <code>a</code> and <code>b</code> are two tags on <b>one</b> list.' },
        { code: 'b.append(3)', names: { a: 'l', b: 'l' }, objs: { l: ['[1, 2, 3]', 'list'] }, hot: 'l', note: 'Lists <b>can</b> change in place. <code>append</code> changes the one shared list…' },
        { code: 'print(a)', names: { a: 'l', b: 'l' }, objs: { l: ['[1, 2, 3]', 'list'] }, out: '[1, 2, 3]', note: '…so <code>a</code> shows the 3 too. This surprises almost every beginner.' },
      ],
    },
    copy: {
      label: '📑 Copy a list',
      steps: [
        { code: 'a = [1, 2]', names: { a: 'l' }, objs: { l: ['[1, 2]', 'list'] }, hot: 'l', note: 'One list, one tag.' },
        { code: 'b = a.copy()', names: { a: 'l', b: 'm' }, objs: { l: ['[1, 2]', 'list'], m: ['[1, 2]', 'list'] }, hot: 'm', note: '<code>.copy()</code> builds a <b>second</b> list with the same items. (<code>list(a)</code> and <code>a[:]</code> do the same.)' },
        { code: 'b.append(3)', names: { a: 'l', b: 'm' }, objs: { l: ['[1, 2]', 'list'], m: ['[1, 2, 3]', 'list'] }, hot: 'm', note: 'Only the copy changes.' },
        { code: 'print(a, b)', names: { a: 'l', b: 'm' }, objs: { l: ['[1, 2]', 'list'], m: ['[1, 2, 3]', 'list'] }, out: '[1, 2] [1, 2, 3]', note: 'Two lists, two results.' },
      ],
    },
    rebind: {
      label: '🏷️ Move a tag',
      steps: [
        { code: 'name = "Ann"', names: { name: 's1' }, objs: { s1: ['"Ann"', 'str'] }, hot: 's1', note: 'A string object, one tag.' },
        { code: 'name = "Bob"', names: { name: 's2' }, objs: { s1: ['"Ann"', 'str', 1], s2: ['"Bob"', 'str'] }, hot: 's2', note: 'The tag moves to a new object. Nothing points to "Ann" now, so Python will free that memory (garbage collection).' },
        { code: 'print(name)', names: { name: 's2' }, objs: { s2: ['"Bob"', 'str'] }, out: 'Bob', note: 'A variable is just a name. It points to whatever you gave it last.' },
      ],
    },
  };
  W.names = (root, opts) => {
    let sc = opts.start || 'nums', i = 0;
    const steps = h('ol', { class: 'py-steps' });
    const names = h('div', { class: 'py-mem-col' });
    const objs = h('div', { class: 'py-mem-col' });
    const svg = s('svg', {});
    const mem = h('div', { class: 'py-mem' }, h('div', null, h('h4', null, 'Names (tags)'), names), h('div', null, h('h4', null, 'Objects (in memory)'), objs), svg);
    const note = h('div', { class: 'w-note' });
    const back = kit.btn('← Back', () => { if (i > 0) { i--; draw(); } });
    const next = kit.btn('Next line →', () => { if (i < MEM[sc].steps.length - 1) { i++; draw(); } }, 'primary');
    const pills = kit.pills(Object.keys(MEM).map((k) => [k, MEM[k].label]), sc, (v) => { sc = v; i = 0; draw(); });
    root.append(pills, h('div', { class: 'grid grid-2', style: { marginTop: '12px', alignItems: 'start' } },
      h('div', null, h('div', { class: 'mini-title' }, 'Code (run line by line)'), steps, h('div', { class: 'py-w-row' }, back, next)), mem), note);
    function arrows() {
      svg.innerHTML = '';
      svg.append(s('defs', null, s('marker', { id: 'py-arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, s('path', { d: 'M0,0 L10,5 L0,10 z', style: 'fill:var(--accent)' }))));
      const box = mem.getBoundingClientRect();
      const st = MEM[sc].steps[i];
      Object.entries(st.names).forEach(([n, o]) => {
        const a = names.querySelector(`[data-n="${n}"]`), b = objs.querySelector(`[data-o="${o}"]`);
        if (!a || !b) return;
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        const x1 = ra.right - box.left + 4, y1 = ra.top + ra.height / 2 - box.top, x2 = rb.left - box.left - 4, y2 = rb.top + rb.height / 2 - box.top;
        const mx = (x1 + x2) / 2;
        svg.append(s('path', { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, style: 'fill:none;stroke:var(--accent);stroke-width:2', 'marker-end': 'url(#py-arr)' }));
      });
    }
    function draw() {
      const S = MEM[sc].steps, st = S[i];
      steps.innerHTML = '';
      S.forEach((x, k) => steps.append(h('li', { class: k === i ? 'on' : k < i ? 'past' : '' }, x.code)));
      names.innerHTML = '';
      Object.keys(st.names).forEach((n) => names.append(h('div', { class: 'py-name', 'data-n': n }, n)));
      objs.innerHTML = '';
      Object.entries(st.objs).forEach(([k, [v, t, gone]]) => objs.append(h('div', { class: 'py-obj' + (k === st.hot ? ' hot' : '') + (gone ? ' gone' : ''), 'data-o': k }, v, h('small', null, `type: ${t}${gone ? ' · no tag left → freed' : ''}`))));
      note.innerHTML = st.note + (st.out ? `<div style="margin-top:6px"><b>Output:</b> <code>${st.out}</code></div>` : '');
      back.disabled = i === 0; next.disabled = i === S.length - 1;
      requestAnimationFrame(arrows);
    }
    window.addEventListener('resize', arrows);
    SD.onLeave(() => window.removeEventListener('resize', arrows));
    draw();
  };

  // ------------------------------------------------------------------
  // 2. Guess the type
  // ------------------------------------------------------------------
  const TYPES = ['int', 'float', 'str', 'bool', 'NoneType', 'list', 'tuple', 'dict', 'set'];
  const GUESS = [
    ['3', 'int'], ['3.0', 'float', 'A dot makes it a float, even if the part after the dot is 0.'], ['"3"', 'str', 'Quotes make it text. "3" is a str, not a number.'],
    ["'hello'", 'str', 'Single or double quotes — both are str.'], ['True', 'bool', 'True and False (capital letter!) are bool.'], ['None', 'NoneType', 'None means “no value”. Its type is NoneType.'],
    ['[1, 2]', 'list'], ['(1, 2)', 'tuple'], ['(5)', 'int', '(5) is just 5 inside brackets. A one-item tuple needs a comma: (5,).'], ['(5,)', 'tuple', 'The comma makes the tuple, not the brackets.'],
    ['{}', 'dict', 'Empty {} is a dict, not a set! For an empty set write set().'], ['{1, 2}', 'set'], ['{"a": 1}', 'dict', 'key: value pairs → dict.'],
    ['10 / 2', 'float', '/ always gives a float: 5.0. Use // for a whole number.'], ['10 // 2', 'int', '// is “floor division”: it gives 5 (an int when both sides are ints).'],
    ['"5" + "5"', 'str', 'It joins text: "55". It does not add numbers.'], ['int("7")', 'int', 'int() turns text into a whole number.'], ['3 > 2', 'bool', 'A comparison gives True or False.'],
    ['len("abc")', 'int', 'len() gives a count: 3.'], ['input()', 'str', 'input() ALWAYS gives a str — even if the user types 42. Convert with int().'],
    ['2 ** 0.5', 'float', 'Square root of 2 → 1.414… a float.'], ['"abc".upper()', 'str'], ['[1, 2] + [3]', 'list', 'Joining two lists gives a new list [1, 2, 3].'], ['bool(0)', 'bool', 'bool(0) is False. bool() always gives a bool.'],
  ];
  W.typegame = (root) => {
    let score = 0, seen = 0, streak = 0, cur;
    const q = h('div', { class: 'py-big-code' });
    const why = h('div', { class: 'w-note' }, 'Pick the type you think Python gives.');
    const tally = h('div', { class: 'mini-title' });
    const btns = h('div', { class: 'py-chips', style: { marginTop: '12px' } });
    const paint = () => { tally.textContent = `Score ${score} / ${seen} · streak ${streak} 🔥`; };
    function deal() {
      let n; do { n = GUESS[Math.floor(Math.random() * GUESS.length)]; } while (n === cur && GUESS.length > 1);
      cur = n; q.textContent = 'type(' + cur[0] + ')';
      btns.innerHTML = '';
      TYPES.forEach((t) => btns.append(h('button', { type: 'button', class: 'py-chip', onclick: (e) => pick(t, e.currentTarget) }, t)));
      why.innerHTML = 'Pick the type you think Python gives.';
    }
    function pick(t, el) {
      if (btns.dataset.done === cur[0]) return;
      btns.dataset.done = cur[0];
      seen++;
      const ok = t === cur[1];
      if (ok) { score++; streak++; } else streak = 0;
      [...btns.children].forEach((b) => { if (b.textContent === cur[1]) b.classList.add('good'); else if (b === el) b.classList.add('bad'); else b.classList.add('dim'); });
      why.innerHTML = (ok ? '✅ ' : '❌ ') + `<code>type(${cur[0]})</code> is <b>${cur[1]}</b>. ` + (cur[2] || '');
      why.append(h('div', { style: { marginTop: '8px' } }, kit.btn('Next →', deal, 'primary')));
      paint();
    }
    root.append(tally, q, btns, why);
    paint(); deal();
  };

  // ------------------------------------------------------------------
  // 3. Slicing lab: s[start:stop:step] with Python's real rules
  // ------------------------------------------------------------------
  const sliceIdx = (n, a, b, c) => {
    const step = c == null ? 1 : c;
    if (step === 0) return null;
    let start, stop;
    if (step > 0) {
      start = a == null ? 0 : a < 0 ? Math.max(0, a + n) : Math.min(a, n);
      stop = b == null ? n : b < 0 ? Math.max(0, b + n) : Math.min(b, n);
    } else {
      start = a == null ? n - 1 : a < 0 ? Math.max(-1, a + n) : Math.min(a, n - 1);
      stop = b == null ? -1 : b < 0 ? Math.max(-1, b + n) : Math.min(b, n - 1);
    }
    const out = [];
    for (let i = start; step > 0 ? i < stop : i > stop; i += step) out.push(i);
    return out;
  };
  SD.pySliceIdx = sliceIdx;
  W.slice = (root, opts) => {
    const word = h('input', { type: 'text', value: opts.word || 'PYTHONISTA', maxlength: 14, class: 'iq-search', style: { maxWidth: '220px' } });
    const f = (ph) => h('input', { type: 'text', placeholder: ph, class: 'iq-search py-mono', style: { width: '70px', textAlign: 'center' } });
    const A = f('start'), B = f('stop'), C = f('step');
    const cells = h('div', { class: 'py-slice' });
    const expr = h('div', { class: 'py-big-code' });
    const note = h('div', { class: 'w-note' });
    const presets = [['s[0:4]', '0', '4', ''], ['s[2:6]', '2', '6', ''], ['s[:3]', '', '3', ''], ['s[-3:]', '-3', '', ''], ['s[::2]', '', '', '2'], ['s[::-1]', '', '', '-1'], ['s[1:-1]', '1', '-1', ''], ['s[-1]', 'one', '', '']];
    const pre = h('div', { class: 'py-chips' }, presets.map(([t, a, b, c]) => h('button', { type: 'button', class: 'py-chip', onclick: () => { single = a === 'one'; A.value = single ? '-1' : a; B.value = b; C.value = c; draw(); } }, t)));
    let single = false;
    const num = (el) => (el.value.trim() === '' ? null : /^-?\d+$/.test(el.value.trim()) ? +el.value.trim() : NaN);
    function draw() {
      const w = word.value || 'A';
      const n = w.length;
      const a = num(A), b = num(B), c = num(C);
      cells.innerHTML = '';
      const cs = [...w].map((ch, i) => { const el = h('div', { class: 'py-cell' }, h('b', null, ch === ' ' ? '␣' : ch), h('i', null, i), h('i', null, i - n)); cells.append(el); return el; });
      if (single) {
        const i = a == null ? 0 : a;
        const k = i < 0 ? i + n : i;
        expr.textContent = `s[${i}]`;
        if (k < 0 || k >= n) { note.innerHTML = '❌ <b>IndexError: string index out of range</b>. One index must exist. (A slice never gives this error.)'; return; }
        cs[k].classList.add('on');
        note.innerHTML = `One index gives one character: <code>'${w[k]}'</code>. Negative numbers count from the end: <code>-1</code> is the last one.`;
        return;
      }
      expr.textContent = `s[${A.value.trim()}:${B.value.trim()}${C.value.trim() !== '' ? ':' + C.value.trim() : ''}]`;
      if ([a, b, c].some(Number.isNaN)) { note.innerHTML = 'Use whole numbers (or leave a box empty).'; return; }
      if (c === 0) { note.innerHTML = '❌ <b>ValueError: slice step cannot be zero</b>.'; return; }
      const idx = sliceIdx(n, a, b, c);
      idx.forEach((i) => cs[i].classList.add('on'));
      const res = idx.map((i) => w[i]).join('');
      note.innerHTML = `Result: <code>'${res}'</code> (${idx.length} character${idx.length === 1 ? '' : 's'}). ` +
        ((c || 1) > 0 ? 'Start is <b>included</b>, stop is <b>not</b> included. ' : 'Step is negative, so it walks <b>backwards</b>; empty start means “the end”. ') +
        (a == null || b == null ? 'An empty box means “from the beginning” or “to the end”. ' : '') +
        (idx.length === 0 ? 'Empty result — start is already past stop. No error, just <code>\'\'</code>.' : '');
    }
    [word, A, B, C].forEach((el) => el.addEventListener('input', () => { if (el !== word) single = false; draw(); }));
    A.value = '0'; B.value = '4';
    root.append(h('div', { class: 'py-w-row' }, h('label', { class: 'small' }, 's = ', word)), pre,
      h('div', { class: 'py-w-row' }, h('span', { class: 'py-mono' }, 's['), A, h('span', { class: 'py-mono' }, ':'), B, h('span', { class: 'py-mono' }, ':'), C, h('span', { class: 'py-mono' }, ']'), expr),
      h('div', { class: 'muted small' }, 'Top number = index from the start. Bottom number = index from the end.'), cells, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 4. Operators on two numbers, with Python's rules (floor division, %, errors)
  // ------------------------------------------------------------------
  const pyNum = (x) => (Number.isInteger(x) ? String(x) : String(x));
  const pyFloat = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
  W.ops = (root) => {
    let a = 7, b = 2;
    const tbl = h('table', { class: 'py-ops' });
    const sa = kit.slider('a', -12, 12, 1, a, (v) => { a = +v; draw(); });
    const sb = kit.slider('b', -5, 5, 1, b, (v) => { b = +v; draw(); });
    function draw() {
      const z = b === 0;
      const rows = [
        ['a + b', pyNum(a + b), 'add'], ['a - b', pyNum(a - b), 'subtract'], ['a * b', pyNum(a * b), 'multiply'],
        ['a / b', z ? 'ZeroDivisionError' : pyFloat(a / b), 'divide — <b>always a float</b>'],
        ['a // b', z ? 'ZeroDivisionError' : pyNum(Math.floor(a / b)), 'floor division — rounds <b>down</b> (toward −∞)'],
        ['a % b', z ? 'ZeroDivisionError' : pyNum(a - b * Math.floor(a / b)), 'remainder — takes the sign of b'],
        ['a ** b', a === 0 && b < 0 ? 'ZeroDivisionError' : b < 0 ? pyFloat(Math.pow(a, b)) : pyNum(Math.pow(a, b)), 'power'],
        ['abs(a)', pyNum(Math.abs(a)), 'distance from 0'],
      ];
      tbl.innerHTML = '';
      tbl.append(h('tr', null, h('th', null, 'Code'), h('th', null, `Result (a=${a}, b=${b})`), h('th', null, 'Meaning')),
        ...rows.map(([c, r, m]) => h('tr', null, h('td', null, c), h('td', { style: { color: /Error/.test(r) ? 'var(--bad)' : '' } }, h('b', null, r)), h('td', { html: m }))));
    }
    root.append(h('div', { class: 'py-w-row' }, sa, sb), tbl,
      h('div', { class: 'w-note', html: 'Try <b>a = −7, b = 2</b>: <code>-7 // 2</code> is <b>−4</b> (not −3) because it rounds down. Try <b>b = 0</b> to see the error. Then try a negative <b>b</b> with <code>**</code>.' }));
    draw();
  };

  // ------------------------------------------------------------------
  // 5. if / elif / else path finder
  // ------------------------------------------------------------------
  W.ifflow = (root) => {
    let t = 28, separate = false;
    const rules = [['temp >= 35', (x) => x >= 35, 'Very hot 🥵'], ['temp >= 25', (x) => x >= 25, 'Warm ☀️'], ['temp >= 10', (x) => x >= 10, 'Cool 🧥']];
    const flow = h('div', { class: 'py-flow' });
    const out = h('pre', { class: 'py-big-code', style: { display: 'block', minHeight: '1.4em' } });
    const note = h('div', { class: 'w-note' });
    const sl = kit.slider('temp', -10, 45, 1, t, (v) => { t = +v; draw(); }, (v) => v + ' °C');
    const tg = kit.toggle('Use separate if (no elif)', (v) => { separate = v; draw(); });
    function draw() {
      flow.innerHTML = '';
      flow.append(h('div', { class: 'py-flow-step' }, h('span', { class: 'tag' }, 'set'), `temp = ${t}`));
      const printed = [];
      let done = false;
      rules.forEach(([cond, fn, msg], i) => {
        const kw = i === 0 || separate ? 'if' : 'elif';
        let cls = '';
        if (done && !separate) cls = 'skip';
        else if (fn(t)) { cls = 'hit'; printed.push(msg); done = true; } else cls = 'checked';
        flow.append(h('div', { class: 'py-flow-step ' + cls }, h('span', { class: 'tag' }, cls === 'hit' ? 'True ✓' : cls === 'skip' ? 'skipped' : 'False'), `${kw} ${cond}:  print("${msg}")`));
      });
      if (!separate) {
        const cls = done ? 'skip' : 'hit';
        if (!done) printed.push('Cold 🥶');
        flow.append(h('div', { class: 'py-flow-step ' + cls }, h('span', { class: 'tag' }, done ? 'skipped' : 'runs ✓'), 'else:  print("Cold 🥶")'));
      }
      out.textContent = printed.join('\n') || '(nothing printed)';
      note.innerHTML = separate
        ? (printed.length > 1 ? `With separate <code>if</code>s, Python checks <b>every</b> one, so ${printed.length} lines print. That is usually a bug. <code>elif</code> stops after the first True.` : 'With separate <code>if</code>s Python checks every condition. Move the slider to 40 °C and see what happens.')
        : 'Python checks from the top. The <b>first</b> True branch runs, and the rest are <b>skipped</b>. <code>else</code> runs only if nothing was True.';
    }
    root.append(h('div', { class: 'py-w-row' }, sl, tg), flow, h('div', { class: 'mini-title', style: { marginTop: '10px' } }, 'Output'), out, note);
    draw();
  };

  // ------------------------------------------------------------------
  // 6. for-loop stepper over range(), with break / continue
  // ------------------------------------------------------------------
  W.loop = (root) => {
    let a = 0, b = 6, c = 1, mode = 'plain', pos = -1, timer = null;
    const head = h('div', { class: 'py-big-code' });
    const chips = h('div', { class: 'py-chips', style: { margin: '10px 0' } });
    const vars = h('div', { class: 'py-w-row py-mono' });
    const out = h('pre', { class: 'py-big-code', style: { display: 'block', minHeight: '3em', fontSize: '.95rem' } });
    const note = h('div', { class: 'w-note' });
    const vals = () => { const r = []; if (c === 0) return r; for (let i = a; c > 0 ? i < b : i > b; i += c) { r.push(i); if (r.length > 40) break; } return r; };
    const body = () => mode === 'plain' ? '    total += i\n    print(i, total)' : mode === 'break' ? '    if i == 4:\n        break\n    total += i\n    print(i, total)' : '    if i % 2 == 0:\n        continue\n    total += i\n    print(i, total)';
    function stop() { if (timer) clearInterval(timer); timer = null; }
    SD.onLeave(stop);
    function draw() {
      const v = vals();
      head.textContent = `total = 0\nfor i in range(${a}, ${b}${c !== 1 ? ', ' + c : ''}):\n${body()}`;
      head.style.whiteSpace = 'pre';
      chips.innerHTML = '';
      let total = 0, lines = [], ended = false, state = '';
      v.forEach((x, k) => {
        let cls = 'py-chip';
        if (k <= pos && !ended) {
          if (mode === 'break' && x === 4) { ended = true; cls += ' bad'; if (k === pos) state = `i = 4 → <b>break</b>: the loop ends now. Values after it never run.`; }
          else if (mode === 'cont' && x % 2 === 0) { cls += ' dim'; if (k === pos) state = `i = ${x} is even → <b>continue</b>: skip the rest of the body, go to the next value.`; }
          else { total += x; lines.push(`${x} ${total}`); cls += k === pos ? ' on' : ' good'; if (k === pos) state = `i = ${x} → total becomes ${total}.`; }
        } else if (ended) cls += ' dim';
        chips.append(h('span', { class: cls }, x));
      });
      if (c === 0) state = '❌ <b>ValueError: range() arg 3 must not be zero</b>. A step of 0 would never move.';
      else if (!v.length) state = `<code>range(${a}, ${b}${c !== 1 ? ', ' + c : ''})</code> is <b>empty</b>: start is already past stop, so the body never runs.`;
      else if (pos >= v.length - 1 || ended) state = (state ? state + ' ' : '') + 'Loop finished.';
      else if (pos < 0) state = `range gives <b>${v.length}</b> values. Note: <b>${b}</b> (the stop) is never included. Press Step.`;
      vars.innerHTML = '';
      vars.append(h('span', null, 'i = ', h('b', null, pos >= 0 && v[pos] != null ? v[pos] : '–')), h('span', null, 'total = ', h('b', null, total)));
      out.textContent = lines.join('\n') || ' ';
      note.innerHTML = state;
    }
    const last = () => { const v = vals(), k = mode === 'break' ? v.indexOf(4) : -1; return k >= 0 ? k : v.length - 1; };
    const step = () => { if (pos < last()) { pos++; draw(); } else stop(); };
    const reset = () => { stop(); pos = -1; draw(); };
    root.append(
      h('div', { class: 'py-w-row' }, kit.slider('start', -3, 8, 1, a, (v) => { a = +v; reset(); }), kit.slider('stop', 0, 12, 1, b, (v) => { b = +v; reset(); }), kit.slider('step', -3, 3, 1, c, (v) => { c = +v; reset(); })),
      kit.pills([['plain', 'plain loop'], ['break', 'break at 4'], ['cont', 'continue on even']], mode, (v) => { mode = v; reset(); }),
      h('div', { class: 'grid grid-2', style: { marginTop: '10px', alignItems: 'start' } },
        h('div', null, head), h('div', null, h('div', { class: 'mini-title' }, 'Values from range()'), chips, vars, h('div', { class: 'mini-title' }, 'Output'), out)),
      h('div', { class: 'py-w-row' }, kit.btn('Step ▸', step, 'primary'), kit.btn('▶ Play', () => { stop(); if (pos >= last()) pos = -1; timer = setInterval(step, 700); }), kit.btn('↺ Reset', reset)), note);
    draw();
  };

  // ------------------------------------------------------------------
  // 7. while loop: how many years until savings reach a goal (chart)
  // ------------------------------------------------------------------
  W.savings = (root) => {
    let start = 1000, rate = 5, goal = 2000;
    const chart = h('div');
    const code = h('div');
    const note = h('div', { class: 'w-note' });
    function draw() {
      const pts = [[0, start]];
      let money = start, years = 0;
      while (money < goal && years < 60) { money *= 1 + rate / 100; years++; pts.push([years, Math.round(money)]); }
      chart.innerHTML = '';
      const el = SD.chart.line({ h: 240, x: { min: 0, max: Math.max(years, 5), label: 'years (loop rounds)' }, y: { min: 0, max: Math.max(goal, money) * 1.08, label: 'money' },
        series: [{ name: 'money', points: pts, area: true, color: SD.chart.colors.good }], hlines: [{ y: goal, label: 'goal', dashed: true, color: SD.chart.colors.warn }] });
      if (el) chart.append(el);
      code.innerHTML = '';
      code.append(SD.pyCode(`money = ${start}\nyears = 0\nwhile money < ${goal}:\n    money = money * ${(1 + rate / 100).toFixed(2)}\n    years += 1\nprint(years, round(money))`, 'py', years >= 60 ? '(stopped after 60 rounds in this chart)' : `${years} ${Math.round(money)}`));
      note.innerHTML = years >= 60 ? 'The goal is too far. A real <code>while</code> loop with a condition that never becomes False runs <b>forever</b> — always make sure the loop moves toward the end.'
        : `The loop body ran <b>${years}</b> times. A <code>while</code> loop is right here because we do <b>not</b> know the number of rounds before we start. If you know the count, use <code>for</code>.`;
    }
    root.append(h('div', { class: 'py-w-row' },
      kit.slider('start', 100, 5000, 100, start, (v) => { start = +v; draw(); }),
      kit.slider('rate', 0, 15, 1, rate, (v) => { rate = +v; draw(); }, (v) => v + ' %'),
      kit.slider('goal', 500, 10000, 500, goal, (v) => { goal = +v; draw(); })), chart, code, note);
    draw();
  };
})(window.SD);
