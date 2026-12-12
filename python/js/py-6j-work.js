// Stage 6 (continued) — Python at work: clean messy data (spaces, numbers as text, empty cells, dates, duplicates).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'cleaning', stage: 'work', e: '🧹', level: 2,
      title: 'Clean messy data',
      one: 'Real exports are messy: <code>" north"</code> and <code>"NORTH"</code>, <code>"1,200.50"</code> as text, empty cells, <code>"N/A"</code>, three date formats and the same row twice. <b>Clean first</b> — with small functions — and only then count, add up or chart.',
      why: 'A total that counts one sale twice, or a chart with “North” and “north” as two regions, is a wrong report with your name on it. Most of the time in a real data job goes into cleaning. Doing it with a script makes it the same every week, and you can show exactly what you changed.',
      remember: 'Text: <code>" ".join(s.split()).title()</code>. Numbers: remove <code>","</code> and <code>"$"</code>, then <code>float()</code>; empty or <code>"N/A"</code> → <code>None</code>, not 0. Dates: try each known format with <code>datetime.strptime</code>. Duplicates: a <code>seen</code> set, <b>after</b> cleaning. Count what you dropped and say it in the report.',
      analogy: { e: '🥬', t: 'Cleaning data is washing vegetables before you cook. Wash first (spaces, capitals, text numbers), throw away the bad ones (empty, broken rows) and count them, then cook (totals, charts). Cooking first and washing later does not work.' },
      sections: [
        { h: 'Clean text: spaces and CAPITALS', p: '<code>s.split()</code> with no argument splits on <b>any</b> run of spaces and drops the ones at the ends; <code>" ".join(...)</code> glues the words back with one space. <code>.title()</code> makes <code>North</code>. To only <b>compare</b> two names, use <code>.casefold()</code> on both and keep the original.',
          code: R`
names = ["  north", "SOUTH ", "west   region", " new  delhi "]

for raw in names:
    clean = " ".join(raw.split()).title()
    print(repr(raw), "->", repr(clean))

# to COMPARE two names, ignore case instead of changing them
print("North".casefold() == "NORTH ".strip().casefold())`, out: "'  north' -> 'North'\n'SOUTH ' -> 'South'\n'west   region' -> 'West Region'\n' new  delhi ' -> 'New Delhi'\nTrue",
          tip: '<code>repr()</code> shows the quotes, so you can <b>see</b> spaces at the ends. Print with <code>repr</code> whenever text “looks the same” but does not match.' },
        { h: 'Numbers stored as text', p: '<code>float("1,234.50")</code> fails: Python does not know the comma. Remove commas and currency signs first. An empty cell or <code>"N/A"</code> becomes <code>None</code> — <b>not 0</b>, because “we don’t know” is different from “zero sales”. Anything else that fails is a real problem: catch it and look at the row.',
          code: R`
def to_number(text):
    s = text.strip().replace(",", "").replace("$", "")
    if s in ("", "N/A", "-"):
        return None                  # empty means "we don't know", not 0
    return float(s)

for raw in ["1,234.50", "$310", " 95 ", "", "N/A", "12 kg"]:
    try:
        print(repr(raw), "->", to_number(raw))
    except ValueError:
        print(repr(raw), "-> ⚠️ not a number, check this row")`, out: "'1,234.50' -> 1234.5\n'$310' -> 310.0\n' 95 ' -> 95.0\n'' -> None\n'N/A' -> None\n'12 kg' -> ⚠️ not a number, check this row" },
        { h: 'Playground: switch each step on and off', p: 'This is a real messy export with 6 rows. Switch the cleaning steps on and off and watch the rows, the row count and the <b>total</b>. Try “remove duplicates” with and without cleaning dates — the duplicate is only found when both rows are cleaned the same way. All 32 combinations were checked in real Python.',
          widget: 'cleanpipe' },
        { h: 'Dates in several formats', p: 'One export can mix <code>2026-03-02</code>, <code>02/03/2026</code> and <code>3 Mar 2026</code>. List the formats <b>your</b> export really uses and try them one by one with <code>datetime.strptime</code>. If none fits, raise an error with the value in it — never guess quietly.',
          code: R`
from datetime import datetime

FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%d %b %Y")   # the formats THIS export uses

def parse_date(text):
    for fmt in FORMATS:
        try:
            return datetime.strptime(text.strip(), fmt).date()
        except ValueError:
            pass                     # not this format, try the next one
    raise ValueError(f"unknown date: {text!r}")

for raw in ["2026-03-02", "02/03/2026", "3 Mar 2026", " 2026-03-04 "]:
    print(f"{raw!r:14} -> {parse_date(raw)}")

try:
    parse_date("March 3rd")
except ValueError as e:
    print(e)`, out: "'2026-03-02'   -> 2026-03-02\n'02/03/2026'   -> 2026-03-02\n'3 Mar 2026'   -> 2026-03-03\n' 2026-03-04 ' -> 2026-03-04\nunknown date: 'March 3rd'",
          tip: '<code>02/03/2026</code> is 2 March in India and the UK but February 3 in the USA. Ask where the export comes from and put <b>only</b> its format in the list — never both <code>%d/%m/%Y</code> and <code>%m/%d/%Y</code>.' },
        { h: 'Remove duplicates (after cleaning)', p: 'Keep a <code>set</code> of rows you have already seen. A tuple can go in a set; a list or dict cannot. The first copy wins and the order stays the same. Do it <b>after</b> cleaning, or <code>(" north", "1,200.50")</code> and <code>("North", "1200.50")</code> look different.',
          code: R`
rows = [
    ("North", 1200.5),
    ("South", 310.0),
    ("North", 1200.5),     # the same sale, exported twice
    ("West", 95.0),
]

seen = set()
unique = []
for row in rows:
    if row in seen:
        continue             # already have it
    seen.add(row)
    unique.append(row)       # the first copy wins, the order stays

print(unique)
print(f"removed {len(rows) - len(unique)} duplicate(s)")`, out: "[('North', 1200.5), ('South', 310.0), ('West', 95.0)]\nremoved 1 duplicate(s)" },
        { h: 'Put it together — and report what you dropped', p: 'One loop: clean each field, skip bad rows, and <b>count why</b> each row was skipped. The last line of your report should say “kept 2 of 5 rows” and why — then nobody is surprised that the total is smaller than the export.',
          code: R`
raw = [
    {"name": " asha ", "amount": "1,200.50"},
    {"name": "RAVI", "amount": "N/A"},
    {"name": "", "amount": ""},
    {"name": "Asha", "amount": "1200.50"},
    {"name": "Meena", "amount": "12 kg"},
]

clean, report = [], {"empty": 0, "duplicate": 0, "bad number": 0}
seen = set()
for row in raw:
    name = " ".join(row["name"].split()).title()
    text = row["amount"].replace(",", "").strip()
    if not name and not text:
        report["empty"] += 1
        continue
    try:
        amount = float(text) if text not in ("", "N/A") else None
    except ValueError:
        report["bad number"] += 1
        continue
    if (name, amount) in seen:
        report["duplicate"] += 1
        continue
    seen.add((name, amount))
    clean.append((name, amount))

print(clean)
print(f"kept {len(clean)} of {len(raw)} rows:", report)`, out: "[('Asha', 1200.5), ('Ravi', None)]\nkept 2 of 5 rows: {'empty': 1, 'duplicate': 1, 'bad number': 1}",
          tip: 'Never overwrite the raw file. Read <code>export.csv</code>, write <code>export_clean.csv</code>, and log the report line — then you can always check what the script did.' },
      ],
      gotchas: [
        '<code>float("1,234.50")</code> raises <code>ValueError: could not convert string to float: \'1,234.50\'</code>. Remove the commas first.',
        'An empty cell is <code>None</code>, not 0. Turning it into 0 makes averages wrong and hides missing data.',
        '<code>.title()</code> is not perfect: <code>"mcdonald\'s".title()</code> gives <code>Mcdonald\'S</code> and <code>"iPhone"</code> becomes <code>Iphone</code>. For names and brands, keep a small dict of fixes.',
        'Remove duplicates <b>after</b> cleaning, not before — two copies of a row often differ only in spaces, case or date format.',
        '<code>02/03/2026</code> is ambiguous (2 March or February 3). Use only the format your export really uses.',
        'Never change the raw file. Write a new cleaned file, and count every row you drop.',
      ],
      tryit: [
        { task: 'Extend <code>to_number</code> so that <code>"₹1,200"</code> gives <code>1200.0</code> and the accounting style <code>"(50.00)"</code> gives <code>-50.0</code>. Print the result for <code>["₹1,200", "(50.00)", "75", "N/A"]</code>.', hint: 'Remove <code>"₹"</code> like <code>"$"</code>. If the text starts with <code>"("</code> and ends with <code>")"</code>, strip them and return the negative number.',
          sol: R`def to_number(text):
    s = text.strip().replace(",", "").replace("$", "").replace("₹", "")
    if s in ("", "N/A", "-"):
        return None
    if s.startswith("(") and s.endswith(")"):
        return -float(s[1:-1])
    return float(s)

print([to_number(x) for x in ["₹1,200", "(50.00)", "75", "N/A"]])` },
        { task: 'A mailing list has <code>[" Asha@Example.com", "ravi@example.com ", "asha@example.com", "", "RAVI@example.com"]</code>. Clean it (no spaces, lower case), drop empty ones, remove duplicates (keep the first, keep the order) and print the list and how many were removed.', hint: 'Email addresses are compared in lower case: <code>e.strip().lower()</code>. Then the <code>seen</code> set pattern.',
          sol: R`emails = [" Asha@Example.com", "ravi@example.com ", "asha@example.com", "", "RAVI@example.com"]

seen, clean = set(), []
for e in emails:
    e = e.strip().lower()
    if not e or e in seen:
        continue
    seen.add(e)
    clean.append(e)

print(clean)
print(len(emails) - len(clean), "removed")` },
      ],
      quiz: [
        { q: 'What does <code>" ".join("  west   region ".split())</code> give?', opts: ['<code>"west region"</code>', '<code>"  west   region "</code>', '<code>"westregion"</code>', '<code>["west", "region"]</code>'], a: 0, why: '<code>split()</code> with no argument drops every run of spaces; <code>" ".join</code> puts back exactly one space between the words.' },
        { q: 'A cell says <code>N/A</code>. What should your clean value be?', opts: ['<code>None</code> — we don’t know the value', '<code>0</code>', '<code>"N/A"</code>, kept as text in the number column', 'Delete the whole file'], a: 0, why: 'Zero is a real value (“no sales”). Unknown is different: <code>None</code> keeps it out of totals and averages, and you can count how many are missing.' },
        { q: 'When should you remove duplicate rows?', opts: ['After cleaning the fields', 'Before cleaning', 'Never', 'Only in Excel'], a: 0, why: 'Copies often differ in spaces, case or date format. Only after cleaning do they become equal, so only then the <code>seen</code> set catches them.' },
        { q: 'Why can a row tuple go into a <code>set</code> but a row list cannot?', opts: ['Tuples cannot change (they are hashable); lists can', 'Lists are too long', 'Sets only hold numbers', 'Tuples are faster to type'], a: 0, why: 'A set needs values that never change, so it can find them by hash. Use tuples (or frozen values) as keys for duplicates.' },
        { q: '<code>float("1,234.50")</code> — what happens?', opts: ['<code>ValueError</code>: Python does not understand the comma', 'It gives 1234.5', 'It gives 1.0', 'It gives 1234'], a: 0, why: 'Remove the thousands separator first: <code>float("1,234.50".replace(",", ""))</code>.' },
      ],
      keywords: ['clean', 'cleaning', 'messy', 'data', 'strip', 'split', 'title', 'casefold', 'float', 'ValueError', 'None', 'N/A', 'empty', 'missing', 'duplicate', 'dedupe', 'set', 'strptime', 'date format', 'normalize', 'report'],
      docs: [['str methods', 'https://docs.python.org/3/library/stdtypes.html#string-methods'], ['datetime.strptime formats', 'https://docs.python.org/3/library/datetime.html#format-codes'], ['csv module', 'https://docs.python.org/3/library/csv.html']],
      related: ['csv-reports', 'strings', 'datetime', 'sets', 'excel'],
    },
  ]);
})(window.SD);
