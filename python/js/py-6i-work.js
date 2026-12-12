// Stage 6 (continued) — Python at work: charts with matplotlib (bar, line, labels, saving a PNG for reports).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'charts', stage: 'work', e: '📈', level: 2,
      title: 'Charts with matplotlib',
      one: 'Numbers in a table are hard to read; a <b>chart</b> shows the answer in one second. <code>matplotlib</code> draws bar and line charts from your Python lists, and saves them as a <b>PNG</b> for a report or an email.',
      why: 'Your manager will not read 200 rows. “Which region sold the most?” and “Are we going up or down?” are answered by one picture. A script that makes the same chart every Monday saves time and never forgets to update a number.',
      remember: '<code>fig, ax = plt.subplots()</code> gives a figure (the page) and axes (the chart). Draw with <code>ax.bar</code> (compare things), <code>ax.plot</code> (change over time) or <code>ax.barh</code> (long names). Always add <code>ax.set_title</code> and an axis label. Save with <code>fig.savefig("chart.png", bbox_inches="tight")</code>, then <code>plt.close(fig)</code>.',
      analogy: { e: '🖼️', t: 'The <b>figure</b> is the sheet of paper; the <b>axes</b> is the drawing on it, with its own title, labels and bars. <code>savefig</code> is taking a photo of the paper so you can put it in an email.' },
      sections: [
        { h: 'Your first bar chart', p: 'Install it once with <code>python -m pip install matplotlib</code> (it is not part of Python itself). <code>plt.subplots()</code> gives you <code>fig</code> and <code>ax</code>; you draw on <code>ax</code>. Two lists of the <b>same length</b> make the bars: names along the bottom, heights from the numbers. Press ▶ Run: the chart appears under the output.',
          code: R`
import matplotlib.pyplot as plt

days = ["Mon", "Tue", "Wed", "Thu", "Fri"]
sales = [120, 95, 140, 80, 160]

fig, ax = plt.subplots(figsize=(6, 3))
ax.bar(days, sales, color="#4f7cff")
ax.set_title("Sales this week")
ax.set_ylabel("Orders")

print(len(ax.patches), "bars")
print(ax.get_title())
print("best day:", days[sales.index(max(sales))])
plt.show()`, out: '5 bars\nSales this week\nbest day: Fri',
          tip: '<code>figsize=(6, 3)</code> is width and height in inches: a wide, short chart fits nicely in an email. <code>plt.show()</code> opens a window on your computer; in a script that only saves files you do not need it.' },
        { h: 'A line chart: change over time', p: 'Use <code>ax.plot</code> when the x-axis is <b>time</b> (days, weeks, months). Call it once per line, give each a <code>label</code>, and <code>ax.legend()</code> shows which colour is which. <code>marker="o"</code> puts a dot on every real data point.',
          code: R`
import matplotlib.pyplot as plt

weeks = ["W1", "W2", "W3", "W4", "W5", "W6"]
north = [90, 96, 101, 99, 110, 118]
west = [60, 58, 65, 72, 70, 81]

fig, ax = plt.subplots(figsize=(6, 3))
ax.plot(weeks, north, marker="o", label="North")
ax.plot(weeks, west, marker="o", label="West")
ax.set_title("Revenue per week")
ax.set_ylabel("Revenue (k)")
ax.legend()
ax.grid(axis="y", alpha=0.3)

print([line.get_label() for line in ax.lines])
print("North grew by", north[-1] - north[0])
plt.show()`, out: "['North', 'West']\nNorth grew by 28" },
        { h: 'Playground: pick the right chart', p: 'Choose the data and the chart type, switch sorting and numbers on and off, and read the note: does this chart answer the question? Then press ▶ Run to draw it. All 48 combinations were checked in real Python. Want quick practice? Try <a href="#/practice/chart">📊 Which chart?</a>: read the code, pick the picture, or <a href="#/practice/rebuild">🧩 Rebuild a chart</a>: put code tiles in order to draw a target.',
          widget: 'chartmaker' },
        { h: 'From raw rows to a clear chart', p: 'Real data comes as rows (from a CSV or Excel). First <b>add up</b> per group with a dict, then <b>sort</b> biggest first, then draw. <code>barh</code> keeps long names readable, <code>invert_yaxis()</code> puts the biggest on top, and <code>ax.bar_label</code> writes the exact number on each bar.',
          code: R`
import matplotlib.pyplot as plt

orders = [("North", 40.0), ("West", 25.5), ("North", 50.0), ("South", 31.5), ("West", 34.5)]

totals = {}
for region, amount in orders:
    totals[region] = totals.get(region, 0) + amount

# biggest first: the reader sees the winner at once
ranked = sorted(totals.items(), key=lambda kv: kv[1], reverse=True)
names = [name for name, _ in ranked]
values = [value for _, value in ranked]

fig, ax = plt.subplots(figsize=(6, 3))
bars = ax.barh(names, values, color="#22a06b")
ax.bar_label(bars, fmt="%.1f", padding=3)      # the number at the end of each bar
ax.invert_yaxis()                               # biggest on top
ax.margins(x=0.15)                              # room for the numbers
ax.set_title("Revenue by region")

print(ranked)
plt.show()`, out: "[('North', 90.0), ('West', 60.0), ('South', 31.5)]" },
        { h: 'Save it for a report or an email', p: '<code>fig.savefig("name.png")</code> writes the picture to a file. <code>bbox_inches="tight"</code> cuts the empty border, and <code>dpi=150</code> makes it sharp. Saving into <code>io.BytesIO()</code> gives the PNG as <b>bytes</b> — exactly what <code>add_attachment</code> needs in the email lesson. On a server with no screen, choose the <code>"Agg"</code> backend first.',
          code: R`
import io
from pathlib import Path
import matplotlib
matplotlib.use("Agg")              # no screen needed: right for scripts and servers
import matplotlib.pyplot as plt

fig, ax = plt.subplots(figsize=(6, 3))
ax.bar(["Q1", "Q2", "Q3", "Q4"], [310, 355, 298, 402])
ax.set_title("Revenue per quarter")

# 1) a file for the report folder
fig.savefig("revenue.png", dpi=150, bbox_inches="tight")
print(Path("revenue.png").exists())

# 2) bytes in memory, ready for add_attachment() in an email
buf = io.BytesIO()
fig.savefig(buf, format="png")
data = buf.getvalue()
print(data[:4] == b"\x89PNG", "PNG bytes")

plt.close(fig)                     # free the memory, important in loops
print(len(plt.get_fignums()), "open figures")`, out: 'True\nTrue PNG bytes\n0 open figures',
          tip: 'To put it in the email: <code>msg.add_attachment(data, maintype="image", subtype="png", filename="revenue.png")</code>. In Excel, <code>openpyxl</code> can insert the PNG with <code>openpyxl.drawing.image.Image</code>.' },
      ],
      gotchas: [
        'The two lists must have the <b>same length</b>. 3 names and 2 numbers give <code>ValueError: shape mismatch</code>.',
        'Call <code>savefig</code> <b>before</b> <code>plt.show()</code>. After you close the window, the figure can be empty and you save a blank picture.',
        'Making charts in a loop? Call <code>plt.close(fig)</code> each time. After 20 open figures matplotlib warns you, and memory keeps growing.',
        'Never sort <b>time</b> by value: weeks must stay in time order, or the trend disappears. Sort <b>categories</b> (regions, products) biggest first.',
        'A line between categories (North → West) suggests a trend that does not exist. Lines are for time; bars are for comparing things.',
        'On a server or in a scheduled job there is no screen: use <code>matplotlib.use("Agg")</code> before importing <code>pyplot</code> (or set <code>MPLBACKEND=Agg</code>) and only save files.',
      ],
      tryit: [
        { task: 'Draw a <b>line chart</b> of monthly costs: months <code>Jan</code>–<code>Jun</code>, values <code>[420, 380, 450, 510, 470, 530]</code>. Add a title and a y-axis label, then print the month with the highest cost.', hint: '<code>ax.plot(months, costs, marker="o")</code>; the highest month is <code>months[costs.index(max(costs))]</code>.',
          sol: R`import matplotlib.pyplot as plt

months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
costs = [420, 380, 450, 510, 470, 530]

fig, ax = plt.subplots(figsize=(6, 3))
ax.plot(months, costs, marker="o")
ax.set_title("Monthly costs")
ax.set_ylabel("Cost")
plt.show()

print("highest:", months[costs.index(max(costs))])` },
        { task: 'Make a <b>horizontal bar chart</b> of 4 products, biggest on top, with the number on each bar. Save it as <code>products.png</code> and print whether the file exists.', hint: 'Sort with <code>sorted(..., reverse=True)</code>, then <code>ax.barh</code>, <code>ax.invert_yaxis()</code>, <code>ax.bar_label(bars)</code> and <code>fig.savefig("products.png", bbox_inches="tight")</code>.',
          sol: R`from pathlib import Path
import matplotlib.pyplot as plt

sold = {"Pens": 120, "Notebooks": 340, "Bags": 85, "Bottles": 210}
ranked = sorted(sold.items(), key=lambda kv: kv[1], reverse=True)

fig, ax = plt.subplots(figsize=(6, 3))
bars = ax.barh([n for n, _ in ranked], [v for _, v in ranked])
ax.invert_yaxis()
ax.bar_label(bars, padding=3)
ax.set_title("Units sold")
fig.savefig("products.png", bbox_inches="tight")
plt.close(fig)

print(Path("products.png").exists())` },
      ],
      quiz: [
        { q: 'You want to show how revenue changed over 12 months. Which chart?', opts: ['A line chart (<code>ax.plot</code>)', 'A pie chart', 'A horizontal bar chart sorted by value', 'A table only'], a: 0, why: 'Time goes left to right and the eye follows the slope of a line. Sorting months by value would destroy the trend.' },
        { q: 'Which chart compares revenue of 5 regions best?', opts: ['Bars, sorted biggest first', 'A line through the regions', 'Bars in random order', 'Five separate charts'], a: 0, why: 'Bars compare categories. Sorting puts the answer (the biggest) first, so the reader sees it at once.' },
        { q: 'What does <code>fig, ax = plt.subplots()</code> give you?', opts: ['The figure (the page) and the axes (the chart you draw on)', 'Two charts', 'A file and a folder', 'The x and y lists'], a: 0, why: 'You draw with <code>ax.bar</code>/<code>ax.plot</code> and set titles on <code>ax</code>; you save the whole picture with <code>fig.savefig</code>.' },
        { q: 'Your script makes 50 charts in a loop and memory keeps growing. What is missing?', opts: ['<code>plt.close(fig)</code> after saving each chart', '<code>plt.show()</code>', 'A bigger <code>figsize</code>', '<code>ax.legend()</code>'], a: 0, why: 'pyplot keeps every figure open until you close it. Close each one after <code>savefig</code>.' },
        { q: '<code>ax.bar(["a", "b", "c"], [1, 2])</code> — what happens?', opts: ['<code>ValueError: shape mismatch</code>', 'It draws 2 bars', 'It draws 3 bars, the last one empty', 'It prints a warning only'], a: 0, why: 'Every name needs a height. Check that both lists have the same length.' },
      ],
      keywords: ['matplotlib', 'pyplot', 'plt', 'chart', 'graph', 'plot', 'bar chart', 'line chart', 'barh', 'subplots', 'figure', 'axes', 'savefig', 'PNG', 'bar_label', 'legend', 'title', 'label', 'Agg', 'BytesIO', 'report'],
      docs: [['Matplotlib: quick start', 'https://matplotlib.org/stable/users/explain/quick_start.html'], ['Axes.bar', 'https://matplotlib.org/stable/api/_as_gen/matplotlib.axes.Axes.bar.html'], ['Figure.savefig', 'https://matplotlib.org/stable/api/_as_gen/matplotlib.figure.Figure.savefig.html']],
      related: ['email-reports', 'excel', 'csv-reports', 'dicts'],
    },
  ]);
})(window.SD);
