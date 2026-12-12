// Python playground (stage 3 — debugging): step through a buggy function like a debugger.
// The printed output is computed here in JS and checked against real Python.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const pyFloat = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
  const DATA = [[4, -2, 6, 0], [3, 5, 7], [10, -10, 5], [-1, -5]];
  SD.pyDbgData = DATA;

  SD.pyDbgLines = (fixed) => [
    'def average_positive(nums):',
    '    total = 0',
    '    count = 0',
    '    for n in nums:',
    '        if n > 0:',
    '            total += n',
    (fixed ? '            ' : '        ') + 'count += 1' + (fixed ? '' : '          # 🐞 is this in the right place?'),
    '        print(f"{n=} {total=} {count=}")      # debug line',
    '    return total / count',
    '',
  ];
  SD.pyDbgCode = (fixed, data) => SD.pyDbgLines(fixed).join('\n') + `\nprint(average_positive([${data.join(', ')}]))`;

  // Run the function in JS and record each line, like a debugger would.
  SD.pyDbgTrace = (fixed, data) => {
    const steps = [], out = [];
    const v = { nums: `[${data.join(', ')}]`, n: '—', total: '—', count: '—' };
    const snap = (line, note) => steps.push({ line, vars: { ...v }, out: out.slice(), note });
    let total = 0, count = 0;
    v.total = '0'; snap(2, 'total starts at 0');
    v.count = '0'; snap(3, 'count starts at 0');
    for (const n of data) {
      v.n = String(n); snap(4, `next item: n = ${n}`);
      snap(5, n > 0 ? `${n} > 0 is True → go inside the if` : `${n} > 0 is False → skip the if body`);
      if (n > 0) { total += n; v.total = String(total); snap(6, `total = ${total}`); }
      if (n > 0 || !fixed) { count += 1; v.count = String(count); snap(7, n > 0 ? `count = ${count}` : `count = ${count} — but ${n} is not positive! 🐞`); }
      out.push(`n=${n} total=${total} count=${count}`); snap(8, 'the debug print shows the values');
    }
    snap(4, 'no more items → leave the loop');
    if (count === 0) {
      out.push('Traceback (most recent call last):', '  ...', 'ZeroDivisionError: division by zero');
      snap(9, 'count is 0 → ZeroDivisionError! A second bug: what should an empty result be?');
      return { steps, out, err: true };
    }
    const res = pyFloat(total / count);
    out.push(res); snap(9, `return ${total} / ${count} = ${res}`);
    return { steps, out, err: false, res };
  };
  SD.pyDbgExpect = (fixed, data) => SD.pyDbgTrace(fixed, data).out.join('\n');

  W.debugstep = (root) => {
    const o = { fixed: false, d: 0, i: 0 };
    const codeBox = h('pre', { class: 'py-dbg-code' }), vars = h('div', { class: 'py-dbg-vars' }), outBox = h('pre', { class: 'py-dbg-out' });
    const note = h('div', { class: 'py-dbg-note' }), counter = h('span', { class: 'muted small' }), full = h('div'), tip = h('div', { class: 'w-note' });
    let T;
    const go = (i) => { o.i = Math.max(0, Math.min(T.steps.length - 1, i)); paint(); };
    function build() { T = SD.pyDbgTrace(o.fixed, DATA[o.d]); o.i = 0; paint(); full.innerHTML = ''; full.append(SD.pyCode(SD.pyDbgCode(o.fixed, DATA[o.d]), 'py', SD.pyDbgExpect(o.fixed, DATA[o.d]))); }
    function paint() {
      const S = T.steps[o.i], prev = T.steps[o.i - 1];
      codeBox.innerHTML = '';
      SD.pyDbgLines(o.fixed).forEach((l, k) => codeBox.append(h('div', { class: 'py-dbg-line' + (k + 1 === S.line ? ' now' : '') }, h('span', { class: 'py-dbg-n' }, k + 1), l || ' ')));
      vars.innerHTML = '';
      Object.entries(S.vars).forEach(([k, val]) => vars.append(h('div', { class: 'py-dbg-var' + (prev && prev.vars[k] !== val ? ' changed' : '') }, h('b', null, k), h('code', null, val))));
      outBox.textContent = S.out.join('\n') || ' ';
      note.textContent = `Line ${S.line}: ${S.note}`;
      counter.textContent = `step ${o.i + 1} of ${T.steps.length}`;
      const last = o.i === T.steps.length - 1;
      tip.innerHTML = !last ? 'Press <b>Next ▶</b> and watch <b>count</b>. Does it go up for every number, or only for the positive ones?'
        : T.err ? 'Fixing one bug showed another: with no positive numbers, <code>count</code> is 0. Real code should check <code>if count == 0: return 0.0</code> (or raise a clear error).'
          : o.fixed ? `Correct: ${T.res}. Now <code>count</code> only counts positive numbers. Try the data with no positive numbers…`
            : `The answer is ${T.res} — is that right? Work it out by hand. If not, look at line 7 and switch on <b>fix the bug</b>.`;
    }
    const btn = (t, f) => h('button', { class: 'btn', type: 'button', onclick: f }, t);
    root.append(
      h('div', { class: 'py-w-row' }, kit.pills(DATA.map((d, k) => [String(k), `[${d.join(', ')}]`]), '0', (v) => { o.d = +v; build(); }),
        kit.toggle('fix the bug (move count += 1 into the if)', (v) => { o.fixed = v; build(); }, false)),
      h('div', { class: 'py-dbg' }, codeBox, h('div', { class: 'py-dbg-side' }, h('div', { class: 'r-label' }, '🔍 Variables'), vars, h('div', { class: 'r-label' }, '🖨️ Output'), outBox)),
      note,
      h('div', { class: 'py-w-row' }, btn('⏮ Start', () => go(0)), btn('◀ Back', () => go(o.i - 1)), h('button', { class: 'btn primary', type: 'button', onclick: () => go(o.i + 1) }, 'Next ▶'), btn('End ⏭', () => go(1e9)), counter),
      tip, full);
    build();
  };
})(window.SD);
