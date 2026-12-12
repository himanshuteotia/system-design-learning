// Python playground (stage 6 — pandas): 🔁 Loop → pandas. See a plain-Python loop, pick the pandas line that does the same.
// Every loop, pandas line and trap was run in real Python with SD.pyLvpPrefix: loop and pandas print the same `out`;
// `trapOut` is what the trap really prints (pandas 3.1 local and the browser's pandas 2.2 give the same).
(function (SD) {
  'use strict';
  const { h } = SD;
  const W = SD.pyWidgets;
  SD.pyLvpPrefix = "import pandas as pd\n\nrows = [\n    {\"region\": \"North\", \"product\": \"Pens\", \"amount\": 120},\n    {\"region\": \"South\", \"product\": \"Bags\", \"amount\": 450},\n    {\"region\": \"North\", \"product\": \"Lamps\", \"amount\": 60},\n    {\"region\": \"West\", \"product\": \"Pens\", \"amount\": 80},\n    {\"region\": \"South\", \"product\": \"Pens\", \"amount\": 150},\n]\ndf = pd.DataFrame(rows)\n";
  SD.pyLvp = [
 {
  "id": "column",
  "task": "Get one column as a list",
  "loop": "amounts = [r[\"amount\"] for r in rows]\nprint(amounts)",
  "pd": "print(df[\"amount\"].tolist())",
  "trap": "print(df[amount].tolist())",
  "why": "<code>df[\"amount\"]</code> is the whole column; <code>.tolist()</code> makes it a normal list. The column name is text, so it needs quotes.",
  "out": "[120, 450, 60, 80, 150]",
  "trapOut": "NameError: name 'amount' is not defined",
  "hi": "<code>df[\"amount\"]</code> पूरा column है; <code>.tolist()</code> उसे normal list बनाता है। Column का नाम text है, इसलिए quotes चाहिए।"
 },
 {
  "id": "total",
  "task": "Add up a column",
  "loop": "total = 0\nfor r in rows:\n    total += r[\"amount\"]\nprint(total)",
  "pd": "print(df[\"amount\"].sum())",
  "trap": "print(df[\"amount\"].count())",
  "why": "<code>.sum()</code> adds the values. <code>.count()</code> only counts how many values are there (not missing).",
  "out": "860",
  "trapOut": "5",
  "hi": "<code>.sum()</code> values जोड़ता है। <code>.count()</code> सिर्फ़ गिनता है कि कितनी values हैं (missing नहीं)।"
 },
 {
  "id": "filter",
  "task": "Keep rows over 100",
  "loop": "big = [r[\"product\"] for r in rows if r[\"amount\"] > 100]\nprint(big)",
  "pd": "print(df[df[\"amount\"] > 100][\"product\"].tolist())",
  "trap": "print((df[\"amount\"] > 100).tolist())",
  "why": "<code>df[\"amount\"] &gt; 100</code> alone is only True/False per row. Put it inside <code>df[...]</code> to keep the True rows.",
  "out": "['Pens', 'Bags', 'Pens']",
  "trapOut": "[True, True, False, False, True]",
  "hi": "<code>df[\"amount\"] &gt; 100</code> अकेले हर row के लिए सिर्फ़ True/False है। True वाली rows रखने के लिए इसे <code>df[...]</code> के अंदर रखिए।"
 },
 {
  "id": "newcol",
  "task": "Add a VAT column",
  "loop": "for r in rows:\n    r[\"vat\"] = round(r[\"amount\"] * 0.05, 2)\nprint([r[\"vat\"] for r in rows])",
  "pd": "df[\"vat\"] = (df[\"amount\"] * 0.05).round(2)\nprint(df[\"vat\"].tolist())",
  "trap": "df.vat = (df[\"amount\"] * 0.05).round(2)\nprint(df.columns.tolist())",
  "why": "The maths works on every row at once, so no loop. A new column needs <code>df[\"vat\"] = ...</code>: <code>df.vat = ...</code> only sets an attribute and makes no column.",
  "out": "[6.0, 22.5, 3.0, 4.0, 7.5]",
  "trapOut": "['region', 'product', 'amount']",
  "hi": "Maths एक साथ हर row पर होता है, loop नहीं चाहिए। नया column <code>df[\"vat\"] = ...</code> से बनता है: <code>df.vat = ...</code> सिर्फ़ attribute set करता है, column नहीं बनाता।"
 },
 {
  "id": "clean",
  "task": "Clean text in every row",
  "loop": "names = [\" north\", \"SOUTH \", \"west\"]\nclean = [n.strip().title() for n in names]\nprint(clean)",
  "pd": "names = pd.Series([\" north\", \"SOUTH \", \"west\"])\nprint(names.str.strip().str.title().tolist())",
  "trap": "names = pd.Series([\" north\", \"SOUTH \", \"west\"])\nprint(names.strip().title().tolist())",
  "why": "A column has no <code>.strip()</code> of its own. <code>.str</code> gives the normal string methods for every value.",
  "out": "['North', 'South', 'West']",
  "trapOut": "AttributeError: 'Series' object has no attribute 'strip'",
  "hi": "Column का अपना <code>.strip()</code> नहीं होता। <code>.str</code> हर value के लिए normal string methods देता है।"
 },
 {
  "id": "group",
  "task": "Total per region",
  "loop": "totals = {}\nfor r in rows:\n    totals[r[\"region\"]] = totals.get(r[\"region\"], 0) + r[\"amount\"]\nprint(totals)",
  "pd": "print(df.groupby(\"region\", sort=False)[\"amount\"].sum().to_dict())",
  "trap": "print(df.groupby(\"amount\")[\"region\"].count().to_dict())",
  "why": "Group BY the column that names the groups (region), then pick the column to add up (amount). <code>sort=False</code> keeps first-seen order, like the dict.",
  "out": "{'North': 180, 'South': 600, 'West': 80}",
  "trapOut": "{60: 1, 80: 1, 120: 1, 150: 1, 450: 1}",
  "hi": "उस column से group कीजिए जो groups के नाम देता है (region), फिर जोड़ने वाला column चुनिए (amount)। <code>sort=False</code> dict की तरह पहली बार वाला order रखता है।"
 },
 {
  "id": "sort",
  "task": "Biggest first",
  "loop": "top = sorted(rows, key=lambda r: r[\"amount\"], reverse=True)\nprint([r[\"amount\"] for r in top])",
  "pd": "print(df.sort_values(\"amount\", ascending=False)[\"amount\"].tolist())",
  "trap": "print(df.sort_values(\"amount\")[\"amount\"].tolist())",
  "why": "<code>reverse=True</code> in <code>sorted</code> is <code>ascending=False</code> in pandas. Without it you get smallest first.",
  "out": "[450, 150, 120, 80, 60]",
  "trapOut": "[60, 80, 120, 150, 450]",
  "hi": "<code>sorted</code> का <code>reverse=True</code> pandas में <code>ascending=False</code> है। इसके बिना सबसे छोटा पहले आता है।"
 },
 {
  "id": "counts",
  "task": "How many rows per product",
  "loop": "from collections import Counter\nprint(dict(Counter(r[\"product\"] for r in rows)))",
  "pd": "print(df[\"product\"].value_counts().to_dict())",
  "trap": "print(df[\"product\"].count())",
  "why": "<code>value_counts()</code> is pandas' <code>Counter</code>: one count per value, most common first. <code>count()</code> gives one number for the whole column.",
  "out": "{'Pens': 3, 'Bags': 1, 'Lamps': 1}",
  "trapOut": "5",
  "hi": "<code>value_counts()</code> pandas का <code>Counter</code> है: हर value की गिनती, सबसे ज़्यादा वाली पहले। <code>count()</code> पूरे column के लिए एक ही number देता है।"
 },
 {
  "id": "unique",
  "task": "Each region once, in order",
  "loop": "seen = []\nfor r in rows:\n    if r[\"region\"] not in seen:\n        seen.append(r[\"region\"])\nprint(seen)",
  "pd": "print(df[\"region\"].unique().tolist())",
  "trap": "print(len(df[\"region\"]))",
  "why": "<code>unique()</code> keeps the first time each value appears, in order. <code>len</code> counts all rows, repeats included.",
  "out": "['North', 'South', 'West']",
  "trapOut": "5",
  "hi": "<code>unique()</code> हर value को पहली बार वाली जगह पर, order में रखता है। <code>len</code> सारी rows गिनता है, repeat भी।"
 }
];

  // 4 choices: the right line, its trap, and two other pairs' pandas lines (what they print is their own `out`)
  SD.pyLvpChoices = (i, rnd = Math.random) => {
    const P = SD.pyLvp, p = P[i];
    const others = P.filter((_, k) => k !== i).sort(() => rnd() - 0.5).slice(0, 2).map((q) => ({ code: q.pd, prints: q.out }));
    return [{ code: p.pd, prints: p.out, right: true }, { code: p.trap, prints: p.trapOut }, ...others].sort(() => rnd() - 0.5);
  };

  W.loopvspd = (root) => {
    let i = 0, score = 0, answered = 0;
    const body = h('div');
    const pre = (code, cls) => h('pre', { class: 'py-lvp-code ' + (cls || '') }, code);
    function draw() {
      body.innerHTML = '';
      if (i >= SD.pyLvp.length) {
        body.append(h('div', { class: 'w-note' }, h('b', null, `🏁 ${score} of ${answered} right.`), score === answered ? ' You can read pandas as loops now. ' : ' Open the table below and read the ones you missed. ',
          h('button', { class: 'btn small', type: 'button', onclick: () => { i = 0; score = 0; answered = 0; draw(); } }, 'Again ↻')));
        return;
      }
      const p = SD.pyLvp[i], choices = SD.pyLvpChoices(i), after = h('div');
      const btns = choices.map((c) => h('button', { class: 'py-lvp-opt', type: 'button', onclick: () => pickIt(c) }, pre(c.code)));
      function pickIt(c) {
        answered++; if (c.right) score++;
        btns.forEach((b, k) => { b.disabled = true; if (choices[k].right) b.classList.add('ok'); else if (choices[k] === c) b.classList.add('bad'); });
        after.append(
          h('p', null, c.right ? '✅ Right — it prints the same as the loop.' : '❌ Not this one. It prints:', c.right ? null : pre(c.prints, 'py-lvp-wrong')),
          h('p', { class: 'w-note', html: '💡 ' + p.why }), h('p', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + p.hi }),
          h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; draw(); } }, i + 1 < SD.pyLvp.length ? 'Next →' : 'See my score'));
      }
      body.append(
        h('div', { class: 'muted small' }, `${i + 1} / ${SD.pyLvp.length} · ${score} right`),
        h('p', null, h('b', null, p.task + ': '), 'this loop prints ', h('code', null, p.out)),
        pre(p.loop),
        h('p', { class: 'small' }, 'Which pandas line prints exactly the same?'),
        h('div', { class: 'py-lvp-opts' }, btns), after);
    }
    const table = h('details', { class: 'py-lvp-table' }, h('summary', null, '📋 The whole translation table (loop → pandas)'),
      h('table', { class: 'py-pred' }, h('tr', null, h('th', null, 'Task'), h('th', null, 'Plain Python'), h('th', null, 'pandas')),
        SD.pyLvp.map((p) => h('tr', null, h('td', null, p.task), h('td', null, pre(p.loop)), h('td', null, pre(p.pd))))));
    root.append(
      h('details', null, h('summary', { class: 'small' }, 'The data: ', h('code', null, 'rows'), ' (a list of dicts) and ', h('code', null, 'df'), ' (the same as a DataFrame)'), pre(SD.pyLvpPrefix.trim())),
      body, table);
    draw();
  };
})(window.SD);
