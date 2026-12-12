// Python playground (stage 6 — pandas): build a pandas query step by step (filter → group → aggregate → sort)
// and see the code and its output. The expected outputs below were produced by running every combination in
// real Python (pandas 3.1 and the browser's pandas 2.2 print the same).
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  SD.pyPdOptions = { filter: ['none', 'big', 'north'], group: ['none', 'region', 'month'], agg: ['sum', 'mean'], sort: [false, true] };
  SD.pyPdCSV = 'month,region,product,amount\nJan,North,Pens,120\nJan,South,Bags,450\nJan,North,Bags,300\nFeb,West,Pens,80\nFeb,North,Pens,150\nFeb,South,Lamps,95\nMar,West,Bags,410\nMar,North,Lamps,60';
  SD.pyPdKey = (o) => [o.filter, o.group, o.group === 'none' ? '-' : o.agg, o.sort ? 1 : 0].join('|');

  SD.pyPdCode = (o) => {
    const L = ['import io', 'import pandas as pd', '', 'CSV = """' + SD.pyPdCSV + '"""', 'df = pd.read_csv(io.StringIO(CSV))     # in real life: pd.read_csv("sales.csv")', ''];
    if (o.filter === 'big') L.push('df = df[df["amount"] > 100]            # keep rows where amount > 100');
    if (o.filter === 'north') L.push('df = df[df["region"] == "North"]       # keep only North');
    if (o.group === 'none') {
      L.push('result = df' + (o.sort ? '.sort_values("amount", ascending=False)' : ''));
    } else {
      L.push(`result = df.groupby("${o.group}", sort=False)["amount"].${o.agg}()` + (o.agg === 'mean' ? '.round(1)' : ''));
      if (o.sort) L.push('result = result.sort_values(ascending=False)');
    }
    L.push('', 'print(result.to_string())');
    return L.join('\n');
  };

  SD.pyPdNote = (o) => {
    const n = [];
    if (o.filter === 'big') n.push('<code>df["amount"] > 100</code> makes a column of True/False; <code>df[...]</code> keeps the True rows.');
    if (o.filter === 'north') n.push('<code>==</code> compares every value in the column with <code>"North"</code> at once.');
    if (o.group === 'none') {
      n.push('No grouping: you see the rows themselves.' + (o.filter !== 'none' ? ' Look at the numbers on the left — the <b>index</b> keeps the old row numbers after a filter.' : ''));
      if (o.sort) n.push('<code>sort_values("amount", ascending=False)</code>: biggest first.');
    } else {
      n.push(`<code>groupby("${o.group}")</code> makes one group per ${o.group}; <code>["amount"].${o.agg}()</code> turns each group into one number` + (o.agg === 'mean' ? ' (the average, rounded to 1 decimal)' : ' (the total)') + '.');
      if (o.group === 'month' && o.sort) n.push('⚠️ Sorting months by value breaks the time order — for months, leave sort off.');
      else if (o.sort) n.push('Sorted biggest first, the answer is the first line.');
      else n.push('<code>sort=False</code> keeps the groups in the order they first appear.');
    }
    return n.join(' ');
  };

  // real outputs of every combination (made by running SD.pyPdCode in Python; re-checked in the browser)
  SD.pyPdOut = {
      "none|none|-|0": "  month region product  amount\n0   Jan  North    Pens     120\n1   Jan  South    Bags     450\n2   Jan  North    Bags     300\n3   Feb   West    Pens      80\n4   Feb  North    Pens     150\n5   Feb  South   Lamps      95\n6   Mar   West    Bags     410\n7   Mar  North   Lamps      60",
      "none|none|-|1": "  month region product  amount\n1   Jan  South    Bags     450\n6   Mar   West    Bags     410\n2   Jan  North    Bags     300\n4   Feb  North    Pens     150\n0   Jan  North    Pens     120\n5   Feb  South   Lamps      95\n3   Feb   West    Pens      80\n7   Mar  North   Lamps      60",
      "none|region|sum|0": "region\nNorth    630\nSouth    545\nWest     490",
      "none|region|sum|1": "region\nNorth    630\nSouth    545\nWest     490",
      "none|region|mean|0": "region\nNorth    157.5\nSouth    272.5\nWest     245.0",
      "none|region|mean|1": "region\nSouth    272.5\nWest     245.0\nNorth    157.5",
      "none|month|sum|0": "month\nJan    870\nFeb    325\nMar    470",
      "none|month|sum|1": "month\nJan    870\nMar    470\nFeb    325",
      "none|month|mean|0": "month\nJan    290.0\nFeb    108.3\nMar    235.0",
      "none|month|mean|1": "month\nJan    290.0\nMar    235.0\nFeb    108.3",
      "big|none|-|0": "  month region product  amount\n0   Jan  North    Pens     120\n1   Jan  South    Bags     450\n2   Jan  North    Bags     300\n4   Feb  North    Pens     150\n6   Mar   West    Bags     410",
      "big|none|-|1": "  month region product  amount\n1   Jan  South    Bags     450\n6   Mar   West    Bags     410\n2   Jan  North    Bags     300\n4   Feb  North    Pens     150\n0   Jan  North    Pens     120",
      "big|region|sum|0": "region\nNorth    570\nSouth    450\nWest     410",
      "big|region|sum|1": "region\nNorth    570\nSouth    450\nWest     410",
      "big|region|mean|0": "region\nNorth    190.0\nSouth    450.0\nWest     410.0",
      "big|region|mean|1": "region\nSouth    450.0\nWest     410.0\nNorth    190.0",
      "big|month|sum|0": "month\nJan    870\nFeb    150\nMar    410",
      "big|month|sum|1": "month\nJan    870\nMar    410\nFeb    150",
      "big|month|mean|0": "month\nJan    290.0\nFeb    150.0\nMar    410.0",
      "big|month|mean|1": "month\nMar    410.0\nJan    290.0\nFeb    150.0",
      "north|none|-|0": "  month region product  amount\n0   Jan  North    Pens     120\n2   Jan  North    Bags     300\n4   Feb  North    Pens     150\n7   Mar  North   Lamps      60",
      "north|none|-|1": "  month region product  amount\n2   Jan  North    Bags     300\n4   Feb  North    Pens     150\n0   Jan  North    Pens     120\n7   Mar  North   Lamps      60",
      "north|region|sum|0": "region\nNorth    630",
      "north|region|sum|1": "region\nNorth    630",
      "north|region|mean|0": "region\nNorth    157.5",
      "north|region|mean|1": "region\nNorth    157.5",
      "north|month|sum|0": "month\nJan    420\nFeb    150\nMar     60",
      "north|month|sum|1": "month\nJan    420\nFeb    150\nMar     60",
      "north|month|mean|0": "month\nJan    210.0\nFeb    150.0\nMar     60.0",
      "north|month|mean|1": "month\nJan    210.0\nFeb    150.0\nMar     60.0"
  };

  W.pandasq = (root) => {
    const o = { filter: 'none', group: 'region', agg: 'sum', sort: true };
    const box = h('div'), note = h('div', { class: 'w-note' }), aggRow = h('div', { class: 'py-w-row' });
    function draw() {
      aggRow.style.display = o.group === 'none' ? 'none' : '';
      note.innerHTML = SD.pyPdNote(o);
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyPdCode(o), 'py', (SD.pyPdOut || {})[SD.pyPdKey(o)]));
    }
    const pill = (k, items) => kit.pills(items, o[k], (v) => { o[k] = v; draw(); });
    aggRow.append(h('span', { class: 'muted small' }, '3. Each group becomes:'), pill('agg', [['sum', '➕ sum (total)'], ['mean', '➗ mean (average)']]));
    root.append(
      h('div', { class: 'py-w-row' }, h('span', { class: 'muted small' }, '1. Keep rows:'), pill('filter', [['none', 'all rows'], ['big', 'amount > 100'], ['north', 'region is North']])),
      h('div', { class: 'py-w-row' }, h('span', { class: 'muted small' }, '2. Group by:'), pill('group', [['none', 'no grouping'], ['region', 'region'], ['month', 'month']])),
      aggRow,
      h('div', { class: 'py-w-row' }, kit.toggle('4. sort biggest first', (v) => { o.sort = v; draw(); }, o.sort)),
      note, box);
    draw();
  };
})(window.SD);
