// Python playground (stage 6 — Excel): pick a range on a small sheet and see the iter_rows(...) call and what it gives.
// The output is computed here in JS; every combination was checked against openpyxl 3.1.5.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  const SHEET = [
    ['Region', 'Units', 'Price', 'Revenue'],
    ['North', 12, 4.5, 54.0],
    ['South', 7, 4.5, 31.5],
    ['West', 20, 3.0, 60.0],
    ['East', 9, 5.0, 45.0],
  ];
  const COLS = 'ABCD';
  SD.pyXlSheet = SHEET;
  const tuple = (xs) => (xs.length === 1 ? `(${xs[0]},)` : `(${xs.join(', ')})`);
  const isFloatCol = (c) => c >= 3;        // columns C and D hold floats (4.5, 3.0, 54.0 ...)
  const val = (r, c) => { const v = SHEET[r - 1][c - 1]; return typeof v === 'number' && isFloatCol(c) && Number.isInteger(v) ? v.toFixed(1) : typeof v === 'string' ? `'${v}'` : String(v); };

  SD.pyXlCode = (o) => {
    return `from openpyxl import Workbook

wb = Workbook()
ws = wb.active
for row in [
${SHEET.map((r) => '    (' + r.map((v, i) => (typeof v === 'string' ? `"${v}"` : isFloatCol(i + 1) && Number.isInteger(v) ? v.toFixed(1) : String(v))).join(', ') + '),').join('\n')}
]:
    ws.append(row)

for row in ws.iter_rows(min_row=${o.r1}, max_row=${o.r2}, min_col=${o.c1}, max_col=${o.c2}${o.values ? ', values_only=True' : ''}):
    print(${o.values ? 'row' : '[cell.coordinate for cell in row]'})`;
  };
  SD.pyXlExpect = (o) => {
    const out = [];
    for (let r = o.r1; r <= o.r2; r++) {
      const cells = [];
      for (let c = o.c1; c <= o.c2; c++) cells.push(o.values ? val(r, c) : `'${COLS[c - 1]}${r}'`);
      out.push(o.values ? tuple(cells) : `[${cells.join(', ')}]`);
    }
    return out.join('\n');
  };
  SD.pyXlOptions = { r: [1, 2, 3, 4, 5], c: [1, 2, 3, 4], values: [true, false] };

  W.xlrange = (root) => {
    const o = { r1: 2, r2: 4, c1: 1, c2: 2, values: true };
    const grid = h('div', { class: 'py-xl' }), box = h('div'), note = h('div', { class: 'w-note' }), addr = h('div', { class: 'muted small' });
    let picked = null;
    function draw() {
      grid.innerHTML = '';
      grid.append(h('span', { class: 'py-xl-h' }, ''), ...[...COLS].map((c) => h('span', { class: 'py-xl-h' }, c)));
      SHEET.forEach((row, ri) => {
        grid.append(h('span', { class: 'py-xl-h' }, String(ri + 1)));
        row.forEach((v, ci) => {
          const r = ri + 1, c = ci + 1, inside = r >= o.r1 && r <= o.r2 && c >= o.c1 && c <= o.c2;
          const cell = h('button', { type: 'button', class: 'py-xl-c' + (inside ? ' in' : '') + (picked === `${r},${c}` ? ' pick' : '') + (r === 1 ? ' head' : ''), title: `${COLS[ci]}${r}` },
            typeof v === 'number' && isFloatCol(c) ? v.toFixed(c === 3 ? 1 : 2) : String(v));
          cell.addEventListener('click', () => { picked = `${r},${c}`; draw(); });
          grid.append(cell);
        });
      });
      if (picked) {
        const [r, c] = picked.split(',').map(Number);
        addr.innerHTML = `Clicked <code>ws["${COLS[c - 1]}${r}"].value</code> = <code>ws.cell(row=${r}, column=${c}).value</code> → <code>${val(r, c)}</code>`;
      } else addr.textContent = 'Tip: click a cell to see its address in code.';
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyXlCode(o), 'py', SD.pyXlExpect(o)));
      const range = `${COLS[o.c1 - 1]}${o.r1}:${COLS[o.c2 - 1]}${o.r2}`;
      note.innerHTML = `The blue cells are the range <code>${range}</code> — in Excel words, the same as <code>ws["${range}"]</code>. ` +
        (o.r1 === 1 ? 'You included row 1, the <b>header</b>: data loops usually start at <code>min_row=2</code>. ' : '') +
        (o.values ? 'With <code>values_only=True</code> each row is a <b>tuple of values</b> — what you want most of the time.' : 'Without <code>values_only</code> you get <b>Cell objects</b> — use them when you want to change a cell (its value, font or number format).');
    }
    // sliders: a min can never pass its max (and the other way round), so the range is always valid
    const sliders = {};
    const mk = (label, key, max, pair, isMin) => (sliders[key] = kit.slider(label, 1, max, 1, o[key], (v) => {
      o[key] = +v;
      if (isMin && o[pair] < o[key]) o[pair] = o[key];
      if (!isMin && o[pair] > o[key]) o[pair] = o[key];
      sync(); draw();
    }));
    const sync = () => Object.entries(sliders).forEach(([k, s]) => {
      const inp = s.querySelector('input'); if (inp && +inp.value !== o[k]) { inp.value = o[k]; inp.dispatchEvent(new Event('input')); }
    });
    root.append(
      h('div', { class: 'py-xl-controls' }, mk('min_row', 'r1', 5, 'r2', true), mk('max_row', 'r2', 5, 'r1', false), mk('min_col', 'c1', 4, 'c2', true), mk('max_col', 'c2', 4, 'c1', false)),
      h('div', { class: 'py-w-row' }, kit.toggle('values_only=True', (v) => { o.values = v; draw(); }, o.values)),
      grid, addr, box, note);
    draw();
  };
})(window.SD);
