// Stage 6 (continued) — Python at work: CSV/Excel reports, logging, a small web API with FastAPI.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'csv-reports', stage: 'work', e: '📊', level: 2,
      title: 'Reports from CSV: group, total, write (and pandas)',
      one: 'Read rows with <code>csv.DictReader</code>, group them in a dict, reduce each group to a number, and write the result with <code>csv.DictWriter</code>. For bigger jobs, <b>pandas</b> does the same in two lines.',
      why: '“Can you send me totals by region every Monday?” is one of the most common office requests. A 20-line script turns an hour of copy-paste in Excel into one command — and it never makes a typing mistake.',
      remember: 'Open CSV files with <code>newline=""</code>. Every value from a CSV is a <b>string</b> — convert with <code>int()</code>/<code>float()</code>. Never split lines on <code>","</code> by hand.',
      analogy: { e: '🗂️', t: 'Grouping is sorting the post into pigeon-holes: each letter (row) goes into the hole with its region’s name. Then you count or add up what is in each hole. A report is just the list of holes with one number written on each.' },
      sections: [
        { h: 'Read rows as dicts', p: '<code>DictReader</code> uses the header line as keys. Each row is a dict — and every value is text, even the numbers.',
          code: R`
import csv

with open("sales.csv", "w", newline="", encoding="utf-8") as f:
    f.write("month,region,product,amount\nJan,north,pens,120\nJan,south,paper,80\nFeb,east,pens,200\n")

with open("sales.csv", newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

print(rows[0])
print(sum(int(r["amount"]) for r in rows))`, out: "{'month': 'Jan', 'region': 'north', 'product': 'pens', 'amount': '120'}\n400",
          tip: 'Notice <code>\'120\'</code> in quotes: a string. Without <code>int()</code>, <code>sum</code> fails.' },
        { h: 'Group → reduce → sort', p: 'Choose what to group by, what to calculate and how to sort. The chart and the code change together; ▶ Run proves the numbers.',
          widget: { id: 'groupby', title: 'Build a report', try: 'switch to <b>average by product</b>. Why is paper 66.67? Then try <b>count by month</b> with <b>biggest first</b>: the tie keeps the original order.' } },
        { h: 'Write the report', p: '<code>DictWriter</code> writes dicts as rows, in the column order you give. Format numbers <b>before</b> writing so the file looks right in Excel.',
          code: R`
import csv

totals = {"north": 340.0, "south": 210.0, "east": 270.0}
grand = sum(totals.values())

with open("report.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["region", "total", "share"])
    w.writeheader()
    for region, total in sorted(totals.items()):
        w.writerow({"region": region, "total": f"{total:.2f}", "share": f"{total / grand:.0%}"})

print(open("report.csv", encoding="utf-8").read(), end="")`, out: 'region,total,share\neast,270.00,33%\nnorth,340.00,41%\nsouth,210.00,26%',
          tip: 'For a file that opens in Excel with accents and ₹ € symbols intact, use <code>encoding="utf-8-sig"</code> when writing.' },
        { h: 'Why not split(",")?', p: 'Real CSV has commas and quotes <b>inside</b> values. The <code>csv</code> module handles the quoting rules; <code>split(",")</code> breaks the row.',
          code: R`
import csv, io

text = 'name,city,note\n"Rao, Asha",Pune,"said ""hi"""\n'
for row in csv.reader(io.StringIO(text)):
    print(row)

print(text.splitlines()[1].split(","))       # the wrong way`, out: "['name', 'city', 'note']\n['Rao, Asha', 'Pune', 'said \"hi\"']\n['\"Rao', ' Asha\"', 'Pune', '\"said \"\"hi\"\"\"']" },
        { h: 'The same with pandas', p: '<b>pandas</b> loads a CSV into a table (a <b>DataFrame</b>) and has group-by and pivot tables built in. ▶ Run works here too — the first run downloads pandas, so it takes a few seconds.',
          code: R`
import io
import pandas as pd

DATA = """month,region,product,amount
Jan,north,pens,120
Jan,south,paper,80
Jan,north,paper,50
Feb,east,pens,200
Feb,south,pens,90
Feb,north,ink,60
"""
df = pd.read_csv(io.StringIO(DATA))          # real file: pd.read_csv("sales.csv")
print(df.groupby("region")["amount"].sum().sort_values(ascending=False))
print()
print(df.pivot_table(index="region", columns="month", values="amount", aggfunc="sum", fill_value=0))`,
          out: 'region\nnorth    230\neast     200\nsouth    170\nName: amount, dtype: int64\n\nmonth   Feb  Jan\nregion          \neast    200    0\nnorth    60  170\nsouth    90   80', tip: 'pandas converts the numbers for you (<code>int64</code>). Use plain <code>csv</code> for small scripts with no installs; pandas when you filter, join and pivot a lot.' },
        { h: 'Excel files', p: 'For real <code>.xlsx</code> files use <b>openpyxl</b> (or pandas, which uses it). Both need <code>pip install</code>, so this one does not run here.',
          code: R`
import pandas as pd                       # python -m pip install pandas openpyxl

df = pd.read_excel("sales.xlsx", sheet_name="2026")
summary = df.groupby("region", as_index=False)["amount"].sum()
summary.to_excel("summary.xlsx", index=False)

# openpyxl directly: full control over cells and styles
from openpyxl import load_workbook
wb = load_workbook("summary.xlsx")
ws = wb.active
ws["A1"].font = ws["A1"].font.copy(bold=True)
ws.column_dimensions["A"].width = 18
wb.save("summary.xlsx")`, norun: true },
      ],
      gotchas: [
        'Forgetting <code>newline=""</code> when opening CSV files gives extra blank rows on Windows.',
        'Every CSV value is a string: <code>"120" + "80"</code> is <code>"12080"</code>. Convert first.',
        'Empty cells are <code>""</code>, not 0. <code>float("")</code> fails — decide what a blank means.',
        'Excel may save “CSV” with semicolons (<code>;</code>) in some countries: use <code>csv.reader(f, delimiter=";")</code>.',
        'Money: sums of floats can show tiny errors (0.30000000000000004). Round when you display, or use <code>decimal.Decimal</code>.',
      ],
      tryit: [
        { task: 'From <code>"a,3\\nb,5\\na,2\\n"</code> (no header), build a dict of totals per letter.', hint: 'csv.reader + dict.get(key, 0)', sol: 'import csv, io\n\ntotals = {}\nfor key, n in csv.reader(io.StringIO("a,3\\nb,5\\na,2\\n")):\n    totals[key] = totals.get(key, 0) + int(n)\nprint(totals)', lang: 'py' },
        { task: 'Use <code>collections.Counter</code> to count how many orders each product has in the sales data from this lesson.', sol: 'import csv, io\nfrom collections import Counter\n\nDATA = "month,region,product,amount\\nJan,north,pens,120\\nJan,south,paper,80\\nFeb,east,pens,200\\n"\nprint(Counter(r["product"] for r in csv.DictReader(io.StringIO(DATA))))', lang: 'py' },
        { task: 'Write two rows to <code>out.csv</code> with <code>csv.writer</code> (a list per row) and print the file.', sol: 'import csv\n\nwith open("out.csv", "w", newline="", encoding="utf-8") as f:\n    w = csv.writer(f)\n    w.writerow(["name", "score"])\n    w.writerow(["Asha", 91])\nprint(open("out.csv", encoding="utf-8").read(), end="")', lang: 'py' },
      ],
      quiz: [
        { q: 'What type is <code>row["amount"]</code> from DictReader?', opts: ['str', 'int', 'float', 'It depends on the value'], a: 0, why: 'CSV is text; the csv module never guesses types.' },
        { q: 'Why use the csv module instead of <code>line.split(",")</code>?', opts: ['Values can contain quoted commas', 'split is slow', 'split does not exist', 'csv is shorter'], a: 0, why: '"Rao, Asha" is one value, not two.' },
        { q: 'Which line makes an empty list for a new key automatically?', opts: ['groups = defaultdict(list)', 'groups = {}', 'groups = []', 'groups = dict(list)'], a: 0, why: 'defaultdict calls list() the first time a key is missing.' },
        { q: 'Which open() argument should you pass for CSV files?', opts: ['newline=""', 'mode="csv"', 'binary=True', 'sep=","'], a: 0, why: 'The csv module handles line endings itself.' },
      ],
      keywords: ['csv', 'DictReader', 'DictWriter', 'csv.reader', 'newline=""', 'utf-8-sig', 'defaultdict', 'group by', 'pandas', 'DataFrame', 'groupby', 'pivot_table', 'openpyxl', 'read_excel'],
      docs: [['csv module', 'https://docs.python.org/3/library/csv.html'], ['pandas: 10 minutes to pandas', 'https://pandas.pydata.org/docs/user_guide/10min.html'], ['openpyxl tutorial', 'https://openpyxl.readthedocs.io/en/stable/tutorial.html']],
      related: ['files', 'dicts', 'comprehensions', 'cli'],
    },
    // ------------------------------------------------------------------
    {
      id: 'logging', stage: 'work', e: '📝', level: 2,
      title: 'Logging: levels, handlers, formats',
      one: '<code>logging</code> is <code>print</code> for programs that run without you watching. Each message has a <b>level</b> (DEBUG → CRITICAL); you choose, without changing code, which levels are shown and where they go (screen, file, a log service).',
      why: 'When a scheduled script fails at 3 a.m., the log is the only witness. Good logs tell you what happened, when, and with which data — print statements you deleted yesterday do not.',
      remember: 'One logger per module: <code>log = logging.getLogger(__name__)</code>. Configure once, in <code>main()</code>. Use <code>log.exception()</code> inside <code>except</code> to keep the traceback. Pass values as arguments: <code>log.info("user %s", uid)</code>.',
      analogy: { e: '📻', t: 'Logging is a radio station that broadcasts on five channels, from whispers (DEBUG) to sirens (CRITICAL). Handlers are radios: the one in the office is tuned to WARNING and up; the recorder in the back room (a file) records everything. Nobody has to change the broadcast.' },
      sections: [
        { h: 'From print to logging', p: '<code>basicConfig</code> sets up logging in one line. Messages below the level are skipped. Each line says <b>how serious</b> it is and <b>where</b> it came from.',
          code: R`
import logging

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger("report")

log.info("reading %s", "sales.csv")
log.debug("this is hidden: the level is INFO")
log.warning("%d rows had no amount", 3)`, out: 'INFO report: reading sales.csv\nWARNING report: 3 rows had no amount',
          tip: 'Real apps add <code>%(asctime)s</code> to the format to get a timestamp. It is left out here so the output is the same every time.' },
        { h: 'Two filters: logger and handler', p: 'A message passes the <b>logger</b> level first, then each <b>handler</b> level. Change both and watch the ladder.',
          widget: { id: 'loglevels', title: 'Which messages get through?', try: 'set the logger to <b>ERROR</b> and the handler to <b>DEBUG</b>. Then swap them. Same result — why? Then try <b>JSON lines</b>.' } },
        { h: 'Log errors with the traceback', p: 'Inside <code>except</code>, <code>log.exception()</code> logs at ERROR level <b>and</b> adds the full traceback — the most useful line when something breaks.',
          code: R`
import logging, sys

logging.basicConfig(format="%(levelname)s: %(message)s", stream=sys.stdout)
log = logging.getLogger(__name__)

def parse_amount(text):
    try:
        return float(text)
    except ValueError:
        log.exception("bad amount %r", text)
        return 0.0

print(parse_amount("12.5"), parse_amount("twelve"))`, out: 'ERROR: bad amount \'twelve\'\nTraceback (most recent call last):\n  File "<exec>", line 8, in parse_amount\nValueError: could not convert string to float: \'twelve\'\n12.5 0.0' },
        { h: 'Screen and file at the same time', p: 'One logger, two handlers: warnings on screen, everything in a file. This is the usual set-up for scheduled jobs.',
          code: R`
import logging

log = logging.getLogger("billing")
log.setLevel(logging.DEBUG)

console = logging.StreamHandler()                 # the screen (stderr)
console.setLevel(logging.WARNING)
file = logging.FileHandler("app.log", mode="w", encoding="utf-8")
file.setLevel(logging.DEBUG)

fmt = logging.Formatter("%(levelname)s %(name)s: %(message)s")
for handler in (console, file):
    handler.setFormatter(fmt)
    log.addHandler(handler)

log.debug("cache miss for user 7")
log.warning("slow response: 2.4 s")
file.close()

print("--- app.log ---")
print(open("app.log", encoding="utf-8").read(), end="")`, out: 'WARNING billing: slow response: 2.4 s\n--- app.log ---\nDEBUG billing: cache miss for user 7\nWARNING billing: slow response: 2.4 s',
          tip: 'For long-running services use <code>RotatingFileHandler</code> (new file every N MB) — or log to stdout and let Docker / Azure / systemd collect it.' },
        { h: 'A typical real set-up', p: 'Library modules only <b>get</b> a logger. The entry point configures logging once, often from an environment variable so ops can turn on DEBUG without a deploy.',
          code: R`
# billing.py — a module: never configure logging here
import logging
log = logging.getLogger(__name__)          # name = "billing"

def charge(order_id, amount):
    log.info("charging order %s: %.2f", order_id, amount)
    ...

# main.py — the entry point
import logging, os
import billing

def main():
    logging.basicConfig(
        level=os.environ.get("LOG_LEVEL", "INFO"),
        format="%(asctime)s %(levelname)-8s %(name)s | %(message)s",
    )
    logging.getLogger("urllib3").setLevel(logging.WARNING)   # quiet a chatty library
    billing.charge(17, 49.5)

if __name__ == "__main__":
    main()`, norun: true },
      ],
      gotchas: [
        '<code>basicConfig</code> does nothing if logging is already configured (in a real program, the first call wins). Call it once, early.',
        '<code>log.info(f"user {uid}")</code> builds the string even when INFO is off. <code>log.info("user %s", uid)</code> is lazier and lets log tools group similar messages.',
        'The default level is WARNING — that is why your first <code>log.info()</code> shows nothing.',
        'Never log passwords, tokens or full card numbers. Logs are copied to many places.',
        'Adding a handler every time a function runs gives <b>duplicate</b> lines. Set up handlers once.',
      ],
      tryit: [
        { task: 'Set up logging at DEBUG with the format <code>"%(levelname)s - %(message)s"</code> and log one message of each level.', sol: 'import logging\n\nlogging.basicConfig(level=logging.DEBUG, format="%(levelname)s - %(message)s")\nlog = logging.getLogger("try")\nlog.debug("d")\nlog.info("i")\nlog.warning("w")\nlog.error("e")\nlog.critical("c")', lang: 'py' },
        { task: 'Catch <code>1 / 0</code> and log it with <code>log.exception</code>.', sol: 'import logging\n\nlogging.basicConfig(format="%(levelname)s %(message)s")\nlog = logging.getLogger("calc")\ntry:\n    1 / 0\nexcept ZeroDivisionError:\n    log.exception("division failed")', lang: 'py' },
        {"task": "Two handlers on one logger: the screen shows <b>INFO and up</b>, the file <code>app.log</code> gets only <b>WARNING and up</b>. Log one DEBUG, one INFO and one WARNING line, then print the file.", "hint": "Give each handler its own level with <code>setLevel</code>; the logger itself stays at DEBUG. Close the file handler before you read the file.", "sol": "import logging, sys\n\nlog = logging.getLogger(\"shop\")\nlog.setLevel(logging.DEBUG)\nlog.propagate = False          # do not also send to the root logger\nlog.handlers.clear()           # so running it twice does not double the lines\n\nscreen = logging.StreamHandler(sys.stdout)\nscreen.setLevel(logging.INFO)\nfile = logging.FileHandler(\"app.log\", mode=\"w\")\nfile.setLevel(logging.WARNING)\nfmt = logging.Formatter(\"%(levelname)s %(name)s: %(message)s\")\nfor handler in (screen, file):\n    handler.setFormatter(fmt)\n    log.addHandler(handler)\n\nlog.debug(\"not shown anywhere\")\nlog.info(\"order 7 saved\")\nlog.warning(\"stock low: pens\")\n\nfile.close()\nprint(\"--- app.log:\")\nprint(open(\"app.log\").read(), end=\"\")"},
        {"task": "Write <code>process(order)</code> that logs INFO when an order is saved and WARNING when its amount is 0. Use %-style arguments and show the function name in the format.", "hint": "<code>%(funcName)s</code> in the format adds the name of the function that logged. Call <code>log.warning(\"order %s has amount 0\", order[\"id\"])</code>.", "sol": "import logging, sys\n\nlog = logging.getLogger(\"shop\")\nlog.setLevel(logging.DEBUG)\nlog.propagate = False          # do not also send to the root logger\nlog.handlers.clear()           # so running it twice does not double the lines\n\nhandler = logging.StreamHandler(sys.stdout)\nhandler.setFormatter(logging.Formatter(\"%(levelname)-7s %(funcName)s: %(message)s\"))\nlog.addHandler(handler)\n\ndef process(order):\n    if order[\"amount\"] == 0:\n        log.warning(\"order %s has amount 0\", order[\"id\"])\n        return\n    log.info(\"order %s saved: %.2f\", order[\"id\"], order[\"amount\"])\n\nfor order in [{\"id\": 1, \"amount\": 120}, {\"id\": 2, \"amount\": 0}, {\"id\": 3, \"amount\": 45.5}]:\n    process(order)"},
      ],
      quiz: [
        { q: 'Which level is shown by default (no configuration)?', opts: ['WARNING and above', 'Everything', 'INFO and above', 'Only CRITICAL'], a: 0, why: 'The root logger starts at WARNING.' },
        { q: 'Logger level is DEBUG, handler level is ERROR. Does <code>log.warning()</code> appear?', opts: ['No — the handler stops it', 'Yes', 'Only in a file', 'It raises an error'], a: 0, why: 'A message must pass both levels.' },
        { q: 'What does <code>log.exception("x")</code> add compared with <code>log.error("x")</code>?', opts: ['The traceback of the current exception', 'A timestamp', 'An email alert', 'Nothing'], a: 0, why: 'Use it inside except blocks.' },
        { q: 'How should a module get its logger?', opts: ['logging.getLogger(__name__)', 'logging.basicConfig()', 'print()', 'logging.root'], a: 0, why: 'The module path becomes the logger name, so you know where each line came from.' },
        {"q": "Why write <code>log.info(\"Total %s\", total)</code> instead of <code>log.info(f\"Total {total}\")</code>?", "opts": ["The text is only built if the message is really shown", "f-strings do not work in logging", "It is the only way to log numbers", "It writes the message to a file"], "a": 0, "why": "With <code>%s</code> + arguments, logging fills in the values <b>only when</b> the level is on. Both work; the %-style also lets log tools group the same message."},
      ],
      keywords: ['logging', 'getLogger', '__name__', 'DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL', 'basicConfig', 'handler', 'StreamHandler', 'FileHandler', 'Formatter', 'log.exception', 'RotatingFileHandler', 'LOG_LEVEL'],
      docs: [['Logging HOWTO', 'https://docs.python.org/3/howto/logging.html'], ['Logging cookbook', 'https://docs.python.org/3/howto/logging-cookbook.html']],
      related: ['exceptions', 'cli', 'modules', 'files'],
    },
    // ------------------------------------------------------------------
    {
      id: 'fastapi', stage: 'work', e: '🚀', level: 3,
      title: 'Your own web API with FastAPI',
      one: 'FastAPI turns normal Python functions into web endpoints. A decorator gives the URL (<code>@app.get("/items/{item_id}")</code>); <b>type hints</b> say what the input must look like, and FastAPI checks it, converts it and writes the docs for you.',
      why: 'Sooner or later a script needs to be used by other programs: a dashboard, a mobile app, another team. FastAPI is the most popular modern way to do that in Python, and it builds directly on what you know: functions, type hints, dataclass-like models and async.',
      remember: 'Path parts in <code>{}</code> become arguments; other simple arguments are <b>query</b> parameters; a Pydantic model argument is the <b>JSON body</b>. Bad input → automatic <b>422</b>. Raise <code>HTTPException</code> for your own errors. Open <code>/docs</code> to try it.',
      analogy: { e: '🛎️', t: 'FastAPI is a hotel front desk. Each route is a desk for one kind of request (“check-in”, “room service”). The receptionist (Pydantic) checks the form before it reaches the manager (your function): a missing name or a negative price is sent back with a note saying which box is wrong — the manager never sees it.' },
      sections: [
        { h: 'Install and run', p: 'Put the app in <code>main.py</code>, start the development server, and open the built-in interactive docs in your browser.',
          code: R`
python -m pip install "fastapi[standard]"
fastapi dev main.py
#  Serving at: http://127.0.0.1:8000
#  API docs:   http://127.0.0.1:8000/docs     ← try every endpoint from here`, lang: 'sh',
          tip: 'A server needs real network sockets, so FastAPI itself does not run in this browser playground. The responses below were recorded from the real app.' },
        { h: 'Send requests to an app', p: 'Pick a request. See which function answers (highlighted), and the exact response FastAPI sends back — including the automatic errors.',
          widget: { id: 'apiroutes', title: 'Routes, parameters and validation', try: 'compare <code>GET /items/9</code> (your 404) with <code>GET /items/abc</code> (FastAPI’s 422 — your function never runs). Then send the POST with an empty name.' } },
        { h: 'Pydantic: the checker behind FastAPI', p: 'Request bodies are <b>Pydantic models</b>: classes with type hints and rules. Pydantic converts what it safely can (<code>"6"</code> → 6.0) and reports everything else. This part runs here.',
          code: R`
from pydantic import BaseModel, Field, ValidationError

class NewItem(BaseModel):
    name: str = Field(min_length=1)
    price: float = Field(gt=0)
    tags: list[str] = []

print(NewItem(name="mug", price="6"))
print(NewItem.model_validate({"name": "pen", "price": 1.5, "tags": ["office"]}).model_dump())

try:
    NewItem(name="", price=-1)
except ValidationError as e:
    for err in e.errors():
        print(err["loc"], err["msg"])`, out: "name='mug' price=6.0 tags=[]\n{'name': 'pen', 'price': 1.5, 'tags': ['office']}\n('name',) String should have at least 1 character\n('price',) Input should be greater than 0",
          tip: 'Pydantic is useful without FastAPI too: validate config files, API responses and CSV rows with the same models.' },
        { h: 'Test it without a server', p: '<code>TestClient</code> sends fake requests straight to your app — fast pytest tests, no network.',
          code: R`
# test_main.py
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_get_item():
    r = client.get("/items/2")
    assert r.status_code == 200
    assert r.json()["name"] == "notebook"

def test_missing_item():
    assert client.get("/items/9").status_code == 404

def test_bad_price():
    r = client.post("/items", json={"name": "mug", "price": -1})
    assert r.status_code == 422`, norun: true },
        { h: 'Real-world pieces: async, settings, auth', p: 'Endpoints can be <code>async def</code> when they wait on other services. <code>Depends</code> runs shared checks (like an API key) before your function.',
          code: R`
import os
import httpx
from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI(title="Stock service")

def require_key(x_api_key: str = Header()):          # reads the "X-API-Key" header
    if x_api_key != os.environ["API_KEY"]:
        raise HTTPException(status_code=401, detail="Bad API key")

@app.get("/stock/{sku}", dependencies=[Depends(require_key)])
async def stock(sku: str):
    async with httpx.AsyncClient(timeout=5) as client:
        r = await client.get(f"https://warehouse.example.com/sku/{sku}")
    if r.status_code == 404:
        raise HTTPException(status_code=404, detail="Unknown SKU")
    r.raise_for_status()
    return {"sku": sku, "in_stock": r.json()["qty"]}`, norun: true,
          tip: 'For production run it with several workers (<code>fastapi run</code> or uvicorn/gunicorn) behind HTTPS, and keep secrets in environment variables.' },
      ],
      gotchas: [
        'Order matters: <code>/items/latest</code> must be declared <b>before</b> <code>/items/{item_id}</code>, or “latest” is parsed as an id (422).',
        'A blocking call (<code>requests.get</code>, <code>time.sleep</code>) inside <code>async def</code> freezes the whole server. Use httpx async — or a plain <code>def</code> endpoint, which FastAPI runs in a thread.',
        'Return data, not secrets: use a response model so fields like <code>password_hash</code> are never sent.',
        'The in-memory <code>ITEMS</code> dict is lost on restart and is not shared between workers. Real apps use a database.',
      ],
      tryit: [
        { task: 'Make a Pydantic model <code>Signup</code> with <code>email: str</code> and <code>age: int = Field(ge=18)</code>. Validate <code>{"email": "a@b.c", "age": "17"}</code> and print the error message.', hint: 'ValidationError → e.errors()[0]["msg"]', sol: 'from pydantic import BaseModel, Field, ValidationError\n\nclass Signup(BaseModel):\n    email: str\n    age: int = Field(ge=18)\n\ntry:\n    Signup.model_validate({"email": "a@b.c", "age": "17"})\nexcept ValidationError as e:\n    print(e.errors()[0]["msg"])', lang: 'py' },
        { task: 'Turn <code>NewItem(name="cap", price=9)</code> into JSON text with <code>model_dump_json()</code>.', sol: 'from pydantic import BaseModel\n\nclass NewItem(BaseModel):\n    name: str\n    price: float\n\nprint(NewItem(name="cap", price=9).model_dump_json())', lang: 'py' },
        {"task": "Parse JSON text straight into a model with <code>Order.model_validate_json(...)</code>. Then try bad JSON and print <b>which fields</b> failed and why. (This is what FastAPI does with a request body before it calls your function.)", "hint": "Catch <code>ValidationError</code> and loop over <code>e.errors()</code>: each error has <code>\"loc\"</code> (the field) and <code>\"type\"</code> (the reason).", "sol": "from pydantic import BaseModel, Field, ValidationError\n\nclass Order(BaseModel):\n    items: list[str]\n    total: float = Field(gt=0)\n\ngood = Order.model_validate_json('{\"items\": [\"pen\", \"cup\"], \"total\": \"5.5\"}')\nprint(good)                       # \"5.5\" became 5.5\n\ntry:\n    Order.model_validate_json('{\"items\": \"pen\", \"total\": 0}')\nexcept ValidationError as e:\n    for err in e.errors():\n        print(err[\"loc\"], err[\"type\"])"},
        {"task": "Query parameters follow the same rules as model fields. Make <code>Filter(q: str | None = None, max_price: float = 100.0, page: int = Field(1, ge=1))</code>. Print <code>Filter()</code>, <code>Filter(q=\"pen\", page=2)</code>, and the error for <code>page=0</code>.", "hint": "In FastAPI you would write the same thing as function parameters: <code>def search(q: str | None = None, max_price: float = 100.0, page: int = Query(1, ge=1))</code>.", "sol": "from pydantic import BaseModel, Field, ValidationError\n\nclass Filter(BaseModel):\n    q: str | None = None\n    max_price: float = 100.0\n    page: int = Field(1, ge=1)\n\nprint(Filter())                   # defaults are not converted: write 100.0, not 100\nprint(Filter(q=\"pen\", page=2))\ntry:\n    Filter(page=0)\nexcept ValidationError as e:\n    err = e.errors()[0]\n    print(err[\"loc\"], err[\"type\"])     # like /search?page=0 → 422"},
      ],
      quiz: [
        { q: 'In <code>@app.get("/users/{user_id}")</code> with <code>def get_user(user_id: int, full: bool = False)</code>, what is <code>full</code>?', opts: ['A query parameter (?full=true)', 'Part of the path', 'The JSON body', 'A header'], a: 0, why: 'Simple arguments not in the path are query parameters.' },
        { q: 'A client calls <code>/users/abc</code>. What happens?', opts: ['422 — get_user never runs', '500 server error', '404', 'user_id is "abc"'], a: 0, why: 'FastAPI validates the int before calling your code.' },
        { q: 'How does your function return a 404?', opts: ['raise HTTPException(status_code=404, ...)', 'return 404', 'print("404")', 'sys.exit(404)'], a: 0, why: 'FastAPI turns the exception into a JSON error response.' },
        { q: 'Where do you see and try all endpoints of a running FastAPI app?', opts: ['/docs', '/admin', '/help', '/swagger.py'], a: 0, why: 'FastAPI generates interactive docs from your type hints.' },
        {"q": "A POST endpoint <b>creates</b> a new item. Which status code should it return?", "opts": ["201 Created", "200 OK", "204 No Content", "302 Found"], "a": 0, "why": "201 tells the client something new was made. In FastAPI: <code>@app.post(\"/items\", status_code=201)</code>. 204 means success with <b>no</b> body."},
      ],
      keywords: ['FastAPI', 'endpoint', 'route', 'path parameter', 'query parameter', 'request body', 'Pydantic', 'BaseModel', 'Field', 'HTTPException', '422', 'TestClient', 'Depends', 'uvicorn', '/docs', 'OpenAPI'],
      docs: [['FastAPI tutorial', 'https://fastapi.tiangolo.com/tutorial/'], ['Pydantic: models', 'https://docs.pydantic.dev/latest/concepts/models/']],
      related: ['apis', 'type-hints', 'dataclasses', 'async', 'testing'],
    },
  ]);
})(window.SD);
