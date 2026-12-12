// 🔁 Same problem, 3 ways: one real task solved with a plain loop, a Python shortcut and pandas.
// All three print exactly the same output (checked in real Python and in the browser's Pyodide).
(function (SD) {
  'use strict';
  const { h } = SD;
  const R = SD.pyR;

  SD.pyWays = [
    { id: 'loop', e: '🔁', name: 'Plain loop', when: 'Easiest to read and to debug. Best while learning, and for small or unusual rules.', hi: 'पढ़ने और debug करने में सबसे आसान। सीखते समय और छोटे या अलग नियमों के लिए सबसे अच्छा।' },
    { id: 'short', e: '✨', name: 'Python shortcut', when: 'Shorter. The usual style in work code when the rule fits on one line.', hi: 'छोटा। जब नियम एक line में आ जाए, तब work code में यही आम तरीका है।' },
    { id: 'pandas', e: '🐼', name: 'pandas', when: 'Best for big tables (thousands of rows) and many steps. Needs <code>pip install pandas</code>.', hi: 'बड़ी tables (हज़ारों rows) और कई steps के लिए सबसे अच्छा। <code>pip install pandas</code> चाहिए।' },
  ];

  SD.pyThreeWays = [
    { lesson: 'dicts', title: 'Total sales per region', out: "{'North': 90.0, 'West': 60.0, 'South': 31.5}",
      code: {
        loop: R`
rows = [("North", 40.0), ("West", 25.5), ("North", 50.0), ("South", 31.5), ("West", 34.5)]

totals = {}
for region, amount in rows:
    totals[region] = totals.get(region, 0) + amount
print(totals)`,
        short: R`
from collections import defaultdict

rows = [("North", 40.0), ("West", 25.5), ("North", 50.0), ("South", 31.5), ("West", 34.5)]

totals = defaultdict(float)          # a missing key starts at 0.0
for region, amount in rows:
    totals[region] += amount
print(dict(totals))`,
        pandas: R`
import pandas as pd

rows = [("North", 40.0), ("West", 25.5), ("North", 50.0), ("South", 31.5), ("West", 34.5)]

df = pd.DataFrame(rows, columns=["region", "amount"])
totals = df.groupby("region", sort=False)["amount"].sum()   # sort=False: keep first-seen order
print(totals.to_dict())`,
      },
      note: '<code>groupby(...).sum()</code> is the pandas word for “add up per group”. <code>to_dict()</code> turns the result back into a normal dict.' },
    { lesson: 'comprehensions', title: 'Prices over 100, with 5% VAT', out: "{'bag': 472.5, 'lamp': 126.0}",
      code: {
        loop: R`
prices = {"pen": 20.0, "bag": 450.0, "lamp": 120.0, "cup": 80.0}

result = {}
for name, price in prices.items():
    if price > 100:
        result[name] = round(price * 1.05, 2)
print(result)`,
        short: R`
prices = {"pen": 20.0, "bag": 450.0, "lamp": 120.0, "cup": 80.0}

result = {name: round(price * 1.05, 2) for name, price in prices.items() if price > 100}
print(result)`,
        pandas: R`
import pandas as pd

prices = pd.Series({"pen": 20.0, "bag": 450.0, "lamp": 120.0, "cup": 80.0})

result = (prices[prices > 100] * 1.05).round(2)   # filter, then do the maths on the whole column
print(result.to_dict())`,
      },
      note: 'In pandas you rarely write a loop: <code>prices[prices > 100]</code> filters and <code>* 1.05</code> works on every value at once.' },
    { lesson: 'cleaning', title: 'Clean names and remove duplicates (keep the order)', out: "['North', 'South', 'West']",
      code: {
        loop: R`
names = [" north", "North", "SOUTH ", "west", "NORTH", "West"]

seen, unique = set(), []
for name in names:
    name = " ".join(name.split()).title()   # clean first
    if name not in seen:
        seen.add(name)
        unique.append(name)
print(unique)`,
        short: R`
names = [" north", "North", "SOUTH ", "west", "NORTH", "West"]

cleaned = [" ".join(n.split()).title() for n in names]
unique = list(dict.fromkeys(cleaned))   # dict keys are unique and keep their order
print(unique)`,
        pandas: R`
import pandas as pd

names = pd.Series([" north", "North", "SOUTH ", "west", "NORTH", "West"])

cleaned = names.str.split().str.join(" ").str.title()   # .str = string methods for every value
print(cleaned.drop_duplicates().tolist())`,
      },
      note: '<code>dict.fromkeys(items)</code> is a well-known trick: a dict cannot have the same key twice, and it remembers the order. In pandas, <code>.str</code> gives the normal string methods for a whole column.' },
    { lesson: 'csv-reports', title: 'Add up amounts stored as text', out: '1605.5 known, 2 missing',
      code: {
        loop: R`
amounts = ["1,200.50", "N/A", "$310", "", "95"]

total, missing = 0.0, 0
for text in amounts:
    s = text.replace(",", "").replace("$", "").strip()
    if s in ("", "N/A"):
        missing += 1
        continue
    total += float(s)
print(round(total, 2), "known,", missing, "missing")`,
        short: R`
amounts = ["1,200.50", "N/A", "$310", "", "95"]

texts = [a.replace(",", "").replace("$", "").strip() for a in amounts]
numbers = [float(s) for s in texts if s not in ("", "N/A")]
print(round(sum(numbers), 2), "known,", len(amounts) - len(numbers), "missing")`,
        pandas: R`
import pandas as pd

amounts = pd.Series(["1,200.50", "N/A", "$310", "", "95"])

texts = amounts.str.replace(",", "").str.replace("$", "").str.strip()
numbers = pd.to_numeric(texts, errors="coerce")   # anything that is not a number -> NaN (missing)
print(round(float(numbers.sum()), 2), "known,", int(numbers.isna().sum()), "missing")`,
      },
      note: 'Careful with <code>errors="coerce"</code>: a broken value like <code>"12 kg"</code> also becomes NaN without any warning. The loop version would stop with a <code>ValueError</code> — sometimes that is what you want.' },
  ];

  SD.pyThreeWaysFor = (lessonId) => SD.pyThreeWays.filter((p) => p.lesson === lessonId);

  // the card in a lesson: one problem, pills to switch the way, the code (runnable), and when to choose it
  SD.pyThreeWaysCard = (p) => {
    let cur = SD.store.get('py-ways', 'loop');
    const body = h('div'), why = h('div', { class: 'w-note' });
    function draw() {
      const w = SD.pyWays.find((x) => x.id === cur);
      body.innerHTML = '';
      body.append(SD.pyCode(p.code[cur], 'py', p.out));
      why.innerHTML = `<b>${w.e} ${w.name}:</b> ${w.when}` + `<div class="py-rem-hi" lang="hi">🇮🇳 ${w.hi}</div>` + `<div class="small py-ways-note">💡 ${p.note}</div>` + (cur === 'pandas' ? '<div class="muted small">The first pandas run in the browser downloads about 15 MB, so it takes a little longer.</div>' : '');
    }
    const pills = SD.kit.pills(SD.pyWays.map((w) => [w.id, `${w.e} ${w.name}`]), cur, (v) => { cur = v; SD.store.set('py-ways', v); draw(); });
    draw();
    return h('div', { class: 'card py-ways' },
      h('div', { class: 'py-ways-head' }, h('b', null, '🔁 Same problem, 3 ways: '), p.title),
      h('p', { class: 'muted small' }, 'All three print exactly the same. Switch between them and compare: same idea, different tools.'),
      pills, why, body);
  };
})(window.SD);
