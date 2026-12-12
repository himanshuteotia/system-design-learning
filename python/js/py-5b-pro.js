// Stage 5 (end) — Pythonic tools: testing with pytest, async basics.
// Blocks with `pytest: true` are saved as test_lesson.py and run with real pytest in the browser.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  const pq = (dots, rest) => dots.padEnd(73) + '[100%]\n' + rest;   // pytest -q progress line
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'testing', stage: 'pro', e: '🧪', level: 2,
      title: 'Testing with pytest: assert, fixtures, parametrize',
      one: 'A test is a small function that calls your code and checks the result with <code>assert</code>. <b>pytest</b> finds every <code>test_*</code> function, runs them all, and shows exactly what was wrong.',
      why: 'Tests let you change code without fear. Without them, every fix can quietly break something else — and you find out from a customer. In interviews and code reviews, “where are the tests?” is a standard question.',
      remember: 'Name files <code>test_*.py</code> and functions <code>test_*</code>. Use a plain <code>assert</code>. One test = one behaviour. Test the error cases too, with <code>pytest.raises</code>.',
      analogy: { e: '🚗', t: 'Tests are the checklist a mechanic runs after every repair: lights, brakes, horn. It takes one minute, and it catches the brake cable that was knocked loose while fixing the lights.' },
      sections: [
        { h: 'Your first test', p: 'A test function has no arguments, calls your code, and uses <code>assert</code>. If every assert is true, the test passes. ▶ Run here saves the code as <code>test_lesson.py</code> and runs <b>real pytest</b> on it.',
          code: R`
def add_vat(price, rate=0.2):
    return round(price * (1 + rate), 2)

def test_default_rate():
    assert add_vat(100) == 120

def test_custom_rate():
    assert add_vat(50, rate=0.05) == 52.5

def test_zero_price():
    assert add_vat(0) == 0`, pytest: true, out: pq('...', '3 passed in 0.01s'),
          tip: 'Each <code>.</code> is a passed test, <code>F</code> a failed one, <code>E</code> an error in setup. <code>-q</code> means “quiet” output.' },
        { h: 'Read a failure', p: 'When an assert fails, pytest shows the line, the <b>actual</b> value and the expected value. Here <code>//</code> (floor division) throws away the decimals.',
          code: R`
def average(nums):
    return sum(nums) // len(nums)      # BUG: // throws away the decimals

def test_whole_result():
    assert average([2, 4]) == 3

def test_decimal_result():
    assert average([1, 2]) == 1.5`, pytest: true,
          out: pq('.F', R`=================================== FAILURES ===================================
_____________________________ test_decimal_result ______________________________

    def test_decimal_result():
>       assert average([1, 2]) == 1.5
E       assert 1 == 1.5
E        +  where 1 = average([1, 2])

test_lesson.py:8: AssertionError
=========================== short test summary info ============================
FAILED test_lesson.py::test_decimal_result - assert 1 == 1.5
1 failed, 1 passed in 0.01s`),
          tip: 'Read from the bottom: the summary names the test, then the <b>E</b> lines say <code>1 == 1.5</code> — the function returned 1. Change <code>//</code> to <code>/</code> with ✏️ Edit and run again.' },
        { h: 'Break it on purpose', p: 'Switch bugs on. Which tests notice? A good test suite turns red for <b>every</b> bug — a bug that no test notices will reach production.',
          widget: { id: 'testrunner', title: 'Bug lab', try: 'turn on only <b>forget round()</b>. Just one test notices it. Then try <b>forget range check</b>.' } },
        { h: 'Many cases, one test: parametrize', p: '<code>@pytest.mark.parametrize</code> runs the same test with a table of inputs. Each row is its own test with its own name. Adding a case is one line.',
          code: R`
import pytest

def is_valid_email(s):
    return "@" in s and "." in s.split("@")[-1]

@pytest.mark.parametrize("email, ok", [
    ("asha@example.com", True),
    ("asha.example.com", False),
    ("asha@localhost", False),
    ("@example.com", False),
])
def test_is_valid_email(email, ok):
    assert is_valid_email(email) == ok`, pytest: true,
          out: pq('...F', R`=================================== FAILURES ===================================
___________________ test_is_valid_email[@example.com-False] ____________________

email = '@example.com', ok = False

    @pytest.mark.parametrize("email, ok", [
        ("asha@example.com", True),
        ("asha.example.com", False),
        ("asha@localhost", False),
        ("@example.com", False),
    ])
    def test_is_valid_email(email, ok):
>       assert is_valid_email(email) == ok
E       AssertionError: assert True == False
E        +  where True = is_valid_email('@example.com')

test_lesson.py:13: AssertionError
=========================== short test summary info ============================
FAILED test_lesson.py::test_is_valid_email[@example.com-False] - AssertionErr...
1 failed, 3 passed in 0.01s`),
          tip: 'The test found a real hole: an email with nothing before the <code>@</code> is accepted. Fix the function (check that the part before <code>@</code> is not empty) and run again.' },
        { h: 'Fixtures: ready-made test data', p: 'A <b>fixture</b> prepares something a test needs. Put its name in the test’s arguments and pytest passes it in. Built-in <code>tmp_path</code> gives every test a fresh, empty folder — perfect for file code.',
          code: R`
import pytest

def load_names(path):
    return [line.strip() for line in path.read_text().splitlines() if line.strip()]

@pytest.fixture
def names_file(tmp_path):              # tmp_path: a new empty folder for every test
    p = tmp_path / "names.txt"
    p.write_text("Asha\n\n  Ben \n")
    return p

def test_skips_blank_lines(names_file):
    assert load_names(names_file) == ["Asha", "Ben"]

def test_empty_file(tmp_path):
    p = tmp_path / "empty.txt"
    p.write_text("")
    assert load_names(p) == []`, pytest: true, out: pq('..', '2 passed in 0.01s') },
        { h: 'Errors and fakes: raises and monkeypatch', p: '<code>pytest.raises</code> passes only if the error <b>does</b> happen (<code>match=</code> checks the message). <code>monkeypatch</code> swaps something for the length of one test — a random number, the clock, an API call — so the test is repeatable.',
          code: R`
import pytest
import random

def parse_age(text):
    age = int(text)                    # "abc" → ValueError from int()
    if age < 0:
        raise ValueError("age cannot be negative")
    return age

def roll_bonus():
    return 100 if random.randint(1, 6) == 6 else 0

def test_negative_age():
    with pytest.raises(ValueError, match="negative"):
        parse_age("-3")

def test_not_a_number():
    with pytest.raises(ValueError):
        parse_age("abc")

def test_bonus_on_six(monkeypatch):
    monkeypatch.setattr(random, "randint", lambda a, b: 6)   # always roll a 6
    assert roll_bonus() == 100`, pytest: true, out: pq('...', '3 passed in 0.01s') },
        { h: 'In a real project', p: 'Keep code and tests in separate folders. Run pytest from the project root inside your venv. Useful options: <code>-x</code> stop at the first failure, <code>-k word</code> run only matching tests, <code>-v</code> one line per test.',
          code: R`
my_project/
├── pricing.py              # def add_vat(...)
└── tests/
    └── test_pricing.py     # from pricing import add_vat

python -m pip install pytest
python -m pytest                 # finds tests/test_*.py by itself
python -m pytest -x -k vat -v    # stop early, only tests with "vat" in the name`, lang: 'sh',
          tip: 'Run the tests before every commit. In a team, CI (GitHub Actions, Azure Pipelines) runs them on every pull request.' },
      ],
      gotchas: [
        'A test file or function not starting with <code>test</code> is silently skipped — “0 tests ran” is not a pass.',
        'Floats: <code>0.1 + 0.2 == 0.3</code> is False. Use <code>pytest.approx(0.3)</code> or <code>round()</code>.',
        'Tests must not depend on each other or on their order. Each test sets up its own data (fixtures help).',
        'Do not call real APIs, send real emails or touch real databases in unit tests — fake them with <code>monkeypatch</code>.',
        'A test that never fails is useless. Make it fail once on purpose to prove it checks something.',
      ],
      tryit: [
        { task: 'Write two tests for <code>def slug(title): return title.lower().replace(" ", "-")</code>: one normal title, one with capitals.', hint: 'assert slug("Hello World") == "hello-world"', sol: 'def slug(title):\n    return title.lower().replace(" ", "-")\n\ndef test_simple():\n    assert slug("hello world") == "hello-world"\n\ndef test_capitals():\n    assert slug("Hello World") == "hello-world"\n\ntest_simple(); test_capitals(); print("both passed")' },
        { task: 'Write a test that checks <code>int("x")</code> raises <code>ValueError</code>.', hint: 'with pytest.raises(ValueError):', sol: 'import pytest\n\ndef test_bad_int():\n    with pytest.raises(ValueError):\n        int("x")\n\ntest_bad_int(); print("passed")' },
        { task: 'Turn three checks of <code>len()</code> — "" → 0, "ab" → 2, "abc" → 3 — into one parametrized test.', sol: 'import pytest\n\n@pytest.mark.parametrize("text, n", [("", 0), ("ab", 2), ("abc", 3)])\ndef test_len(text, n):\n    assert len(text) == n\n\nfor t, n in [("", 0), ("ab", 2), ("abc", 3)]:\n    test_len(t, n)\nprint("all passed")' },
      ],
      quiz: [
        { q: 'Which function will pytest run automatically?', opts: ['def test_total():', 'def check_total():', 'def total_test():', 'def Test():'], a: 0, why: 'pytest collects functions whose names start with test.' },
        { q: 'How do you check that code raises a ValueError?', opts: ['with pytest.raises(ValueError):', 'assert raises ValueError', 'try/except and print', 'assert ValueError'], a: 0, why: 'The test fails if the block does NOT raise.' },
        { q: 'What does tmp_path give a test?', opts: ['A fresh empty folder for that test', 'The project root', 'Your home folder', 'A random file name'], a: 0, why: 'A built-in fixture: safe to write files in, cleaned up for you.' },
        { q: 'Your function uses random.randint. How do you make its test repeatable?', opts: ['monkeypatch random.randint to return a fixed value', 'Run the test 100 times', 'Skip the test', 'Use time.sleep'], a: 0, why: 'Fake the random part; test the logic.' },
      ],
      keywords: ['pytest', 'assert', 'test_ function', 'fixture', 'tmp_path', 'parametrize', 'pytest.raises', 'monkeypatch', 'pytest.approx', 'unit test', '-x -k -v'],
      docs: [['pytest: get started', 'https://docs.pytest.org/en/stable/getting-started.html'], ['pytest: how to use fixtures', 'https://docs.pytest.org/en/stable/how-to/fixtures.html']],
      related: ['functions', 'exceptions', 'files', 'venv'],
    },
    // ------------------------------------------------------------------
    {
      id: 'async', stage: 'pro', e: '⚡', level: 3,
      title: 'Async basics: async, await, gather',
      one: '<code>async def</code> makes a function that can <b>pause</b> while it waits (for a network, a disk, a timer). While it waits, <code>asyncio</code> runs other tasks. <code>asyncio.gather</code> runs many at once.',
      why: 'Calling 50 APIs one by one, each taking 1 s, takes 50 s. With async they wait <b>together</b>: about 1 s. FastAPI, modern bots and scrapers are built on this.',
      remember: 'Async helps with <b>waiting</b> (I/O), not with heavy maths. Inside async code use <code>await asyncio.sleep()</code>, never <code>time.sleep()</code>. Start everything once with <code>asyncio.run(main())</code>.',
      analogy: { e: '🍳', t: 'One cook, three dishes. A bad cook watches the pasta water until it boils, then starts the sauce. A good cook puts the water on, and <b>while it heats</b> chops onions for the sauce. Still one cook (one thread) — just no standing around. <code>await</code> is “this will take a while; I’ll do something else meanwhile”.' },
      sections: [
        { h: 'Two tasks waiting together', p: '<code>await</code> means “wait here, and let other tasks run meanwhile”. Both kettles are switched on before either is ready.',
          code: R`
import asyncio

async def make_tea(name):
    print(f"{name}: kettle on")
    await asyncio.sleep(0.3)          # waiting — other tasks can run now
    print(f"{name}: tea ready")
    return f"{name}'s tea"

async def main():
    cups = await asyncio.gather(make_tea("Asha"), make_tea("Ben"))
    print(cups)

asyncio.run(main())`, out: "Asha: kettle on\nBen: kettle on\nAsha: tea ready\nBen: tea ready\n[\"Asha's tea\", \"Ben's tea\"]",
          tip: 'The browser already runs an event loop, so this site quietly turns <code>asyncio.run(x)</code> into <code>await x</code>. In a normal <code>.py</code> file, <code>asyncio.run(main())</code> is exactly right.' },
        { h: 'Calling is not running', p: 'Calling an async function does <b>not</b> run it. It only creates a <b>coroutine</b> object. It runs when you <code>await</code> it (or hand it to <code>asyncio.run</code> / <code>gather</code>).',
          code: R`
import asyncio

async def hello():
    print("running!")
    return "hi"

c = hello()                 # nothing printed yet: just a coroutine object
print(type(c).__name__)
print(asyncio.run(c))       # now it runs`, out: 'coroutine\nrunning!\nhi',
          tip: 'Forgetting <code>await</code> is the most common async bug. Python warns: <i>RuntimeWarning: coroutine ... was never awaited</i>.' },
        { h: 'One by one vs all at once vs a limit', p: 'Five jobs that wait 3, 1, 4, 5 and 2 seconds. Compare the total time. The code really runs (1 demo second = 0.1 real seconds).',
          widget: { id: 'asynctimeline', title: 'Async timeline', try: 'compare <b>one by one</b> (15 s) with <b>gather all</b> (5 s). Then <b>limit 2</b>: when does <code>photos</code> start, and why?' } },
        { h: 'Timeouts', p: 'Never wait forever. <code>asyncio.wait_for</code> cancels a task that takes too long and raises <code>TimeoutError</code>.',
          code: R`
import asyncio

async def slow_api():
    await asyncio.sleep(1)
    return "fresh data"

async def main():
    try:
        result = await asyncio.wait_for(slow_api(), timeout=0.2)
    except TimeoutError:
        result = "cached data"           # a fallback
    print(result)

asyncio.run(main())`, out: 'cached data', tip: 'Python 3.11+ also has <code>async with asyncio.timeout(0.2):</code> for a whole block.' },
        { h: 'When one task fails', p: 'By default the first error from <code>gather</code> is raised and you lose the other results. With <code>return_exceptions=True</code> you get every result, with errors in their place.',
          code: R`
import asyncio

async def fetch(n):
    await asyncio.sleep(0.1 * n)
    if n == 2:
        raise ValueError(f"job {n} failed")
    return n * 10

async def main():
    results = await asyncio.gather(*(fetch(n) for n in [1, 2, 3]), return_exceptions=True)
    for r in results:
        print("error:" if isinstance(r, Exception) else "ok:", r)

asyncio.run(main())`, out: 'ok: 10\nerror: job 2 failed\nok: 30',
          tip: 'Results come back in the order you passed the tasks in, not the order they finished.' },
        { h: 'Real code: many API calls', p: 'Real HTTP needs an async library such as <b>httpx</b> or <b>aiohttp</b> (<code>requests</code> is not async). One shared client, a Semaphore to be polite, and <code>gather</code>.',
          code: R`
import asyncio
import httpx                     # python -m pip install httpx

async def fetch_all(urls, max_at_once=5):
    limit = asyncio.Semaphore(max_at_once)
    async with httpx.AsyncClient(timeout=10) as client:
        async def one(url):
            async with limit:
                r = await client.get(url)
                r.raise_for_status()
                return r.json()
        return await asyncio.gather(*(one(u) for u in urls))

if __name__ == "__main__":
    data = asyncio.run(fetch_all([f"https://api.example.com/items/{i}" for i in range(50)]))
    print(len(data))`, norun: true, tip: 'This needs the internet, so it does not run here. The shape — client, Semaphore, gather — is the pattern to copy.' },
      ],
      gotchas: [
        '<code>time.sleep()</code> or a slow normal function inside async code <b>blocks everything</b>. Use <code>await asyncio.sleep()</code> and async libraries.',
        'Forgetting <code>await</code>: you get a coroutine object instead of the result.',
        'You can only use <code>await</code> inside an <code>async def</code> (except in notebooks and this site).',
        'Async does not make maths faster — that needs <code>multiprocessing</code>. It only helps while waiting.',
        'Call <code>asyncio.run()</code> once, at the top of your program — not inside async functions.',
      ],
      tryit: [
        { task: 'Write <code>async def countdown(n)</code> that prints n, n-1 … 1 with <code>await asyncio.sleep(0.1)</code> between, and run two countdowns (3 and 2) at the same time.', hint: 'asyncio.gather(countdown(3), countdown(2))', sol: 'import asyncio\n\nasync def countdown(n):\n    for i in range(n, 0, -1):\n        print(f"{n}: {i}")\n        await asyncio.sleep(0.1)\n\nasync def main():\n    await asyncio.gather(countdown(3), countdown(2))\n\nasyncio.run(main())' },
        { task: 'Give <code>asyncio.sleep(2)</code> a timeout of 0.1 s and print “too slow” when it fires.', sol: 'import asyncio\n\nasync def main():\n    try:\n        await asyncio.wait_for(asyncio.sleep(2), timeout=0.1)\n    except TimeoutError:\n        print("too slow")\n\nasyncio.run(main())' },
        {"task": "Fetch three prices “at the same time” with <code>gather</code>. Each fake call waits a different time. Print the results and the total time — and check the results are in the order you asked.", "hint": "<code>results = await asyncio.gather(get_price(\"pen\", 0.3), get_price(\"cup\", 0.1), get_price(\"bag\", 0.2))</code>. Time it with <code>time.perf_counter()</code>: about 0.3 s, not 0.6 s.", "sol": "import asyncio, time\n\nasync def get_price(item, wait):\n    await asyncio.sleep(wait)          # pretend: a slow web request\n    return {\"pen\": 1.5, \"cup\": 4.0, \"bag\": 12.0}[item]\n\nasync def main():\n    start = time.perf_counter()\n    results = await asyncio.gather(get_price(\"pen\", 0.3), get_price(\"cup\", 0.1), get_price(\"bag\", 0.2))\n    print(results)                      # in the order asked, not the order finished\n    print(f\"took about {time.perf_counter() - start:.1f} s\")\n\nasyncio.run(main())"},
        {"task": "Run 6 fake downloads, but never more than <b>2 at once</b>, with <code>asyncio.Semaphore(2)</code>. Count the most that ran at the same time.", "hint": "<code>async with sem:</code> around the work. Keep a counter <code>running</code>: add 1 when you enter, subtract 1 when you leave, and remember the biggest value.", "sol": "import asyncio\n\nrunning = 0\nmost = 0\n\nasync def download(n, sem):\n    global running, most\n    async with sem:                     # waits here if 2 are already running\n        running += 1\n        most = max(most, running)\n        await asyncio.sleep(0.05)\n        running -= 1\n    return f\"file{n}\"\n\nasync def main():\n    sem = asyncio.Semaphore(2)\n    files = await asyncio.gather(*(download(n, sem) for n in range(1, 7)))\n    print(files)\n    print(\"most at once:\", most)\n\nasyncio.run(main())"},
      ],
      quiz: [
        { q: 'What does calling <code>fetch()</code> (an async def) without await give you?', opts: ['A coroutine object — nothing runs yet', 'The result', 'An error immediately', 'A thread'], a: 0, why: 'Coroutines run only when awaited or scheduled.' },
        { q: 'Three async calls wait 1 s, 2 s and 3 s. About how long does gather take?', opts: ['3 s', '6 s', '1 s', '2 s'], a: 0, why: 'They wait together, so the longest one decides.' },
        { q: 'Which line blocks the whole event loop?', opts: ['time.sleep(1)', 'await asyncio.sleep(1)', 'await client.get(url)', 'asyncio.gather(a(), b())'], a: 0, why: 'time.sleep is not async; nothing else can run.' },
        { q: 'Which problem does async solve best?', opts: ['Calling 100 slow APIs', 'Resizing 1,000 photos (CPU work)', 'Sorting a list', 'Adding numbers'], a: 0, why: 'Async shines when the program mostly waits on I/O.' },
        {"q": "What does this print, in order?<pre>async def job(name, s):\n    await asyncio.sleep(s)\n    print(name)\n\nasync def main():\n    await asyncio.gather(job(\"slow\", 0.2), job(\"fast\", 0.1))\n\nasyncio.run(main())</pre>", "opts": ["fast, then slow", "slow, then fast", "only slow", "An error"], "a": 0, "why": "<code>gather</code> starts both jobs at once. The shorter wait ends first, so <code>fast</code> prints first. (The <b>list of results</b> that gather returns still follows the order you passed in.)"},
      ],
      keywords: ['async def', 'await', 'coroutine', 'event loop', 'asyncio.run', 'asyncio.gather', 'asyncio.sleep', 'Semaphore', 'wait_for', 'TimeoutError', 'return_exceptions', 'httpx'],
      docs: [['asyncio: coroutines and tasks', 'https://docs.python.org/3/library/asyncio-task.html'], ['httpx: async client', 'https://www.python-httpx.org/async/']],
      related: ['generators', 'context-managers', 'exceptions', 'apis'],
    },
  ]);
})(window.SD);
