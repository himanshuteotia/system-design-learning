// Stage 5 — Pythonic tools: files & pathlib, venv & pip, generators, decorators, context managers, type hints.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'files', stage: 'pro', e: '📄', level: 2,
      title: 'Files and paths: open, with, pathlib, JSON and CSV',
      one: 'Open files with <code>with open(...)</code> so they always close. Build paths with <code>pathlib.Path</code>, not string cutting. Use the <code>json</code> and <code>csv</code> modules for those formats.',
      why: 'Reading exports, writing reports, saving settings — most work scripts touch files. Done badly, you lose data (the wrong mode), break on Windows (hand-made paths) or leave files locked.',
      remember: '<code>"w"</code> wipes the file first; <code>"a"</code> adds to the end; <code>"x"</code> refuses to overwrite. Always pass <code>encoding="utf-8"</code> for text, and <code>newline=""</code> for CSV.',
      analogy: { e: '📓', t: 'Opening a file is borrowing a notebook from a library. <code>with</code> is the rule “give it back when you leave the room” — even if you leave because something went wrong. The mode is what you are allowed to do: read only, tear out all pages and start again (<code>w</code>), or only add at the back (<code>a</code>).' },
      sections: [
        { h: 'Read and write text', p: '<code>with</code> closes the file at the end of the block. Loop over a file object to read it <b>line by line</b> — this works even for files bigger than your memory.',
          code: R`
with open("todo.txt", "w", encoding="utf-8") as f:
    f.write("buy milk\n")
    f.write("email Ben\n")

with open("todo.txt", "a", encoding="utf-8") as f:
    f.write("book flights\n")

with open("todo.txt", encoding="utf-8") as f:       # "r" is the default
    for n, line in enumerate(f, 1):
        print(n, line.rstrip("\n"))`, out: '1 buy milk\n2 email Ben\n3 book flights', tip: 'Every ▶ Run here uses a small in-browser file system, so file examples work — but the files vanish when you reload.' },
        { h: 'Pick the right mode', p: 'Choose a mode and whether the file exists. Watch the before/after — and the two errors.',
          widget: { id: 'filemodes', title: 'open() modes', try: 'pick <b>"w"</b> with an existing file: the old line is gone. Then <b>"x"</b>. Then <b>"r+"</b>.' } },
        { h: 'pathlib: paths as objects', p: '<code>Path</code> joins with <code>/</code>, knows the name, stem and suffix, and has short helpers: <code>read_text</code>, <code>write_text</code>, <code>exists</code>, <code>mkdir</code>, <code>glob</code>.',
          widget: { id: 'pathplay', title: 'Take a path apart', try: 'try <code>archive.tar.gz</code> and <code>.bashrc</code>. What is the suffix of each?' } },
        { h: 'Folders and globbing', p: 'Create folders, write files, and find files by pattern.',
          code: R`
from pathlib import Path

base = Path("reports")
(base / "2026").mkdir(parents=True, exist_ok=True)
for month in ["jan", "feb", "mar"]:
    (base / "2026" / f"{month}.csv").write_text("id,amount\n", encoding="utf-8")
(base / "2026" / "notes.txt").write_text("hi", encoding="utf-8")

csvs = sorted(p.name for p in base.glob("**/*.csv"))
print(csvs)
print((base / "2026" / "feb.csv").exists(), (base / "missing.csv").exists())`, out: "['feb.csv', 'jan.csv', 'mar.csv']\nTrue False" },
        { h: 'JSON: dicts and lists ↔ text', p: '<code>json.dump</code> writes Python data as JSON; <code>json.load</code> reads it back. Use <code>indent=2</code> for humans. Only dicts, lists, strings, numbers, booleans and None can be saved directly.',
          code: R`
import json
from pathlib import Path

settings = {"theme": "dark", "langs": ["en", "ar"], "beta": True, "limit": None}
Path("settings.json").write_text(json.dumps(settings, indent=2), encoding="utf-8")

loaded = json.loads(Path("settings.json").read_text(encoding="utf-8"))
print(loaded["langs"], loaded["beta"], loaded == settings)
print(json.dumps({"ok": True, "n": 1.5}))`, out: "['en', 'ar'] True True\n{\"ok\": true, \"n\": 1.5}" },
        { h: 'CSV: rows of a table', p: '<code>csv.DictReader</code> gives each row as a dict, using the header line as keys. Values are always <b>strings</b> — convert numbers yourself.',
          code: R`
import csv

with open("sales.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["region", "amount"])
    w.writerows([["UAE", "1200"], ["KSA", "800"], ["UAE", "450"]])

totals = {}
with open("sales.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        totals[row["region"]] = totals.get(row["region"], 0) + int(row["amount"])
print(totals)`, out: "{'UAE': 1650, 'KSA': 800}" },
      ],
      gotchas: [
        'Opening with <code>"w"</code> deletes the old content <b>immediately</b> — even if you never write anything.',
        'Without <code>encoding="utf-8"</code>, Windows may use another default and break on Arabic, emoji or accents.',
        'CSV without <code>newline=""</code> gives blank lines between rows on Windows.',
        'Relative paths are relative to where you <b>run</b> the script, not where the script lives. Use <code>Path(__file__).parent / "data.csv"</code> for files next to your script.',
        '<code>json.dumps</code> cannot save sets, dates or your own objects directly — convert them first (list, ISO string, <code>asdict</code>).',
      ],
      tryit: [
        { task: 'Write three names to <code>names.txt</code> (one per line), then read them back into a list without the newlines.', sol: 'from pathlib import Path\nPath("names.txt").write_text("Asha\\nBen\\nChen\\n", encoding="utf-8")\nnames = Path("names.txt").read_text(encoding="utf-8").splitlines()\nprint(names)' },
        { task: 'Save <code>{"count": 3}</code> to <code>state.json</code>, then load it, add 1 and save it again. Print the new count.', sol: 'import json\nfrom pathlib import Path\np = Path("state.json")\np.write_text(json.dumps({"count": 3}))\nstate = json.loads(p.read_text())\nstate["count"] += 1\np.write_text(json.dumps(state))\nprint(json.loads(p.read_text())["count"])' },
        { task: 'Count the words in a text file you create, and print the 2 most common.', sol: 'from collections import Counter\nfrom pathlib import Path\nPath("t.txt").write_text("the cat and the dog and the bird")\nwords = Path("t.txt").read_text().split()\nprint(Counter(words).most_common(2))' },
      ],
      quiz: [
        { q: 'Which mode adds to the end of a file without deleting it?', opts: ['"a"', '"w"', '"r"', '"x"'], a: 0, why: 'a = append.' },
        { q: 'Why use <code>with open(...) as f:</code>?', opts: ['The file is closed automatically, even after an error', 'It reads faster', 'It is required for text files', 'It creates the folder'], a: 0, why: 'with guarantees clean-up.' },
        { q: '<code>Path("data/report.final.csv").suffix</code> is…', opts: ['".csv"', '".final.csv"', '"csv"', '"report"'], a: 0, why: 'suffix is the last extension; suffixes gives all of them.' },
        { q: 'What type is every value from <code>csv.DictReader</code>?', opts: ['str', 'int when it looks like a number', 'Whatever was written', 'bytes'], a: 0, why: 'CSV is text; convert numbers yourself.' },
      ],
      keywords: ['open()', 'file mode', 'with', 'encoding', 'pathlib', 'Path', 'glob', 'json.dumps / loads', 'csv.reader', 'DictReader', '__file__'],
      docs: [['Reading and writing files (tutorial)', 'https://docs.python.org/3/tutorial/inputoutput.html#reading-and-writing-files'], ['pathlib', 'https://docs.python.org/3/library/pathlib.html'], ['csv', 'https://docs.python.org/3/library/csv.html']],
      related: ['context-managers', 'exceptions', 'venv'],
    },

    // ------------------------------------------------------------------
    {
      id: 'venv', stage: 'pro', e: '📦', level: 2,
      title: 'Virtual environments and pip',
      one: 'A <b>virtual environment</b> (venv) is a private folder of packages for one project. <code>pip</code> installs packages into it. <code>requirements.txt</code> lists them so anyone can rebuild the same setup.',
      why: 'Project A needs Django 4, project B needs Django 5. Installing everything into your system Python breaks one of them — or your operating system’s own tools. One venv per project avoids all of that.',
      remember: 'One project → one venv → activate it before <code>pip install</code>. Never commit the <code>.venv</code> folder; commit <code>requirements.txt</code> (or <code>pyproject.toml</code>).',
      analogy: { e: '🧳', t: 'A venv is a suitcase packed for one trip. The beach trip has sunscreen, the ski trip has gloves. You do not empty both into one bag — and you can write a packing list (<code>requirements.txt</code>) so someone else can pack the same suitcase.' },
      sections: [
        { h: 'Create, activate, install', p: 'Run these in a terminal inside your project folder. After activating, your prompt shows <code>(.venv)</code> and <code>python</code>/<code>pip</code> point into the venv.',
          code: R`
cd my-project
python3 -m venv .venv            # create (once)

source .venv/bin/activate        # Mac / Linux
.venv\Scripts\activate           # Windows (PowerShell / cmd)

python -m pip install requests   # install into THIS venv
python -m pip list               # what is installed here
deactivate                       # leave the venv`, lang: 'sh', tip: 'Use <code>python -m pip</code> instead of plain <code>pip</code>: it guarantees pip belongs to the Python you are running.' },
        { h: 'Where does a package go?', p: 'Click each layer — this is why “it works on my machine” happens.',
          widget: { id: 'stack', title: 'System Python vs a venv', opts: { intro: 'click from top to bottom.', layers: [
            { e: '🖥️', name: 'System Python', tag: 'leave it alone', text: 'The Python that came with your OS or installer. Some system tools depend on it. Installing packages here (<code>sudo pip install</code>) can break them; newer systems block it with “externally-managed-environment”.' },
            { e: '📁', name: '.venv/ in your project', tag: 'python -m venv', text: 'A small folder with its own <code>python</code> and <code>pip</code> that point back to the base interpreter. Cheap to create, safe to delete and rebuild.' },
            { e: '📦', name: '.venv/lib/…/site-packages', tag: 'pip install', text: 'Packages installed while the venv is active land here — only this project sees them.' },
            { e: '📝', name: 'requirements.txt', tag: 'the packing list', text: '<code>pip freeze &gt; requirements.txt</code> writes exact versions. Someone else runs <code>pip install -r requirements.txt</code> in their own fresh venv and gets the same setup.' },
            { e: '🚫', name: '.gitignore', tag: 'do not commit .venv', text: 'The venv contains paths for <b>your</b> machine. Add <code>.venv/</code> to <code>.gitignore</code>; commit the requirements file instead.' },
          ] } } },
        { h: 'Pin and share', p: 'Freeze the exact versions you tested with, so a new release next month cannot break your script.',
          code: R`
python -m pip freeze > requirements.txt
cat requirements.txt
# certifi==2026.11.1
# charset-normalizer==3.4.2
# idna==3.10
# requests==2.32.5
# urllib3==2.5.0

# on another machine / in CI:
python3 -m venv .venv && source .venv/bin/activate
python -m pip install -r requirements.txt`, lang: 'sh' },
        { h: 'Am I in a venv?', p: 'Inside a venv, <code>sys.prefix</code> (where packages go) differs from <code>sys.base_prefix</code> (the real Python install). Run this on your own machine with and without activating.',
          code: R`
import sys
print("python:", sys.executable)
print("in a venv:", sys.prefix != sys.base_prefix)`, tip: 'Most “ModuleNotFoundError after pip install” problems are two Pythons: pip installed into one, and your editor or terminal runs the other. Check <code>sys.executable</code>.' },
        { h: 'Modern tools (good to know)', p: '<b>pyproject.toml</b> is the modern place to describe a project and its dependencies. <b>uv</b> is a very fast all-in-one tool (<code>uv venv</code>, <code>uv pip install</code>, <code>uv run</code>). <b>pipx</b> installs command-line apps (like <code>black</code>) each in its own venv. Learn plain <code>venv</code> + <code>pip</code> first — every tool builds on them.',
          code: R`
# pyproject.toml (minimal)
[project]
name = "sales-report"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = ["requests>=2.32", "openpyxl"]`, lang: 'toml' },
      ],
      gotchas: [
        'Installing with <code>pip</code> but running with another <code>python</code> → ModuleNotFoundError. Use <code>python -m pip</code>.',
        'Forgetting to activate: packages go to the wrong place. Look for <code>(.venv)</code> in your prompt.',
        'Committing <code>.venv/</code> to git: huge, machine-specific, useless to others.',
        'Moving or renaming a project folder can break its venv. Just delete <code>.venv</code> and recreate it from requirements.',
        'In VS Code, pick the interpreter from <code>.venv</code> (Command Palette → “Python: Select Interpreter”).',
      ],
      tryit: [
        { task: 'Create a project folder with a venv, install <code>rich</code>, and print a coloured line with <code>from rich import print; print("[bold green]hello[/]")</code>.', sol: 'mkdir hello-rich && cd hello-rich\npython3 -m venv .venv\nsource .venv/bin/activate\npython -m pip install rich\npython -c \'from rich import print; print("[bold green]hello[/]")\'', lang: 'sh' },
        { task: 'Write the requirements file for that project, delete the venv, and rebuild it from the file.', sol: 'python -m pip freeze > requirements.txt\ndeactivate\nrm -rf .venv\npython3 -m venv .venv && source .venv/bin/activate\npython -m pip install -r requirements.txt', lang: 'sh' },
        {"task": "Write a few lines that print whether the code runs <b>inside a venv</b>, and which Python it uses.", "hint": "In a venv, <code>sys.prefix</code> (the venv folder) is different from <code>sys.base_prefix</code> (the Python it was made from).", "sol": "import sys\n\nin_venv = sys.prefix != sys.base_prefix\nprint(\"inside a venv:\", in_venv)   # False here: ▶ Run uses the browser’s Python, which has no venv. Try it in your terminal.\nprint(\"python:\", sys.executable)"},
        {"task": "Read the text of a <code>requirements.txt</code> and print each package with its version rule. Skip empty lines and <code>#</code> comments.", "hint": "Split on the first character that is one of <code>=&lt;&gt;~!</code>. <code>re.match(r\"([\\w.-]+)\\s*(.*)\", line)</code> gives the name and the rest.", "sol": "import re\n\ntext = \"\"\"# web tools\nrequests>=2,<3\n\nrich==13.7.1\npandas\n\"\"\"\n\nfor line in text.splitlines():\n    line = line.strip()\n    if not line or line.startswith(\"#\"):\n        continue\n    name, rule = re.match(r\"([\\w.-]+)\\s*(.*)\", line).groups()\n    print(f\"{name:<10} {rule or 'any version'}\")"},
      ],
      quiz: [
        { q: 'Why one venv per project?', opts: ['Projects can need different versions of the same package', 'It makes Python faster', 'pip only works in a venv', 'Git requires it'], a: 0, why: 'Isolation avoids version conflicts.' },
        { q: 'What should you commit to git?', opts: ['requirements.txt (or pyproject.toml)', 'The .venv folder', 'site-packages', 'Nothing'], a: 0, why: 'The list of packages, not the installed files.' },
        { q: 'Best way to run pip?', opts: ['python -m pip install …', 'sudo pip install …', 'pip3 from anywhere', 'Download wheels by hand'], a: 0, why: 'It uses the pip of the exact Python you run.' },
        {"q": "Which line in <code>requirements.txt</code> allows any 2.x version of requests, but not 3.0?", "opts": ["<code>requests&gt;=2,&lt;3</code>", "<code>requests==2</code>", "<code>requests&gt;2</code>", "<code>requests~=3</code>"], "a": 0, "why": "<code>&gt;=2,&lt;3</code> means “2.0 or newer, but below 3”. <code>==2</code> allows only exactly 2.0; <code>&gt;2</code> also allows 3.x."},
        {"q": "Which line shows <b>which Python</b> (and so which venv) is running your code?", "opts": ["<code>print(sys.executable)</code>", "<code>print(os.getcwd())</code>", "<code>print(__file__)</code>", "<code>print(sys.version)</code>"], "a": 0, "why": "<code>sys.executable</code> is the path of the Python program. Inside a venv it ends in <code>.venv/bin/python</code>. The folder you are in (<code>getcwd</code>) says nothing about it."},
      ],
      keywords: ['virtual environment', 'venv', 'activate', 'pip', 'site-packages', 'requirements.txt', 'pip freeze', 'pyproject.toml', 'uv', 'pipx', 'sys.executable'],
      docs: [['venv (reference)', 'https://docs.python.org/3/library/venv.html'], ['Installing packages (Python Packaging User Guide)', 'https://packaging.python.org/en/latest/tutorials/installing-packages/']],
      related: ['modules', 'files'],
    },

    // ------------------------------------------------------------------
    {
      id: 'generators', stage: 'pro', e: '🌊', level: 3,
      title: 'Iterators and generators: one value at a time',
      one: 'A <b>generator</b> is a function with <code>yield</code>. It gives values one at a time and pauses in between, so it can handle huge or endless data using almost no memory.',
      why: 'Reading a 5 GB log, streaming rows from a database, paging through an API — you cannot load it all into a list. Generators let you process it as a stream, and they make pipelines that are short and clear.',
      remember: '<code>yield</code> = “give one value and pause here”. Nothing runs until someone asks for a value (<code>for</code>, <code>next()</code>, <code>list()</code>). A generator can be used only <b>once</b>.',
      analogy: { e: '🚰', t: 'A list is a full bucket of water — you need room for all of it. A generator is a tap: you get water only when you open it, one glass at a time, and the tank can be as big as you like.' },
      sections: [
        { h: 'yield pauses the function', p: 'Each <code>next()</code> runs the function until the next <code>yield</code>, hands back that value, and freezes. When the function ends, the generator raises <code>StopIteration</code> (a <code>for</code> loop handles that for you).',
          code: R`
def countdown(n):
    print("start")
    while n > 0:
        yield n
        n -= 1
    print("end")

gen = countdown(3)
print("made the generator — nothing printed yet")
print(next(gen))
print(next(gen))
for x in gen:          # continues where it paused
    print(x)`, out: 'made the generator — nothing printed yet\nstart\n3\n2\n1\nend' },
        { h: 'Pull values through a pipeline', p: 'Press <b>next()</b> and watch one number at a time travel through each step. Compare the work with the list version.',
          widget: { id: 'lazy', title: 'Lazy evaluation', try: 'press next() three times. How many numbers did the generator touch? How many would the list version touch?' } },
        { h: 'A real pipeline: read a big log', p: 'Each step is a small generator. Together they read a file line by line, never holding more than one line in memory.',
          code: R`
from pathlib import Path
Path("app.log").write_text(
    "INFO start\nERROR db timeout\nINFO ok\nERROR disk full\nWARN slow\nERROR db timeout\n")

def read_lines(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            yield line.rstrip("\n")

def only(level, lines):
    for line in lines:
        if line.startswith(level):
            yield line.split(" ", 1)[1]

from collections import Counter
errors = only("ERROR", read_lines("app.log"))
print(Counter(errors).most_common())`, out: "[('db timeout', 2), ('disk full', 1)]" },
        { h: 'Iterators: what for really uses', p: 'An <b>iterable</b> is anything you can loop over (list, str, dict, file). <code>iter()</code> turns it into an <b>iterator</b>, which remembers its position; <code>next()</code> moves it on. Generators are iterators you write with <code>yield</code>.',
          code: R`
nums = [10, 20, 30]
it = iter(nums)
print(next(it), next(it))
print(list(it))        # what is left
print(list(it))        # used up!

squares = (n * n for n in range(4))
print(sum(squares), sum(squares))   # second sum is 0`, out: '10 20\n[30]\n[]\n14 0' },
        { h: 'itertools: ready-made building blocks', p: 'The <code>itertools</code> module has fast, lazy tools for slicing, chaining, grouping and combining streams.',
          code: R`
from itertools import islice, count, chain, groupby, batched

evens = (n for n in count(0, 2))          # endless!
print(list(islice(evens, 5)))             # take only 5
print(list(chain([1, 2], (3, 4))))
print(list(batched(range(7), 3)))         # Python 3.12+

words = sorted(["apple", "avocado", "banana", "blueberry", "cherry"])
for letter, group in groupby(words, key=lambda w: w[0]):
    print(letter, list(group))`, out: "[0, 2, 4, 6, 8]\n[1, 2, 3, 4]\n[(0, 1, 2), (3, 4, 5), (6,)]\na ['apple', 'avocado']\nb ['banana', 'blueberry']\nc ['cherry']" },
        { h: 'yield from and paging an API', p: '<code>yield from</code> hands over every value of another iterable. A classic use: hide paging so the caller just sees one long stream.',
          code: R`
def fetch_page(page):                       # pretend API: 3 pages
    data = {1: ["a", "b"], 2: ["c", "d"], 3: ["e"]}
    return data.get(page, [])

def all_items():
    page = 1
    while True:
        items = fetch_page(page)
        if not items:
            return
        yield from items
        page += 1

print(list(all_items()))
print(next(x for x in all_items() if x > "b"))   # stops early: page 2 only`, out: "['a', 'b', 'c', 'd', 'e']\nc" },
      ],
      gotchas: [
        'A generator is used up after one pass. Make a new one (call the function again) or store results in a list if you need them twice.',
        'Printing a generator shows <code>&lt;generator object …&gt;</code>, not its values. Wrap it in <code>list()</code> (only if it is small!).',
        'Code before the first <code>yield</code> runs at the first <code>next()</code>, not when you call the function — surprising for setup code and errors.',
        '<code>len()</code> and indexing do not work on generators.',
      ],
      tryit: [
        { task: 'Write a generator <code>fib()</code> that yields Fibonacci numbers forever. Print the first 10 with <code>islice</code>.', sol: 'from itertools import islice\n\ndef fib():\n    a, b = 0, 1\n    while True:\n        yield a\n        a, b = b, a + b\n\nprint(list(islice(fib(), 10)))' },
        { task: 'Write <code>chunks(items, size)</code> that yields lists of <code>size</code> items (last one may be shorter).', sol: 'def chunks(items, size):\n    batch = []\n    for x in items:\n        batch.append(x)\n        if len(batch) == size:\n            yield batch\n            batch = []\n    if batch:\n        yield batch\n\nprint(list(chunks(range(7), 3)))' },
        { task: 'Find the first number above 1000 that is divisible by 7 and 13, without building a list.', sol: 'from itertools import count\nprint(next(n for n in count(1001) if n % 7 == 0 and n % 13 == 0))' },
        {"task": "Write a generator <code>errors(lines)</code> that yields only the lines containing <code>ERROR</code>, without the line end. Count them without building a list.", "hint": "<code>for line in lines: if \"ERROR\" in line: yield line.rstrip()</code>. Count with <code>sum(1 for _ in errors(lines))</code>. A real file object works the same way, line by line.", "sol": "def errors(lines):\n    for line in lines:\n        if \"ERROR\" in line:\n            yield line.rstrip()\n\nlog_lines = [\"INFO start\\n\", \"ERROR disk full\\n\", \"INFO ok\\n\", \"ERROR timeout\\n\"]\nfor e in errors(log_lines):\n    print(e)\nprint(sum(1 for _ in errors(log_lines)), \"errors\")"},
      ],
      quiz: [
        { q: 'What does <code>yield</code> do?', opts: ['Gives one value and pauses the function', 'Ends the function like return', 'Prints a value', 'Creates a list'], a: 0, why: 'The function resumes from there on the next request.' },
        { q: '<code>g = (x for x in [1, 2])</code>; <code>list(g)</code>; <code>list(g)</code> → second result?', opts: ['[]', '[1, 2]', 'Error', 'None'], a: 0, why: 'Generators are single-use.' },
        { q: 'Why use a generator to read a 5 GB file?', opts: ['Only one line is in memory at a time', 'It reads faster from disk', 'Lists cannot hold strings', 'It compresses the file'], a: 0, why: 'Lazy processing keeps memory flat.' },
        {"q": "What does this print, in order?<pre>def gen():\n    print(\"start\")\n    yield 1\n\ng = gen()\nprint(\"made\")\nprint(next(g))</pre>", "opts": ["made, start, 1", "start, made, 1", "start, 1, made", "made, 1"], "a": 0, "why": "Calling <code>gen()</code> runs <b>nothing</b> — it only makes the generator. The body starts at the first <code>next()</code> and stops at <code>yield</code>."},
        {"q": "<code>g = (x for x in [])</code>. What does <code>next(g, \"none\")</code> give?", "opts": ["\"none\"", "StopIteration", "None", "An empty list"], "a": 0, "why": "<code>next(g)</code> alone raises <code>StopIteration</code> when nothing is left. A second argument is the default to return instead."},
      ],
      keywords: ['iterable', 'iterator', 'iter()', 'next()', 'StopIteration', 'generator', 'yield', 'yield from', 'lazy evaluation', 'itertools', 'islice', 'groupby'],
      docs: [['Generators (tutorial)', 'https://docs.python.org/3/tutorial/classes.html#generators'], ['itertools', 'https://docs.python.org/3/library/itertools.html']],
      related: ['comprehensions', 'files', 'loops'],
    },

    // ------------------------------------------------------------------
    {
      id: 'decorators', stage: 'pro', e: '🎀', level: 3,
      title: 'Decorators: wrap a function with extra behaviour',
      one: 'A decorator is a function that takes a function and returns a new one that does something <b>around</b> it — log, time, retry, cache, check permissions. <code>@name</code> above a <code>def</code> applies it.',
      why: 'You will meet decorators everywhere: <code>@app.get</code> in web frameworks, <code>@pytest.fixture</code>, <code>@dataclass</code>, <code>@cache</code>. Writing a simple one yourself removes copy-pasted logging and retry code.',
      remember: '<code>@deco</code> above <code>def f</code> means <code>f = deco(f)</code>. Always use <code>@functools.wraps(func)</code> on the wrapper. Several decorators wrap like an onion: the top one is outermost.',
      analogy: { e: '🎁', t: 'A decorator is gift wrapping. The present (your function) does not change, but now there is a layer around it: a card is read before opening (logging), a timer starts and stops (timing). Wrap it twice and you open the outer layer first.' },
      sections: [
        { h: 'Build one by hand', p: 'It is just closures from stage 3: a function that defines a <code>wrapper</code>, which calls the original. <code>*args, **kwargs</code> pass any arguments through.',
          code: R`
from functools import wraps
import time

def timed(func):
    @wraps(func)                       # keep the name and docstring
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        ms = (time.perf_counter() - start) * 1000
        print(f"{func.__name__} took {ms:.0f} ms")
        return result
    return wrapper

@timed                                 # same as: slow_sum = timed(slow_sum)
def slow_sum(n):
    return sum(range(n))

print(slow_sum(1_000_000))
print(slow_sum.__name__)`, tip: 'Without <code>@wraps</code>, <code>slow_sum.__name__</code> would be <code>"wrapper"</code> — confusing in logs and tracebacks.' },
        { h: 'Stack them: order matters', p: 'Add decorators on top and watch the call go in and out through each layer.',
          widget: { id: 'decostack', title: 'Decorator stack', try: 'make the stack <code>@double</code> over <code>@add_one</code>, then the other way round. Why do the results differ?' } },
        { h: 'Decorators with arguments', p: 'To write <code>@retry(times=3)</code>, add one more layer: a function that takes the settings and <b>returns</b> the decorator.',
          code: R`
from functools import wraps

def retry(times=3, on=(ConnectionError,)):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except on as e:
                    print(f"attempt {attempt}: {e}")
            raise RuntimeError(f"{func.__name__} failed {times} times")
        return wrapper
    return decorator

calls = {"n": 0}
@retry(times=4)
def flaky():
    calls["n"] += 1
    if calls["n"] < 3:
        raise ConnectionError("timeout")
    return "ok"

print(flaky())`, out: 'attempt 1: timeout\nattempt 2: timeout\nok' },
        { h: 'Built-in decorators you should use', p: '<code>functools.cache</code> remembers results (memoization) — a slow recursive function becomes instant. You already met <code>@property</code>, <code>@classmethod</code>, <code>@staticmethod</code>, <code>@dataclass</code>.',
          code: R`
from functools import cache

calls = 0
@cache
def fib(n):
    global calls
    calls += 1
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(80))
print("calls:", calls)       # without @cache: about 37 trillion`, out: '23416728348467685\ncalls: 81' },
      ],
      gotchas: [
        'Forgetting <code>return result</code> in the wrapper → the decorated function suddenly returns None.',
        'Forgetting <code>@wraps(func)</code> → wrong <code>__name__</code> and docstring; some frameworks break.',
        '<code>@retry</code> vs <code>@retry()</code>: a decorator that takes arguments must be called, even with none.',
        '<code>@cache</code> keeps every result forever — use <code>@lru_cache(maxsize=…)</code> for unbounded inputs, and only on functions whose arguments are hashable and whose result depends only on them.',
      ],
      tryit: [
        { task: 'Write <code>@shout</code> that upper-cases the string a function returns.', sol: 'from functools import wraps\n\ndef shout(func):\n    @wraps(func)\n    def wrapper(*args, **kwargs):\n        return func(*args, **kwargs).upper()\n    return wrapper\n\n@shout\ndef greet(name):\n    return f"hello {name}"\n\nprint(greet("asha"))' },
        { task: 'Write <code>@count_calls</code> that stores how many times a function was called in <code>func.calls</code>.', sol: 'from functools import wraps\n\ndef count_calls(func):\n    @wraps(func)\n    def wrapper(*args, **kwargs):\n        wrapper.calls += 1\n        return func(*args, **kwargs)\n    wrapper.calls = 0\n    return wrapper\n\n@count_calls\ndef hi():\n    return "hi"\n\nhi(); hi(); hi()\nprint(hi.calls)' },
        { task: 'Write <code>@require_role("admin")</code> that raises <code>PermissionError</code> unless the first argument (a user dict) has that role.', sol: 'from functools import wraps\n\ndef require_role(role):\n    def decorator(func):\n        @wraps(func)\n        def wrapper(user, *args, **kwargs):\n            if user.get("role") != role:\n                raise PermissionError(f"{user[\'name\']} is not {role}")\n            return func(user, *args, **kwargs)\n        return wrapper\n    return decorator\n\n@require_role("admin")\ndef delete_all(user):\n    return "deleted"\n\nprint(delete_all({"name": "Asha", "role": "admin"}))\ntry:\n    delete_all({"name": "Ben", "role": "viewer"})\nexcept PermissionError as e:\n    print("denied:", e)' },
        {"task": "Write <code>@retry(times=3)</code>: if the function raises, call it again, up to 3 tries in all; then let the last error go. Test it with a function that fails twice, then works.", "hint": "Three levels: <code>retry(times)</code> returns <code>deco(func)</code>, which returns <code>wrapper</code>. In <code>wrapper</code>: <code>for n in range(1, times + 1): try: return func(...)</code> / <code>except Exception: if n == times: raise</code>.", "sol": "import functools\n\ndef retry(times=3):\n    def deco(func):\n        @functools.wraps(func)\n        def wrapper(*args, **kwargs):\n            for n in range(1, times + 1):\n                try:\n                    return func(*args, **kwargs)\n                except Exception as e:\n                    print(f\"try {n} failed: {e}\")\n                    if n == times:\n                        raise\n        return wrapper\n    return deco\n\ncalls = 0\n\n@retry(times=3)\ndef fetch():\n    global calls\n    calls += 1\n    if calls < 3:\n        raise ConnectionError(\"no network\")\n    return \"data\"\n\nprint(fetch())"},
      ],
      quiz: [
        { q: '<code>@deco</code> above <code>def f(): …</code> is the same as…', opts: ['f = deco(f)', 'f = f(deco)', 'deco = f', 'f(); deco()'], a: 0, why: 'The decorator receives the function and returns its replacement.' },
        { q: 'With <code>@a</code> on top of <code>@b</code>, which wrapper runs first when you call the function?', opts: ['a (the outer one)', 'b', 'Both at the same time', 'Neither'], a: 0, why: 'b wraps f first, then a wraps that; a is the outermost layer.' },
        { q: 'What does <code>@functools.wraps(func)</code> do?', opts: ['Copies the name, docstring etc. to the wrapper', 'Makes it faster', 'Caches results', 'Adds error handling'], a: 0, why: 'It keeps the wrapped function looking like itself.' },
        {"q": "What does this print?<pre>def deco(func):\n    print(\"decorating\")\n    return func\n\n@deco\ndef f():\n    print(\"f runs\")\n\nprint(\"ready\")</pre>", "opts": ["decorating, then ready", "ready", "decorating, f runs, ready", "f runs, ready"], "a": 0, "why": "The decorator runs <b>once</b>, when Python reaches the <code>def</code> — not when you call <code>f</code>. Here <code>f</code> is never called."},
        {"q": "A decorator returns <code>wrapper</code> and does <b>not</b> use <code>@wraps</code>. What is <code>f.__name__</code> now?", "opts": ["\"wrapper\"", "\"f\"", "\"deco\"", "None"], "a": 0, "why": "<code>f</code> now <b>is</b> the wrapper function. <code>@functools.wraps(func)</code> copies the real name and docstring onto it — logs and tracebacks then show <code>f</code>."},
      ],
      keywords: ['decorator', 'wrapper', 'closure', '@wraps', 'decorator with arguments', 'functools.cache', 'lru_cache', 'memoization'],
      docs: [['Decorator (glossary)', 'https://docs.python.org/3/glossary.html#term-decorator'], ['functools', 'https://docs.python.org/3/library/functools.html']],
      related: ['scope', 'func-values', 'properties'],
    },

    // ------------------------------------------------------------------
    {
      id: 'context-managers', stage: 'pro', e: '🔒', level: 3,
      title: 'Context managers: with, __enter__, __exit__',
      one: 'A <code>with</code> block runs setup code before and clean-up code after — <b>always</b>, even if an error happens inside. Files, locks, database transactions and timers all use it.',
      why: 'Forgotten clean-up causes real outages: files left open, locks never released, transactions half-written. <code>with</code> makes the clean-up impossible to forget.',
      remember: '<code>with X as x:</code> calls <code>X.__enter__()</code> at the start and <code>X.__exit__(…)</code> at the end, error or not. Write your own easily with <code>@contextmanager</code> and one <code>yield</code>.',
      analogy: { e: '🚪', t: 'A hotel room key card: the door opens when you come in (<code>__enter__</code>) and the room is cleaned and locked when you leave (<code>__exit__</code>) — whether you left calmly or ran out because of a fire alarm.' },
      sections: [
        { h: 'Follow the order', p: 'Two nested resources. Raise an error inside and decide who (if anyone) swallows it.',
          widget: { id: 'withflow', title: 'Enter, exit and errors', try: 'turn on <b>raise an error</b>. Then let <b>B</b> swallow it. Which lines change?' } },
        { h: 'The easy way: @contextmanager', p: 'Code before <code>yield</code> is the setup; code after it (in <code>finally</code>) is the clean-up. Whatever you yield becomes the <code>as</code> value.',
          code: R`
from contextlib import contextmanager
import time

@contextmanager
def timer(label):
    start = time.perf_counter()
    try:
        yield
    finally:
        ms = (time.perf_counter() - start) * 1000
        print(f"{label}: {ms:.0f} ms")

with timer("build list"):
    data = [n * n for n in range(300_000)]
print(len(data))`, tip: 'Without <code>try/finally</code> around the <code>yield</code>, an error inside the block would skip your clean-up.' },
        { h: 'A real example: change and restore', p: 'Temporarily change something, and put it back no matter what. Here: the working directory.',
          code: R`
import os
from contextlib import contextmanager
from pathlib import Path

@contextmanager
def working_dir(path):
    old = os.getcwd()
    os.makedirs(path, exist_ok=True)
    os.chdir(path)
    try:
        yield Path(path)
    finally:
        os.chdir(old)

before = os.getcwd()
with working_dir("tmp_job") as p:
    Path("out.txt").write_text("done")
    print("inside:", Path.cwd().name)
print("back:", os.getcwd() == before, (p / "out.txt").exists())`, out: 'inside: tmp_job\nback: True True' },
        { h: 'Useful ones in the standard library', p: '<code>contextlib.suppress</code> ignores chosen errors. <code>ExitStack</code> manages a changing number of resources. <code>tempfile.TemporaryDirectory</code> cleans up after itself.',
          code: R`
from contextlib import suppress, ExitStack
from pathlib import Path
import tempfile

with suppress(FileNotFoundError):
    Path("does-not-exist.txt").unlink()
print("no crash")

with tempfile.TemporaryDirectory() as tmp:
    names = [Path(tmp) / f"part{i}.txt" for i in range(3)]
    with ExitStack() as stack:
        files = [stack.enter_context(open(n, "w")) for n in names]
        for i, f in enumerate(files):
            f.write(f"chunk {i}")
    print(sorted(p.name for p in Path(tmp).iterdir()))
print("temp dir removed:", not Path(tmp).exists())`, out: "no crash\n['part0.txt', 'part1.txt', 'part2.txt']\ntemp dir removed: True" },
      ],
      gotchas: [
        'In a <code>@contextmanager</code> function, put <code>yield</code> inside <code>try/finally</code>, or clean-up is skipped on errors.',
        'Returning True from <code>__exit__</code> swallows the error — usually a bug. Return None/False unless you mean it.',
        'The variable from <code>as</code> still exists after the block, but the resource is closed (reading a closed file → ValueError).',
        'Several resources: <code>with open(a) as f, open(b) as g:</code> on one line (or with brackets across lines in 3.10+).',
      ],
      tryit: [
        { task: 'Write a <code>@contextmanager</code> called <code>tag(name)</code> that prints <code>&lt;name&gt;</code> before the block and <code>&lt;/name&gt;</code> after.', sol: 'from contextlib import contextmanager\n\n@contextmanager\ndef tag(name):\n    print(f"<{name}>")\n    try:\n        yield\n    finally:\n        print(f"</{name}>")\n\nwith tag("p"):\n    print("hello")' },
        { task: 'Write a class-based context manager <code>Transaction</code> that prints “commit” on success and “rollback” if an error happened (and lets the error continue).', sol: 'class Transaction:\n    def __enter__(self):\n        print("begin")\n        return self\n    def __exit__(self, exc_type, exc, tb):\n        print("rollback" if exc_type else "commit")\n        return False\n\nwith Transaction():\n    print("save order")\ntry:\n    with Transaction():\n        raise ValueError("bad data")\nexcept ValueError as e:\n    print("error:", e)' },
        {"task": "Write <code>@contextmanager timer(label)</code> that prints how long the block took, like <code>load data: 0.25 s</code> — even if the block raises an error.", "hint": "Take <code>time.perf_counter()</code> before <code>yield</code>, and print in a <code>finally:</code> after it.", "sol": "import time\nfrom contextlib import contextmanager\n\n@contextmanager\ndef timer(label):\n    start = time.perf_counter()\n    try:\n        yield\n    finally:\n        print(f\"{label}: {time.perf_counter() - start:.2f} s\")\n\nwith timer(\"load data\"):\n    total = sum(range(1_000_000))\nprint(total)"},
        {"task": "Write <code>@contextmanager report_file(path)</code>: open the file for writing, write the header <code>name,total</code>, give the file to the block, and close it at the end. Then read the file back.", "hint": "<code>f = open(path, \"w\")</code>, <code>f.write(...)</code>, then <code>try: yield f</code> / <code>finally: f.close()</code>.", "sol": "from contextlib import contextmanager\n\n@contextmanager\ndef report_file(path):\n    f = open(path, \"w\")\n    f.write(\"name,total\\n\")\n    try:\n        yield f\n    finally:\n        f.close()\n        print(\"closed:\", f.closed)\n\nwith report_file(\"report.csv\") as f:\n    f.write(\"North,180\\n\")\n    f.write(\"South,450\\n\")\n\nprint(open(\"report.csv\").read())"},
      ],
      quiz: [
        { q: 'When does <code>__exit__</code> run?', opts: ['When the with block ends, error or not', 'Only after an error', 'Only on success', 'When the program ends'], a: 0, why: 'That guarantee is the whole point.' },
        { q: 'Two nested withs, A outside B. Close order?', opts: ['B then A', 'A then B', 'Both at once', 'Random'], a: 0, why: 'Last opened, first closed.' },
        { q: 'In a <code>@contextmanager</code> function, what does the value after <code>yield</code> become?', opts: ['The as variable', 'The return value of the block', 'The error', 'Nothing'], a: 0, why: 'with timer() as t → t is what was yielded.' },
        {"q": "What does this print?<pre>from contextlib import suppress\n\nwith suppress(FileNotFoundError):\n    open(\"missing.txt\")\n    print(\"A\")\nprint(\"B\")</pre>", "opts": ["Only B", "A, then B", "FileNotFoundError", "Only A"], "a": 0, "why": "The error stops the block at <code>open</code>, so <code>print(\"A\")</code> never runs. <code>suppress</code> swallows that one error type, and the code after the <code>with</code> goes on."},
        {"q": "<code>__exit__</code> returns <code>True</code>. What happens to an error raised inside the <code>with</code> block?", "opts": ["It is swallowed: the program goes on after the block", "It is raised again after __exit__", "It is printed and the program stops", "__exit__ is not called on errors"], "a": 0, "why": "A true return value from <code>__exit__</code> means “I handled it”. Return <code>False</code>/<code>None</code> (the usual) to let the error go on."},
      ],
      keywords: ['context manager', 'with', '__enter__', '__exit__', '@contextmanager', 'try/finally', 'suppress', 'ExitStack', 'TemporaryDirectory'],
      docs: [['with statement (reference)', 'https://docs.python.org/3/reference/compound_stmts.html#the-with-statement'], ['contextlib', 'https://docs.python.org/3/library/contextlib.html']],
      related: ['files', 'exceptions', 'decorators'],
    },

    // ------------------------------------------------------------------
    {
      id: 'type-hints', stage: 'pro', e: '🏷️', level: 2,
      title: 'Type hints: say what goes in and out',
      one: 'Type hints label what a function expects and returns: <code>def total(prices: list[float]) -> float</code>. Python ignores them when running, but your editor and tools like mypy use them to find bugs <b>before</b> you run.',
      why: 'Hints are documentation that cannot go out of date: your editor autocompletes better, catches <code>None</code> mistakes, and new teammates understand functions at a glance. Most modern Python codebases use them.',
      remember: 'Hints are <b>not checked at runtime</b>. Use <code>X | None</code> for “maybe missing”. Start by hinting function signatures; local variables rarely need them.',
      analogy: { e: '🏷️', t: 'Type hints are labels on storage boxes: “cables only”. Nothing physically stops you from putting a sandwich in the cable box — but anyone (and any checker) can see the mistake before someone opens it a week later.' },
      sections: [
        { h: 'The basics', p: 'Hint parameters with <code>name: type</code> and the return with <code>-&gt; type</code>. Built-in collection types take the item type in brackets.',
          code: R`
def greet(name: str, times: int = 1) -> str:
    return ", ".join([f"Hi {name}"] * times)

def average(scores: list[float]) -> float:
    return sum(scores) / len(scores)

prices: dict[str, float] = {"tea": 8.0}
point: tuple[int, int] = (3, 4)
tags: set[str] = {"vip"}

print(greet("Asha", 2), average([7, 9]))
print(greet.__annotations__)`, out: "Hi Asha, Hi Asha 8.0\n{'name': <class 'str'>, 'times': <class 'int'>, 'return': <class 'str'>}" },
        { h: 'Checker vs runtime', p: 'Pick a call. Left: what a type checker says before running. Right: what Python actually does.',
          widget: { id: 'hintcheck', title: 'Hints do not stop bad calls — tools do', try: 'pick <code>total((10.0, 20.0))</code>: it runs fine, but the checker complains. Then pick <code>total(None)</code>.' } },
        { h: 'Optional values and unions', p: '<code>str | None</code> means “a string, or None”. A checker then forces you to handle the None case before using string methods — that alone prevents a whole family of crashes.',
          code: R`
def find_user(users: dict[int, str], uid: int) -> str | None:
    return users.get(uid)

def label(users: dict[int, str], uid: int) -> str:
    name = find_user(users, uid)
    if name is None:              # the checker insists on this
        return "unknown"
    return name.upper()

def parse(value: int | str) -> int:
    return value if isinstance(value, int) else int(value)

users = {1: "asha"}
print(label(users, 1), label(users, 2), parse("42") + parse(8))`, out: 'ASHA unknown 50' },
        { h: 'Typing your own data', p: 'Classes and dataclasses are types too. <code>TypedDict</code> describes dicts from JSON; <code>Protocol</code> describes “anything with this method” (duck typing, checked); <code>Callable</code> describes functions.',
          code: R`
from dataclasses import dataclass
from typing import Protocol, TypedDict, Callable

class UserJSON(TypedDict):
    id: int
    name: str

@dataclass
class User:
    id: int
    name: str

def from_json(d: UserJSON) -> User:
    return User(d["id"], d["name"])

class Sender(Protocol):
    def send(self, to: str, msg: str) -> None: ...

class Printer:                         # never inherits from Sender
    def send(self, to: str, msg: str) -> None:
        print(f"to {to}: {msg}")

def notify(s: Sender, users: list[User], fmt: Callable[[User], str]) -> None:
    for u in users:
        s.send(u.name, fmt(u))

notify(Printer(), [from_json({"id": 1, "name": "Asha"})], lambda u: f"hello #{u.id}")`, out: 'to Asha: hello #1' },
        { h: 'Run a checker', p: 'Install a checker in your venv and run it on your project. Add it to CI later so mistakes never reach main.',
          code: R`
python -m pip install mypy
mypy app.py
# app.py:12: error: Argument 1 to "total" has incompatible type "str"; expected "list[float]"
# Found 1 error in 1 file (checked 1 source file)`, lang: 'sh', tip: 'In VS Code, set “Python › Analysis: Type Checking Mode” to <b>basic</b> to see these warnings as you type.' },
      ],
      gotchas: [
        'Hints do nothing at runtime: <code>def f(x: int)</code> happily accepts a string. Validate input from users and APIs yourself (or with pydantic).',
        'Old code uses <code>List[int]</code>, <code>Optional[str]</code> from <code>typing</code>. Since 3.9/3.10 you can write <code>list[int]</code> and <code>str | None</code>.',
        'A mutable default in a hint is still the mutable-default trap: use <code>items: list[str] | None = None</code>.',
        'Do not chase 100% perfect types on day one. Hint public functions first.',
      ],
      tryit: [
        { task: 'Add hints to <code>def word_counts(text): return Counter(text.split())</code>.', sol: 'from collections import Counter\n\ndef word_counts(text: str) -> Counter[str]:\n    return Counter(text.split())\n\nprint(word_counts("a b a"))' },
        { task: 'Write <code>first_long(words: list[str], n: int) -> str | None</code> that returns the first word longer than n, or None.', sol: 'def first_long(words: list[str], n: int) -> str | None:\n    for w in words:\n        if len(w) > n:\n            return w\n    return None\n\nprint(first_long(["hi", "hello"], 3), first_long(["hi"], 3))' },
        {"task": "Write <code>apply(values: list[int], fn: Callable[[int], int]) -&gt; list[int]</code> that calls <code>fn</code> on every value.", "hint": "Import <code>Callable</code> from <code>collections.abc</code>. <code>Callable[[int], int]</code> = “takes one int, returns an int”.", "sol": "from collections.abc import Callable\n\ndef apply(values: list[int], fn: Callable[[int], int]) -> list[int]:\n    return [fn(v) for v in values]\n\nprint(apply([1, 2, 3], lambda v: v * 10))"},
        {"task": "Give a name to a long hint: <code>Row = dict[str, str]</code>. Then write <code>totals(rows: list[Row]) -&gt; dict[str, float]</code> that adds up <code>amount</code> per <code>region</code>.", "hint": "A <b>type alias</b> is just a variable that holds a type. Remember the amounts are text: <code>float(r[\"amount\"])</code>.", "sol": "Row = dict[str, str]          # a type alias: one CSV row\n\ndef totals(rows: list[Row]) -> dict[str, float]:\n    out: dict[str, float] = {}\n    for r in rows:\n        out[r[\"region\"]] = out.get(r[\"region\"], 0) + float(r[\"amount\"])\n    return out\n\nrows = [{\"region\": \"North\", \"amount\": \"120\"}, {\"region\": \"South\", \"amount\": \"450\"}, {\"region\": \"North\", \"amount\": \"60.5\"}]\nprint(totals(rows))"},
      ],
      quiz: [
        { q: 'What does Python do with a wrong type when running <code>def f(x: int)</code> with <code>f("a")</code>?', opts: ['Nothing special — hints are not checked at runtime', 'Raises TypeError immediately', 'Converts "a" to int', 'Refuses to start'], a: 0, why: 'Only tools read hints. Errors appear later, if at all.' },
        { q: 'How do you hint “a string or nothing”?', opts: ['str | None', 'str or None', 'Optional', 'str?'], a: 0, why: 'X | None (or Optional[X] in older code).' },
        { q: 'Which describes “any object with a send() method” without inheritance?', opts: ['typing.Protocol', 'TypedDict', 'dataclass', 'Callable'], a: 0, why: 'Protocols are checked duck typing.' },
        {"q": "Which hint means “a dict from product name to price”?", "opts": ["<code>dict[str, float]</code>", "<code>dict(str, float)</code>", "<code>{str: float}</code>", "<code>dict[str]</code>"], "a": 0, "why": "Square brackets, key type first, then value type: <code>dict[str, float]</code>. Round brackets would <b>call</b> dict."},
        {"q": "What is <code>f.__annotations__</code> for <code>def f(x: int) -&gt; str</code>?", "opts": ["<code>{'x': &lt;class 'int'&gt;, 'return': &lt;class 'str'&gt;}</code>", "<code>None</code>", "<code>['int', 'str']</code>", "An error: hints are removed when the code runs"], "a": 0, "why": "Hints are stored on the function (that is how tools and FastAPI read them), but Python never checks them."},
      ],
      keywords: ['type hint', 'annotation', '-> return type', 'list[int]', 'X | None', 'Optional', 'Union', 'TypedDict', 'Protocol', 'Callable', 'mypy', 'pyright'],
      docs: [['typing (reference)', 'https://docs.python.org/3/library/typing.html'], ['mypy cheat sheet', 'https://mypy.readthedocs.io/en/stable/cheat_sheet_py3.html']],
      related: ['functions', 'dataclasses', 'inheritance'],
    },
  ]);
})(window.SD);
