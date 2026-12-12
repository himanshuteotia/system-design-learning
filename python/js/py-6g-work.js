// Stage 6 (continued) — Python at work: Excel files with openpyxl (and pandas).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'excel', stage: 'work', e: '📗', level: 2,
      title: 'Excel files: read and write .xlsx with openpyxl',
      one: 'Your colleagues live in Excel. With <code>openpyxl</code> a script can <b>read</b> a workbook they send, and <b>write</b> a real <code>.xlsx</code> report back — with sheets, bold headers, number formats and filters.',
      why: 'CSV loses everything people like about Excel: several sheets, formatting, frozen headers. When the report goes to a manager, a clean <code>.xlsx</code> that opens with one click looks professional — and the script that makes it runs in seconds every Monday.',
      remember: 'Read with <code>load_workbook(path)</code> and loop with <code>ws.iter_rows(min_row=2, values_only=True)</code>. Write with <code>Workbook()</code>, <code>ws.append(row)</code> and <code>wb.save(path)</code>. openpyxl does <b>not calculate formulas</b>: do the maths in Python.',
      analogy: { e: '🗂️', t: 'A workbook is a binder, each sheet is a page, and each cell has an address like a seat in a cinema: column letter + row number (<code>B3</code>). <code>iter_rows</code> is reading the seats row by row, from the row and column you choose.' },
      sections: [
        { h: 'Write a workbook', p: '<code>Workbook()</code> makes a new file in memory with one sheet, <code>wb.active</code>. <code>ws.append([...])</code> adds a row under the last one. Nothing is on disk until <code>wb.save("name.xlsx")</code>. A cell is reached by its Excel address <code>ws["A2"]</code> or by numbers <code>ws.cell(row=2, column=1)</code> — rows and columns start at <b>1</b>, not 0.',
          code: R`
from openpyxl import Workbook

wb = Workbook()
ws = wb.active                          # a new workbook has one sheet
ws.title = "Sales"
ws.append(["Region", "Units", "Price"]) # row 1: the header
ws.append(["North", 12, 4.5])
ws.append(["South", 7, 4.5])
ws.append(["West", 20, 3.0])
wb.save("sales.xlsx")

print(wb.sheetnames, ws.max_row, ws.max_column)
print(ws["A2"].value, ws.cell(row=2, column=2).value)`, out: "['Sales'] 4 3\nNorth 12",
          tip: 'The first ▶ Run on this page installs openpyxl into the browser’s Python (a few seconds). On your computer: <code>python -m pip install openpyxl</code> inside your venv.' },
        { h: 'Read a sheet into dicts', p: '<code>load_workbook(path)</code> opens a file; <code>wb["Sales"]</code> picks a sheet by name. <code>iter_rows(values_only=True)</code> gives each row as a <b>tuple of values</b>. Take the first row as the header, then <code>dict(zip(header, row))</code> turns every other row into a dict — the same shape <code>csv.DictReader</code> gives you.',
          code: R`
from openpyxl import Workbook, load_workbook

# (make the file first — at work it comes from a colleague or a system)
wb = Workbook(); ws = wb.active; ws.title = "Sales"
for row in [("Region", "Units", "Price"), ("North", 12, 4.5), ("South", 7, 4.5), ("West", 20, 3.0)]:
    ws.append(row)
wb.save("sales.xlsx")

wb = load_workbook("sales.xlsx")
ws = wb["Sales"]
rows = ws.iter_rows(values_only=True)   # each row is a tuple of values
header = next(rows)
data = [dict(zip(header, row)) for row in rows]
print(header)
print(data[0])
print(f"Revenue: {sum(r['Units'] * r['Price'] for r in data):.2f}")`, out: "('Region', 'Units', 'Price')\n{'Region': 'North', 'Units': 12, 'Price': 4.5}\nRevenue: 145.50" },
        { h: 'Formulas are not calculated', p: 'You can write a formula — it is just text that starts with <code>=</code>. But openpyxl only reads and writes the file; it is <b>not Excel</b> and never calculates. Reading gives the formula text. <code>data_only=True</code> gives the result Excel <b>saved last time</b> — which is <code>None</code> if Excel never opened the file. So: calculate in Python, write numbers.',
          code: R`
from openpyxl import Workbook, load_workbook

wb = Workbook(); ws = wb.active
ws.append(["Units", "Price", "Total"])
ws.append([12, 4.5, "=A2*B2"])          # a formula is just text that starts with =
wb.save("formula.xlsx")

ws = load_workbook("formula.xlsx").active
print(ws["C2"].value)                   # the formula, not the result
cached = load_workbook("formula.xlsx", data_only=True).active
print(cached["C2"].value)               # None: no program has calculated it yet
print(ws["A2"].value * ws["B2"].value)  # do the maths in Python instead`, out: "=A2*B2\nNone\n54.0" },
        { h: 'Playground: pick a range', p: 'Move the sliders to choose rows and columns, and see the <code>iter_rows(...)</code> call and exactly what it prints. Click a cell to see its address in code. Every combination here was checked against real openpyxl.',
          widget: 'xlrange' },
        { h: 'Make it look like a real report', p: 'Styles live in <code>openpyxl.styles</code>. <code>ws[1]</code> is the whole first row. <code>number_format</code> only changes how Excel <b>shows</b> a number; the value stays the same. <code>freeze_panes = "A2"</code> keeps the header visible, and <code>auto_filter</code> adds the filter arrows everyone uses.',
          code: R`
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

rows = [("Region", "Revenue"), ("North", 54.0), ("South", 31.5), ("West", 60.0)]
wb = Workbook(); ws = wb.active; ws.title = "Report"
for row in rows:
    ws.append(row)

for cell in ws[1]:                      # ws[1] = all cells of row 1
    cell.font = Font(bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor="4472C4")
for (cell,) in ws.iter_rows(min_row=2, min_col=2, max_col=2):
    cell.number_format = "#,##0.00"     # how Excel shows it; the value stays 54.0
ws.column_dimensions["A"].width = 14
ws.freeze_panes = "A2"                  # the header stays visible when you scroll
ws.auto_filter.ref = ws.dimensions      # filter buttons on the header
wb.save("report.xlsx")

print(ws.dimensions, ws.freeze_panes, ws.auto_filter.ref)
print(ws["B2"].value, ws["B2"].number_format, ws["A1"].font.b)`, out: "A1:B4 A2 A1:B4\n54.0 #,##0.00 True" },
        { h: 'The pandas way: two lines', p: 'If you already use pandas, <code>df.to_excel(...)</code> and <code>pd.read_excel(...)</code> do the whole job (pandas uses openpyxl underneath). Use pandas for <b>data</b>; use openpyxl directly when you need <b>formatting</b>, several sheets laid out by hand, or to change one cell in an existing file.',
          code: R`
import pandas as pd                     # pandas uses openpyxl for .xlsx files

df = pd.DataFrame({"Region": ["North", "South", "West"], "Units": [12, 7, 20], "Price": [4.5, 4.5, 3.0]})
df["Revenue"] = df["Units"] * df["Price"]
df.to_excel("pandas.xlsx", sheet_name="Sales", index=False)

back = pd.read_excel("pandas.xlsx", sheet_name="Sales")
print(back.shape)
print(back.sort_values("Revenue", ascending=False).iloc[0]["Region"])
print(back["Revenue"].sum())`, out: "(3, 4)\nWest\n145.5" },
      ],
      gotchas: [
        'Rows and columns start at <b>1</b>: <code>ws.cell(row=1, column=1)</code> is <code>A1</code>. <code>row=0</code> raises an error.',
        'openpyxl never calculates formulas. <code>data_only=True</code> only returns what Excel saved last time — often <code>None</code>.',
        '<code>load_workbook</code> reads <b>.xlsx</b> only. Old <code>.xls</code> files need another tool (or save them as .xlsx first).',
        'Saving over a file that is open in Excel fails on Windows (<code>PermissionError</code>). Close it, or save under a new name.',
        'Dates come back as <code>datetime</code> objects and empty cells as <code>None</code> — check for <code>None</code> before doing maths.',
        '<code>ws.max_row</code> can be larger than your data if someone once formatted empty rows. Stop at the first empty row if you need to.',
      ],
      tryit: [
        { task: 'Make a workbook with two sheets: <b>Sales</b> (Region, Units for North 12, South 7, West 20) and <b>Summary</b> with one row: <code>Total units</code> and the total. Print the sheet names and the total.', hint: '<code>wb.create_sheet("Summary")</code> adds a sheet. Sum the units with <code>iter_rows(min_row=2, values_only=True)</code>.', sol: "from openpyxl import Workbook\n\nwb = Workbook()\nsales = wb.active\nsales.title = \"Sales\"\nfor row in [(\"Region\", \"Units\"), (\"North\", 12), (\"South\", 7), (\"West\", 20)]:\n    sales.append(row)\n\nsummary = wb.create_sheet(\"Summary\")\ntotal = sum(units for _, units in sales.iter_rows(min_row=2, values_only=True))\nsummary.append([\"Total units\", total])\nwb.save(\"two_sheets.xlsx\")\nprint(wb.sheetnames, summary[\"B1\"].value)" },
        { task: 'Loop over the rows (skip the header) and print only the regions that sold <b>more than 10</b> units.', hint: 'Unpack each row: <code>for region, units in ws.iter_rows(min_row=2, values_only=True):</code>', sol: "from openpyxl import Workbook\n\nwb = Workbook(); ws = wb.active\nfor row in [(\"Region\", \"Units\"), (\"North\", 12), (\"South\", 7), (\"West\", 20)]:\n    ws.append(row)\n\nfor region, units in ws.iter_rows(min_row=2, values_only=True):\n    if units > 10:\n        print(region, units)" },
        { task: 'Which column letter is column 28? And which number is column <code>AB</code>? Use the helpers in <code>openpyxl.utils</code>.', hint: '<code>get_column_letter(n)</code> and <code>column_index_from_string("AB")</code>.', sol: "from openpyxl.utils import get_column_letter, column_index_from_string\n\nprint(get_column_letter(1), get_column_letter(26), get_column_letter(28))\nprint(column_index_from_string(\"AB\"))" },
      ],
      quiz: [
        { q: 'A cell holds <code>=A2*B2</code>. What does <code>load_workbook(path).active["C2"].value</code> give?', opts: ['The text <code>"=A2*B2"</code>', 'The calculated number', '<code>None</code>', 'An error'], a: 0, why: 'openpyxl reads what is stored: the formula text. It never calculates.' },
        { q: 'What is <code>ws.cell(row=1, column=2)</code> in Excel words?', opts: ['<code>B1</code>', '<code>A2</code>', '<code>C2</code>', '<code>B2</code>'], a: 0, why: 'Column 2 is B, row 1 is 1: B1. Both start counting at 1.' },
        { q: 'Which call gives each data row as a tuple of values, without the header?', opts: ['<code>ws.iter_rows(min_row=2, values_only=True)</code>', '<code>ws.iter_rows(values_only=True)</code>', '<code>ws.iter_rows(min_row=1)</code>', '<code>ws.rows[1:]</code>'], a: 0, why: 'Row 1 is the header, so start at min_row=2; values_only=True gives values, not Cell objects.' },
        { q: 'You set <code>cell.number_format = "#,##0.00"</code> on 54. What is <code>cell.value</code> now?', opts: ['Still <code>54</code> — only the display changes', '<code>"54.00"</code>', '<code>54.0</code> rounded', '<code>"#,##0.00"</code>'], a: 0, why: 'A number format is how Excel shows the value; the stored value does not change.' },
        { q: 'When is plain pandas (<code>to_excel</code>) the better choice?', opts: ['When you only need the data in a sheet, fast', 'When you need a bold, coloured header row', 'When you must change one cell in an existing file and keep its formatting', 'When you need a frozen header and filters'], a: 0, why: 'pandas is great for data in and out; openpyxl gives you control over the layout and formatting.' },
      ],
      keywords: ['Excel', 'xlsx', 'openpyxl', 'Workbook', 'load_workbook', 'worksheet', 'cell', 'iter_rows', 'values_only', 'append', 'save', 'formula', 'data_only', 'number_format', 'Font', 'PatternFill', 'freeze_panes', 'auto_filter', 'get_column_letter', 'read_excel', 'to_excel'],
      docs: [['openpyxl tutorial', 'https://openpyxl.readthedocs.io/en/stable/tutorial.html'], ['openpyxl: styles', 'https://openpyxl.readthedocs.io/en/stable/styles.html'], ['pandas.read_excel', 'https://pandas.pydata.org/docs/reference/api/pandas.read_excel.html']],
      related: ['csv-reports', 'files', 'dicts', 'datetime'],
    },
  ]);
})(window.SD);
