// Cheat sheet groups: { e, group, items: [[title, code, lang?]] }
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyCheats = [
    { e: '🌱', group: 'Basics', items: [
      ['Run a file / open the shell', R`
python3 app.py
python3            # REPL, exit() to leave`, 'sh'],
      ['Print and input', R`
print("a", "b", sep="-", end="!\n")
name = input("Name: ")      # always a str
age = int(input("Age: "))`],
      ['Variables', R`
x = 5
a, b = 1, 2
a, b = b, a         # swap
count += 1          # no ++ in Python`],
      ['Types and conversion', R`
type(3.0)           # <class 'float'>
int("7"), float("2.5"), str(9), bool("")
isinstance(x, int)`],
    ] },
    { e: '🔤', group: 'Strings', items: [
      ['f-strings', R`
f"{name} is {age}"
f"{price:.2f}"      # 2 decimals
f"{n:,}"            # 1,000,000
f"{word:<10}|{n:>5}"
f"{x=}"             # debug: x=42
f"{n:>12,.2f}"      # width 12, right, commas, 2 dp
f"{rate:.1%}"       # 0.0756 -> 7.6%
f"{t:*^20}"         # centre, fill with *
# order: fill align sign width group .prec type`],
      ['Methods', R`
s.strip() s.lower() s.upper() s.title()
s.replace("a", "b")
s.split(",")   ",".join(items)
s.startswith("x")  "sub" in s
s.find("x")    len(s)`],
      ['Slicing', R`
s[0]  s[-1]      # first, last
s[2:5]           # 2,3,4
s[:3]  s[-3:]    # first 3, last 3
s[::-1]          # reversed`],
    ] },
    { e: '🔢', group: 'Numbers', items: [
      ['Operators', R`
7 / 2    # 3.5   always float
7 // 2   # 3     floor
7 % 2    # 1     remainder
2 ** 10  # 1024  power
divmod(7, 2)  # (3, 1)`],
      ['Rounding and math', R`
round(3.14159, 2)    # 3.14
import math
math.floor(2.7), math.ceil(2.1), math.sqrt(16)
math.isclose(0.1 + 0.2, 0.3)   # True`],
    ] },
    { e: '🧺', group: 'Collections', items: [
      ['List', R`
lst = [3, 1, 2]
lst.append(4); lst.extend([5, 6]); lst.insert(0, 9)
lst.pop(); lst.pop(0); lst.remove(3)
lst.sort(key=len, reverse=True)   # in place
new = sorted(lst)                  # new list
lst.copy()   copy.deepcopy(lst)`],
      ['Tuple and unpacking', R`
t = (1, 2)   one = (5,)
x, y = t
first, *rest = [1, 2, 3]
for i, (a, b) in enumerate(pairs): ...`],
      ['Dict', R`
d = {"a": 1}
d["b"] = 2            # add / change
d.get("z", 0)         # no KeyError
d.pop("a", None)
for k, v in d.items(): ...
merged = d1 | d2      # right wins
from collections import Counter, defaultdict`],
      ['Set', R`
s = {1, 2}   empty = set()
s.add(3); s.discard(9)
a | b   a & b   a - b   a ^ b
x in s               # fast`],
      ['Comprehensions', R`
[x * 2 for x in xs if x > 0]
{w: len(w) for w in words}
{w[0] for w in words}
sum(x * x for x in xs)   # generator
["even" if n % 2 == 0 else "odd" for n in ns]`],
    ] },
    { e: '🧩', group: 'Functions & errors', items: [
      ['Functions', R`
def area(w, h=1):
    """Docstring."""
    return w * h
area(3), area(3, 4), area(h=4, w=3)`],
      ['Arguments', R`
def f(a, b=2, *args, flag=False, **kwargs): ...
f(*my_list)      f(**my_dict)
def g(x, items=None):   # never items=[]
    items = [] if items is None else items`],
      ['lambda and key=', R`
sorted(rows, key=lambda r: r["age"], reverse=True)
max(words, key=len)
from operator import itemgetter
sorted(rows, key=itemgetter("age"))`],
      ['try / except', R`
try:
    n = int(text)
except ValueError as e:
    print("bad:", e)
else:
    print("ok", n)
finally:
    print("always")
raise ValueError("clear message")`],
      ['Imports', R`
import math
from datetime import date, timedelta
import statistics as stats
if __name__ == "__main__":
    main()`],
    ] },
    { e: '🏛️', group: 'Classes', items: [
      ['Class', R`
class Account:
    bank = "PyBank"              # shared
    def __init__(self, owner, balance=0):
        self.owner = owner       # per object
        self.balance = balance
    def deposit(self, amount):
        self.balance += amount
a = Account("Asha", 100)`],
      ['Dunders', R`
def __repr__(self): return f"Money({self.amount!r})"
def __eq__(self, other): ...
def __lt__(self, other): ...   # + @total_ordering
def __len__(self): ...
def __iter__(self): ...`],
      ['Dataclass', R`
from dataclasses import dataclass, field
@dataclass(order=False, frozen=False)
class Item:
    name: str
    price: float
    qty: int = 1
    tags: list = field(default_factory=list)`],
      ['Inheritance', R`
class Manager(Employee):
    def __init__(self, name, team):
        super().__init__(name)
        self.team = team
isinstance(m, Employee)   # True`],
      ['property / classmethod', R`
@property
def balance(self): return self._balance
@balance.setter
def balance(self, v):
    if v < 0: raise ValueError("negative")
    self._balance = v
@classmethod
def from_csv(cls, line): return cls(*line.split(","))`],
    ] },
    { e: '🧰', group: 'Pythonic tools', items: [
      ['Files and paths', R`
from pathlib import Path
p = Path("data") / "sales.csv"
p.parent.mkdir(parents=True, exist_ok=True)
p.write_text("a,b\n", encoding="utf-8")
with open(p, "a", encoding="utf-8") as f:
    f.write("1,2\n")
for path in Path(".").glob("**/*.csv"): ...`],
      ['JSON / CSV', R`
import json, csv
data = json.loads(p.read_text())
p.write_text(json.dumps(data, indent=2))
with open("x.csv", newline="") as f:
    for row in csv.DictReader(f): ...`],
      ['venv + pip', R`
python3 -m venv .venv
source .venv/bin/activate     # Windows: .venv\Scripts\activate
python -m pip install requests
python -m pip freeze > requirements.txt
python -m pip install -r requirements.txt`, 'sh'],
      ['Generators', R`
def read_lines(path):
    with open(path) as f:
        for line in f:
            yield line.rstrip("\n")
from itertools import islice, chain, groupby, batched
list(islice(gen, 5))`],
      ['Decorator', R`
from functools import wraps, cache
def deco(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        # before
        result = func(*args, **kwargs)
        # after
        return result
    return wrapper`],
      ['Context manager', R`
from contextlib import contextmanager, suppress
@contextmanager
def thing():
    setup()
    try:
        yield value
    finally:
        cleanup()`],
      ['Type hints', R`
def f(names: list[str], n: int = 1) -> str | None: ...
from typing import Protocol, TypedDict, Callable`],
    ] },
    { e: '🧪', group: 'Testing & async', items: [
      ['pytest basics', R`
# test_pricing.py
import pytest
from pricing import add_vat

def test_default():
    assert add_vat(100) == 120

def test_bad_rate():
    with pytest.raises(ValueError, match="rate"):
        add_vat(100, rate=-1)

@pytest.mark.parametrize("price, out", [(0, 0), (10, 12)])
def test_table(price, out):
    assert add_vat(price) == out`],
      ['Run pytest', R`
python -m pytest            # all tests
python -m pytest -x -k vat  # stop at 1st failure, filter by name
python -m pytest -v         # one line per test`, 'sh'],
      ['async / await', R`
import asyncio

async def job(n):
    await asyncio.sleep(1)       # never time.sleep here
    return n * 2

async def main():
    results = await asyncio.gather(*(job(n) for n in range(5)))
    r = await asyncio.wait_for(job(9), timeout=2)

asyncio.run(main())`],
    ] },
    { e: '💼', group: 'Python at work', items: [
      ['JSON', R`
import json
data = json.loads(text)                  # str → dict/list
text = json.dumps(data, indent=2)        # dict/list → str
json.dump(data, open("out.json", "w"))   # to a file`],
      ['HTTP with requests', R`
import os, requests
h = {"Authorization": f"Bearer {os.environ['TOKEN']}"}
r = requests.get(url, params={"page": 2}, headers=h, timeout=10)
r.raise_for_status()
data = r.json()
r = requests.post(url, json={"qty": 3}, headers=h, timeout=10)`],
      ['argparse script', R`
import argparse, sys

def main(argv=None):
    p = argparse.ArgumentParser(description="...")
    p.add_argument("file")
    p.add_argument("--top", type=int, default=3)
    p.add_argument("-v", "--verbose", action="store_true")
    args = p.parse_args(argv)
    ...
    return 0

if __name__ == "__main__":
    sys.exit(main())`],
      ['CSV report', R`
import csv
from collections import defaultdict
groups = defaultdict(float)
with open("sales.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        groups[row["region"]] += float(row["amount"])
with open("report.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["region", "total"])
    w.writerows(sorted(groups.items()))`],
      ['pandas first steps', R`
import pandas as pd
df = pd.read_csv("sales.csv")          # look: df.shape, df.head(), df.columns
df["amount"]                           # one column    df[["region", "amount"]]: two
df[df["amount"] > 100]                 # keep rows     & / | with ( ) for two conditions
df["total"] = df["price"] * df["qty"]  # new column, no loop
df.groupby("region")["amount"].sum()   # .agg(["sum", "mean", "count"]) for more
df.pivot_table(index="region", columns="month", values="amount", aggfunc="sum")
df.to_csv("out.csv", index=False)      # to_excel(...) needs openpyxl`],
      ['Loop → pandas', R`
[r["amount"] for r in rows]       →  df["amount"].tolist()
sum(r["amount"] for r in rows)    →  df["amount"].sum()
[r for r in rows if r["amount"] > 100]  →  df[df["amount"] > 100]
for r in rows: r["vat"] = ...     →  df["vat"] = df["amount"] * 0.05
totals[k] = totals.get(k, 0) + v  →  df.groupby("region")["amount"].sum()
sorted(..., reverse=True)         →  df.sort_values("amount", ascending=False)
Counter(...)                      →  df["product"].value_counts()`, 'py', { norun: true }],
      ['logging', R`
import logging
log = logging.getLogger(__name__)        # in every module
logging.basicConfig(level="INFO",        # once, in main()
    format="%(asctime)s %(levelname)s %(name)s | %(message)s")
log.info("loaded %d rows", n)
try: ...
except Exception:
    log.exception("import failed")       # adds the traceback`],
      ['FastAPI app', R`
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
app = FastAPI()

class Item(BaseModel):
    name: str
    price: float

@app.get("/items/{item_id}")
def get_item(item_id: int, full: bool = False): ...

@app.post("/items", status_code=201)
def create(item: Item): ...
# run: fastapi dev main.py  → /docs`],
      ['sqlite3', R`
import sqlite3
con = sqlite3.connect("shop.db")
con.row_factory = sqlite3.Row            # rows like dicts
with con:                                # commit / rollback
    con.execute("INSERT INTO orders (product, qty) VALUES (?, ?)", ("pen", 3))
for row in con.execute("SELECT * FROM orders WHERE qty >= ?", (2,)):
    print(row["product"])`],
      ['re (regex)', R`
import re
re.search(r"ORD-\d{5}", text)            # first match or None
re.fullmatch(r"\d{4}-\d{2}-\d{2}", s)    # whole string?
re.findall(r"#\w+", text)                # all matches
re.sub(r"\s+", " ", text)                # replace
m = re.search(r"(?P<y>\d{4})-(?P<m>\d{2})", s); m["y"]`],
      ['Regex traps', R`
import re
re.findall(r"<(.*)>", "<a><b>")         # ['a><b']  greedy: runs to the LAST >
re.findall(r"<(.*?)>", "<a><b>")        # ['a', 'b']  lazy: shortest match
re.findall(r"(\d+)-\d+", "12-34")       # ['12']  a group → only the group
re.findall(r"(?:\d+)-\d+", "12-34")     # ['12-34']  (?:) = brackets, no group
m = re.search(r"#(\d+)", "no number")   # None → check before m.group()
re.findall(r"inv", "INV inv", flags=re.I)   # ['INV', 'inv']  any case`],
      ['Which tool for text?', R`
"urgent" in subject.lower()            # a fixed word → in
name.lower().endswith(".csv")          # start / end → startswith / endswith
" ".join(raw.split()).title()          # fixed clean-up → string methods
re.findall(r"INV-\d+", body)            # a pattern, many times → regex
next(csv.reader([line]))               # CSV (quotes!) → csv, never split(",")
datetime.strptime(s, "%d/%m/%Y")       # a date → strptime (checks it is real)
json.loads(answer)["order"]["id"]      # JSON → json.loads`, 'py', { norun: true }],
      ['datetime', R`
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo
due = date(2026, 1, 28) + timedelta(days=30)
d = datetime.strptime("04/03/2026", "%d/%m/%Y")
d.strftime("%A %d %b %Y")          # Wednesday 04 Mar 2026
datetime.fromisoformat("2026-03-04T09:30")
now = datetime.now(timezone.utc)
now.astimezone(ZoneInfo("Asia/Kolkata"))`],
      ['Excel (.xlsx) with openpyxl', R`
from openpyxl import Workbook, load_workbook
ws = load_workbook("in.xlsx")["Sales"]
for region, units in ws.iter_rows(min_row=2, values_only=True): ...
wb = Workbook(); ws = wb.active; ws.title = "Report"
ws.append(["Region", "Total"]); ws.append(["North", 54.0])
ws["B2"].number_format = "#,##0.00"; ws.freeze_panes = "A2"
wb.save("report.xlsx")     # formulas are NOT calculated`],
      ['Email a report (email + smtplib)', R`
import os, smtplib
from email.message import EmailMessage
msg = EmailMessage()
msg["From"], msg["To"], msg["Subject"] = "bot@x.com", "a@x.com, b@x.com", "Weekly sales"
msg.set_content("Plain text first")
msg.add_alternative("<p>HTML <b>second</b></p>", subtype="html")
msg.add_attachment(data, maintype="text", subtype="csv", filename="sales.csv")
with smtplib.SMTP(os.environ["SMTP_HOST"], 587, timeout=30) as smtp:
    smtp.starttls(); smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
    smtp.send_message(msg)       # test first with a dry run / fake SMTP class`],
      ['Clean messy data', R`
" ".join(s.split()).title()            # "  north " → "North"
float(s.replace(",", "").replace("$", ""))   # "$1,234.50" → 1234.5
None if s.strip() in ("", "N/A") else ...    # empty is None, not 0
for fmt in ("%Y-%m-%d", "%d/%m/%Y"):   # try each format of YOUR export
    try: return datetime.strptime(s, fmt).date()
    except ValueError: pass
seen = set()                           # duplicates: AFTER cleaning
if row not in seen: seen.add(row); keep.append(row)`],
      ['Charts (matplotlib)', R`
import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(6, 3))
bars = ax.bar(names, values)          # compare things (barh for long names)
ax.plot(weeks, totals, marker="o")    # change over time
ax.bar_label(bars); ax.set_title("Sales"); ax.set_ylabel("Orders")
fig.savefig("sales.png", dpi=150, bbox_inches="tight")
plt.close(fig)                        # always, in loops
# server / scheduled job: matplotlib.use("Agg") before importing pyplot`],
      ['subprocess (run a program)', R`
import subprocess, shutil
r = subprocess.run(["git", "status", "--short"],
                   capture_output=True, text=True, check=True, timeout=60)
r.returncode, r.stdout, r.stderr       # 0 = success
for line in r.stdout.splitlines(): ...
shutil.which("git")                    # path or None
# list, not string; no shell=True with user input`],
    ] },
    { e: '🔀', group: 'Control flow', items: [
      ['if / elif / else', R`
if x > 10:
    ...
elif x > 5:
    ...
else:
    ...
label = "big" if x > 10 else "small"`],
      ['match (3.10+)', R`
match status:
    case 200: print("OK")
    case 404 | 410: print("gone")
    case _: print("other")`],
      ['Loops', R`
for item in items: ...
for i in range(1, 11): ...
for i, item in enumerate(items, 1): ...
for a, b in zip(xs, ys): ...
while cond: ...
break / continue / for…else`],
    ] },
  ];
})(window.SD);
