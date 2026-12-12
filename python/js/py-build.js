// Guided projects: build a real script step by step. Each step has a starter (with a TODO), checks that run
// against YOUR code in the browser, a hint and a solution. Step N starts from the finished code of steps 1..N-1.
(function (SD) {
  'use strict';
  const { h } = SD;
  const R = SD.pyR;

  // ------------------------------------------------------------------
  // Project data. code(step) = base + done[1..n-1] + todo[n] + demo[n]; solution = base + done[1..n] + demo[n]
  // checks: [label, python] — one expression, or several lines ending in `return ...`.
  // ------------------------------------------------------------------
  SD.pyBuilds = [
    {
      id: 'expenses', e: '🧾', title: 'Expense tracker', level: 1,
      intro: 'Turn lines like <code>2026-03-04,food,12.50</code> into totals per category and per month, save them to CSV, and print a neat report.',
      skills: ['strings', 'dicts', 'functions', 'exceptions', 'csv'], lessons: ['strings', 'dicts', 'functions', 'exceptions', 'csv-reports'], stage: 'funcs',
      base: R`
LINES = [
    "2026-03-04,food,12.50",
    "2026-03-05,travel,30",
    "2026-03-09,food,7.25",
    "2026-04-01,rent,900",
    "2026-04-02,food,20",
]
`,
      steps: [
        { t: 'Parse one line', task: 'Write <code>parse_line(line)</code>: split on commas, strip spaces, and return a dict with <code>date</code>, <code>category</code> and <code>amount</code> (a <b>float</b>).',
          todo: R`
def parse_line(line):
    """'2026-03-04,food,12.50' → {'date': '2026-03-04', 'category': 'food', 'amount': 12.5}"""
    # TODO: split the line on "," and build the dict. amount must be a float.
    pass
`,
          done: R`
def parse_line(line):
    """'2026-03-04,food,12.50' → {'date': '2026-03-04', 'category': 'food', 'amount': 12.5}"""
    date, category, amount = [part.strip() for part in line.split(",")]
    return {"date": date, "category": category, "amount": float(amount)}
`,
          demo: '\nprint(parse_line(LINES[0]))\n',
          checks: [
            ['returns a dict', 'isinstance(parse_line("2026-03-04,food,12.50"), dict)'],
            ['amount is the float 12.5', 'parse_line("2026-03-04,food,12.50")["amount"] == 12.5'],
            ['date and category are right', 'parse_line("2026-01-31,rent,900") == {"date": "2026-01-31", "category": "rent", "amount": 900.0}'],
            ['spaces around values are removed', 'parse_line(" 2026-03-04 , food , 3 ")["category"] == "food"'],
          ],
          hint: '<code>[p.strip() for p in line.split(",")]</code> gives three strings. Unpack them: <code>date, category, amount = ...</code>' },
        { t: 'Refuse bad data', task: 'Write <code>add_expense(expenses, line)</code>: parse the line, raise <code>ValueError</code> if the amount is 0 or less, otherwise append it to the list.',
          todo: R`
def add_expense(expenses, line):
    # TODO: parse the line; amount <= 0 → raise ValueError; else append to expenses
    pass
`,
          done: R`
def add_expense(expenses, line):
    item = parse_line(line)
    if item["amount"] <= 0:
        raise ValueError(f"amount must be positive, got {item['amount']}")
    expenses.append(item)
`,
          demo: '\nexpenses = []\nfor line in LINES:\n    add_expense(expenses, line)\nprint(len(expenses), "expenses")\n',
          checks: [
            ['adds one expense to the list', 'e = []\nadd_expense(e, "2026-03-04,food,12.50")\nreturn len(e) == 1 and e[0]["amount"] == 12.5'],
            ['refuses 0 and negative amounts', 'raises(lambda: add_expense([], "2026-03-04,food,0"), ValueError) and raises(lambda: add_expense([], "2026-03-04,food,-5"), ValueError)'],
            ['a refused line is not added', 'e = []\ntry:\n    add_expense(e, "2026-03-04,food,-1")\nexcept ValueError:\n    pass\nreturn e == []'],
            ['text instead of a number also raises ValueError', 'raises(lambda: add_expense([], "2026-03-04,food,lots"), ValueError)'],
          ],
          hint: 'Call <code>parse_line</code> first. Then <code>if item["amount"] &lt;= 0: raise ValueError("...")</code>. Only then <code>expenses.append(item)</code>.' },
        { t: 'Totals per category', task: 'Write <code>totals_by_category(expenses)</code> → a dict like <code>{"food": 39.75, …}</code>. Round each total to 2 decimals.',
          todo: R`
def totals_by_category(expenses):
    # TODO: add up amount per category; round to 2 decimals
    pass
`,
          done: R`
def totals_by_category(expenses):
    totals = {}
    for e in expenses:
        totals[e["category"]] = totals.get(e["category"], 0) + e["amount"]
    return {cat: round(total, 2) for cat, total in totals.items()}
`,
          demo: '\nexpenses = []\nfor line in LINES:\n    add_expense(expenses, line)\nprint(totals_by_category(expenses))\n',
          checks: [
            ['totals for the sample data', 'e = []\nfor line in LINES:\n    add_expense(e, line)\nreturn totals_by_category(e) == {"food": 39.75, "travel": 30.0, "rent": 900.0}'],
            ['an empty list gives an empty dict', 'totals_by_category([]) == {}'],
            ['rounds to 2 decimals', 'e = []\nfor line in ["2026-01-01,x,0.1", "2026-01-02,x,0.2"]:\n    add_expense(e, line)\nreturn totals_by_category(e) == {"x": 0.3}'],
          ],
          hint: '<code>totals.get(key, 0) + amount</code> — or <code>collections.defaultdict(float)</code>. Round at the end, not on every addition.' },
        { t: 'Totals per month', task: 'Write <code>totals_by_month(expenses)</code> → <code>{"2026-03": 49.75, "2026-04": 920.0}</code>. The month is the first 7 characters of the date.',
          todo: R`
def totals_by_month(expenses):
    # TODO: like totals_by_category, but the key is the month: date[:7]
    pass
`,
          done: R`
def totals_by_month(expenses):
    totals = {}
    for e in expenses:
        month = e["date"][:7]
        totals[month] = totals.get(month, 0) + e["amount"]
    return {m: round(t, 2) for m, t in sorted(totals.items())}
`,
          demo: '\nexpenses = []\nfor line in LINES:\n    add_expense(expenses, line)\nprint(totals_by_month(expenses))\n',
          checks: [
            ['totals for the sample data', 'e = []\nfor line in LINES:\n    add_expense(e, line)\nreturn totals_by_month(e) == {"2026-03": 49.75, "2026-04": 920.0}'],
            ['months come out in date order', 'e = []\nfor line in ["2026-05-01,a,1", "2026-02-01,a,1"]:\n    add_expense(e, line)\nreturn list(totals_by_month(e)) == ["2026-02", "2026-05"]'],
          ],
          hint: '<code>"2026-03-04"[:7]</code> is <code>"2026-03"</code>. Use <code>sorted(totals.items())</code> to put the months in order.' },
        { t: 'Save and load CSV', task: 'Write <code>save(expenses, path)</code> (a CSV with the header <code>date,category,amount</code>) and <code>load(path)</code>, which returns the same list of dicts — with float amounts.',
          todo: R`
import csv

def save(expenses, path):
    # TODO: csv.DictWriter with fieldnames ["date", "category", "amount"]
    pass

def load(path):
    # TODO: csv.DictReader; turn amount back into a float
    pass
`,
          done: R`
import csv

def save(expenses, path):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["date", "category", "amount"])
        w.writeheader()
        w.writerows(expenses)

def load(path):
    with open(path, newline="", encoding="utf-8") as f:
        return [{**row, "amount": float(row["amount"])} for row in csv.DictReader(f)]
`,
          demo: '\nexpenses = []\nfor line in LINES:\n    add_expense(expenses, line)\nsave(expenses, "expenses.csv")\nprint(open("expenses.csv", encoding="utf-8").read(), end="")\n',
          checks: [
            ['the file starts with the header line', 'e = []\nadd_expense(e, LINES[0])\nsave(e, "check.csv")\nreturn open("check.csv", encoding="utf-8").readline().strip() == "date,category,amount"'],
            ['load(save(x)) gives back x', 'e = []\nfor line in LINES:\n    add_expense(e, line)\nsave(e, "check.csv")\nreturn load("check.csv") == e'],
            ['loaded amounts are floats', 'e = []\nadd_expense(e, LINES[1])\nsave(e, "check.csv")\nreturn isinstance(load("check.csv")[0]["amount"], float)'],
          ],
          hint: 'Open with <code>newline=""</code>. <code>DictWriter.writerows(list_of_dicts)</code> writes all rows. In <code>load</code>, every value comes back as a string.' },
        { t: 'Print the report', task: 'Write <code>report(expenses)</code> that <b>returns</b> a string: one line per category, biggest first, as <code>f"{name:&lt;10}{amount:&gt;10.2f}"</code>, then a <code>TOTAL</code> line in the same format.',
          todo: R`
def report(expenses):
    # TODO: lines sorted by total (biggest first), then a TOTAL line; join with "\n"
    pass
`,
          done: R`
def report(expenses):
    totals = totals_by_category(expenses)
    rows = sorted(totals.items(), key=lambda kv: kv[1], reverse=True)
    lines = [f"{name:<10}{amount:>10.2f}" for name, amount in rows]
    lines.append(f"{'TOTAL':<10}{sum(totals.values()):>10.2f}")
    return "\n".join(lines)
`,
          demo: '\nexpenses = []\nfor line in LINES:\n    add_expense(expenses, line)\nprint(report(expenses))\n',
          checks: [
            ['the exact report for the sample data', 'e = []\nfor line in LINES:\n    add_expense(e, line)\nreturn report(e) == "rent          900.00\\nfood           39.75\\ntravel         30.00\\nTOTAL         969.75"'],
            ['returns a string (does not just print)', 'e = []\nadd_expense(e, LINES[0])\nreturn isinstance(report(e), str)'],
          ],
          hint: '<code>sorted(totals.items(), key=lambda kv: kv[1], reverse=True)</code>. Build a list of lines, then <code>"\\n".join(lines)</code>.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'logs', e: '📊', title: 'Web log analyser', level: 2,
      intro: 'Read a web server log, skip broken lines, and answer the questions an on-call engineer asks: how many requests, which status codes, how many errors, which pages are slow?',
      skills: ['regex', 'Counter', 'sorting', 'f-strings'], lessons: ['strings', 'dicts', 'comprehensions', 'func-values', 'regex'], stage: 'pro',
      base: R`
import re
from collections import Counter

LOG = """\
10.0.0.1 [12/Dec/2026:10:00:01] "GET /home HTTP/1.1" 200 0.120
10.0.0.2 [12/Dec/2026:10:00:02] "GET /api/orders HTTP/1.1" 200 0.480
10.0.0.1 [12/Dec/2026:10:00:03] "POST /api/orders HTTP/1.1" 201 0.910
10.0.0.3 [12/Dec/2026:10:00:05] "GET /missing HTTP/1.1" 404 0.010
10.0.0.2 [12/Dec/2026:10:00:07] "GET /api/orders HTTP/1.1" 500 2.300
10.0.0.4 [12/Dec/2026:10:00:08] "GET /home HTTP/1.1" 200 0.080
this line is broken
10.0.0.1 [12/Dec/2026:10:00:09] "GET /api/orders HTTP/1.1" 200 0.510
"""

# ip, [time], "METHOD path protocol", status, seconds
PATTERN = re.compile(r'(\S+) \[(.*?)\] "(\S+) (\S+) [^"]*" (\d{3}) ([\d.]+)')
`,
      steps: [
        { t: 'Parse one line', task: 'Write <code>parse_line(line)</code>: use <code>PATTERN.match(line)</code>. Return <code>None</code> if it does not match; otherwise a dict with <code>ip, method, path, status</code> (int) and <code>secs</code> (float).',
          todo: R`
def parse_line(line):
    m = PATTERN.match(line)
    # TODO: None if no match; else build the dict from m.group(1) ... m.group(6)
    pass
`,
          done: R`
def parse_line(line):
    m = PATTERN.match(line)
    if not m:
        return None
    ip, _time, method, path, status, secs = m.groups()
    return {"ip": ip, "method": method, "path": path, "status": int(status), "secs": float(secs)}
`,
          demo: '\nprint(parse_line(LOG.splitlines()[0]))\n',
          checks: [
            ['parses the first line', 'parse_line(LOG.splitlines()[0]) == {"ip": "10.0.0.1", "method": "GET", "path": "/home", "status": 200, "secs": 0.12}'],
            ['status is an int, secs a float', 'r = parse_line(LOG.splitlines()[2])\nreturn r["status"] == 201 and r["secs"] == 0.91'],
            ['a broken line gives None', 'parse_line("this line is broken") is None'],
          ],
          hint: '<code>m.groups()</code> returns all 6 groups as a tuple of strings: unpack them, then convert two of them.' },
        { t: 'All lines, status counts', task: 'Write <code>parse_all(text)</code> (a list of dicts, broken lines skipped) and <code>status_counts(rows)</code> → a <code>Counter</code> of status codes.',
          todo: R`
def parse_all(text):
    # TODO: parse every line of text, keep only the ones that are not None
    pass

def status_counts(rows):
    # TODO: Counter of row["status"]
    pass
`,
          done: R`
def parse_all(text):
    rows = [parse_line(line) for line in text.splitlines()]
    return [r for r in rows if r is not None]

def status_counts(rows):
    return Counter(r["status"] for r in rows)
`,
          demo: '\nrows = parse_all(LOG)\nprint(len(rows), "requests")\nprint(status_counts(rows))\n',
          checks: [
            ['7 good rows (the broken line is skipped)', 'len(parse_all(LOG)) == 7'],
            ['status counts', 'status_counts(parse_all(LOG)) == {200: 4, 201: 1, 404: 1, 500: 1}'],
            ['works on an empty log', 'parse_all("") == [] and status_counts([]) == {}'],
          ],
          hint: 'A comprehension with a filter: <code>[r for r in rows if r is not None]</code>. <code>Counter(...)</code> accepts a generator.' },
        { t: 'Error rate', task: 'Write <code>error_rate(rows)</code>: the percent of requests with status 500 or more, rounded to 1 decimal. Return <code>0.0</code> for no rows (no division by zero!).',
          todo: R`
def error_rate(rows):
    # TODO: 100 * (number of rows with status >= 500) / len(rows), rounded to 1 decimal
    pass
`,
          done: R`
def error_rate(rows):
    if not rows:
        return 0.0
    errors = sum(1 for r in rows if r["status"] >= 500)
    return round(100 * errors / len(rows), 1)
`,
          demo: '\nprint(error_rate(parse_all(LOG)), "% errors")\n',
          checks: [
            ['14.3 for the sample log', 'error_rate(parse_all(LOG)) == 14.3'],
            ['0.0 for an empty list', 'error_rate([]) == 0.0'],
            ['404 is not a server error', 'error_rate([{"status": 404}]) == 0.0 and error_rate([{"status": 503}]) == 100.0'],
          ],
          hint: '<code>sum(1 for r in rows if ...)</code> counts matching rows. Check <code>if not rows</code> first.' },
        { t: 'Slowest pages', task: 'Write <code>slowest_paths(rows, n=2)</code>: the <code>n</code> paths with the highest <b>average</b> time, as <code>(path, avg)</code> tuples, avg rounded to 3 decimals, slowest first.',
          todo: R`
def slowest_paths(rows, n=2):
    # TODO: group secs by path, average each group, sort by average (desc), take n
    pass
`,
          done: R`
def slowest_paths(rows, n=2):
    times = {}
    for r in rows:
        times.setdefault(r["path"], []).append(r["secs"])
    averages = [(path, round(sum(t) / len(t), 3)) for path, t in times.items()]
    return sorted(averages, key=lambda pa: pa[1], reverse=True)[:n]
`,
          demo: '\nprint(slowest_paths(parse_all(LOG)))\n',
          checks: [
            ['top 2 for the sample log', 'slowest_paths(parse_all(LOG)) == [("/api/orders", 1.05), ("/home", 0.1)]'],
            ['n=1 gives one path', 'slowest_paths(parse_all(LOG), n=1) == [("/api/orders", 1.05)]'],
            ['n bigger than the number of paths is fine', 'len(slowest_paths(parse_all(LOG), n=10)) == 3'],
          ],
          hint: 'Collect <code>{path: [secs, ...]}</code> with <code>setdefault(path, []).append(...)</code>, then average each list.' },
        { t: 'The on-call summary', task: 'Write <code>summary(rows)</code> that returns these 4 lines exactly (status codes in number order):<br><code>requests: 7</code><br><code>errors (5xx): 14.3%</code><br><code>status: 200×4 201×1 404×1 500×1</code><br><code>slowest: /api/orders 1.05s, /home 0.1s</code>',
          todo: R`
def summary(rows):
    # TODO: use status_counts, error_rate and slowest_paths; return the 4 lines joined with "\n"
    pass
`,
          done: R`
def summary(rows):
    counts = status_counts(rows)
    status = " ".join(f"{code}×{n}" for code, n in sorted(counts.items()))
    slow = ", ".join(f"{path} {avg}s" for path, avg in slowest_paths(rows))
    return "\n".join([
        f"requests: {len(rows)}",
        f"errors (5xx): {error_rate(rows)}%",
        f"status: {status}",
        f"slowest: {slow}",
    ])
`,
          demo: '\nprint(summary(parse_all(LOG)))\n',
          checks: [
            ['the exact summary', 'summary(parse_all(LOG)) == "requests: 7\\nerrors (5xx): 14.3%\\nstatus: 200×4 201×1 404×1 500×1\\nslowest: /api/orders 1.05s, /home 0.1s"'],
          ],
          hint: '<code>sorted(counts.items())</code> sorts by status code. Build each part with <code>" ".join(...)</code> and an f-string.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'organiser', e: '📂', title: 'Downloads folder organiser', level: 2,
      intro: 'Sort a messy folder into <code>images/</code>, <code>documents/</code>, <code>archives/</code> and <code>other/</code> — with a <b>dry run</b> that only shows the plan, and a command line.',
      skills: ['pathlib', 'dicts', 'argparse', 'safety'], lessons: ['files', 'dicts', 'cli', 'exceptions'], stage: 'work',
      base: R`
from pathlib import Path
import shutil

KINDS = {
    "images": {".jpg", ".jpeg", ".png", ".gif"},
    "documents": {".pdf", ".docx", ".txt", ".xlsx"},
    "archives": {".zip", ".gz", ".tar"},
}

def make_demo(root):
    """Create a messy demo folder (deletes an old one first)."""
    root = Path(root)
    shutil.rmtree(root, ignore_errors=True)
    root.mkdir(parents=True)
    for name in ["Holiday.JPG", "invoice-2026.pdf", "notes.txt", "backup.tar.gz", "setup.exe", "cat.png"]:
        (root / name).write_text("demo")
    (root / "old-stuff").mkdir()
    return root
`,
      steps: [
        { t: 'Which folder?', task: 'Write <code>category_for(name)</code>: look at the file’s <b>suffix</b> (lower-case) and return the matching key of <code>KINDS</code>, or <code>"other"</code>.',
          todo: R`
def category_for(name):
    suffix = Path(name).suffix.lower()
    # TODO: return the KINDS key whose set contains suffix, else "other"
    pass
`,
          done: R`
def category_for(name):
    suffix = Path(name).suffix.lower()
    for kind, suffixes in KINDS.items():
        if suffix in suffixes:
            return kind
    return "other"
`,
          demo: '\nfor name in ["Holiday.JPG", "notes.txt", "backup.tar.gz", "README"]:\n    print(name, "→", category_for(name))\n',
          checks: [
            ['Holiday.JPG → images (case does not matter)', 'category_for("Holiday.JPG") == "images"'],
            ['notes.txt → documents', 'category_for("notes.txt") == "documents"'],
            ['backup.tar.gz → archives', 'category_for("backup.tar.gz") == "archives"'],
            ['README and setup.exe → other', 'category_for("README") == "other" and category_for("setup.exe") == "other"'],
          ],
          hint: 'Loop over <code>KINDS.items()</code>; <code>if suffix in suffixes: return kind</code>. After the loop, <code>return "other"</code>.' },
        { t: 'Make a plan', task: 'Write <code>plan_moves(folder)</code>: for every <b>file</b> (not sub-folder) directly in <code>folder</code>, sorted by name, return <code>(file_name, "category/file_name")</code>.',
          todo: R`
def plan_moves(folder):
    # TODO: for p in sorted(Path(folder).iterdir()): skip folders; build (name, f"{category}/{name}")
    pass
`,
          done: R`
def plan_moves(folder):
    moves = []
    for p in sorted(Path(folder).iterdir()):
        if p.is_file():
            moves.append((p.name, f"{category_for(p.name)}/{p.name}"))
    return moves
`,
          demo: '\nfor move in plan_moves(make_demo("downloads")):\n    print(move)\n',
          checks: [
            ['6 files planned, the sub-folder skipped', 'len(plan_moves(make_demo("chk"))) == 6'],
            ['sorted by name', '[m[0] for m in plan_moves(make_demo("chk"))] == sorted(["Holiday.JPG", "invoice-2026.pdf", "notes.txt", "backup.tar.gz", "setup.exe", "cat.png"])'],
            ['right targets', 'dict(plan_moves(make_demo("chk")))["cat.png"] == "images/cat.png" and dict(plan_moves(make_demo("chk")))["setup.exe"] == "other/setup.exe"'],
          ],
          hint: '<code>Path(folder).iterdir()</code> lists everything; <code>p.is_file()</code> filters out folders. Wrap it in <code>sorted(...)</code>.' },
        { t: 'Dry run first', task: 'Write <code>organise(folder, dry_run=True)</code>: return a list of lines like <code>"cat.png → images/cat.png"</code>. Only if <code>dry_run</code> is False, really move the files (create the category folders as needed).',
          todo: R`
def organise(folder, dry_run=True):
    lines = []
    for name, target in plan_moves(folder):
        lines.append(f"{name} → {target}")
        # TODO: if not dry_run: make the target's folder (mkdir) and move the file (rename)
    return lines
`,
          done: R`
def organise(folder, dry_run=True):
    folder = Path(folder)
    lines = []
    for name, target in plan_moves(folder):
        lines.append(f"{name} → {target}")
        if not dry_run:
            dest = folder / target
            dest.parent.mkdir(exist_ok=True)
            (folder / name).rename(dest)
    return lines
`,
          demo: '\nroot = make_demo("downloads")\nprint("\\n".join(organise(root)))\nprint("still messy:", len(list(root.iterdir())), "items")\n',
          checks: [
            ['a dry run returns 6 lines', 'len(organise(make_demo("chk"))) == 6'],
            ['a dry run moves nothing', 'root = make_demo("chk")\norganise(root)\nreturn (root / "cat.png").exists() and not (root / "images").exists()'],
            ['dry_run=False really moves the files', 'root = make_demo("chk")\norganise(root, dry_run=False)\nreturn (root / "images" / "cat.png").exists() and (root / "other" / "setup.exe").exists() and not (root / "cat.png").exists()'],
            ['running it again is safe (nothing left to move)', 'root = make_demo("chk")\norganise(root, dry_run=False)\nreturn organise(root, dry_run=False) == []'],
          ],
          hint: '<code>dest.parent.mkdir(exist_ok=True)</code> creates <code>images/</code> once. <code>Path.rename(new_path)</code> moves a file.' },
        { t: 'A command line', task: 'Write <code>main(argv=None)</code> with argparse: a <code>folder</code> argument and an <code>--apply</code> flag. Print the plan lines; without <code>--apply</code> also print <code>(dry run: add --apply to move files)</code>. Return 0 — or print an error to stderr and return 1 if the folder does not exist.',
          todo: R`
import argparse, sys

def main(argv=None):
    p = argparse.ArgumentParser(prog="organise")
    # TODO: add "folder" and "--apply" (store_true); parse argv
    # TODO: folder missing → print to sys.stderr, return 1
    # TODO: print each line of organise(...); print the dry-run note; return 0
    pass
`,
          done: R`
import argparse, sys

def main(argv=None):
    p = argparse.ArgumentParser(prog="organise")
    p.add_argument("folder")
    p.add_argument("--apply", action="store_true", help="really move the files")
    args = p.parse_args(argv)
    folder = Path(args.folder)
    if not folder.is_dir():
        print(f"error: {folder} is not a folder", file=sys.stderr)
        return 1
    for line in organise(folder, dry_run=not args.apply):
        print(line)
    if not args.apply:
        print("(dry run: add --apply to move files)")
    return 0
`,
          demo: '\nmake_demo("downloads")\nprint("exit code:", main(["downloads"]))\n',
          checks: [
            ['a missing folder returns 1', 'main(["no-such-folder"]) == 1'],
            ['dry run returns 0 and moves nothing', 'root = make_demo("chk")\nreturn main([str(root)]) == 0 and (root / "cat.png").exists()'],
            ['--apply moves the files', 'root = make_demo("chk")\nmain([str(root), "--apply"])\nreturn (root / "archives" / "backup.tar.gz").exists()'],
          ],
          hint: '<code>p.add_argument("--apply", action="store_true")</code>. Pass <code>dry_run=not args.apply</code> to <code>organise</code>.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'invoices', e: '💸', title: 'Invoice reminder', level: 2,
      intro: 'Read a list of invoices, find the ones that are late, write a polite (or not so polite) reminder for each, and show who owes the most — the kind of script finance teams run every morning.',
      skills: ['datetime', 'csv', 'sorting', 'f-strings'], lessons: ['datetime', 'csv-reports', 'func-values', 'strings'], stage: 'work',
      base: R`
import csv, io
from datetime import date, timedelta

TODAY = date(2026, 3, 4)          # fixed, so the checks always give the same answer

DATA = """id,client,amount,issued,terms,paid
INV-001,Asha Traders,1200.00,2026-01-10,30,yes
INV-002,Ben & Co,450.50,2026-01-20,14,no
INV-003,Chen Ltd,980.00,2026-02-01,30,no
INV-004,Dana Studio,300.00,2026-02-20,30,no
INV-005,Ben & Co,75.25,2026-03-01,7,no
"""
`,
      steps: [
        { t: 'Load the invoices', task: 'Write <code>load_invoices(text)</code>: read the CSV text and return a list of dicts. Convert the types: <code>amount</code> → float, <code>issued</code> → <code>date</code>, <code>terms</code> → int (days to pay), <code>paid</code> → True/False.',
          todo: R`
def load_invoices(text):
    invoices = []
    for row in csv.DictReader(io.StringIO(text)):
        # TODO: convert amount, issued, terms and paid, then append the row
        pass
    return invoices
`,
          done: R`
def load_invoices(text):
    invoices = []
    for row in csv.DictReader(io.StringIO(text)):
        row["amount"] = float(row["amount"])
        row["issued"] = date.fromisoformat(row["issued"])
        row["terms"] = int(row["terms"])
        row["paid"] = row["paid"] == "yes"
        invoices.append(row)
    return invoices
`,
          demo: '\ninvoices = load_invoices(DATA)\nprint(len(invoices), "invoices")\nprint(invoices[1])\n',
          checks: [
            ['5 invoices', 'len(load_invoices(DATA)) == 5'],
            ['amount is a float, terms an int', 'inv = load_invoices(DATA)[1]\nreturn inv["amount"] == 450.5 and inv["terms"] == 14'],
            ['issued is a real date', 'load_invoices(DATA)[1]["issued"] == date(2026, 1, 20)'],
            ['paid is True / False (not the text "no")', '[i["paid"] for i in load_invoices(DATA)] == [True, False, False, False, False]'],
          ],
          hint: '<code>date.fromisoformat("2026-01-20")</code> reads ISO dates. <code>row["paid"] == "yes"</code> is already True or False.' },
        { t: 'Due date and days late', task: 'Write <code>due_date(inv)</code> (issued + terms days) and <code>days_overdue(inv, today)</code>: how many days after the due date <code>today</code> is — but never below 0.',
          todo: R`
def due_date(inv):
    # TODO: issued date + terms days
    pass

def days_overdue(inv, today):
    # TODO: (today - due date) in days, but at least 0
    pass
`,
          done: R`
def due_date(inv):
    return inv["issued"] + timedelta(days=inv["terms"])

def days_overdue(inv, today):
    return max(0, (today - due_date(inv)).days)
`,
          demo: '\nfor inv in load_invoices(DATA):\n    print(inv["id"], "due", due_date(inv), "| late by", days_overdue(inv, TODAY), "days")\n',
          checks: [
            ['INV-002 was due on 3 Feb', 'due_date(load_invoices(DATA)[1]) == date(2026, 2, 3)'],
            ['INV-002 is 29 days late on 4 March', 'days_overdue(load_invoices(DATA)[1], TODAY) == 29'],
            ['not due yet → 0, never negative', 'days_overdue(load_invoices(DATA)[4], TODAY) == 0'],
            ['due yesterday → 1', 'days_overdue(load_invoices(DATA)[2], TODAY) == 1'],
          ],
          hint: 'Subtracting two dates gives a <code>timedelta</code>; its <code>.days</code> is a number. <code>max(0, x)</code> stops it going below zero.' },
        { t: 'Who is late?', task: 'Write <code>overdue(invoices, today)</code>: only <b>unpaid</b> invoices that are more than 0 days late, the latest first.',
          todo: R`
def overdue(invoices, today):
    # TODO: keep unpaid invoices with days_overdue > 0; sort by days_overdue, biggest first
    pass
`,
          done: R`
def overdue(invoices, today):
    late = [inv for inv in invoices if not inv["paid"] and days_overdue(inv, today) > 0]
    return sorted(late, key=lambda inv: days_overdue(inv, today), reverse=True)
`,
          demo: '\nfor inv in overdue(load_invoices(DATA), TODAY):\n    print(inv["id"], inv["client"], days_overdue(inv, TODAY), "days")\n',
          checks: [
            ['INV-002 then INV-003', '[i["id"] for i in overdue(load_invoices(DATA), TODAY)] == ["INV-002", "INV-003"]'],
            ['a paid invoice is never on the list', 'all(not i["paid"] for i in overdue(load_invoices(DATA), date(2026, 12, 31)))'],
            ['at the end of the year, 4 unpaid invoices are late', 'len(overdue(load_invoices(DATA), date(2026, 12, 31))) == 4'],
          ],
          hint: 'A comprehension with two conditions joined by <code>and</code>, then <code>sorted(..., key=lambda inv: ..., reverse=True)</code>.' },
        { t: 'Write the reminder', task: 'Write <code>reminder(inv, today)</code>. 1–7 days late: <code>Friendly reminder</code>; 8–30: <code>Second reminder</code>; more than 30: <code>Final notice</code>. Exact format:<br><code>Second reminder: invoice INV-002 for 450.50 was due on 03 Feb 2026 (29 days ago).</code><br>Use “1 day ago” (not “1 days”).',
          todo: R`
def reminder(inv, today):
    days = days_overdue(inv, today)
    # TODO: choose the level from days, then build the sentence with an f-string
    pass
`,
          done: R`
def reminder(inv, today):
    days = days_overdue(inv, today)
    level = "Friendly reminder" if days <= 7 else "Second reminder" if days <= 30 else "Final notice"
    ago = "1 day" if days == 1 else f"{days} days"
    due = due_date(inv).strftime("%d %b %Y")
    return f"{level}: invoice {inv['id']} for {inv['amount']:.2f} was due on {due} ({ago} ago)."
`,
          demo: '\nfor inv in overdue(load_invoices(DATA), TODAY):\n    print(reminder(inv, TODAY))\n',
          checks: [
            ['the 29-day reminder', 'reminder(load_invoices(DATA)[1], TODAY) == "Second reminder: invoice INV-002 for 450.50 was due on 03 Feb 2026 (29 days ago)."'],
            ['the 1-day reminder says "1 day"', 'reminder(load_invoices(DATA)[2], TODAY) == "Friendly reminder: invoice INV-003 for 980.00 was due on 03 Mar 2026 (1 day ago)."'],
            ['more than 30 days → Final notice', 'reminder(load_invoices(DATA)[1], date(2026, 3, 10)).startswith("Final notice")'],
          ],
          hint: 'Chain conditions: <code>"A" if days &lt;= 7 else "B" if days &lt;= 30 else "C"</code>. <code>strftime("%d %b %Y")</code> gives <code>03 Feb 2026</code>; <code>:.2f</code> gives two decimals.' },
        { t: 'Who owes the most?', task: 'Write <code>owed_by_client(invoices)</code>: total of <b>unpaid</b> invoices per client, as a list of <code>(client, total)</code> tuples, biggest first, totals rounded to 2 decimals.',
          todo: R`
def owed_by_client(invoices):
    # TODO: add up unpaid amounts per client, then sort the items by total (biggest first)
    pass
`,
          done: R`
def owed_by_client(invoices):
    totals = {}
    for inv in invoices:
        if not inv["paid"]:
            totals[inv["client"]] = totals.get(inv["client"], 0) + inv["amount"]
    return sorted(((c, round(t, 2)) for c, t in totals.items()), key=lambda ct: ct[1], reverse=True)
`,
          demo: '\nfor client, total in owed_by_client(load_invoices(DATA)):\n    print(f"{client:12} {total:>8.2f}")\n',
          checks: [
            ['the exact list', 'owed_by_client(load_invoices(DATA)) == [("Chen Ltd", 980.0), ("Ben & Co", 525.75), ("Dana Studio", 300.0)]'],
            ['paid invoices are not counted', '"Asha Traders" not in dict(owed_by_client(load_invoices(DATA)))'],
          ],
          hint: '<code>totals.get(client, 0) + amount</code>, only <code>if not inv["paid"]</code>. Then sort the <code>(client, total)</code> pairs by <code>[1]</code>.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'weather', e: '🌦️', title: 'Weather reporter (fake API)', level: 2,
      intro: 'Call a weather API, handle its errors, turn the JSON into a short report with advice (“Take an umbrella”), and compare cities. The API is a <b>fake</b> one that lives inside the code, so it works offline and always gives the same answers — but it behaves like the real thing: status codes, JSON text, and errors.',
      skills: ['APIs', 'JSON', 'exceptions', 'datetime'], lessons: ['apis', 'exceptions', 'dicts', 'datetime'], stage: 'work',
      base: R`
import json
from datetime import date

API = "https://api.example.com/v1"

# ---- the fake weather service (do not change this part) ----
FAKE_DATA = {
    "london": {"city": "London", "days": [
        {"date": "2026-03-04", "min": 4, "max": 11, "rain_mm": 2.5, "wind_kmh": 18},
        {"date": "2026-03-05", "min": 6, "max": 13, "rain_mm": 6.0, "wind_kmh": 42},
        {"date": "2026-03-06", "min": 7, "max": 14, "rain_mm": 0.0, "wind_kmh": 20},
        {"date": "2026-03-07", "min": 3, "max": 9, "rain_mm": 1.2, "wind_kmh": 15},
        {"date": "2026-03-08", "min": -1, "max": 6, "rain_mm": 0.0, "wind_kmh": 10}]},
    "dubai": {"city": "Dubai", "days": [
        {"date": "2026-03-04", "min": 19, "max": 28, "rain_mm": 0.0, "wind_kmh": 12},
        {"date": "2026-03-05", "min": 20, "max": 30, "rain_mm": 0.0, "wind_kmh": 15},
        {"date": "2026-03-06", "min": 21, "max": 31, "rain_mm": 0.0, "wind_kmh": 22},
        {"date": "2026-03-07", "min": 22, "max": 33, "rain_mm": 0.0, "wind_kmh": 18},
        {"date": "2026-03-08", "min": 22, "max": 35, "rain_mm": 0.0, "wind_kmh": 14}]},
    "pune": {"city": "Pune", "days": [
        {"date": "2026-03-04", "min": 17, "max": 33, "rain_mm": 0.0, "wind_kmh": 8},
        {"date": "2026-03-05", "min": 18, "max": 34, "rain_mm": 0.0, "wind_kmh": 9},
        {"date": "2026-03-06", "min": 18, "max": 35, "rain_mm": 0.0, "wind_kmh": 10},
        {"date": "2026-03-07", "min": 19, "max": 36, "rain_mm": 0.0, "wind_kmh": 12},
        {"date": "2026-03-08", "min": 20, "max": 36, "rain_mm": 7.5, "wind_kmh": 30}]},
}

class FakeResponse:
    def __init__(self, status_code, text):
        self.status_code = status_code
        self.text = text            # the body is TEXT, like a real response
    def json(self):
        return json.loads(self.text)

def fake_get(url, params=None, timeout=None):
    """Works like requests.get(), but no network: same answers every time."""
    if timeout is None:
        raise ValueError("always pass timeout=")
    city = (params or {}).get("city", "").strip().lower()
    if url != API + "/forecast":
        return FakeResponse(404, '{"error": "no such endpoint"}')
    if city == "busytown":                  # this city always makes the service fail
        return FakeResponse(503, '{"error": "service unavailable"}')
    if city not in FAKE_DATA:
        return FakeResponse(404, '{"error": "unknown city"}')
    return FakeResponse(200, json.dumps(FAKE_DATA[city]))
# ---- end of the fake service ----
`,
      steps: [
        { t: 'Call the API', task: 'Write <code>fetch_forecast(city)</code>. Call <code>fake_get(API + "/forecast", params={"city": city}, timeout=5)</code>. Status <b>200</b> → return the JSON as a dict. <b>404</b> → <code>raise LookupError(f"Unknown city: {city}")</code>. Anything else → <code>raise RuntimeError(f"Weather service error {status}")</code>.',
          todo: R`
def fetch_forecast(city):
    r = fake_get(API + "/forecast", params={"city": city}, timeout=5)
    # TODO: 200 -> return r.json(); 404 -> LookupError; other codes -> RuntimeError
    pass
`,
          done: R`
def fetch_forecast(city):
    r = fake_get(API + "/forecast", params={"city": city}, timeout=5)
    if r.status_code == 200:
        return r.json()
    if r.status_code == 404:
        raise LookupError(f"Unknown city: {city}")
    raise RuntimeError(f"Weather service error {r.status_code}")
`,
          demo: '\ndata = fetch_forecast("London")\nprint(data["city"], "-", len(data["days"]), "days")\nprint(data["days"][0])\n',
          checks: [
            ['London gives a dict with 5 days', 'd = fetch_forecast("London")\nreturn d["city"] == "London" and len(d["days"]) == 5'],
            ['you get a dict, not the JSON text', 'isinstance(fetch_forecast("dubai"), dict)'],
            ['unknown city → LookupError', 'raises(lambda: fetch_forecast("Atlantis"), LookupError)'],
            ['the message names the city', 'try:\n    fetch_forecast("Atlantis")\nexcept LookupError as e:\n    return str(e) == "Unknown city: Atlantis"\nreturn False'],
            ['service down (503) → RuntimeError', 'raises(lambda: fetch_forecast("busytown"), RuntimeError)'],
          ],
          hint: 'Check <code>r.status_code</code>. <code>r.json()</code> turns the text into a dict. After the two <code>if</code>s, anything left is an error, so just <code>raise</code>.' },
        { t: 'One line per day', task: 'Write <code>summarise_day(day)</code> for one day dict. Exact format:<br><code>Wed 04 Mar: 4 to 11 °C, rain 2.5 mm</code><br>The weekday comes from the date text — turn it into a real <code>date</code> first.',
          todo: R`
def summarise_day(day):
    d = None   # TODO: turn day["date"] into a date
    # TODO: build the line with an f-string
    pass
`,
          done: R`
def summarise_day(day):
    d = date.fromisoformat(day["date"])
    return f"{d:%a %d %b}: {day['min']} to {day['max']} °C, rain {day['rain_mm']:.1f} mm"
`,
          demo: '\nfor day in fetch_forecast("London")["days"]:\n    print(summarise_day(day))\n',
          checks: [
            ['the first London day', 'summarise_day(FAKE_DATA["london"]["days"][0]) == "Wed 04 Mar: 4 to 11 °C, rain 2.5 mm"'],
            ['rain 0 shows as 0.0', 'summarise_day(FAKE_DATA["dubai"]["days"][4]) == "Sun 08 Mar: 22 to 35 °C, rain 0.0 mm"'],
            ['a minus temperature', 'summarise_day(FAKE_DATA["london"]["days"][4]).startswith("Sun 08 Mar: -1 to 6")'],
          ],
          hint: '<code>date.fromisoformat("2026-03-04")</code>. Inside an f-string, <code>{d:%a %d %b}</code> gives <code>Wed 04 Mar</code> and <code>{x:.1f}</code> gives one decimal. Use single quotes inside: <code>day[\'min\']</code>.' },
        { t: 'Advice for the day', task: 'Write <code>advice(day)</code>: a <b>list</b> of tips, in this order. Rain 5 mm or more → <code>"Take an umbrella"</code>. Max 35 or more → <code>"Stay out of the midday sun"</code>. Wind 40 km/h or more → <code>"Windy: hold on to your hat"</code>. Min 0 or below → <code>"Frost: wear a warm coat"</code>. No tips at all → <code>["Nice day"]</code>.',
          todo: R`
def advice(day):
    tips = []
    # TODO: one if per rule (not elif: a day can need several tips)
    return tips or ["Nice day"]
`,
          done: R`
def advice(day):
    tips = []
    if day["rain_mm"] >= 5:
        tips.append("Take an umbrella")
    if day["max"] >= 35:
        tips.append("Stay out of the midday sun")
    if day["wind_kmh"] >= 40:
        tips.append("Windy: hold on to your hat")
    if day["min"] <= 0:
        tips.append("Frost: wear a warm coat")
    return tips or ["Nice day"]
`,
          demo: '\nfor day in fetch_forecast("Pune")["days"]:\n    print(day["date"], advice(day))\n',
          checks: [
            ['rain + wind on a wet, windy day', 'advice(FAKE_DATA["london"]["days"][1]) == ["Take an umbrella", "Windy: hold on to your hat"]'],
            ['exactly 35 counts as hot', 'advice(FAKE_DATA["dubai"]["days"][4]) == ["Stay out of the midday sun"]'],
            ['frost at -1', 'advice(FAKE_DATA["london"]["days"][4]) == ["Frost: wear a warm coat"]'],
            ['rain AND heat on the same day', 'advice(FAKE_DATA["pune"]["days"][4]) == ["Take an umbrella", "Stay out of the midday sun"]'],
            ['nothing special → Nice day', 'advice(FAKE_DATA["london"]["days"][0]) == ["Nice day"]'],
          ],
          hint: 'Four separate <code>if</code>s, each with <code>tips.append(...)</code>. Use <code>&gt;=</code> and <code>&lt;=</code> — “35 or more” includes 35. <code>tips or ["Nice day"]</code> returns the default when the list is empty.' },
        { t: 'The full report', task: 'Write <code>report(city)</code>: return one text with these lines (join with <code>"\\n"</code>):<br><code>Weather for London</code><br>then for each day <code>summary — tip, tip</code> (an em dash with spaces, tips joined with <code>", "</code>).<br>If the city is unknown return <code>Sorry, I do not know the city \'Atlantis\'.</code> and if the service fails return <code>The weather service is down. Try again later.</code> — <b>never crash</b>.',
          todo: R`
def report(city):
    try:
        data = fetch_forecast(city)
    except LookupError:
        pass   # TODO: return the "Sorry ..." text
    except RuntimeError:
        pass   # TODO: return the "service is down" text
    lines = [f"Weather for {data['city']}"]
    # TODO: one line per day: summary — tips
    return "\n".join(lines)
`,
          done: R`
def report(city):
    try:
        data = fetch_forecast(city)
    except LookupError:
        return f"Sorry, I do not know the city '{city}'."
    except RuntimeError:
        return "The weather service is down. Try again later."
    lines = [f"Weather for {data['city']}"]
    for day in data["days"]:
        lines.append(f"{summarise_day(day)} — {', '.join(advice(day))}")
    return "\n".join(lines)
`,
          demo: '\nprint(report("London"))\nprint()\nprint(report("Atlantis"))\nprint(report("busytown"))\n',
          checks: [
            ['6 lines for London, title first', 'lines = report("London").split("\\n")\nreturn len(lines) == 6 and lines[0] == "Weather for London"'],
            ['the windy, wet day', 'report("London").split("\\n")[2] == "Thu 05 Mar: 6 to 13 °C, rain 6.0 mm — Take an umbrella, Windy: hold on to your hat"'],
            ['the city name comes from the API (" dubai " → Dubai)', 'report(" dubai ").startswith("Weather for Dubai\\n")'],
            ['unknown city: a polite sentence, no crash', 'report("Atlantis") == "Sorry, I do not know the city \'Atlantis\'."'],
            ['service down: a polite sentence, no crash', 'report("busytown") == "The weather service is down. Try again later."'],
          ],
          hint: '<code>return</code> inside each <code>except</code>. For the day lines: <code>f"{summarise_day(day)} — {\', \'.join(advice(day))}"</code>. Copy the em dash <code>—</code> from the task.' },
        { t: 'Compare cities', task: 'Write <code>warmest(cities)</code>: for each city, the <b>average</b> of its daily <code>max</code>, rounded to 1 decimal. Return <code>(city name, average)</code> tuples, warmest first. Skip cities that fail (unknown or service down) — do not crash.',
          todo: R`
def warmest(cities):
    results = []
    for city in cities:
        # TODO: fetch (skip on LookupError / RuntimeError), average the "max" values, append (name, avg)
        pass
    return sorted(results, key=lambda pair: pair[1], reverse=True)
`,
          done: R`
def warmest(cities):
    results = []
    for city in cities:
        try:
            data = fetch_forecast(city)
        except (LookupError, RuntimeError):
            continue
        highs = [day["max"] for day in data["days"]]
        results.append((data["city"], round(sum(highs) / len(highs), 1)))
    return sorted(results, key=lambda pair: pair[1], reverse=True)
`,
          demo: '\nfor name, avg in warmest(["london", "dubai", "Atlantis", "pune", "busytown"]):\n    print(f"{name:8} {avg:5.1f} °C")\n',
          checks: [
            ['the exact list', 'warmest(["london", "dubai", "pune"]) == [("Pune", 34.8), ("Dubai", 31.4), ("London", 10.6)]'],
            ['bad cities are skipped, not a crash', 'warmest(["Atlantis", "london", "busytown"]) == [("London", 10.6)]'],
            ['an empty list gives an empty list', 'warmest([]) == []'],
          ],
          hint: '<code>try: … except (LookupError, RuntimeError): continue</code>. A list comprehension collects the highs; <code>sum(x) / len(x)</code> is the average.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'quiz', e: '🧠', title: 'Quiz game (questions in JSON)', level: 1, stage: 'funcs',
      intro: 'A quiz that reads its questions from JSON, checks them, shuffles them, accepts “2” or “float” as an answer, and ends with a score and the topics to review. Answers come from a list instead of <code>input()</code>, so the checks can test it.',
      skills: ['json', 'random', 'functions', 'dicts'], lessons: ['dicts', 'functions', 'exceptions', 'strings'],
      base: R`
import json
import random

QUESTIONS_JSON = """
[
  {"q": "What does len([1, 2, 3]) return?", "options": ["2", "3", "4"], "answer": "3", "topic": "lists"},
  {"q": "Which type is 3.0?", "options": ["int", "float", "str"], "answer": "float", "topic": "types"},
  {"q": "What is 7 // 2?", "options": ["3", "3.5", "4"], "answer": "3", "topic": "numbers"},
  {"q": "Which makes an empty set?", "options": ["{}", "set()", "[]"], "answer": "set()", "topic": "sets"},
  {"q": "What does 'abc'[-1] give?", "options": ["a", "b", "c"], "answer": "c", "topic": "strings"},
  {"q": "Which keyword starts a function?", "options": ["func", "def", "fn"], "answer": "def", "topic": "functions"}
]
"""
`,
      steps: [
        { t: 'Load and check the questions', task: 'Write <code>load_questions(text)</code>: turn the JSON text into a list of dicts with <code>json.loads</code>. Check every question: if its <code>answer</code> is not one of its <code>options</code>, <code>raise ValueError(f"Question {n}: answer not in options")</code> where <code>n</code> starts at 1.',
          todo: R`
def load_questions(text):
    questions = json.loads(text)
    # TODO: loop with enumerate(questions, start=1); raise ValueError for a bad answer
    return questions
`,
          done: R`
def load_questions(text):
    questions = json.loads(text)
    for n, question in enumerate(questions, start=1):
        if question["answer"] not in question["options"]:
            raise ValueError(f"Question {n}: answer not in options")
    return questions
`,
          demo: '\nquestions = load_questions(QUESTIONS_JSON)\nprint(len(questions), "questions")\nprint(questions[0]["q"], questions[0]["options"])\n',
          checks: [
            ['6 questions, as dicts', 'qs = load_questions(QUESTIONS_JSON)\nreturn len(qs) == 6 and qs[1]["answer"] == "float"'],
            ['a bad answer raises ValueError', 'raises(lambda: load_questions(\'[{"q": "x", "options": ["a"], "answer": "b"}]\'), ValueError)'],
            ['the message says which question (counting from 1)', 'bad = \'[{"q": "ok", "options": ["a"], "answer": "a"}, {"q": "x", "options": ["a"], "answer": "b"}]\'\ntry:\n    load_questions(bad)\nexcept ValueError as e:\n    return str(e) == "Question 2: answer not in options"\nreturn False'],
          ],
          hint: '<code>json.loads(text)</code> gives a list. <code>for n, question in enumerate(questions, start=1):</code> then <code>if question["answer"] not in question["options"]:</code>.' },
        { t: 'Shuffle — without changing the original', task: 'Write <code>shuffled(questions, seed)</code>: return a <b>new</b> list in random order. Use <code>random.Random(seed)</code> so the same seed always gives the same order (great for tests). The original list must not change.',
          todo: R`
def shuffled(questions, seed):
    rng = random.Random(seed)
    # TODO: copy the list, shuffle the COPY with rng, return it
    pass
`,
          done: R`
def shuffled(questions, seed):
    rng = random.Random(seed)
    copy = list(questions)
    rng.shuffle(copy)
    return copy
`,
          demo: '\nquestions = load_questions(QUESTIONS_JSON)\nfor question in shuffled(questions, seed=7):\n    print(question["topic"])\n',
          checks: [
            ['the same questions come back', 'qs = load_questions(QUESTIONS_JSON)\nreturn sorted(q["q"] for q in shuffled(qs, 1)) == sorted(q["q"] for q in qs)'],
            ['the original list is not changed', 'qs = load_questions(QUESTIONS_JSON)\nbefore = [q["q"] for q in qs]\nshuffled(qs, 1)\nreturn [q["q"] for q in qs] == before'],
            ['same seed → same order', 'qs = load_questions(QUESTIONS_JSON)\nreturn shuffled(qs, 5) == shuffled(qs, 5)'],
            ['different seeds can give different orders', 'qs = load_questions(QUESTIONS_JSON)\nreturn len({tuple(q["q"] for q in shuffled(qs, s)) for s in range(10)}) > 1'],
          ],
          hint: '<code>list(questions)</code> makes a copy. <code>rng.shuffle(copy)</code> changes the copy in place and returns <code>None</code> — so return <code>copy</code>, not the result of shuffle.' },
        { t: 'Check an answer', task: 'Write <code>check_answer(question, reply)</code>. The player can type the option <b>number</b> (<code>"2"</code>, counting from 1) or the option <b>text</b> (<code>"Float "</code>). Ignore spaces and upper/lower case. A number that is not an option (like <code>"9"</code>) is just wrong — no crash.',
          todo: R`
def check_answer(question, reply):
    reply = reply.strip()
    # TODO: if reply is a number between 1 and len(options), use that option
    # TODO: compare with the answer, ignoring case
    pass
`,
          done: R`
def check_answer(question, reply):
    reply = reply.strip()
    options = question["options"]
    if reply.isdigit() and 1 <= int(reply) <= len(options):
        reply = options[int(reply) - 1]
    return reply.lower() == question["answer"].lower()
`,
          demo: '\nq = load_questions(QUESTIONS_JSON)[1]\nfor reply in ["2", " Float ", "int", "9"]:\n    print(repr(reply), check_answer(q, reply))\n',
          checks: [
            ['the option number works ("2" → float)', 'check_answer(load_questions(QUESTIONS_JSON)[1], "2") is True'],
            ['the text works, with spaces and capitals', 'check_answer(load_questions(QUESTIONS_JSON)[1], "  FLOAT ") is True'],
            ['a wrong answer is False', 'check_answer(load_questions(QUESTIONS_JSON)[1], "int") is False'],
            ['"9" is not an option: False, no crash', 'check_answer(load_questions(QUESTIONS_JSON)[1], "9") is False'],
            ['a number always means the option number (Q3: "1" → "3")', 'check_answer(load_questions(QUESTIONS_JSON)[2], "1") is True and check_answer(load_questions(QUESTIONS_JSON)[0], "3") is False'],
          ],
          hint: '<code>reply.isdigit()</code> says whether it is a number. Option <code>"2"</code> is <code>options[1]</code> (lists start at 0). Then compare <code>.lower()</code> versions. Careful with the last check: in question 3 the option <b>number</b> 1 is the text <code>"3"</code>.' },
        { t: 'Play the game', task: 'Write <code>play(questions, replies)</code>: ask every question in order and take the player’s replies from the list <code>replies</code> (one per question). Print <code>Q1: ✓</code> or <code>Q1: ✗ (answer: 3)</code> for each. Return <code>(score, wrong)</code>, where <code>wrong</code> is the list of questions answered wrongly.',
          todo: R`
def play(questions, replies):
    score = 0
    wrong = []
    # TODO: zip questions with replies; use enumerate for the Q number; print ✓ or ✗
    return score, wrong
`,
          done: R`
def play(questions, replies):
    score = 0
    wrong = []
    for n, (question, reply) in enumerate(zip(questions, replies), start=1):
        if check_answer(question, reply):
            score += 1
            print(f"Q{n}: ✓")
        else:
            wrong.append(question)
            print(f"Q{n}: ✗ (answer: {question['answer']})")
    return score, wrong
`,
          demo: '\nquestions = load_questions(QUESTIONS_JSON)\nscore, wrong = play(questions, ["2", "float", "4", "set()", "c", "func"])\nprint("score:", score)\n',
          checks: [
            ['all right → 6 and nothing wrong', 'qs = load_questions(QUESTIONS_JSON)\nreturn play(qs, ["2", "2", "1", "2", "3", "2"]) == (6, [])'],
            ['wrong answers are collected (as question dicts)', 'qs = load_questions(QUESTIONS_JSON)\nscore, wrong = play(qs, ["2", "float", "4", "set()", "c", "func"])\nreturn score == 4 and [q["topic"] for q in wrong] == ["numbers", "functions"]'],
            ['it prints one line per question', 'import io, contextlib\nbuf = io.StringIO()\nwith contextlib.redirect_stdout(buf):\n    play(load_questions(QUESTIONS_JSON)[:2], ["2", "int"])\nreturn buf.getvalue().splitlines() == ["Q1: ✓", "Q2: ✗ (answer: float)"]'],
          ],
          hint: '<code>for n, (question, reply) in enumerate(zip(questions, replies), start=1):</code> — zip pairs them up, enumerate counts. Use <code>check_answer</code> from step 3.' },
        { t: 'The final report', task: 'Write <code>report(score, total, wrong)</code>. Grade: 80% or more → <code>Great!</code>, 50% or more → <code>Good start.</code>, else <code>Keep practising.</code> Then the topics of the wrong questions, sorted, without repeats. Exact format:<br><code>4/6 (67%) - Good start. Review: functions, numbers</code><br>and with nothing wrong: <code>6/6 (100%) - Great! Nothing to review.</code>',
          todo: R`
def report(score, total, wrong):
    percent = score / total
    # TODO: pick the grade, collect sorted unique topics, build the text
    pass
`,
          done: R`
def report(score, total, wrong):
    percent = score / total
    grade = "Great!" if percent >= 0.8 else "Good start." if percent >= 0.5 else "Keep practising."
    topics = sorted({question["topic"] for question in wrong})
    review = "Review: " + ", ".join(topics) if topics else "Nothing to review."
    return f"{score}/{total} ({percent:.0%}) - {grade} {review}"
`,
          demo: '\nquestions = shuffled(load_questions(QUESTIONS_JSON), seed=3)\nscore, wrong = play(questions, ["2", "3.5", "set()", "2", "a", " Float"])\nprint(report(score, len(questions), wrong))\n',
          checks: [
            ['the example line', 'qs = load_questions(QUESTIONS_JSON)\nreturn report(4, 6, [qs[5], qs[2]]) == "4/6 (67%) - Good start. Review: functions, numbers"'],
            ['a perfect score', 'report(6, 6, []) == "6/6 (100%) - Great! Nothing to review."'],
            ['repeated topics appear once', 'w = [{"topic": "sets"}, {"topic": "lists"}, {"topic": "sets"}]\nreturn report(1, 4, w) == "1/4 (25%) - Keep practising. Review: lists, sets"'],
            ['exactly 50% is a good start', 'report(3, 6, [{"topic": "x"}] * 3).startswith("3/6 (50%) - Good start.")'],
          ],
          hint: 'A set comprehension <code>{q["topic"] for q in wrong}</code> removes repeats; <code>sorted()</code> turns it into a sorted list. <code>{percent:.0%}</code> shows 0.6667 as <code>67%</code>.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'flashcards', e: '🃏', title: 'Flashcards with spaced review', level: 2, stage: 'oop',
      intro: 'A flashcard deck that remembers when to show each card again: known cards wait 1, 3, 7, 21, then 60 days; forgotten cards come back tomorrow. Cards are a <b>dataclass</b>, the deck is saved as <b>JSON</b> — the same idea as the 📌 rule cards on this site.',
      skills: ['dataclass', 'json', 'datetime', 'sorting'], lessons: ['dataclasses', 'dicts', 'func-values', 'datetime'],
      base: R`
import json
from dataclasses import dataclass, asdict
from datetime import date, timedelta

TODAY = date(2026, 3, 4)          # fixed, so the checks always give the same answer
GAPS = [1, 3, 7, 21, 60]          # days to wait in box 0, 1, 2, 3, 4

DECK_JSON = """
[
  {"front": "list.append(x)", "back": "add x at the end", "box": 0, "due": "2026-03-04"},
  {"front": "dict.get(k, d)", "back": "the value for k, or d if missing", "box": 2, "due": "2026-03-02"},
  {"front": "set()", "back": "an empty set", "box": 1, "due": "2026-03-06"},
  {"front": "s.strip()", "back": "remove spaces at both ends", "box": 4, "due": "2026-04-20"},
  {"front": "range(1, 5)", "back": "1, 2, 3, 4", "box": 3, "due": "2026-03-04"}
]
"""
`,
      steps: [
        { t: 'A Card dataclass, and load the deck', task: 'Make a dataclass <code>Card</code> with fields <code>front: str</code>, <code>back: str</code>, <code>box: int = 0</code> and <code>due: date = TODAY</code>. Then write <code>load_deck(text)</code>: read the JSON and return a list of <code>Card</code>s. The <code>due</code> text must become a real <code>date</code>.',
          todo: R`
@dataclass
class Card:
    front: str
    back: str
    # TODO: box (int, default 0) and due (date, default TODAY)


def load_deck(text):
    deck = []
    for item in json.loads(text):
        # TODO: turn item["due"] into a date, then make a Card(**item)
        pass
    return deck
`,
          done: R`
@dataclass
class Card:
    front: str
    back: str
    box: int = 0
    due: date = TODAY


def load_deck(text):
    deck = []
    for item in json.loads(text):
        item["due"] = date.fromisoformat(item["due"])
        deck.append(Card(**item))
    return deck
`,
          demo: '\ndeck = load_deck(DECK_JSON)\nprint(len(deck), "cards")\nprint(deck[1])\n',
          checks: [
            ['5 cards, each a Card', 'deck = load_deck(DECK_JSON)\nreturn len(deck) == 5 and all(isinstance(c, Card) for c in deck)'],
            ['due is a real date', 'load_deck(DECK_JSON)[1].due == date(2026, 3, 2)'],
            ['defaults: box 0, due today', 'c = Card("q", "a")\nreturn c.box == 0 and c.due == TODAY'],
            ['dataclass gives == for free', 'Card("q", "a") == Card("q", "a", 0, TODAY)'],
          ],
          hint: 'Fields with defaults come after fields without: <code>box: int = 0</code>, <code>due: date = TODAY</code>. <code>Card(**item)</code> passes the dict keys as keyword arguments.' },
        { t: 'Which cards are due?', task: 'Write <code>due_cards(deck, today)</code>: the cards whose <code>due</code> is today or earlier, the most overdue first. When two have the same date, the lower <code>box</code> (the less known card) comes first.',
          todo: R`
def due_cards(deck, today):
    # TODO: keep cards with due <= today, sort by (due, box)
    pass
`,
          done: R`
def due_cards(deck, today):
    due = [card for card in deck if card.due <= today]
    return sorted(due, key=lambda card: (card.due, card.box))
`,
          demo: '\nfor card in due_cards(load_deck(DECK_JSON), TODAY):\n    print(card.due, "box", card.box, "|", card.front)\n',
          checks: [
            ['3 cards are due today, in the right order', '[c.front for c in due_cards(load_deck(DECK_JSON), TODAY)] == ["dict.get(k, d)", "list.append(x)", "range(1, 5)"]'],
            ['a future card is not due', 'all(c.front != "set()" for c in due_cards(load_deck(DECK_JSON), TODAY))'],
            ['two months later, all 5 are due', 'len(due_cards(load_deck(DECK_JSON), date(2026, 5, 1))) == 5'],
          ],
          hint: 'Dates compare with <code>&lt;=</code> like numbers. Sort by a tuple: <code>key=lambda card: (card.due, card.box)</code> — Python compares the first item, then the second.' },
        { t: 'Review a card', task: 'Write <code>review(card, knew, today)</code>. Knew it → move up one box (but never above the last box). Forgot → back to box 0. Then set <code>due = today + GAPS[box]</code> days. Change the card and also return it.',
          todo: R`
def review(card, knew, today):
    # TODO: new box, then the new due date
    return card
`,
          done: R`
def review(card, knew, today):
    if knew:
        card.box = min(card.box + 1, len(GAPS) - 1)
    else:
        card.box = 0
    card.due = today + timedelta(days=GAPS[card.box])
    return card
`,
          demo: '\ncard = load_deck(DECK_JSON)[1]\nprint("before:", card.box, card.due)\nreview(card, True, TODAY)\nprint("knew it:", card.box, card.due)\nreview(card, False, TODAY)\nprint("forgot:", card.box, card.due)\n',
          checks: [
            ['knew it: box 2 → 3, due in 21 days', 'c = review(Card("q", "a", 2, TODAY), True, TODAY)\nreturn (c.box, c.due) == (3, date(2026, 3, 25))'],
            ['forgot: back to box 0, due tomorrow', 'c = review(Card("q", "a", 3, TODAY), False, TODAY)\nreturn (c.box, c.due) == (0, date(2026, 3, 5))'],
            ['the last box stays the last box (60 days)', 'c = review(Card("q", "a", 4, TODAY), True, TODAY)\nreturn (c.box, c.due) == (4, date(2026, 5, 3))'],
            ['it changes the card itself', 'c = Card("q", "a")\nreview(c, True, TODAY)\nreturn c.box == 1'],
          ],
          hint: '<code>min(card.box + 1, len(GAPS) - 1)</code> stops at the last box. <code>today + timedelta(days=GAPS[card.box])</code> handles month ends for you.' },
        { t: 'Save the deck as JSON', task: 'Write <code>save_deck(deck)</code>: return JSON text (use <code>indent=2</code>). A <code>date</code> cannot go into JSON, so write it as ISO text (<code>"2026-03-04"</code>). Loading the saved text must give the same deck back.',
          todo: R`
def save_deck(deck):
    items = []
    for card in deck:
        item = asdict(card)
        # TODO: turn item["due"] into text
        items.append(item)
    return json.dumps(items, indent=2)
`,
          done: R`
def save_deck(deck):
    items = []
    for card in deck:
        item = asdict(card)
        item["due"] = card.due.isoformat()
        items.append(item)
    return json.dumps(items, indent=2)
`,
          demo: '\ndeck = load_deck(DECK_JSON)\nreview(deck[0], True, TODAY)\ntext = save_deck(deck)\nprint(text[:120])\nprint(load_deck(text) == deck)\n',
          checks: [
            ['it is valid JSON with text dates', 'data = json.loads(save_deck(load_deck(DECK_JSON)))\nreturn data[0]["due"] == "2026-03-04"'],
            ['load(save(deck)) gives the same deck', 'deck = load_deck(DECK_JSON)\nreview(deck[2], False, TODAY)\nreturn load_deck(save_deck(deck)) == deck'],
            ['indented for humans', '"\\n  {" in save_deck(load_deck(DECK_JSON))'],
          ],
          hint: '<code>asdict(card)</code> turns the dataclass into a dict. <code>card.due.isoformat()</code> gives <code>"2026-03-04"</code>. Without it, <code>json.dumps</code> raises <code>TypeError: Object of type date is not JSON serializable</code>.' },
        { t: 'One study session', task: 'Write <code>session(deck, answers, today)</code>. Review the due cards in order (from step 2); <code>answers</code> is a list of True/False, one per due card. Return exactly:<br><code>Reviewed 3 cards: 2 known, 1 forgotten. Next review: 2026-03-05</code><br>where “next review” is the earliest <code>due</code> in the <b>whole</b> deck after the session. With no due cards: <code>Nothing due today. Next review: 2026-03-06</code>.',
          todo: R`
def session(deck, answers, today):
    cards = due_cards(deck, today)
    # TODO: review each card with its answer (zip), count known / forgotten
    # TODO: find the earliest due date in the whole deck, build the sentence
    pass
`,
          done: R`
def session(deck, answers, today):
    cards = due_cards(deck, today)
    for card, knew in zip(cards, answers):
        review(card, knew, today)
    next_due = min(card.due for card in deck)
    if not cards:
        return f"Nothing due today. Next review: {next_due}"
    known = sum(1 for knew in answers[:len(cards)] if knew)
    return f"Reviewed {len(cards)} cards: {known} known, {len(cards) - known} forgotten. Next review: {next_due}"
`,
          demo: '\ndeck = load_deck(DECK_JSON)\nprint(session(deck, [True, False, True], TODAY))\nprint(session(deck, [], TODAY))\nfor card in deck:\n    print(f"{card.front:15} box {card.box}  due {card.due}")\n',
          checks: [
            ['the example sentence', 'session(load_deck(DECK_JSON), [True, False, True], TODAY) == "Reviewed 3 cards: 2 known, 1 forgotten. Next review: 2026-03-05"'],
            ['the cards really changed', 'deck = load_deck(DECK_JSON)\nsession(deck, [True, True, True], TODAY)\nreturn [c.box for c in deck] == [1, 3, 1, 4, 4]'],
            ['nothing due → the other sentence', 'deck = load_deck(DECK_JSON)\nsession(deck, [True, True, True], TODAY)\nreturn session(deck, [], TODAY) == "Nothing due today. Next review: 2026-03-06"'],
          ],
          hint: '<code>for card, knew in zip(cards, answers):</code>. <code>min(card.due for card in deck)</code> finds the earliest date; a <code>date</code> in an f-string prints as <code>2026-03-05</code>.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'tips', e: '🍽️', title: 'Bill splitter (your first project)', level: 1, stage: 'basics',
      intro: 'Split a restaurant bill fairly: add the tip, work out each person’s share, print a tip table, and make the cents add up. Only variables, f-strings, <code>if</code> and a <code>for</code> loop — no functions needed. The checks run your code again with other bills, so it must really calculate.',
      skills: ['variables', 'numbers', 'f-strings', 'if / elif', 'for'], lessons: ['variables', 'numbers', 'strings', 'ifelse', 'loops'],
      base: R`
# Pretend these came from input(). The checks change them to test your code,
# so always USE these names — never type the numbers again below.
bill = 84.50          # the bill, in AED
people = 3
tip_percent = 10
`,
      steps: [
        { t: 'Tip and total', task: 'Make two variables: <code>tip</code> (the tip in AED: <code>tip_percent</code> percent of <code>bill</code>) and <code>total</code> (bill + tip). For 84.50 and 10% the tip is 8.45 and the total 92.95.',
          todo: R`
tip = 0      # TODO: tip_percent percent of bill
total = 0    # TODO: bill + tip
print("tip:", tip, "| total:", total)
`,
          done: R`
tip = bill * tip_percent / 100
total = bill + tip
print("tip:", tip, "| total:", total)
`,
          demo: '',
          checks: [
            ['84.50 with 10% → total 92.95', 'abs(total - 92.95) < 0.001'],
            ['100 with 15% → tip 15, total 115', 'r = run_with(bill=100, tip_percent=15)\nreturn abs(r["tip"] - 15) < 0.001 and abs(r["total"] - 115) < 0.001'],
            ['0% tip → total is the bill', 'abs(run_with(bill=40, tip_percent=0)["total"] - 40) < 0.001'],
          ],
          hint: '“10 percent of 84.50” is <code>84.50 * 10 / 100</code>. Write it with the variable names: <code>bill * tip_percent / 100</code>. Notice the long float in the output — the next step rounds it.' },
        { t: 'Each person’s share', task: 'Make <code>share</code>: the total divided by <code>people</code>, rounded to 2 decimals with <code>round()</code>. Then print exactly <code>Each person pays 30.98 AED</code> (always 2 decimals, so 40 shows as <code>40.00</code>).',
          todo: R`
share = 0    # TODO: total / people, rounded to 2 decimals
# TODO: print "Each person pays ... AED" with an f-string and :.2f
`,
          done: R`
share = round(total / people, 2)
print(f"Each person pays {share:.2f} AED")
`,
          demo: '',
          checks: [
            ['84.50, 3 people, 10% → 30.98', 'share == 30.98'],
            ['100, 3 people, no tip → 33.33', 'run_with(bill=100, people=3, tip_percent=0)["share"] == 33.33'],
            ['the exact sentence, with 2 decimals', '"Each person pays 40.00 AED" in run_with(bill=80, people=2, tip_percent=0)["_printed"]'],
          ],
          hint: '<code>round(x, 2)</code> rounds; <code>f"{share:.2f}"</code> always <b>shows</b> two decimals (<code>40.0</code> → <code>40.00</code>).' },
        { t: 'A note about the tip', task: 'Make a variable <code>note</code> with <code>if / elif / else</code>: 0% → <code>"No tip"</code>; under 10% → <code>"Small tip"</code>; 10% up to 15% → <code>"Normal tip"</code>; more than 15% → <code>"Generous tip!"</code>. Print it.',
          todo: R`
note = ""    # TODO: if / elif / else on tip_percent
print(note)
`,
          done: R`
if tip_percent == 0:
    note = "No tip"
elif tip_percent < 10:
    note = "Small tip"
elif tip_percent <= 15:
    note = "Normal tip"
else:
    note = "Generous tip!"
print(note)
`,
          demo: '',
          checks: [
            ['10% → Normal tip', 'note == "Normal tip"'],
            ['0% → No tip, 5% → Small tip', 'run_with(tip_percent=0)["note"] == "No tip" and run_with(tip_percent=5)["note"] == "Small tip"'],
            ['exactly 15% is still Normal', 'run_with(tip_percent=15)["note"] == "Normal tip"'],
            ['20% → Generous tip!', 'run_with(tip_percent=20)["note"] == "Generous tip!"'],
          ],
          hint: 'Python checks from the top and stops at the <b>first</b> True branch, so put <code>== 0</code> first. “Up to 15%” includes 15: use <code>&lt;=</code>.' },
        { t: 'A tip table with a loop', task: 'With a <code>for</code> loop over <code>[10, 15, 20]</code>, print one line per tip, like:<br><code>10% tip: total 92.95, each 30.98</code><br>Use new names inside the loop (for example <code>percent</code> and <code>t</code>) so you do not overwrite <code>total</code> and <code>share</code>.',
          todo: R`
# TODO: for percent in [10, 15, 20]: work out the total t, then print the line
`,
          done: R`
for percent in [10, 15, 20]:
    t = bill + bill * percent / 100
    print(f"{percent}% tip: total {t:.2f}, each {t / people:.2f}")
`,
          demo: '',
          checks: [
            ['the 10% line for 84.50', '"10% tip: total 92.95, each 30.98" in run_with()["_printed"]'],
            ['all three lines for 100 and 3 people', 'p = run_with(bill=100, people=3)["_printed"]\nreturn all(line in p for line in ["10% tip: total 110.00, each 36.67", "15% tip: total 115.00, each 38.33", "20% tip: total 120.00, each 40.00"])'],
            ['total and share are not overwritten', 'r = run_with(bill=100, people=4, tip_percent=0)\nreturn r["total"] == 100 and r["share"] == 25'],
          ],
          hint: 'Inside the loop: <code>t = bill + bill * percent / 100</code>. In the f-string use <code>{t:.2f}</code> and <code>{t / people:.2f}</code>.' },
        { t: 'Make the cents add up', task: '100 AED for 3 people is 33.33 each — but 3 × 33.33 = 99.99, so 1 cent is missing! Make <code>last</code>: what the last person pays so everything adds up to <code>total</code> (rounded to 2 decimals). Print <code>2 people pay 33.33, the last one pays 33.34</code>.',
          todo: R`
last = 0     # TODO: total minus what the others pay, rounded to 2 decimals
# TODO: print "... people pay ..., the last one pays ..."
`,
          done: R`
last = round(total - share * (people - 1), 2)
print(f"{people - 1} people pay {share:.2f}, the last one pays {last:.2f}")
`,
          demo: '',
          checks: [
            ['100 AED, 3 people → the last pays 33.34', 'run_with(bill=100, people=3, tip_percent=0)["last"] == 33.34'],
            ['everything adds up to the total', 'r = run_with(bill=84.5, people=3, tip_percent=10)\nreturn abs(r["share"] * 2 + r["last"] - r["total"]) < 0.005'],
            ['the exact sentence', '"2 people pay 33.33, the last one pays 33.34" in run_with(bill=100, people=3, tip_percent=0)["_printed"]'],
            ['1 person pays everything', 'r = run_with(bill=50, people=1, tip_percent=10)\nreturn r["last"] == 55.0'],
          ],
          hint: 'The others pay <code>share * (people - 1)</code>. The last person pays the rest: <code>total - share * (people - 1)</code>, then <code>round(..., 2)</code> to remove float noise like 33.340000000000003.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'words', e: '🔤', title: 'Word counter', level: 1, stage: 'data',
      intro: 'Paste a paragraph, get the most common words with a little bar chart — and then the <b>interesting</b> ones, without “the” and “and”. Lists, dicts, sets and comprehensions; still no functions. The checks run your code on other texts.',
      skills: ['lists', 'dicts', 'sets', 'comprehensions', 'sorted'], lessons: ['lists', 'dicts', 'sets', 'comprehensions'],
      base: R`
# Pretend this came from a file. The checks change text and top_n to test your code.
text = "The client sent the report. The report was late, so the client called. We fixed the report and sent it again!"
top_n = 3
`,
      steps: [
        { t: 'Clean list of words', task: 'Make the list <code>words</code>: the text in lowercase, split into words, with <code>.,!?;:-</code> stripped from both ends of each word, and no empty strings. For the sample text that is 21 words, starting <code>[\'the\', \'client\', \'sent\', ...]</code>.',
          todo: R`
words = []   # TODO: lower(), split(), strip(".,!?;:-") each word, drop empty ones
print(len(words), "words:", words[:6])
`,
          done: R`
words = [w.strip(".,!?;:-") for w in text.lower().split()]
words = [w for w in words if w]          # a lone "-" or "..." becomes "": drop it
print(len(words), "words:", words[:6])
`,
          demo: '',
          checks: [
            ['21 words in the sample', 'len(words) == 21 and words[:3] == ["the", "client", "sent"]'],
            ['punctuation and capitals are removed', 'run_with(text="Hi, hi! HI.")["words"] == ["hi", "hi", "hi"]'],
            ['no empty strings ("a - b" has 2 words), dashes inside words stay', 'run_with(text="a - b")["words"] == ["a", "b"] and run_with(text="well-known")["words"] == ["well-known"]'],
          ],
          hint: 'A comprehension: <code>[w.strip(".,!?;:-") for w in text.lower().split()]</code>. Then a second one with <code>if w</code> keeps only non-empty strings.' },
        { t: 'Count each word with a dict', task: 'Make the dict <code>counts</code>: word → how many times it appears. Use a loop and <code>.get(word, 0) + 1</code> (no imports).',
          todo: R`
counts = {}
# TODO: for each word, add 1 to its count
print(counts)
`,
          done: R`
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts)
`,
          demo: '',
          checks: [
            ['"the" 5 times, "report" 3 times', 'counts["the"] == 5 and counts["report"] == 3'],
            ['works on other text', 'run_with(text="b a b")["counts"] == {"b": 2, "a": 1}'],
            ['the counts add up to the number of words', 'sum(counts.values()) == len(words)'],
          ],
          hint: '<code>counts.get(w, 0)</code> gives 0 for a new word, so <code>counts[w] = counts.get(w, 0) + 1</code> works for new and old words.' },
        { t: 'Different words with a set', task: 'Make <code>unique</code>: the different words, sorted A→Z (a set removes repeats, <code>sorted()</code> gives a list). Print exactly <code>21 words, 13 different</code>.',
          todo: R`
unique = []  # TODO: a set of the words, then sorted
# TODO: print "... words, ... different"
`,
          done: R`
unique = sorted(set(words))
print(len(words), "words,", len(unique), "different")
`,
          demo: '',
          checks: [
            ['13 different words, A→Z', 'len(unique) == 13 and unique[:3] == ["again", "and", "called"]'],
            ['the exact line', '"21 words, 13 different" in run_with()["_printed"]'],
            ['another text', 'r = run_with(text="b a b c a")\nreturn r["unique"] == ["a", "b", "c"] and "5 words, 3 different" in r["_printed"]'],
          ],
          hint: '<code>set(words)</code> keeps one of each; <code>sorted(...)</code> returns a sorted <b>list</b>. <code>print</code> with commas puts spaces between the parts.' },
        { t: 'Top words with a bar chart', task: 'Make <code>top</code>: the <code>top_n</code> most common <code>(word, count)</code> pairs, biggest first. Words with the same count keep their text order. Print each like <code>report      3 ███</code> (word in 10 spaces, count in 3).',
          todo: R`
top = []     # TODO: sort counts.items() by the count, biggest first, keep top_n
# TODO: for word, n in top: print the line with "█" * n
`,
          done: R`
top = sorted(counts.items(), key=lambda pair: pair[1], reverse=True)[:top_n]
for word, n in top:
    print(f"{word:10} {n:3} {'█' * n}")
`,
          demo: '',
          checks: [
            ['the top 3 of the sample', 'top == [("the", 5), ("report", 3), ("client", 2)]'],
            ['top_n is used', 'len(run_with(top_n=5)["top"]) == 5'],
            ['the bar line', '"report       3 ███" in run_with()["_printed"]'],
          ],
          hint: '<code>key=lambda pair: pair[1]</code> means “sort by the second item (the count)”; <code>reverse=True</code> = biggest first. A slice <code>[:top_n]</code> keeps the first ones. Sorting is <b>stable</b>, so equal counts keep their order.' },
        { t: 'Skip the small words', task: 'Small words like “the” and “and” are always on top. Make the set <code>STOP</code> below and <code>top_real</code>: like <code>top</code>, but without words in <code>STOP</code>. Print <code>Interesting words:</code> and the words joined with <code>", "</code>.',
          todo: R`
STOP = {"the", "a", "an", "and", "so", "it", "we", "was", "to", "of"}
top_real = []   # TODO: the same sort, but only pairs whose word is not in STOP
# TODO: print "Interesting words: report, client, sent"
`,
          done: R`
STOP = {"the", "a", "an", "and", "so", "it", "we", "was", "to", "of"}
real = [(w, n) for w, n in counts.items() if w not in STOP]
top_real = sorted(real, key=lambda pair: pair[1], reverse=True)[:top_n]
print("Interesting words:", ", ".join(w for w, n in top_real))
`,
          demo: '',
          checks: [
            ['the sample → report, client, sent', 'top_real == [("report", 3), ("client", 2), ("sent", 2)]'],
            ['no stop word is left', 'r = run_with(text="the cat and the dog and the cat", top_n=5)\nreturn [w for w, n in r["top_real"]] == ["cat", "dog"]'],
            ['the exact line', '"Interesting words: report, client, sent" in run_with()["_printed"]'],
          ],
          hint: 'Filter in a comprehension: <code>[(w, n) for w, n in counts.items() if w not in STOP]</code>. Checking <code>in</code> a set is instant. Join only the words: <code>", ".join(w for w, n in top_real)</code>.' },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'xlreport', e: '📗', title: 'Excel sales report', level: 2, stage: 'work',
      intro: 'A colleague sends a messy sales workbook every week: extra spaces, CAPITALS, numbers typed as text, empty cells, an empty row. Your script cleans it, totals by region and writes a neat <b>Summary.xlsx</b> with a bold header, number formats and a total row — the Monday job that used to take an hour.',
      skills: ['openpyxl', 'dicts', 'sorting', 'datetime'], lessons: ['excel', 'dicts', 'func-values', 'datetime'],
      base: R`
from datetime import date, datetime
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font

# The workbook a colleague sent you (made here, so the checks always see the same data).
RAW = [
    ("Date", "Region", "Units", "Price"),
    (date(2026, 3, 2), " north", 12, 4.5),
    (date(2026, 3, 2), "South", "7", 4.5),    # a number typed as text
    (None, None, None, None),                 # an empty row in the middle
    (date(2026, 3, 3), "NORTH ", 8, 4.5),
    (date(2026, 3, 3), "West", None, 3.0),    # units left empty
    (date(2026, 3, 4), "west", 20, 3.0),
]

def make_raw(path="sales_raw.xlsx", rows=RAW):
    wb = Workbook()
    ws = wb.active
    ws.title = "Sales"
    for row in rows:
        ws.append(row)
    wb.save(path)
    return path

make_raw()
`,
      steps: [
        { t: 'Load the rows', task: 'Write <code>load_rows(path)</code>: open the workbook, take the <b>Sales</b> sheet, use the first row as the header and return a list of dicts — one per data row. Skip rows where <b>every</b> cell is empty. The sample has 5 data rows.',
          todo: R`
def load_rows(path):
    ws = load_workbook(path)["Sales"]
    rows = ws.iter_rows(values_only=True)
    header = next(rows)
    data = []
    # TODO: for each row: skip it if all values are None, else append dict(zip(header, row))
    return data
`,
          done: R`
def load_rows(path):
    ws = load_workbook(path)["Sales"]
    rows = ws.iter_rows(values_only=True)
    header = next(rows)
    data = []
    for row in rows:
        if all(value is None for value in row):
            continue                      # an empty row: skip it
        data.append(dict(zip(header, row)))
    return data
`,
          demo: '\nrows = load_rows("sales_raw.xlsx")\nprint(len(rows), "rows")\nprint(rows[0])\n',
          checks: [
            ['5 data rows (the empty one is skipped)', 'len(load_rows("sales_raw.xlsx")) == 5'],
            ['each row is a dict with the header as keys', 'list(load_rows("sales_raw.xlsx")[0]) == ["Date", "Region", "Units", "Price"]'],
            ['values are as typed in the file', 'r = load_rows("sales_raw.xlsx")\nreturn r[0]["Region"] == " north" and r[1]["Units"] == "7"'],
            ['works on another file', 'make_raw("other.xlsx", [("Date", "Region", "Units", "Price"), (None, None, None, None), (date(2026, 1, 5), "East", 1, 2.0)])\nreturn load_rows("other.xlsx") == [{"Date": datetime(2026, 1, 5), "Region": "East", "Units": 1, "Price": 2.0}]'],
          ],
          hint: '<code>all(value is None for value in row)</code> is True only for a completely empty row. <code>continue</code> jumps to the next row.' },
        { t: 'Clean one row', task: 'Write <code>clean(row)</code> → a new dict with keys <code>date</code>, <code>region</code>, <code>units</code>, <code>price</code>, <code>revenue</code>. Region: no spaces around, like <code>"North"</code>. Units: an <code>int</code>, and an empty cell counts as 0. Date: Excel gives a <code>datetime</code> — keep only the <code>date</code>. Revenue: units × price, rounded to 2 decimals.',
          todo: R`
def clean(row):
    # TODO: region .strip().title(); units int (None -> 0); date .date(); revenue rounded
    pass
`,
          done: R`
def clean(row):
    units = int(row["Units"] or 0)            # None -> 0, "7" -> 7
    price = float(row["Price"])
    when = row["Date"]
    return {
        "date": when.date() if isinstance(when, datetime) else when,
        "region": row["Region"].strip().title(),
        "units": units,
        "price": price,
        "revenue": round(units * price, 2),
    }
`,
          demo: '\nfor row in load_rows("sales_raw.xlsx"):\n    print(clean(row))\n',
          checks: [
            ['the first row, cleaned', 'clean(load_rows("sales_raw.xlsx")[0]) == {"date": date(2026, 3, 2), "region": "North", "units": 12, "price": 4.5, "revenue": 54.0}'],
            ['"7" typed as text → 7', 'clean(load_rows("sales_raw.xlsx")[1])["units"] == 7'],
            ['"NORTH " → "North"', 'clean(load_rows("sales_raw.xlsx")[2])["region"] == "North"'],
            ['an empty Units cell → 0 units, 0.0 revenue', 'c = clean(load_rows("sales_raw.xlsx")[3])\nreturn c["units"] == 0 and c["revenue"] == 0.0'],
          ],
          hint: '<code>row["Units"] or 0</code> turns None into 0, then <code>int(...)</code> also turns <code>"7"</code> into 7. A <code>datetime</code> has a <code>.date()</code> method.' },
        { t: 'Totals by region', task: 'Write <code>totals_by_region(rows)</code> for cleaned rows: a list of <code>(region, units, revenue)</code> tuples, the <b>biggest revenue first</b>, revenue rounded to 2 decimals.',
          todo: R`
def totals_by_region(rows):
    totals = {}       # region -> [units, revenue]
    # TODO: add up units and revenue per region, then return sorted tuples
    pass
`,
          done: R`
def totals_by_region(rows):
    totals = {}       # region -> [units, revenue]
    for r in rows:
        t = totals.setdefault(r["region"], [0, 0.0])
        t[0] += r["units"]
        t[1] += r["revenue"]
    result = [(region, units, round(revenue, 2)) for region, (units, revenue) in totals.items()]
    return sorted(result, key=lambda t: t[2], reverse=True)
`,
          demo: '\nclean_rows = [clean(r) for r in load_rows("sales_raw.xlsx")]\nfor region, units, revenue in totals_by_region(clean_rows):\n    print(f"{region:6} {units:3} {revenue:8.2f}")\n',
          checks: [
            ['North 90.00, West 60.00, South 31.50', 'totals_by_region([clean(r) for r in load_rows("sales_raw.xlsx")]) == [("North", 20, 90.0), ("West", 20, 60.0), ("South", 7, 31.5)]'],
            ['biggest revenue first on other data', 'rows = [{"region": "A", "units": 1, "revenue": 5.0}, {"region": "B", "units": 2, "revenue": 9.0}, {"region": "A", "units": 3, "revenue": 5.5}]\nreturn totals_by_region(rows) == [("A", 4, 10.5), ("B", 2, 9.0)]'],
            ['no rows → empty list', 'totals_by_region([]) == []'],
          ],
          hint: '<code>totals.setdefault(region, [0, 0.0])</code> gives the running [units, revenue] list for that region. Sort with <code>key=lambda t: t[2], reverse=True</code>.' },
        { t: 'Write the Summary workbook', task: 'Write <code>write_report(summary, path)</code>: a new workbook whose sheet is called <b>Summary</b>, with the header <code>Region, Units, Revenue</code> in <b>bold</b>, one row per region, and a last row <code>Total</code> with the sums. Revenue cells use the number format <code>#,##0.00</code>. Freeze the header (<code>"A2"</code>). Save to <code>path</code> and return it.',
          todo: R`
def write_report(summary, path):
    wb = Workbook()
    ws = wb.active
    # TODO: title, header (bold), rows, Total row, number format on column C, freeze panes, save
    return path
`,
          done: R`
def write_report(summary, path):
    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"
    ws.append(["Region", "Units", "Revenue"])
    for cell in ws[1]:
        cell.font = Font(bold=True)
    for row in summary:
        ws.append(list(row))
    ws.append(["Total", sum(t[1] for t in summary), round(sum(t[2] for t in summary), 2)])
    for (cell,) in ws.iter_rows(min_row=2, min_col=3, max_col=3):
        cell.number_format = "#,##0.00"
    ws.freeze_panes = "A2"
    wb.save(path)
    return path
`,
          demo: '\nsummary = totals_by_region([clean(r) for r in load_rows("sales_raw.xlsx")])\nwrite_report(summary, "summary.xlsx")\nfor row in load_workbook("summary.xlsx")["Summary"].iter_rows(values_only=True):\n    print(row)\n',
          checks: [
            ['the rows, with a Total row', 'import os\nif os.path.exists("t.xlsx"): os.remove("t.xlsx")   # no old file from an earlier run\nwrite_report([("North", 20, 90.0), ("West", 20, 60.0), ("South", 7, 31.5)], "t.xlsx")\nreturn list(load_workbook("t.xlsx")["Summary"].iter_rows(values_only=True)) == [("Region", "Units", "Revenue"), ("North", 20, 90.0), ("West", 20, 60.0), ("South", 7, 31.5), ("Total", 47, 181.5)]'],
            ['bold header', 'import os\nif os.path.exists("t.xlsx"): os.remove("t.xlsx")   # no old file from an earlier run\nwrite_report([("A", 1, 2.0)], "t.xlsx")\nws = load_workbook("t.xlsx")["Summary"]\nreturn ws["A1"].font.b and ws["C1"].font.b'],
            ['revenue shown as #,##0.00 (Total too)', 'import os\nif os.path.exists("t.xlsx"): os.remove("t.xlsx")   # no old file from an earlier run\nwrite_report([("A", 1, 2.0), ("B", 3, 4.0)], "t.xlsx")\nws = load_workbook("t.xlsx")["Summary"]\nreturn ws["C2"].number_format == "#,##0.00" and ws["C4"].number_format == "#,##0.00"'],
            ['header frozen at A2', 'import os\nif os.path.exists("t.xlsx"): os.remove("t.xlsx")   # no old file from an earlier run\nwrite_report([("A", 1, 2.0)], "t.xlsx")\nreturn load_workbook("t.xlsx")["Summary"].freeze_panes == "A2"'],
          ],
          hint: '<code>ws[1]</code> is row 1 — loop over it to set <code>cell.font = Font(bold=True)</code>. Add the Total row with <code>ws.append</code> <b>before</b> setting the number format, so it is formatted too.' },
        { t: 'One function for Monday morning', task: 'Write <code>main(in_path, out_path)</code>: load → clean → totals → write, and return one line like <code>3 regions, 47 units, revenue 181.50 → summary.xlsx</code> (revenue with a thousands comma and 2 decimals).',
          todo: R`
def main(in_path, out_path):
    # TODO: use the four functions above, then return the summary line
    pass
`,
          done: R`
def main(in_path, out_path):
    rows = [clean(r) for r in load_rows(in_path)]
    summary = totals_by_region(rows)
    write_report(summary, out_path)
    units = sum(t[1] for t in summary)
    revenue = sum(t[2] for t in summary)
    return f"{len(summary)} regions, {units} units, revenue {revenue:,.2f} → {out_path}"
`,
          demo: '\nprint(main("sales_raw.xlsx", "summary.xlsx"))\n',
          checks: [
            ['the summary line', 'main("sales_raw.xlsx", "summary.xlsx") == "3 regions, 47 units, revenue 181.50 → summary.xlsx"'],
            ['the report file is written', 'import os\nif os.path.exists("m.xlsx"): os.remove("m.xlsx")   # no old file from an earlier run\nmain("sales_raw.xlsx", "m.xlsx")\nreturn load_workbook("m.xlsx")["Summary"]["A5"].value == "Total"'],
            ['thousands comma on a bigger file', 'make_raw("big.xlsx", [("Date", "Region", "Units", "Price"), (date(2026, 3, 1), "north", 500, 4.5)])\nreturn main("big.xlsx", "b.xlsx") == "1 regions, 500 units, revenue 2,250.00 → b.xlsx"'],
          ],
          hint: 'Reuse your functions — <code>main</code> should be short. <code>f"{2250:,.2f}"</code> gives <code>2,250.00</code>.' },
      ],
    },
    {
      id: 'chartreport', e: '📊', title: 'Weekly chart report', level: 2, stage: 'work',
      intro: 'Every Monday the sales export lands in a folder. Your script reads it, totals by region and by week, draws <b>two charts</b> (a sorted bar chart and a weekly line chart), saves them as PNG files and builds the email to the team with both charts attached — ready to send. The charts appear under the output when you run it.',
      skills: ['csv', 'dicts', 'sorting', 'matplotlib', 'email'], lessons: ['csv-reports', 'dicts', 'charts', 'email-reports'],
      base: R`
import csv
from datetime import date
from email.message import EmailMessage
from pathlib import Path
import matplotlib
matplotlib.use("Agg")                 # no screen: draw straight into files
import matplotlib.pyplot as plt

# This week's export (made here, so the checks always see the same data).
SALES = """date,region,amount
2026-03-02,North,40.00
2026-03-03, west ,25.50
2026-03-05,North,50.00
2026-03-06,South,31.50
2026-03-09,West,34.50
2026-03-10,NORTH,62.00
2026-03-12,East,18.00
2026-03-16,North,47.50
2026-03-17,West,29.00
2026-03-19,South,40.00
"""
Path("sales.csv").write_text(SALES)
`,
      steps: [
        { t: 'Load the export', task: 'Write <code>load_sales(path)</code>: read the CSV with <code>csv.DictReader</code> and return a list of dicts with <code>date</code> (a real <code>date</code>), <code>region</code> (no spaces around, like <code>"West"</code>) and <code>amount</code> (a <code>float</code>). The sample has 10 rows.',
          todo: R`
def load_sales(path):
    rows = []
    with open(path, newline="") as f:
        for row in csv.DictReader(f):
            # TODO: append a dict with date (date.fromisoformat), region (.strip().title()) and amount (float)
            pass
    return rows
`,
          done: R`
def load_sales(path):
    rows = []
    with open(path, newline="") as f:
        for row in csv.DictReader(f):
            rows.append({
                "date": date.fromisoformat(row["date"]),
                "region": row["region"].strip().title(),
                "amount": float(row["amount"]),
            })
    return rows
`,
          demo: '\nrows = load_sales("sales.csv")\nprint(len(rows), "rows")\nprint(rows[1])\n',
          checks: [
            ['10 rows', 'len(load_sales("sales.csv")) == 10'],
            ['the first row', 'load_sales("sales.csv")[0] == {"date": date(2026, 3, 2), "region": "North", "amount": 40.0}'],
            ['" west " → "West", "NORTH" → "North"', 'r = load_sales("sales.csv")\nreturn r[1]["region"] == "West" and r[5]["region"] == "North"'],
            ['works on another file', 'Path("_other.csv").write_text("date,region,amount\\n2026-01-05,east,2.5\\n")\nreturn load_sales("_other.csv") == [{"date": date(2026, 1, 5), "region": "East", "amount": 2.5}]'],
          ],
          hint: '<code>date.fromisoformat("2026-03-02")</code> gives <code>date(2026, 3, 2)</code>. <code>" west ".strip().title()</code> gives <code>"West"</code>.' },
        { t: 'Totals by region', task: 'Write <code>by_region(rows)</code> → a list of <code>(region, total)</code> tuples, <b>biggest first</b>, totals rounded to 2 decimals. This is what the bar chart will show.',
          todo: R`
def by_region(rows):
    totals = {}
    # TODO: add up amount per region, then return (region, round(total, 2)) pairs, biggest first
    pass
`,
          done: R`
def by_region(rows):
    totals = {}
    for r in rows:
        totals[r["region"]] = totals.get(r["region"], 0) + r["amount"]
    pairs = [(region, round(total, 2)) for region, total in totals.items()]
    return sorted(pairs, key=lambda p: p[1], reverse=True)
`,
          demo: '\nfor region, total in by_region(load_sales("sales.csv")):\n    print(f"{region:6} {total:7.2f}")\n',
          checks: [
            ['North 199.50, West 89.00, South 71.50, East 18.00', 'by_region(load_sales("sales.csv")) == [("North", 199.5), ("West", 89.0), ("South", 71.5), ("East", 18.0)]'],
            ['biggest first on other data', 'rows = [{"region": "A", "amount": 1.0}, {"region": "B", "amount": 5.0}, {"region": "A", "amount": 0.5}]\nreturn by_region(rows) == [("B", 5.0), ("A", 1.5)]'],
            ['rounded to 2 decimals', 'by_region([{"region": "A", "amount": 0.1}, {"region": "A", "amount": 0.2}]) == [("A", 0.3)]'],
            ['no rows → empty list', 'by_region([]) == []'],
          ],
          hint: '<code>totals.get(region, 0) + amount</code> adds to the running total. Sort with <code>key=lambda p: p[1], reverse=True</code>.' },
        { t: 'Totals by week, in time order', task: 'Write <code>by_week(rows)</code> → a list of <code>(label, total)</code> tuples like <code>("W10", 147.0)</code>, one per ISO week, in <b>time order</b> (never by value!). Careful: as text, <code>"W10"</code> comes before <code>"W9"</code> — sort by the week <b>number</b>.',
          todo: R`
def by_week(rows):
    totals = {}       # week number -> total
    # TODO: week = r["date"].isocalendar().week; add up per week; return [("W" + str(week), round(total, 2)), ...] by week number
    pass
`,
          done: R`
def by_week(rows):
    totals = {}       # week number -> total
    for r in rows:
        week = r["date"].isocalendar().week
        totals[week] = totals.get(week, 0) + r["amount"]
    return [("W" + str(week), round(totals[week], 2)) for week in sorted(totals)]
`,
          demo: '\nfor label, total in by_week(load_sales("sales.csv")):\n    print(label, total)\n',
          checks: [
            ['W10 147.0, W11 114.5, W12 116.5', 'by_week(load_sales("sales.csv")) == [("W10", 147.0), ("W11", 114.5), ("W12", 116.5)]'],
            ['time order even when the rows are mixed up', 'rows = load_sales("sales.csv")[::-1]\nreturn [w for w, _ in by_week(rows)] == ["W10", "W11", "W12"]'],
            ['W9 comes before W10 (sorted as numbers)', 'rows = [{"date": date(2026, 3, 2), "amount": 1.0}, {"date": date(2026, 2, 27), "amount": 2.0}]\nreturn by_week(rows) == [("W9", 2.0), ("W10", 1.0)]'],
          ],
          hint: 'Keep the week <b>number</b> (an int) as the dict key and only make the <code>"W.."</code> label at the end: <code>sorted(totals)</code> then sorts 9 before 10.' },
        { t: 'The bar chart', task: 'Write <code>bar_chart(pairs, path)</code>: a horizontal bar chart (<code>ax.barh</code>) of the region totals, <b>biggest on top</b> (<code>ax.invert_yaxis()</code>), the number on each bar (<code>ax.bar_label(bars, fmt="%.1f", padding=3)</code>) and the title <code>Revenue by region</code>. Save it to <code>path</code>, close it, and return the figure.',
          todo: R`
def bar_chart(pairs, path):
    fig, ax = plt.subplots(figsize=(6, 3))
    # TODO: barh, bar_label, invert_yaxis, set_title
    fig.savefig(path, dpi=120, bbox_inches="tight")
    plt.close(fig)
    return fig
`,
          done: R`
def bar_chart(pairs, path):
    fig, ax = plt.subplots(figsize=(6, 3))
    bars = ax.barh([p[0] for p in pairs], [p[1] for p in pairs], color="#4f7cff")
    ax.bar_label(bars, fmt="%.1f", padding=3)
    ax.invert_yaxis()                     # biggest on top
    ax.margins(x=0.15)                    # room for the numbers at the bar ends
    ax.set_title("Revenue by region")
    fig.savefig(path, dpi=120, bbox_inches="tight")
    plt.close(fig)
    return fig
`,
          demo: '\nbar_chart(by_region(load_sales("sales.csv")), "by_region.png")\nprint("saved by_region.png")\n',
          checks: [
            ['a PNG file is saved', 'bar_chart([("A", 2.0), ("B", 1.0)], "_bar.png")\nreturn Path("_bar.png").read_bytes()[:4] == b"\\x89PNG"'],
            ['4 bars with the title "Revenue by region"', 'ax = bar_chart(by_region(load_sales("sales.csv")), "_bar.png").axes[0]\nreturn len(ax.patches) == 4 and ax.get_title() == "Revenue by region"'],
            ['biggest on top', 'bool(bar_chart([("A", 2.0), ("B", 1.0)], "_bar.png").axes[0].yaxis_inverted())'],
            ['the numbers 199.5, 89.0, 71.5, 18.0 on the bars', 'ax = bar_chart(by_region(load_sales("sales.csv")), "_bar.png").axes[0]\nreturn [t.get_text() for t in ax.texts] == ["199.5", "89.0", "71.5", "18.0"]'],
            ['the figure is closed (no memory left behind)', 'bar_chart([("A", 2.0)], "_bar.png")\nreturn plt.get_fignums() == []'],
          ],
          hint: 'Split the pairs into two lists: <code>[p[0] for p in pairs]</code> (names) and <code>[p[1] for p in pairs]</code> (totals). <code>ax.barh</code> returns the bars that <code>bar_label</code> needs.' },
        { t: 'The line chart', task: 'Write <code>line_chart(pairs, path)</code>: a line chart of the weekly totals with a dot on every week (<code>marker="o"</code>), the title <code>Revenue per week</code> and the y-axis label <code>Revenue</code>. Save, close, return the figure.',
          todo: R`
def line_chart(pairs, path):
    fig, ax = plt.subplots(figsize=(6, 3))
    # TODO: ax.plot with marker="o", set_title, set_ylabel
    fig.savefig(path, dpi=120, bbox_inches="tight")
    plt.close(fig)
    return fig
`,
          done: R`
def line_chart(pairs, path):
    fig, ax = plt.subplots(figsize=(6, 3))
    ax.plot([p[0] for p in pairs], [p[1] for p in pairs], marker="o", color="#22a06b")
    ax.set_title("Revenue per week")
    ax.set_ylabel("Revenue")
    ax.grid(axis="y", alpha=0.3)
    fig.savefig(path, dpi=120, bbox_inches="tight")
    plt.close(fig)
    return fig
`,
          demo: '\nline_chart(by_week(load_sales("sales.csv")), "by_week.png")\nprint("saved by_week.png")\n',
          checks: [
            ['one line through W10, W11, W12', 'line = line_chart(by_week(load_sales("sales.csv")), "_line.png").axes[0].lines\nreturn len(line) == 1 and [str(x) for x in line[0].get_xdata()] == ["W10", "W11", "W12"]'],
            ['the values 147.0, 114.5, 116.5', 'line = line_chart(by_week(load_sales("sales.csv")), "_line.png").axes[0].lines[0]\nreturn [float(y) for y in line.get_ydata()] == [147.0, 114.5, 116.5]'],
            ['dots, a title and a y label', 'ax = line_chart([("W1", 1.0), ("W2", 2.0)], "_line.png").axes[0]\nreturn ax.lines[0].get_marker() == "o" and ax.get_title() == "Revenue per week" and ax.get_ylabel() == "Revenue"'],
            ['a PNG is saved and the figure closed', 'line_chart([("W1", 1.0)], "_line.png")\nreturn Path("_line.png").read_bytes()[:4] == b"\\x89PNG" and plt.get_fignums() == []'],
          ],
          hint: 'Same shape as the bar chart, with <code>ax.plot(names, values, marker="o")</code> instead of <code>ax.barh</code>.' },
        { t: 'The Monday email', task: 'Write <code>make_report(csv_path)</code>: load → totals → both charts (<code>by_region.png</code>, <code>by_week.png</code>) → an <code>EmailMessage</code> to <code>team@example.com</code> with the subject <code>Weekly sales: 378.00</code> (the total, with a thousands comma and 2 decimals), a short text naming the best region, and <b>both PNGs attached</b> (<code>maintype="image", subtype="png"</code>). Return the message — sending is the email lesson’s job.',
          todo: R`
def make_report(csv_path):
    rows = load_sales(csv_path)
    regions = by_region(rows)
    weeks = by_week(rows)
    # TODO: draw both charts, build the EmailMessage (From, To, Subject, set_content), attach both PNGs, return it
    pass
`,
          done: R`
def make_report(csv_path):
    rows = load_sales(csv_path)
    regions = by_region(rows)
    weeks = by_week(rows)
    bar_chart(regions, "by_region.png")
    line_chart(weeks, "by_week.png")
    total = sum(t for _, t in regions)
    best, best_total = regions[0]

    msg = EmailMessage()
    msg["From"] = "reports@example.com"
    msg["To"] = "team@example.com"
    msg["Subject"] = f"Weekly sales: {total:,.2f}"
    msg.set_content(f"Hi team,\n\nTotal revenue: {total:,.2f}. Best region: {best} ({best_total:,.2f}).\nThe two charts are attached.\n\nThe report bot")
    for name in ["by_region.png", "by_week.png"]:
        msg.add_attachment(Path(name).read_bytes(), maintype="image", subtype="png", filename=name)
    return msg
`,
          demo: '\nmsg = make_report("sales.csv")\nprint(msg["Subject"])\nprint(msg.get_body().get_content())\nfor part in msg.iter_attachments():\n    print("📎", part.get_filename(), part.get_content_type())\n',
          checks: [
            ['subject "Weekly sales: 378.00"', 'make_report("sales.csv")["Subject"] == "Weekly sales: 378.00"'],
            ['sent to team@example.com', 'make_report("sales.csv")["To"] == "team@example.com"'],
            ['the text names the best region (North)', '"North" in make_report("sales.csv").get_body().get_content()'],
            ['both charts attached as image/png', 'm = make_report("sales.csv")\nreturn [(p.get_filename(), p.get_content_type()) for p in m.iter_attachments()] == [("by_region.png", "image/png"), ("by_week.png", "image/png")]'],
            ['thousands comma on a bigger week', 'Path("_big.csv").write_text("date,region,amount\\n2026-03-02,North,1500\\n2026-03-03,West,250.5\\n")\nok = make_report("_big.csv")["Subject"] == "Weekly sales: 1,750.50"\nmake_report("sales.csv")      # put this week\'s charts back\nreturn ok'],
          ],
          hint: 'Reuse every function you wrote. <code>f"{1750.5:,.2f}"</code> gives <code>1,750.50</code>. <code>Path(name).read_bytes()</code> gives the PNG bytes for <code>add_attachment</code>.' },
      ],
    },
    {
      id: 'cleanexport', e: '🧹', title: 'Clean the monthly export', level: 2, stage: 'work',
      intro: 'The monthly sales export is a mess: extra spaces, CAPITALS, <code>"1,200.50"</code> and <code>$310</code> as text, <code>N/A</code>, three date formats, an empty row, a duplicate, and two rows that are simply broken. Your script cleans every column, drops what cannot be used (and <b>counts why</b>), and writes <b>export_clean.csv</b> with one honest report line.',
      skills: ['strings', 'exceptions', 'datetime', 'sets', 'csv'], lessons: ['cleaning', 'exceptions', 'datetime', 'csv-reports'],
      base: R`
import csv
from datetime import datetime
from pathlib import Path

# This month's export (made here, so the checks always see the same data).
EXPORT = """date,customer,region,amount
2026-03-02, asha kumar ,north,"1,200.50"
02/03/2026,Asha Kumar,NORTH,1200.50
3 Mar 2026,Ravi Shah,South,$310
,,,
2026-03-04,meena iyer,west,N/A
2026-03-05,Ben  Thomas,West,12 kg
2026-03-06,Ravi Shah,south,95
yesterday,Old Row,East,40
"""
Path("export.csv").write_text(EXPORT)

def read_rows(path):
    with open(path, newline="") as f:
        return list(csv.DictReader(f))
`,
      steps: [
        { t: 'Clean text', task: 'Write <code>clean_text(s)</code>: no spaces at the ends, one space between words, and each word with a capital — <code>" asha kumar "</code> → <code>"Asha Kumar"</code>, <code>"NORTH"</code> → <code>"North"</code>.',
          todo: R`
def clean_text(s):
    # TODO: one space between words, none at the ends, Title Case
    return s
`,
          done: R`
def clean_text(s):
    return " ".join(s.split()).title()
`,
          demo: '\nfor raw in [" asha kumar ", "NORTH", "Ben  Thomas"]:\n    print(repr(raw), "->", repr(clean_text(raw)))\n',
          checks: [
            ['" asha kumar " → "Asha Kumar"', 'clean_text(" asha kumar ") == "Asha Kumar"'],
            ['"NORTH" → "North"', 'clean_text("NORTH") == "North"'],
            ['"Ben  Thomas" (two spaces) → "Ben Thomas"', 'clean_text("Ben  Thomas") == "Ben Thomas"'],
            ['empty stays empty', 'clean_text("   ") == ""'],
          ],
          hint: '<code>s.split()</code> with no argument drops every run of spaces; <code>" ".join(...)</code> puts back one; <code>.title()</code> adds the capitals.' },
        { t: 'Text → numbers', task: 'Write <code>to_number(text)</code>: remove <code>,</code> and <code>$</code> and return a <code>float</code>. Empty or <code>N/A</code> → <code>None</code> (unknown, not 0). Anything else that is not a number → raise <code>ValueError("bad number: ...")</code> with the text in it.',
          todo: R`
def to_number(text):
    s = text.strip().replace(",", "").replace("$", "")
    # TODO: "" or "N/A" -> None; float(s); if float fails: raise ValueError(f"bad number: {text!r}")
    return float(s)
`,
          done: R`
def to_number(text):
    s = text.strip().replace(",", "").replace("$", "")
    if s in ("", "N/A"):
        return None                       # unknown, not 0
    try:
        return float(s)
    except ValueError:
        raise ValueError(f"bad number: {text!r}") from None
`,
          demo: '\nfor raw in ["1,200.50", "$310", "N/A", "12 kg"]:\n    try:\n        print(repr(raw), "->", to_number(raw))\n    except ValueError as e:\n        print(repr(raw), "->", e)\n',
          checks: [
            ['"1,200.50" → 1200.5 and "$310" → 310.0', 'to_number("1,200.50") == 1200.5 and to_number("$310") == 310.0'],
            ['"N/A" and "" → None', 'to_number("N/A") is None and to_number("") is None'],
            ['"12 kg" → ValueError that starts with "bad number"', 'try:\n    to_number("12 kg")\nexcept ValueError as e:\n    return str(e).startswith("bad number")\nreturn False'],
          ],
          hint: 'Check for <code>""</code> and <code>"N/A"</code> <b>before</b> <code>float()</code>. Wrap <code>float(s)</code> in <code>try/except ValueError</code> and raise your own, clearer error.' },
        { t: 'Text → dates', task: 'Write <code>parse_date(text)</code> for the three formats in this export: <code>2026-03-02</code>, <code>02/03/2026</code> (day first) and <code>3 Mar 2026</code>. Anything else → <code>ValueError("bad date: ...")</code>.',
          todo: R`
FORMATS = ("%Y-%m-%d",)        # TODO: add the other two formats of this export

def parse_date(text):
    for fmt in FORMATS:
        try:
            return datetime.strptime(text.strip(), fmt).date()
        except ValueError:
            pass
    # TODO: raise ValueError(f"bad date: {text!r}")
`,
          done: R`
FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%d %b %Y")

def parse_date(text):
    for fmt in FORMATS:
        try:
            return datetime.strptime(text.strip(), fmt).date()
        except ValueError:
            pass                          # not this format, try the next
    raise ValueError(f"bad date: {text!r}")
`,
          demo: '\nfor raw in ["2026-03-02", "02/03/2026", "3 Mar 2026", "yesterday"]:\n    try:\n        print(f"{raw!r:13} -> {parse_date(raw)}")\n    except ValueError as e:\n        print(f"{raw!r:13} -> {e}")\n',
          checks: [
            ['all three formats', 'from datetime import date\nreturn [parse_date(t) for t in ["2026-03-02", "02/03/2026", "3 Mar 2026"]] == [date(2026, 3, 2), date(2026, 3, 2), date(2026, 3, 3)]'],
            ['"02/03/2026" is 2 March (day first)', 'parse_date("02/03/2026").month == 3'],
            ['"yesterday" → ValueError that starts with "bad date"', 'try:\n    parse_date("yesterday")\nexcept ValueError as e:\n    return str(e).startswith("bad date")\nreturn False'],
          ],
          hint: '<code>"%d/%m/%Y"</code> is day/month/year; <code>"%d %b %Y"</code> reads <code>3 Mar 2026</code>. After the loop, nothing matched — that is where the <code>raise</code> goes.' },
        { t: 'Clean one row', task: 'Write <code>clean_row(row)</code>: take one row dict from the CSV and return a new dict with <code>date</code>, <code>customer</code>, <code>region</code> and <code>amount</code> cleaned by your three functions. Bad values simply let the <code>ValueError</code> through.',
          todo: R`
def clean_row(row):
    # TODO: return {"date": ..., "customer": ..., "region": ..., "amount": ...}
    pass
`,
          done: R`
def clean_row(row):
    return {
        "date": parse_date(row["date"]),
        "customer": clean_text(row["customer"]),
        "region": clean_text(row["region"]),
        "amount": to_number(row["amount"]),
    }
`,
          demo: '\nrows = read_rows("export.csv")\nprint(clean_row(rows[0]))\nprint(clean_row(rows[2]))\n',
          checks: [
            ['the first row, cleaned', 'from datetime import date\nreturn clean_row(read_rows("export.csv")[0]) == {"date": date(2026, 3, 2), "customer": "Asha Kumar", "region": "North", "amount": 1200.5}'],
            ['rows 1 and 2 are now the same sale', 'r = read_rows("export.csv")\nreturn clean_row(r[0]) is not None and clean_row(r[0]) == clean_row(r[1])'],
            ['N/A amount → None', 'clean_row(read_rows("export.csv")[4])["amount"] is None'],
            ['a bad row raises ValueError', 'try:\n    clean_row(read_rows("export.csv")[5])\nexcept ValueError:\n    return True\nreturn False'],
          ],
          hint: 'Just call the three functions: <code>parse_date(row["date"])</code>, <code>clean_text(row["customer"])</code>… Do not catch the error here — the next step decides what to do with bad rows.' },
        { t: 'Clean them all — and count why', task: 'Write <code>clean_all(rows)</code> → <code>(clean, report)</code>. Skip empty rows (every value blank), skip rows that raise <code>ValueError</code> (count them under <code>"bad number"</code> or <code>"bad date"</code> — the start of the error message), and skip duplicates <b>after</b> cleaning. <code>report</code> counts each reason.',
          todo: R`
def clean_all(rows):
    clean, seen = [], set()
    report = {"empty": 0, "duplicate": 0, "bad number": 0, "bad date": 0}
    for row in rows:
        # TODO: empty? -> count, continue
        # TODO: c = clean_row(row); on ValueError e: report[str(e).split(":")[0]] += 1, continue
        # TODO: key = tuple(c.values()); duplicate? -> count, continue; else remember it and keep c
        pass
    return clean, report
`,
          done: R`
def clean_all(rows):
    clean, seen = [], set()
    report = {"empty": 0, "duplicate": 0, "bad number": 0, "bad date": 0}
    for row in rows:
        if not any(v.strip() for v in row.values()):
            report["empty"] += 1              # a ",,," line: DictReader keeps it
            continue
        try:
            c = clean_row(row)
        except ValueError as e:
            report[str(e).split(":")[0]] += 1   # "bad number" or "bad date"
            continue
        key = tuple(c.values())              # a tuple can go in a set
        if key in seen:
            report["duplicate"] += 1
            continue
        seen.add(key)
        clean.append(c)
    return clean, report
`,
          demo: '\nclean, report = clean_all(read_rows("export.csv"))\nfor c in clean:\n    print(c["date"], c["customer"], c["region"], c["amount"])\nprint(report)\n',
          checks: [
            ['4 rows kept', 'len(clean_all(read_rows("export.csv"))[0]) == 4'],
            ['the report: 1 empty, 1 duplicate, 1 bad number, 1 bad date', 'clean_all(read_rows("export.csv"))[1] == {"empty": 1, "duplicate": 1, "bad number": 1, "bad date": 1}'],
            ['kept customers in order', '[c["customer"] for c in clean_all(read_rows("export.csv"))[0]] == ["Asha Kumar", "Ravi Shah", "Meena Iyer", "Ravi Shah"]'],
            ['no rows → nothing kept, all counts 0', 'clean_all([]) == ([], {"empty": 0, "duplicate": 0, "bad number": 0, "bad date": 0})'],
          ],
          hint: '<code>any(v.strip() for v in row.values())</code> is False only when every value is blank. Ravi Shah appears twice but on different days with different amounts — that is <b>not</b> a duplicate.' },
        { t: 'Write the clean file and the report line', task: 'Write <code>main(in_path, out_path)</code>: read, clean, write <code>out_path</code> with <code>csv.DictWriter</code> (dates as <code>2026-03-02</code>, unknown amounts as an empty cell), and return <code>kept 4 of 8 rows (empty 1, duplicate 1, bad number 1, bad date 1) → export_clean.csv</code> — listing only reasons with a count above 0.',
          todo: R`
def main(in_path, out_path):
    rows = read_rows(in_path)
    clean, report = clean_all(rows)
    # TODO: write out_path with DictWriter (header: date, customer, region, amount)
    # TODO: return "kept N of M rows (reason n, ...) → out_path"
    pass
`,
          done: R`
def main(in_path, out_path):
    rows = read_rows(in_path)
    clean, report = clean_all(rows)
    with open(out_path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["date", "customer", "region", "amount"])
        w.writeheader()
        for c in clean:
            w.writerow({**c, "date": c["date"].isoformat(), "amount": "" if c["amount"] is None else c["amount"]})
    why = ", ".join(f"{reason} {n}" for reason, n in report.items() if n)
    return f"kept {len(clean)} of {len(rows)} rows ({why}) → {out_path}"
`,
          demo: '\nprint(main("export.csv", "export_clean.csv"))\nprint(Path("export_clean.csv").read_text())\n',
          checks: [
            ['the report line', 'main("export.csv", "_clean.csv") == "kept 4 of 8 rows (empty 1, duplicate 1, bad number 1, bad date 1) → _clean.csv"'],
            ['the clean file has a header and 4 rows', 'Path("_clean.csv").unlink(missing_ok=True)   # no old file from an earlier run\nmain("export.csv", "_clean.csv")\nreturn len(Path("_clean.csv").read_text().splitlines()) == 5'],
            ['dates as 2026-03-02, unknown amount as an empty cell', 'Path("_clean.csv").unlink(missing_ok=True)   # no old file from an earlier run\nmain("export.csv", "_clean.csv")\nrows = read_rows("_clean.csv")\nreturn rows[0]["date"] == "2026-03-02" and rows[2]["amount"] == ""'],
            ['only reasons that happened are listed', 'Path("_ok.csv").write_text("date,customer,region,amount\\n2026-01-05,a,b,1\\n,,,\\n")\nreturn main("_ok.csv", "_o.csv") == "kept 1 of 2 rows (empty 1) → _o.csv"'],
          ],
          hint: '<code>{**c, "date": ...}</code> copies the dict and replaces one key. Build the reasons with <code>", ".join(f"{reason} {n}" for reason, n in report.items() if n)</code>.' },
      ],
    },
    {
      id: 'pandasreport', e: '🐼', title: 'Sales summary with pandas', level: 2, stage: 'work',
      intro: 'The same kind of weekly report you built with loops — now in <b>pandas</b>. You load a CSV with messy regions and amounts like <code>"1,450"</code> and <code>N/A</code>, add a month column, list the big orders, summarise each region, and save a <b>region × month</b> table to <b>report.csv</b>. Most steps are 2–3 lines.',
      skills: ['pandas', 'DataFrame', 'groupby', 'pivot_table'], lessons: ['pandas', 'cleaning', 'csv-reports', 'datetime'],
      base: R`
from pathlib import Path
import pandas as pd

# This quarter's sales (made here, so the checks always see the same data).
SALES = """date,region,product,amount
2026-01-05,North,Pens,120
2026-01-09, south,Bags,"1,450"
2026-01-15,North,Bags,300
2026-02-02,West,Pens,80
2026-02-11,NORTH,Pens,150
2026-02-20,South,Lamps,N/A
2026-03-03,West,Bags,410
2026-03-18,North,Lamps,60
2026-03-25,South,Bags,450
"""
Path("sales.csv").write_text(SALES)
`,
      steps: [
        { t: 'Load the CSV and clean the region', task: 'Write <code>load(path)</code>: read the CSV with <code>pd.read_csv</code>, then clean the <code>region</code> column for every row at once — no spaces at the ends, Title Case — so <code>" south"</code> and <code>"NORTH"</code> become <code>"South"</code> and <code>"North"</code>.',
          todo: R`
def load(path):
    df = pd.read_csv(path)
    # TODO: clean df["region"] with .str.strip() and .str.title()
    return df
`,
          done: R`
def load(path):
    df = pd.read_csv(path)
    df["region"] = df["region"].str.strip().str.title()
    return df
`,
          demo: '\ndf = load("sales.csv")\nprint(df.shape)\nprint(df.head(3).to_string())\nprint(df["region"].unique().tolist())\n',
          checks: [
            ['9 rows and 4 columns', 'load("sales.csv").shape == (9, 4)'],
            ['only 3 regions: North, South, West', 'sorted(load("sales.csv")["region"].unique().tolist()) == ["North", "South", "West"]'],
            ['row 2 is "South" (it was " south")', 'bool(load("sales.csv").loc[1, "region"] == "South")'],
          ],
          hint: '<code>.str</code> gives the normal string methods for a whole column: <code>df["region"].str.strip().str.title()</code>. Assign it back with <code>df["region"] = ...</code>.' },
        { t: 'Amounts → numbers', task: 'Write <code>clean_amounts(df)</code>: the <code>amount</code> column is text because of <code>"1,450"</code>. Remove the commas and turn it into numbers with <code>pd.to_numeric(..., errors="coerce")</code>. <code>N/A</code> becomes NaN (missing) — not 0. Return <code>df</code>.',
          todo: R`
def clean_amounts(df):
    text = df["amount"].astype(str)
    # TODO: remove "," with .str.replace, then df["amount"] = pd.to_numeric(..., errors="coerce")
    return df
`,
          done: R`
def clean_amounts(df):
    text = df["amount"].astype(str).str.replace(",", "")
    df["amount"] = pd.to_numeric(text, errors="coerce")   # N/A -> NaN (missing)
    return df
`,
          demo: '\ndf = clean_amounts(load("sales.csv"))\nprint(df["amount"].tolist())\nprint("total:", df["amount"].sum(), "| missing:", df["amount"].isna().sum())\n',
          checks: [
            ['amount is a number column now', 'bool(pd.api.types.is_numeric_dtype(clean_amounts(load("sales.csv"))["amount"]))'],
            ['"1,450" → 1450', 'bool(clean_amounts(load("sales.csv")).loc[1, "amount"] == 1450)'],
            ['exactly 1 missing amount (the N/A), not 0', 'df = clean_amounts(load("sales.csv"))\nreturn bool(pd.api.types.is_numeric_dtype(df["amount"])) and int(df["amount"].isna().sum()) == 1 and not bool((df["amount"] == 0).any())'],
            ['total of the known amounts is 3020', 'float(clean_amounts(load("sales.csv"))["amount"].sum()) == 3020'],
          ],
          hint: '<code>.astype(str)</code> first, so <code>.str</code> works even if some values were read as numbers. <code>errors="coerce"</code> turns anything that is not a number into NaN.' },
        { t: 'Dates → a month column', task: 'Write <code>add_month(df)</code>: add a column <code>month</code> like <code>"2026-01"</code> from the <code>date</code> column (<code>pd.to_datetime</code>, then <code>.dt.strftime("%Y-%m")</code>). Also write <code>prepare(path)</code> that does all three steps.',
          todo: R`
def add_month(df):
    # TODO: df["month"] = pd.to_datetime(df["date"]).dt.strftime(...)
    return df

def prepare(path):
    # TODO: load, clean the amounts, add the month
    return load(path)
`,
          done: R`
def add_month(df):
    df["month"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m")   # "2026-01" sorts in time order
    return df

def prepare(path):
    return add_month(clean_amounts(load(path)))
`,
          demo: '\ndf = prepare("sales.csv")\nprint(df.to_string())\n',
          checks: [
            ['a "month" column like "2026-01"', 'bool(prepare("sales.csv").loc[0, "month"] == "2026-01")'],
            ['3 months: 2026-01, 2026-02, 2026-03', 'sorted(prepare("sales.csv")["month"].unique().tolist()) == ["2026-01", "2026-02", "2026-03"]'],
            ['prepare also cleans region and amount', 'df = prepare("sales.csv")\nreturn bool(df.loc[1, "region"] == "South" and df.loc[1, "amount"] == 1450)'],
          ],
          hint: '<code>pd.to_datetime(df["date"])</code> makes real dates; <code>.dt</code> gives date methods for the whole column. <code>"%Y-%m"</code> = year-month, which sorts correctly (unlike "Jan", "Feb").' },
        { t: 'The big orders', task: 'Write <code>big_orders(df, min_amount)</code>: keep rows with <code>amount &gt;= min_amount</code>, biggest first, numbered 0, 1, 2… again. Rows with a missing amount must not appear.',
          todo: R`
def big_orders(df, min_amount):
    big = df    # TODO: keep only rows where df["amount"] >= min_amount
    # TODO: sort biggest first and reset the index
    return big
`,
          done: R`
def big_orders(df, min_amount):
    big = df[df["amount"] >= min_amount]
    return big.sort_values("amount", ascending=False).reset_index(drop=True)
`,
          demo: '\ndf = prepare("sales.csv")\nprint(big_orders(df, 300)[["date", "region", "amount"]].to_string())\n',
          checks: [
            ['amounts ≥ 300, biggest first', 'big_orders(prepare("sales.csv"), 300)["amount"].tolist() == [1450, 450, 410, 300]'],
            ['numbered 0, 1, 2, 3 again', 'big_orders(prepare("sales.csv"), 300).index.tolist() == [0, 1, 2, 3]'],
            ['the missing amount is never a big order', 'len(big_orders(prepare("sales.csv"), 0)) == 8'],
            ['nothing that big → an empty table', 'len(big_orders(prepare("sales.csv"), 10_000)) == 0'],
          ],
          hint: 'Filter: <code>df[df["amount"] &gt;= min_amount]</code> (NaN &gt;= anything is False, so missing rows drop out by themselves). Then <code>.sort_values("amount", ascending=False).reset_index(drop=True)</code>.' },
        { t: 'One line per region', task: 'Write <code>region_summary(df)</code>: one row per region with three columns — <code>total</code> (sum), <code>orders</code> (count) and <code>average</code> (mean) of <code>amount</code> — rounded to 1 decimal, biggest total first.',
          todo: R`
def region_summary(df):
    groups = df.groupby("region")["amount"]
    # TODO: summary = groups.agg(total="sum", orders="count", average="mean")
    # TODO: round to 1 decimal and sort by "total", biggest first
    return groups.sum()
`,
          done: R`
def region_summary(df):
    groups = df.groupby("region")["amount"]
    summary = groups.agg(total="sum", orders="count", average="mean")
    return summary.round(1).sort_values("total", ascending=False)
`,
          demo: '\nprint(region_summary(prepare("sales.csv")).to_string())\n',
          checks: [
            ['columns total, orders, average', 'region_summary(prepare("sales.csv")).columns.tolist() == ["total", "orders", "average"]'],
            ['biggest total first: South, North, West', 'region_summary(prepare("sales.csv")).index.tolist() == ["South", "North", "West"]'],
            ['South: 2 orders with a known amount (count skips N/A)', 'bool(region_summary(prepare("sales.csv")).loc["South", "orders"] == 2)'],
            ['North average 157.5', 'bool(region_summary(prepare("sales.csv")).loc["North", "average"] == 157.5)'],
          ],
          hint: '<code>.agg(total="sum", orders="count", average="mean")</code> names the new columns. South has 3 rows but one amount is missing, so <code>count</code> gives 2 — and its average is 1900 / 2.' },
        { t: 'Save a region × month table', task: 'Write <code>save_report(df, path)</code>: a <code>pivot_table</code> with regions down, months across, the sum of <code>amount</code> in each cell, 0 where there were no sales, whole numbers. Save it with <code>to_csv(path)</code> (keep the index — it is the region) and return <code>3 regions × 3 months → report.csv</code>.',
          todo: R`
def save_report(df, path):
    table = df.pivot_table(index="region", columns="month", values="amount", aggfunc="sum")
    # TODO: 0 for empty cells (fill_value=0), whole numbers (.astype(int)), save with to_csv
    # TODO: return f"{rows} regions × {columns} months → {path}"  (table.shape)
    pass
`,
          done: R`
def save_report(df, path):
    table = df.pivot_table(index="region", columns="month", values="amount", aggfunc="sum", fill_value=0)
    table = table.astype(int)
    table.to_csv(path)                    # keep the index: it is the region column
    return f"{table.shape[0]} regions × {table.shape[1]} months → {path}"
`,
          demo: '\nprint(save_report(prepare("sales.csv"), "report.csv"))\nprint(Path("report.csv").read_text())\n',
          checks: [
            ['the report line', 'save_report(prepare("sales.csv"), "_report.csv") == "3 regions × 3 months → _report.csv"'],
            ['the file: a region column and 3 months', 'Path("_report.csv").unlink(missing_ok=True)   # no old file from an earlier run\nsave_report(prepare("sales.csv"), "_report.csv")\nreturn Path("_report.csv").read_text().splitlines()[0] == "region,2026-01,2026-02,2026-03"'],
            ['North in January is 420, South in February is 0', 'Path("_report.csv").unlink(missing_ok=True)\nsave_report(prepare("sales.csv"), "_report.csv")\nback = pd.read_csv("_report.csv", index_col="region")\nreturn bool(back.loc["North", "2026-01"] == 420 and back.loc["South", "2026-02"] == 0)'],
            ['whole numbers in the file (no 420.0)', 'Path("_report.csv").unlink(missing_ok=True)\nsave_report(prepare("sales.csv"), "_report.csv")\nreturn ".0" not in Path("_report.csv").read_text()'],
          ],
          hint: '<code>fill_value=0</code> fills cells with no sales. <code>table.shape</code> is (rows, columns). Do not use <code>index=False</code> here: the index is the region name.' },
      ],
    },
    {
      id: 'inboxinvoices', e: '🎯', title: 'Invoices from the inbox', level: 2, stage: 'work',
      intro: 'Your inbox export has one email per line — invoice numbers in any case (<code>INV-2041</code>, <code>inv-2042</code>), due dates as <code>05/03/2026</code>, amounts like <code>Rs 1,250.50</code> or <code>TBC</code>, and emails that are not invoices at all. With <b>regular expressions</b> your script pulls out each part, skips what is not an invoice, and writes <b>invoices.csv</b> with a total line.',
      skills: ['re', 'groups', 'IGNORECASE', 'csv'], lessons: ['regex', 'strings', 'csv-reports', 'datetime'],
      base: R`
import csv
import re
from pathlib import Path

# The inbox export (made here, so the checks always see the same data).
INBOX = """From: asha@shop.in | Subject: Invoice INV-2041 due 05/03/2026 | Amount: Rs 1,250.50
From: RAVI@Mail.com | Subject: re: invoice inv-2042, due 12/03/2026 | Amount: Rs 310
From: meena@shop.in | Subject: Lunch on Friday?
From: ben.t@mail.com | Subject: INVOICE INV-2043 due 31/03/2026 | Amount: Rs 12,000
From: old@shop.in | Subject: Invoice INV-2044 | Amount: TBC
"""
Path("inbox.txt").write_text(INBOX)

def read_lines(path):
    return [line for line in Path(path).read_text().splitlines() if line.strip()]
`,
      steps: [
        { t: 'Find the invoice number', task: 'Write <code>find_invoice(line)</code>: find a number like <code>INV-2041</code> in <b>any case</b> (<code>inv-2042</code> too) and return it in capitals. No invoice → <code>None</code>.',
          todo: R`
def find_invoice(line):
    m = re.search(r"INV-\d+", line)
    # TODO: also match "inv-2042" (flags=re.I), return None when there is no match, and return it in CAPITALS
    return m.group()
`,
          done: R`
def find_invoice(line):
    m = re.search(r"INV-\d+", line, flags=re.I)   # any case: INV, inv, Inv
    if m is None:
        return None
    return m.group().upper()
`,
          demo: '\nfor line in read_lines("inbox.txt"):\n    print(find_invoice(line))\n',
          checks: [
            ['"Invoice INV-2041 …" → "INV-2041"', 'find_invoice(read_lines("inbox.txt")[0]) == "INV-2041"'],
            ['"invoice inv-2042" → "INV-2042" (capitals)', 'find_invoice(read_lines("inbox.txt")[1]) == "INV-2042"'],
            ['an email without an invoice → None', 'find_invoice("Subject: Lunch on Friday?") is None'],
            ['all four invoices in the inbox', '[find_invoice(l) for l in read_lines("inbox.txt")] == ["INV-2041", "INV-2042", None, "INV-2043", "INV-2044"]'],
          ],
          hint: 'Pass <code>flags=re.I</code> to ignore case. <code>re.search</code> gives <code>None</code> when nothing matches — check that <b>before</b> <code>.group()</code>.' },
        { t: 'The sender’s email', task: 'Write <code>find_sender(line)</code>: the email address after <code>From:</code>, in <b>small letters</b> (<code>RAVI@Mail.com</code> → <code>ravi@mail.com</code>). Dots in the name must stay: <code>ben.t@mail.com</code>.',
          todo: R`
def find_sender(line):
    m = re.search(r"From:\s*(\w+)@(\w+)", line)
    # TODO: allow dots in the name and the domain ([\w.]+), use ONE group for the whole address, return it lower-case
    return m.group(1)
`,
          done: R`
def find_sender(line):
    m = re.search(r"From:\s*([\w.]+@[\w.]+)", line)   # one group = the whole address
    return m.group(1).lower() if m else None
`,
          demo: '\nfor line in read_lines("inbox.txt"):\n    print(find_sender(line))\n',
          checks: [
            ['asha@shop.in', 'find_sender(read_lines("inbox.txt")[0]) == "asha@shop.in"'],
            ['RAVI@Mail.com → ravi@mail.com', 'find_sender(read_lines("inbox.txt")[1]) == "ravi@mail.com"'],
            ['a dot in the name: ben.t@mail.com', 'find_sender(read_lines("inbox.txt")[3]) == "ben.t@mail.com"'],
          ],
          hint: '<code>[\\w.]+</code> = letters, digits, <code>_</code> <b>or dots</b>. Put the whole address in one group: <code>([\\w.]+@[\\w.]+)</code>, then <code>.lower()</code>.' },
        { t: 'Due date → ISO', task: 'Write <code>find_due(line)</code>: find a date like <code>05/03/2026</code> (day first) and return it as <code>2026-03-05</code>. No date → <code>None</code>.',
          todo: R`
def find_due(line):
    # TODO: three groups (\d{2})/(\d{2})/(\d{4}) -> f"{year}-{month}-{day}"; None when there is no date
    return None
`,
          done: R`
def find_due(line):
    m = re.search(r"(\d{2})/(\d{2})/(\d{4})", line)
    if not m:
        return None
    day, month, year = m.groups()
    return f"{year}-{month}-{day}"
`,
          demo: '\nfor line in read_lines("inbox.txt"):\n    print(find_due(line))\n',
          checks: [
            ['05/03/2026 → 2026-03-05', 'find_due(read_lines("inbox.txt")[0]) == "2026-03-05"'],
            ['31/03/2026 → 2026-03-31', 'find_due(read_lines("inbox.txt")[3]) == "2026-03-31"'],
            ['no date → None', 'find_due(read_lines("inbox.txt")[4]) is None'],
          ],
          hint: '<code>m.groups()</code> gives all groups as a tuple: <code>("05", "03", "2026")</code>. Day comes first in this inbox.' },
        { t: 'Amount → a number', task: 'Write <code>find_amount(line)</code>: the number after <code>Rs</code> as a <code>float</code> — <code>Rs 1,250.50</code> → <code>1250.5</code>, <code>Rs 12,000</code> → <code>12000.0</code>. <code>TBC</code> or no amount → <code>None</code>.',
          todo: R`
def find_amount(line):
    m = re.search(r"Rs\s*(\d+)", line)
    # TODO: allow commas and decimals in the number, remove the commas, return a float (or None)
    return int(m.group(1))
`,
          done: R`
def find_amount(line):
    m = re.search(r"Rs\s*([\d,]+(?:\.\d+)?)", line)   # (?:...) = brackets that are not a group
    if not m:
        return None
    return float(m.group(1).replace(",", ""))
`,
          demo: '\nfor line in read_lines("inbox.txt"):\n    print(find_amount(line))\n',
          checks: [
            ['Rs 1,250.50 → 1250.5', 'find_amount(read_lines("inbox.txt")[0]) == 1250.5'],
            ['Rs 12,000 → 12000.0 (a float)', 'a = find_amount(read_lines("inbox.txt")[3])\nreturn a == 12000.0 and isinstance(a, float)'],
            ['TBC → None', 'find_amount(read_lines("inbox.txt")[4]) is None'],
          ],
          hint: '<code>[\\d,]+</code> = digits and commas; <code>(?:\\.\\d+)?</code> = an optional decimal part that is <b>not</b> its own group. Then <code>.replace(",", "")</code> and <code>float()</code>.' },
        { t: 'One line → one invoice', task: 'Write <code>parse_line(line)</code>: a dict with <code>invoice</code>, <code>sender</code>, <code>due</code> and <code>amount</code> — or <code>None</code> when the line has <b>no invoice number</b> (so the lunch email is skipped).',
          todo: R`
def parse_line(line):
    # TODO: None when there is no invoice; otherwise a dict with invoice, sender, due, amount
    return {"invoice": find_invoice(line)}
`,
          done: R`
def parse_line(line):
    invoice = find_invoice(line)
    if invoice is None:
        return None                        # not an invoice email
    return {"invoice": invoice, "sender": find_sender(line), "due": find_due(line), "amount": find_amount(line)}
`,
          demo: '\nfor line in read_lines("inbox.txt"):\n    print(parse_line(line))\n',
          checks: [
            ['the first line, all four parts', 'parse_line(read_lines("inbox.txt")[0]) == {"invoice": "INV-2041", "sender": "asha@shop.in", "due": "2026-03-05", "amount": 1250.5}'],
            ['the lunch email → None', 'parse_line(read_lines("inbox.txt")[2]) is None'],
            ['missing parts stay None', 'parse_line(read_lines("inbox.txt")[4]) == {"invoice": "INV-2044", "sender": "old@shop.in", "due": None, "amount": None}'],
          ],
          hint: 'Find the invoice first and return <code>None</code> early. The other three functions already give <code>None</code> for missing parts.' },
        { t: 'Write invoices.csv and a total line', task: 'Write <code>main(in_path, out_path)</code>: parse every line, keep the invoices, write them with <code>csv.DictWriter</code> (an unknown due or amount must be an <b>empty cell</b>) and return <code>4 invoices, total Rs 13,560.50, 1 without amount → invoices.csv</code>.',
          todo: R`
def main(in_path, out_path):
    invoices = [parse_line(line) for line in read_lines(in_path)]
    # TODO: drop the None rows, write out_path (header: invoice, sender, due, amount), build the summary line
    pass
`,
          done: R`
def main(in_path, out_path):
    invoices = [inv for inv in map(parse_line, read_lines(in_path)) if inv]
    with open(out_path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["invoice", "sender", "due", "amount"])
        w.writeheader()
        w.writerows(invoices)              # csv writes None as an empty cell by itself
    known = [inv["amount"] for inv in invoices if inv["amount"] is not None]
    missing = len(invoices) - len(known)
    return f"{len(invoices)} invoices, total Rs {sum(known):,.2f}, {missing} without amount → {out_path}"
`,
          demo: '\nprint(main("inbox.txt", "invoices.csv"))\nprint(Path("invoices.csv").read_text())\n',
          checks: [
            ['the summary line', 'main("inbox.txt", "_inv.csv") == "4 invoices, total Rs 13,560.50, 1 without amount → _inv.csv"'],
            ['the file: a header and 4 invoices', 'Path("_inv.csv").unlink(missing_ok=True)   # no old file from an earlier run\nmain("inbox.txt", "_inv.csv")\nlines = Path("_inv.csv").read_text().splitlines()\nreturn lines[0] == "invoice,sender,due,amount" and len(lines) == 5'],
            ['unknown due and amount are empty cells', 'Path("_inv.csv").unlink(missing_ok=True)\nmain("inbox.txt", "_inv.csv")\nreturn Path("_inv.csv").read_text().splitlines()[-1] == "INV-2044,old@shop.in,,"'],
          ],
          hint: 'Drop the <code>None</code> rows first (<code>if inv</code>), or <code>writerow</code> crashes. <code>csv</code> already writes <code>None</code> as an empty cell. <code>f"{x:,.2f}"</code> writes <code>13,560.50</code>.' },
      ],
    },
  ];

  // ------------------------------------------------------------------
  // Code builders and the check harness
  // ------------------------------------------------------------------
  const tidy = (s) => s.replace(/^\n+/, '').replace(/\s+$/, '');
  const joinCode = (parts, demo) => parts.map(tidy).join('\n\n\n') + '\n' + (demo || '');
  SD.pyBuildStarter = (P, n) => joinCode([P.base, ...P.steps.slice(0, n).map((s) => s.done), P.steps[n].todo], P.steps[n].demo);
  SD.pyBuildSolution = (P, n) => joinCode([P.base, ...P.steps.slice(0, n + 1).map((s) => s.done)], P.steps[n].demo);
  SD.pyBuildHarness = (checks) => {
    const fns = checks.map(([, code], i) => {
      const body = code.includes('\n') || /^return\b/.test(code) ? code : 'return ' + code;
      return `def _chk_${i}():\n` + body.split('\n').map((l) => '    ' + l).join('\n');
    }).join('\n\n');
    return `

# ───────── checks (added by the site) ─────────
def raises(fn, exc=Exception):
    try:
        fn()
    except exc:
        return True
    except Exception:
        return False
    return False

def run_with(**inputs):
    # Run the learner's code again with other input values (top-level "name = value" lines).
    # Returns its variables; what it printed is in ["_printed"].
    import re as _chk_re, io as _io, contextlib as _cl
    src = _chk_code
    for _n, _v in inputs.items():
        src = _chk_re.sub(rf"^{_n}[ \t]*=.*$", lambda m: f"{_n} = {_v!r}", src, count=1, flags=_chk_re.M)
    ns = {"__name__": "__main__"}
    buf = _io.StringIO()
    with _cl.redirect_stdout(buf):
        exec(compile(src, "<your code>", "exec"), ns)
    ns["_printed"] = buf.getvalue()
    return ns

${fns}

import contextlib as _chk_cl, io as _chk_io
print("── checks ──")
_chk_passed = 0
for _chk_label, _chk_fn in [${checks.map(([label], i) => `(${JSON.stringify(label)}, _chk_${i})`).join(', ')}]:
    try:
        with _chk_cl.redirect_stdout(_chk_io.StringIO()), _chk_cl.redirect_stderr(_chk_io.StringIO()):
            _chk_res = _chk_fn()                    # what the checks print is hidden
        _chk_ok, _chk_why = _chk_res is True, ""
    except Exception as _chk_e:
        _chk_ok, _chk_why = False, f" — {type(_chk_e).__name__}: {_chk_e}"
    print(("✓ " if _chk_ok else "✗ ") + _chk_label + _chk_why)
    _chk_passed += _chk_ok
print(f"{_chk_passed}/${checks.length} checks passed")
`;
  };
  // Run the learner's code inside try/except so the checks still run (and explain) when a demo line crashes.
  SD.pyBuildWrap = (code, checks) => `import traceback as _chk_tb
_chk_code = ${JSON.stringify(code)}
try:
    exec(compile(_chk_code, "<your code>", "exec"), globals())
except Exception as _chk_e:
    _chk_line = [f.lineno for f in _chk_tb.extract_tb(_chk_e.__traceback__) if f.filename == "<your code>"]
    print(f"⚠️ Your code stopped at line {_chk_line[-1] if _chk_line else '?'}: {type(_chk_e).__name__}: {_chk_e}")
    print("   (often a TODO that still returns None — the checks below say which part is missing)")
` + SD.pyBuildHarness(checks);
  SD.pyBuildCheck = async (code, checks) => {
    const r = await SD.pyRun(SD.pyBuildWrap(code, checks));
    const m = r.out.match(/(\d+)\/(\d+) checks passed\s*$/);
    return { out: r.out, err: r.err, imgs: r.imgs || [], passed: m ? +m[1] : 0, total: checks.length, ok: !!m && m[1] === m[2] };
  };

  // ------------------------------------------------------------------
  // Pages: #/build (list) and #/build/<id>
  // ------------------------------------------------------------------
  const doneMap = () => SD.store.get('py-build-done', {});
  const stepsDone = (P) => P.steps.filter((_, i) => (doneMap()[P.id] || {})[i]).length;
  const bar = (d, t) => h('div', { class: 'nd-progress' }, h('div', { class: 'nd-bar' }, h('i', { style: { width: (100 * d) / t + '%' } })), h('span', { class: 'muted small' }, `${d} of ${t} steps`));

  // projects in study-plan order (by stage), so the easiest one is first
  // 🚀 Make it yours: small changes after the last step. The first idea of each project has code (tr) that was run
  // under the finished project; out is what it printed.
  SD.pyBuildIdeas = {
    "tips": [{"en": "Round the share <b>up</b> to the next whole dirham, so nobody pays in cents.", "hi": "हर किसी का हिस्सा अगले पूरे दिरहम तक <b>ऊपर</b> round कीजिए, ताकि कोई cents में न दे।", "tr": "import math\nprint(\"each pays\", math.ceil(total / people), \"AED\")", "out": "each pays 31 AED"}, {"en": "Ask the real questions with <code>input()</code> — and turn the text into numbers with <code>float()</code> and <code>int()</code>.", "hi": "<code>input()</code> से असली सवाल पूछिए — और text को <code>float()</code> और <code>int()</code> से number बनाइए।"}, {"en": "Let one person pay a fixed amount first (\"Ravi pays 20 for his drink\"), and split the rest.", "hi": "एक व्यक्ति पहले fixed रकम दे (\"Ravi अपनी drink के 20 देगा\"), और बाक़ी बाँटिए।"}],
    "words": [{"en": "Find the <b>longest</b> word in the text. If two are just as long, <code>max</code> keeps the first one.", "hi": "text का <b>सबसे लंबा</b> शब्द ढूँढिए। दो बराबर लंबे हों, तो <code>max</code> पहला वाला रखता है।", "tr": "print(\"longest:\", max(words, key=len))", "out": "longest: client"}, {"en": "Count words that appear <b>only once</b>: <code>[w for w, n in counts.items() if n == 1]</code>.", "hi": "जो शब्द <b>सिर्फ़ एक बार</b> आते हैं, उन्हें गिनिए: <code>[w for w, n in counts.items() if n == 1]</code>।"}, {"en": "Read the text from a real <code>.txt</code> file with <code>open(...).read()</code>.", "hi": "text असली <code>.txt</code> file से <code>open(...).read()</code> के साथ पढ़िए।"}],
    "expenses": [{"en": "Show one month only: <code>expenses_in(expenses, \"2026-03\")</code> keeps the lines whose date starts with that month.", "hi": "सिर्फ़ एक महीना दिखाइए: <code>expenses_in(expenses, \"2026-03\")</code> वही lines रखे जिनकी date उस महीने से शुरू होती है।", "tr": "def expenses_in(expenses, month):\n    return [e for e in expenses if e[\"date\"].startswith(month)]\n\nexpenses = []\nfor line in LINES:\n    add_expense(expenses, line)\nprint(len(expenses_in(expenses, \"2026-03\")), \"expenses in March\")", "out": "3 expenses in March"}, {"en": "Add a <code>BUDGET = {\"food\": 30}</code> dict and print a warning when a category goes over.", "hi": "<code>BUDGET = {\"food\": 30}</code> dict जोड़िए और जब कोई category ज़्यादा हो जाए तो warning print कीजिए।"}, {"en": "Read the lines from a real CSV file from your bank instead of the <code>LINES</code> list.", "hi": "<code>LINES</code> list की जगह अपने bank की असली CSV file से lines पढ़िए।"}],
    "logs": [{"en": "Which pages are asked for most? Count the paths with <code>Counter</code>.", "hi": "कौन-से pages सबसे ज़्यादा माँगे गए? <code>Counter</code> से paths गिनिए।", "tr": "rows = parse_all(LOG)\nprint(Counter(r[\"path\"] for r in rows).most_common(2))", "out": "[('/api/orders', 4), ('/home', 2)]"}, {"en": "List the IPs that got more than one error (status 500 or more).", "hi": "वे IPs दिखाइए जिन्हें एक से ज़्यादा error (status 500 या ज़्यादा) मिले।"}, {"en": "Read a real log file given on the command line: <code>python logs.py access.log</code> → <code>sys.argv[1]</code>.", "hi": "command line पर दी गई असली log file पढ़िए: <code>python logs.py access.log</code> → <code>sys.argv[1]</code>।"}],
    "organiser": [{"en": "Add your own kind: put <code>.py</code> files in a <code>code</code> folder by adding one line to <code>KINDS</code>.", "hi": "अपनी kind जोड़िए: <code>KINDS</code> में एक line जोड़कर <code>.py</code> files को <code>Code</code> folder में भेजिए।", "tr": "KINDS[\"code\"] = {\".py\"}\nprint(category_for(\"tool.py\"))", "out": "code"}, {"en": "Add an <code>--undo</code> option that moves the files back, using the plan you printed.", "hi": "एक <code>--undo</code> option जोड़िए जो print किए गए plan से files वापस ले जाए।"}, {"en": "If a file with the same name is already there, add a number: <code>report (2).pdf</code>.", "hi": "अगर उसी नाम की file पहले से है, तो number जोड़िए: <code>report (2).pdf</code>।"}],
    "invoices": [{"en": "Add a 2% late fee for every <b>full week</b> an invoice is late.", "hi": "हर उस <b>पूरे हफ़्ते</b> के लिए 2% late fee जोड़िए जितना invoice late है।", "tr": "invoices = load_invoices(DATA)\nfor inv in overdue(invoices, TODAY):\n    weeks = days_overdue(inv, TODAY) // 7\n    print(inv[\"id\"], \"fee:\", round(inv[\"amount\"] * 0.02 * weeks, 2))", "out": "INV-002 fee: 36.04\nINV-003 fee: 0.0"}, {"en": "Write all the reminders into one <code>reminders.txt</code> file instead of printing them.", "hi": "सारे reminders print करने की जगह एक <code>reminders.txt</code> file में लिखिए।"}, {"en": "Sort the late list by <b>amount</b>, so the biggest money comes first.", "hi": "late list को <b>amount</b> से sort कीजिए, ताकि सबसे बड़ी रकम पहले आए।"}],
    "weather": [{"en": "Show the <b>rainiest</b> day of the week with <code>max(days, key=...)</code>.", "hi": "<code>max(days, key=...)</code> से हफ़्ते का <b>सबसे ज़्यादा बारिश</b> वाला दिन दिखाइए।", "tr": "days = fetch_forecast(\"london\")[\"days\"]\nwet = max(days, key=lambda d: d[\"rain_mm\"])\nprint(\"rainiest:\", summarise_day(wet))", "out": "rainiest: Thu 05 Mar: 6 to 13 °C, rain 6.0 mm"}, {"en": "Add one more piece of advice: <b>\"Drink water\"</b> when the max is 30 °C or more.", "hi": "एक और सलाह जोड़िए: max 30 °C या ज़्यादा हो तो <b>\"Drink water\"</b>।"}, {"en": "Swap <code>fake_get</code> for <code>requests.get</code> and a real free weather API, on your computer.", "hi": "अपने computer पर <code>fake_get</code> की जगह <code>requests.get</code> और कोई असली free weather API लगाइए।"}],
    "quiz": [{"en": "Count the questions per topic, so you know how balanced the quiz is.", "hi": "हर topic के कितने सवाल हैं, गिनिए — ताकि पता चले quiz कितना balanced है।", "tr": "from collections import Counter\nquestions = load_questions(QUESTIONS_JSON)\nprint(Counter(q[\"topic\"] for q in questions))", "out": "Counter({'lists': 1, 'types': 1, 'numbers': 1, 'sets': 1, 'strings': 1, 'functions': 1})"}, {"en": "Add a time limit: note <code>time.time()</code> before and after each answer.", "hi": "time limit जोड़िए: हर जवाब से पहले और बाद <code>time.time()</code> लिखिए।"}, {"en": "Ask the questions with <code>input()</code> on your computer and play it for real.", "hi": "अपने computer पर <code>input()</code> से सवाल पूछिए और सच में खेलिए।"}],
    "flashcards": [{"en": "Print how many cards are in each box — a quick picture of what you know.", "hi": "हर box में कितने cards हैं, print कीजिए — आप क्या जानते हैं उसकी झलक।", "tr": "from collections import Counter\ndeck = load_deck(DECK_JSON)\nprint(sorted(Counter(card.box for card in deck).items()))", "out": "[(0, 1), (1, 1), (2, 1), (3, 1), (4, 1)]"}, {"en": "Add a <code>tags</code> field to <code>Card</code> and study only one tag.", "hi": "<code>Card</code> में <code>tags</code> field जोड़िए और सिर्फ़ एक tag पढ़िए।"}, {"en": "Make your own deck of 20 office words and save it as a real <code>.json</code> file.", "hi": "20 office words का अपना deck बनाइए और असली <code>.json</code> file में save कीजिए।"}],
    "xlreport": [{"en": "Add a <b>share %</b> for each region: its revenue ÷ the total revenue.", "hi": "हर region का <b>share %</b> जोड़िए: उसका revenue ÷ कुल revenue।", "tr": "make_raw()\nrows = [r for r in (clean(x) for x in load_rows(\"sales_raw.xlsx\")) if r]\nsummary = totals_by_region(rows)\nall_money = sum(rev for _, _, rev in summary)\nfor region, units, rev in summary:\n    print(f\"{region}: {rev / all_money:.0%}\")", "out": "North: 50%\nWest: 33%\nSouth: 17%"}, {"en": "Make the header row <b>bold</b> with <code>Font(bold=True)</code> from <code>openpyxl.styles</code>.", "hi": "<code>openpyxl.styles</code> के <code>Font(bold=True)</code> से header row <b>bold</b> कीजिए।"}, {"en": "Run it on a real export from work (copy first!) and compare with what you do by hand.", "hi": "इसे काम के असली export पर चलाइए (पहले copy बनाइए!) और हाथ से किए काम से मिलाइए।"}],
    "chartreport": [{"en": "Print each region's share of the total, as a percent.", "hi": "हर region का कुल में हिस्सा percent में print कीजिए।", "tr": "pairs = by_region(load_sales(\"sales.csv\"))\ntotal = sum(amount for _, amount in pairs)\nfor region, amount in pairs:\n    print(f\"{region}: {amount / total:.0%}\")", "out": "North: 53%\nWest: 24%\nSouth: 19%\nEast: 5%"}, {"en": "Add a title with the date range to both charts: <code>plt.title(...)</code>.", "hi": "दोनों charts पर date range वाला title लगाइए: <code>plt.title(...)</code>।"}, {"en": "Put the two charts side by side in one picture with <code>plt.subplots(1, 2)</code>.", "hi": "<code>plt.subplots(1, 2)</code> से दोनों charts एक ही picture में साथ-साथ रखिए।"}],
    "cleanexport": [{"en": "Accept one more date format, like <code>March 4, 2026</code>, by adding it to <code>FORMATS</code>.", "hi": "एक और date format मानिए, जैसे <code>March 4, 2026</code> — उसे <code>FORMATS</code> में जोड़कर।", "tr": "FORMATS = FORMATS + (\"%B %d, %Y\",)\nprint(parse_date(\"March 4, 2026\"))", "out": "2026-03-04"}, {"en": "Write the rows that were dropped into a second file, <code>rejected.csv</code>, with the reason.", "hi": "जो rows हटाई गईं, उन्हें कारण के साथ दूसरी file <code>rejected.csv</code> में लिखिए।"}, {"en": "Also accept money like <code>AED 1,200</code>: remove the <code>AED</code> before turning it into a number.", "hi": "<code>AED 1,200</code> जैसी रकम भी मानिए: number बनाने से पहले <code>AED</code> हटाइए।"}],
    "pandasreport": [{"en": "Find the best product in each region with <code>groupby</code> and <code>idxmax</code>.", "hi": "<code>groupby</code> और <code>idxmax</code> से हर region का सबसे अच्छा product ढूँढिए।", "tr": "df = prepare(\"sales.csv\")\nby = df.groupby([\"region\", \"product\"])[\"amount\"].sum()\nprint(by.groupby(level=0).idxmax().tolist())", "out": "[('North', 'Bags'), ('South', 'Bags'), ('West', 'Bags')]"}, {"en": "Save the summary to Excel with <code>df.to_excel(\"summary.xlsx\")</code> (needs openpyxl).", "hi": "summary को <code>df.to_excel(\"summary.xlsx\")</code> से Excel में save कीजिए (openpyxl चाहिए)।"}, {"en": "Add a bar chart of the region totals with <code>summary.plot.bar()</code>.", "hi": "<code>summary.plot.bar()</code> से region totals का bar chart जोड़िए।"}],
    "inboxinvoices": [{"en": "Which sender sent the most money? Add up the amounts per sender.", "hi": "किस sender ने सबसे ज़्यादा पैसे भेजे? हर sender की रकम जोड़िए।", "tr": "totals = {}\nfor line in INBOX.splitlines():\n    inv = parse_line(line)\n    if inv and inv[\"amount\"] is not None:\n        totals[inv[\"sender\"]] = totals.get(inv[\"sender\"], 0) + inv[\"amount\"]\nprint(max(totals, key=totals.get))", "out": "ben.t@mail.com"}, {"en": "Also catch invoice numbers written as <code>inv 2041</code> or <code>INV/2041</code>.", "hi": "<code>inv 2041</code> या <code>INV/2041</code> जैसे invoice numbers भी पकड़िए।"}, {"en": "Flag invoices that are already past their due date, using <code>date.today()</code>.", "hi": "जिन invoices की due date निकल चुकी है, उन्हें <code>date.today()</code> से flag कीजिए।"}],
  };
  SD.pyBuildsInOrder = () => { const order = Object.keys(SD.pyStages); return SD.pyBuilds.slice().sort((x, y) => order.indexOf(x.stage) - order.indexOf(y.stage)); };
  SD.pages.build = (app, id) => {
    const P = id && SD.pyBuilds.find((p) => p.id === id);
    if (!P) {
      app.append(h('div', { class: 'page-head' }, h('h1', null, '🛠️ Guided projects'),
        h('p', { class: 'lead' }, 'Build a real script, one small step at a time. Write the code yourself, press ✅ Check, and the site tests your code right here in the browser. Stuck? A hint first, then the solution.')),
      h('div', { class: 'grid grid-2' }, SD.pyBuildsInOrder().map((p) => h('a', { class: 'card py-build-card', href: '#/build/' + p.id },
        h('div', { class: 'big-emoji' }, p.e), h('h3', null, p.title),
        p.stage && SD.pyStages[p.stage] ? h('div', { class: 'muted small' }, `${SD.pyStages[p.stage].weeks} · after ${SD.pyStages[p.stage].emoji} ${SD.pyStages[p.stage].name}`) : null,
        h('p', { html: p.intro }),
        h('div', { class: 'py-chips' }, p.skills.map((s) => h('span', { class: 'py-http' }, s))), bar(stepsDone(p), p.steps.length)))),
      h('div', { class: 'card', style: { marginTop: '16px' } }, h('div', { class: 'mini-title' }, 'How it works'), h('ul', { class: 'plain-list' }, [
        'Each step starts with the finished code of the steps before it, plus one new function with a <code>TODO</code>.',
        '<b>▶ Run</b> just runs your code. <b>✅ Check</b> runs it and then the tests for that step. Green = done.',
        'Your code is saved on this device, so you can stop and come back.',
        'After the project works here, copy it into a <code>.py</code> file on your computer and run it for real.',
      ].map((x) => h('li', { html: x })))));
      return;
    }
    const saved = SD.store.get('py-build-code', {});
    const head = bar(stepsDone(P), P.steps.length);
    app.append(h('a', { class: 'muted small', href: '#/build' }, '← All projects'),
      h('div', { class: 'page-head' }, h('h1', null, P.e, ' ', P.title), h('p', { class: 'lead', html: P.intro }),
        h('p', { class: 'muted small' }, 'Uses: ', ...P.lessons.map((l, i) => [i ? ', ' : '', h('a', { href: '#/learn/' + l }, (SD.pyById()[l] || { title: l }).title)]).flat())), head);
    // 🚩 the wrong-vs-right traps of the lessons this project uses: the mistakes you are most likely to make while building it
    const traps = P.lessons.flatMap((l) => ((SD.pyWrongRight || {})[l] || []).map((x) => ({ l, x })));
    if (traps.length) app.append(h('details', { class: 'card py-build-traps' },
      h('summary', null, `🚩 Traps to watch in this project (${traps.length})`),
      h('ul', null, traps.map(({ l, x }) => h('li', null, h('span', { html: x.en }), ' ',
        h('span', { class: 'rv-trap-out' }, '❌ ', h('code', null, x.wrongOut.split('\n')[0]), ' → ✅ ', h('code', null, x.rightOut.split('\n')[0])), ' ',
        h('a', { class: 'small', href: '#/learn/' + l }, (SD.pyById()[l] || { e: '📗' }).e, ' lesson')))),
      h('p', { class: 'small' }, h('a', { href: '#/practice/which' }, '❌/✅ Quiz me on traps'))));
    P.steps.forEach((S, n) => {
      const key = P.id + ':' + n;
      const ta = h('textarea', { class: 'py-edit py-build-edit', spellcheck: 'false' });
      ta.value = saved[key] != null ? saved[key] : SD.pyBuildStarter(P, n);
      ta.rows = Math.min(28, ta.value.split('\n').length + 1);
      ta.addEventListener('input', () => { const s = SD.store.get('py-build-code', {}); s[key] = ta.value; SD.store.set('py-build-code', s); });
      ta.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); const p = ta.selectionStart; ta.setRangeText('    ', p, ta.selectionEnd, 'end'); } });
      const out = h('pre', { class: 'py-play-out py-build-out' }, 'Write the TODO, then press ✅ Check.');
      const pics = h('div', { class: 'py-build-pics' });   // charts the code drew or saved
      const showPics = (r) => { pics.innerHTML = ''; (r.imgs || []).forEach((b) => pics.append(SD.pyPlotImg(b))); };
      const isDone = () => !!(doneMap()[P.id] || {})[n];
      const card = h('div', { class: 'card py-build-step' + (isDone() ? ' done' : '') });
      const busy = (b) => [runB, checkB].forEach((x) => { x.disabled = b; });
      const runB = h('button', { class: 'btn', type: 'button', onclick: async () => { busy(true); out.textContent = 'Running…'; const r = await SD.pyRun(ta.value); out.textContent = r.out || ((r.imgs || []).length ? '(no text output)' : '(no output)'); showPics(r); out.classList.toggle('py-err', r.err); busy(false); } }, '▶ Run');
      const checkB = h('button', { class: 'btn primary', type: 'button', onclick: async () => {
        busy(true); out.textContent = 'Checking…';
        const r = await SD.pyBuildCheck(ta.value, S.checks);
        out.textContent = r.out; showPics(r);
        out.classList.toggle('py-err', !r.ok);
        if (r.ok) {
          const d = doneMap(); d[P.id] = d[P.id] || {}; d[P.id][n] = true; SD.store.set('py-build-done', d);
          card.classList.add('done');
          head.querySelector('i').style.width = (100 * stepsDone(P)) / P.steps.length + '%'; head.querySelector('span').textContent = `${stepsDone(P)} of ${P.steps.length} steps`;
          out.textContent += n < P.steps.length - 1 ? '\n\n🎉 Step done! Go on to the next step.' : '\n\n🏆 Project finished! Copy it into a .py file and run it on your computer.';
        } else if (r.err) out.textContent += '\n\nYour code stopped with an error before the checks could run. Read the last line of the error.';
        busy(false);
      } }, '✅ Check');
      const hint = h('div', { class: 'w-note', style: { display: 'none' }, html: '💡 ' + S.hint });
      const sol = h('div', { style: { display: 'none' } }, SD.pyCode(SD.pyBuildSolution(P, n), 'py', null, { norun: true }),
        h('button', { class: 'btn', type: 'button', onclick: () => { ta.value = SD.pyBuildSolution(P, n); ta.dispatchEvent(new Event('input')); } }, '⬆ Put the solution in my editor'));
      const reset = h('button', { class: 'btn', type: 'button', onclick: () => { ta.value = SD.pyBuildStarter(P, n); ta.dispatchEvent(new Event('input')); out.textContent = 'Back to the starter code.'; } }, '↺ Reset');
      card.append(h('div', { class: 'py-build-num' }, `Step ${n + 1}`), h('h3', null, S.t), h('p', { html: S.task }),
        h('ul', { class: 'py-build-checks' }, S.checks.map(([label]) => h('li', null, label))), ta,
        h('div', { class: 'py-w-row' }, checkB, runB,
          h('button', { class: 'btn', type: 'button', onclick: () => { hint.style.display = hint.style.display ? '' : 'none'; } }, '💡 Hint'),
          h('button', { class: 'btn', type: 'button', onclick: () => { sol.style.display = sol.style.display ? '' : 'none'; } }, '👀 Solution'), reset),
        out, pics, hint, sol);
      app.append(card);
    });
    const ideas = (SD.pyBuildIdeas || {})[P.id];
    if (ideas) app.append(h('div', { class: 'card py-build-ideas' },
      h('h3', null, '🚀 Make it yours'),
      h('p', { class: 'muted small' }, 'Finished? Change the project a little. That is how it becomes yours — and how you remember it.'),
      h('ol', null, ideas.map((x) => h('li', null, h('span', { html: x.en }), h('div', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + x.hi }),
        x.tr ? h('div', { class: 'py-build-try' }, h('div', { class: 'mini-title' }, 'Try this: add it under your last step, then ▶ Run'),
          SD.pyCode(x.tr, 'py', null, { norun: true }), h('div', { class: 'mini-title' }, 'It prints'), h('pre', { class: 'py-wr-out' }, x.out)) : null)))));
  };
})(window.SD);
