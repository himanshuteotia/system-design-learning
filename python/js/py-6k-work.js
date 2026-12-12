// Stage 6 (continued) — Python at work: pandas first steps (DataFrame, columns, filters, groupby, saving).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'pandas', stage: 'work', e: '🐼', level: 2,
      title: 'pandas first steps',
      one: '<b>pandas</b> works with whole tables at once. <code>pd.read_csv</code> gives a <b>DataFrame</b>; you pick columns, keep rows with a condition, add columns with maths, and <code>groupby</code> to summarise — usually in one line each, with no loops.',
      why: 'Most office data is a table: an export, a report, a sheet. With thousands of rows, loops get long and slow; pandas does the same job in a few clear lines. It is the tool data and finance teams use every day, so reading pandas code is a real work skill.',
      remember: '<code>df = pd.read_csv(path)</code>, then look: <code>df.shape</code>, <code>df.head()</code>. Column: <code>df["amount"]</code>. Rows: <code>df[df["amount"] > 100]</code> (two conditions: <code>&amp;</code> / <code>|</code> with brackets). New column: <code>df["total"] = df["price"] * df["qty"]</code>. Summary: <code>df.groupby("region")["amount"].sum()</code>. Save: <code>df.to_csv(path, index=False)</code>.',
      analogy: { e: '📊', t: 'A DataFrame is an Excel sheet inside Python. A filter is Excel’s filter button, a new column is a formula you fill down, and <code>groupby</code> is a pivot table — but written in one line you can run again every week.' },
      sections: [
        { h: "A table from a CSV: the DataFrame", p: "<code>pd.read_csv</code> reads a CSV into a <b>DataFrame</b> — a table with named columns and numbered rows (the <b>index</b>, on the left). First look at it: <code>shape</code> (rows, columns), <code>columns</code> and <code>head()</code> (the first rows). Use <code>print(df.to_string())</code> to print a whole table.",
          code: R`
import io
import pandas as pd

CSV = """month,region,product,amount
Jan,North,Pens,120
Jan,South,Bags,450
Jan,North,Bags,300
Feb,West,Pens,80
Feb,North,Pens,150
Feb,South,Lamps,95
Mar,West,Bags,410
Mar,North,Lamps,60"""

df = pd.read_csv(io.StringIO(CSV))      # a real file: pd.read_csv("sales.csv")

print(df.shape)                         # (rows, columns)
print(df.columns.tolist())
print(df.head(3).to_string())
print("total:", df["amount"].sum())`, out: "(8, 4)\n['month', 'region', 'product', 'amount']\n  month region product  amount\n0   Jan  North    Pens     120\n1   Jan  South    Bags     450\n2   Jan  North    Bags     300\ntotal: 1665", tip: "In the browser the CSV text is read with <code>io.StringIO</code>. On your computer just write <code>pd.read_csv(\"sales.csv\")</code> — and for Excel files <code>pd.read_excel(\"sales.xlsx\")</code>." },
        { h: "Pick columns, keep rows", p: "<code>df[\"amount\"]</code> is one column (a <b>Series</b>); <code>df[[\"region\", \"amount\"]]</code> — a list inside — is a smaller table. <code>df[\"amount\"] > 100</code> gives True/False for every row, and <code>df[...]</code> keeps the True rows. Two conditions: <code>&amp;</code> (and) or <code>|</code> (or), each condition in brackets.",
          code: R`
import io
import pandas as pd

df = pd.read_csv(io.StringIO("""region,product,amount
North,Pens,120
South,Bags,450
North,Bags,300
West,Pens,80
North,Pens,150"""))

print(df["amount"].tolist())                    # one column (a Series)
print(df[["region", "amount"]].head(2).to_string())   # two columns: a list inside [ ]

big = df[df["amount"] > 100]                    # rows where the condition is True
print(len(big), "big orders")

north_pens = df[(df["region"] == "North") & (df["product"] == "Pens")]
print(north_pens.to_string())`, out: "[120, 450, 300, 80, 150]\n  region  amount\n0  North     120\n1  South     450\n4 big orders\n  region product  amount\n0  North    Pens     120\n4  North    Pens     150", tip: "Notice the index after a filter: rows 0 and 4 keep their old numbers. Add <code>.reset_index(drop=True)</code> if you want 0, 1, 2… again." },
        { h: 'Playground: build a pandas query', p: 'Choose the steps — keep rows, group, sum or average, sort — and see the code and the real output. The numbers on the left are the index (or the group names). Every combination was run in real pandas.',
          widget: 'pandasq' },
        { h: 'Loop → pandas: read pandas as loops you know', p: 'Each pandas line replaces a small loop you already know. Read the loop, then pick the pandas line that prints <b>exactly the same</b>. Pick a wrong one and you see what it really prints — every output here was run in real Python.',
          widget: 'loopvspd' },
        { h: "New columns: maths on whole columns", p: "No loop needed: <code>df[\"price\"] * df[\"qty\"]</code> multiplies row by row and gives a new column. Comparisons make True/False columns. Assign with <code>df[\"name\"] = ...</code>.",
          code: R`
import io
import pandas as pd

df = pd.read_csv(io.StringIO("""product,price,qty
Pens,20,3
Bags,450,1
Lamps,120,2"""))

df["total"] = df["price"] * df["qty"]           # maths on whole columns, no loop
df["with_vat"] = (df["total"] * 1.05).round(2)
df["big"] = df["total"] > 100

print(df.to_string())
print("VAT total:", round(float(df["with_vat"].sum()), 2))`, out: "  product  price  qty  total  with_vat    big\n0    Pens     20    3     60      63.0  False\n1    Bags    450    1    450     472.5   True\n2   Lamps    120    2    240     252.0   True\nVAT total: 787.5" },
        { h: "Group and summarise", p: "<code>groupby(\"region\")[\"amount\"]</code> makes one group per region; <code>.agg([\"sum\", \"mean\", \"count\"])</code> gives several numbers per group at once. <code>pivot_table</code> makes the classic Excel pivot: regions down, months across.",
          code: R`
import io
import pandas as pd

df = pd.read_csv(io.StringIO("""month,region,amount
Jan,North,120
Jan,South,450
Jan,North,300
Feb,West,80
Feb,North,150
Feb,South,95
Mar,West,410
Mar,North,60"""))

summary = df.groupby("region")["amount"].agg(["sum", "mean", "count"]).round(1)
print(summary.sort_values("sum", ascending=False).to_string())

print()
table = df.pivot_table(index="region", columns="month", values="amount", aggfunc="sum", fill_value=0)
print(table[["Jan", "Feb", "Mar"]].to_string())`, out: "        sum   mean  count\nregion                   \nNorth   630  157.5      4\nSouth   545  272.5      2\nWest    490  245.0      2\n\nmonth   Jan  Feb  Mar\nregion               \nNorth   420  150   60\nSouth   450   95    0\nWest      0   80  410", tip: "<code>fill_value=0</code> shows 0 where a region had no sales that month (instead of NaN). Choose the column order with <code>table[[\"Jan\", \"Feb\", \"Mar\"]]</code> — otherwise months are sorted A–Z." },
        { h: "Save the result", p: "<code>to_csv(path, index=False)</code> writes the table without the extra index column. <code>to_excel</code> works the same way (it needs <code>openpyxl</code>).",
          code: R`
import io
import pandas as pd

df = pd.DataFrame({"region": ["North", "South", "West"], "amount": [570, 545, 490]})

df.to_csv("summary.csv", index=False)           # index=False: no extra 0,1,2 column
print(open("summary.csv").read())

back = pd.read_csv("summary.csv")
print(back.equals(df))`, out: "region,amount\nNorth,570\nSouth,545\nWest,490\n\nTrue", tip: "Forget <code>index=False</code> and your file gets an unnamed first column with 0, 1, 2… — a classic surprise for whoever opens it in Excel." },
      ],
      gotchas: [
        '<code>and</code> / <code>or</code> do not work on columns: <code>df[df["a"] > 1 and df["b"] > 1]</code> gives <code>ValueError: The truth value of a Series is ambiguous</code>. Use <code>&amp;</code> / <code>|</code> and put each condition in brackets.',
        '<code>df["a"]</code> (one column, a Series) is not the same as <code>df[["a"]]</code> (a table with one column). Two columns always need the inner list: <code>df[["a", "b"]]</code>.',
        'After a filter the index keeps the old row numbers. Use <code>.reset_index(drop=True)</code> for 0, 1, 2…',
        'Filter first, then change? Take a copy: <code>big = df[df["amount"] > 100].copy()</code> — otherwise pandas may warn that you are changing a “copy of a slice”.',
        'Save with <code>index=False</code>, or the file gets an extra 0, 1, 2… column.',
        'Numbers like <code>"1,200"</code> are read as text. Use <code>pd.read_csv(path, thousands=",")</code>, or clean them first (see 🧹 Clean messy data).',
      ],
      tryit: [
        { task: 'With the sales CSV from the first section, print the <b>total amount per product</b>, biggest first, as a normal dict.', hint: '<code>df.groupby("product")["amount"].sum()</code>, then <code>.sort_values(ascending=False)</code> and <code>.to_dict()</code>.',
          sol: R`import io
import pandas as pd

CSV = """month,region,product,amount
Jan,North,Pens,120
Jan,South,Bags,450
Jan,North,Bags,300
Feb,West,Pens,80
Feb,North,Pens,150
Feb,South,Lamps,95
Mar,West,Bags,410
Mar,North,Lamps,60"""
df = pd.read_csv(io.StringIO(CSV))

per_product = df.groupby("product")["amount"].sum().sort_values(ascending=False)
print(per_product.to_dict())` },
        { task: 'Add a column <code>vat</code> (5% of amount, rounded to 2 decimals) and print only the North rows with <code>region</code>, <code>amount</code> and <code>vat</code>.', hint: '<code>df["vat"] = (df["amount"] * 0.05).round(2)</code>; then <code>df[df["region"] == "North"][["region", "amount", "vat"]]</code>.',
          sol: R`import io
import pandas as pd

CSV = """month,region,product,amount
Jan,North,Pens,120
Jan,South,Bags,450
Jan,North,Bags,300
Feb,West,Pens,80
Feb,North,Pens,150
Feb,South,Lamps,95
Mar,West,Bags,410
Mar,North,Lamps,60"""
df = pd.read_csv(io.StringIO(CSV))

df["vat"] = (df["amount"] * 0.05).round(2)
north = df[df["region"] == "North"]
print(north[["region", "amount", "vat"]].to_string())` },
      ],
      quiz: [
        { q: 'What does <code>df[df["amount"] > 100]</code> give?', opts: ['A table with only the rows where amount is over 100', 'True or False', 'The amount column', 'The number of rows over 100'], a: 0, why: '<code>df["amount"] > 100</code> is a True/False column; <code>df[...]</code> keeps the rows where it is True.' },
        { q: 'You want two columns, region and amount. Which is right?', opts: ['<code>df[["region", "amount"]]</code>', '<code>df["region", "amount"]</code>', '<code>df.region.amount</code>', '<code>df("region", "amount")</code>'], a: 0, why: 'The outer brackets select; the inner list says which columns. Without the list pandas looks for one column called ("region", "amount").' },
        { q: 'Which line gives the total amount per region?', opts: ['<code>df.groupby("region")["amount"].sum()</code>', '<code>df["region"].sum()</code>', '<code>df.sum("region")</code>', '<code>df.groupby("amount")["region"].sum()</code>'], a: 0, why: 'Group BY the column that names the groups (region); then pick the column to add up (amount).' },
        { q: '<code>df[(df["region"] == "North") and (df["amount"] > 100)]</code> — what happens?', opts: ['A ValueError: use <code>&amp;</code> instead of <code>and</code>', 'It works', 'It returns an empty table', 'It returns only North'], a: 0, why: '<code>and</code> wants one True or False, but a column has many. <code>&amp;</code> works value by value.' },
        { q: 'Why <code>to_csv("out.csv", index=False)</code>?', opts: ['So the 0, 1, 2… index is not written as an extra column', 'To make the file smaller only', 'To sort the rows', 'It is required for CSV files'], a: 0, why: 'The index is usually just row numbers. Without <code>index=False</code> it becomes an unnamed first column in the file.' },
      ],
      keywords: ['pandas', 'pd', 'DataFrame', 'Series', 'read_csv', 'head', 'shape', 'columns', 'filter', 'boolean mask', 'groupby', 'agg', 'sum', 'mean', 'pivot_table', 'sort_values', 'to_csv', 'to_excel', 'index', 'reset_index'],
      docs: [['10 minutes to pandas', 'https://pandas.pydata.org/docs/user_guide/10min.html'], ['Selecting rows and columns', 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/03_subset_data.html'], ['Group by', 'https://pandas.pydata.org/docs/user_guide/groupby.html']],
      related: ['csv-reports', 'cleaning', 'excel', 'charts'],
    },
  ]);
})(window.SD);
