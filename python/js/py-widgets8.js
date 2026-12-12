// Python playground (stage 6 — databases): SQL queries on a small shop database with sqlite3.
// Preset results were recorded with real sqlite3 (and are re-checked in the browser); "your own SQL" runs live.
(function (SD) {
  'use strict';
  const { h } = SD;
  const W = SD.pyWidgets;
  const SQL = {"setup": "CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);\nCREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, product TEXT, qty INTEGER, price REAL);\nINSERT INTO customers VALUES (1, 'Asha', 'Pune'), (2, 'Ben', 'Leeds'), (3, 'Chen', 'Pune'), (4, 'Dana', 'Oslo');\nINSERT INTO orders VALUES (1, 1, 'pen', 10, 1.5), (2, 2, 'notebook', 2, 4.0), (3, 1, 'ink', 3, 6.0),\n                          (4, 3, 'pen', 5, 1.5), (5, 2, 'pen', 1, 1.5), (6, 3, 'stapler', 1, 9.0);", "presets": [{"k": "all", "label": "every row", "sql": "SELECT * FROM orders", "note": "A table is rows and columns. <code>*</code> means every column.", "cols": ["id", "customer_id", "product", "qty", "price"], "rows": [["1", "1", "pen", "10", "1.5"], ["2", "2", "notebook", "2", "4.0"], ["3", "1", "ink", "3", "6.0"], ["4", "3", "pen", "5", "1.5"], ["5", "2", "pen", "1", "1.5"], ["6", "3", "stapler", "1", "9.0"]], "err": null, "out": "['id', 'customer_id', 'product', 'qty', 'price']\n(1, 1, 'pen', 10, 1.5)\n(2, 2, 'notebook', 2, 4.0)\n(3, 1, 'ink', 3, 6.0)\n(4, 3, 'pen', 5, 1.5)\n(5, 2, 'pen', 1, 1.5)\n(6, 3, 'stapler', 1, 9.0)"}, {"k": "where", "label": "WHERE", "sql": "SELECT product, qty FROM orders WHERE qty >= 3", "note": "<code>WHERE</code> keeps only matching rows — like an <code>if</code> inside a loop.", "cols": ["product", "qty"], "rows": [["pen", "10"], ["ink", "3"], ["pen", "5"]], "err": null, "out": "['product', 'qty']\n('pen', 10)\n('ink', 3)\n('pen', 5)"}, {"k": "order", "label": "ORDER BY + LIMIT", "sql": "SELECT product, qty * price AS total FROM orders ORDER BY total DESC LIMIT 3", "note": "Columns can be calculated. <code>AS</code> names them. <code>LIMIT</code> = “top N”.", "cols": ["product", "total"], "rows": [["ink", "18.0"], ["pen", "15.0"], ["stapler", "9.0"]], "err": null, "out": "['product', 'total']\n('ink', 18.0)\n('pen', 15.0)\n('stapler', 9.0)"}, {"k": "group", "label": "GROUP BY", "sql": "SELECT product, COUNT(*) AS orders, SUM(qty) AS units FROM orders GROUP BY product ORDER BY units DESC", "note": "The same group-and-reduce as the CSV report — but the database does the work.", "cols": ["product", "orders", "units"], "rows": [["pen", "3", "16"], ["ink", "1", "3"], ["notebook", "1", "2"], ["stapler", "1", "1"]], "err": null, "out": "['product', 'orders', 'units']\n('pen', 3, 16)\n('ink', 1, 3)\n('notebook', 1, 2)\n('stapler', 1, 1)"}, {"k": "having", "label": "HAVING", "sql": "SELECT customer_id, SUM(qty * price) AS spent FROM orders GROUP BY customer_id HAVING spent > 10 ORDER BY spent DESC", "note": "<code>WHERE</code> filters rows <b>before</b> grouping; <code>HAVING</code> filters groups <b>after</b>.", "cols": ["customer_id", "spent"], "rows": [["1", "33.0"], ["3", "16.5"]], "err": null, "out": "['customer_id', 'spent']\n(1, 33.0)\n(3, 16.5)"}, {"k": "join", "label": "JOIN", "sql": "SELECT c.name, o.product, o.qty FROM orders o JOIN customers c ON c.id = o.customer_id WHERE c.city = 'Pune' ORDER BY c.name, o.id", "note": "A <code>JOIN</code> matches rows of two tables by a shared id — one name per customer, stored once.", "cols": ["name", "product", "qty"], "rows": [["Asha", "pen", "10"], ["Asha", "ink", "3"], ["Chen", "pen", "5"], ["Chen", "stapler", "1"]], "err": null, "out": "['name', 'product', 'qty']\n('Asha', 'pen', 10)\n('Asha', 'ink', 3)\n('Chen', 'pen', 5)\n('Chen', 'stapler', 1)"}, {"k": "left", "label": "LEFT JOIN", "sql": "SELECT c.name, COUNT(o.id) AS orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id ORDER BY orders DESC, c.name", "note": "<code>LEFT JOIN</code> keeps customers with <b>no</b> orders (Dana, 0). A plain JOIN would drop her.", "cols": ["name", "orders"], "rows": [["Asha", "2"], ["Ben", "2"], ["Chen", "2"], ["Dana", "0"]], "err": null, "out": "['name', 'orders']\n('Asha', 2)\n('Ben', 2)\n('Chen', 2)\n('Dana', 0)"}, {"k": "typo", "label": "a typo", "sql": "SELEC * FROM orders", "note": "SQL errors arrive as <code>sqlite3.OperationalError</code> with the database’s message.", "cols": [], "rows": [], "err": "near \"SELEC\": syntax error", "out": "SQL error: near \"SELEC\": syntax error"}]};
  SD.pySqlSetup = SQL.setup;
  SD.pySqlPresets = SQL.presets;
  SD.pySqlCode = (sql) => `import sqlite3

con = sqlite3.connect(":memory:")          # a real app: sqlite3.connect("shop.db")
con.executescript("""
${SQL.setup}
""")

try:
    cur = con.execute("""${sql}""")
    print([d[0] for d in cur.description])
    for row in cur:
        print(row)
except sqlite3.Error as e:
    print("SQL error:", e)`;
  const table = (cols, rows) => h('table', { class: 'py-sqltable' }, h('thead', null, h('tr', null, cols.map((c) => h('th', null, c)))),
    h('tbody', null, rows.map((r) => h('tr', null, r.map((v) => h('td', { class: /^-?\d+(\.\d+)?$/.test(String(v)) ? 'num' : '' }, String(v)))))));
  W.sqlplay = (root) => {
    let k = 0;
    const chips = h('div', { class: 'py-chips' }), sqlBox = h('pre', { class: 'py-file py-sql' }), res = h('div'), box = h('div'), note = h('div', { class: 'w-note' });
    const own = h('textarea', { class: 'py-edit py-sql-edit', spellcheck: 'false', rows: 3 });
    const ownOut = h('div');
    const tables = h('div', { class: 'py-w-row', style: { alignItems: 'flex-start' } },
      h('div', null, h('div', { class: 'mini-title' }, 'customers'), table(['id', 'name', 'city'], [['1', 'Asha', 'Pune'], ['2', 'Ben', 'Leeds'], ['3', 'Chen', 'Pune'], ['4', 'Dana', 'Oslo']])),
      h('div', null, h('div', { class: 'mini-title' }, 'orders'), table(['id', 'customer_id', 'product', 'qty', 'price'], SQL.presets[0].rows)));
    function draw() {
      const p = SQL.presets[k];
      [...chips.children].forEach((c, j) => c.classList.toggle('on', j === k));
      sqlBox.textContent = p.sql;
      res.innerHTML = '';
      res.append(h('div', { class: 'mini-title' }, 'Result'), p.err ? h('pre', { class: 'py-file bad' }, 'sqlite3.OperationalError: ' + p.err) : table(p.cols, p.rows));
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pySqlCode(p.sql), 'py', p.out));
      note.innerHTML = p.note;
      own.value = p.sql;
    }
    SQL.presets.forEach((p, j) => chips.append(h('button', { type: 'button', class: 'py-chip', onclick: () => { k = j; draw(); } }, p.label)));
    const runOwn = h('button', { type: 'button', class: 'btn', onclick: async () => {
      ownOut.innerHTML = '';
      ownOut.append(h('pre', { class: 'py-file' }, 'Running…'));
      const r = await SD.pyRun(SD.pySqlCode(own.value.replace(/"""/g, '')));
      ownOut.innerHTML = '';
      ownOut.append(h('pre', { class: 'py-file' + (/SQL error|Error/.test(r.out) ? ' bad' : '') }, r.out));
    } }, '▶ Run my SQL');
    root.append(tables, chips, h('div', { class: 'mini-title' }, 'SQL'), sqlBox, res, box, note,
      h('div', { class: 'mini-title' }, 'Your own SQL (same two tables)'), own, h('div', { class: 'py-w-row' }, runOwn), ownOut);
    draw();
  };
})(window.SD);
